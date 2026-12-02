///|
/// `multiline` — 多行文本编辑演示（支持换行与提交按钮）
pub async fn demo_multiline(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("multiline · 多行编辑", session~)
  match
    @clack.multiline(
      "填写本次变更摘要（Enter 换行，Tab 切到 Submit 提交）",
      placeholder="例如：\n- 新增在线交互演示\n- 优化文档说明",
      default_value="- 新增组件交互演示",
      show_submit=true,
      session~,
    ) {
    Submitted(body) => {
      @clack.note("变更摘要", body, session~)
      @clack.outro("多行内容已保存", session~)
    }
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
