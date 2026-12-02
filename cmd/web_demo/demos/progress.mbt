///|
/// `Progress` — 确定性进度条演示（Heavy / Block 样式）
pub async fn demo_progress(session : @clack.Session) -> Unit {
  @clack.intro("Progress · 进度条", session~)
  let modules = ["ansi", "core", "term", "prompts", "flow", "cli"]
  let bar = @clack.Progress(
    total=modules.length(),
    width=26,
    style=Heavy,
    session~,
  )
  bar.start(message="准备构建模块")
  for i = 0; i < modules.length(); i = i + 1 {
    @async.sleep(240)
    bar.advance(
      delta=1,
      message="已编译 \{modules[i]} (\{i + 1}/\{modules.length()})",
    )
  }
  bar.stop(message="全部 \{modules.length()} 个模块构建完成")
  @clack.outro("构建产物已就绪", session~)
}
