# unmbt/clack 组件手册

> [← 返回文档中心](../README.md) · [使用指南 →](../guide/README.md)

这里是 **`unmbt/clack`** 的全量组件参考手册。每一个交互与反馈组件均独立成页，采用统一结构提供：
- 终端渲染效果图（Active / Error / Submitted 等状态）
- 基础与进阶实战代码示例
- 与 `pkg.generated.mbti` 100% 对齐的完整 API 签名与参数默认值表
- 快捷键、非交互/CI 降级行为与底层无头 `*Model` 说明

---

## 快速选型决策树

```mermaid
flowchart TD
  Start["我需要哪种终端交互？"] --> Q1{"需要用户输入/选择？"}
  Q1 -- "是" --> Q2{"自由输入还是有限选项？"}
  Q2 -- "自由输入" --> I1["单行文本 → text<br/>密码密钥 → password<br/>多行正文 → multiline<br/>日期 → date<br/>文件路径 → path / path_with"]
  Q2 -- "有限选项" --> S1["是/否 → confirm<br/>单选 → select<br/>单键快选 → select_key<br/>多选 → multiselect<br/>分组多选 → group_multiselect<br/>搜索单选/多选 → autocomplete*"]
  Q1 -- "否（展示进度/信息）" --> Q3{"静态排版还是异步进行中？"}
  Q3 -- "静态排版" --> L1["会话首尾 → intro / outro / cancel<br/>结构化日志 → log_*<br/>高亮卡片/盒子 → note / box"]
  Q3 -- "异步进行中" --> F1["未知耗时 → Spinner / with_spinner<br/>已知总量 → Progress<br/>多阶段串联 → tasks<br/>子进程滚动日志 → TaskLog<br/>流式分块文本 → StreamLog"]
```

---

## 全部组件索引（共 20 篇）

### 一、输入类（Inputs）

| 组件 | 入口函数 / 类型 | 核心用途 | 文档 |
| :--- | :--- | :--- | :--- |
| **单行文本** | `text` / `TextModel` | 项目名、URL、版本号等单行自由输入，支持括号粘贴折叠与同步/异步校验 | [查看详情 →](text.md) |
| **密码输入** | `password` / `PasswordModel` | 掩码隐藏敏感输入，支持 `clear_on_error` 与安全非交互拒绝 | [查看详情 →](password.md) |
| **多行编辑** | `multiline` / `MultiLineModel` | Commit 正文、Changelog 摘要等多行输入，支持双击回车或提交按钮 | [查看详情 →](multiline.md) |
| **日期选择** | `date` / `SimpleDate` / `DateModel` | `Ymd`/`Mdy`/`Dmy` 分段编辑与 `min_date`/`max_date` 范围约束 | [查看详情 →](date.md) |
| **路径补全** | `path` / `path_with` / `PathEntry` | 文件/目录实时补全，支持 `path_with` 注入虚拟文件系统 | [查看详情 →](path.md) |

### 二、选择类（Selection）

| 组件 | 入口函数 / 类型 | 核心用途 | 文档 |
| :--- | :--- | :--- | :--- |
| **二元确认** | `confirm` / `ConfirmModel` | 是/否开关，支持自定义文案与横向/纵向布局 | [查看详情 →](confirm.md) |
| **单选列表** | `select` / `SelectOption` / `SelectModel` | 带 `hint` 副文案、`disabled` 项与 `max_items` 滚动视口的单选 | [查看详情 →](select.md) |
| **单键快选** | `select_key` / `SelectKeyOption` | 按单个快捷键即刻提交，零多余回车 | [查看详情 →](select-key.md) |
| **多选列表** | `multiselect` / `MultiSelectModel` | 空格勾选、`a` 全选、`i` 反选，支持 `required` 必选约束 | [查看详情 →](multiselect.md) |
| **分组多选** | `group_multiselect` / `GroupOption` | 树形分组与整组联动勾选（如 `moonset` 变更包/未变更包选择） | [查看详情 →](group-multiselect.md) |
| **模糊搜索单选** | `autocomplete` / `AutocompleteModel` | 实时关键词过滤、动态 `options_fn` 与 `Tab` 补全 | [查看详情 →](autocomplete.md) |
| **模糊搜索多选** | `autocomplete_multiselect` | 边搜边勾的大规模多选，切换筛选词不丢失已选集合 | [查看详情 →](autocomplete-multiselect.md) |

### 三、反馈与进度类（Feedback & Progress）

| 组件 | 入口函数 / 类型 | 核心用途 | 文档 |
| :--- | :--- | :--- | :--- |
| **加载动画** | `Spinner` / `with_spinner` / `SpinnerIndicator` | 旋转动效（`Dots`）与实时计时（`Timer`），异常/取消自动清理 | [查看详情 →](spinner.md) |
| **进度条** | `Progress` / `ProgressStyle` | `Light` / `Heavy` / `Block` 三风格确定性进度条 | [查看详情 →](progress.md) |
| **串行任务清单** | `tasks` / `Task` | 按序执行一组命名异步任务，支持 `enabled` 条件跳过 | [查看详情 →](tasks.md) |
| **滚动任务日志** | `TaskLog` / `TaskLogGroup` | 限高滚动、自动清洗破坏性 ANSI、成功折叠 / 失败展开排错 | [查看详情 →](task-log.md) |
| **流式分块日志** | `StreamLog` / `stream_*` | 逐 chunk 写入并沿导轨自动折行，适配构建流与 LLM 输出 | [查看详情 →](stream-log.md) |

### 四、排版与日志类（Layout & Logging）

| 组件 | 入口函数 / 类型 | 核心用途 | 文档 |
| :--- | :--- | :--- | :--- |
| **会话首尾与取消** | `intro` / `outro` / `cancel` | 开启导轨、优雅收口与取消状态落幕 | [查看详情 →](intro-outro-cancel.md) |
| **导轨结构化日志** | `log_info` / `log_success` / `log_step` / `log_warn` / `log_warning` / `log_error` / `log_message` | 6 级语义化日志，无缝嵌入时间线导轨 | [查看详情 →](log.md) |
| **提示卡片与盒子** | `note` / `box` / `BoxAlign` / `BoxWidth` | 圆角/直角自适应宽度卡片与多方向对齐容器 | [查看详情 →](note-and-box.md) |

---

> [!TIP]
> 需要多步骤向导编排、自定义 `Theme` 或完全突破标准组件的自定义 TUI（如 `moon-taze`）？请阅读 **[使用指南](../guide/README.md)** 中的 [04 多步骤向导](../guide/04-wizard-flows.md)、[05 主题与会话](../guide/05-theming-and-sessions.md) 和 [06 深度自定义 UI 实战](../guide/06-custom-ui.md)。
