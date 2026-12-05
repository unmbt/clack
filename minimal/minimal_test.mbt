///|
async test "minimal: renders compact single-line MinimalTheme output" {
  let vt = @term.VirtualTerminal([b"demo", b"\r", b"\x1b[B", b"\r"])
  let s = @minimal.minimal_session(term=vt, color_level=None)
  let name = @minimal.text("Project", session=s)
  let backend = @minimal.select(
    "Backend",
    [@core.SelectOption("native", "Native"), @core.SelectOption("wasm", "Wasm")],
    session=s,
  )
  debug_inspect(name, content="Submitted(\"demo\")")
  debug_inspect(backend, content="Submitted(\"wasm\")")
  let output = vt.all_output()
  inspect(output.contains("✔ Project · demo"), content="true")
  inspect(output.contains("❯ Wasm"), content="true")
  inspect(output.contains("✔ Backend · Wasm"), content="true")
}

///|
async test "minimal: supports select_key, date, and box" {
  let vt = @term.VirtualTerminal([b"y", b"20261127\r"])
  let s = @minimal.minimal_session(term=vt, color_level=None)
  let action = @minimal.select_key(
    "Proceed",
    [
      @core.SelectKeyOption("y", "yes", "Yes"),
      @core.SelectKeyOption("n", "no", "No"),
    ],
    session=s,
  )
  let dt = @minimal.date("Date", session=s)
  @minimal.box("Minimal box", title="Info", rounded=true, session=s)
  debug_inspect(action, content="Submitted(\"yes\")")
  debug_inspect(dt, content="Submitted({ year: 2026, month: 11, day: 27 })")
  let output = vt.all_output()
  inspect(output.contains("✔ Proceed · Yes"), content="true")
  inspect(output.contains("✔ Date · 2026/11/27"), content="true")
  inspect(output.contains("Minimal box"), content="true")
}

///|
async test "minimal P2-1: parity for session error_message, prompt params, path, log, stream, spinner, progress, task_log, run_prompt" {
  // 1. minimal_session forwards error_message + progress/spinner/with_spinner/task_log/tasks
  let vt_fb = @term.VirtualTerminal([], tty=false)
  let s_fb = @minimal.minimal_session(
    term=vt_fb,
    color_level=None,
    error_message="MINIMAL_ERR",
  )
  let bar = @minimal.progress(total=4, width=8, style=Block, session=s_fb)
  bar.start(message="Syncing")
  bar.advance(delta=2)
  bar.fail()
  let sp = @minimal.spinner(session=s_fb, indicator=Dots, show_timer=false)
  sp.start("Checking")
  sp.stop(message="Checked")
  let spun = @minimal.with_spinner(
    "Compiling",
    fn(_) { 7 },
    done_message="Compiled",
    session=s_fb,
  )
  inspect(spun, content="7")
  let tl = @minimal.task_log(title="Build", limit=2, spacing=1, session=s_fb)
  tl.message("step a")
  tl.success("Build complete", show_log=true)
  @minimal.tasks([@minimal.Task("T1", fn(_) { Some("T1 ok") })], session=s_fb)
  let fb_out = vt_fb.all_output()
  inspect(fb_out.contains("MINIMAL_ERR"), content="true")
  inspect(fb_out.contains("Checked"), content="true")
  inspect(fb_out.contains("Compiled"), content="true")
  inspect(fb_out.contains("Build complete"), content="true")
  inspect(fb_out.contains("T1 ok"), content="true")

  // 2. log_* and stream_* parity
  let vt_log = @term.VirtualTerminal([], tty=false)
  let s_log = @minimal.minimal_session(term=vt_log, color_level=None)
  @minimal.log_info("i", spacing=0, session=s_log)
  @minimal.log_step("st", spacing=0, session=s_log)
  @minimal.log_success("ok", spacing=0, session=s_log)
  @minimal.log_warn("w1", spacing=0, session=s_log)
  @minimal.log_warning("w2", spacing=0, session=s_log)
  @minimal.log_error("e", spacing=0, session=s_log)
  @minimal.log_message("m", symbol=">", spacing=0, session=s_log)
  let sl = @minimal.stream_log(kind="info", session=s_log)
  sl.write("stream-a")
  sl.finish()
  @minimal.stream_message(["sm"], session=s_log)
  @minimal.stream_info(["si"], session=s_log)
  @minimal.stream_step(["ss"], session=s_log)
  @minimal.stream_success(["su"], session=s_log)
  @minimal.stream_warn(["sw"], session=s_log)
  @minimal.stream_warning(["sw2"], session=s_log)
  @minimal.stream_error(["se"], session=s_log)
  let log_out = vt_log.all_output()
  inspect(log_out.contains("stream-a"), content="true")
  inspect(log_out.contains("sw2"), content="true")
  inspect(log_out.contains("se"), content="true")

  // 3. Synced optional params on select / multiselect / group_multiselect / autocomplete
  let vt_sel = @term.VirtualTerminal([b"\r", b" \r", b" \r", b"\r"])
  let s_sel = @minimal.minimal_session(term=vt_sel, color_level=None)
  let r_sel = @minimal.select(
    "One",
    [@core.SelectOption("a", "A")],
    show_instructions=false,
    session=s_sel,
  )
  let r_ms = @minimal.multiselect(
    "Many",
    [@core.SelectOption("a", "A")],
    show_instructions=false,
    session=s_sel,
  )
  let r_gm = @minimal.group_multiselect(
    "Grouped",
    [@core.GroupOption("G", [@core.SelectOption("a", "A")])],
    selectable_groups=false,
    group_spacing=1,
    show_instructions=false,
    session=s_sel,
  )
  let r_ac = @minimal.autocomplete(
    "Search",
    [@core.SelectOption("alpha", "Alpha"), @core.SelectOption("beta", "Beta")],
    initial_user_input="be",
    complete_on_tab=true,
    empty_error="Nothing matched",
    session=s_sel,
  )
  debug_inspect(r_sel, content="Submitted(\"a\")")
  debug_inspect(r_ms, content="Submitted([\"a\"])")
  debug_inspect(r_gm, content="Submitted([\"a\"])")
  debug_inspect(r_ac, content="Submitted(\"beta\")")

  // 4. path_with, path, and run_prompt parity
  let vt_p = @term.VirtualTerminal([b"\r", b"\r", b"\r"])
  let s_p = @minimal.minimal_session(term=vt_p, color_level=None)
  let r_pw = @minimal.path_with(
    "Virtual path",
    root="/v",
    exists=fn(p) { p == "/v" || p == "/v/file.mbt" },
    is_dir=fn(p) { p == "/v" },
    list_dir=fn(_) { [@minimal.PathEntry("/v/file.mbt", false)] },
    session=s_p,
  )
  let r_path = @minimal.path(
    "Workspace manifest",
    root=".",
    initial_value="moon.mod",
    session=s_p,
  )
  let model = @core.TextModel("Direct", initial_value="ok", with_guide=false)
  let r_rp = @minimal.run_prompt(
    model.as_adapter(),
    cancel_previous_background=true,
    session=s_p,
  )
  debug_inspect(r_pw, content="Submitted(\"/v/file.mbt\")")
  debug_inspect(r_path, content="Submitted(\"moon.mod\")")
  debug_inspect(r_rp, content="Submitted(\"ok\")")
}
