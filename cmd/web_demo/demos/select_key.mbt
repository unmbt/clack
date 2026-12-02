///|
/// `select_key` — 单键快选演示（按快捷键直接提交，无需再按回车）
pub async fn demo_select_key(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("select_key · 单键快选", session~)
  match
    @clack.select_key(
      "接下来执行哪项操作？",
      [
        @clack.SelectKeyOption(
          "c",
          "continue",
          "Continue",
          hint="立即执行构建",
        ),
        @clack.SelectKeyOption(
          "d",
          "dry_run",
          "Dry run",
          hint="仅预览不写入磁盘",
        ),
        @clack.SelectKeyOption("q", "quit", "Quit", hint="取消并退出"),
      ],
      session~,
    ) {
    Submitted("continue") => @clack.outro("已触发立即执行", session~)
    Submitted("dry_run") =>
      @clack.outro("已进入预演模式（Dry run）", session~)
    Submitted(_) | Cancelled | StepBack => @clack.cancel(session~)
  }
}
