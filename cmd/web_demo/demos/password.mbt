///|
/// `password` — 掩码密码输入演示（支持长度校验与错后清空）
pub async fn demo_password(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("password · 密码输入", session~)
  match
    @clack.password(
      "请输入发布 Token（至少 6 位）",
      mask=Some('•'),
      clear_on_error=true,
      validate=fn(v) {
        if v.length() < 6 {
          Some("Token 长度至少为 6 位")
        } else {
          None
        }
      },
      session~,
    ) {
    Submitted(secret) =>
      @clack.outro(
        "Token 已验证（长度 \{secret.length()} 位）",
        session~,
      )
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
