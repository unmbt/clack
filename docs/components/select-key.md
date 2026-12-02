# `select_key` — 单键快选

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.SelectKeyModel[T]`
> [← 上一个：select](select.md) · [组件总览](README.md) · [下一个：multiselect →](multiselect.md)

`select_key` 为每个选项绑定一个单字符快捷键（例如 `[c]` 继续、`[d]` 预演、`[q]` 退出）。用户按下对应字母**即刻提交，无需再按回车**，非常适合高频运维确认菜单与交互式快捷动作选择。

---

## 终端渲染预览

```text
  选择态（Active）
  ◆  接下来的操作？
  │  [c] Continue  (立即执行脚手架)
  │  [d] Dry run  (仅预览不写盘)
  │  [q] Quit
  └
```

---

## 基础用法

```moonbit
match
  @clack.select_key(
    "接下来的操作？",
    [
      @clack.SelectKeyOption("c", "continue", "Continue", hint="立即执行"),
      @clack.SelectKeyOption("d", "dry_run", "Dry run", hint="仅预览不写盘"),
      @clack.SelectKeyOption("q", "quit", "Quit"),
    ],
  ) {
  Submitted("continue") => run_apply()
  Submitted("dry_run") => run_preview()
  Submitted(_) | Cancelled | StepBack => @clack.cancel()
}
```

---

## 进阶用法

### 区分大小写与禁用特定快捷键

```moonbit
let op = @clack.select_key(
  "选择 Git 同步策略（区分大小写）",
  [
    @clack.SelectKeyOption("p", "pull", "Pull", hint="拉取远端变更"),
    @clack.SelectKeyOption("P", "force_push", "Force Push", hint="高危强推"),
    @clack.SelectKeyOption("r", "rebase", "Rebase", disabled=true),
  ],
  case_sensitive=true,
  allow_back~,
  session~,
)
```

---

## API 签名与关联类型

```moonbit
pub async fn[T : Eq] select_key(
  message : String,
  options : Array[SelectKeyOption[T]],
  initial_index~ : Int32 = 0,
  initial_value? : T,
  case_sensitive~ : Bool = false,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[T] raise TermError
```

### 关联类型 `SelectKeyOption[T]`

```moonbit
pub(all) struct SelectKeyOption[T] {
  key : String
  value : T
  label : String
  hint : String?
  disabled : Bool
}
pub fn[T] SelectKeyOption::SelectKeyOption(
  key : String,
  value : T,
  label : String,
  hint? : String,
  disabled~ : Bool = false,
) -> SelectKeyOption[T]
```

### 参数表

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `options` | `Array[SelectKeyOption[T]]` | *(必填)* | 带按键绑定的选项列表 |
| `initial_index` | `Int32` | `0` | 初始光标索引 |
| `initial_value` | `T?` | `None` | 按值匹配定位初始高亮项 |
| `case_sensitive` | `Bool` | `false` | 按键匹配是否区分大小写（默认忽略大小写） |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| 任意匹配的 `option.key` | 忽略禁用项，立即选中并提交对应 `value` |
| `↑` / `↓` + `Enter` | 同样支持方向键移动光标并回车提交 |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：从 `initial_value`（或 `initial_index`）开始返回首个未禁用项的值；若列表为空或全部禁用则抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.SelectKeyModel[T]`）

```moonbit
let model = @core.SelectKeyModel(
  "Proceed?",
  [
    @core.SelectKeyOption("y", true, "Yes"),
    @core.SelectKeyOption("n", false, "No"),
  ],
)
```

---

## 相关链接

- 相关组件：[select](select.md) · [confirm](confirm.md)
- 延伸指南：[06 深度自定义 UI 实战](../guide/06-custom-ui.md)
