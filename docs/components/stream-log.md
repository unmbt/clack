# `StreamLog` & `stream_*` — 流式分块日志

> 分类：**反馈与进度类** · 所属包：`@clack` / `@clack/prompts`
> [← 上一个：task-log](task-log.md) · [组件总览](README.md) · [下一个：intro / outro / cancel →](intro-outro-cancel.md)

`StreamLog` 面向逐块（chunk-by-chunk）到达的流式文本——例如 AI 模型的流式生成回复、远端 SSE 日志流或长段实时输出。它会自动追踪当前行视觉列宽，抵达终端右边界时优雅换行并自动补齐左侧导轨前缀 `│  `。

---

## 终端渲染预览

```text
  │
  ●  正在生成变更摘要：新增流式解析接口，并修正了 Windows
  │  控制台下的宽字符折行对齐问题。
```

---

## 基础用法

### 1. 增量逐块写入（`StreamLog`）

```moonbit
let stream = @clack.StreamLog::start(kind="info", session~)
stream.write("正在分析变更差异：")
@async.sleep(100)
stream.write("检测到 3 个包需要 patch 升级，")
@async.sleep(100)
stream.write("已自动生成 CHANGELOG 草稿。")
stream.finish()
```

### 2. 一站式数组分块快捷函数（`stream_*`）

```moonbit
@clack.stream_success(
  ["构建完成，", "共耗时 1.42s，", "产物已输出至 _build/native/release。"],
  session~,
)
```

---

## API 签名与参数

### `StreamLog`

```moonbit
pub async fn StreamLog::start(
  kind~ : StringView = "message",
  session? : Session,
) -> StreamLog raise TermError

pub async fn StreamLog::write(
  self : StreamLog,
  chunk : StringView,
) -> Unit raise TermError

pub async fn StreamLog::finish(
  self : StreamLog,
) -> Unit raise TermError
```

`kind` 支持以下语义标识（或任意自定义前缀符号）：

| `kind` 值 | Unicode 符号 | ASCII 符号 | 颜色 |
| :--- | :---: | :---: | :--- |
| `"message"` / `""`（默认） | `│` | `\|` | 灰色 |
| `"info"` | `●` | `•` | 蓝色 |
| `"success"` | `◆` | `*` | 绿色 |
| `"step"` | `◇` | `o` | 绿色 |
| `"warn"` / `"warning"` | `▲` | `!` | 黄色 |
| `"error"` | `■` | `x` | 红色 |

### 快捷函数

```moonbit
pub async fn stream_message(chunks : Array[String], symbol? : StringView, session? : Session) -> Unit raise TermError
pub async fn stream_info(chunks : Array[String], session? : Session) -> Unit raise TermError
pub async fn stream_success(chunks : Array[String], session? : Session) -> Unit raise TermError
pub async fn stream_step(chunks : Array[String], session? : Session) -> Unit raise TermError
pub async fn stream_warn(chunks : Array[String], session? : Session) -> Unit raise TermError
pub async fn stream_warning(chunks : Array[String], session? : Session) -> Unit raise TermError
pub async fn stream_error(chunks : Array[String], session? : Session) -> Unit raise TermError
```

---

## 相关链接

- 相关组件：[log](log.md) · [task-log](task-log.md)
- 延伸指南：[03 反馈排版与异步任务编排](../guide/03-feedback-and-async.md)
