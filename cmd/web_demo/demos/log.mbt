///|
/// `log_*` — 6 级语义化结构日志演示
pub async fn demo_log(session : @clack.Session) -> Unit raise @clack.TermError {
  @clack.intro("log_* · 导轨结构化日志", session~)
  @clack.log_step("1/3 检查工作区环境", session~)
  @clack.log_info(
    "检测到 MoonBit v1.0.0-rc1，已启用 TrueColor",
    session~,
  )
  @clack.log_success("依赖校验通过（0 个冲突）", session~)
  @clack.log_warn(
    "未设置 MOON_TOKEN，将跳过远程发布步骤",
    session~,
  )
  @clack.log_error(
    "演示错误态：目标路径 dist/ 不可写（模拟）",
    session~,
  )
  @clack.log_message(
    "普通说明行：支持多行文本\n第二行自动沿左侧导轨对齐",
    session~,
  )
  @clack.outro("日志输出演示完成", session~)
}
