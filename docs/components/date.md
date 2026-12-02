# `date` — 结构化日期选择

> 分类：**输入类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal` · 无头模型：`@core.DateModel`
> [← 上一个：multiline](multiline.md) · [组件总览](README.md) · [下一个：path →](path.md)

`date` 提供分段式（年 / 月 / 日）交互日期选择器，内置闰年天数校验（`days_in_month`）、上下键步进、直接键入数字、日期格式自定义（`Ymd` / `Mdy` / `Dmy`）以及 `min_date` / `max_date` 边界检查。

---

## 终端渲染预览

```text
  输入态（Active，当前高亮日段）         提交态（Submitted）
  ◆  计划发布日期                        ◇  计划发布日期
  │  2026 / 12 / [02]                   │  2026/12/02
  └                                     │
```

---

## 基础用法

```moonbit
let release_date = match
  @clack.date(
    "计划发布日期",
    initial_value=@clack.SimpleDate(2026, 12, 2),
    default_value=@clack.SimpleDate(2026, 12, 2),
  ) {
  Submitted(d) => d
  Cancelled | StepBack => {
    @clack.cancel()
    return
  }
}

@clack.log_info("已选定：\{release_date.to_iso_string()}")
```

---

## 进阶用法

### 1. 自定义格式、分隔符与起止日期范围

```moonbit
let d = @clack.date(
  "选择有效截止日期",
  format=Dmy,          // 日-月-年（还支持 Ymd、Mdy）
  separator="-",       // 渲染为 02-12-2026
  initial_value=@clack.SimpleDate(2026, 12, 10),
  min_date=@clack.SimpleDate(2026, 12, 1),
  max_date=@clack.SimpleDate(2027, 6, 30),
  validate=fn(picked) {
    // 还可以附加自定义业务规则校验
    if picked.month == 1 && picked.day == 1 {
      Some("元旦当天封版，请选择其他日期")
    } else {
      None
    }
  },
  session~,
)
```

---

## API 签名与关联类型

```moonbit
pub async fn date(
  message : String,
  format~ : DateFormat = Ymd,
  separator~ : String = "/",
  initial_value? : SimpleDate,
  default_value? : SimpleDate,
  min_date? : SimpleDate,
  max_date? : SimpleDate,
  validate? : (SimpleDate) -> String?,
  validate_async? : async (SimpleDate) -> String?,
  allow_back~ : Bool = false,
  session? : Session,
) -> PromptOutcome[SimpleDate] raise TermError
```

### 关联类型

```moonbit
pub(all) enum DateFormat {
  Ymd  // 年 / 月 / 日
  Mdy  // 月 / 日 / 年
  Dmy  // 日 / 月 / 年
}

pub(all) struct SimpleDate {
  year : Int32
  month : Int32
  day : Int32
}
// 构造与方法：
// SimpleDate(year, month, day)
// SimpleDate::compare(a, b) -> Int32
// SimpleDate::to_iso_string(self) -> String  // 例如 "2026-12-02"
```

### 参数表

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `message` | `String` | *(必填)* | 提示标题文案 |
| `format` | `DateFormat` | `Ymd` | 分段顺序：`Ymd`、`Mdy` 或 `Dmy` |
| `separator` | `String` | `"/"` | 分段之间的分隔符（如 `"/"`、`"-"`、`"."`） |
| `initial_value` | `SimpleDate?` | `None` | 预填初始日期 |
| `default_value` | `SimpleDate?` | `None` | 空提交或非交互模式下的默认日期 |
| `min_date` | `SimpleDate?` | `None` | 允许的最早日期（含），早于该值时阻止提交并提示错误 |
| `max_date` | `SimpleDate?` | `None` | 允许的最晚日期（含），晚于该值时阻止提交并提示错误 |
| `validate` | `((SimpleDate) -> String?)?` | `None` | 同步自定义校验 |
| `validate_async` | `(async (SimpleDate) -> String?)?` | `None` | 异步自定义校验 |
| `allow_back` | `Bool` | `false` | 是否允许 `Shift+Tab` / `Esc` 返回 `StepBack` |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 快捷键与行为

| 按键 | 行为 |
| :--- | :--- |
| `←` / `→` / `Tab` | 在年、月、日三个分段之间切换激活焦段 |
| `↑` / `↓` | 递增或递减当前激活分段的数值 |
| `0`～`9` | 直接键入数字填充当前分段，满位自动跳至下一分段 |
| `Backspace` | 清空或退格当前分段输入 |
| `Enter` | 校验日期合法性（含闰年天数、`min_date`/`max_date`、`validate`）并提交 |
| `Shift+Tab` / `Esc` | `allow_back=true` 时返回 `StepBack` |
| `Ctrl+C` | 返回 `Cancelled` |

### 非交互 / CI 降级行为

- `NonInteractivePolicy::UseDefaults`：优先取 `initial_value`，其次 `default_value`，完整校验 `min_date`、`max_date`、`validate`、`validate_async` 后返回 `Submitted(d)`；否则抛出 `TermError::NotInteractive`。

---

## 无头状态机（`@core.DateModel`）

```moonbit
let model = @core.DateModel(
  "Release date",
  format=Ymd,
  separator="-",
  initial_value=@core.SimpleDate(2026, 12, 2),
)
```

---

## 相关链接

- 相关组件：[text](text.md) · [select](select.md)
- 延伸指南：[02 交互心智模型与校验](../guide/02-prompts-and-validation.md)
