# `log_*` — 导轨结构化日志

> 分类：**排版与日志类** · 所属包：`@clack` / `@clack/prompts`
> [← 上一个：intro / outro / cancel](intro-outro-cancel.md) · [组件总览](README.md) · [下一个：note / box →](note-and-box.md)

`log_*` 家族提供 6 种语义化结构日志输出，自动将多行文案精准对齐到 Clack 左侧导轨上，并支持控制前置空行间距 `spacing` 与续行符号 `secondary_symbol`。

---

## 终端渲染预览

```text
  │
  ●  info: 检测到 3 个受影响的模块
  │
  ◆  success: 所有校验通过
  │
  ◇  step: 正在写入 CHANGELOG.md
  │
  ▲  warn: unmbt/legacy 已弃用，自动跳过
  │
  ■  error: 未检测到 MOONCAKES_CREDENTIALS
  │
  │  message: 普通多行说明
  │  第二行也会自动对齐导轨
```

---

## 基础用法

```moonbit
@clack.log_info("检测到 3 个受影响的模块", session~)
@clack.log_success("所有静态校验通过", session~)
@clack.log_step("开始生成发布计划", session~)
@clack.log_warn("unmbt/legacy 已标记忽略", session~)
@clack.log_warning("与 log_warn 等价的别名", session~)
@clack.log_error("未找到凭证文件", session~)
@clack.log_message("普通导轨说明\n支持任意多行", session~)
```

---

## 进阶用法

### 自定义前置空行 `spacing`、自定义图标与续行符

```moonbit
// 紧贴上一行输出（spacing=0），并使用自定义主图标与续行符
@clack.log_message(
  "第一行要点\n第二行补充说明",
  symbol="★",
  spacing=0,
  secondary_symbol="┆",
  session~,
)
```

---

## API 签名与参数

```moonbit
pub async fn log_info(message : StringView, spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn log_success(message : StringView, spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn log_step(message : StringView, spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn log_warn(message : StringView, spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn log_warning(message : StringView, spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn log_error(message : StringView, spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn log_message(message : StringView, symbol~ : StringView = "message", spacing~ : Int32 = 1, secondary_symbol? : StringView, session? : Session) -> Unit raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `StringView` | *(必填)* | 日志内容（支持 `\n` 换行） |
| `symbol` | `StringView` | `"message"` | 仅 `log_message` 可用：可传入预设类型名或任意自定义图标字符串 |
| `spacing` | `Int32` | `1` | 输出该条日志前插入的导轨空行数（设为 `0` 可紧凑衔接） |
| `secondary_symbol` | `StringView?` | `None` | 多行日志从第 2 行起替代默认 `│` 的续行符号 |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 相关链接

- 相关组件：[stream-log](stream-log.md) · [note / box](note-and-box.md) · [intro / outro / cancel](intro-outro-cancel.md)
- 延伸指南：[03 反馈排版与异步任务编排](../guide/03-feedback-and-async.md)
