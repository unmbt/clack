///|
/// `note` & `box` — 导轨圆角提示卡片与对齐盒子演示
pub async fn demo_note_and_box(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  let styler = session.styler
  @clack.intro("note & box · 卡片与盒子", session~)
  @clack.note(
    "下一步操作",
    "cd my-moon-app\nmoon run --target native cmd/demo",
    session~,
  )
  @clack.box(
    "unmbt/clack v0.3.0\nNative · JS · Wasm · Wasm-GC",
    title="发布汇总",
    content_align=Center,
    title_align=Left,
    rounded=true,
    format_border=fn(b) { styler.cyan(b) },
    session~,
  )
  @clack.outro("排版组件演示完成", session~)
}
