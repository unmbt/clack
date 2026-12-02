///|
/// `tasks` — 串行任务清单演示（含 enabled 条件跳过）
pub async fn demo_tasks(session : @clack.Session) -> Unit {
  @clack.intro("tasks · 串行任务清单", session~)
  @clack.tasks(
    [
      @clack.Task("检查依赖清单", _spin => {
        @async.sleep(450)
        Some("依赖检查通过（0 个外部依赖）")
      }),
      @clack.Task("编译核心包与组件", spin => {
        @async.sleep(450)
        spin.message("正在链接 JS 产物")
        @async.sleep(450)
        Some("编译完成（耗时 0.9s）")
      }),
      @clack.Task("生成可选 Docker 镜像", enabled=false, _spin => {
        Some("已跳过")
      }),
      @clack.Task("运行冒烟测试", _spin => {
        @async.sleep(450)
        Some("22/22 全部通过")
      }),
    ],
    session~,
  )
  @clack.outro("全部任务执行完毕", session~)
}
