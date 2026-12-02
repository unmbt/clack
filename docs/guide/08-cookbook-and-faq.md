# 08 最佳实践、快捷键速查与 FAQ

> [← 上一篇：07 确定性测试与跨端嵌入](07-testing-and-multi-target.md) · [指南首页](README.md) · [组件手册 →](../components/README.md)

本篇是你的日常开发案头速查表，汇集了全局快捷键、环境变量影响规则、子包裁剪建议与最常见问题的排查方法。

---

## 1. 全局快捷键速查表

### 通用交互键

| 按键 | 行为 | 备注 |
| :--- | :--- | :--- |
| `Enter` | 确认并提交当前提示 | 若开启校验则先跑 `validate` → `validate_async` |
| `Ctrl+C` | 取消当前提示，返回 `PromptOutcome::Cancelled` | 必定通过 `defer` 恢复终端模式与光标 |
| `Shift+Tab` | 当 `allow_back=true` 时返回 `PromptOutcome::StepBack` | 在 `run_wizard` 中自动跳回上一实际执行步骤 |
| `Esc` | 在普通提示且 `allow_back=true` 时触发 `StepBack`；在 `select`/`confirm` 等场景下依据具体组件行为触发返回或取消 | 含 20ms CSI 序列消歧，避免与方向键冲突 |

### 各组件专属按键

| 组件 | 专属快捷键 |
| :--- | :--- |
| `text` / `password` | `←` / `→` / `Home` / `End` / `Ctrl+A` / `Ctrl+E` 移动光标；`Backspace` / `Delete` 删除；支持 Bracketed Paste |
| `multiline` | `Enter` 换行；`show_submit=false`（默认）时连续两次 `Enter` 提交；`show_submit=true` 时按 `Tab` 聚焦 `[ submit ]` 按钮后按 `Enter` 提交，详见 [multiline 手册](../components/multiline.md) |
| `confirm` | `←` / `→` / `↑` / `↓` / `h` / `l` / `Space` 切换选项；`y` / `Y` 立即选 Yes；`n` / `N` 立即选 No |
| `select` | `↑` / `↓` / `j` / `k` 移动光标（自动跳过 `disabled` 项与视口滚动） |
| `select_key` | 直接按下对应 `SelectKeyOption.key` 字符立即提交；也支持 `↑` / `↓` + `Enter` |
| `multiselect` / `group_multiselect` | `↑` / `↓` / `j` / `k` 移动；`Space` 切换当前项或整组勾选；`a` 全选/取消全选；`i` 反选 |
| `autocomplete` / `autocomplete_multiselect` | 直接键入字符过滤；`↑` / `↓` 在匹配项间移动；`Tab` 补全输入（`complete_on_tab=true`）；多选版可用 `Space` 勾选（导航态） |
| `date` | `←` / `→` / `Tab` 在年/月/日分段间切换；`↑` / `↓` 增减数值；直接输入数字键入日期 |
| `path` / `path_with` | 键入路径实时列出目录候选；`↑` / `↓` 选候选；`Tab` 自动补全当前选中目录或文件 |

---

## 2. 环境变量行为一览表

| 环境变量 | 取值示例 | 影响范围 |
| :--- | :--- | :--- |
| `NO_COLOR` | 任意非空值（如 `1`） | 强制降级 `ColorLevel::None`，全局关闭所有 ANSI 颜色 |
| `FORCE_COLOR` | `0` / `false` / `1` / `2` / `3` | 覆盖自动探测颜色等级（分别为 `None` / `Ansi16` / `Ansi256` / `TrueColor`），优先级低于 `NO_COLOR` |
| `COLORTERM` | `truecolor` / `24bit` | 探测为 `ColorLevel::TrueColor` |
| `TERM` | `dumb` / `xterm-256color` | `dumb` 关闭颜色；含 `256color` 探测为 `Ansi256` |
| `CI` | `true` / `1` | `session.is_ci()` 返回 `true`；`Spinner`/`Progress`/`TaskLog` 降低重绘噪音 |
| `ACCESSIBLE` | `1` / `true`（非空且非 `0`/`false`） | 开启屏幕阅读器友好的无障碍模式 |
| `COLUMNS` / `LINES` | 正整数（如 `120` / `40`） | 在 WASI Wasm 或无法通过 ioctl 获取窗口尺寸的环境中作为终端宽高回退 |

---

## 3. 子包按需导入指南

在绝大多数 CLI 项目中，只导入根包 `"unmbt/clack"` 就够了。当你进入高阶定制或目标裁剪时，可以按需精细导入对应子包：

| 你需要的能力 | 推荐导入的子包 | 目标兼容 |
| :--- | :--- | :--- |
| 日常所有标准提示、`Spinner`、`Progress`、`TaskLog`、`StreamLog`、`run_wizard`、`VirtualTerminal`、`CallbackTerminal` | `"unmbt/clack"` | `native` / `js` / `wasm` |
| 极简单行风格快捷函数（`minimal_session` + 全套提示） | `"unmbt/clack/minimal"` | `native` / `js` / `wasm` |
| 自定义 `Theme` trait、`FrameSpec`、`BodyView::CustomLines`、`KeyEvent`、`KeyCode`、无头 `*Model`、`InlineDriver` | `"unmbt/clack/core"` | `native` / `js` / `wasm` / **`wasm-gc`** |
| 文本着色 `Styler`、`display_width`、`wrap_ansi`、`strip_ansi`、`detect_color_level` | `"unmbt/clack/ansi"` | `native` / `js` / `wasm` / **`wasm-gc`** |
| 自定义 `Terminal` trait 实现或 `default_terminal()` | `"unmbt/clack/term"` | `native` / `js` / `wasm` |

---

## 4. 常见问题与排障 FAQ

### Q1：编译时报错提示 `moonbitlang/core/async` 是实验性包怎么办？

在调用 `@clack` 异步 API 的包（如你的 `cmd/myapp/moon.pkg`）中添加：

```moonbit
options(
  "allow-experimental-packages": [ "moonbitlang/core/async" ],
)
```

同时确保你在 `moon.pkg` 中设置了 `supported_targets = "-all+native+js+wasm"`（或 `"native"`），因为标准库 `core/async` 目前不支持 `wasm-gc`。

### Q2：我想编译到 `wasm-gc`，为什么导入 `unmbt/clack` 会失败？

根包 `unmbt/clack` 依赖 `term` / `prompts` / `flow`（使用了 `core/async`），不支持 `wasm-gc`。
如果你要在 `wasm-gc` 下运行，请**只导入纯函数内核 `"unmbt/clack/ansi"` 和 `"unmbt/clack/core"`**，并使用 `InlineDriver[T]` 推模式驱动界面，详见 [07 确定性测试与跨端嵌入](07-testing-and-multi-target.md) 及 [`cmd/wasm_demo/`](../../cmd/wasm_demo/)。

### Q3：为什么按下裸 `Esc` 键会有约 20ms 的微小停顿？

这是所有 POSIX/ANSI 终端程序都会面对的经典协议歧义：方向键（如 `↑` 是 `\x1b[A`）和 `Shift+Tab`（`\x1b[Z`）全都是以单个字节 `0x1B`（`Esc`）开头的！
`KeyDecoder` 在收到单个 `0x1B` 时无法瞬间断定后续还有没有 `[A`，因此 `run_prompt` 会等待 **20ms**（`read_bytes_with_timeout(term, 20)`）：若 20ms 内有后续字节就组合成方向键/组合键，超时无后续字节才通过 `flush_escape()` 确认为一次裸 `KeyCode::Escape`。20ms 对人眼几乎不可感知，却彻底消除了方向键误触取消的经典 Bug。

### Q4：Windows 控制台下中文、Emoji 和鼠标选择（QuickEdit）表现如何？

`unmbt/clack/term/native_stub.c` 在 Windows 平台原生调用 Win32 Console API：
- 通过 `WriteConsoleW` 直接输出 UTF-16，配合 UTF-8 控制台代码页保障中英文与框线符号 `┌ │ ◆ ◇ └` 准确显示，无需用户手动切 `chcp`；
- 进入交互模式时自动启用 `ENABLE_VIRTUAL_TERMINAL_PROCESSING` 渲染真彩色 ANSI，并在离开时精确恢复进入前的控制台模式（包括用户的 QuickEdit 鼠标选择设置），不会破坏用户的 PowerShell / Windows Terminal 环境。

### Q5：如何让我的 CLI 既支持交互式向导，又支持脚本传参非交互运行？

推荐采用与 `moonset`、`moon-taze` 一致的分层架构：
1. 用命令行解析器（如 [`unmbt/cac`](https://github.com/unmbt/cac)）先解析所有显式 `--flag`；
2. 如果所有必需参数都已通过 flag 给出（或传入了 `--yes`），直接跳过交互执行核心逻辑；
3. 如果缺失必要参数且 `!session.is_interactive()`，结合 `NonInteractivePolicy::Fail` 立即给出清晰报错与非零退出码；
4. 仅在确实需要人工决策且处于 TTY 时，再启动 `@clack.run_wizard` 或自定义 `run_prompt`。

### Q6：在 `async` 交互代码中处理取消（Cancellation）有什么禁忌？

> [!CAUTION]
> 在 MoonBit 中，异步取消是编译器级控制流原语，**严禁试图用 `catch { _ => () }` 吞掉取消信号**，也不要把清理终端状态的代码写在 `catch` 分支里。请始终使用 `defer` / `errdefer` + `nocancel`（例如直接使用 `with_spinner`、`run_prompt`、`run_wizard`，它们内部已做好完整的取消安全保护）。

---

## 延伸阅读

- 需要查阅某个具体组件的完整参数表和快捷键？前往 **[组件手册总览](../components/README.md)**。
- 想了解 `unmbt/clack` 背后的架构决策（ADR）与行内差分算法细节？前往 **[文档中心 · 架构与 SDD 规范](../README.md#三架构与-sdd-工程规范维护者与智能体)**。
