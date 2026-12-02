# 04 多步骤向导与 `moonset` 风格实战

> [← 上一篇：03 反馈排版与异步编排](03-feedback-and-async.md) · [指南首页](README.md) · [下一篇：05 主题系统、Session 与自定义 `Theme` →](05-theming-and-sessions.md)

当 CLI 向导超过 3 个步骤，而且存在**条件跳过**（选了 A 才问 B，否则直接跳到 C）时，手写 `while` + `match` 维护「返回上一步」很快就会变成意大利面条代码。

本篇先讲清 `unmbt/clack` 内置的声明式向导引擎 **`run_wizard`**，再以同家族项目 [`unmbt/moonset`](https://github.com/unmbt/moonset) 的经典 Changesets 交互流程为真实蓝本，演示如何用 `unmbt/clack` 优雅地实现一套生产级多阶段工作流。

---

## 1. `run_wizard` 与 `StepBack` 的设计原理

`run_wizard`（位于 `unmbt/clack/flow`，根包 `@clack` 已直接重导出）只需要两样东西：

1. 一个不可变的状态结构体 `initial : State`
2. 一组声明式步骤 `Array[@clack.Step[State]]`

```moonbit
pub struct Step[State] {
  id : String
  when : (State) -> Bool
  run : async (State, @prompts.Session, Bool) -> @core.PromptOutcome[State] raise @term.TermError
}
```

### 内部执行机制

```mermaid
flowchart TD
  Start["当前步骤 idx"] --> Cond{"step.when(state) ?"}
  Cond -- "false (跳过)" --> Next["idx += 1"]
  Cond -- "true" --> Run["执行 step.run(state, session, allow_back=!history.is_empty())"]
  Run --> Match{"PromptOutcome"}
  Match -- "Submitted(next_state)" --> Push["history.push((idx, next_state))<br/>state = next_state; idx += 1"]
  Match -- "StepBack" --> Pop["history.pop() → 弹出最近真正执行过的步骤<br/>自动跨过所有被 when 跳过的步骤，并恢复其状态快照"]
  Match -- "Cancelled" --> Cancel["立即返回 Cancelled"]
```

核心亮点：
- **首步保护**：`run` 回调收到的第三个参数 `allow_back : Bool` 由引擎自动计算——当历史栈为空（当前处于第一个真正执行的步骤）时为 `false`，按 `Shift+Tab` / `Esc` 不会误退出。
- **自动跨跳**：如果步骤 2 因为 `when` 被跳过，用户在步骤 3 按 `Shift+Tab`（或 `Esc`），引擎会直接回到**步骤 1**，绝不会陷入死循环！
- **草稿保留**：历史栈保存了每一步提交时的 `State` 快照；只要你在 `text(..., initial_value=st.field)`、`select(..., initial_value=st.choice)` 中把 `st` 里的旧值回填进去，用户返回上一步时就能接着修改，无需重写！

---

## 2. 实战案例：用 `unmbt/clack` 复刻并升级 `moonset add` 交互工作流

### 背景剖析

在 [`moonset/cli/tui_app.mbt`](https://github.com/unmbt/moonset/blob/master/cli/tui_app.mbt) 中，`moonset add` 实现了一套完整对标 `@changesets/cli` v3 的交互体验，它的复杂之处在于：

1. **Git 感知分组**：自动区分「有变更的包（`changed packages`）」和「未变更的包（`unchanged packages`）」，放在一个可整组勾选的树形多选列表里。
2. **动态单包 / 多包分支**：
   - 如果工作区只有 **1 个包**：跳过选包步骤，直接单选 `patch` / `minor` / `major`。
   - 如果工作区有 **多个包**：先分组多选受影响的包 → 再从中勾出需要 `major` 的包 → 再从剩余包中勾出需要 `minor` 的包 → 剩下的自动归入 `patch` 并用 `log_info` 告知用户！
3. **高危动作二次确认（`0.x → 1.0.0` 防呆）**：只要用户选了 `major` 且该包当前版本还是 `0.x`，必须先弹出醒目的黄色 `IMPORTANT` 风险提示卡片，再二次 `confirm` 确认。
4. **摘要撰写 + 汇总确认**：输入或编辑 changelog 摘要，最后渲染一份结构化的变更汇总卡片。

`moonset` 原先为此手写了上千行底层 TTY 与渲染代码；下面我们看看**借助 `unmbt/clack` 的 `run_wizard` + `group_multiselect` + `note` + `confirm`，如何用不到 200 行清晰代码完整复刻，还免费获得 `StepBack` 随时反悔修改的能力！**

### 第 1 步：建模工作流状态

```moonbit
///|
struct WorkspacePkg {
  name : String
  version : String
  changed : Bool
}

///|
struct ChangesetWizardState {
  pkgs : Array[WorkspacePkg]
  selected_names : Array[String]
  major_names : Array[String]
  minor_names : Array[String]
  confirmed_first_major : Bool
  summary : String
}

///|
fn is_pre_one_zero(version : String) -> Bool {
  version.has_prefix("0.") || version.has_prefix("v0.")
}

///|
fn ChangesetWizardState::needs_first_major_confirm(
  self : ChangesetWizardState,
) -> Bool {
  for pkg in self.pkgs {
    if self.major_names.contains(pkg.name) && is_pre_one_zero(pkg.version) {
      return true
    }
  }
  false
}

///|
fn ChangesetWizardState::remaining_after_major(
  self : ChangesetWizardState,
) -> Array[String] {
  self.selected_names.filter(n => !self.major_names.contains(n))
}

///|
fn ChangesetWizardState::patch_names(
  self : ChangesetWizardState,
) -> Array[String] {
  self.selected_names.filter(n => {
    !self.major_names.contains(n) && !self.minor_names.contains(n)
  })
}
```

### 第 2 步：编排条件化 `Step` 数组

```moonbit
///|
async fn run_moonset_add_wizard(
  pkgs : Array[WorkspacePkg],
  session : @clack.Session,
) -> @clack.PromptOutcome[ChangesetWizardState] raise @clack.TermError {
  let styler = session.styler
  @clack.intro("🌙 moonset · 创建 Changeset", session~)

  let initial : ChangesetWizardState = {
    pkgs,
    selected_names: if pkgs.length() == 1 {
      [pkgs[0].name]
    } else {
      []
    },
    major_names: [],
    minor_names: [],
    confirmed_first_major: false,
    summary: "",
  }

  let steps : Array[@clack.Step[ChangesetWizardState]] = [
    // 步骤 1：多包工作区才出现 — 按 Git 变更分组多选受影响的包
    @clack.Step("select_packages", when=st => st.pkgs.length() > 1, (
      st,
      s,
      allow_back,
    ) => {
      let changed_opts : Array[@clack.SelectOption[String]] = []
      let unchanged_opts : Array[@clack.SelectOption[String]] = []
      for p in st.pkgs {
        let opt = @clack.SelectOption(p.name, p.name, hint="v\{p.version}")
        if p.changed {
          changed_opts.push(opt)
        } else {
          unchanged_opts.push(opt)
        }
      }
      let groups : Array[@clack.GroupOption[String]] = []
      if !changed_opts.is_empty() {
        groups.push(@clack.GroupOption("changed packages", changed_opts))
      }
      if !unchanged_opts.is_empty() {
        groups.push(@clack.GroupOption("unchanged packages", unchanged_opts))
      }
      match
        @clack.group_multiselect(
          "哪些包受到了本次改动的影响？",
          groups,
          initial_values=st.selected_names,
          required=true,
          selectable_groups=true,
          allow_back~,
          session=s,
        ) {
        Submitted(names) => Submitted({ ..st, selected_names: names, })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),

    // 步骤 2A：单包快捷路径 — 直接单选 patch / minor / major
    @clack.Step("single_pkg_bump", when=st => st.pkgs.length() == 1, (
      st,
      s,
      allow_back,
    ) => {
      let pkg = st.pkgs[0]
      let current_bump = if st.major_names.contains(pkg.name) {
        "major"
      } else if st.minor_names.contains(pkg.name) {
        "minor"
      } else {
        "patch"
      }
      match
        @clack.select(
          "为 \{styler.blue(pkg.name)} 选择版本级别 \{styler.gray("(当前 " + pkg.version + ")")}",
          [
            @clack.SelectOption("patch", "patch", hint="向后兼容的缺陷修复"),
            @clack.SelectOption("minor", "minor", hint="向后兼容的新增功能"),
            @clack.SelectOption("major", "major", hint="破坏性变更"),
          ],
          initial_value=current_bump,
          allow_back~,
          session=s,
        ) {
        Submitted("major") =>
          Submitted({ ..st, major_names: [pkg.name], minor_names: [], })
        Submitted("minor") =>
          Submitted({ ..st, major_names: [], minor_names: [pkg.name], })
        Submitted(_) => Submitted({ ..st, major_names: [], minor_names: [], })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),

    // 步骤 2B：多包路径 — 筛选需要 major 升级的包（允许全不选）
    @clack.Step("select_major", when=st => st.pkgs.length() > 1, (
      st,
      s,
      allow_back,
    ) => {
      let opts = st.selected_names.map(name => @clack.SelectOption(name, name))
      match
        @clack.group_multiselect(
          "哪些包需要 \{styler.red("major")}（破坏性）升级？",
          [@clack.GroupOption("all selected packages", opts)],
          initial_values=st.major_names,
          required=false,
          allow_back~,
          session=s,
        ) {
        Submitted(majors) => Submitted({ ..st, major_names: majors, })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),

    // 步骤 3：条件防呆 — 仅当包含 0.x 首次 major 升级时触发黄色警告与二次确认
    @clack.Step(
      "confirm_first_major",
      when=st => st.needs_first_major_confirm(),
      (st, s, allow_back) => {
        let zero_majors = st.pkgs
          .filter(p => st.major_names.contains(p.name) && is_pre_one_zero(p.version))
          .map(p => p.name)
          .join(", ")
        @clack.note(
          styler.yellow("IMPORTANT"),
          "以下包将迎来首个 1.0.0 正式大版本：\{styler.blue(zero_majors)}\n如不确定，请在提交 changeset 前与维护者确认。",
          session=s,
        )
        match
          @clack.confirm(
            "确认发布首个 1.0.0 major 版本？（按 Shift+Tab 返回修改）",
            initial_value=false,
            allow_back~,
            session=s,
          ) {
          Submitted(true) => Submitted({ ..st, confirmed_first_major: true, })
          // 选 No 时直接触发 StepBack，把用户优雅带回上一级重新选 bump！
          Submitted(false) => StepBack
          Cancelled => Cancelled
          StepBack => StepBack
        }
      },
    ),

    // 步骤 4：多包路径 — 仅当 major 选完还有剩余包时，筛选 minor 升级
    @clack.Step(
      "select_minor",
      when=st => st.pkgs.length() > 1 && !st.remaining_after_major().is_empty(),
      (st, s, allow_back) => {
        let opts = st
          .remaining_after_major()
          .map(name => @clack.SelectOption(name, name))
        match
          @clack.group_multiselect(
            "哪些包需要 \{styler.green("minor")}（新特性）升级？",
            [@clack.GroupOption("remaining packages", opts)],
            initial_values=st.minor_names,
            required=false,
            allow_back~,
            session=s,
          ) {
          Submitted(minors) => {
            let next = { ..st, minor_names: minors, }
            let patches = next.patch_names()
            if !patches.is_empty() {
              @clack.log_info(
                "其余包将自动按 \{styler.blue("patch")} 升级：\n" +
                styler.gray(patches.join(", ")),
                session=s,
              )
            }
            Submitted(next)
          }
          Cancelled => Cancelled
          StepBack => StepBack
        }
      },
    ),

    // 步骤 5：撰写变更摘要（支持多行或单行）
    @clack.Step("summary", (st, s, allow_back) => {
      match
        @clack.text(
          "请输入变更摘要（将写入 CHANGELOG.md）",
          placeholder="例如：新增流式解析接口",
          initial_value=st.summary,
          validate=fn(v) {
            if v.trim() == "" {
              Some("摘要不能为空")
            } else {
              None
            }
          },
          allow_back~,
          session=s,
        ) {
        Submitted(text) => Submitted({ ..st, summary: text.trim().to_owned(), })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),
  ]

  match @clack.run_wizard(initial, steps, session~) {
    Submitted(cfg) => {
      // 汇总变更清单
      let lines : Array[String] = ["Changeset 汇总："]
      if !cfg.major_names.is_empty() {
        lines.push("  \{styler.red("major")}:  \{cfg.major_names.join(", ")}")
      }
      if !cfg.minor_names.is_empty() {
        lines.push("  \{styler.green("minor")}:  \{cfg.minor_names.join(", ")}")
      }
      let patches = cfg.patch_names()
      if !patches.is_empty() {
        lines.push("  \{styler.blue("patch")}:  \{patches.join(", ")}")
      }
      lines.push("  summary: \{cfg.summary}")
      @clack.log_success(lines.join("\n"), session~)
      @clack.outro("Changeset 已准备就绪！", session~)
      Submitted(cfg)
    }
    Cancelled => {
      @clack.cancel(message="已取消创建 Changeset", session~)
      Cancelled
    }
    StepBack => StepBack
  }
}
```

### 这个设计里藏着三个很巧妙的工程细节

1. **确认框选 `No` 直接返回 `StepBack`**：注意步骤 3 中 `Submitted(false) => StepBack`——无需写任何额外循环，用户说「不，我反悔了」，`run_wizard` 会直接弹栈把用户带回选版本级别的步骤！
2. **复用 `session.styler` 保持颜色一致性**：我们在提示文案里使用 `session.styler.red("major")`、`styler.blue(...)`，这样在 `NO_COLOR=1` 或测试 `color_level=None` 下会自动剥离颜色，绝不会泄露出裸 ANSI 转义码。
3. **如需衔接外部 `$EDITOR`**：类似 `moonset` 在用户空提交时调用 `vim`/`code --wait`，只需在该 `Step` 的 `run` 回调里，在 `@clack.text(...)` **返回之后**再去启动子进程——因为 `text()` 返回的那一刻，`unmbt/clack` 已经通过 `defer` 把终端彻底恢复成了 cooked 正常模式，外部编辑器可以安全接管 TTY！

---

## 下一步

现在你已经能驾驭复杂的多步骤向导了。接下来如果你想把整个 CLI 切换成极简风格、适配 CI 无头流水线，或者彻底定制一套属于自己团队的视觉主题，请继续阅读：
**[05 主题系统、Session 与自定义 `Theme` →](05-theming-and-sessions.md)**。
