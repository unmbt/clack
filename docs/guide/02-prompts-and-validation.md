# 02 交互心智模型与校验体系

> [← 上一篇：01 快速开始](01-getting-started.md) · [指南首页](README.md) · [下一篇：03 反馈排版与异步编排 →](03-feedback-and-async.md)

这一篇帮助你建立使用 `unmbt/clack` 全部交互组件的清晰心智模型：面对具体需求该选哪个组件、默认值与初始值有什么区别、粘贴大段文本时会发生什么，以及如何优雅地组合**同步校验**与**异步校验（`Validating...`）**。

> [!TIP]
> 每个组件的**完整 API 参数表、渲染图与快捷键**都独立整理在 **[组件手册](../components/README.md)** 中；本篇重点讲共性设计规律与最佳实践。

---

## 1. 交互组件家族速选

### 自由输入类（Inputs）

| 场景 | 推荐组件 | 关键特性 | 详细手册 |
| :--- | :--- | :--- | :--- |
| 单行名称、URL、版本号 | `text` | 占位提示、默认值、括号粘贴折叠为单行 | [text](../components/text.md) |
| API Token、密码、密钥 | `password` | 掩码字符（默认 `*`）或完全隐藏、`clear_on_error` | [password](../components/password.md) |
| Changelog 摘要、Commit 正文 | `multiline` | 多行光标编辑、可选提交按钮焦点 | [multiline](../components/multiline.md) |
| 发布日期、截止时间 | `date` | `Ymd`/`Mdy`/`Dmy` 分段编辑、`min_date`/`max_date` 约束 | [date](../components/date.md) |
| 配置文件或输出目录路径 | `path` / `path_with` | 实时目录自动补全、支持自定义虚拟文件系统 | [path](../components/path.md) |

### 有限选项类（Selection）

| 场景 | 推荐组件 | 关键特性 | 详细手册 |
| :--- | :--- | :--- | :--- |
| 是/否二元开关 | `confirm` | 左右/`y`/`n` 切换，支持横向与 `vertical=true` | [confirm](../components/confirm.md) |
| 3～12 个固定选项挑一个 | `select` | `hint` 副文案、`disabled` 禁用项、`max_items` 滚动视口 | [select](../components/select.md) |
| 菜单命令单键直达（如 `[c]ontinue / [q]uit`） | `select_key` | 按下对应快捷键即刻提交，零多余回车 | [select_key](../components/select-key.md) |
| 从平铺列表中勾选多项 | `multiselect` | `Space` 勾选、`a` 全选、`i` 反选、`required` | [multiselect](../components/multiselect.md) |
| 选项天然按类别分组（如变更包/未变更包） | `group_multiselect` | 支持 `selectable_groups` 整组联动勾选与树形缩进 | [group_multiselect](../components/group-multiselect.md) |
| 候选项很多（>15 个）或需按关键词动态过滤 | `autocomplete` | 实时输入过滤、自定义 `filter` / `options_fn`、`Tab` 补全 | [autocomplete](../components/autocomplete.md) |
| 大规模候选 + 多选 | `autocomplete_multiselect` | 边搜边勾，过滤切换时不丢失已选集合 | [autocomplete_multiselect](../components/autocomplete-multiselect.md) |

---

## 2. `placeholder`、`default_value` 与 `initial_value` 的精确区别

在 `text` 和 `multiline` 中，这三个可选参数极易混淆，理解它们的差异能避免大量交互瑕疵：

| 参数 | 输入框初始内容 | 用户直接敲 `Enter` 的返回值 | 典型用途 |
| :--- | :--- | :--- | :--- |
| `placeholder` | 空（仅显示灰色虚影提示） | `""`（除非同时设了 `default_value`） | 展示格式示例，如 `"https://example.com"` |
| `default_value` | 空（不预填缓冲区） | 返回 `default_value` | 用户懒得输入时的回退值，且非交互/CI 降级时也采用它 |
| `initial_value` | **真实预填进编辑缓冲区**（光标在末尾） | 返回用户编辑后的缓冲区内容 | 多步骤向导 `StepBack` 返回时恢复用户上次已填的内容！ |

```moonbit
// 黄金组合：占位提示 + 空回车回退 + 回退时保留已有草稿
let name = @clack.text(
  "包名",
  placeholder="my-awesome-pkg",
  default_value="my-awesome-pkg",
  initial_value=state.pkg_name,
  allow_back~,
  session~,
)
```

> [!IMPORTANT]
> 同样地，在 `select` / `multiselect` / `group_multiselect` 中，传入 `initial_value` / `initial_values` 或 `cursor_at` 可以在向导 `StepBack` 回到这一步时精准还原用户的历史选项。

---

## 3. Bracketed Paste（括号粘贴）保护

用户往终端粘贴一段带换行符的文本（例如一段 Token 或多行文字）时，普通 CLI 会把换行符当成多次 `Enter` 直接把后续好几个问题一起误提交！

`unmbt/clack` 在进入 raw mode 时会自动启用终端的 **Bracketed Paste Mode（`\x1b[?2004h`）**，并在 `KeyDecoder` 中将整段粘贴内容解码为单个 `KeyCode::Paste(String)` 事件：
- 在 `text` / `password` 中：粘贴内的换行符会被安全清洗/折叠为空格（不会误触提交）。
- 在 `multiline` 中：粘贴内的换行符会完整保留为真实多行内容。
- 退出提示时自动关闭 `\x1b[?2004l`，绝不污染宿主 shell。

---

## 4. 同步校验与异步校验（`Validating...`）

几乎所有输入与搜索组件（`text`、`password`、`multiline`、`date`、`path`、`path_with`、`autocomplete`、`autocomplete_multiselect`）都同时支持两级校验钩子：

- **同步校验**：`validate? : (T) -> String?`
- **异步校验**：`validate_async? : async (T) -> String?`

返回值约定非常直觉：
- 返回 `None` → 校验通过，进入 `Submitted` 态。
- 返回 `Some("具体错误原因")` → 停留在当前提示，导轨与图标切换为黄色警示态 `▲` 并展示错误文案，用户一改输入即自动清除红黄警告。

### 同步校验 + 异步校验组合实战

最佳工程实践是：**用 `validate` 拦住格式错误（零延迟），用 `validate_async` 做网络/磁盘/数据库查重**。当用户按 `Enter` 且同步校验通过后，`unmbt/clack` 会自动切入 `PromptPhase::Validating`（灰色 `◆` + `Validating...`），等异步任务返回后再决定提交或回显错误：

```moonbit
///|
async fn ask_package_name(
  session : @clack.Session,
) -> @clack.PromptOutcome[String] raise @clack.TermError {
  @clack.text(
    "输入要发布的包名",
    placeholder="unmbt/my-pkg",
    // 第一关：本地同步格式检查（毫秒级即时反馈）
    validate=fn(raw) {
      let s = raw.trim()
      if s == "" {
        Some("包名不能为空")
      } else if !s.contains("/") {
        Some("包名必须符合 <scope>/<name> 格式，例如 unmbt/clack")
      } else {
        None
      }
    },
    // 第二关：异步远端查重（自动渲染 Validating... 状态）
    validate_async=async fn(raw) {
      let name = raw.trim().to_owned()
      // 模拟查询 registry（实际可替换为 HTTP/文件检查）
      @async.sleep(300)
      if name == "unmbt/clack" {
        Some("包名 \{name} 已被占用，请换一个名称")
      } else {
        None
      }
    },
    session~,
  )
}
```

校验失败时的终端视觉效果：

```text
▲  输入要发布的包名
│  unmbt/clack
└  包名 unmbt/clack 已被占用，请换一个名称
```

> [!NOTE]
> 在 `password` 组件中，还可以配合 `clear_on_error=true`，在校验失败时自动清空已输入的密码缓冲区，避免用户盲删。

---

## 5. 静态选项与动态选项（`SelectOption` & `options_fn`）

`select`、`multiselect`、`group_multiselect`、`autocomplete` 共享统一的 `SelectOption[T]` 类型，泛型 `T` 可以是你自己的枚举或结构体，而不必局限于 `String`！

```moonbit
///|
#derive(Eq, Debug)
enum DeployEnv {
  Dev
  Staging
  Prod
}

let env_outcome = @clack.select(
  "选择部署环境",
  [
    @clack.SelectOption(Dev, "Development", hint="本地热更新"),
    @clack.SelectOption(Staging, "Staging", hint="预发集群"),
    @clack.SelectOption(Prod, "Production", hint="只读冻结期", disabled=true),
  ],
  initial_value=Staging,
  session~,
)
```

需要按用户输入实时计算候选项时（例如模糊匹配命令或动态生成候选），在 `autocomplete` 中传入 `options_fn`：

```moonbit
let picked = @clack.autocomplete(
  "搜索工作区模块",
  all_modules,
  options_fn=fn(query) {
    if query.trim() == "" {
      all_modules
    } else {
      all_modules.filter(opt => opt.label.to_lower().contains(query.to_lower()))
    }
  },
  complete_on_tab=true,
  session~,
)
```

---

## 下一步

现在你已经熟悉了所有用户输入与选择组件的心智模型。当收集完用户的意图后，下一步就是优雅地执行耗时任务、展示实时进度和结构化输出——继续阅读 **[03 反馈排版与异步任务编排 →](03-feedback-and-async.md)**。
