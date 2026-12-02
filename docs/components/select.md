# `select` — 单选列表

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.SelectModel[T]`
> [← 上一个：confirm](confirm.md) · [组件总览](README.md) · [下一个：select_key →](select-key.md)

`select` 是强类型的单选列表提示。选项值可以是任意实现了 `Eq` 的自定义枚举或结构体；支持副提示文案 `hint`、禁用项 `disabled`（光标自动跳过）以及长列表视口裁剪 `max_items`。

---

## 终端渲染预览

```text
  选择态（Active）                              提交态（Submitted）
  ◆  选择目标编译后端                            ◇  选择目标编译后端
  │  ● Native  (零依赖原生二进制)                │  JavaScript
  │  ○ JavaScript  (Node / 浏览器)              │
  │  ○ WebAssembly  (WASI)
  └
```

---

## 基础用法

```moonbit
let target = match
  @clack.select(
    "选择主力编译目标",
    [
      @clack.SelectOption("native", "Native", hint="零依赖原生二进制"),
      @clack.SelectOption("js", "JavaScript", hint="Node / 浏览器"),
      @clack.SelectOption("wasm", "WebAssembly", hint="WASI / moonrun"),
    ],
  ) {
  Submitted(t) => t
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 强类型自定义枚举 + 禁用项 + 滚动视口

```moonbit
///|
#derive(Eq, Debug)
enum Preset {
  Minimal
  Full
  Enterprise
}

let preset = @clack.select(
  "选择项目模板",
  [
    @clack.SelectOption(Minimal, "Minimal", hint="仅核心包"),
    @clack.SelectOption(Full, "Full", hint="含 CLI + 测试 + CI 工作流"),
    @clack.SelectOption(Enterprise, "Enterprise", hint="即将推出", disabled=true),
  ],
  initial_value=Full, // 优先按值定位初始光标（覆盖 initial_index）
  max_items=6,        // 选项超过 6 项时自动启用滚动窗口
  allow_back~,
  session~,
)
```

---

## API 签名与关联类型

```moonbit
pub async fn[T : Eq] select(
  message : String,
  options : Array[SelectOption[T]],
  initial_index~ : Int32 = 0,
  initial_value? : T,
  max_items? : Int32,
  show_instructions~ : Bool = true,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[T] raise TermError
```

### 关联类型 `SelectOption[T]`

```moonbit
pub(all) struct SelectOption[T] {
  value : T
  label : String
  hint : String?
  disabled : Bool
}
pub fn[T] SelectOption::SelectOption(
  value : T,
  label : String,
  hint? : String,
  disabled~ : Bool = false,
) -> SelectOption[T]
```

### 参数表

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `options` | `Array[SelectOption[T]]` | *(必填)* | 候选项数组（`T : Eq`） |
| `initial_index` | `Int32` | `0` | 初始光标索引 |
| `initial_value` | `T?` | `None` | 按值匹配定位初始光标；提供时优先级高于 `initial_index` |
| `max_items` | `Int32?` | `None` | 列表最大可见行数，省略时按终端窗口高度自适应裁剪 |
| `show_instructions` | `Bool` | `true` | 是否在列表中展示操作提示 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `↑` / `↓` / `k` / `j` | 循环上下移动光标，自动跳过 `disabled=true` 的选项 |
| `Home` / `End` | 跳转到首/尾可选项目 |
| `Enter` | 提交当前高亮项的 `value` |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：从 `initial_value`（或 `initial_index`）开始寻找第一个未禁用的选项并返回 `Submitted(value)`；若选项为空或全部禁用则抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.SelectModel[T]`）

```moonbit
let model = @core.SelectModel(
  "Pick target",
  [@core.SelectOption("native", "Native"), @core.SelectOption("js", "JS")],
  initial_index=0,
)
```

---

## 相关链接

- 相关组件：[select_key](select-key.md) · [multiselect](multiselect.md) · [autocomplete](autocomplete.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
