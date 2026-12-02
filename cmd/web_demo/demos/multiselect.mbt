///|
/// `multiselect` — 多选列表演示（空格勾选、a 全选、i 反选）
pub async fn demo_multiselect(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("multiselect · 多选列表", session~)
  match
    @clack.multiselect(
      "勾选需要启用的功能模块",
      [
        @clack.SelectOption(
          "lint",
          "代码检查",
          hint="moon check --deny-warn",
        ),
        @clack.SelectOption("fmt", "自动格式化", hint="moon fmt"),
        @clack.SelectOption(
          "ci",
          "GitHub Actions",
          hint="多平台自动测试",
        ),
        @clack.SelectOption("docs", "在线文档站", hint="Vite + xterm.js"),
      ],
      initial_values=["lint", "fmt"],
      session~,
    ) {
    Submitted(items) => {
      let summary = items.join(", ")
      @clack.outro("已启用模块：\{summary}", session~)
    }
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
