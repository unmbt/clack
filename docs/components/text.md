# `text` — 单行文本输入

> 分类：**输入类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.TextModel`
> [← 组件总览](README.md) · [下一个：password →](password.md)

`text` 是最常用的单行自由文本输入提示，内置光标左右编辑、Bracketed Paste 括号粘贴保护（自动将多行粘贴折叠为单行）以及同步 + 异步双级校验。

---

## 终端渲染预览

```text
  输入态（Active）                  校验失败态（Error）                 提交态（Submitted）
  ◆  项目名称                        ▲  项目名称                        ◇  项目名称
  │  my-moon-app                    │  bad name                        │  my-moon-app
  └                                 └  名称不能包含空格                  │
```

---

## 基础用法

```moonbit
let name = match
  @clack.text(
    "项目名称",
    placeholder="my-moon-app",
    default_value="my-moon-app",
  ) {
  Submitted(v) => v
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 1. 组合同步格式校验与异步远端查重

```moonbit
let pkg = @clack.text(
  "包名",
  placeholder="unmbt/my-pkg",
  initial_value=draft_name,
  validate=fn(raw) {
    let s = raw.trim()
    if s == "" {
      Some("包名不能为空")
    } else if !s.contains("/") {
      Some("请使用 <scope>/<name> 格式")
    } else {
      None
    }
  },
  validate_async=async fn(raw) {
    // 校验期间自动显示灰色 Validating... 状态
    if check_exists_remote(raw.trim().to_owned()) {
      Some("该包名已在 registry 中存在")
    } else {
      None
    }
  },
  allow_back~,
  session~,
)
```

### 2. 极简主题调用

```moonbit
// 在 moon.pkg 中导入 "unmbt/clack/minimal"
let name = @minimal.text("Project name", placeholder="my-app")
```

---

## API 签名与参数

```moonbit
pub async fn text(
  message : String,
  placeholder? : String,
  default_value? : String,
  initial_value~ : String = "",
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[String] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `placeholder` | `String?` | `None` | 缓冲区为空时显示的灰色占位文字，不会作为返回值提交 |
| `default_value` | `String?` | `None` | 缓冲区为空直接按 `Enter` 时提交的默认值；非交互降级时也会采用 |
| `initial_value` | `String` | `""` | 预填进编辑缓冲区的真实初始文本（光标置于末尾），常用于向导 `StepBack` 恢复旧输入 |
| `validate` | `((String) -> String?)?` | `None` | 同步校验函数；返回 `None` 通过，返回 `Some(err)` 停留并显示错误 |
| `validate_async` | `(async (String) -> String?)?` | `None` | 同步校验通过后执行的异步校验；执行期间渲染 `Validating...` |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `PromptOutcome::StepBack` |
| `session` | `Session?` | `None` | 可选会话配置，省略时使用默认 `Session()` |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `←` / `→` / `Home` / `End` / `Ctrl+A` / `Ctrl+E` | 在缓冲区内移动光标 |
| `Backspace` / `Delete` | 删除光标前/后一个 Unicode 字符（完整保留宽字符与 Emoji） |
| 粘贴（Bracketed Paste） | 自动将 `\r\n` / `\n` 折叠为空格并插入光标处，不会误触提交 |
| `Enter` | 触发校验并提交（若缓冲区为空且设置了 `default_value` 则提交默认值） |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::Fail`：直接抛出 `TermError::NotInteractive`。
- `NonInteractivePolicy::UseDefaults`：依次取非空 `initial_value` 或 `default_value`，并通过 `validate` / `validate_async` 校验后返回 `Submitted(...)`；若两者均未提供或校验失败则抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.TextModel`）

需要用于纯同步 Wasm / `InlineDriver` 或自定义包装时，可直接使用 `unmbt/clack/core` 的 `TextModel`：

```moonbit
let model = @core.TextModel(
  "Project name",
  placeholder="my-app",
  default_value="my-app",
  initial_value="",
  validate=fn(v) { if v.trim() == "" { Some("Required") } else { None } },
)
let driver = @core.InlineDriver(model.as_adapter())
```

---

## 相关链接

- 相关组件：[password](password.md) · [multiline](multiline.md) · [path](path.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
