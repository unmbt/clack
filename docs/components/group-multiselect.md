# `group_multiselect` — 分组多选列表

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.GroupMultiSelectModel[T]`
> [← 上一个：multiselect](multiselect.md) · [组件总览](README.md) · [下一个：autocomplete →](autocomplete.md)

`group_multiselect` 将多选项按语义组织为树形分组，支持**按空格一键全选/取消整组**（`selectable_groups=true`）、高亮激活分组树线以及分组间距控制。它正是复刻 `moonset` / Changesets「`changed packages` / `unchanged packages`」包选择体验的核心组件！

---

## 终端渲染预览

```text
  分组多选态（Active）
  ◆  哪些包受到了本次改动的影响？
  │  ◼ changed packages
  │  │ ◼ unmbt/clack/core  (v0.2.0)
  │  └ ◼ unmbt/clack/prompts  (v0.2.0)
  │  ◻ unchanged packages
  │  │ ◻ unmbt/clack/ansi  (v0.2.0)
  │  └ ◻ unmbt/clack/flow  (v0.2.0)
  └
```

---

## 基础用法

```moonbit
let picked = match
  @clack.group_multiselect(
    "选择要生成的子包",
    [
      @clack.GroupOption("Core", [
        @clack.SelectOption("ansi", "ansi", hint="SGR 着色与宽字符"),
        @clack.SelectOption("core", "core", hint="无头状态机"),
      ]),
      @clack.GroupOption("Adapters", [
        @clack.SelectOption("cli", "cli", hint="原生终端入口"),
        @clack.SelectOption("web", "web", hint="xterm.js 浏览器演示"),
      ]),
    ],
    initial_values=["ansi", "core"],
  ) {
  Submitted(pkgs) => pkgs
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 禁止整组勾选（分组仅作视觉标题）+ 增加分组空行间距

```moonbit
let targets = @clack.group_multiselect(
  "选择发布目标",
  [
    @clack.GroupOption("Native", [
      @clack.SelectOption("linux-x64", "Linux x86_64"),
      @clack.SelectOption("macos-arm64", "macOS arm64"),
    ]),
    @clack.GroupOption("Web", [
      @clack.SelectOption("js", "JavaScript ESM"),
      @clack.SelectOption("wasm", "WebAssembly"),
    ]),
  ],
  selectable_groups=false, // 光标自动跳过分组头，仅在子项间移动
  group_spacing=1,         // 分组之间插入 1 行空白提升可读性
  required=false,
  allow_back~,
  session~,
)
```

---

## API 签名与关联类型

```moonbit
pub async fn[T : Eq] group_multiselect(
  message : String,
  groups : Array[GroupOption[T]],
  initial_values~ : Array[T] = [],
  cursor_at? : T,
  required~ : Bool = true,
  max_items? : Int32,
  selectable_groups~ : Bool = true,
  group_spacing~ : Int32 = 0,
  show_instructions~ : Bool = true,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[Array[T]] raise TermError
```

### 关联类型 `GroupOption[T]`

```moonbit
pub(all) struct GroupOption[T] {
  group : String
  options : Array[SelectOption[T]]
}
pub fn[T] GroupOption::GroupOption(
  group : String,
  options : Array[SelectOption[T]],
) -> GroupOption[T]
```

### 参数表

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `groups` | `Array[GroupOption[T]]` | *(必填)* | 分组选项列表（`T : Eq`） |
| `initial_values` | `Array[T]` | `[]` | 默认已勾选的值集合 |
| `cursor_at` | `T?` | `None` | 按值定位初始光标位置 |
| `required` | `Bool` | `true` | 为 `true` 时至少勾选 1 项方可提交 |
| `max_items` | `Int32?` | `None` | 最大可见行数，超长自动滚动裁剪 |
| `selectable_groups` | `Bool` | `true` | `true` 时光标可停在分组标题上，按 `Space` 一键勾选/取消该组全部可用子项 |
| `group_spacing` | `Int32` | `0` | 分组之间插入的额外空行数 |
| `show_instructions` | `Bool` | `true` | 是否显示底部操作提示 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `↑` / `↓` / `k` / `j` | 在分组标题（若 `selectable_groups=true`）与未禁用子项之间移动 |
| `Space` | 停在子项上：切换单项勾选；停在分组标题上：一键全选或清空该组全部未禁用子项 |
| `a` | 全选 / 取消全选所有分组中的未禁用项 |
| `i` | 反选所有未禁用项 |
| `Enter` | 提交所有已勾选的 `value` 扁平数组 |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：返回 `initial_values` 匹配的未禁用项；若 `required=true` 且为空则抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.GroupMultiSelectModel[T]`）

```moonbit
let model = @core.GroupMultiSelectModel::from_initial_values(
  "Packages",
  groups,
  initial_values=["core"],
  selectable_groups=true,
)
```

---

## 相关链接

- 相关组件：[multiselect](multiselect.md) · [autocomplete_multiselect](autocomplete-multiselect.md)
- 延伸指南：[04 多步骤向导与 `moonset` 实战](../guide/04-wizard-flows.md)
