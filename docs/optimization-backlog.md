# unmbt/clack 架构审查与优化清单（P0–P3）

> **审查日期**：2026-12-01（P0/P1/P3 更新：2026-12-02；P2 更新：2026-12-05）  
> **基线版本**：`unmbt/clack@0.2.0`  
> **实证基线**：`moon check --deny-warn`、`moon test --deny-warn`（`native` 58/58、`js` 58/58、`wasm` 59/59、`wasm-gc` 下 `ansi`+`core`+`cmd/wasm_demo` 27/27）、`moon build`（`cmd/demo`、`cmd/web_demo`、`cmd/wasm_demo` `wasm` / `wasm-gc` release 零 WASI imports）全部通过。

---

## 一、多目标支持现状速览

| 编译目标 | 编译/单测 | 实际运行时交互能力 | 关键约束与备注 |
| :--- | :---: | :--- | :--- |
| **`native`** | ✅ | **完整交互（一等公民）** | Windows Win32 Console + POSIX termios + `core/async/stdio` + `core/async/fs` |
| **`js`** | ✅ | **CLI + 浏览器双端可用** | Node/Bun/Deno CLI 走 `JsTerminal`；浏览器走 `CallbackTerminal` + `cmd/web_demo` (`js_async`)；浏览器下 `path()` 需改用 `path_with()` |
| **`wasm`** | ✅ | **WASI 尺寸回退 + 浏览器纯核 Wasm 完整交互** | `WasmTerminal::size()` 优先解析 `COLUMNS`/`LINES` 再回退 `(80, 24)`；纯核 `cmd/wasm_demo` 零 WASI imports（`imports=[]`，release 99 KB） |
| **`wasm-gc`** | ✅（纯核 + 浏览器 Demo） | **`ansi` + `core` + `cmd/wasm_demo` 零拷贝交互** | `use-js-builtin-string` + `importedStringConstants: "_"`（`imports=[]`，release 64 KB）；`core/async` 暂不支持 `wasm-gc` |

---

## 二、优先级优化清单

### P0：真实隐患与行为缺陷（优先修复）

- [x] **P0-1：Resize 事件无法主动触发重绘，且未检测终端高度 `rows` 变化**
  - **涉及位置**：
    - `prompts/prompts.mbt`（`redraw` 与主循环中的 `resized` 判定，仅比较 `cur_cols != prev_cols.val` 且仅在收到键盘输入后轮询）
    - `cmd/web_demo/demo_js.mbt`（`resize_web_demo` 仅调用 `set_size`，不唤醒阻塞中的 `read_bytes()`）
    - `term/terminal.mbt`、`term/callback_term.mbt`、`term/term_native.mbt`、`term/term_js.mbt`
  - **问题说明**：用户拖拽窗口（或 `xterm.js` `FitAddon` 触发 `onResize`）时，`run_prompt_core` 仍挂起在 `term.read_bytes()`，画面不会重排直到下次按键；且终端变矮（`rows` 减小）时不会触发 `on_resize()` 与视口重算。
  - **改进建议**：
    - 为 `Terminal` 引入可唤醒的尺寸变更事件（例如新增 `read_event()` 返回 `Input(Bytes) | Resize(Int32, Int32) | Eof`，或独立的 `wait_resize()` 信号通道）；
    - `CallbackTerminal::set_size` 推入 resize 通知；`JsTerminal` 监听 `process.stdout.on("resize")`；`NativeTerminal` 在 POSIX 接入 `SIGWINCH` / Windows 接入控制台尺寸事件；
    - 判定 `resized` 时同时检查 `cur_cols != prev_cols.val || cur_rows != prev_rows.val`。
  - **验收标准**：通过 `CallbackTerminal` 模拟 `set_size`（无按键输入），验证 `run_prompt` 立即触发重绘且同时响应 `cols` 与 `rows` 变化。

- [x] **P0-2：窄屏含 CJK / Emoji 折行时 `wrapped_line_count` 低估物理行数（残影风险）**
  - **涉及位置**：
    - `ansi/width.mbt`（`wrapped_line_count`）
    - `core/diff_renderer.mbt`（`total_physical_rows` / `write_erase_previous`）
  - **问题说明**：`wrapped_line_count` 当前用 `(display_width(line) + cols - 1) / cols` 计算。当双宽字符落在行尾仅剩 1 列时会被终端提前折到下一行（例如 `cols = 5`、`"aaaa中aa中"` 总宽 10，公式算得 2 行，实际占 3 行），导致 `\x1b[nA` 上移少 1 行并留下残影。
  - **改进建议**：将 `wrapped_line_count` 改为与 `wrap_single_line_hard` 同源的逐字符步进折行计数逻辑，确保宽字符提前换行与 VT100 delayed-wrap 行为严格一致。
  - **验收标准**：补充 `cols = 5` 下 `"aaaa中aa中"`、行宽恰好等于 `cols`、含 ANSI SGR 与 ZWJ Emoji 的单测，验证计数与 `wrap_ansi(...).length()` 一致。

- [x] **P0-3：终端状态清理顺序、POSIX 信号兜底与 JS 全局监听器单例缺陷**
  - **涉及位置**：
    - `prompts/prompts.mbt`（`run_prompt_core` 中 `enter_raw_mode()` 与 `defer` 注册之间隔着 `write_str(SEQ_ENTER_INTERACTIVE)`）
    - `prompts/spinner.mbt`（`with_spinner` 中 `spin.start()` 在 `defer` 注册前隐藏了光标）
    - `term/native_stub.c`（POSIX 分支仅注册 `atexit`，缺少 `SIGTERM` / `SIGHUP` 等信号恢复）
    - `term/term_js.mbt`（`js_attach_stdin` 将 listener 挂在 `globalThis.__clack_stdin_data` / `__clack_stdin_end` 全局单例上，且无 `process.once("exit", ...)` 兜底）
  - **改进建议**：
    - `run_prompt_core` 紧跟 `enter_raw_mode()` 后立刻注册 `defer`；`with_spinner` 在 `spin.start()` 后立刻注册 `defer` 并以布尔标志精确记录是否已进入 raw mode；
    - `native_stub.c` 的 POSIX 分支为 `SIGTERM` / `SIGHUP` 安装 `sigaction` 兜底恢复终端（恢复后重新触发默认信号处理），对齐 Windows 的 `SetConsoleCtrlHandler`；
    - `term_js.mbt` 改为按实例持有句柄或清理前先卸载旧 listener，并增加 `process.once("exit", ...)` 兜底恢复光标与 raw mode。
  - **验收标准**：模拟 `write_str` 在初始化阶段抛错，验证 `leave_raw_mode()` 仍被调用；JS 多实例顺序/重叠 attach 不泄漏 listener。

---

### P1：跨后端能力补齐（Wasm / JS / Native）

- [x] **P1-1：补齐浏览器 Wasm 导出入口与 WASI 尺寸回退**
  - **涉及位置**：
    - `cmd/web_demo/moon.pkg`、`cmd/wasm_demo/*`（`session.mbt`、`bridge_wasm.mbt`、`bridge_wasm_gc.mbt`、`index.html`、`session_test.mbt`）
    - `term/term_wasm.mbt`、`term/term_wbtest.mbt`
  - **已完成落盘**：
    - `cmd/web_demo` 收敛为 `supported_targets = "-all+js"`（Route A 完整异步 JS）；
    - 新增零 WASI 依赖纯核浏览器 Demo `cmd/wasm_demo`（Route B，仅依赖 `ansi` + `core::InlineDriver[T]`），同时导出 `--target wasm`（Wasm 1.0 MVP 标量 UTF-8 桥接，release 99 KB，`imports=[]`）与 `--target wasm-gc`（`use-js-builtin-string: true` + `importedStringConstants: "_"` 零拷贝 JS String，release 64 KB，`imports=[]`），附带 `cmd/wasm_demo/index.html`（`xterm.js` + `FitAddon`）并通过 Node `WebAssembly.instantiate` E2E 实测；
    - `WasmTerminal::size()` 优先解析 `COLUMNS` / `LINES` 环境变量再回退 `(80, 24)`，附带白盒测试。

- [x] **P1-2：`prompts/path_js.mbt` 兼容性与阻塞风险评估**
  - **涉及位置**：`prompts/moon.pkg`、`prompts/path_js.mbt`、`prompts/path.mbt`、`README.mbt.md`、`prompts/prompts_test.mbt`
  - **已完成落盘**：
    - 在 `prompts/moon.pkg` 引入 `#cfg(target="js") "moonbitlang/core/async/js_async"`，将 `prompts/path_js.mbt` 改造为基于 `@js_async.run_promise` + 动态 `import("node:" + "fs/promises")` + `readdir(dir, { withFileTypes: true })` 的非阻塞异步实现（兼容 Node 18+ ESM / Deno / Bun，浏览器安全降级且不破坏打包器静态分析）；
    - 在文档与注释中标明运行时要求，并补充跨目标 `@prompts.path` 自动化测试。

- [x] **P1-3：Native FFI 零拷贝写入与 `raw_active` 引用计数**
  - **涉及位置**：`term/term_native.mbt`、`term/native_stub.c`
  - **已完成落盘**：
    - `clack_tty_write_utf8_ffi` 直接 `#borrow(buf)` 接收 `Bytes` 消除 `FixedArray[Byte]` 分配与逐字节拷贝；
    - Windows 与 POSIX 分支均将 `g_clack_raw_active` 升级为引用计数 `g_clack_raw_depth`（退出仅归零时恢复，异常/`atexit`/信号钩子强制清零恢复）。

- [x] **P1-4：评估接入标准库 `moonbitlang/core/async/tty` 解决 Native 底层痛点**
  - **涉及位置**：`docs/decisions/005-core-async-tty-evaluation.md`、`docs/decisions/README.md`
  - **评估结论（详见 [ADR-005](./decisions/005-core-async-tty-evaluation.md)）**：
    - 基于 `moon 0.1.20261126` 标准库源码逐行审计，结论为 **Deferred（暂缓迁移，维持并加固 ADR-004 原生 stub）**；
    - 实证 4 项阻塞点：`core/async/stdio` 尚未暴露 `is_tty()`、`core/async/tty` 清除 Windows `ENABLE_QUICK_EDIT_MODE` 且 `leave_raw_mode()` 恢复时未补 `ENABLE_EXTENDED_FLAGS`、关闭 `OPOST`/`DISABLE_NEWLINE_AUTO_RETURN` 与现有裸 `\n` 输出路径冲突、以及 `Tty::wait_resize()` 为单任务多路复用模型且缺信号级 VT 清理；已整理上游前置改进清单待后续条件成熟再切换。

---

### P2：架构一致性与可维护性

- [x] **P2-1：收敛 `minimal` 包的 API 漂移**
  - **涉及位置**：`minimal/prompts.mbt`、`minimal/feedback.mbt`、`minimal/minimal_test.mbt`、`minimal/pkg.generated.mbti`
  - **已完成落盘**：
    - 遵循 SDD 契约选择「全量同构补齐」路线：`minimal_session` 补齐 `error_message`；`select` / `multiselect` / `group_multiselect` / `autocomplete` 补齐 `show_instructions`、`selectable_groups`、`group_spacing`、`initial_user_input`、`complete_on_tab`、`empty_error` 等缺失参数；
    - 补齐 `run_prompt`（含 `cancel_previous_background`）、`path` / `path_with`、`log_*`、`stream_*`、`stream_log`、`spinner`、`with_spinner`、`progress`、`task_log`、`tasks`，并通过 `pub using @prompts` 重导出配套类型（`Session` / `PathEntry` / `Spinner` / `SpinnerIndicator` / `Progress` / `ProgressStyle` / `Task` / `TaskLog` / `TaskLogGroup` / `StreamLog`）；
    - 在 `minimal/minimal_test.mbt` 补充全量签名同步与行为回归测试，并用 `moon info` 锁定 `.mbti`。

- [x] **P2-2：消除 `prompts/prompts.mbt` 重复样板与 `render_lock` 释放隐患**
  - **涉及位置**：`prompts/prompts.mbt`、`prompts/path.mbt`、`prompts/prompts_test.mbt`
  - **已完成落盘**：
    - 核验 `run_prompt_core` 已通过局部 `render_frame(commit)` + `defer render_lock.release()` 统一加锁与异常安全释放；
    - 抽取通用 `validate_non_interactive_value` helper，消除 `text` / `autocomplete` / `autocomplete_multiselect` / `multiline` / `date` / `path_with` 共 6 处重复的非交互同步与异步校验样板（保持原有错误文案 100% 不变），并补充全量非交互校验回归测试。

- [x] **P2-3：`run_prompt` 的 `on_background` 支持取消上一个未完成任务**
  - **涉及位置**：`prompts/prompts.mbt`、`minimal/prompts.mbt`、`prompts/prompts_test.mbt`
  - **已完成落盘**：
    - 在 `run_prompt` / `run_prompt_core`（及 `minimal::run_prompt`）新增向后兼容参数 `cancel_previous_background~ : Bool = false`；开启后保留上一个后台 `@async.Task[Unit]` 句柄，在新按键触发前自动 `cancel()` 旧任务（并在提交/结束前取消残余任务，且仅在 `events` 非空时调度，避免半截转义序列误取消）；
    - 默认 `false` 保持 `moon-taze` 等跨导航键并发后台任务兼容；补充 latest-wins 取消与默认并发双路径自动化回归测试。

---

### P3：性能与交互体验进阶优化

- [x] **P3-1：减少 `ansi::display_width` 热路径内存分配**
  - **涉及位置**：`ansi/width.mbt`、`ansi/escape.mbt`、`ansi/ansi_test.mbt`
  - **已完成落盘**：
    - `display_width` 与 `wrapped_line_count` 改为直接基于 `StringView` UTF-16 码元索引前向扫描（`get_char` + `utf16_len` + O(1) `UInt16` 前瞻 `0xFE0F`/`0x20E3`），消除热路径 `to_owned().to_array()` 分配；
    - 同步将 `skip_ansi_escape_view`、`strip_ansi`、`strip_destructive_ansi`、`wrap_ansi` / `wrap_single_line_hard` 统一迁移至 `StringView`（无 ESC 时快路径返回），补充非零偏移切片、非 BMP Emoji、Keycap、Tab 与 DCS 回归测试。

- [x] **P3-2：`InlineDiffRenderer` 支持公共前缀行跳过（真行级增量 Diff）**
  - **涉及位置**：`core/spec.mbt`、`core/diff_renderer.mbt`、`core/core_test.mbt`
  - **已完成落盘**：
    - 在 `InlineDiffRenderer` 内私有缓存 `prev_line_rows : Array[Int32]`（不改动公开 `.mbti` 签名）；
    - 当列宽未变且已渲染时，跳过顶部连续未变化的物理行并复用其已测高度：中部变更仅上移尾部物理行数后 `\r\x1b[J` 重写、纯追加（如 `TaskLog` 流式新增）零上移零擦除直接 `\r\n` 续写、纯截断保留前 `common - 1` 行并重写最后保留行以维持光标在行尾的不变式；补充 CJK 折行前缀/尾部、纯追加、纯截断与变宽回退单测。

- [x] **P3-3：`KeyDecoder` 扩展现代终端键位协议（CSI u）**
  - **涉及位置**：`core/key.mbt`、`core/model_multiline.mbt`、`core/core_test.mbt`
  - **已完成落盘**：
    - 通用化 CSI 修饰键与 `:event_type` 解析（支持 CapsLock/NumLock/Super 等高位修饰掩码，统一忽略 `:3` 键位释放事件），并放宽 CSI 扫描上限至 64 字节；
    - 在 `decode_csi_sequence` 中新增 Kitty/Fixterms CSI `u`（`Shift+Enter` `\x1b[13;2u`、`Ctrl+Enter` `\x1b[13;5u`、`BackTab`、`Escape`、`Backspace`、alternate shifted key、Kitty 小键盘导航键与 PUA 裸修饰键过滤）及 xterm `modifyOtherKeys`（`CSI 27;mod;cp~`）解码；
    - 在 `MultiLineModel::on_key` 中联动支持 `Shift+Enter` / `Alt+Enter` 强制换行与 `Ctrl+Enter` 立即提交，补充跨分片流式解码与 `InlineDriver` 端到端测试。
