<div align="center">

# ◈ unmbt/clack

**一脉导轨，交互成诗；零依轻量，跨端皆通。**
*One guide rail, effortless flow — zero-dependency CLI prompts & custom TUIs for MoonBit.*

为 [MoonBit](https://www.moonbitlang.com) 而生的零依赖流式交互提示、多步骤向导与自定义 TUI 工具箱
A refined, zero-dependency CLI prompt, wizard & custom TUI toolkit for MoonBit

<br/>

![Version](https://img.shields.io/badge/version-0.2.0-8A7FBA?style=flat-square)
![MoonBit](https://img.shields.io/badge/MoonBit-v1.0.0--rc1%2B-3B82F6?style=flat-square)
![Targets](https://img.shields.io/badge/targets-native%20%7C%20js%20%7C%20wasm%20%7C%20wasm--gc-0EA5E9?style=flat-square)
![Dependencies](https://img.shields.io/badge/deps-zero%20external-2EA44F?style=flat-square)
![License](https://img.shields.io/badge/license-MIT-F59E0B?style=flat-square)

[中文](#-中文) · [English](#-english) · [使用指南 Guide](docs/guide/README.md) · [组件手册 Components](docs/components/README.md) · [交互演示](#-运行交互演示)

</div>

---

<a id="-中文"></a>

## 🇨🇳 中文

### 视觉一瞥

一套代码，两种开箱即用的终端美学——经典的 **Clack 导轨时间线** 与紧凑清爽的 **Minimal 极简风**，并支持自定义 `Theme` 与无框自定义画布（如 `moon-taze` 双视图版本选择器）：

```text
  ClackTheme（默认导轨风）                       MinimalTheme（极简风）
  ┌  create-moon-app                             create-moon-app
  │
  ◇  Project name                                ✔ Project name · my-cli
  │  my-cli                                      ? Target backend ›
  │                                                ❯ Native  fast binary
  ◆  Target backend                                  JavaScript  Node / browser
  │  ● Native  (fast binary)                         WebAssembly  WASI / moonrun
  │  ○ JavaScript  (Node / browser)
  │  ○ WebAssembly  (WASI / moonrun)
  └
```

### 缘起

命令行工具的质感，往往决定于用户敲下第一个回车的那一刻。
**unmbt/clack** 致敬 [`@clack/prompts`](https://github.com/bombshell-dev/clack) v1.9.0 的导轨视觉语言，同时以 MoonBit 原生的无头状态机、行内差分渲染与结构化异步取消原语重写内核——**不引入任何外部第三方依赖**，仅基于 `moonbitlang/core` 与 `moonbitlang/core/async`，即可在原生终端、Node/Deno/Bun、WASI 乃至浏览器 `xterm.js` 与纯 Wasm-GC 中一致流畅地运行。

> [!NOTE]
> **当前状态：`v0.2.0` 全量可用。**
> 完整实现 `@clack/prompts` v1.9.0 1:1 视觉与交互对齐：覆盖全部输入/选择/日期/路径组件、同步与异步校验（`Validating...`）、`Spinner`、`Progress`、`tasks`、`TaskLog`、`StreamLog`、`note`/`box`、支持 `StepBack` 历史回退的 `run_wizard`、双主题（`ClackTheme` / `MinimalTheme`）、`ACCESSIBLE` 无障碍模式、Bracketed Paste 粘贴保护，以及面向复杂自定义 TUI 的 `BodyView::CustomLines` + `run_prompt(on_background=...)` 扩展能力。

### 安装与 30 秒上手

在你的 MoonBit 项目中添加依赖：

```bash
moon add unmbt/clack
```

在可执行包的 `moon.pkg` 中导入 `unmbt/clack` 与 `moonbitlang/core/async`：

```moonbit nocheck
import {
  "moonbitlang/core/async",
  "unmbt/clack",
}

pkgtype(kind: "executable")

options(
  "allow-experimental-packages": [ "moonbitlang/core/async" ],
)
```

下面是一段**直接由 `moon test` 编译并验证通过**的交互示例（使用内置 `VirtualTerminal` 确定性回放按键，真实 CLI 中只需省略 `session~` 即可自动连接终端 TTY）：

```mbt check
///|
async test "README quick interactive example" {
  let vt = @clack.VirtualTerminal([b"demo-app", b"\r", b"\x1b[B", b"\r"])
  let session = @clack.Session(term=vt, color_level=None)
  @clack.intro("create-moon-app", session~)
  let name = @clack.text("Project name", placeholder="my-app", session~)
  let target = @clack.select(
    "Target backend",
    [
      @clack.SelectOption("native", "Native", hint="fast binary"),
      @clack.SelectOption("js", "JavaScript", hint="Node / browser"),
    ],
    session~,
  )
  @clack.outro("Done!", session~)
  debug_inspect(name, content="Submitted(\"demo-app\")")
  debug_inspect(target, content="Submitted(\"js\")")
  inspect(vt.in_raw_mode(), content="false")
}
```

> [!TIP]
> 刚接触 `unmbt/clack`？推荐顺着 **[用户使用指南](docs/guide/README.md)** 从 [01 快速开始](docs/guide/01-getting-started.md) 一步步体验到自定义复杂 TUI。

### 理念

| | 原则 | 释义 |
|:-:|---|---|
| ◈ | **导轨美学，双主题内置** | 默认 1:1 对齐 `@clack/prompts` 导轨视觉，内置 `MinimalTheme` 与 ASCII / `ACCESSIBLE` 降级，亦可自由实现 `Theme` trait。 |
| 🪶 | **零外部依赖** | 仅依托 `moonbitlang/core` + `moonbitlang/core/async`，无 Node/Rust sidecar，原生编译轻量纯净。 |
| 🧠 | **无头内核，状态与渲染解耦** | `ansi` 与 `core` 保持纯函数零 I/O，状态机、主题渲染、行内差分与终端驱动完全正交。 |
| 🛡️ | **终端安全与取消语义** | 通过 `defer` + `nocancel` 确保任意异常、`Ctrl+C` 或异步取消后必定恢复光标、原始模式与括号粘贴。 |
| 🧪 | **确定性可测试** | 内置 `VirtualTerminal` 注入原始字节、粘贴与窗口缩放，CI 无需真实 PTY 即可端到端断言帧输出。 |
| 🌐 | **一码多端** | 一等支持 `native`（Win32/POSIX）、`js`（Node/Deno/Bun/浏览器 `xterm.js`）、`wasm`，纯内核额外兼容 `wasm-gc`。 |

### 组件全景

所有内置组件均配备**独立一页式 API 文档**（含渲染图、示例、完整参数表、快捷键与无头 Model 说明），详见 **[组件手册总览](docs/components/README.md)**：

| 分类 | 组件 | 核心能力 | 文档 |
|---|---|---|---|
| **输入** | `text` · `password` · `multiline` · `date` · `path` / `path_with` | 括号粘贴保护、掩码输入、多行编辑、分段日期校验、文件系统/虚拟目录补全、同步与异步校验 | [text](docs/components/text.md) · [password](docs/components/password.md) · [multiline](docs/components/multiline.md) · [date](docs/components/date.md) · [path](docs/components/path.md) |
| **选择** | `confirm` · `select` · `select_key` · `multiselect` · `group_multiselect` · `autocomplete` · `autocomplete_multiselect` | 滚动视口裁剪、单键快选、分组联动勾选、模糊过滤、动态 `options_fn`、Tab 补全 | [confirm](docs/components/confirm.md) · [select](docs/components/select.md) · [select_key](docs/components/select-key.md) · [multiselect](docs/components/multiselect.md) · [group_multiselect](docs/components/group-multiselect.md) · [autocomplete](docs/components/autocomplete.md) · [autocomplete_multiselect](docs/components/autocomplete-multiselect.md) |
| **反馈与进度** | `Spinner` / `with_spinner` · `Progress` · `tasks` · `TaskLog` · `StreamLog` | 动画/计时器、`Light`/`Heavy`/`Block` 进度条、串行任务清单、可折叠防破坏 ANSI 日志窗口、流式分块输出 | [spinner](docs/components/spinner.md) · [progress](docs/components/progress.md) · [tasks](docs/components/tasks.md) · [task-log](docs/components/task-log.md) · [stream-log](docs/components/stream-log.md) |
| **排版与日志** | `intro` / `outro` / `cancel` · `log_*` · `note` / `box` | 导轨首尾与取消收口、6 级结构化日志、圆角/直角自适应宽度卡片与对齐盒子 | [intro-outro-cancel](docs/components/intro-outro-cancel.md) · [log](docs/components/log.md) · [note-and-box](docs/components/note-and-box.md) |
| **向导编排** | `run_wizard` · `Step` | 不可变状态快照栈、`when` 条件跳过、`Shift+Tab` / `Esc` 历史回退 `StepBack` | [04 多步骤向导与 moonset 实战](docs/guide/04-wizard-flows.md) |
| **自定义 UI** | `Theme` · `PromptAdapter` · `BodyView::CustomLines` · `run_prompt` · `InlineDriver` | 装饰器/全自定义主题、无框自由画布、非阻塞 `on_background` 异步重绘、纯同步 Wasm 推模式 | [05 主题与会话](docs/guide/05-theming-and-sessions.md) · [06 自定义 UI 与 moon-taze 拆解](docs/guide/06-custom-ui.md) |

### 自定义 UI 三阶进阶

除了开箱即用的标准提示组件，`unmbt/clack` 专为真实工程中的复杂交互场景预留了三层渐进式扩展通道：

```mermaid
flowchart LR
  L1["第 1 阶：Session 配置<br/>双主题 / 无导轨 / ASCII / CI 降级"] --> L2["第 2 阶：自定义 Theme Trait<br/>包装或覆写全套视觉与品牌框线"]
  L2 --> L3["第 3 阶：CustomLines + run_prompt<br/>完全接管键盘、多视图画布与后台异步重绘"]
```

- **真实生产案例 — [`unmbt/moon-taze`](https://github.com/unmbt/moon-taze)**：直接基于 `BodyView::CustomLines`（无框画布 + `clear_on_submit`）与 `run_prompt(on_background=...)` 构建了 1:1 上游 `taze` 交互式依赖更新器，支持主列表与版本选择器双视图无缝切换、Vim 键位、宽字符表格对齐以及后台并发拉取发布年龄的实时 Footer Spinner。完整源码拆解见 **[深度自定义 UI 实战](docs/guide/06-custom-ui.md)**。
- **复杂向导案例 — [`unmbt/moonset`](https://github.com/unmbt/moonset) 风格工作流**：按 Git 变更状态分组选择包、单包/多包动态分支、`0.x` 首次升 `1.0.0` 黄色警示框与二次确认、无缝衔接 `StepBack` 回退修改。完整实现见 **[多步骤向导实战](docs/guide/04-wizard-flows.md)**。

### 分层架构与目标支持

```mermaid
flowchart TB
  Root["unmbt/clack<br/>(Root Facade)"]
  Flow["flow<br/>run_wizard / StepBack"]
  Prompts["prompts<br/>Clack API / Spinner / Progress / TaskLog"]
  Minimal["minimal<br/>Compact Single-Line API"]
  Term["term<br/>Terminal / Native / JS / Wasm / Virtual / Callback"]
  Core["core (纯内核)<br/>KeyDecoder / Models / Themes / DiffRenderer / InlineDriver"]
  Ansi["ansi (纯内核)<br/>ColorLevel / Styler / display_width / wrap_ansi"]

  Root --> Flow & Prompts & Term & Core & Ansi
  Flow --> Prompts
  Minimal --> Prompts
  Prompts --> Term & Core & Ansi
  Core --> Ansi
```

| 子包 | 职责 | `native` | `js` | `wasm` | `wasm-gc` |
|---|---|:---:|:---:|:---:|:---:|
| `unmbt/clack/ansi` | SGR 着色、颜色探测、宽字符计算、ANSI 剥离与折行 | ✅ | ✅ | ✅ | ✅ |
| `unmbt/clack/core` | 按键/粘贴解码、全部无头状态机、双主题、差分渲染、`InlineDriver` | ✅ | ✅ | ✅ | ✅ |
| `unmbt/clack/term` | `Terminal` trait、Win32/POSIX/Node/WASI、`VirtualTerminal`、`CallbackTerminal` | ✅ | ✅ | ✅ | — |
| `unmbt/clack/prompts` | 命令式导轨提示、`Session`、`Spinner`、`Progress`、`tasks`、`TaskLog`、`StreamLog` | ✅ | ✅ | ✅ | — |
| `unmbt/clack/minimal` | 极简单行风格快捷入口（`minimal_session` + 全套提示） | ✅ | ✅ | ✅ | — |
| `unmbt/clack/flow` | 声明式多步骤向导 `run_wizard` 与 `StepBack` 历史栈 | ✅ | ✅ | ✅ | — |
| `unmbt/clack` | 根包门面（重导出最常用 API 与类型） | ✅ | ✅ | ✅ | — |

### 运行交互演示

仓库内置三个完整可运行的演示工程，覆盖原生终端与浏览器双路线：

```bash
# 1. 原生终端交互向导（可现场切换 Clack / Minimal 主题，体验 StepBack、Spinner、Progress、Box）
moon run --target native cmd/demo

# 2. 浏览器 Full Async JS 演示（Route A：CallbackTerminal + xterm.js + 完整异步向导与 Spinner）
moon build --target js cmd/web_demo

# 3. 浏览器 Pure Wasm / Wasm-GC 演示（Route B：纯同步 InlineDriver，零 WASI 导入）
moon build --target wasm cmd/wasm_demo
moon build --target wasm-gc cmd/wasm_demo
# 启动本地静态服务器托管仓库根目录，打开 /cmd/web_demo/ 或 /cmd/wasm_demo/ 即可体验
```

### 文档导航

- **新手与进阶指南**：[指南总览](docs/guide/README.md) · [01 快速开始](docs/guide/01-getting-started.md) · [02 交互与校验](docs/guide/02-prompts-and-validation.md) · [03 反馈与异步](docs/guide/03-feedback-and-async.md) · [04 多步骤向导](docs/guide/04-wizard-flows.md) · [05 主题与会话](docs/guide/05-theming-and-sessions.md) · [06 自定义 UI 实战](docs/guide/06-custom-ui.md) · [07 测试与跨端](docs/guide/07-testing-and-multi-target.md) · [08 最佳实践与 FAQ](docs/guide/08-cookbook-and-faq.md)
- **独立组件手册**：[组件全景与选型](docs/components/README.md) · [text](docs/components/text.md) · [password](docs/components/password.md) · [multiline](docs/components/multiline.md) · [date](docs/components/date.md) · [path](docs/components/path.md) · [confirm](docs/components/confirm.md) · [select](docs/components/select.md) · [select_key](docs/components/select-key.md) · [multiselect](docs/components/multiselect.md) · [group_multiselect](docs/components/group-multiselect.md) · [autocomplete](docs/components/autocomplete.md) · [autocomplete_multiselect](docs/components/autocomplete-multiselect.md) · [spinner](docs/components/spinner.md) · [progress](docs/components/progress.md) · [tasks](docs/components/tasks.md) · [task-log](docs/components/task-log.md) · [stream-log](docs/components/stream-log.md) · [intro / outro / cancel](docs/components/intro-outro-cancel.md) · [log](docs/components/log.md) · [note / box](docs/components/note-and-box.md)
- **内部设计与 SDD 规格**：[文档中心](docs/README.md) · [需求规格](docs/spec/requirements.md) · [架构与契约](docs/spec/architecture-and-contracts.md) · [核心算法与终端机制](docs/spec/algorithms-and-mechanisms.md) · [架构决策 ADR](docs/decisions/README.md)

### 参与开发

```bash
moon check --target native --deny-warn
moon check --target js --deny-warn
moon test --target native
moon test --target js
moon info && moon fmt
```

欢迎通过 Issue 与 Pull Request 参与共建。贡献代码前请阅读 [docs/README.md](docs/README.md) 中的 SDD 契约规则。

### 许可

本项目原创代码基于 [MIT](LICENSE) 协议开源。移植或改编自上游 [`bombshell-dev/clack`](https://github.com/bombshell-dev/clack)（npm 包 `@clack/prompts` v1.9.0 与 `@clack/core` v1.6.0）的部分保留其原始 MIT 版权与许可声明，详见 [第三方许可声明](THIRD_PARTY_NOTICES.md) 与 [third_party/clack-MIT.txt](third_party/clack-MIT.txt)。

<div align="right"><a href="#-unmbtclack">↑ 回到顶部</a></div>

---

<a id="-english"></a>

## 🇬🇧 English

### Visual Preview

One codebase, two built-in terminal aesthetics — the signature **Clack guide-rail timeline** and a crisp **Minimal single-line theme**, plus full extensibility via custom `Theme` traits and frameless `CustomLines` canvases:

```text
  ClackTheme (default guide rail)                MinimalTheme (compact single-line)
  ┌  create-moon-app                             create-moon-app
  │
  ◇  Project name                                ✔ Project name · my-cli
  │  my-cli                                      ? Target backend ›
  │                                                ❯ Native  fast binary
  ◆  Target backend                                  JavaScript  Node / browser
  │  ● Native  (fast binary)                         WebAssembly  WASI / moonrun
  │  ○ JavaScript  (Node / browser)
  │  ○ WebAssembly  (WASI / moonrun)
  └
```

### Genesis

The craft of a CLI tool is felt the very moment a user presses Enter.
**unmbt/clack** brings 1:1 [`@clack/prompts`](https://github.com/bombshell-dev/clack) v1.9.0 visual & interactive parity to MoonBit, backed by headless pure state machines, inline diff rendering, and structured async cancellation — with **zero external dependencies**. Built exclusively on `moonbitlang/core` and `moonbitlang/core/async`, it runs cleanly across native terminals, Node.js / Deno / Bun, WASI, browser `xterm.js`, and pure `wasm-gc`.

> [!NOTE]
> **Current status: `v0.2.0` production-ready.**
> Ships full `@clack/prompts` v1.9.0 parity: all input/selection/date/path prompts, sync & async validation (`Validating...`), `Spinner`, `Progress`, `tasks`, `TaskLog`, `StreamLog`, `note`/`box`, `run_wizard` with `StepBack` history, dual themes (`ClackTheme` & `MinimalTheme`), `ACCESSIBLE` mode, Bracketed Paste protection, and custom TUI primitives (`BodyView::CustomLines` + `run_prompt(on_background=...)`).

### Installation & 30-Second Quick Start

Add `unmbt/clack` to your MoonBit project:

```bash
moon add unmbt/clack
```

Import `unmbt/clack` and `moonbitlang/core/async` in your executable package's `moon.pkg`:

```moonbit nocheck
import {
  "moonbitlang/core/async",
  "unmbt/clack",
}

pkgtype(kind: "executable")

options(
  "allow-experimental-packages": [ "moonbitlang/core/async" ],
)
```

Below is an executable wizard example **compiled and verified by `moon test`** using the built-in `VirtualTerminal` (including `Shift+Tab` `StepBack` history navigation). In a real CLI, simply omit `session~` to bind directly to the host TTY:

```mbt check
///|
async test "README wizard with StepBack example" {
  let vt = @clack.VirtualTerminal([
    b"my-cli", b"\r", b"\x1b[Z", b"-v2", b"\r", b"y",
  ])
  let session = @clack.Session(term=vt, color_level=None)
  let steps : Array[@clack.Step[(String, Bool)]] = [
    @clack.Step("name", (st, s, allow_back) => {
      match
        @clack.text("Project name", initial_value=st.0, allow_back~, session=s) {
        Submitted(name) => Submitted((name, st.1))
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),
    @clack.Step("confirm", (st, s, allow_back) => {
      match
        @clack.confirm("Initialize git repository?", allow_back~, session=s) {
        Submitted(ok) => Submitted((st.0, ok))
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),
  ]
  let outcome = @clack.run_wizard(("", false), steps, session~)
  debug_inspect(outcome, content="Submitted((\"my-cli-v2\", true))")
  inspect(vt.in_raw_mode(), content="false")
}
```

### Philosophy

| | Principle | In essence |
|:-:|---|---|
| ◈ | **Guide-rail craft, dual themes** | 1:1 `@clack/prompts` aesthetics by default, built-in `MinimalTheme`, ASCII / `ACCESSIBLE` fallbacks, and an open `Theme` trait. |
| 🪶 | **Zero external dependencies** | Powered solely by `moonbitlang/core` + `moonbitlang/core/async` — no sidecars, tiny native binaries. |
| 🧠 | **Headless pure core** | `ansi` and `core` perform zero I/O; state machines, themes, inline diffing, and terminals stay cleanly orthogonal. |
| 🛡️ | **Terminal safety & cancellation** | `defer` + `nocancel` guarantees raw mode, physical cursor, and Bracketed Paste are always restored on error, `Ctrl+C`, or task cancellation. |
| 🧪 | **Deterministic testing** | `VirtualTerminal` replays raw keystrokes, bracketed pastes, and terminal resizes so CI verifies interactive flows without a real PTY. |
| 🌐 | **Write once, run everywhere** | First-class `native` (Win32/POSIX), `js` (Node/Deno/Bun/browser `xterm.js`), and `wasm`; pure `ansi` & `core` also compile to `wasm-gc`. |

### Component Overview

| Category | Components | Highlights |
|---|---|---|
| **Inputs** | `text` · `password` · `multiline` · `date` · `path` / `path_with` | Bracketed Paste protection, masked input, multiline editor, segmented date validation, filesystem & virtual-FS path completion, sync & async validation |
| **Selection** | `confirm` · `select` · `select_key` · `multiselect` · `group_multiselect` · `autocomplete` · `autocomplete_multiselect` | Viewport scrolling, single-key shortcuts, group-level toggling, fuzzy filtering, dynamic `options_fn`, Tab completion |
| **Feedback & Progress** | `Spinner` / `with_spinner` · `Progress` · `tasks` · `TaskLog` · `StreamLog` | Dots/timer spinners, `Light`/`Heavy`/`Block` progress bars, sequential task runners, collapsible ANSI-safe task logs, chunked streaming logs |
| **Layout & Logging** | `intro` / `outro` / `cancel` · `log_*` · `note` / `box` | Guide-rail framing, 6-level structured logs, rounded/square auto-wrapping notes & aligned boxes |
| **Wizard Orchestration** | `run_wizard` · `Step` | Immutable state snapshot stack, `when` conditional skipping, `Shift+Tab` / `Esc` `StepBack` navigation |
| **Custom UI Primitives** | `Theme` · `PromptAdapter` · `BodyView::CustomLines` · `run_prompt` · `InlineDriver` | Custom themes, frameless interactive canvases with auto viewport slicing, non-blocking `on_background` redraws, pure-sync Wasm push driver |

### Custom UI at a Glance

```mermaid
flowchart LR
  L1["Level 1: Session Options<br/>Clack / Minimal / ASCII / CI Fallback"] --> L2["Level 2: Custom Theme Trait<br/>Wrap or override all prompt chrome"]
  L2 --> L3["Level 3: CustomLines + run_prompt<br/>Full custom keymap, multi-view canvas & live async redraw"]
```

- **Production showcase — [`unmbt/moon-taze`](https://github.com/unmbt/moon-taze)**: Uses `BodyView::CustomLines` (`clear_on_submit=true`, frameless canvas) + `run_prompt(on_background=...)` to deliver a 1:1 upstream `taze` interactive dependency updater with dual views (`ListView` ↔ `VersionPicker`), Vim bindings, ANSI-aware table alignment, and concurrent background release-age fetching with a live footer spinner.
- **Wizard showcase — [`unmbt/moonset`](https://github.com/unmbt/moonset)-style flow**: Combines `group_multiselect` for git-changed packages, conditional branching, warning `note` cards for first `1.0.0` releases, and `run_wizard` `StepBack` navigation.

### Architecture & Target Matrix

```text
unmbt/clack/
├─ ansi/             [Layer 0 · pure · native/js/wasm/wasm-gc] SGR styling, width, ANSI strip & wrap
├─ core/             [Layer 1 · pure · native/js/wasm/wasm-gc] KeyDecoder, models, themes, DiffRenderer, InlineDriver
├─ term/             [Layer 2 · I/O  · native/js/wasm]         Terminal trait, Win32/POSIX/JS/WASI, Virtual & CallbackTerminal
├─ prompts/          [Layer 3A       · native/js/wasm]         Clack prompts, Session, Spinner, Progress, TaskLog, StreamLog
├─ minimal/          [Layer 3B       · native/js/wasm]         Compact single-line prompt facade
├─ flow/             [Layer 3C       · native/js/wasm]         Declarative run_wizard with StepBack history
├─ exports.mbt       [Root Facade    · native/js/wasm]         Curated pub using @clack entry point
└─ cmd/
   ├─ demo/          Native CLI wizard demo
   ├─ web_demo/      Browser xterm.js Full Async JS demo (Route A: CallbackTerminal)
   └─ wasm_demo/     Browser xterm.js Pure Wasm / Wasm-GC demo (Route B: InlineDriver, zero WASI)
```

### Running the Demos

```bash
# 1. Native CLI interactive wizard
moon run --target native cmd/demo

# 2. Browser Full Async JS demo (Route A: CallbackTerminal + Spinner + run_wizard)
moon build --target js cmd/web_demo

# 3. Browser Pure Wasm / Wasm-GC demo (Route B: InlineDriver, zero WASI imports)
moon build --target wasm cmd/wasm_demo
moon build --target wasm-gc cmd/wasm_demo
# Serve the repository root over HTTP and open /cmd/web_demo/ or /cmd/wasm_demo/
```

### Documentation

Full progressive user guides and per-component API manuals (currently in Chinese) live under [`docs/`](docs/README.md):

- **User Guide**: [Overview](docs/guide/README.md) · [Getting Started](docs/guide/01-getting-started.md) · [Prompts & Validation](docs/guide/02-prompts-and-validation.md) · [Feedback & Async](docs/guide/03-feedback-and-async.md) · [Wizard Flows](docs/guide/04-wizard-flows.md) · [Theming & Sessions](docs/guide/05-theming-and-sessions.md) · [Custom UI & `moon-taze`](docs/guide/06-custom-ui.md) · [Testing & Multi-Target](docs/guide/07-testing-and-multi-target.md) · [Cookbook & FAQ](docs/guide/08-cookbook-and-faq.md)
- **Component Reference**: [Component Index](docs/components/README.md) (20 dedicated per-component pages)
- **Engineering Specs & ADRs**: [Docs Hub](docs/README.md) · [Requirements](docs/spec/requirements.md) · [Architecture & Contracts](docs/spec/architecture-and-contracts.md) · [Algorithms](docs/spec/algorithms-and-mechanisms.md) · [ADRs](docs/decisions/README.md)

### Contributing

```bash
moon check --target native --deny-warn
moon check --target js --deny-warn
moon test --target native
moon test --target js
moon info && moon fmt
```

Issues and pull requests are warmly welcome. Please review the SDD contract rules in [docs/README.md](docs/README.md) before modifying public signatures.

### License

Original project code is released under the [MIT License](LICENSE). Portions ported or adapted from upstream [`bombshell-dev/clack`](https://github.com/bombshell-dev/clack) (npm packages `@clack/prompts` v1.9.0 and `@clack/core` v1.6.0) retain their upstream MIT copyright and permission notices; see [Third-party notices](THIRD_PARTY_NOTICES.md) and [third_party/clack-MIT.txt](third_party/clack-MIT.txt).

<div align="center">

<br/>

*一脉导轨，交互成诗；零依轻量，跨端皆通。*
*One guide rail, effortless flow.*

<a href="#-unmbtclack">↑ Back to top</a>

</div>
