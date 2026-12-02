///|
/// `date` — 分段式日期选择演示（支持左右切段、上下调值与范围校验）
pub async fn demo_date(session : @clack.Session) -> Unit raise @clack.TermError {
  @clack.intro("date · 日期选择", session~)
  match
    @clack.date(
      "选择计划发布日期（2026-01-01 ~ 2027-12-31）",
      format=Ymd,
      separator="-",
      initial_value=@clack.SimpleDate(2026, 12, 2),
      default_value=@clack.SimpleDate(2026, 12, 2),
      min_date=@clack.SimpleDate(2026, 1, 1),
      max_date=@clack.SimpleDate(2027, 12, 31),
      session~,
    ) {
    Submitted(picked) =>
      @clack.outro(
        "已选定发布日期：\{picked.to_iso_string()}",
        session~,
      )
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
