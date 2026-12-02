///|
/// `group_multiselect` — 分组多选演示（支持在分组标题上按空格整组勾选）
pub async fn demo_group_multiselect(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("group_multiselect · 分组多选", session~)
  match
    @clack.group_multiselect(
      "选择本次要发布的子包",
      [
        @clack.GroupOption("Core", [
          @clack.SelectOption(
            "ansi",
            "unmbt/clack/ansi",
            hint="SGR 着色与宽字符",
          ),
          @clack.SelectOption(
            "core",
            "unmbt/clack/core",
            hint="无头状态机",
          ),
        ]),
        @clack.GroupOption("UI & Flow", [
          @clack.SelectOption(
            "prompts",
            "unmbt/clack/prompts",
            hint="20 款组件",
          ),
          @clack.SelectOption(
            "flow",
            "unmbt/clack/flow",
            hint="多步骤向导",
          ),
        ]),
      ],
      initial_values=["ansi", "core"],
      session~,
    ) {
    Submitted(pkgs) => {
      let summary = pkgs.join(", ")
      @clack.outro("已勾选子包：\{summary}", session~)
    }
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
