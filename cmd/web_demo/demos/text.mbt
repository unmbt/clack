///|
/// `text` — 单行文本输入演示（含占位符、默认值与同步校验）
pub async fn demo_text(session : @clack.Session) -> Unit raise @clack.TermError {
  @clack.intro("text · 单行文本输入", session~)
  match
    @clack.text(
      "请输入项目名称",
      placeholder="my-moon-app",
      default_value="my-moon-app",
      validate=fn(raw) {
        let s = raw.trim()
        if s.contains(" ") {
          Some("项目名称不能包含空格")
        } else {
          None
        }
      },
      session~,
    ) {
    Submitted(name) => @clack.outro("已创建项目：\{name}", session~)
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
