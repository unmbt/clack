# ADR-005：标准库 `moonbitlang/core/async/tty` 接入评估（暂缓迁移，保留并加固 ADR-004 原生 Stub）

- 状态：Accepted（迁移结论：Deferred）
- 日期：2026-12-02
- 关联：`ADR-001`、`ADR-004`、`P1-3`、`P1-4`

## 背景

工具链升级至 `moon 0.1.20261126` 后，标准库内置了 `moonbitlang/core/async/tty`（仅支持 `native` 目标），提供基于事件循环的 `Tty::wait_resize()`（POSIX `SIGWINCH` 与 Windows `ReadConsoleInputJob` 的 `WINDOW_BUFFER_SIZE_EVENT`）和事件循环退出自动恢复机制。需要评估是否应立即将 `unmbt/clack/term` 的 `NativeTerminal` 迁移至 `core/async/tty` 以消除 `term/native_stub.c`。

## 源码级实证核查（基线：`moon 0.1.20261126`）

通过逐行核查本机标准库 `lib/core/async/tty/tty.mbt`、`tty/ffi.native.mbt`、`stdio/pkg.generated.mbti` 与 `internal/event_loop/stdio.mbt`，确认以下 4 项实质阻碍与语义冲突：

1. **`core/async/stdio` 尚未公开 `is_tty()`，无法替代 `isatty` 判断非交互降级**
   - `tty/ffi.native.mbt:32,46-48` 直接打开控制终端（`/dev/<tty_name>` 或 `CONIN$`/`CONOUT$`），即使进程 `stdin` / `stdout` 被管道重定向（如 `my-cli | cat`），`@tty.open()` 仍可能成功。
   - `internal/event_loop/stdio.mbt:110-112` 虽在初始化阶段已通过 `kind_of_fd_sync` 计算 `handle.kind`，但 `stdio/pkg.generated.mbti` 仅公开 `fd()`，未暴露 `is_tty()`。现阶段迁移仍需保留 `isatty` C stub，无法实现真正的零 C stub。
2. **Windows `ENABLE_QUICK_EDIT_MODE` 清除与退出恢复缺陷**
   - `tty/tty.mbt:461-468` 在 `make_raw()` 中强制清除 `ENABLE_QUICK_EDIT_MODE` 且未清除默认开启的 `ENABLE_MOUSE_INPUT`，违背 ADR-004 保留内联鼠标选区复制的设计决策，并在部分宿主终端中导致交互期间鼠标事件落入输入缓冲。
   - `tty/tty.mbt:528-530` 的 `leave_raw_mode()` 直接将 `original_state` 写回 `SetConsoleMode`，未按 Win32 API 规范在恢复 `ENABLE_QUICK_EDIT_MODE | ENABLE_INSERT_MODE` 时补齐 `ENABLE_EXTENDED_FLAGS (0x0080)`，可能导致退出后 QuickEdit 无法恢复。
3. **关闭 `OPOST` / 开启 `DISABLE_NEWLINE_AUTO_RETURN` 与现有裸 `\n` 输出路径冲突**
   - `tty/tty.mbt:421,444,474` 对标 `cfmakeraw` 关闭输出换行转换；经代码审计，`prompts/` 下 `spinner.mbt`、`progress.mbt`、`log.mbt`、`stream.mbt`、`task_log.mbt`、`box.mbt` 约 20 处输出使用裸 `\n`，若在 raw mode 期间输出将产生阶梯错位。
4. **`Tty::wait_resize()` 并发模型与信号级清理差异**
   - `tty/tty.mbt:560-582` 明确要求单任务串行调用 `wait_resize()`（内部通过 `BinaryReader::peek` 复用同一读控制器返回 `Event::Input | Event::Resize`），无法直接接入当前 `Terminal` trait 的双任务模型（`read_bytes()` 与后台 `wait_resize()` 并发），且 `Tty::size()` 返回 `(rows, cols)` 而非 `(cols, rows)`。
   - `core/async/tty` 仅在事件循环正常退出钩子中调用 `leave_raw_mode()`，不含 `SIGTERM`/`SIGHUP` 或 Windows `SetConsoleCtrlHandler` 的异常中断恢复，也不会发送 VT 私有模式复位序列（`\x1b[0m\x1b[?2004l\x1b[?25h\x1b[?2026l`）。

## 决策

1. **暂缓（Defer）将 `NativeTerminal` 迁移至 `moonbitlang/core/async/tty`**。
2. **维持并加固 ADR-004 的自研轻量 `term/native_stub.c` 方案**：
   - 通过 P1-3 完成 `#borrow(buf)` 零拷贝 `Bytes` 写入与 `g_clack_raw_depth` 引用计数改造，保持 Windows QuickEdit 保护、POSIX `OPOST` 保留以及 `atexit` / `SetConsoleCtrlHandler` / `SIGTERM`+`SIGHUP` 双保险恢复。
3. **向上游 `moonbitlang/core` 反馈以下 3 项前置改进，待满足后再重新触发迁移评估**：
   - 修复 Windows `leave_raw_mode()` 恢复 `ENABLE_QUICK_EDIT_MODE` 缺少 `ENABLE_EXTENDED_FLAGS` 的问题，并提供面向内联 CLI 的 QuickEdit / `OPOST` 可选参数；
   - 在 `moonbitlang/core/async/stdio` 公开 `Input::is_tty()` 与 `Output::is_tty()`；
   - 在 `clack/term` 演进 `Terminal` trait 为单任务事件流（如 `read_event()`）并统一 `prompts/` 输出换行规范后，再做平滑切换。

## 后果

- 短期内 `NativeTerminal::wait_resize` 仍保持 50ms 轮询（POSIX 配合 `SIGWINCH` 标志位）与约 340 行 `native_stub.c`，但换取了 Windows 鼠标选区/退出恢复 100% 可靠、管道重定向 `NonInteractivePolicy` 语义准确与零回归风险。
