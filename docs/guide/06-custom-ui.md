# 06 深度自定义 UI 实战（`moon-taze` 逐层拆解）

> [← 上一篇：05 主题系统、Session 与自定义 `Theme`](05-theming-and-sessions.md) · [指南首页](README.md) · [下一篇：07 确定性测试与跨端嵌入 →](07-testing-and-multi-target.md)

当标准的单选/多选/输入框已经无法满足你的产品形态时——比如你需要一个**支持表格对齐、自定义快捷键、多视图钻取、甚至后台异步拉取数据实时刷屏**的交互式终端界面——你**不需要**抛弃 `unmbt/clack` 从头手写 TTY、按键解析、raw mode 保护和行内差分渲染！

本篇先带你理解 `unmbt/clack` 的底层渲染数据流，再从最小 50 行自定义组件起步，最后逐层拆解真实生产项目 **[`unmbt/moon-taze`](https://github.com/unmbt/moon-taze)**（[`moon-taze/cmd/moon-taze/interactive.mbt`](https://github.com/unmbt/moon-taze/blob/master/cmd/moon-taze/interactive.mbt)）如何基于 `unmbt/clack` 实现 1:1 上游 `taze` 交互式依赖更新器。

---

## 1. 底层核心数据流

无论是内置的 `select`、`text`，还是你自定义的复杂 TUI，在 `unmbt/clack` 内部都流经同一条极简清晰的 Elm/TEA 式单向管道：

```mermaid
flowchart LR
  TTY["Terminal<br/>原始字节流 + 窗口大小"] --> KD["KeyDecoder<br/>CSI / UTF-8 / Bracketed Paste"]
  KD --> |"KeyEvent"| Adapter["PromptAdapter[T]<br/>on_key(ev, allow_back) → PromptOutcome[T]?"]
  Adapter --> |"view()"| Spec["FrameSpec<br/>phase + BodyView::CustomLines"]
  Spec --> Theme["Theme::render_frame<br/>自动视口裁剪 slice_viewport_lines"]
  Theme --> Diff["InlineDiffRenderer<br/>行内差分 + Sync Output + Resize 重排"]
  Diff --> TTY
  BG["on_background(redraw)<br/>后台并发任务 / 定时器"] -. "线程安全串行重绘" .-> Diff
```

当你调用 `@clack.run_prompt(adapter, ...)` 时，`unmbt/clack` **自动为你包揽了所有脏活累活**：
- 进入/退出 raw mode、隐藏/恢复物理光标、开关 Bracketed Paste（由 `defer` + `nocancel` 保障万无一失）
- 跨平台按键解析（Win32 / POSIX / Node / `xterm.js`）与 20ms 裸 `Esc` 消歧
- 终端缩放（`wait_resize`）自动重排防花屏
- 行内差分渲染（`InlineDiffRenderer`）与同步输出（DEC mode 2026）防闪烁
- 通过 `BodyView::CustomLines` 免费获得超长列表自动视口滚动裁剪（`slice_viewport_lines`）
- 串行信号量保护的 `redraw()` 回调，让你可以在 `on_background` 协程里放心刷新画面

你只需要专心写两件事：**状态转换 `on_key`** 和 **画面描述 `view`**！

---

## 2. 阶梯 A：50 行写出第一个自定义交互组件（带导轨）

先来看最关键的两个扩展原语（位于 `unmbt/clack/core`）：

```moonbit
// 1. 通用适配器：把任何状态机接入 run_prompt 或 InlineDriver
pub struct PromptAdapter[T] {
  on_key : (KeyEvent, Bool) -> PromptOutcome[T]?
  view : () -> FrameSpec
}

// 2. 自定义行画布 BodyView::CustomLines
BodyView::CustomLines(
  header~ : Array[String],      // 顶部固定不随列表滚动的标题/提示行
  lines~ : Array[String],       // 主体列表行（超屏时围绕 cursor_line 自动滚动裁剪！）
  cursor_line~ : Int32?,        // 当前高亮行索引，用于视口居中/跟随滚动
  footer~ : Array[String],      // 底部固定不随列表滚动的状态栏/错误栏/Loading 条
  clear_on_submit~ : Bool,      // 提交或取消时是否整块清空画布
)
```

下面我们写一个带导轨的「**快捷键动作面板（Action Palette）**」，支持上下移动、按 `1`～`9` 数字直达、按 `Enter` 提交：

```moonbit
// moon.pkg 需导入：
//   "unmbt/clack"
//   "unmbt/clack/core" @clack_core
//   "unmbt/clack/ansi" @clack_ansi

///|
struct ActionItem {
  key : Char
  id : String
  label : String
  desc : String
}

///|
struct ActionPaletteModel {
  title : String
  items : Array[ActionItem]
  styler : @clack_ansi.Styler
  mut cursor : Int32
  mut phase : @clack_core.PromptPhase
}

///|
fn ActionPaletteModel::on_key(
  self : ActionPaletteModel,
  ev : @clack_core.KeyEvent,
  allow_back : Bool,
) -> @clack_core.PromptOutcome[String]? {
  if ev.ctrl && (ev.code == Char('c') || ev.code == Char('C')) {
    self.phase = Cancelled
    return Some(Cancelled)
  }
  if allow_back && (ev.code == BackTab || ev.code == Escape) {
    self.phase = Reverted
    return Some(StepBack)
  }
  if self.phase == Initial {
    self.phase = Active
  }
  let total = self.items.length()
  match ev.code {
    Up | Char('k') => self.cursor = (self.cursor - 1 + total) % total
    Down | Char('j') => self.cursor = (self.cursor + 1) % total
    Enter => {
      self.phase = Submitted
      return Some(Submitted(self.items[self.cursor].id))
    }
    Char(ch) if !ev.ctrl && !ev.alt =>
      for i, item in self.items {
        if item.key == ch {
          self.cursor = i
          self.phase = Submitted
          return Some(Submitted(item.id))
        }
      }
    _ => ()
  }
  None
}

///|
fn ActionPaletteModel::view(
  self : ActionPaletteModel,
) -> @clack_core.FrameSpec {
  let s = self.styler
  let rows = self.items.mapi((i, item) => {
    let pointer = if i == self.cursor { s.cyan("❯ ") } else { "  " }
    let badge = s.dim("[\{item.key}] ")
    let name = if i == self.cursor { s.bold(item.label) } else { s.gray(item.label) }
    pointer + badge + name + "  " + s.dim(item.desc)
  })
  {
    phase: self.phase,
    message: self.title,
    body: CustomLines(
      header=[s.dim("↑↓ / j k 移动，数字键直达，Enter 确认")],
      lines=rows,
      cursor_line=Some(self.cursor),
      footer=[],
      clear_on_submit=false,
    ),
    submitted_summary: Some(self.items[self.cursor].label),
    with_guide: true,
    max_rows: None,
  }
}

///|
async fn ask_action(
  session : @clack.Session,
) -> @clack.PromptOutcome[String] raise @clack.TermError {
  let model : ActionPaletteModel = {
    title: "选择要执行的运维动作",
    items: [
      { key: '1', id: "check", label: "Check", desc: "运行静态类型检查" },
      { key: '2', id: "test", label: "Test", desc: "执行全量单元测试" },
      { key: '3', id: "publish", label: "Publish", desc: "打包并发布模块" },
    ],
    styler: session.styler,
    cursor: 0,
    phase: Initial,
  }
  let adapter = @clack_core.PromptAdapter(
    on_key=fn(ev, allow_back) { model.on_key(ev, allow_back) },
    view=fn() { model.view() },
  )
  @clack.run_prompt(adapter, session~)
}
```

运行效果会自然融入 Clack 的导轨时间线里，提交后还会自动折叠成 `◇ 选择要执行的运维动作 / │ Publish`！

---

## 3. 阶梯 B：无框自由画布模式（Frameless Canvas）

如果你连左侧的 Clack 导轨 `◆ / │ / └` 都不想要，希望**完全接管一块自由矩形画布，并且在提交或取消后干干净净把画布抹掉**（不留残留行），只需在 `FrameSpec` 中同时设置三个字段：

```moonbit
{
  phase: self.phase,
  message: "",              // 1. 留空标题
  with_guide: false,        // 2. 关闭导轨
  body: CustomLines(
    header~,
    lines~,
    cursor_line=Some(cur),
    footer~,
    clear_on_submit=true,   // 3. 提交或取消时整块清空画布！
  ),
  submitted_summary: None,
  max_rows: None,
}
```

在 `ClackTheme::render_frame` 中，当检测到 `CustomLines` 且 `!has_guide && spec.message == ""` 时：
- 自动按终端当前高度减去 `header` 与 `footer` 折行高度，算出剩余视口预算 `body_budget`；
- 自动调用 `slice_viewport_lines(lines, cursor_line, cols, body_budget)` 让光标始终保持在可视区域内；
- 当 `phase` 变为 `Submitted | Cancelled` 且 `clear_on_submit=true` 时，返回空数组 `[]`，`InlineDiffRenderer::commit` 会把整个交互画布擦除干净，方便你在后面衔接普通打印或 `@clack.confirm(...)`！

---

## 4. 阶梯 C：生产级压轴案例 — 逐层拆解 `moon-taze`

[`unmbt/moon-taze`](https://github.com/unmbt/moon-taze) 的 `-I` / `--interactive` 模式完整复刻了上游 `taze` 的交互式依赖升级 TUI，其核心代码就在 [`moon-taze/cmd/moon-taze/interactive.mbt`](https://github.com/unmbt/moon-taze/blob/master/cmd/moon-taze/interactive.mbt) 中，**完全建立在 `unmbt/clack` 之上**。

先看它的真实交互界面长什么样：

```text
  视图 1：ListView（主依赖更新列表）
  ┃ ↑↓ to select, space to toggle, → to change version, enter to confirm, a/i all/invert
  ┃
  ┃ moon.mod
  ❯ ◉ unmbt/clack          ^0.1.2  →  ^0.2.0     (minor)   2d ago
    ◯ unmbt/cac            ^0.1.0  →  ^0.1.1     (patch)   5d ago
    ◉ unmbt/moon-manifest  ^0.4.0  →  ^0.5.0     (minor)   1w ago

  ─── 用户按下 →（或 l）钻取进入 ───

  视图 2：VersionPicker（单依赖版本选择器 + 后台实时加载发布年龄）
  ┃ Select a version for unmbt/clack (current 0.1.2)
  ┃ ↑↓ to select, enter/← to confirm, esc to back
  ┃
  ❯ minor    12d ago   0.1.2  →  0.2.0    2d ago
    patch    12d ago   0.1.2  →  0.1.5    4d ago
    latest   12d ago   0.1.2  →  0.2.0    2d ago
  ⠋ Fetching publish dates... (3/8) v0.1.4          ← 后台并发拉取 + 80ms 定时刷新 Footer！
```

下面逐一拆解它最值得借鉴的 **五大核心架构技巧**：

### 技巧 1：单 `run_prompt` 内的多视图状态机（零闪烁切换）

`moon-taze` 并没有为列表和版本选择器开两个嵌套的 `run_prompt`（那样会导致重复进出 raw mode 和闪屏），而是在同一个 `TazeInteractiveModel` 里用枚举建模视图：

```moonbit
priv enum InteractiveViewMode {
  ListView
  VersionPicker(
    dep_id~ : String,
    choices~ : Array[VersionChoice],
    cursor~ : Int32,
  )
}
```

- 在 `ListView` 按 `Right` / `l` → 切换到 `VersionPicker(...)`，`on_key` 返回 `None`（不结束 `run_prompt`），下一帧自动渲染版本选择表。
- 在 `VersionPicker` 按 `Enter` / `Left` → 写回选中的 `target` 与 `diff`，自动勾选该依赖，再切回 `ListView` 并调用 `anchor_cursor_to_id(dep_id)` 把光标精准锚定回刚才那一行。
- 在 `VersionPicker` 按 `Esc` / `q` → 放弃修改，平滑返回 `ListView`（不退出整个 TUI！）。

### 技巧 2：无框 `CustomLines` + 宽字符等宽表格

在 `render_version_picker` 和 `render_list_view` 中，`moon-taze` 把每一列（光标、标签、旧版本年龄、旧版本、箭头 `→`、高亮 diff 新版本、新版本年龄）收集成二维数组 `Array[Array[String]]`，然后利用 `@clack_ansi.display_width` 计算每一列的最大视觉宽度进行左/右对齐，输出 `lines : Array[String]` 交给 `CustomLines`：

```moonbit
{
  phase: self.phase,
  message: "",
  body: CustomLines(
    header~,               // 固定顶部操作提示栏
    lines~,                // 等宽对齐后的表格行（超屏自动滚动）
    cursor_line=Some(v_cursor),
    footer~,               // 正在后台拉取时展示动态 spinner，加载完毕自动消失
    clear_on_submit=true,  // 确认或取消后整块清屏
  ),
  submitted_summary: None,
  with_guide: false,
  max_rows: None,
}
```

### 技巧 3：非阻塞后台异步刷新（`on_background` + `redraw` + 代际令牌 `fetch_gen`）

这是 `moon-taze` 最惊艳的地方！开启 `--timediff` 时，用户按 `→` 进入某个依赖的 `VersionPicker`，可能有几十个历史版本需要联网查询发布时间。如果同步阻塞去查，界面就会卡死几秒钟。

`moon-taze` 借助 `@clack.run_prompt` 的 **`on_background`** 参数完美解决了这个问题：

```moonbit
// 1. 在 on_key 切入 VersionPicker 时（纯同步，0ms 立刻响应！）：
self.mode = VersionPicker(dep_id=dep.id, choices~, cursor=initial_cursor)
self.fetch_gen += 1 // 递增代际令牌，自动作废之前任何未完成的旧请求！
if !tasks.is_empty() {
  self.age_progress = Some({
    gen: self.fetch_gen,
    dep_id: dep.id,
    total: tasks.length(),
    completed: 0,
    current: "",
    spinner_idx: 0,
  })
  // 把待拉取任务放进 pending 槽位
  self.pending_age_fetch = Some((self.fetch_gen, tasks))
}

// 2. 启动 run_prompt，传入 on_background 钩子：
let outcome = @clack_prompts.run_prompt(
  model.as_adapter(),
  on_background=async fn(redraw) noraise {
    // 每次按键重绘后触发；原子取走 pending 任务（防重复拉起）
    if model.take_pending_age_fetch() is Some((my_gen, tasks)) {
      fetch_candidate_ages_live(model, my_gen, tasks, ..., redraw)
    }
  },
  session~,
)
```

而在后台协程 `fetch_candidate_ages_live` 内部，利用标准库 `moonbitlang/core/async` 的结构化并发：

```moonbit
let sem = @async.Semaphore(8) // 最多 8 并发限流
@async.with_task_group(group => {
  // 协程 A：每 80ms 推进一次 footer spinner 帧并调用 redraw()
  group.spawn_bg(no_wait=true, allow_failure=true, async fn() {
    for ;; {
      @async.sleep(80)
      if model.fetch_gen != my_gen { break } // 用户已切走，立即停止！
      match model.age_progress {
        Some(prog) if prog.gen == my_gen && prog.completed < prog.total => {
          prog.spinner_idx = (prog.spinner_idx + 1) % 4
          redraw() // run_prompt 内置 render_lock，安全串行重绘！
        }
        _ => break
      }
    }
  })

  // 协程 B..N：并发拉取每个版本的发布时间，每完成一个就更新缓存并 redraw()
  for task in tasks {
    group.spawn_bg(async fn() {
      sem.acquire()
      defer sem.release()
      if model.fetch_gen != my_gen { return }
      let ts = fetch_version_time(task)
      detail_times[task.key] = ts
      if model.age_progress is Some(prog) && prog.gen == my_gen {
        prog.completed += 1
        prog.current = task.version
        redraw()
      }
    })
  }
}) catch { _ => () }
```

> [!IMPORTANT]
> **为什么「代际令牌（`fetch_gen`）」如此重要？**
> 当用户快速按 `→` 进依赖 A，不等拉完立刻按 `Esc` 退出再按 `→` 进依赖 B 时，旧协程即使晚半秒返回网络响应，看到 `model.fetch_gen != my_gen` 也会静默退出，绝不会把旧进度覆盖到新界面上！

### 技巧 4：`after_key` vs `on_background` 该用哪个？

`run_prompt` 提供了两个异步扩展钩子，分工非常明确：

| 钩子 | 签名 | 执行时机 | 适用场景 |
| :--- | :--- | :--- | :--- |
| `after_key` | `async () -> Unit noraise` | **阻塞式**在每次按键处理后、下一帧渲染前执行 | 极快的本地异步查询（如 `path` 组件按目录读取本地文件系统 `list_dir` 更新候选项） |
| `on_background` | `async (async () -> Unit noraise) -> Unit noraise` | **非阻塞**通过 `group.spawn_bg` 在后台并发执行，并传入锁保护的 `redraw` 回调 | 耗时网络请求、后台轮询、局部动画 Spinner（如 `moon-taze` 的发布年龄拉取） |

### 技巧 5：自定义画布与标准 Clack 组件无缝混编

`moon-taze` 并不把所有东西都硬塞进自定义画布：
1. 先用自定义无框 `run_prompt` 完成复杂的表格勾选与版本钻取；
2. 用户按 `Enter` 后，`clear_on_submit=true` 自动清掉整个交互表格；
3. 打印最终即将写入的变更汇总表；
4. 直接调用标准 `@clack.confirm("Write changes to moon.mod?")` 完成最终确认写盘！

这种**「复杂交互用 `CustomLines`，通用问答用标准 Clack 组件」**的混合范式，能以最小的开发成本获得最高的交互上限。

---

## 下一步

无论是简单的标准问答还是像 `moon-taze` 这样复杂的自定义双视图 TUI，怎样在没有真实终端的 CI 里写出 100% 稳定通过的自动化测试？又该如何把同一套 MoonBit 交互代码搬到浏览器的 `xterm.js` 或纯 `wasm-gc` 里运行？

继续阅读 **[07 确定性测试与跨端嵌入 →](07-testing-and-multi-target.md)**。
