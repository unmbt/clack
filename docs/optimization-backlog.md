# unmbt/clack 架构审查与优化清单（P0–P3）

> **审查日期**：2026-12-01  
> **基线版本**：`unmbt/clack@0.2.0`  
> **实证基线**：`moon check --deny-warn`、`moon test`（`native` / `js` / `wasm` 均为 43/43；`wasm-gc` 下 `ansi` 5/5、`core` 15/15）与 `moon build`（`cmd/demo`、`cmd/web_demo`）全部通过。

---

## 一、多目标支持现状速览

| 编译目标 | 编译/单测 | 实际运行时交互能力 | 关键约束与备注 |
| :--- | :---: | :--- | :--- |
| **`native`** | ✅ | **完整交互（一等公民）** | Windows Win32 Console + POSIX termios + `core/async/stdio` + `core/async/fs` |
| **`js`** | ✅ | **CLI + 浏览器双端可用** | Node/Bun/Deno CLI 走 `JsTerminal`；浏览器走 `CallbackTerminal` + `cmd/web_demo` (`js_async`)；浏览器下 `path()` 需改用 `path_with()` |
| **`wasm`** | ✅ | **WASI 默认非交互降级；浏览器仅纯核直跑** | `WasmTerminal::is_tty()` 硬编码 `false`、`size()` 硬编码 `(80, 24)`；`term`/`prompts` 引入 WASI `stdio`/`fs`；`cmd/web_demo` 尚无 `wasm` 侧 `#export_name` 导出 |
| **`wasm-gc`** | ✅（仅纯核） | **仅 `ansi` + `core`（`InlineDriver[T]`）** | `moonbitlang/core/async` 暂不支持 `wasm-gc` |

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

- [ ] **P1-1：补齐浏览器 Wasm 导出入口与 WASI 尺寸回退**
  - **涉及位置**：
    - `cmd/web_demo/moon.pkg`、`cmd/web_demo/demo.mbt`、`cmd/web_demo/demo_js.mbt`
    - `term/term_wasm.mbt`
  - **问题说明**：
    - `cmd/web_demo` 虽声明 `supported_targets = "-all+js+wasm"`，但 `wasm` 目标未导出任何 `#export_name` 函数，且依赖 `term`/`prompts` 会拖入 WASI imports；
    - `WasmTerminal::size()` 固定返回 `(80, 24)`，忽略 `COLUMNS` / `LINES` 环境变量。
  - **改进建议**：
    - 若定位需要浏览器 Wasm Demo，拆分或新增仅依赖 `ansi` + `core`（`InlineDriver[T]`）的纯核 Wasm 导出层（同时兼容 `wasm` 与 `wasm-gc`，零 WASI 依赖）；
    - `WasmTerminal::size()` 优先解析 `COLUMNS` / `LINES` 环境变量再回退 `(80, 24)`。

- [ ] **P1-2：`prompts/path_js.mbt` 兼容性与阻塞风险评估**
  - **涉及位置**：`prompts/path_js.mbt`
  - **问题说明**：`process.getBuiltinModule("node:fs")` 仅在 Node >= 20.16 / 22.3 可用；较旧 Node ESM 环境无 `require` 时会静默返回空数组。且 `readdirSync` / `lstatSync` 在大目录下会同步阻塞 JS 事件循环。
  - **改进建议**：在 README / 文档中注明 Node.js 版本要求，或在 JS 目标下评估使用 `js_async` + `node:fs/promises` 异步列目录。

- [ ] **P1-3：Native FFI 零拷贝写入与 `raw_active` 引用计数**
  - **涉及位置**：`term/term_native.mbt`、`term/native_stub.c`
  - **问题说明**：
    - `native_write_sync` 每次将 `Bytes` 逐字节复制到新分配的 `FixedArray[Byte]` 再传给 C；
    - C 侧 `g_clack_raw_active` 为布尔开关，嵌套或多实例 `NativeTerminal` 可能导致提前退出 raw mode。
  - **改进建议**：C FFI 直接 `#borrow(buf)` 接收 `Bytes`（`const uint8_t *`）消除拷贝；将 `g_clack_raw_active` 改为引用计数（`g_clack_raw_depth`）。

- [ ] **P1-4：评估接入标准库 `moonbitlang/core/async/tty` 解决 Native 底层痛点**
  - **涉及位置**：`term/moon.pkg`、`term/term_native.mbt`、`term/native_stub.c`、`prompts/prompts.mbt`
  - **背景**：工具链升级至 `moon 0.1.20261126` 后，标准库已内置 `moonbitlang/core/async/tty`（零第三方依赖、与 `core/async` 共享事件循环，并已被 `moonbit-community/tty` 验证可实现 Native 零 C stub）。
  - **可解决的现有痛点**：
    1. **彻底消除 50ms 轮询 `resize` 与 Windows 无事件短板**：替换 `term_native.mbt` 中 `NativeTerminal::wait_resize` 的 `@async.sleep(50)` 轮询以及 Windows 下 `clack_tty_take_resized_ffi()` 恒返回 `0` 的现状，直接使用 `core/async/tty` 的事件驱动 `wait_resize()`（Unix `SIGWINCH` 唤醒事件循环，Windows 通过 `ReadConsoleInputJob` 原生接收 `WINDOW_BUFFER_SIZE_EVENT`）。
    2. **Windows 真可取消的原始控制台读取与代理对处理**：替代当前基于 `@stdio.stdin.read()` 的读取路径，由标准库 `ReadConsoleInputJob` 提供带取消句柄的原生控制台输入读取和 UTF-16 代理对拼合。
    3. **大幅缩减甚至移除 `term/native_stub.c`（333 行跨平台 C 代码）**：省去自行维护 termios、`ioctl(TIOCGWINSZ)`、`SIGWINCH`、Win32 `ConsoleMode` 与 `WriteConsoleW` 的维护负担，并自然收敛 `P1-3` 的 FFI 拷贝与单实例状态问题。
    4. **内置事件循环退出自动恢复**：`core/async/tty` 在事件循环退出钩子中自动恢复首次 `open()` 保存的终端状态。
  - **切换前需权衡的约束与前置条件**：
    1. **`is_tty` 语义差异与上游依赖**：`core/async/tty::open()` 直接打开控制终端（`/dev/tty` 或 `CONIN$`/`CONOUT$`），在 `stdout` 被管道重定向时仍可能打开成功，无法直接替代 `isatty(stdin) && isatty(stdout)` 触发 `NonInteractivePolicy`。需先向上游 `moonbitlang/core/async` 推进暴露 `stdio` 内部已有的 `IoHandle::kind() == Console` / `is_tty()` 能力（或在过渡期仅保留极小的 `isatty` stub）。
    2. **Windows `ENABLE_QUICK_EDIT_MODE` 取舍**：`core/async/tty` 的 `make_raw()` 会清除 `ENABLE_QUICK_EDIT_MODE`（ADR-004 中 `clack` 为内联选字复制刻意保留了该标志），需评估是否接受该行为变化。
    3. **原始模式下的换行行为**：`core/async/tty` 关闭 POSIX `OPOST` 并开启 Windows `DISABLE_NEWLINE_AUTO_RETURN`；`InlineDiffRenderer` 已统一输出 `\r\n`，但需逐项审计原始模式期间的所有 `prompts`/`spinner` 输出路径确保无裸 `\n`。
    4. **异常退出时的 VT 私有模式清理**：`core/async/tty` 退出钩子仅恢复 termios / ConsoleMode，不会发送 `\x1b[0m\x1b[?2004l\x1b[?25h\x1b[?2026l`，需确保 MoonBit 侧 `defer` + `nocancel` 清理覆盖全部取消路径。
  - **验收标准**：在 Windows 实机（中文 IME、拖拽缩放窗口、管道重定向）与 Linux/macOS PTY 下验证零轮询 `resize`、`with_timeout` 取消以及非交互降级均行为正确，且 `clack` 保持零第三方依赖与全四目标构建通过。

---

### P2：架构一致性与可维护性

- [ ] **P2-1：收敛 `minimal` 包的 API 漂移**
  - **涉及位置**：`minimal/prompts.mbt`、`prompts/prompts.mbt`
  - **问题说明**：`minimal/prompts.mbt` 通过手写薄包装转发至 `@prompts`，目前已落后于 `prompts`（缺少 `path` / `path_with` / `log_*` / `stream_*` / `Spinner` / `with_spinner` / `Progress` / `TaskLog`，且 `select`/`multiselect`/`group_multiselect`/`autocomplete` 缺少 `show_instructions`、`selectable_groups`、`complete_on_tab`、`empty_error` 等参数；`minimal_session` 缺少 `error_message`）。
  - **改进建议**：明确选型——要么补齐缺失 API 并用测试锁定签名同步，要么简化 `minimal` 为 `minimal_session()` + 少量高频便捷入口并在文档中推荐直接传 `session=minimal_session()` 给 `@prompts`。

- [ ] **P2-2：消除 `prompts/prompts.mbt` 重复样板与 `render_lock` 释放隐患**
  - **涉及位置**：`prompts/prompts.mbt`
  - **问题说明**：
    - `run_prompt_core` 内存在 3 处手写 `render_lock.acquire() ... term.write_str(...) ... render_lock.release()`，若 `write_str` 抛错会跳过 `release()`；
    - `text` / `autocomplete` / `autocomplete_multiselect` / `multiline` / `date` 各自重复了非交互模式下的 `validate` + `validate_async` 逻辑。
  - **改进建议**：抽取带 `defer render_lock.release()` 的局部渲染 helper，以及通用的 `validate_non_interactive_value` helper。

- [ ] **P2-3：`run_prompt` 的 `on_background` 支持取消上一个未完成任务**
  - **涉及位置**：`prompts/prompts.mbt`（`run_prompt_core`）
  - **问题说明**：每次按键都会 `group.spawn_bg(...)` 启动新后台任务而不取消旧任务；当接入远程异步补全/搜索时，连续按键容易出现慢请求覆盖新结果的竞态。
  - **改进建议**：在 `run_prompt_core` 中保留上一个后台 `Task` 句柄（或在参数中提供 latest-wins 取消策略），新任务启动前自动 `cancel()` 旧任务。

---

### P3：性能与交互体验进阶优化

- [ ] **P3-1：减少 `ansi::display_width` 热路径内存分配**
  - **涉及位置**：`ansi/width.mbt`
  - **问题说明**：`display_width` 每次调用均执行 `input.to_owned().to_array()`，在渲染、折行、表格/边框对齐等热路径上会频繁分配临时字符串与字符数组。
  - **改进建议**：改为直接迭代 `StringView`（仅在遇到组合/变体选择符时做单步前瞻），消除不必要的拷贝分配。

- [ ] **P3-2：`InlineDiffRenderer` 支持公共前缀行跳过（真行级增量 Diff）**
  - **涉及位置**：`core/diff_renderer.mbt`
  - **问题说明**：当前除整帧相等短路外均为“回到首行 → `\x1b[J` 清屏 → 全量重写”。在行数较多的 `TaskLog` 或不支持 DEC 2026 的旧终端（如传统 Terminal.app / 老版本 tmux / conhost）上仍可能出现轻微闪烁。
  - **改进建议**：当列宽未变且已渲染过时，跳过顶部连续未变化的物理行，仅从首个差异行开始擦除并重写。

- [ ] **P3-3：`KeyDecoder` 扩展现代终端键位协议（CSI u）**
  - **涉及位置**：`core/key.mbt`
  - **问题说明**：目前支持标准 xterm CSI 与 SS3 序列，但尚未解析 Kitty / CSI u 键位编码（例如 `Shift+Enter` `\x1b[13;2u`、`Ctrl+Enter` `\x1b[13;5u`）。
  - **改进建议**：在 `decode_csi_sequence` 中增加对 `u` 终结符的基础解码，提升 `multiline` 等多行编辑组件在 Ghostty / WezTerm / Kitty / Windows Terminal / VS Code 终端中的输入体验。
