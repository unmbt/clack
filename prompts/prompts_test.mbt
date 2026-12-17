///|
async test "prompts: Bracketed Paste across text + confirm does not leak 'y' into confirm" {
  let vt = @term.VirtualTerminal([
    b"\x1b[200~demo-pkg\r\ny\r\n\x1b[201~", b"\r", b"n",
  ])
  let session = @prompts.Session(term=vt, color_level=None)
  let r1 = @prompts.text("Project name", session~)
  let r2 = @prompts.confirm("Initialize git?", initial_value=true, session~)
  debug_inspect(r1, content="Submitted(\"demo-pkg y\")")
  debug_inspect(r2, content="Submitted(false)")
  inspect(vt.in_raw_mode(), content="false")
}

///|
async test "prompts: cancel() without message uses session.cancel_message (upstream #643)" {
  let vt = @term.VirtualTerminal([])
  let session = @prompts.Session(term=vt, color_level=None)
  @prompts.cancel(session~)
  inspect(vt.all_output(), content="└  Canceled\n\n")

  let vt2 = @term.VirtualTerminal([])
  let session2 = @prompts.Session(
    term=vt2,
    color_level=None,
    cancel_message="Aborted by user",
  )
  @prompts.cancel(session=session2)
  inspect(vt2.all_output(), content="└  Aborted by user\n\n")
}

///|
async test "prompts: non-interactive CI UseDefaults vs Fail policy" {
  let vt_default = @term.VirtualTerminal([], tty=false)
  let s_def = @prompts.Session(term=vt_default, non_interactive=UseDefaults)
  debug_inspect(
    @prompts.text("Name", default_value="auto-pkg", session=s_def),
    content="Submitted(\"auto-pkg\")",
  )
  debug_inspect(
    @prompts.confirm("Publish?", initial_value=false, session=s_def),
    content="Submitted(false)",
  )
  debug_inspect(
    @prompts.select(
      "Target",
      [
        @core.SelectOption("a", "A", disabled=true),
        @core.SelectOption("b", "B"),
      ],
      session=s_def,
    ),
    content="Submitted(\"b\")",
  )

  // Missing default in UseDefaults raises NotInteractive
  let missing_err = try {
    ignore(@prompts.text("Required without default", session=s_def))
    false
  } catch {
    NotInteractive(_) => true
    _ => false
  }
  inspect(missing_err, content="true")

  // Fail policy raises NotInteractive even with default_value
  let s_fail = @prompts.Session(term=vt_default, non_interactive=Fail)
  let fail_err = try {
    ignore(@prompts.text("Name", default_value="x", session=s_fail))
    false
  } catch {
    NotInteractive(_) => true
    _ => false
  }
  inspect(fail_err, content="true")
}

///|
async test "prompts: group_multiselect whole-group toggle & narrow viewport rows=10" {
  let vt = @term.VirtualTerminal([b" ", b"\r"], cols=60, rows=10)
  let session = @prompts.Session(term=vt, color_level=None)
  let res = @prompts.group_multiselect(
    "Packages to bump",
    [
      @core.GroupOption("Changed", [
        @core.SelectOption("core", "core"),
        @core.SelectOption("cli", "cli"),
      ]),
      @core.GroupOption("Unchanged", [@core.SelectOption("docs", "docs")]),
    ],
    session~,
  )
  debug_inspect(res, content="Submitted([\"core\", \"cli\"])")
}

///|
async test "prompts: Spinner resize reflow (upstream #645), non-TTY fallback, and Progress" {
  // 1. Animated spinner with resize mid-flight (upstream #645)
  let vt = @term.VirtualTerminal([], cols=80, rows=24, tty=true)
  let s = @prompts.Session(term=vt, color_level=None)
  let sp = @prompts.Spinner(session=s)
  sp.start("Downloading toolchain packages for MoonBit")
  vt.set_size(24, 24)
  sp.tick()
  sp.stop(message="Installed")
  let out = vt.all_output()
  // Resize emitted line-clear and final frame committed with ◇  Installed
  inspect(out.contains("\r\u{001b}[2K"), content="true")
  inspect(out.contains("◇  Installed"), content="true")
  inspect(out.contains("\u{001b}[?25h"), content="true")

  // 2. Non-TTY spinner & progress emit static logs with zero background timers
  let vt_ci = @term.VirtualTerminal([], tty=false)
  let s_ci = @prompts.Session(term=vt_ci, color_level=None)
  let val = @prompts.with_spinner(
    "Building",
    fn(spinner) {
      spinner.message("Linking")
      42
    },
    done_message="Built",
    session=s_ci,
  )
  inspect(val, content="42")
  inspect(vt_ci.all_output().contains("◇  Built"), content="true")

  let prog = @prompts.Progress(total=4, width=10, session=s_ci)
  prog.start(message="Uploading")
  prog.advance(delta=2)
  prog.message("Almost done")
  prog.stop(message="Uploaded")
  inspect(vt_ci.all_output().contains("◇  Uploaded"), content="true")
}

///|
async test "prompts: with_spinner on TTY CallbackTerminal cancels cleanly and restores terminal" {
  let out : Array[String] = []
  let ct = @term.CallbackTerminal(
    on_write=fn(s) { out.push(s.to_owned()) },
    cols=60,
    rows=20,
    tty=true,
  )
  let s = @prompts.Session(term=ct, color_level=None)
  // Feed stray keypress 'a' that must be silently ignored while spinner runs
  ct.push_text("a")
  let res = @async.with_timeout_opt(40, () => {
    @prompts.with_spinner(
      "Long work",
      _ => {
        @async.sleep(500)
        1
      },
      interval_ms=15,
      session=s,
    )
  })
  debug_inspect(res, content="None")
  inspect(ct.in_raw_mode(), content="false")
  let joined = out.join("")
  inspect(joined.contains("\u{001b}[?25h"), content="true")
  inspect(joined.contains("■  Canceled"), content="true")
}

///|
async test "prompts: async validate renders Validating phase, rejects, then accepts" {
  let vt = @term.VirtualTerminal([b"bad\r", b"\x7f\x7f\x7fok\r"])
  let s = @prompts.Session(term=vt, color_level=None)
  let res = @prompts.text(
    "Package name",
    validate_async=async fn(v) {
      @async.pause()
      if v == "bad" {
        Some("Name already taken")
      } else {
        None
      }
    },
    session=s,
  )
  debug_inspect(res, content="Submitted(\"ok\")")
  let out = vt.all_output()
  inspect(out.contains("Validating..."), content="true")
  inspect(out.contains("Name already taken"), content="true")
}

///|
async test "prompts: select_key, autocomplete_multiselect, multiline, and date" {
  // select_key
  let vt_sk = @term.VirtualTerminal([b"c"])
  let s_sk = @prompts.Session(term=vt_sk, color_level=None)
  let sk = @prompts.select_key(
    "Action",
    [
      @core.SelectKeyOption("c", "continue", "Continue"),
      @core.SelectKeyOption("a", "abort", "Abort"),
    ],
    session=s_sk,
  )
  debug_inspect(sk, content="Submitted(\"continue\")")

  // autocomplete_multiselect: Down + Space to toggle first, Enter to submit
  let vt_am = @term.VirtualTerminal([b"\t\r"])
  let s_am = @prompts.Session(term=vt_am, color_level=None)
  let am = @prompts.autocomplete_multiselect(
    "Pick tags",
    [@core.SelectOption("cli", "CLI"), @core.SelectOption("web", "Web")],
    required=true,
    session=s_am,
  )
  debug_inspect(am, content="Submitted([\"cli\"])")

  // multiline: "hi" + Enter + "ok" + Enter + Enter
  let vt_ml = @term.VirtualTerminal([b"hi\rok\r\r"])
  let s_ml = @prompts.Session(term=vt_ml, color_level=None)
  let ml = @prompts.multiline("Description", session=s_ml)
  debug_inspect(ml, content="Submitted(\"hi\\nok\")")

  // date: type 2026 11 27 + Enter
  let vt_dt = @term.VirtualTerminal([b"20261127\r"])
  let s_dt = @prompts.Session(term=vt_dt, color_level=None)
  let dt = @prompts.date("Release date", session=s_dt)
  debug_inspect(dt, content="Submitted({ year: 2026, month: 11, day: 27 })")
}

///|
async test "prompts: box, note format, log_warning, tasks, task_log, and stream" {
  let vt = @term.VirtualTerminal([], cols=40, tty=false)
  let s = @prompts.Session(term=vt, color_level=None)
  @prompts.box("hello world", title="Notice", rounded=true, session=s)
  @prompts.note("Summary", "a long line", format=fn(l) { "> " + l }, session=s)
  @prompts.log_warning("Heads up", session=s)
  @prompts.tasks(
    [
      @prompts.Task("Step 1", fn(_) { Some("Step 1 done") }),
      @prompts.Task("Skipped", fn(_) { None }, enabled=false),
    ],
    session=s,
  )
  let tl = @prompts.TaskLog(title="Building project", limit=2, session=s)
  tl.message("line 1\u{001b}[2J")
  tl.message("line 2")
  tl.message("line 3")
  let grp = tl.group("Subtask")
  grp.message("sub-line")
  grp.success("Subtask ok")
  tl.success("Build ok", show_log=true)
  @prompts.stream_info(["chunk-1 ", "chunk-2"], session=s)
  let out = vt.all_output()
  inspect(out.contains("╭"), content="true")
  inspect(out.contains("> a long line"), content="true")
  inspect(out.contains("▲  Heads up"), content="true")
  inspect(out.contains("Step 1 done"), content="true")
  inspect(out.contains("Skipped"), content="false")
  inspect(out.contains("Build ok"), content="true")
  inspect(out.contains("\u{001b}[2J"), content="false")
  inspect(out.contains("chunk-1 chunk-2"), content="true")
}

///|
async test "prompts: path_with mocked filesystem completion and directory mode" {
  let vt = @term.VirtualTerminal([b"\r"])
  let s = @prompts.Session(term=vt, color_level=None)
  let res = @prompts.path_with(
    "Select entry",
    root="/app",
    directory=true,
    exists=fn(p) { p == "/app" || p == "/app/src" },
    is_dir=fn(p) { p == "/app" || p == "/app/src" },
    list_dir=fn(d) {
      if d == "/app" {
        [
          @prompts.PathEntry("/app/README.md", false),
          @prompts.PathEntry("/app/src", true),
        ]
      } else {
        [@prompts.PathEntry("/app", true)]
      }
    },
    session=s,
  )
  debug_inspect(res, content="Submitted(\"/app\")")
}

///|
async test "prompts: Spinner::clear and Progress::cancel/clear + accessible mode" {
  let vt = @term.VirtualTerminal([], tty=true)
  let s = @prompts.Session(term=vt, color_level=None, accessible=true)
  let sp = @prompts.Spinner(session=s)
  sp.start("Working")
  sp.clear()
  let prog = @prompts.Progress(total=10, session=s)
  prog.start(message="Copying")
  prog.cancel(message="Aborted")
  inspect(prog.is_cancelled(), content="true")
  prog.clear()
  let out = vt.all_output()
  inspect(out.contains("Working"), content="true")
  inspect(out.contains("■  "), content="false")
  inspect(out.contains("Aborted"), content="true")
}

///|
async test "prompts: run_prompt supports CustomLines and async after_key hook" {
  let vt = @term.VirtualTerminal([b"\x1b[C", b"\r"], cols=60, rows=12, tty=true)
  let s = @prompts.Session(term=vt, color_level=None)
  let state = Ref("initial")
  let loaded = Ref(false)
  let phase : Ref[@core.PromptPhase] = Ref(Active)
  let adapter = @core.PromptAdapter(
    on_key=fn(ev, _) {
      match ev.code {
        Right => {
          state.val = "opened"
          None
        }
        Enter => {
          phase.val = Submitted
          Some(Submitted(state.val))
        }
        _ => None
      }
    },
    view=fn() {
      let body_line = if loaded.val { "loaded-detail" } else { state.val }
      {
        phase: phase.val,
        message: "",
        body: CustomLines(
          header=["Header"],
          lines=[body_line],
          cursor_line=Some(0),
          footer=[],
          clear_on_submit=true,
        ),
        submitted_summary: None,
        with_guide: false,
        max_rows: None,
      }
    },
  )
  let res = @prompts.run_prompt(
    adapter,
    after_key=async fn() noraise {
      if state.val == "opened" {
        @async.sleep(1)
        loaded.val = true
      }
    },
    session=s,
  )
  debug_inspect(res, content="Submitted(\"opened\")")
  inspect(vt.all_output().contains("loaded-detail"), content="true")
  inspect(vt.in_raw_mode(), content="false")
}

///|
async test "prompts: run_prompt on_background redraws live without blocking key input" {
  let frames : Array[String] = []
  let ct = @term.CallbackTerminal(
    on_write=chunk => frames.push(chunk.to_owned()),
    cols=60,
    rows=12,
    tty=true,
  )
  let s = @prompts.Session(term=ct, color_level=None)
  let status = Ref("idle")
  let pending = Ref(false)
  let phase : Ref[@core.PromptPhase] = Ref(Active)
  let adapter = @core.PromptAdapter(
    on_key=fn(ev, _) {
      match ev.code {
        Right => {
          status.val = "loading 0/1"
          pending.val = true
          None
        }
        Enter => {
          phase.val = Submitted
          Some(Submitted(status.val))
        }
        _ => None
      }
    },
    view=fn() {
      {
        phase: phase.val,
        message: "",
        body: CustomLines(
          header=["Header"],
          lines=[status.val],
          cursor_line=Some(0),
          footer=[],
          clear_on_submit=true,
        ),
        submitted_summary: None,
        with_guide: false,
        max_rows: None,
      }
    },
  )
  let res : Ref[@core.PromptOutcome[String]?] = Ref(None)
  @async.with_task_group(group => {
    group.spawn_bg(async fn() {
      res.val = Some(
        @prompts.run_prompt(
          adapter,
          on_background=async fn(redraw) noraise {
            if pending.val {
              pending.val = false
              @async.sleep(15)
              status.val = "loaded 1/1"
              redraw()
            }
          },
          session=s,
        ),
      )
    })
    @async.sleep(5)
    ct.push_input(b"\x1b[C")
    // Immediately rendered "loading 0/1" before the 15ms background task completes
    @async.sleep(5)
    inspect(frames.join("").contains("loading 0/1"), content="true")
    // Wait for background redraw to paint "loaded 1/1"
    @async.sleep(30)
    inspect(frames.join("").contains("loaded 1/1"), content="true")
    ct.push_input(b"\r")
  })
  debug_inspect(res.val, content="Some(Submitted(\"loaded 1/1\"))")
  inspect(ct.in_raw_mode(), content="false")
}

///|
async test "prompts P0 regressions: tasks animates, with_spinner Ctrl+C cancels, password async clear_on_error" {
  // P0-1: tasks() animates on TTY while running
  let vt_tasks = @term.VirtualTerminal([], tty=true)
  let s_tasks = @prompts.Session(term=vt_tasks, color_level=None)
  @prompts.tasks(
    [
      @prompts.Task("Compiling", async fn(_) {
        @async.sleep(220)
        Some("Compiled")
      }),
    ],
    session=s_tasks,
  )
  inspect(vt_tasks.frames().length() > 3, content="true")
  inspect(vt_tasks.all_output().contains("◇  Compiled"), content="true")

  // P0-2: with_spinner cancels task immediately on Ctrl+C (0x03)
  let vt_ctrlc = @term.VirtualTerminal([b"\x03"], tty=true)
  let s_ctrlc = @prompts.Session(term=vt_ctrlc, color_level=None)
  let mut finished = false
  let mut cancelled_err = false
  @prompts.with_spinner(
    "Slow task",
    async fn(_) {
      @async.sleep(300)
      finished = true
    },
    cancel_message="Stopped by Ctrl+C",
    session=s_ctrlc,
  ) catch {
    @term.TermError::EndOfInput => cancelled_err = true
    _ => ()
  }
  inspect(finished, content="false")
  inspect(cancelled_err, content="true")
  inspect(
    vt_ctrlc.all_output().contains("■  Stopped by Ctrl+C"),
    content="true",
  )

  // P0-3: password async validate failure clears buffer when clear_on_error=true
  let vt_pw = @term.VirtualTerminal([b"bad", b"\r", b"\r"], tty=true)
  let s_pw = @prompts.Session(term=vt_pw, color_level=None)
  let seen : Array[String] = []
  let pw_res = @prompts.password(
    "Token",
    clear_on_error=true,
    validate_async=fn(v) {
      seen.push(v)
      if seen.length() == 1 {
        Some("Invalid token")
      } else {
        None
      }
    },
    session=s_pw,
  )
  debug_inspect(pw_res, content="Submitted(\"\")")
  debug_inspect(seen, content="[\"bad\", \"\"]")
}

///|
async test "prompts P0 regressions: path_with default root & batched keys, note theme/wrap, log_message, Progress::fail" {
  // P0-5a: path_with default root='.' lists non-dot entries
  let vt_dot = @term.VirtualTerminal([b"\r"], tty=true)
  let s_dot = @prompts.Session(term=vt_dot, color_level=None)
  let r_dot = @prompts.path_with(
    "Pick file",
    exists=fn(p) { p == "." || p == "README.md" },
    is_dir=fn(p) { p == "." },
    list_dir=fn(_) { [@prompts.PathEntry("README.md", false)] },
    session=s_dot,
  )
  debug_inspect(r_dot, content="Submitted(\"README.md\")")

  // P0-5b: batched input "/s\r" refreshes options before Enter
  let vt_batch = @term.VirtualTerminal([b"/s\r"], tty=true)
  let s_batch = @prompts.Session(term=vt_batch, color_level=None)
  let r_batch = @prompts.path_with(
    "Pick path",
    root="/app",
    exists=fn(p) { p == "/app" || p == "/app/alpha" || p == "/app/src" },
    is_dir=fn(p) { p == "/app" || p == "/app/src" },
    list_dir=fn(_) {
      [
        @prompts.PathEntry("/app/alpha", false),
        @prompts.PathEntry("/app/src", true),
      ]
    },
    session=s_batch,
  )
  debug_inspect(r_batch, content="Submitted(\"/app/src\")")

  // P0-8c: note() respects MinimalTheme even with with_guide=true, and wraps with cols & format when with_guide=false
  let vt_min = @term.VirtualTerminal([], cols=24, tty=true)
  let s_min = @prompts.Session(
    term=vt_min,
    theme=@core.MinimalTheme(),
    color_level=None,
    with_guide=true,
  )
  @prompts.note("Title", "hello", session=s_min)
  inspect(vt_min.all_output().contains("╮"), content="false")

  let vt_wrap = @term.VirtualTerminal([], cols=20, tty=true)
  let s_wrap = @prompts.Session(
    term=vt_wrap,
    color_level=None,
    with_guide=false,
  )
  @prompts.note(
    "Box",
    "012345678901234567890123456789",
    format=fn(l) { ">> " + l },
    session=s_wrap,
  )
  let wrapped_lines = vt_wrap.all_output().trim().split("\n").collect()
  let mut max_line_w : Int32 = 0
  for ln in wrapped_lines {
    let w = @ansi.display_width(ln)
    if w > max_line_w {
      max_line_w = w
    }
  }
  inspect(max_line_w <= 20, content="true")

  // P0-8d: log_message with secondary_symbol keeps line 1 symbol as '│'
  let vt_log = @term.VirtualTerminal([], tty=true)
  let s_log = @prompts.Session(term=vt_log, color_level=None)
  @prompts.log_message("first\nsecond", secondary_symbol=">", session=s_log)
  inspect(vt_log.all_output(), content=">\n│  first\n>  second\n")

  // P0-8e: Progress::fail() without message falls back to session.error_message
  let vt_prog = @term.VirtualTerminal([], tty=false)
  let s_prog = @prompts.Session(
    term=vt_prog,
    color_level=None,
    error_message="CUSTOM_ERR",
  )
  let bar = @prompts.Progress(total=10, session=s_prog)
  bar.start(message="Working")
  bar.fail()
  inspect(vt_prog.all_output().contains("▲  CUSTOM_ERR"), content="true")
}

///|
async test "prompts P1 regressions: value-based options, Spinner CI/on_cancel, Progress accessible, path empty error, TaskLog limit=0/spacing" {
  // Value-based initial_value / initial_values / cursor_at
  let vt_sel = @term.VirtualTerminal([b"\r"])
  let s_sel = @prompts.Session(term=vt_sel, color_level=None)
  let sel_res = @prompts.select(
    "Pick",
    [@core.SelectOption("a", "A"), @core.SelectOption("b", "B")],
    initial_value="b",
    session=s_sel,
  )
  debug_inspect(sel_res, content="Submitted(\"b\")")

  let vt_ms = @term.VirtualTerminal([b" ", b"\r"])
  let s_ms = @prompts.Session(term=vt_ms, color_level=None)
  let ms_res = @prompts.multiselect(
    "Pick multi",
    [
      @core.SelectOption("a", "A"),
      @core.SelectOption("b", "B"),
      @core.SelectOption("c", "C"),
    ],
    initial_values=["a"],
    cursor_at="c",
    session=s_ms,
  )
  debug_inspect(ms_res, content="Submitted([\"a\", \"c\"])")

  // Spinner manual cancel() does not invoke on_cancel; CI mode flushes updated messages
  let mut on_cancel_hits : Int32 = 0
  let vt_sp = @term.VirtualTerminal([], tty=false, env={ "CI": "true" })
  let s_sp = @prompts.Session(term=vt_sp, color_level=None)
  let sp = @prompts.Spinner(session=s_sp, on_cancel=fn() { on_cancel_hits += 1 })
  sp.start("Step 1")
  sp.message("Step 2")
  sp.cancel(message="Done cancel")
  inspect(on_cancel_hits, content="0")
  inspect(vt_sp.all_output().contains("Step 2"), content="true")

  // Path empty match renders "Please select a path"
  let vt_p = @term.VirtualTerminal([b"\r", b"\x03"], tty=true)
  let s_p = @prompts.Session(term=vt_p, color_level=None)
  ignore(
    @prompts.path_with(
      "Pick path",
      root="/empty",
      exists=fn(_) { false },
      is_dir=fn(_) { false },
      list_dir=fn(_) { [] },
      session=s_p,
    ),
  )
  inspect(vt_p.all_output().contains("Please select a path"), content="true")

  // TaskLog limit=0 discards buffered lines and show_log=true inserts spacing between groups
  let vt_tl = @term.VirtualTerminal([], tty=false)
  let s_tl = @prompts.Session(term=vt_tl, color_level=None)
  let tl = @prompts.TaskLog(title="Build", limit=0, spacing=1, session=s_tl)
  tl.message("discarded-line")
  let g1 = tl.group("Group A")
  g1.message("a-1")
  g1.success("Group A done")
  tl.success("All built", show_log=true)
  let tl_out = vt_tl.all_output()
  inspect(tl_out.contains("discarded-line"), content="false")
  inspect(tl_out.contains("◆  All built\n│\n│  Group A"), content="true")
}

///|
priv struct FailingInitWriteTerminal {
  mut raw_mode : Bool
  mut leave_called : Bool
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn is_tty(_self) {
  true
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn size(_self) {
  (80, 24)
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn env_get(_self, _key) {
  None
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn enter_raw_mode(self) {
  self.raw_mode = true
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn leave_raw_mode(self) {
  self.raw_mode = false
  self.leave_called = true
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn read_bytes(_self) {
  None
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn write_str(_self, _data) {
  raise @term.TermError::IoFailure("init write failed")
}

///|
impl @term.Terminal for FailingInitWriteTerminal with fn write_final(
  _self,
  _data,
) {
  ()
}

///|
async test "prompts P0-1 & P0-3 regressions: active resize wakeup (cols & rows) and init write_str defer cleanup" {
  // P0-1a: idle resize on CallbackTerminal triggers immediate redraw without any keypress
  let frames : Array[String] = []
  let ct = @term.CallbackTerminal(
    on_write=chunk => frames.push(chunk.to_owned()),
    cols=80,
    rows=24,
    tty=true,
  )
  let s = @prompts.Session(term=ct, color_level=None)
  let opts = [
    @core.SelectOption("a", "Alpha"),
    @core.SelectOption("b", "Beta"),
    @core.SelectOption("c", "Gamma"),
    @core.SelectOption("d", "Delta"),
    @core.SelectOption("e", "Epsilon"),
    @core.SelectOption("f", "Zeta"),
  ]
  @async.with_task_group(group => {
    group.spawn_bg(async fn() {
      ignore(@prompts.select("Pick", opts, session=s)) catch {
        _ => ()
      }
    })
    @async.sleep(15)
    let before_resize = frames.length()
    // Shrink ONLY rows (cols stays 80) -> must immediately wake up and emit on_resize clear
    ct.set_size(80, 7)
    @async.sleep(25)
    let after_rows_resize = frames.length()
    inspect(after_rows_resize > before_resize, content="true")
    let mut saw_clear = false
    for i in before_resize..<after_rows_resize {
      if frames[i].contains("\r\u{001b}[2K") {
        saw_clear = true
      }
    }
    inspect(saw_clear, content="true")
    ct.push_text("\u{0003}")
  })

  // P0-3: write_str failure right after enter_raw_mode must still restore raw mode via defer
  let ft : FailingInitWriteTerminal = { raw_mode: false, leave_called: false, }
  let fs = @prompts.Session(term=ft, color_level=None)
  let failed = try {
    ignore(@prompts.text("Name", session=fs))
    false
  } catch {
    @term.TermError::IoFailure(_) => true
    _ => false
  }
  inspect(failed, content="true")
  inspect(ft.raw_mode, content="false")
  inspect(ft.leave_called, content="true")
}

///|
async test "prompts P1-2: async platform path() resolves workspace entries without blocking" {
  let vt = @term.VirtualTerminal([b"\r"], tty=true)
  let s = @prompts.Session(term=vt, color_level=None)
  let res = @prompts.path(
    "Pick manifest",
    root=".",
    initial_value="moon.mod",
    session=s,
  )
  debug_inspect(res, content="Submitted(\"moon.mod\")")
}

///|
async test "prompts P2-2: unified non-interactive sync & async validation across prompts" {
  let vt = @term.VirtualTerminal([], tty=false)
  let s = @prompts.Session(term=vt, non_interactive=UseDefaults)

  let text_sync_err = try {
    ignore(
      @prompts.text(
        "Name",
        default_value="bad",
        validate=fn(_) { Some("too short") },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(
    text_sync_err,
    content="Default value failed validation for 'Name': too short",
  )

  let text_async_err = try {
    ignore(
      @prompts.text(
        "Slug",
        default_value="taken",
        validate_async=async fn(_) {
          @async.pause()
          Some("already exists")
        },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(
    text_async_err,
    content="Default value failed validation for 'Slug': already exists",
  )

  let ac_err = try {
    ignore(
      @prompts.autocomplete(
        "Pkg",
        [@core.SelectOption("a", "A")],
        validate_async=fn(_) { Some("blocked") },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(ac_err, content="Default value failed validation for 'Pkg': blocked")

  let am_err = try {
    ignore(
      @prompts.autocomplete_multiselect(
        "Tags",
        [@core.SelectOption("x", "X")],
        initial_values=["x"],
        validate=fn(_) { Some("disallowed") },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(
    am_err,
    content="Default value failed validation for 'Tags': disallowed",
  )

  let ml_err = try {
    ignore(
      @prompts.multiline(
        "Notes",
        default_value="nope",
        validate=fn(_) { Some("invalid notes") },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(
    ml_err,
    content="Default value failed validation for 'Notes': invalid notes",
  )

  let dt_err = try {
    ignore(
      @prompts.date(
        "Launch",
        default_value=@core.SimpleDate(2026, 12, 5),
        validate_async=fn(_) { Some("weekend") },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(
    dt_err,
    content="Default value failed validation for 'Launch': weekend",
  )

  let path_err = try {
    ignore(
      @prompts.path_with(
        "Config",
        root="/app",
        exists=fn(_) { true },
        is_dir=fn(_) { false },
        list_dir=fn(_) { [@prompts.PathEntry("/app/a.json", false)] },
        validate_async=fn(_) { Some("read-only") },
        session=s,
      ),
    )
    ""
  } catch {
    @term.TermError::NotInteractive(msg) => msg
    _ => ""
  }
  inspect(
    path_err,
    content="Default path failed validation for 'Config': read-only",
  )
}

///|
async test "prompts P2-3: cancel_previous_background cancels stale in-flight tasks (latest-wins)" {
  let frames : Array[String] = []
  let ct = @term.CallbackTerminal(
    on_write=chunk => frames.push(chunk.to_owned()),
    cols=60,
    rows=12,
    tty=true,
  )
  let s = @prompts.Session(term=ct, color_level=None)
  let query = Ref("")
  let result = Ref("init")
  let phase : Ref[@core.PromptPhase] = Ref(Active)
  let completed_queries : Array[String] = []
  let cancelled_queries : Array[String] = []

  let adapter = @core.PromptAdapter(
    on_key=fn(ev, _) {
      match ev.code {
        Char(ch) => {
          query.val = ch.to_string()
          None
        }
        Enter => {
          phase.val = Submitted
          Some(Submitted(result.val))
        }
        _ => None
      }
    },
    view=fn() {
      {
        phase: phase.val,
        message: "",
        body: CustomLines(
          header=["Search"],
          lines=["q=" + query.val + " res=" + result.val],
          cursor_line=Some(0),
          footer=[],
          clear_on_submit=true,
        ),
        submitted_summary: None,
        with_guide: false,
        max_rows: None,
      }
    },
  )

  let outcome : Ref[@core.PromptOutcome[String]?] = Ref(None)
  @async.with_task_group(group => {
    group.spawn_bg(async fn() {
      outcome.val = Some(
        @prompts.run_prompt(
          adapter,
          cancel_previous_background=true,
          on_background=async fn(redraw) noraise {
            let my_q = query.val
            let mut finished = false
            defer (if !finished { cancelled_queries.push(my_q) })
            // Slow stale request for 'a' (80ms) vs fast latest request for 'b' (15ms)
            let delay = if my_q == "a" { 80 } else { 15 }
            @async.sleep(delay)
            finished = true
            completed_queries.push(my_q)
            result.val = "from-" + my_q
            redraw()
          },
          session=s,
        ),
      )
    })
    @async.sleep(10)
    ct.push_text("a")
    @async.sleep(15)
    ct.push_text("b")
    // Wait long enough for 'a' to have completed if it were NOT cancelled
    @async.sleep(100)
    ct.push_text("\r")
  })
  debug_inspect(outcome.val, content="Some(Submitted(\"from-b\"))")
  debug_inspect(completed_queries, content="[\"b\"]")
  debug_inspect(cancelled_queries, content="[\"a\"]")
  inspect(ct.in_raw_mode(), content="false")
}

///|
async test "prompts P2-3: default cancel_previous_background=false keeps earlier background task running" {
  let ct = @term.CallbackTerminal(on_write=_ => (), cols=60, rows=12, tty=true)
  let s = @prompts.Session(term=ct, color_level=None)
  let started = Ref(false)
  let finished_first = Ref(false)
  let phase : Ref[@core.PromptPhase] = Ref(Active)

  let adapter = @core.PromptAdapter(
    on_key=fn(ev, _) {
      match ev.code {
        Enter => {
          phase.val = Submitted
          Some(Submitted(finished_first.val))
        }
        _ => None
      }
    },
    view=fn() {
      {
        phase: phase.val,
        message: "",
        body: CustomLines(
          header=[],
          lines=["ok"],
          cursor_line=Some(0),
          footer=[],
          clear_on_submit=true,
        ),
        submitted_summary: None,
        with_guide: false,
        max_rows: None,
      }
    },
  )

  let outcome : Ref[@core.PromptOutcome[Bool]?] = Ref(None)
  @async.with_task_group(group => {
    group.spawn_bg(async fn() {
      outcome.val = Some(
        @prompts.run_prompt(
          adapter,
          on_background=async fn(redraw) noraise {
            if !started.val {
              started.val = true
              @async.sleep(40)
              finished_first.val = true
              redraw()
            }
          },
          session=s,
        ),
      )
    })
    @async.sleep(10)
    ct.push_text("a")
    @async.sleep(10)
    // Navigation keypress while first background task is still running
    ct.push_text("b")
    @async.sleep(60)
    ct.push_text("\r")
  })
  debug_inspect(outcome.val, content="Some(Submitted(true))")
  inspect(finished_first.val, content="true")
}

///|
async test "prompts: TextModel Ctrl+E external-editor handoff clears active frame and restores terminal" {
  let vt = @term.VirtualTerminal([b"draft text", b"\x05"])
  let s = @prompts.Session(term=vt, color_level=None)
  let model = @core.TextModel(
    "Please enter a summary",
    placeholder="  (submit nothing to open an external editor)",
  )
  let open_editor = Ref(false)
  let adapter = @core.PromptAdapter(
    on_key=fn(ev, allow_back) {
      if ev.ctrl && (ev.code == End || ev.code == Char('e')) {
        open_editor.val = true
        Some(Submitted(model.value()))
      } else {
        model.on_key(ev, allow_back~)
      }
    },
    view=fn() {
      if open_editor.val {
        {
          phase: Submitted,
          message: "",
          body: CustomLines(
            header=[],
            lines=[],
            cursor_line=None,
            footer=[],
            clear_on_submit=true,
          ),
          submitted_summary: None,
          with_guide: false,
          max_rows: None,
        }
      } else {
        model.view()
      }
    },
  )
  let res = @prompts.run_prompt(adapter, session=s)
  debug_inspect(res, content="Submitted(\"draft text\")")
  inspect(open_editor.val, content="true")
  inspect(vt.in_raw_mode(), content="false")
  // Final committed frame erased the prompt without writing a submitted summary line
  let frames = vt.frames()
  let commit_frame = frames[frames.length() - 2]
  inspect(commit_frame.contains("draft text"), content="false")
  inspect(commit_frame.contains("\u{001b}[J"), content="true")
}

///|
async test "prompts: guideless init-style flow omits guide bars across intro, log, confirm, text, and select" {
  let vt = @term.VirtualTerminal([b"n", b"\r", b"\x1b[B", b"\r"])
  let s = @prompts.Session(term=vt, color_level=None, with_guide=false)
  @prompts.intro("moonset v0.4.3", session=s)
  @prompts.log_info("Initializing configuration...", spacing=0, session=s)
  let use_gh = @prompts.confirm(
    "Use GitHub integration?",
    initial_value=false,
    session=s,
  )
  let branch = @prompts.text(
    "Base branch?",
    placeholder="main",
    default_value="main",
    session=s,
  )
  let access = @prompts.select(
    "Default access?",
    [
      @core.SelectOption("restricted", "Private"),
      @core.SelectOption("public", "Public"),
    ],
    session=s,
  )
  @prompts.log_success("Initialization complete.", spacing=0, session=s)
  debug_inspect(use_gh, content="Submitted(false)")
  debug_inspect(branch, content="Submitted(\"main\")")
  debug_inspect(access, content="Submitted(\"public\")")
  let out = vt.all_output()
  inspect(out.contains("│"), content="false")
  inspect(out.contains("┌"), content="false")
  inspect(out.contains("└"), content="false")
  inspect(vt.in_raw_mode(), content="false")
}
