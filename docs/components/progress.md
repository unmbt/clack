# `Progress` — 确定性进度条

> 分类：**反馈与进度类** · 所属包：`@clack` / `@clack/prompts`
> [← 上一个：spinner](spinner.md) · [组件总览](README.md) · [下一个：tasks →](tasks.md)

当你提前知道任务总步数（例如待下载依赖数、待编译模块数）时，`Progress` 提供三种内置样式（`Light` / `Heavy` / `Block`）的确定性进度条，自动同步旋转图标、百分比显示、resize 自适应以及 CI/无障碍里程碑降级。

---

## 终端渲染预览

```text
  Heavy（默认）  ◒  [━━━━━━━━━━━━────────] 60%  已构建 6/10
  Light         ◒  [────────────        ] 60%  已构建 6/10
  Block         ◒  [████████████░░░░░░░░] 60%  已构建 6/10
  完成（stop）   ◇  全部 10 个模块构建完成
```

---

## 基础用法

```moonbit
let total = files.length()
let bar = @clack.Progress(total~, width=32, style=Heavy, session~)

bar.start(message="准备处理文件")
for file in files {
  process_file(file)
  bar.advance(delta=1, message="已处理 \{file}")
}
bar.stop(message="全部 \{total} 个文件处理完成")
```

---

## 进阶用法

### 直接设定绝对进度 `set` 与异常兜底 `fail`

```moonbit
let bar = @clack.Progress(
  total=100,
  width=28,
  style=Block,
  error_message="下载中途失败",
  session~,
)
bar.start(message="连接中...")
try {
  bar.set(25, message="下载元数据 (25%)")
  bar.set(80, message="校验 SHA-256 (80%)")
  bar.set(100, message="解压归档 (100%)")
  bar.stop(message="下载完成")
} catch {
  err => {
    bar.fail(message="下载失败：\{err}")
    raise err
  }
}
```

---

## API 签名与参数

```moonbit
pub(all) enum ProgressStyle {
  Light  // Unicode: ─  / ASCII: -
  Heavy  // Unicode: ━  / ASCII: = （默认）
  Block  // Unicode: █  / ASCII: #
}

pub fn Progress::Progress(
  total~ : Int32,
  width~ : Int32 = 40,
  style~ : ProgressStyle = Heavy,
  cancel_message? : String,
  error_message? : String,
  session? : Session,
) -> Progress
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `total` | `Int32` | *(必填)* | 总任务量（若 `<= 0` 自动钳制为 `1`） |
| `width` | `Int32` | `40` | 进度条视觉字符宽度 |
| `style` | `ProgressStyle` | `Heavy` | 渲染样式：`Light`、`Heavy` 或 `Block` |
| `cancel_message` | `String?` | `None` | `cancel()` 未传消息时的默认文案 |
| `error_message` | `String?` | `None` | `fail()` 未传消息时的默认文案 |
| `session` | `Session?` | `None` | 可选会话配置 |

### 实例方法

| 方法 | 签名 | 说明 |
| :--- | :--- | :--- |
| `start` | `async fn(Self, message? : StringView) -> Unit raise TermError` | 启动进度条 |
| `advance` | `async fn(Self, delta? : Int32, message? : StringView) -> Unit raise TermError` | 累加进度（默认 `delta=1`）并可选更新消息 |
| `set` | `async fn(Self, Int32, message? : StringView) -> Unit raise TermError` | 直接设置当前进度值并刷新显示 |
| `message` | `async fn(Self, StringView) -> Unit raise TermError` | 仅更新右侧文案不改变进度值 |
| `stop` | `async fn(Self, message? : StringView) -> Unit nocancel` | 成功收尾并打印绿色 `◇` 行 |
| `fail` | `async fn(Self, message? : StringView) -> Unit nocancel` | 失败收尾并打印红色 `■` 行 |
| `cancel` | `async fn(Self, message? : StringView) -> Unit nocancel` | 取消收尾 |
| `clear` | `async fn(Self) -> Unit nocancel` | 无痕清除进度条 |
| `is_cancelled` | `fn(Self) -> Bool` | 查询是否已取消 |

---

## 相关链接

- 相关组件：[spinner](spinner.md) · [tasks](tasks.md) · [task-log](task-log.md)
- 延伸指南：[03 反馈排版与异步任务编排](../guide/03-feedback-and-async.md)
