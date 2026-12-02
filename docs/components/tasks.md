# `tasks` & `Task` — 串行任务清单

> 分类：**反馈与进度类** · 所属包：`@clack` / `@clack/prompts` / `@clack/minimal`
> [← 上一个：progress](progress.md) · [组件总览](README.md) · [下一个：task-log →](task-log.md)

`tasks` 按顺序执行一组命名的异步 `Task`，自动为每个启用的任务包裹一个动画 `Spinner`，并在该任务完成后将标题替换为自定义完成文案（或保留原标题）。非常适合脚手架初始化、多阶段检查等流水线场景。

---

## 终端渲染预览

```text
  ◇  校验 Git 工作树干净
  │
  ◇  生成 moon.mod 与目录骨架
  │
  ◒  正在安装依赖...
  │
```

---

## 基础用法

```moonbit
@clack.tasks(
  [
    @clack.Task("生成项目目录骨架", async fn(spinner) {
      @async.sleep(150)
      spinner.message("写入 moon.mod 与 moon.pkg")
      @async.sleep(150)
      Some("项目骨架已生成") // 返回 Some(msg) 会替换完成行文案
    }),
    @clack.Task("初始化 Git 仓库", async fn(_) {
      @async.sleep(150)
      None // 返回 None 时沿用任务原标题
    }),
  ],
  session~,
)
```

---

## 进阶用法

### 使用 `enabled` 条件跳过特定步骤

无需在外部手动 `Array::push` 拼接数组，直接把配置布尔值传给 `enabled~`：

```moonbit
@clack.tasks(
  [
    @clack.Task("安装依赖", enabled=cfg.install_deps, async fn(_) {
      run_moon_update()
      Some("依赖已就绪")
    }),
    @clack.Task("运行初始化测试", enabled=cfg.run_tests, async fn(spin) {
      spin.message("执行 moon test...")
      run_moon_test()
      Some("全部测试通过")
    }),
  ],
  session~,
)
```

---

## API 签名与关联类型

```moonbit
pub struct Task {
  title : String
  enabled : Bool
  run : async (Spinner) -> String?
}

pub fn Task::Task(
  title : String,
  enabled~ : Bool = true,
  run : async (Spinner) -> String?,
) -> Task

pub async fn tasks(
  items : Array[Task],
  session? : Session,
) -> Unit
```

| 参数 | 类型 | 默认值 | 说明 |
| :--- | :--- | :--- | :--- |
| `title` | `String` | *(必填)* | 任务启动时的 Spinner 文案；当 `run` 返回 `None` 或 `Some("")` 时也作为完成文案 |
| `enabled` | `Bool` | `true` | 为 `false` 时自动跳过该任务，不渲染任何输出 |
| `run` | `async (Spinner) -> String?` | *(必填)* | 任务体；可调用 `spinner.message(...)` 实时更新中间状态，返回 `Some("完成消息")` 自定义最终落盘文案 |
| `session` | `Session?` | `None` | 可选会话配置 |

---

## 相关链接

- 相关组件：[spinner](spinner.md) · [task-log](task-log.md) · [progress](progress.md)
- 延伸指南：[03 反馈排版与异步任务编排](../guide/03-feedback-and-async.md)
