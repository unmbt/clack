# unmbt/clack 用户使用指南

> [← 返回文档中心](../README.md) · [组件手册 →](../components/README.md)

欢迎来到 **`unmbt/clack`** 官方使用指南！
这是一份**渐进式**学习手册：无论你只想给脚本加上两行漂亮的确认与选择，还是要打造类似 [`moonset`](https://github.com/unmbt/moonset) 的多阶段发版向导，抑或像 [`moon-taze`](https://github.com/unmbt/moon-taze) 一样完全自定义双视图异步交互 TUI，都可以按这里由浅入深的路线一步一步掌握。

---

## 学习路线图

```mermaid
flowchart LR
  G1["01 快速开始<br/>安装与首个 CLI"] --> G2["02 交互与校验<br/>选型 / 同步与异步校验"]
  G2 --> G3["03 反馈与异步<br/>Spinner / Progress / TaskLog"]
  G3 --> G4["04 多步骤向导<br/>StepBack & moonset 实战"]
  G4 --> G5["05 主题与会话<br/>双主题 / CI / 自定义 Theme"]
  G5 --> G6["06 自定义 UI 实战<br/>CustomLines & moon-taze 拆解"]
  G6 --> G7["07 测试与跨端<br/>VirtualTerminal / xterm.js / Wasm"]
  G7 --> G8["08 最佳实践与 FAQ<br/>快捷键 / 环境变量 / 排障"]
```

---

## 按你的目标选择起点

| 你现在想做什么？ | 推荐阅读路径 |
| :--- | :--- |
| **第一次接触 `unmbt/clack`，想 5 分钟跑起交互式 CLI** | [01 快速开始](01-getting-started.md) → [02 交互心智模型与校验](02-prompts-and-validation.md) |
| **写代码时想速查某个组件的完整参数与快捷键** | 直接打开 **[组件手册](../components/README.md)**（一组件一页） |
| **开发脚手架、初始化或发版向导（需要「返回上一步」与条件分支）** | [03 反馈与异步编排](03-feedback-and-async.md) → [04 多步骤向导与 `moonset` 实战](04-wizard-flows.md) |
| **定制品牌视觉、切换极简风格或适配 CI 非交互流水线** | [05 主题系统、Session 与自定义 `Theme`](05-theming-and-sessions.md) |
| **突破标准组件限制，做表格、双视图、后台异步刷新的专属 TUI** | [06 深度自定义 UI 实战（`moon-taze` 逐层拆解）](06-custom-ui.md) |
| **给交互式 CLI 写零 PTY 自动化测试，或嵌入浏览器 `xterm.js` / Wasm** | [07 确定性测试与跨端嵌入](07-testing-and-multi-target.md) |
| **查阅全局快捷键、环境变量或解决工具链/终端疑难问题** | [08 最佳实践、快捷键速查与 FAQ](08-cookbook-and-faq.md) |

---

## 环境前置要求

开始之前，请确认你的本地环境满足以下条件：

- **MoonBit 工具链**：`v1.0.0-rc1+`（`moon 0.1.20261126+`），使用新版 `moon.mod` / `moon.pkg` DSL。
- **异步标准库声明**：`unmbt/clack` 零外部第三方依赖，基于标准库 `moonbitlang/core/async`。在调用异步提示的可执行包或测试包中，需要在 `moon.pkg` 里添加：

```moonbit
options(
  "allow-experimental-packages": [ "moonbitlang/core/async" ],
)
```

> [!TIP]
> 如果你只需要在纯函数环境或 `wasm-gc` 目标下使用颜色/宽度工具或无头状态机，可以只导入 `unmbt/clack/ansi` 与 `unmbt/clack/core`，完全不需要引入 `moonbitlang/core/async`！详见 [07 确定性测试与跨端嵌入](07-testing-and-multi-target.md)。

---

## 全篇目录

1. **[01 快速开始](01-getting-started.md)** — 安装依赖、编写第一个交互 CLI、理解 `PromptOutcome` 三态结果与不可变 `Session`
2. **[02 交互心智模型与校验体系](02-prompts-and-validation.md)** — 输入/选择组件家族选型、默认/初始值差异、Bracketed Paste、同步与异步校验（`Validating...`）
3. **[03 反馈排版与异步任务编排](03-feedback-and-async.md)** — 有机串联 `Spinner`、`Progress`、`tasks`、`TaskLog`、`StreamLog`、`note` 与 `box`
4. **[04 多步骤向导与 `moonset` 风格实战](04-wizard-flows.md)** — `run_wizard`、`when` 条件跳过、`StepBack` 历史栈，完整实现 `moonset add` 风格交互流
5. **[05 主题系统、Session 与自定义 `Theme`](05-theming-and-sessions.md)** — `ClackTheme` vs `MinimalTheme`、CI 与无障碍适配、`@ansi.Styler`、装饰器及完全自定义 `Theme`
6. **[06 深度自定义 UI 实战（`moon-taze` 逐层拆解）](06-custom-ui.md)** — `FrameSpec`、`BodyView::CustomLines`、`PromptAdapter`、`run_prompt(on_background=...)` 与生产级双视图 TUI 剖析
7. **[07 确定性测试与跨端嵌入](07-testing-and-multi-target.md)** — `VirtualTerminal` 单测、`CallbackTerminal` + `xterm.js`（Route A）、纯同步 `InlineDriver` + Wasm/Wasm-GC（Route B）
8. **[08 最佳实践、快捷键速查与 FAQ](08-cookbook-and-faq.md)** — 快捷键总表、环境变量行为表、子包按需导入指南与排障 FAQ

---

准备好了吗？让我们从 **[01 快速开始 →](01-getting-started.md)** 出发！
