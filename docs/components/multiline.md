# `multiline` — 多行文本输入

> 分类：**输入类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.MultiLineModel`
> [← 上一个：password](password.md) · [组件总览](README.md) · [下一个：date →](date.md)

`multiline` 是专为变更日志摘要、Commit 正文、多行描述等场景打造的多行编辑器。内部以 Unicode 标量数组（`Array[Char]`）存储，安全支持中文、宽字符、Emoji 与多行 Bracketed Paste 粘贴。

---

## 终端渲染预览

```text
  默认模式（show_submit=false，连续按两次 Enter 提交）
  ◆  请输入变更说明
  │  新增流式解析接口
  │  修正 Windows 换行对齐
  └

  提交按钮模式（show_submit=true，按 Tab 切换焦点到 [ submit ]）
  ◆  请输入变更说明
  │  新增流式解析接口
  │  [ submit ]
  └
```

---

## 基础用法

```moonbit
let summary = match
  @clack.multiline(
    "输入 Release Notes（连续按两次 Enter 提交）",
    placeholder="每行一条改动说明...",
    validate=fn(body) {
      if body.trim() == "" {
        Some("发布说明不能为空")
      } else {
        None
      }
    },
  ) {
  Submitted(text) => text
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 启用显式 `[ submit ]` 按钮（允许正文包含空行）

如果你需要用户在正文中输入**多个段落（包含空行）**，请开启 `show_submit=true`。此时单按 `Enter` 永远只换行，用户按 `Tab` 将焦点移到 `[ submit ]` 按钮再按 `Enter` 即可提交：

```moonbit
let description = @clack.multiline(
  "详细描述本次 Breaking Change（支持多段落）",
  show_submit=true,
  initial_value=state.description,
  allow_back~,
  session~,
)
```

---

## API 签名与参数

```moonbit
pub async fn multiline(
  message : String,
  placeholder? : String,
  default_value? : String,
  initial_value~ : String = "",
  show_submit~ : Bool = false,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[String] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `placeholder` | `String?` | `None` | 空缓冲区占位提示 |
| `default_value` | `String?` | `None` | 空提交或非交互降级时的默认文本 |
| `initial_value` | `String` | `""` | 预填多行初始文本（支持含 `\n`） |
| `show_submit` | `Bool` | `false` | `false`：连续两次 `Enter` 提交；`true`：显示 `[ submit ]` 按钮，按 `Tab` 切焦点后回车提交 |
| `validate` | `((String) -> String?)?` | `None` | 同步校验函数 |
| `validate_async` | `(async (String) -> String?)?` | `None` | 异步校验函数 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `↑` / `↓` / `←` / `→` / `Home` / `End` | 在多行文本内自由移动光标 |
| `Enter` | 插入换行；当 `show_submit=false` 时，在空尾行再次按 `Enter` 提交；当 `show_submit=true` 且焦点位于 `[ submit ]` 时提交 |
| `Tab` | 在 `show_submit=true` 时切换编辑区与 `[ submit ]` 按钮焦点 |
| 粘贴（Bracketed Paste） | 保留 `\n`（自动归一化 `\r\n` 为 `\n`）并清洗危险控制字符 |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：依次取非空 `initial_value` 或 `default_value` 并执行校验；无默认值或校验失败时抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.MultiLineModel`）

```moonbit
let model = @core.MultiLineModel(
  "Changelog",
  show_submit=true,
)
```

---

## 相关链接

- 相关组件：[text](text.md) · [note / box](note-and-box.md)
- 延伸指南：[04 多步骤向导与 `moonset` 实战](../guide/04-wizard-flows.md)
