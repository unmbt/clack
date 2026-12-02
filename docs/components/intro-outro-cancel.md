# `intro` / `outro` / `cancel` — 会话首尾与取消收口

> 分类：**排版与日志类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal`
> [← 上一个：stream-log](stream-log.md) · [组件总览](README.md) · [下一个：log →](log.md)

这三个轻量组件构成了 Clack 导轨时间线的**起点**与**两种终点**：用 `intro` 优雅开启导轨，正常结束时用 `outro` 收口，用户中断或主动退出时用 `cancel` 给出醒目的取消落幕。

---

## 终端渲染预览

```text
  正常流程                                 取消流程
  ┌  create-moon-app                      ┌  create-moon-app
  │                                       │
  ...（交互步骤）...                       ■  项目名称
  │                                       │
  └  全部就绪，祝编码愉快！                └  已取消操作
```

---

## 基础用法

```moonbit
@clack.intro("create-moon-app v0.2.0", session~)

match @clack.text("项目名称", session~) {
  Submitted(name) => {
    // ...执行创建逻辑...
    @clack.outro("项目 \{name} 创建完成！", session~)
  }
  Cancelled | StepBack => {
    // 省略 message~ 时自动使用 session.cancel_message（默认 "Canceled"）
    @clack.cancel(message="已取消创建", session~)
  }
}
```

---

## API 签名与参数

```moonbit
pub async fn intro(
  title : StringView,
  session? : Session,
) -> Unit raise TermError

pub async fn outro(
  message : StringView,
  session? : Session,
) -> Unit raise TermError

pub async fn cancel(
  message? : StringView,
  session? : Session,
) -> Unit raise TermError
```

| 函数 | 参数 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `intro` | `title : StringView` | *(必填)* | 会话开场标题（在 `ClackTheme` 下渲染 `┌  title`） |
| `outro` | `message : StringView` | *(必填)* | 正常完成收尾语（在 `ClackTheme` 下渲染 `└  message`） |
| `cancel` | `message? : StringView` | `session.cancel_message` (`"Canceled"`) | 取消提示语（在 `ClackTheme` 下以红色渲染 `└  message`） |
| *(通用)* | `session? : Session` | `Session()` | 自动遵循 `theme`（`ClackTheme` / `MinimalTheme` / 自定义 `Theme`）、`with_guide` 与 `unicode` |

---

## 相关链接

- 相关组件：[log](log.md) · [note / box](note-and-box.md)
- 延伸指南：[01 快速开始](../guide/01-getting-started.md) · [05 主题系统、Session 与自定义 `Theme`](../guide/05-theming-and-sessions.md)
