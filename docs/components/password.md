# `password` — 掩码密码输入

> 分类：**输入类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.PasswordModel`
> [← 上一个：text](text.md) · [组件总览](README.md) · [下一个：multiline →](multiline.md)

`password` 用于采集密码、API Token、发布凭据等敏感字符串。输入内容以掩码字符（默认 `▪`）显示或完全隐藏，提交后仅展示掩码摘要，不会在终端回显明文。

---

## 终端渲染预览

```text
  输入态（Active）                  提交态（Submitted）
  ◆  请输入 API Token               ◇  请输入 API Token
  │  ▪▪▪▪▪▪▪▪▪▪                    │  ▪▪▪▪▪▪▪▪▪▪
  └                                │
```

---

## 基础用法

```moonbit
let token = match
  @clack.password(
    "请输入 Mooncakes Token",
    validate=fn(v) {
      if v.length() < 8 {
        Some("Token 长度不能少于 8 位")
      } else {
        None
      }
    },
  ) {
  Submitted(secret) => secret
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}
```

---

## 进阶用法

### 1. 自定义掩码字符或完全无回显

```moonbit
// 使用 '*' 作为掩码
let pwd1 = @clack.password("管理员密码", mask=Some('*'), session~)

// 完全隐藏（类似 sudo 密码，不显示长度）
let pwd2 = @clack.password("私钥口令", mask=None, session~)
```

### 2. 校验失败自动清空输入 + 异步鉴权

```moonbit
let secret = @clack.password(
  "输入访问密钥",
  clear_on_error=true, // 校验失败自动清空缓冲区，方便重新输入
  validate_async=async fn(key) {
    if !verify_key(key) {
      Some("密钥无效，请重试")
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
pub async fn password(
  message : String,
  mask~ : Char? = Some('▪'),
  clear_on_error~ : Bool = false,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[String] raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `mask` | `Char?` | `Some('▪')` | 掩码字符；`unicode=false` 时自动回退为 `Some('•')`；传 `None` 则完全隐藏输入内容与长度 |
| `clear_on_error` | `Bool` | `false` | 校验失败时是否自动清空当前已输入缓冲区 |
| `validate` | `((String) -> String?)?` | `None` | 同步校验函数 |
| `validate_async` | `(async (String) -> String?)?` | `None` | 异步校验函数（执行期间显示 `Validating...`） |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与安全行为

- 支持与 `text` 相同的光标编辑与 Bracketed Paste 保护（粘贴 Token 时的尾部换行会自动过滤，不会误提交）。
- `Enter` 提交，`Ctrl+C` 取消，`Shift+Tab` / `Esc` 在 `allow_back=true` 时返回 `StepBack`。

> [!WARNING]
> **非交互环境安全策略**：出于安全考虑，即使 `Session` 配置了 `non_interactive=UseDefaults`，`password` 在非 TTY 环境下**始终**抛出 `TermError::NotInteractive`，绝不会静默使用空密码或默认值。在 CI 中请优先从环境变量读取凭据。

---

## 无头状态机（`@core.PasswordModel`）

```moonbit
let model = @core.PasswordModel(
  "Password",
  mask=Some('*'),
  clear_on_error=true,
)
// model.value() 返回明文，model.masked() 返回掩码串
```

---

## 相关链接

- 相关组件：[text](text.md) · [confirm](confirm.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
