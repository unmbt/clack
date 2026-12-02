///|
/// `intro` / `outro` / `cancel` — 会话首尾与取消收口演示
pub async fn demo_intro_outro_cancel(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("create-moon-app v0.3.0", session~)
  @clack.log_step("已读取当前目录配置", session~)
  match
    @clack.confirm(
      "选择收尾效果（选「是」看 outro，选「否」或按 Ctrl+C 看 cancel）",
      initial_value=true,
      active_label="成功收尾 (outro)",
      inactive_label="取消落幕 (cancel)",
      session~,
    ) {
    Submitted(true) =>
      @clack.outro("全部完成！运行 moon run 启动项目", session~)
    Submitted(false) =>
      @clack.cancel(message="用户已主动中止本次向导", session~)
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
