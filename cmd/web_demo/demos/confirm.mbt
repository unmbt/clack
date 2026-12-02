///|
/// `confirm` — 二元确认开关演示
pub async fn demo_confirm(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("confirm · 二元确认", session~)
  match
    @clack.confirm(
      "是否立即初始化 Git 仓库？",
      initial_value=true,
      active_label="是，立即初始化",
      inactive_label="暂不需要",
      session~,
    ) {
    Submitted(true) => @clack.outro("已执行 git init", session~)
    Submitted(false) => @clack.outro("已跳过 Git 初始化", session~)
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
