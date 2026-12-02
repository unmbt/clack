///|
/// `autocomplete_multiselect` — 模糊搜索多选演示（边搜边勾，切换搜索词保留已选）
pub async fn demo_autocomplete_multiselect(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("autocomplete_multiselect · 模糊多选", session~)
  match
    @clack.autocomplete_multiselect(
      "搜索并勾选需要的组件",
      [
        @clack.SelectOption("text", "text", hint="单行文本输入"),
        @clack.SelectOption("password", "password", hint="密码掩码输入"),
        @clack.SelectOption("select", "select", hint="单选列表"),
        @clack.SelectOption("multiselect", "multiselect", hint="多选列表"),
        @clack.SelectOption("spinner", "spinner", hint="加载旋转动画"),
        @clack.SelectOption("progress", "progress", hint="确定性进度条"),
        @clack.SelectOption("task-log", "task-log", hint="滚动折叠日志"),
      ],
      initial_values=["text", "select"],
      placeholder="输入关键词筛选，Space 勾选，Enter 提交...",
      max_items=5,
      session~,
    ) {
    Submitted(items) => {
      let summary = items.join(", ")
      @clack.outro("已选择 \{items.length()} 项：\{summary}", session~)
    }
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
