# 07 确定性测试与跨端嵌入（CLI / 浏览器 / Wasm）

> [← 上一篇：06 深度自定义 UI 实战](06-custom-ui.md) · [指南首页](README.md) · [下一篇：08 最佳实践、快捷键速查与 FAQ →](08-cookbook-and-faq.md)

交互式 CLI 最容易被人诟病的问题有两个：**难以自动化测试**（依赖真实 PTY，CI 里经常偶发超时）和**难以跨端复用**（原生 CLI 和网页演示要写两套代码）。

`unmbt/clack` 从底层 `Terminal` 抽象和纯函数 `core` 内核出发，把这两个痛点一次解决。本篇带你掌握：
1. 用 `VirtualTerminal` 编写零 PTY、100% 确定性的交互测试；
2. 浏览器 `xterm.js` 嵌入的**两条官方路线**（Full Async JS vs Pure Sync Wasm / Wasm-GC）；
3. 实现自定义 `Terminal` trait 对接任意远程或嵌入式宿主。

---

## 1. 用 `VirtualTerminal` 编写确定性单元测试

`VirtualTerminal`（位于 `unmbt/clack/term`，根包 `@clack` 已直接重导出）是一个纯内存的 `Terminal` 实现：你把待回放的原始字节数组传进去，它会逐块喂给提示引擎，并完整记录每一帧渲染输出与终端状态。

### 基础示例：测试输入、粘贴、方向键与 `StepBack`

```moonbit
///|
async test "end-to-end scaffold wizard test" {
  // 模拟用户输入序列：
  // 1) 括号粘贴 "my-cli\r\nextra\r\n" → 自动折叠为 "my-cli extra"
  // 2) 回车提交名称
  // 3) 确认框按 'n' 切到 No，按 Shift+Tab (\x1b[Z) 回到上一步？不，这里直接按 'y' 确认
  let vt = @clack.VirtualTerminal(
    [
      b"\x1b[200~my-cli\r\nextra\r\n\x1b[201~",
      b"\r",
      b"\x1b[B", // 下方向键
      b"\r",
    ],
    cols=100,
    rows=30,
    tty=true,
  )
  let session = @clack.Session(term=vt, color_level=None)

  @clack.intro("create-app", session~)
  let name = @clack.text("Project name", session~)
  let target = @clack.select(
    "Target",
    [
      @clack.SelectOption("native", "Native"),
      @clack.SelectOption("js", "JavaScript"),
    ],
    session~,
  )
  @clack.outro("Done!", session~)

  // 1. 断言结构化返回值
  debug_inspect(name, content="Submitted(\"my-cli extra\")")
  debug_inspect(target, content="Submitted(\"js\")")

  // 2. 断言渲染文本
  let rendered = vt.all_output()
  inspect(rendered.contains("┌  create-app"), content="true")
  inspect(rendered.contains("└  Done!"), content="true")

  // 3. 断言终端清理不变量：退出后必定已离开 raw mode！
  inspect(vt.in_raw_mode(), content="false")
}
```

### 常用按键字节速查（写测试必备）

| 按键 | `Bytes` 写法 | 说明 |
| :--- | :--- | :--- |
| Enter | `b"\r"` | 提交当前输入或选项 |
| Space | `b" "` | 多选框切换勾选 |
| Backspace | `b"\x7f"` | 退格删除 |
| Ctrl+C | `b"\x03"` | 触发 `Cancelled` |
| 上 / 下 / 右 / 左 | `b"\x1b[A"` / `b"\x1b[B"` / `b"\x1b[C"` / `b"\x1b[D"` | 方向键导航 |
| Tab / Shift+Tab | `b"\t"` / `b"\x1b[Z"` | 补全 / `StepBack` 回退上一步 |
| 裸 Esc | `b"\x1b"` | 取消或 `StepBack`（20ms 消歧后生效） |
| 括号粘贴 | `b"\x1b[200~内容\x1b[201~"` | 触发 `KeyCode::Paste("内容")` |

### 模拟 CI、无颜色与非 TTY 场景

```moonbit
async test "CI non-interactive fallback" {
  let vt = @clack.VirtualTerminal(
    [],
    tty=false,
    env=Map([("CI", "true"), ("NO_COLOR", "1")]),
  )
  let session = @clack.Session(term=vt, non_interactive=UseDefaults)
  inspect(session.is_ci(), content="true")
  inspect(session.is_interactive(), content="false")

  let res = @clack.text("Name", default_value="ci-default", session~)
  debug_inspect(res, content="Submitted(\"ci-default\")")
}
```

你还可以在测试中检查 `vt.frames()`（每一次 `write_str` 写入的帧数组），以及在自定义并发测试里调用 `vt.set_size(cols, rows)` 验证终端 resize 折行与重排！

---

## 2. 浏览器 `xterm.js` 嵌入的两条官方路线

想在文档网站或 Web IDE 中嵌入真实可交互的 MoonBit CLI 演示？`unmbt/clack` 在仓库 `cmd/` 下提供了两条经过完整实证的路线：

| 对比维度 | 路线 A：Full Async JS（`cmd/web_demo`） | 路线 B：Pure Sync Wasm / Wasm-GC（`cmd/wasm_demo`） |
| :--- | :--- | :--- |
| **编译目标** | `--target js` | `--target wasm` / `--target wasm-gc` |
| **依赖子包** | 完整 `unmbt/clack`（含 `prompts`、`flow`、`Spinner`、`Progress`） | 仅纯内核 `unmbt/clack/ansi` + `unmbt/clack/core` |
| **核心驱动** | `CallbackTerminal` + `core/async/js_async` | `InlineDriver[T]`（同步推模式） |
| **支持能力** | 完整异步交互、定时器动画、`run_wizard`、`on_background` | 单步/多步提示与双主题（零异步、零 WASI 导入、体积极小） |
| **适用场景** | 文档站交互式在线体验、在线 CLI 沙盒 | 对体积敏感或严格禁止 WASI/异步依赖的纯 Wasm 场景 |

### 路线 A：`CallbackTerminal` + `--target js`（推荐主力路线）

参考 [`cmd/web_demo/demo_js.mbt`](../../cmd/web_demo/demo_js.mbt)，只需用 `#export_name` 导出 4 个薄桥接函数，前端 `xterm.js` 直接对接 `onData` 与 `onResize`：

```moonbit
// moon.pkg:
//   import { "moonbitlang/core/async/js_async", "unmbt/clack" }
//   pkgtype(kind: "foreign_library")
//   supported_targets = "js"

pub struct WebDemoHandle {
  priv term : @clack.CallbackTerminal
  priv controller : @js_async.AbortController
  priv done : @js_async.Promise[Unit]
}

#export_name("start_web_demo")
pub fn start_web_demo(
  on_write : (String) -> Unit,
  cols : Int32,
  rows : Int32,
) -> WebDemoHandle {
  let term = @clack.CallbackTerminal(
    on_write=fn(sv) { on_write(sv.to_owned()) },
    cols~,
    rows~,
    tty=true,
  )
  let controller = @js_async.AbortController()
  let done = @js_async.Promise::from_async(
    () => run_my_wizard_on_term(term),
    abort_signal=controller.signal(),
  )
  { term, controller, done, }
}

#export_name("push_web_input")
pub fn push_web_input(handle : WebDemoHandle, data : String) -> Unit {
  handle.term.push_text(data)
}

#export_name("resize_web_demo")
pub fn resize_web_demo(handle : WebDemoHandle, cols : Int32, rows : Int32) -> Unit {
  handle.term.set_size(cols, rows)
}

#export_name("cancel_web_demo")
pub fn cancel_web_demo(handle : WebDemoHandle) -> Unit {
  handle.term.close()
  handle.controller.abort()
  let _ = handle.done
}
```

前端 JS 侧（React / Vue / 原生 HTML）只需几行代码即可跑通：

```js
const handle = start_web_demo((chunk) => xterm.write(chunk), xterm.cols, xterm.rows)
xterm.onData((data) => push_web_input(handle, data))
xterm.onResize(({ cols, rows }) => resize_web_demo(handle, cols, rows))
// 组件卸载时清理：cancel_web_demo(handle)
```

### 路线 B：纯同步 `InlineDriver[T]` + `--target wasm` / `wasm-gc`

如果你希望零 `core/async`、零 WASI 导入、生成极致精简的 `.wasm` 二进制，可以直接使用 `unmbt/clack/core` 的 **`InlineDriver[T]`**（完整实现参考 [`cmd/wasm_demo/session.mbt`](../../cmd/wasm_demo/session.mbt)）：

```moonbit
// 仅依赖 unmbt/clack/ansi 与 unmbt/clack/core（兼容 wasm-gc！）
let model = @core.TextModel("Package name", placeholder="my-app")
let driver = @core.InlineDriver(
  model.as_adapter(),
  theme=@core.ClackTheme(),
  styler=@ansi.Styler(level=TrueColor),
  cols=80,
  rows=24,
  allow_back=false,
  sync_output=true,
)

// 1. 首次启动：拿到首帧 ANSI 字符串写给前端 xterm.js
let first_frame : String = driver.start()

// 2. 每次前端 onData 推送字节过来：同步拿到差分补丁字符串与可选结果
let (patch, outcome) = driver.feed(bytes[:])

// 3. 若前端 20ms 定时器检测到 driver.has_pending_escape() 为真：
let (esc_patch, esc_outcome) = driver.flush_escape()

// 4. 窗口缩放时：
let resize_patch : String = driver.resize(new_cols, new_rows)
```

---

## 3. 对接自定义宿主：实现 `Terminal` Trait

如果你想把 `unmbt/clack` 接入 SSH 服务端（如 `russh`/`libssh` 通道）、WebSocket 远程终端或自研 GUI 终端控件，除了直接复用 `CallbackTerminal`，还可以实现 `unmbt/clack/term` 的开放接口 `Terminal`：

```moonbit
pub(open) trait Terminal {
  fn is_tty(Self) -> Bool
  fn size(Self) -> (Int32, Int32)
  fn env_get(Self, String) -> String?
  async fn enter_raw_mode(Self) -> Unit raise TermError
  async fn leave_raw_mode(Self) -> Unit nocancel
  async fn read_bytes(Self) -> Bytes? raise TermError
  async fn write_str(Self, StringView) -> Unit raise TermError
  async fn write_final(Self, StringView) -> Unit nocancel
  async fn wait_resize(Self) -> (Int32, Int32)? = _
}
```

> [!WARNING]
> **必须遵守的 `nocancel` 清理契约**：
> 注意 `leave_raw_mode` 与 `write_final` 签名都带有 `nocancel` 修饰符。这是因为它们会在 `defer` 清理块中被调用——即使当前协程已被外部取消，终端也必须把 `\x1b[?2004l\x1b[?25h` 写完并恢复终端模式，绝不能在清理中途被取消打断！

---

## 下一步

你已经走完了从入门到高阶自定义 UI 与跨端测试的全部主线。最后一张地图汇总了日常开发最常查阅的**快捷键总表、环境变量行为、子包按需导入建议和排障 FAQ**：
**[08 最佳实践、快捷键速查与 FAQ →](08-cookbook-and-faq.md)**。
