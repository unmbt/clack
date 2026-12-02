# `confirm` — 二元确认开关

> 分类：**选择类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.ConfirmModel`
> [← 上一个：path](path.md) · [组件总览](README.md) · [下一个：select →](select.md)

`confirm` 用于采集二元布尔确认（Yes / No），支持自定义肯定/否定按钮文案、横向或纵向排版，以及 `y`/`n` 单键快选。

---

## 终端渲染预览

```text
  横向模式（默认 vertical=false）         纵向模式（vertical=true）
  ◆  是否立刻写入 moon.mod？               ◆  是否立刻写入 moon.mod？
  │  ● Yes / ○ No                        │  ● Yes
  └                                      │  ○ No
                                         └
```

---

## 基础用法

```moonbit
match @clack.confirm("确定要发布到 mooncakes.io 吗？", initial_value=false) {
  Submitted(true) => publish_now()
  Submitted(false) | Cancelled | StepBack => @clack.cancel(message="已取消发布")
}
```

---

## 进阶用法

### 自定义标签文案与纵向布局

```moonbit
let overwrite = @clack.confirm(
  "目标目录已存在，是否覆盖？",
  initial_value=false,
  active_label="覆盖写入",
  inactive_label="保留原目录",
  vertical=true,
  allow_back~,
  session~,
)
```

---

## API 签名与参数

```moonbit
pub async fn confirm(
  message : String,
  initial_value~ : Bool = true,
  active_label~ : String = "Yes",
  inactive_label~ : String = "No",
  vertical~ : Bool = false,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[Bool] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `initial_value` | `Bool` | `true` | 初始激活选项（`true` 为 `active_label`，`false` 为 `inactive_label`） |
| `active_label` | `String` | `"Yes"` | `true` 对应的展示文案 |
| `inactive_label` | `String` | `"No"` | `false` 对应的展示文案 |
| `vertical` | `Bool` | `false` | `false` 横向并排显示；`true` 上下分两行显示 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `←` / `→` / `↑` / `↓` / `h` / `l` / `Space` / `Tab` | 在 `true` 与 `false` 之间切换 |
| `y` / `Y` | 直接选中 `true` 并提交 |
| `n` / `N` | 直接选中 `false` 并提交 |
| `Enter` | 提交当前高亮选项 |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：直接返回 `Submitted(initial_value)`。
- `NonInteractivePolicy::Fail`：抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.ConfirmModel`）

```moonbit
let model = @core.ConfirmModel(
  "Continue?",
  initial_value=true,
  active_label="Yes",
  inactive_label="No",
)
```

---

## 相关链接

- 相关组件：[select](select.md) · [select_key](select-key.md)
- 延伸指南：[04 多步骤向导与 `moonset` 实战](../guide/04-wizard-flows.md)
