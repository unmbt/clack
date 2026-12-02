# `autocomplete` — 模糊搜索单选

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.AutocompleteModel[T]`
> [← 上一个：group_multiselect](group-multiselect.md) · [组件总览](README.md) · [下一个：autocomplete_multiselect →](autocomplete-multiselect.md)

当候选项超过十几个（例如语言列表、时区、命令、工作区模块）时，`autocomplete` 允许用户边打字边实时过滤候选列表，并支持自定义 `filter`、动态 `options_fn`、`Tab` 补全输入框以及同步/异步校验。

---

## 终端渲染预览

```text
  搜索态（Active）                              提交态（Submitted）
  ◆  选择编译目标                               ◇  选择编译目标
  │  wa_  (2 matches)                          │  WebAssembly
  │  ● WebAssembly  (WASI / moonrun)           │
  │  ○ Wasm-GC  (pure core target)
  └
```

---

## 基础用法

```moonbit
let target = match
  @clack.autocomplete(
    "搜索编译目标",
    [
      @clack.SelectOption("native", "Native", hint="单文件原生二进制"),
      @clack.SelectOption("js", "JavaScript", hint="Node / 浏览器 ESM"),
      @clack.SelectOption("wasm", "WebAssembly", hint="WASI / moonrun"),
      @clack.SelectOption("wasm-gc", "Wasm-GC", hint="纯内核目标"),
    ],
    placeholder="键入关键词过滤...",
    complete_on_tab=true,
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

### 1. 自定义 `filter`（同时匹配 `label` 与 `hint`）

```moonbit
let picked = @clack.autocomplete(
  "选择模块",
  module_options,
  filter=fn(query, opt) {
    let q = query.trim().to_lower()
    if q == "" {
      return true
    }
    opt.label.to_lower().contains(q) ||
    opt.hint.unwrap_or("").to_lower().contains(q)
  },
  empty_error="没有找到匹配的模块，请调整关键词",
  session~,
)
```

### 2. 动态候选生成器 `options_fn` + 异步校验

当你希望根据输入词动态构造或排序候选列表时，传入 `options_fn`：

```moonbit
let pkg = @clack.autocomplete(
  "搜索包",
  [],
  options_fn=fn(query) { search_local_index(query) },
  validate_async=async fn(selected) {
    if !is_compatible(selected) {
      Some("该包与当前工具链版本不兼容")
    } else {
      None
    }
  },
  session~,
)
```

---

## API 签名与参数

```moonbit
pub async fn[T : Eq + Show] autocomplete(
  message : String,
  options : Array[SelectOption[T]],
  placeholder? : String,
  initial_user_input~ : String = "",
  initial_value? : T,
  max_items? : Int32,
  complete_on_tab~ : Bool = false,
  filter? : (String, SelectOption[T]) -> Bool,
  options_fn? : (String) -> Array[SelectOption[T]],
  value_to_string? : (T) -> String,
  empty_error~ : String = "No matching option selected",
  validate? : (T) -> String?,
  validate_async? : async (T) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[T] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `options` | `Array[SelectOption[T]]` | *(必填)* | 静态候选数组（`T : Eq + Show`） |
| `placeholder` | `String?` | `None` | 搜索框为空时的占位提示 |
| `initial_user_input` | `String` | `""` | 搜索框预填的初始过滤词 |
| `initial_value` | `T?` | `None` | 初始高亮的选项值 |
| `max_items` | `Int32?` | `None` | 最大可见匹配行数 |
| `complete_on_tab` | `Bool` | `false` | 按 `Tab` 时是否用当前高亮项文案补全搜索框 |
| `filter` | `((String, SelectOption[T]) -> Bool)?` | `None` | 自定义过滤谓词（默认按不区分大小写子串匹配 `label`） |
| `options_fn` | `((String) -> Array[SelectOption[T]])?` | `None` | 根据当前查询词动态计算候选列表 |
| `value_to_string` | `((T) -> String)?` | `None` | 自定义提交摘要与 Tab 补全时的值格式化器 |
| `empty_error` | `String` | `"No matching option selected"` | 无匹配项时敲回车显示的错误提示 |
| `validate` | `((T) -> String?)?` | `None` | 同步校验函数 |
| `validate_async` | `(async (T) -> String?)?` | `None` | 异步校验函数 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| 任意可打印字符 / `Backspace` / 粘贴 | 编辑搜索词并实时过滤候选项 |
| `↑` / `↓` | 在当前过滤结果中上下切换高亮项（跳过禁用项） |
| `Tab` | `complete_on_tab=true` 时将当前高亮项补全至搜索框 |
| `Enter` | 提交当前高亮项（若无匹配项则提示 `empty_error`） |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：基于 `initial_user_input` 与 `initial_value` 计算当前焦点项并执行校验，成功则返回 `Submitted(val)`；无可用项或校验失败则抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.AutocompleteModel[T]`）

```moonbit
let model = @core.AutocompleteModel(
  "Pick module",
  options,
  placeholder="Type to filter...",
  complete_on_tab=true,
)
// 配合 run_prompt(after_key=...) 可在按键后调用 model.set_options(new_opts) 实现异步动态候选！
```

---

## 相关链接

- 相关组件：[autocomplete_multiselect](autocomplete-multiselect.md) · [path](path.md) · [select](select.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
