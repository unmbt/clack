# 05 主题系统、Session 与自定义 `Theme`

> [← 上一篇：04 多步骤向导与 `moonset` 实战](04-wizard-flows.md) · [指南首页](README.md) · [下一篇：06 深度自定义 UI 实战（`moon-taze` 拆解） →](06-custom-ui.md)

从本篇开始，我们正式进入 **`unmbt/clack` 的视觉与架构定制**阶段。
你将学到如何通过 `Session` 控制主题、颜色、无障碍与 CI 降级行为，如何使用 `@ansi.Styler` 精准排版，以及如何实现 `pub(open) trait Theme` 打造属于自己品牌的全局 CLI 外观。

---

## 1. `Session` 全维度配置

`Session` 是贯穿整个交互会话的不可变配置对象，零全局可变状态：

```moonbit
let session = @clack.Session(
  term=@term.default_terminal(),       // 默认自动探测宿主终端（Native/JS/Wasm）
  theme=@clack.ClackTheme(),           // 主题：ClackTheme / MinimalTheme / 自定义 Theme
  color_level=TrueColor,               // 可省略：默认根据 TTY 与环境变量自动探测
  non_interactive=UseDefaults,         // 非 TTY 策略：UseDefaults | Fail
  with_guide=true,                     // 是否绘制左侧导轨线 ┌ │ └
  unicode=true,                        // false 时自动回退纯 ASCII 符号（* / o / | / [+]）
  accessible=false,                    // 可省略：自动读取 ACCESSIBLE 环境变量
  cancel_message="操作已取消",          // @clack.cancel() 未传文案时的默认提示
  error_message="发生未知错误",         // Spinner / Progress 等的默认错误文案
)
```

### 常用环境查询方法

- `session.is_interactive() -> Bool`：当前 `term.is_tty()` 是否为真。
- `session.is_ci() -> Bool`：环境变量 `CI` 是否为 `true` 或 `1`（大小写不敏感）。

---

## 2. 双主题开箱切换：`ClackTheme` vs `MinimalTheme`

### 方式一：通过 `Session` 动态切换（适合同一套代码支持 `--minimal` 参数）

正如仓库内置演示 [`cmd/demo/main.mbt`](../../cmd/demo/main.mbt) 的做法，你可以在运行时根据用户参数切换主题：

```moonbit
let session = if use_minimal {
  @clack.Session(
    theme=@clack.MinimalTheme(unicode=true),
    with_guide=false,
  )
} else {
  @clack.Session(
    theme=@clack.ClackTheme(unicode=true, with_guide=true),
    with_guide=true,
  )
}
```

### 方式二：直接导入极简门面 `unmbt/clack/minimal`

如果你的工具通篇偏好紧凑单行风格（类似 `terkelg/prompts`），可以直接在 `moon.pkg` 导入 `"unmbt/clack/minimal"`：

```moonbit
// 直接调用即默认使用 MinimalTheme + with_guide=false
let name = @minimal.text("Project name", placeholder="my-app")
let ok = @minimal.confirm("Continue?", initial_value=true)

// 或者创建一个共享的极简 Session 传给 run_wizard
let s = @minimal.minimal_session()
```

### 视觉对比

```text
ClackTheme (with_guide=true)            ClackTheme (unicode=false)        MinimalTheme
┌  create-app                           T  create-app                     create-app
│                                       |
◇  Project name                         o  Project name                   ✔ Project name · demo
│  demo                                 |  demo                           ? Continue? › Yes / No
│                                       |
◆  Continue?                            *  Continue?
│  ● Yes / ○ No                         |  > Yes /   No
└                                       —
```

---

## 3. 颜色分级、无障碍与 CI 非交互降级

### 颜色探测（`ColorLevel`）

如果不显式传 `color_level`，`Session` 会调用 `@ansi.detect_color_level` 按以下优先级自动判定：

1. 若设置了 `NO_COLOR`（任意非空值）→ `ColorLevel::None`
2. 若设置了 `FORCE_COLOR`（`0` / `false` → `None`，`1` → `Ansi16`，`2` → `Ansi256`，`3` → `TrueColor`）
3. 非 TTY 或 `TERM=dumb` → `ColorLevel::None`
4. `COLORTERM` 含 `truecolor` / `24bit` → `ColorLevel::TrueColor`
5. `TERM` 含 `256color` → `ColorLevel::Ansi256`，否则 `ColorLevel::Ansi16`

### 无障碍模式（`ACCESSIBLE=1`）

当 `accessible=true` 或用户设置了 `ACCESSIBLE=1`（非空且非 `0`/`false`）时：
- `Spinner` / `Progress` / `TaskLog` 等高频重绘组件会自动退化为静态、低噪音的屏幕阅读器友好输出，避免频繁覆盖同一行干扰读屏软件。

### CI 与管道非交互策略（`NonInteractivePolicy`）

当你的 CLI 运行在 GitHub Actions 或管道 `echo ... | myapp`（非 TTY）中时：

| 策略 | 行为 | 适用场景 |
| :--- | :--- | :--- |
| `NonInteractivePolicy::UseDefaults`（默认） | 存在默认值时自动采纳并返回 `Submitted(default)`；没有明确默认值时安全降级 | 脚手架、开发辅助工具 |
| `NonInteractivePolicy::Fail` | 直接抛出 `@clack.TermError::NotInteractive(...)` | 严格自动化/生产发布工具，要求必须显式传 CLI flag |

```moonbit
let session = @clack.Session(
  non_interactive=if strict_ci { Fail } else { UseDefaults },
)
```

---

## 4. 使用 `@ansi.Styler` 与宽字符工具

需要在自定义提示文案、表格或主题中安全着色与对齐中文/Emoji 时，直接复用 `session.styler` 和 `unmbt/clack/ansi`：

```moonbit
// 在 moon.pkg 中导入 "unmbt/clack/ansi"
let s = session.styler
let badge = s.bg_cyan(s.bold(" NEW ")) + " " + s.green("v1.0.0")

// 精确计算终端视觉列宽（忽略 ANSI 转义码，CJK 中文与 Emoji 计 2 列）
let width : Int32 = @ansi.display_width(badge)

// 保留颜色按指定列宽自动折行
let wrapped : Array[String] = @ansi.wrap_ansi(badge, 40)

// 剥离所有 ANSI 转义码（纯文本计算/日志落盘）
let plain : String = @ansi.strip_ansi(badge)

// 仅剥离破坏光标/清屏的危险 CSI，保留普通字体颜色
let safe : String = @ansi.strip_destructive_ansi(child_stdout)
```

---

## 5. 实战：实现自定义 `Theme` Trait

当 `Session` 的开关参数还不够，你希望**把整套 CLI 的标题横幅、卡片框线、导轨颜色或提示图标都换成品牌专属视觉**时，可以实现 `unmbt/clack/core` 的开放接口 `Theme`：

```moonbit
pub(open) trait Theme {
  fn render_frame(Self, FrameSpec, @ansi.Styler, Int32) -> Array[String]
  fn render_intro(Self, StringView, @ansi.Styler) -> String
  fn render_outro(Self, StringView, @ansi.Styler) -> String
  fn render_cancel(Self, StringView, @ansi.Styler) -> String
  fn render_note(Self, StringView, StringView, @ansi.Styler) -> String
  fn render_note_with(Self, StringView, StringView, @ansi.Styler, Int32, ((String) -> String)?) -> String = _
  fn render_log(Self, StringView, StringView, @ansi.Styler) -> String
}
```

### 推荐策略：装饰器模式（组合委托 `ClackTheme`）

大多数团队并不需要重写 1000 行全部 8 种 `BodyView` 的渲染细节，只需要**包装内置 `ClackTheme`**，定制品牌开场/收尾/日志/警告卡片，其他交互帧直接委托给内部 `ClackTheme`——既保留 100% 完整的组件渲染能力，又拥有独一无二的品牌质感！

下面示例在 `moon.pkg` 中导入了 `"unmbt/clack/ansi"` 与 `"unmbt/clack/core"`：

```moonbit
///|
pub struct BrandTheme {
  inner : @core.ClackTheme
  accent : String
}

///|
pub fn BrandTheme::BrandTheme(
  accent~ : String = "🌙",
  unicode~ : Bool = true,
) -> BrandTheme {
  { inner: @core.ClackTheme(unicode~, with_guide=true), accent, }
}

///|
pub impl @core.Theme for BrandTheme with fn render_frame(
  self,
  spec,
  styler,
  cols,
) {
  // 交互帧完全委托给内置 ClackTheme（支持全部内置组件与 CustomLines）
  self.inner.render_frame(spec, styler, cols)
}

///|
pub impl @core.Theme for BrandTheme with fn render_intro(self, title, styler) {
  let banner = styler.bg_cyan(styler.bold(" \{self.accent} \{title} "))
  styler.cyan("┏  ") + banner + "\n" + styler.gray("│")
}

///|
pub impl @core.Theme for BrandTheme with fn render_outro(self, msg, styler) {
  styler.gray("│\n") + styler.green("┗  ✨ ") + styler.bold(msg)
}

///|
pub impl @core.Theme for BrandTheme with fn render_cancel(self, msg, styler) {
  self.inner.render_cancel(msg, styler)
}

///|
pub impl @core.Theme for BrandTheme with fn render_note(
  self,
  title,
  body,
  styler,
) {
  // 给所有 note 标题自动加醒目黄色高亮
  self.inner.render_note(styler.yellow(styler.bold(title)), body, styler)
}

///|
pub impl @core.Theme for BrandTheme with fn render_note_with(
  self,
  title,
  body,
  styler,
  cols,
  format,
) {
  self.inner.render_note_with(
    styler.yellow(styler.bold(title)),
    body,
    styler,
    cols,
    format,
  )
}

///|
pub impl @core.Theme for BrandTheme with fn render_log(
  self,
  kind,
  message,
  styler,
) {
  self.inner.render_log(kind, message, styler)
}

///|
// 使用自定义主题：直接注入 Session，所有内置提示与 run_wizard 自动生效！
async fn run_with_brand_theme() -> Unit raise @clack.TermError {
  let session = @clack.Session(theme=BrandTheme(accent="✦"))
  @clack.intro("my-brand-cli v2.0", session~)
  let _ = @clack.confirm("启用全新品牌皮肤？", session~)
  @clack.outro("配置已保存", session~)
}
```

> [!TIP]
> 如果你希望**彻底改造某个交互组件本身的排版**（例如把 `OptionList` 改成双列卡片、把 `ConfirmToggle` 改成按钮样式），只需在 `render_frame` 中 `match spec.body` 拦截你想重绘的 `BodyView` 变体，其余变体继续 fallback 到 `self.inner.render_frame(spec, styler, cols)` 即可！

---

## 下一步

自定义 `Theme` 解决的是「换皮肤」，而如果你的需求超越了标准提示组件——比如需要**多列对齐的依赖更新表格、右键钻取子菜单、Vim 键位、后台并发请求并实时驱动局部加载动画**——那就需要动用 `unmbt/clack` 最强大的自定义 UI 武器库了。

请进入本指南最硬核的一篇，逐层拆解真实生产项目 `moon-taze` 的源码实现：
**[06 深度自定义 UI 实战（`moon-taze` 逐层拆解） →](06-custom-ui.md)**。
