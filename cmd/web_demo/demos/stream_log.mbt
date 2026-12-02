///|
/// `StreamLog` & `stream_*` — 流式分块日志演示（逐块输出并自动沿导轨折行）
pub async fn demo_stream_log(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("StreamLog · 流式分块日志", session~)
  let stream = @clack.StreamLog::start(kind="info", session~)
  let chunks = [
    "正在生成变更摘要：", "新增 20 款组件交互演示，", "支持实时切换 Clack 与 Minimal 主题，",
    "并自动按终端宽度换行与对齐左侧导轨。",
  ]
  for chunk in chunks {
    @async.sleep(280)
    stream.write(chunk)
  }
  stream.finish()
  @async.sleep(220)
  @clack.stream_success(
    [
      "构建完成，", "共耗时 1.24s，", "产物已输出至 _build/js/release。",
    ],
    session~,
  )
  @clack.outro("流式输出结束", session~)
}
