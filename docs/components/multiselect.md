# `multiselect` — 多选列表

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.MultiSelectModel[T]`
> [← 上一个：select_key](select-key.md) · [组件总览](README.md) · [下一个：group_multiselect →](group-multiselect.md)

`multiselect` 用于从平铺选项列表中勾选任意数量的条目，支持空格单选切换、`a` 一键全选/取消、`i` 反选、`cursor_at` 初始焦点定位以及 `required` 必选约束。

---

## 终端渲染预览

```text
  多选态（Active）                              提交态（Submitted）
  ◆  选择要启用的插件                            ◇  选择要启用的插件
  │  ◼ Lint  (零警告静态检查)                    │  Lint, Format
  │  ◼ Format  (自动代码格式化)                  │
  │  ◻ Docs  (文档站生成)
  │  ↑/↓ to navigate • Space: select • a: all • i: invert • Enter: confirm
  └
```

---

## 基础用法

```moonbit
let plugins = match
  @clack.multiselect(
    "选择要启用的工具",
    [
      @clack.SelectOption("lint", "Lint", hint="零警告静态检查"),
      @clack.SelectOption("fmt", "Format", hint="自动格式化"),
      @clack.SelectOption("ci", "GitHub Actions", hint="自动化工作流"),
    ],
    initial_values=["lint", "fmt"],
  ) {
  Submitted(items) => items
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 允许空选（`required=false`）与指定初始光标 `cursor_at`

```moonbit
let optional_extras = @clack.multiselect(
  "附加可选组件（可直接回车跳过）",
  [
    @clack.SelectOption("bench", "Benchmarks"),
    @clack.SelectOption("fuzz", "Fuzz Tests"),
    @clack.SelectOption("wasm", "Wasm Demo"),
  ],
  cursor_at="wasm",  // 初始光标停留在 wasm 上
  required=false,    // 允许一项都不选直接按 Enter 提交 []
  max_items=8,
  allow_back~,
  session~,
)
```

---

## API 签名与参数

```moonbit
pub async fn[T : Eq] multiselect(
  message : String,
  options : Array[SelectOption[T]],
  initial_indices~ : Array[Int32] = [],
  initial_values? : Array[T],
  cursor_at? : T,
  required~ : Bool = true,
  max_items? : Int32,
  show_instructions~ : Bool = true,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[Array[T]] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `options` | `Array[SelectOption[T]]` | *(必填)* | 候选项数组（`T : Eq`） |
| `initial_indices` | `Array[Int32]` | `[]` | 默认已勾选的索引列表 |
| `initial_values` | `Array[T]?` | `None` | 按值匹配设置默认勾选集合（优先级高于 `initial_indices`） |
| `cursor_at` | `T?` | `None` | 按值定位初始光标所在行 |
| `required` | `Bool` | `true` | 为 `true` 时至少勾选 1 项才能提交，空提交会显示黄色提示 |
| `max_items` | `Int32?` | `None` | 视口最大可见行数，省略时自适应终端高度 |
| `show_instructions` | `Bool` | `true` | 是否显示底部快捷键提示栏 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `↑` / `↓` / `k` / `j` | 上下移动光标（自动跳过禁用项） |
| `Space` | 切换当前光标所在项的勾选状态 |
| `a` | 全选 / 取消全选所有未禁用项 |
| `i` | 反选所有未禁用项 |
| `Enter` | 提交所有已勾选的 `value` 数组（按原列表顺序） |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：收集 `initial_values`（或 `initial_indices`）对应的未禁用项；若 `required=true` 且结果为空，抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.MultiSelectModel[T]`）

```moonbit
let model = @core.MultiSelectModel(
  "Features",
  [@core.SelectOption("a", "A"), @core.SelectOption("b", "B")],
  initial_indices=[0],
  required=true,
)
```

---

## 相关链接

- 相关组件：[group_multiselect](group-multiselect.md) · [autocomplete_multiselect](autocomplete-multiselect.md) · [select](select.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
