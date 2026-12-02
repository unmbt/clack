///|
test "WasmDemoSession full wizard flow with StepBack, Esc flush, resize, and summary" {
  let s = @wasm_demo.WasmDemoSession(
    cols=80,
    rows=24,
    minimal=false,
    color_level=None,
  )
  let init_out = s.start()
  inspect(
    init_out.contains("unmbt/clack · Pure Wasm xterm.js Demo"),
    content="true",
  )
  inspect(init_out.contains("Package name"), content="true")
  inspect(s.is_done(), content="false")

  // Step 0: type package name and submit
  let _ = s.feed_text("hello-wasm")
  let step1 = s.feed_text("\r")
  inspect(step1.contains("Pick target backend"), content="true")

  // Resize while on Step 1 should reflow without finishing
  let resized = s.resize(48, 12)
  inspect(resized.contains("Pick target backend"), content="true")
  inspect(s.is_done(), content="false")

  // StepBack via bare Esc + 20ms flush back to Step 0, preserving previous input
  let esc_out = s.feed_text("\u{001b}")
  inspect(esc_out, content="")
  inspect(s.has_pending_escape(), content="true")
  let back_out = s.flush_escape()
  inspect(s.has_pending_escape(), content="false")
  inspect(back_out.contains("Package name"), content="true")
  inspect(back_out.contains("hello-wasm"), content="true")

  // Re-submit Step 0, default selection is Native (index 0); submit -> Step 2
  let _ = s.feed_text("\r")
  let step2 = s.feed_text("\r")
  inspect(step2.contains("Create project now?"), content="true")

  // Shift+Tab back to Step 1, move down twice (Native -> JavaScript -> WebAssembly), then confirm
  let back_to_target = s.feed_text("\u{001b}[Z")
  inspect(back_to_target.contains("Pick target backend"), content="true")
  let _ = s.feed_text("\u{001b}[B")
  let _ = s.feed_text("\u{001b}[B")
  let _ = s.feed_text("\r")
  let done_out = s.feed_text("\r")
  inspect(s.is_done(), content="true")
  inspect(done_out.contains("◇  Summary"), content="true")
  inspect(done_out.contains("Package : hello-wasm"), content="true")
  inspect(done_out.contains("Target  : wasm"), content="true")
  inspect(done_out.contains("Pure Wasm demo complete!"), content="true")
  inspect(done_out.contains("\u{001b}[?25h"), content="true")
}

///|
test "WasmDemoSession MinimalTheme and Ctrl+C cancellation" {
  let s = @wasm_demo.WasmDemoSession(
    cols=60,
    rows=20,
    minimal=true,
    color_level=None,
  )
  let init_out = s.start()
  inspect(init_out.contains("Package name"), content="true")
  let cancel_out = s.feed_text("\u{0003}")
  inspect(s.is_done(), content="true")
  inspect(cancel_out.contains("Operation canceled."), content="true")
  inspect(cancel_out.contains("\u{001b}[?2004l\u{001b}[?25h"), content="true")
}
