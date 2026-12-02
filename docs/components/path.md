# `path` & `path_with` — 文件与目录路径补全

> 分类：**输入类** · 所属包：`@clack` / `@clack/prompts` · 底层组合：`AutocompleteModel` + `run_prompt(after_key=...)`
> [← 上一个：date](date.md) · [组件总览](README.md) · [下一个：confirm →](confirm.md)

`path` 提供带实时文件系统自动补全的路径选择器（支持 Native `core/async/fs` 与 Node.js `node:fs/promises`）。同时，`path_with` 允许你注入自定义的异步文件系统回调（`exists` / `is_dir` / `list_dir`），非常方便用于**单元测试、浏览器虚拟文件系统或远程 SFTP 路径选择**！

---

## 终端渲染预览

```text
  输入态（Active，实时列出匹配目录/文件）
  ◆  选择输出目录
  │  src/c_
  │  ● src/core
  │  ○ src/cli
  └
```

---

## 基础用法

```moonbit
// 选择任意文件或目录
let config_path = match
  @clack.path(
    "选择配置文件路径",
    root=".",
    initial_value="./",
  ) {
  Submitted(p) => p
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}

// 仅选择目录（directory=true 会自动过滤掉普通文件）
let out_dir = @clack.path(
  "选择导出目录",
  root="./dist",
  directory=true,
  session~,
)
```

---

## 进阶用法：`path_with` 注入虚拟文件系统（100% 离线可测）

借助 `path_with`，无需触碰真实磁盘即可在单元测试或 Web 沙盒中提供路径补全：

```moonbit
///|
async fn ask_virtual_path(
  session : @clack.Session,
) -> @clack.PromptOutcome[String] raise @clack.TermError {
  let fake_entries : Array[@clack.PathEntry] = [
    @clack.PathEntry("src/core", true),
    @clack.PathEntry("src/cli", true),
    @clack.PathEntry("src/main.mbt", false),
  ]
  @clack.path_with(
    "选择虚拟工作区路径",
    exists=async fn(p) { p == "src" || p == "src/" || p == "src/core" },
    is_dir=async fn(p) { p == "src" || p == "src/" || p == "src/core" },
    list_dir=async fn(_dir) { fake_entries },
    root="src",
    directory=false,
    session~,
  )
}
```

---

## API 签名与参数

```moonbit
// 1. 内置宿主文件系统版本（支持 native 与 js）
pub async fn path(
  message : String,
  root? : String,
  directory~ : Bool = false,
  initial_value? : String,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[String] raise TermError

// 2. 自定义文件系统回调版本（适用于单测 / 虚拟文件系统 / 远程目录）
pub async fn path_with(
  message : String,
  exists~ : async (String) -> Bool,
  is_dir~ : async (String) -> Bool,
  list_dir~ : async (String) -> Array[PathEntry],
  root? : String,
  directory~ : Bool = false,
  initial_value? : String,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[String] raise TermError
```

### 关联类型 `PathEntry`

```moonbit
pub struct PathEntry {
  path : String
  is_dir : Bool
}
pub fn PathEntry::PathEntry(String, Bool) -> PathEntry
```

### 参数表

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `root` | `String?` | `None` | 起始根目录路径（缺省时取当前目录） |
| `directory` | `Bool` | `false` | 设为 `true` 时仅列出并补全目录项，过滤普通文件 |
| `initial_value` | `String?` | `None` | 初始输入路径 |
| `exists` / `is_dir` / `list_dir` | 异步回调 | *(仅 `path_with` 必填)* | 判断路径存在、是否目录与列举子项的异步钩子 |
| `validate` | `((String) -> String?)?` | `None` | 同步校验函数 |
| `validate_async` | `(async (String) -> String?)?` | `None` | 异步校验函数 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| 键入路径字符 | 每次按键后经 `after_key` 钩子异步扫描目录并实时更新候选列表 |
| `↑` / `↓` | 在匹配的文件/目录候选中上下移动 |
| `Tab` | 自动将当前高亮候选路径补全到输入框 |
| `Enter` | 提交当前选中的路径（并运行 `validate` / `validate_async`） |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

> [!TIP]
> `path` 内部正是「`AutocompleteModel` + `run_prompt(after_key=...)`」的绝佳范例——想学习如何用 `after_key` 扩展自定义异步组件，可以参考 [06 深度自定义 UI 实战](../guide/06-custom-ui.md)。

---

## 相关链接

- 相关组件：[autocomplete](autocomplete.md) · [text](text.md)
- 延伸指南：[06 深度自定义 UI 实战](../guide/06-custom-ui.md) · [07 确定性测试与跨端嵌入](../guide/07-testing-and-multi-target.md)
