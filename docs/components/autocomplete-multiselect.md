# `autocomplete_multiselect` — 模糊搜索多选

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.AutocompleteMultiSelectModel[T]`
> [← 上一个：autocomplete](autocomplete.md) · [组件总览](README.md) · [下一个：spinner →](spinner.md)

`autocomplete_multiselect` 将实时模糊搜索与多选合二为一——非常适合在几十甚至上百个依赖包、标签或文件路径中快速定位并勾选多项。**修改搜索词只会过滤展示列表，绝不会丢失此前已经勾选的条目！**

---

## 终端渲染预览

```text
  搜索多选态（Active）
  ◆  选择要添加的标签
  │  cl_  (2 matches · 2 selected)
  │  ◼ cli  (命令行工具)
  │  ◻ clack  (终端交互)
  └
```

---

## 基础用法

```moonbit
let tags = match
  @clack.autocomplete_multiselect(
    "选择项目标签",
    [
      @clack.SelectOption("cli", "cli", hint="命令行工具"),
      @clack.SelectOption("ansi", "ansi", hint="终端着色"),
      @clack.SelectOption("wasm", "wasm", hint="WebAssembly"),
      @clack.SelectOption("async", "async", hint="异步并发"),
    ],
    initial_values=["cli"],
    placeholder="输入关键词过滤，方向键导航，空格勾选...",
    required=true,
  ) {
  Submitted(selected) => selected
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 校验勾选数量上限 + 动态 `options_fn`

```moonbit
let reviewers = @clack.autocomplete_multiselect(
  "指定 PR 审核人（最多 3 位）",
  all_members,
  required=true,
  max_items=8,
  validate=fn(picked) {
    if picked.length() > 3 {
      Some("最多只能选择 3 位审核人")
    } else {
      None
    }
  },
  allow_back~,
  session~,
)
```

---

## API 签名与参数

```moonbit
pub async fn[T : Eq + Show] autocomplete_multiselect(
  message : String,
  options : Array[SelectOption[T]],
  initial_indices~ : Array[Int32] = [],
  initial_values? : Array[T],
  placeholder? : String,
  required~ : Bool = false,
  max_items? : Int32,
  filter? : (String, SelectOption[T]) -> Bool,
  options_fn? : (String) -> Array[SelectOption[T]],
  value_to_string? : (T) -> String,
  validate? : (Array[T]) -> String?,
  validate_async? : async (Array[T]) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[Array[T]] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `options` | `Array[SelectOption[T]]` | *(必填)* | 候选数组（`T : Eq + Show`） |
| `initial_indices` | `Array[Int32]` | `[]` | 初始已勾选索引 |
| `initial_values` | `Array[T]?` | `None` | 按值指定初始已勾选集合（优先级高于 `initial_indices`） |
| `placeholder` | `String?` | `None` | 搜索框占位提示 |
| `required` | `Bool` | `false` | 是否强制至少选择 1 项（注意：与 `multiselect` 不同，此处默认为 `false`！） |
| `max_items` | `Int32?` | `None` | 最大可见匹配行数 |
| `filter` | `((String, SelectOption[T]) -> Bool)?` | `None` | 自定义过滤谓词 |
| `options_fn` | `((String) -> Array[SelectOption[T]])?` | `None` | 动态选项生成器 |
| `value_to_string` | `((T) -> String)?` | `None` | 提交摘要格式化函数 |
| `validate` | `((Array[T]) -> String?)?` | `None` | 同步校验函数（入参为已选数组） |
| `validate_async` | `(async (Array[T]) -> String?)?` | `None` | 异步校验函数 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

> [!NOTE]
> 请注意默认值差异：`multiselect` 与 `group_multiselect` 的 `required` 默认为 `true`，而 `autocomplete_multiselect` 与上游 `@clack/prompts` 保持一致，默认 `required=false`（允许零选提交）。如需必选请显式传 `required=true`。

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| 键入字符 / `Backspace` | 实时过滤候选列表（输入模式下按空格键键入空格） |
| `↑` / `↓` | 切入列表导航态并上下移动高亮项 |
| `Space`（列表导航态） | 切换当前高亮项的勾选状态 |
| `Enter` | 运行校验并提交全部已勾选的值数组 |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：收集 `initial_values` / `initial_indices` 对应的未禁用项并通过 `required`、`validate`、`validate_async` 校验；不满足时抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.AutocompleteMultiSelectModel[T]`）

```moonbit
let model = @core.AutocompleteMultiSelectModel(
  "Tags",
  options,
  required=true,
)
```

---

## 相关链接

- 相关组件：[autocomplete](autocomplete.md) · [multiselect](multiselect.md) · [group_multiselect](group-multiselect.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
