# 01 快速开始

> [← 指南首页](README.md) · [下一篇：02 交互心智模型与校验 →](02-prompts-and-validation.md)

在这一篇里，你将在 **5 分钟内**从零写出一个带导轨视觉、输入校验与加载动画的 MoonBit 交互式 CLI，并掌握 `unmbt/clack` 最核心的两个概念：**`PromptOutcome[T]`** 与 **`Session`**。

---

## 1. 安装依赖

在你的 MoonBit 模块根目录运行：

```bash
moon add unmbt/clack
```

然后在你的可执行命令包（例如 `cmd/myapp/moon.pkg`）中配置导入：

```moonbit
import {
  "moonbitlang/core/async",
  "unmbt/clack",
}

pkgtype(kind: "executable")

supported_targets = "-all+native+js+wasm"

options(
  "allow-experimental-packages": [ "moonbitlang/core/async" ],
)
```

> [!NOTE]
> `unmbt/clack` 的根包（`exports.mbt`）已通过 `pub using` 重导出了日常开发 95% 所需的提示函数、构造器与类型。绝大多数情况下你只需导入 `"unmbt/clack"` 一个包，无需记忆子包路径。

---

## 2. 编写第一个交互式 CLI

在 `cmd/myapp/main.mbt` 中写入以下代码：

```moonbit
///|
async fn main {
  // 1. 输出导轨开场标题
  @clack.intro("create-moon-app")

  // 2. 单行文本输入（带占位提示与同步校验）
  let project_name = match
    @clack.text(
      "项目名称是什么？",
      placeholder="my-moon-app",
      default_value="my-moon-app",
      validate=fn(value) {
        if value.trim() == "" {
          Some("项目名称不能为空")
        } else {
          None
        }
      },
    ) {
    Submitted(name) => name
    Cancelled | StepBack => {
      @clack.cancel(message="已取消创建")
      return
    }
  }

  // 3. 单选列表
  let target = match
    @clack.select(
      "选择主力编译目标",
      [
        @clack.SelectOption("native", "Native", hint="零依赖单文件二进制"),
        @clack.SelectOption("js", "JavaScript", hint="Node / 浏览器 ESM"),
        @clack.SelectOption("wasm", "WebAssembly", hint="WASI / moonrun"),
      ],
    ) {
    Submitted(t) => t
    Cancelled | StepBack => {
      @clack.cancel(message="已取消创建")
      return
    }
  }

  // 4. 异步加载动画（自动清理终端状态）
  let _ = @clack.with_spinner(
    "正在初始化 \{project_name}...",
    async fn(spinner) {
      @async.sleep(300)
      spinner.message("写入 moon.mod（目标：\{target}）")
      @async.sleep(300)
    },
    done_message="项目骨架已生成",
  )

  // 5. 圆角摘要卡片与结束语
  @clack.note(
    "下一步",
    "cd \{project_name}\nmoon run --target \{target} cmd/myapp",
  )
  @clack.outro("全部就绪，祝编码愉快！")
}
```

运行它：

```bash
moon run --target native cmd/myapp
```

你在终端中会看到一条连贯优雅的导轨时间线：

```text
┌  create-moon-app
│
◇  项目名称是什么？
│  hello-clack
│
◇  选择主力编译目标
│  Native
│
◇  项目骨架已生成
│
◇  下一步 ────────────────────────────────╮
│                                        │
│  cd hello-clack                        │
│  moon run --target native cmd/myapp    │
│                                        │
├────────────────────────────────────────╯
│
└  全部就绪，祝编码愉快！
```

---

## 3. 核心概念一：`PromptOutcome[T]`

`unmbt/clack` 中所有交互式提示函数**不会在用户按 `Ctrl+C` 时抛出异常或直接 `exit(1)`**，而是统一返回强类型三态枚举 `@clack.PromptOutcome[T]`：

```moonbit
pub(all) enum PromptOutcome[T] {
  Submitted(T)  // 用户按 Enter 提交了合法结果
  Cancelled     // 用户按 Ctrl+C 或输入流 EOF 取消
  StepBack      // 当 allow_back=true 时，用户按 Shift+Tab 或 Esc 请求返回上一步
}
```

### 为什么这样设计？

- **显式控制退出流程**：你可以在收到 `Cancelled` 时调用 `@clack.cancel()`、清理临时文件或返回规范的 POSIX 退出码 `130`，绝不留半成品。
- **为多步骤向导铺路**：`StepBack` 是与 `Cancelled` 正交的一等公民信号，[04 多步骤向导](04-wizard-flows.md) 的 `run_wizard` 正是依赖它实现跨步骤历史回退。

### 便捷辅助方法

除了标准 `match`，`PromptOutcome[T]` 还提供常用的便捷方法：

```moonbit
let outcome = @clack.confirm("是否启用 TypeScript 风格严格检查？")

if outcome.is_submitted() {
  // ...
}
let enabled = outcome.unwrap_or(false) // 非 Submitted 时回退默认值
let maybe_flag : Bool? = outcome.to_option()
```

---

## 4. 核心概念二：不可变 `Session`

细心的你可能注意到，刚才的示例里我们没有创建任何全局配置对象。其实每个提示函数都有一个可选参数 `session? : @clack.Session`：

- **省略 `session~`**：每次调用会按需构造一个默认 `Session()`（自动探测宿主终端 TTY、`NO_COLOR`/`FORCE_COLOR`/`COLORTERM`、`ACCESSIBLE` 环境变量，默认启用 `ClackTheme`）。
- **显式创建并传递 `session~`**：推荐在真实 CLI 中在入口处创建一次 `let session = @clack.Session(...)`，再透传给所有提示与向导。

```moonbit
let session = @clack.Session(
  with_guide=true,
  unicode=true,
  cancel_message="操作已中止",
)
@clack.intro("my-cli", session~)
let ok = @clack.confirm("继续执行？", session~)
```

> [!TIP]
> **`Session` 是完全不可变且零全局状态的！**
> 这意味着你可以轻松在同一个进程里同时跑两个不同主题的会话，或者在单元测试里把 `term=vt`（`VirtualTerminal`）塞进 `Session` 实现 100% 并发安全的确定性测试。详见 [05 主题与会话](05-theming-and-sessions.md) 与 [07 确定性测试](07-testing-and-multi-target.md)。

---

## 5. 终端错误边界：`TermError`

所有涉及终端 I/O 的提示函数签名均带有 `raise @clack.TermError`：

```moonbit
pub(all) suberror TermError {
  IoFailure(String)       // 底层控制台读写或系统调用失败
  NotInteractive(String)  // 非 TTY 环境且 non_interactive=Fail 时触发
  EndOfInput              // 底层流意外终止
}
```

在顶层入口捕获它即可给出友好的错误提示与退出码：

```moonbit
try {
  run_cli()
} catch {
  @clack.TermError::NotInteractive(msg) => {
    println("当前非交互式终端：\{msg}，请通过命令行参数传入选项。")
  }
  @clack.TermError::IoFailure(msg) => {
    println("终端 I/O 错误：\{msg}")
  }
  @clack.TermError::EndOfInput => ()
}
```

> [!IMPORTANT]
> **终端状态永远不会被弄脏**：即使你的代码在提示中途抛错、用户狂按 `Ctrl+C` 或外层异步任务被取消，`unmbt/clack` 内部的 `defer` + `nocancel` 清理契约都会保证**必定退出 raw mode、恢复物理光标并关闭 Bracketed Paste**。

---

## 小结与下一步

你已经掌握了 `unmbt/clack` 的安装方式、基本导轨流程、`PromptOutcome[T]` 三态模型和不可变 `Session`。

- 想系统了解所有输入/选择组件怎么选、同步与异步校验怎么写？继续阅读 **[02 交互心智模型与校验体系 →](02-prompts-and-validation.md)**。
- 想立刻查看某个组件的所有参数？随时翻阅 **[组件手册](../components/README.md)**。
