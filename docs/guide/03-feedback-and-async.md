# 03 反馈排版与异步任务编排

> [← 上一篇：02 交互心智模型与校验](02-prompts-and-validation.md) · [指南首页](README.md) · [下一篇：04 多步骤向导与 `moonset` 实战 →](04-wizard-flows.md)

一个真正好用的 CLI，不仅问问题时清晰优雅，**干活的时候更要让用户心中有数**。本篇带你串联 `unmbt/clack` 的全部反馈、进度与排版组件，理解不同耗时场景下该选用哪种呈现方式。

---

## 1. 异步反馈组件选型矩阵

| 你的异步任务长什么样？ | 推荐组件 | 典型案例 | 详细手册 |
| :--- | :--- | :--- | :--- |
| 单项未知耗时操作，需要「正在进行中」动效 | `with_spinner` / `Spinner` | 拉取元数据、检查认证、初始化目录 | [spinner](../components/spinner.md) |
| 已知总步数或总文件数，需要百分比进度条 | `Progress` | 下载 50 个依赖、逐文件编译检查 | [progress](../components/progress.md) |
| 多个前后衔接的固定阶段，每个阶段需要独立勾选 | `tasks` | 脚手架流程：生成文件 → 安装依赖 → Git init | [tasks](../components/tasks.md) |
| 执行外部子进程（如 `moon build` / `git`），输出很多行，希望**成功时折叠、失败时保留日志排错** | `TaskLog` & `TaskLogGroup` | 运行构建/测试命令、批量发布日志 | [task-log](../components/task-log.md) |
| 逐段实时吐出文本流（不覆写、自动沿导轨折行） | `StreamLog` / `stream_*` | AI 流式回复、长日志逐步打印 | [stream-log](../components/stream-log.md) |

---

## 2. 首选 `with_spinner`，而非裸用 `Spinner`

`with_spinner` 是对 `Spinner` 的结构化异步封装——它会自动启动动画、把 `spinner` 句柄传给你的异步闭包、正常返回时调用 `stop(done_message)`、抛出异常时调用 `fail(error_message)`，并在任务被取消时调用 `cancel(cancel_message)`，**彻底杜绝忘记停止动画导致终端错位的问题**。

```moonbit
///|
async fn fetch_registry_index(
  session : @clack.Session,
) -> Int32 {
  @clack.with_spinner(
    "正在连接 mooncakes.io...",
    async fn(spinner) {
      @async.sleep(200)
      spinner.message("正在解析索引列表...")
      @async.sleep(200)
      42
    },
    done_message="索引同步完成（42 个模块）",
    error_message="无法连接注册表",
    indicator=Timer, // 显示实时计时器，也可设为 Dots（默认）
    session~,
  )
}
```

> [!TIP]
> `with_spinner` 会原样透传闭包的返回值（上例返回 `Int32`），你可以像普通函数一样直接 `let count = @clack.with_spinner(...)`。

---

## 3. 串联 `tasks`、`Progress` 与 `TaskLog`

在真实的构建/发布 CLI 中，往往会把多种反馈组件串在同一条导轨下：

```moonbit
///|
async fn run_release_pipeline(
  pkg_names : Array[String],
  run_checks : Bool,
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("release-cli · 自动发布流水线", session~)

  // 1. 串行任务清单：支持 enabled 条件动态跳过某一步
  @clack.tasks(
    [
      @clack.Task("校验工作树洁净度", async fn(_) {
        @async.sleep(120)
        Some("Git 工作树干净")
      }),
      @clack.Task("运行静态检查", enabled=run_checks, async fn(spinner) {
        spinner.message("执行 moon check --deny-warn")
        @async.sleep(200)
        Some("零警告通过")
      }),
    ],
    session~,
  )

  // 2. 确定总量的进度条（支持 Light / Heavy / Block 三种风格）
  let bar = @clack.Progress(
    total=pkg_names.length(),
    width=28,
    style=Block,
    session~,
  )
  bar.start(message="准备打包模块")
  for pkg in pkg_names {
    @async.sleep(120)
    bar.advance(delta=1, message="已打包 \{pkg}")
  }
  bar.stop(message="全部 \{pkg_names.length()} 个模块打包完成")

  // 3. 子进程滚动日志：只展示最近 4 行，成功后折叠，失败则展开完整排错日志
  let tlog = @clack.TaskLog(
    title="执行集成测试",
    limit=4,
    retain_log=false,
    session~,
  )
  tlog.start()
  let unit_group = tlog.group("core tests")
  unit_group.message("running 18 tests...")
  unit_group.message("all assertions passed")
  unit_group.success("core tests passed")
  tlog.success("集成测试全部通过")

  // 4. 关键信息用 note 或 box 高亮框出
  @clack.box(
    "已发布模块：\{pkg_names.join(", ")}\n下一步：检查 GitHub Release 页面",
    title="发布完成",
    rounded=true,
    content_align=Left,
    session~,
  )
  @clack.outro("全部流程已完成！", session~)
}
```

> [!IMPORTANT]
> **`TaskLog` 的防破坏安全机制**：外部命令的 stdout/stderr 常常夹带清屏（`\x1b[2J`）或光标跳转（`\x1b[H`）序列，会把你的 CLI 界面冲得稀烂。`TaskLog::message` 默认会调用 `@clack.strip_destructive_ansi` 自动清洗这些破坏性序列，同时完整保留普通文字颜色（SGR）！只有在确信输出绝对安全时才需传入 `raw=true`。

---

## 4. `log_*` 与 `StreamLog`：结构化日志 vs 流式输出

### 结构化单次日志（`log_*`）

当你想在两个交互步骤之间插入说明、警告或阶段结果时，使用 `log_*` 家族可以自动对齐到同一条导轨上：

```moonbit
@clack.log_info("检测到 3 个受影响的 workspace 模块", session~)
@clack.log_warn("unmbt/legacy 处于弃用状态，已自动跳过", session~)
@clack.log_success("变更计划校验通过", session~)
@clack.log_step("开始写入 CHANGELOG.md", session~)
@clack.log_error("发布失败：缺少 MOONCAKES_CREDENTIALS", session~)
```

渲染效果：

```text
│
●  检测到 3 个受影响的 workspace 模块
│
▲  unmbt/legacy 处于弃用状态，已自动跳过
│
◆  变更计划校验通过
│
◇  开始写入 CHANGELOG.md
│
■  发布失败：缺少 MOONCAKES_CREDENTIALS
```

### 流式增量输出（`StreamLog`）

如果你的内容是分块到达的（例如 LLM 流式生成 commit message 或远端日志流），`StreamLog` 会维护当前行视觉宽度，到达终端右边界时自动换行并补齐左侧导轨 `│  `：

```moonbit
let stream = @clack.StreamLog::start(kind="info", session~)
stream.write("正在生成变更摘要：")
stream.write("新增流式解析接口，")
stream.write("并修正 Windows 控制台折行对齐问题。")
stream.finish()
```

对于已有的字符串数组，也可以使用一站式便捷函数 `@clack.stream_info(chunks, session~)`、`stream_success`、`stream_warn`、`stream_error`、`stream_step`、`stream_message`。

---

## 5. `note` 与 `box` 怎么选？

- **`note(title, body, format?, session~)`**：紧贴 Clack 左侧导轨的经典圆角卡片，默认与时间线无缝连接（`◇ Title ───╮` ... `├────╯`），最适合放在交互流程中提示「下一步指令」或「重要警告」。
- **`box(message, title?, content_align?, title_align?, width?, rounded?, format_border?, session~)`**：功能更强的独立布局盒，支持左/中/右对齐、按终端宽度比例（`BoxWidth::Ratio(0.8)`）、直角或圆角边框以及自定义边框着色函数 `format_border`。

详见 [note / box 组件手册](../components/note-and-box.md)。

---

## 下一步

现在你已经能把单步提示和异步反馈组合得很漂亮了。但在真实的大型 CLI 中，用户输入往往有 **5～8 个相互依赖的步骤**，而且用户填到第 4 步时常常想「**按一下返回键修改第 2 步的选择**」。

下一篇我们将深入 `run_wizard`，并结合 [`moonset`](https://github.com/unmbt/moonset) 的真实 Changesets 工作流带你实战多步骤向导：
**[04 多步骤向导与 `moonset` 风格实战 →](04-wizard-flows.md)**。
