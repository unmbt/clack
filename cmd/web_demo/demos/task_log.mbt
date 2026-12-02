///|
/// `TaskLog` — 限高滚动任务日志演示（运行中限高 3 行，成功后自动折叠）
pub async fn demo_task_log(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("TaskLog · 滚动任务日志", session~)
  let tlog = @clack.TaskLog(
    title="运行 moon test",
    limit=3,
    retain_log=false,
    session~,
  )
  tlog.start()
  let lines = [
    "[1/6] compiling unmbt/clack/ansi...", "[2/6] compiling unmbt/clack/core...",
    "[3/6] compiling unmbt/clack/term...", "[4/6] compiling unmbt/clack/prompts...",
    "[5/6] compiling unmbt/clack/flow...", "[6/6] running 128 unit tests... ok",
  ]
  for line in lines {
    @async.sleep(320)
    tlog.message(line)
  }
  @async.sleep(380)
  tlog.success("全部 128 个测试通过（详细日志已自动折叠）")
  @clack.outro("测试流水线完成", session~)
}
