# `note` & `box` — 提示卡片与对齐盒子

> 分类：**排版与日志类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 纯渲染函数：`@core.render_box`
> [← 上一个：log](log.md) · [组件总览](README.md)

`note` 与 `box` 用于在终端中以精美的边框突出展示摘要、下一步命令或重要风险警示。两者均完整支持中文/Emoji 宽字符右边框精确对齐与自动按终端列宽折行！

---

## 终端渲染预览

```text
  note（无缝衔接导轨的圆角提示卡片）               box（可自由配置圆角/对齐/宽度的独立盒子）
  ◇  下一步 ──────────────────────╮              ╭─ 发布汇总 ──────────────────────╮
  │                               │              │                                 │
  │  cd my-moon-app               │              │     unmbt/clack@0.2.0           │
  │  moon run cmd/demo            │              │     All checks passed!          │
  │                               │              │                                 │
  ├───────────────────────────────╯              ╰─────────────────────────────────╯
  │
```

---

## 基础用法

### 1. `note` — 经典导轨圆角卡片

```moonbit
@clack.note(
  "下一步",
  "cd my-moon-app\nmoon run --target native cmd/demo",
  session~,
)
```

### 2. `box` — 高度可定制的边框容器

```moonbit
@clack.box(
  "unmbt/clack@0.2.0\nAll checks passed!",
  title="发布汇总",
  content_align=Center,
  title_align=Left,
  rounded=true,
  session~,
)
```

---

## 进阶用法

### 1. 使用 `note(..., format=...)` 逐行着色

```moonbit
let styler = session.styler
@clack.note(
  styler.yellow("IMPORTANT"),
  "此次升级包含破坏性变更（1.0.0）。\n请务必在合并前与团队确认。",
  format=fn(line) { styler.white(line) },
  session~,
)
```

### 2. 按终端比例控制宽度 + 自定义边框着色

```moonbit
let styler = session.styler
@clack.box(
  "欢迎使用 unmbt/clack 交互终端框架！\n支持 native / js / wasm / wasm-gc 全栈开发。",
  title="WELCOME",
  title_align=Center,
  content_align=Center,
  width=Ratio(0.8),       // 占据当前终端宽度的 80%
  title_padding=2,
  content_padding=3,
  rounded=true,
  format_border=fn(border) { styler.cyan(border) },
  session~,
)
```

---

## API 签名与关联类型

### `note`

```moonbit
pub async fn note(
  title : StringView,
  body : StringView,
  format? : (String) -> String,
  session? : Session,
) -> Unit raise TermError
```

### `box`

```moonbit
pub(all) enum BoxAlign {
  Left
  Center
  Right
}

pub(all) enum BoxWidth {
  Auto          // 根据内容与标题自动适配宽度（不超过终端列宽）
  Ratio(Double) // 按终端列宽比例渲染（例如 Ratio(0.8)）
}

pub async fn box(
  message : StringView,
  title~ : StringView = "",
  content_align~ : BoxAlign = Left,
  title_align~ : BoxAlign = Left,
  width~ : BoxWidth = Auto,
  title_padding~ : Int32 = 1,
  content_padding~ : Int32 = 2,
  rounded~ : Bool = false,
  format_border? : (String) -> String,
  session? : Session,
) -> Unit raise TermError
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` / `body` | `StringView` | *(必填)* | 正文内容（支持 `\n` 与 ANSI 着色，自动按视觉宽折行） |
| `title` | `StringView` | `""`（`note` 必填） | 顶框标题 |
| `format` | `((String) -> String)?` | `None` | 仅 `note`：对折行后的每一行正文应用自定义着色/格式化 |
| `content_align` | `BoxAlign` | `Left` | 仅 `box`：正文水平对齐方式（`Left` / `Center` / `Right`） |
| `title_align` | `BoxAlign` | `Left` | 仅 `box`：标题在顶框的对齐方式 |
| `width` | `BoxWidth` | `Auto` | 仅 `box`：`Auto` 自适应或 `Ratio(Double)` 按终端列宽比例 |
| `title_padding` | `Int32` | `1` | 仅 `box`：标题左右内边距空格数 |
| `content_padding` | `Int32` | `2` | 仅 `box`：正文左右内边距空格数 |
| `rounded` | `Bool` | `false` | 仅 `box`：`true` 使用圆角框 `╭╮╰╯`，`false` 使用直角框 `┌┐└┘` |
| `format_border` | `((String) -> String)?` | `None` | 仅 `box`：对边框字符应用自定义着色函数 |
| `session` | `Session?` | `None` | 可选会话配置 |

> [!TIP]
> 在纯函数环境（如 `wasm-gc` 或自定义 `Theme` / `CustomLines`）中，可以直接调用 `@core.render_box(...) -> String` 生成框线字符串！

---

## 相关链接

- 相关组件：[intro / outro / cancel](intro-outro-cancel.md) · [log](log.md)
- 延伸指南：[04 多步骤向导与 `moonset` 实战](../guide/04-wizard-flows.md) · [05 主题系统、Session 与自定义 `Theme`](../guide/05-theming-and-sessions.md)
