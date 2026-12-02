# `TaskLog` & `TaskLogGroup` — 可折叠滚动任务日志

> 分类：**反馈与进度类** · 所属包：`@clack` / `@clack/prompts`
> [← 上一个：tasks](tasks.md) · [组件总览](README.md) · [下一个：stream-log →](stream-log.md)

当你的 CLI 调用外部构建器、包管理器或测试命令（如 `moon build`、`git`、`npm`）时，子进程往往会倾泻几十上百行日志。`TaskLog` 在运行期把日志限制在清爽的滚动视口（`limit`）内，自动清洗破坏光标/清屏的危险 ANSI 序列（`strip_destructive_ansi`），并在**成功时自动折叠保持界面整洁、失败时自动展开全部日志方便排错**！

---

## 终端渲染预览

```text
  运行态（limit=3，仅滚动展示最新 3 行）       成功收口（retain_log=false 自动折叠）
  ◆  运行集成测试                             ◇  集成测试全部通过
  │  [3/8] checking core...                  │
  │  [4/8] checking term...
  │  [5/8] checking prompts...
  └
```

---

## 基础用法

```moonbit
let tlog = @clack.TaskLog(
  title="运行 moon test",
  limit=5,         // 运行期最多展示最近 5 行
  retain_log=false,// 成功后折叠日志，保持终端整洁
  session~,
)

tlog.start()
tlog.message("compiling unmbt/clack/ansi...")
tlog.message("compiling unmbt/clack/core...")
tlog.message("running 128 tests...")

if all_passed {
  tlog.success("全部 128 个测试通过")
} else {
  // 失败时默认 show_log=true，自动展开完整日志帮助定位问题！
  tlog.error("测试失败，请查看上方日志")
}
```

---

## 进阶用法

### 嵌套分组日志 `TaskLogGroup`

对于包含多个子阶段的构建流程，可以用 `tlog.group("子阶段名")` 在同一个 `TaskLog` 内创建嵌套子日志组：

```moonbit
let tlog = @clack.TaskLog(title="构建工作区", limit=6, session~)
tlog.start()

let build_grp = tlog.group("编译 native 目标")
build_grp.message("building core...")
build_grp.message("linking binary...")
build_grp.success("native 目标编译完成")

let test_grp = tlog.group("运行冒烟测试")
test_grp.message("smoke test #1 ok")
test_grp.success("冒烟测试通过")

tlog.success("工作区构建与验证全部完成", show_log=false)
```

---

## API 签名与参数

### `TaskLog`

```moonbit
pub fn TaskLog::TaskLog(
  title~ : String,
  limit? : Int32,
  spacing~ : Int32 = 1,
  retain_log~ : Bool = false,
  session? : Session,
) -> TaskLog
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `title` | `String` | *(必填)* | 任务日志区块标题 |
| `limit` | `Int32?` | `None` | 运行期最多展示的尾部滚动行数（支持设为 `0` 仅展示标题） |
| `spacing` | `Int32` | `1` | 分组与标题之间的空行间距 |
| `retain_log` | `Bool` | `false` | `success()` 后是否默认保留已打印的日志内容 |
| `session` | `Session?` | `None` | 可选会话配置 |

### 实例方法

| 方法 | 签名 | 说明 |
| :--- | :--- | :--- |
| `start` | `async fn(Self) -> Unit raise TermError` | 启动任务日志区块 |
| `message` | `async fn(Self, StringView, raw? : Bool) -> Unit raise TermError` | 追加日志内容；默认 `raw=false` 自动通过 `@ansi.strip_destructive_ansi` 清除破坏终端的光标/清屏 CSI，但保留字体 SGR 颜色 |
| `group` | `fn(Self, String) -> TaskLogGroup` | 创建一个具名嵌套子日志组 |
| `success` | `async fn(Self, StringView, show_log? : Bool) -> Unit raise TermError` | 成功结束；默认按 `retain_log` 决定是否折叠，可通过 `show_log` 覆盖 |
| `error` | `async fn(Self, StringView, show_log? : Bool) -> Unit raise TermError` | 失败结束；默认展开完整历史日志便于排错 |

### `TaskLogGroup` 方法

- `group.message(text : StringView, raw? : Bool)` — 向该子组写入日志
- `group.success(message : StringView)` — 标记该子组成功完成
- `group.error(message : StringView)` — 标记该子组执行失败

---

## 相关链接

- 相关组件：[stream-log](stream-log.md) · [tasks](tasks.md) · [spinner](spinner.md)
- 延伸指南：[03 反馈排版与异步任务编排](../guide/03-feedback-and-async.md)
