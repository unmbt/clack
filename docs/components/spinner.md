# `Spinner` & `with_spinner` — 加载动画与计时器

> 分类：**反馈与进度类** · 所属包：`@clack` / `@clack/prompts`
> [← 上一个：autocomplete_multiselect](autocomplete-multiselect.md) · [组件总览](README.md) · [下一个：progress →](progress.md)

`Spinner` 提供 1:1 对齐 `@clack/prompts` 的旋转动效（`◒ ◐ ◓ ◑` / ASCII `• o O 0`）、实时计时器（`SpinnerIndicator::Timer`）、动态终端缩放重排、CI/无障碍静默降级以及取消安全清理。日常强烈推荐优先使用高阶封装 **`with_spinner`**。

---

## 终端渲染预览

```text
  运行态（Dots 模式）                  运行态（Timer 模式）               完成态（stop）
  ◒  正在下载索引...                  ◒  正在编译模块 [0m 12s]            ◇  编译完成
  │                                  │                                 │
```

---

## 基础用法（推荐：`with_spinner`）

`with_spinner` 会自动启动后台帧动画，并透传闭包返回值；正常完成时自动 `stop`，抛出异常时自动 `fail`，任务取消时自动 `cancel`：

```moonbit
let total_files : Int32 = @clack.with_spinner(
  "正在扫描工作区...",
  async fn(spinner) {
    @async.sleep(200)
    spinner.message("正在解析 moon.mod 依赖图")
    @async.sleep(200)
    18
  },
  done_message="扫描完成（发现 18 个文件）",
  error_message="扫描工作区失败",
  session~,
)
```

---

## 进阶用法

### 1. 开启实时计时器与自定义帧颜色

```moonbit
let styler = session.styler
let _ = @clack.with_spinner(
  "正在运行集成测试",
  async fn(_spin) { run_long_suite() },
  done_message="全部集成测试通过",
  indicator=Timer, // 在文案右侧显示 [3s] / [1m 12s]
  style_frame=fn(frame) { styler.cyan(frame) },
  on_cancel=fn() { cleanup_temp_dir() },
  session~,
)
```

### 2. 手动控制 `Spinner` 生命周期（支持 `clear()` 无痕清除）

如果你需要在完成时不留一行状态记录（直接抹去 spinner），或按需手动调用 `tick()`（如测试中），可直接实例化 `Spinner`：

```moonbit
let spin = @clack.Spinner(
  frames=["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"],
  interval_ms=80,
  session~,
)
spin.start("正在检查登录状态")
spin.tick()
spin.clear() // 擦除当前 spinner 行，不留下历史痕迹
```

---

## API 签名与参数

### `with_spinner`

```moonbit
pub async fn[T] with_spinner(
  start_message : StringView,
  work : async (Spinner) -> T,
  done_message? : StringView,
  error_message? : StringView,
  cancel_message? : StringView,
  indicator? : SpinnerIndicator,
  show_timer? : Bool,
  interval_ms? : Int32,
  style_frame? : (String) -> String,
  on_cancel? : () -> Unit,
  session? : Session,
) -> T
```

### `Spinner` 构造器与方法

```moonbit
pub(all) enum SpinnerIndicator {
  Dots   // 尾部省略号动效（默认）
  Timer  // 实时已耗时计时器 [Xs] / [Xm Ys]
}

pub fn Spinner::Spinner(
  session? : Session,
  frames? : Array[String],
  interval_ms? : Int32,
  indicator~ : SpinnerIndicator = Dots,
  show_timer~ : Bool = false,
  style_frame? : (String) -> String,
  on_cancel? : () -> Unit,
  cancel_message? : String,
  error_message? : String,
) -> Spinner
```

| 方法 | 签名 | 说明 |
| :--- | :--- | :--- |
| `start` | `async fn(Self, StringView) -> Unit raise TermError` | 开始显示加载动画与初始消息 |
| `message` | `fn(Self, StringView) -> Unit` | 动态更新运行中的提示消息（自动去除尾部多余 `.`） |
| `tick` | `async fn(Self) -> Unit raise TermError` | 手动推进一帧（`with_spinner` 会自动定时驱动） |
| `stop` | `async fn(Self, message? : StringView) -> Unit nocancel` | 成功结束并输出绿色 `◇` 完成行 |
| `fail` | `async fn(Self, message? : StringView) -> Unit nocancel` | 失败结束并输出红色 `■` 错误行 |
| `cancel` | `async fn(Self, message? : StringView) -> Unit nocancel` | 取消结束并触发 `on_cancel` 回调 |
| `clear` | `async fn(Self) -> Unit nocancel` | 结束动画并完全擦除该行，不留残留 |
| `is_cancelled` | `fn(Self) -> Bool` | 查询是否已被取消 |

### CI 与无障碍模式行为

- **CI 模式**（`CI=true` 或非 TTY）：停止高频覆写动画，仅在 `start`、`message` 文案变化及 `stop`/`fail` 时各输出一行干净日志，防止 CI 日志刷屏。
- **无障碍模式**（`ACCESSIBLE=1`）：使用静态文本并在 `with_spinner` 中按 30 秒心跳汇报进度，兼容屏幕阅读器。

---

## 相关链接

- 相关组件：[progress](progress.md) · [tasks](tasks.md) · [task-log](task-log.md)
- 延伸指南：[03 反馈排版与异步任务编排](../guide/03-feedback-and-async.md)
