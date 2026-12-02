///|
fn ev(code : @core.KeyCode) -> @core.KeyEvent {
  { code, ctrl: false, alt: false, shift: false, }
}

///|
fn ctrl_c() -> @core.KeyEvent {
  { code: Char('c'), ctrl: true, alt: false, shift: false, }
}

///|
test "KeyDecoder: arrows, Shift+Tab, Ctrl+C, Esc 20ms disambiguation" {
  let dec = @core.KeyDecoder()
  // Arrows + Shift+Tab + Ctrl+C
  let seq = dec.feed(b"\x1b[A\x1b[B\x1b[C\x1b[D\x1b[Z\x03")
  debug_inspect(
    seq.map(e => (e.code, e.ctrl, e.shift)),
    content=(
      #|[
      #|  (Up, false, false),
      #|  (Down, false, false),
      #|  (Right, false, false),
      #|  (Left, false, false),
      #|  (BackTab, false, true),
      #|  (Char('c'), true, false),
      #|]
    ),
  )

  // Bare ESC held pending until next chunk arrives -> CSI Up
  let e1 = dec.feed(b"\x1b")
  inspect(e1.length(), content="0")
  inspect(dec.has_pending_escape(), content="true")
  let e2 = dec.feed(b"[A")
  inspect(dec.has_pending_escape(), content="false")
  debug_inspect(e2.map(e => e.code), content="[Up]")

  // Bare ESC held pending then flushed via flush_escape() -> Escape
  let e3 = dec.feed(b"\x1b")
  inspect(e3.length(), content="0")
  inspect(dec.has_pending_escape(), content="true")
  debug_inspect(dec.flush_escape().map(e => e.code), content="Some(Escape)")
  inspect(dec.has_pending_escape(), content="false")
  debug_inspect(dec.flush_escape(), content="None")
}

///|
test "KeyDecoder: split multi-byte UTF-8 Chinese and Bracketed Paste" {
  let dec = @core.KeyDecoder()
  // "脚手架" UTF-8 bytes: E8 84 9A | E6 89 8B | E6 9E B6 (9 bytes), split into 2-byte chunks
  let full = b"\xe8\x84\x9a\xe6\x89\x8b\xe6\x9e\xb6"
  let out : Array[Char] = []
  let mut i : Int32 = 0
  while i < full.length() {
    let end = if i + 2 < full.length() { i + 2 } else { full.length() }
    for e in dec.feed(full[i:end]) {
      match e.code {
        Char(c) => out.push(c)
        _ => ()
      }
    }
    i = end
  }
  inspect(String::from_array(out), content="脚手架")

  // Bracketed Paste across chunks must yield ONE Paste event and ZERO Enter events
  let p1 = dec.feed(b"\x1b[200~my-app\r\n")
  inspect(p1.length(), content="0")
  let p2 = dec.feed(b"yes\r\n\x1b[201~")
  debug_inspect(
    p2.map(e => e.code),
    content="[Paste(\"my-app\\r\\nyes\\r\\n\")]",
  )

  // Unclosed Bracketed Paste safety escape on Ctrl+C (0x03)
  let u1 = dec.feed(b"\x1b[200~stuck-paste-without-end")
  inspect(u1.length(), content="0")
  let u2 = dec.feed(b"\x03a")
  debug_inspect(
    u2.map(e => (e.code, e.ctrl)),
    content="[(Char('c'), true), (Char('a'), false)]",
  )
}

///|
test "TextModel & PasswordModel: CJK editing, Paste CRLF sanitization, Tab, StepBack" {
  let tm = @core.TextModel(
    "Project name",
    placeholder="my-app",
    default_value="fallback-app",
    validate=fn(s) { if s.length() < 3 { Some("Too short") } else { None } },
  )
  // Tab fills placeholder when empty
  ignore(tm.on_key(ev(Tab)))
  inspect(tm.value(), content="my-app")
  // Insert Chinese in the middle via cursor movement
  ignore(tm.on_key(ev(Home)))
  ignore(tm.on_key(ev(Right)))
  ignore(tm.on_key(ev(Char('中'))))
  inspect(tm.value(), content="m中y-app")
  ignore(tm.on_key(ev(Backspace)))
  inspect(tm.value(), content="my-app")
  // Paste with CRLF collapses internal newlines to space and trims trailing newline
  ignore(tm.on_key(ev(End)))
  ignore(tm.on_key(ev(Paste("\r\nline2\r\n"))))
  inspect(tm.value(), content="my-app line2")
  debug_inspect(
    tm.on_key(ev(Enter)),
    content="Some(Submitted(\"my-app line2\"))",
  )

  // PasswordModel strips ALL CR/LF from paste and masks output
  let pm = @core.PasswordModel("API Token", clear_on_error=true, validate=fn(
    s,
  ) {
    if s.length() < 4 {
      Some("Min 4 chars")
    } else {
      None
    }
  })
  ignore(pm.on_key(ev(Paste("ab\r\ncd\n"))))
  inspect(pm.masked(), content="▪▪▪▪")
  debug_inspect(pm.on_key(ev(Enter)), content="Some(Submitted(\"abcd\"))")

  // StepBack with allow_back=true
  let tm2 = @core.TextModel("Step 2")
  debug_inspect(
    tm2.on_key(ev(BackTab), allow_back=true),
    content="Some(StepBack)",
  )
  debug_inspect(tm2.view().phase, content="Reverted")
}

///|
test "ConfirmModel: y/n immediate submit, arrow toggle, Paste no-op" {
  let cm = @core.ConfirmModel("Continue?", initial_value=true)
  ignore(cm.on_key(ev(Paste("n\r\n"))))
  inspect(cm.value(), content="true")
  ignore(cm.on_key(ev(Right)))
  inspect(cm.value(), content="false")
  debug_inspect(cm.on_key(ev(Char('y'))), content="Some(Submitted(true))")
}

///|
test "SelectModel: disabled skipping and all-disabled safety" {
  let opts = [
    @core.SelectOption("a", "Alpha", disabled=true),
    @core.SelectOption("b", "Beta", hint="recommended"),
    @core.SelectOption("c", "Gamma", disabled=true),
    @core.SelectOption("d", "Delta"),
  ]
  let sm = @core.SelectModel("Pick one", opts)
  inspect(sm.cursor(), content="1")
  // Down skips disabled index 2 -> lands on 3
  ignore(sm.on_key(ev(Down)))
  inspect(sm.cursor(), content="3")
  // Down wraps around skipping disabled index 0 -> lands on 1
  ignore(sm.on_key(ev(Down)))
  inspect(sm.cursor(), content="1")
  debug_inspect(sm.on_key(ev(Enter)), content="Some(Submitted(\"b\"))")

  // Empty & all-disabled must NOT infinite-loop
  let empty_sm : @core.SelectModel[String] = @core.SelectModel("Empty", [])
  inspect(empty_sm.has_selectable_options(), content="false")
  debug_inspect(empty_sm.on_key(ev(Enter)), content="None")
  debug_inspect(
    empty_sm.view().phase,
    content="Error(\"No selectable options available\")",
  )
}

///|
test "MultiSelectModel & GroupMultiSelectModel: Space, ideographic space, a/i, required, group toggle" {
  let opts = [
    @core.SelectOption("ts", "TypeScript"),
    @core.SelectOption("mbt", "MoonBit"),
    @core.SelectOption("dis", "Disabled", disabled=true),
  ]
  let ms = @core.MultiSelectModel("Pick languages", opts, required=true)
  // Enter with nothing selected -> Warning
  debug_inspect(ms.on_key(ev(Enter)), content="None")
  debug_inspect(
    ms.view().phase,
    content="Warning(\"Please select at least one option.\")",
  )
  // Navigation clears warning; ideographic space toggles selection
  ignore(ms.on_key(ev(Down)))
  debug_inspect(ms.view().phase, content="Active")
  ignore(ms.on_key(ev(Char('\u{3000}'))))
  debug_inspect(ms.selected_indices(), content="[1]")
  // 'i' inverts enabled options (disabled stays unselected)
  ignore(ms.on_key(ev(Char('i'))))
  debug_inspect(ms.selected_indices(), content="[0]")
  // 'a' selects all enabled options
  ignore(ms.on_key(ev(Char('a'))))
  debug_inspect(ms.selected_indices(), content="[0, 1]")
  debug_inspect(
    ms.on_key(ev(Enter)),
    content="Some(Submitted([\"ts\", \"mbt\"]))",
  )

  // GroupMultiSelectModel whole-group toggle on header
  let groups = [
    @core.GroupOption("Changed", [
      @core.SelectOption("pkg-a", "pkg-a"),
      @core.SelectOption("pkg-b", "pkg-b"),
    ]),
    @core.GroupOption("Unchanged", [@core.SelectOption("pkg-c", "pkg-c")]),
  ]
  let gms = @core.GroupMultiSelectModel("Select packages", groups)
  // Cursor starts at row 0 ("Changed" header); Space toggles both pkg-a and pkg-b
  ignore(gms.on_key(ev(Space)))
  debug_inspect(gms.selected_indices(), content="[0, 1]")
  // Second Space unselects whole group
  ignore(gms.on_key(ev(Space)))
  debug_inspect(gms.selected_indices(), content="[]")
  // Select again and submit
  ignore(gms.on_key(ev(Space)))
  debug_inspect(
    gms.on_key(ev(Enter)),
    content="Some(Submitted([\"pkg-a\", \"pkg-b\"]))",
  )
}

///|
test "AutocompleteModel: j/k/a/i/Space type into search without mis-navigating" {
  let opts = [
    @core.SelectOption("js", "JavaScript", hint="dynamic"),
    @core.SelectOption("kt", "Kotlin", hint="jvm"),
    @core.SelectOption("mbt", "MoonBit", hint="fast"),
  ]
  let ac = @core.AutocompleteModel("Search lang", opts, placeholder="MoonBit")
  // Typing 'k' filters to Kotlin instead of moving cursor up
  ignore(ac.on_key(ev(Char('k'))))
  inspect(ac.query(), content="k")
  inspect(ac.filtered_count(), content="1")
  // Typing Space & 'j' appends to search box -> no matches
  ignore(ac.on_key(ev(Space)))
  ignore(ac.on_key(ev(Char('j'))))
  inspect(ac.query(), content="k j")
  inspect(ac.filtered_count(), content="0")
  // Clear via backspaces and use Tab to fill placeholder "MoonBit"
  ignore(ac.on_key(ev(Backspace)))
  ignore(ac.on_key(ev(Backspace)))
  ignore(ac.on_key(ev(Backspace)))
  ignore(ac.on_key(ev(Tab)))
  inspect(ac.query(), content="MoonBit")
  debug_inspect(ac.on_key(ev(Enter)), content="Some(Submitted(\"mbt\"))")
}

///|
test "limit_options: 30 items sliding window & ellipsis" {
  let items : Array[String] = []
  for i in 0..<30 {
    items.push("Option \{i}")
  }
  let top_view = @core.limit_options(items, 0, 80, 24, max_items=6)
  inspect(top_view.length(), content="6")
  inspect(top_view[0], content="Option 0")
  inspect(top_view[5], content="...")

  let mid_view = @core.limit_options(items, 15, 80, 24, max_items=6)
  inspect(mid_view.length(), content="6")
  inspect(mid_view[0], content="...")
  inspect(mid_view[5], content="...")
  inspect(mid_view.contains("Option 15"), content="true")
}

///|
test "ClackTheme 1:1 & MinimalTheme visual snapshots (Unicode and ASCII)" {
  let plain = @ansi.Styler(level=None)
  let clack = @core.ClackTheme()
  let clack_ascii = @core.ClackTheme(unicode=false)
  let minimal = @core.MinimalTheme()

  // Clack intro/outro/cancel/log/note
  inspect(
    clack.render_intro("create-moon-app", plain),
    content="┌  create-moon-app",
  )
  inspect(clack.render_outro("Done!", plain), content="│\n└  Done!\n")
  inspect(
    clack.render_cancel("Operation cancelled.", plain),
    content="└  Operation cancelled.\n",
  )
  inspect(
    clack.render_log("info", "Checking toolchain", plain),
    content="│\n●  Checking toolchain",
  )
  inspect(
    clack.render_note("Next steps", "moon build\nmoon test", plain),
    content="│\n◇  Next steps ─╮\n│              │\n│  moon build  │\n│  moon test   │\n│              │\n├──────────────╯",
  )

  // Clack Select Active & Submitted (Unicode vs ASCII)
  let sm = @core.SelectModel("Pick backend", [
    @core.SelectOption("native", "Native", hint="fast"),
    @core.SelectOption("wasm", "Wasm"),
  ])
  debug_inspect(
    clack.render_frame(sm.view(), plain, 80),
    content=(
      #|[
      #|  "│",
      #|  "◆  Pick backend",
      #|  "│  ● Native (fast)",
      #|  "│  ○ Wasm",
      #|  "│  ↑/↓ to navigate • Enter: confirm",
      #|  "└",
      #|]
    ),
  )
  debug_inspect(
    clack_ascii.render_frame(sm.view(), plain, 80),
    content=(
      #|[
      #|  "|",
      #|  "*  Pick backend",
      #|  "|  > Native (fast)",
      #|  "|    Wasm",
      #|  "|  Up/Down to navigate | Enter: confirm",
      #|  "—",
      #|]
    ),
  )
  ignore(sm.on_key(ev(Enter)))
  debug_inspect(
    clack.render_frame(sm.view(), plain, 80),
    content="[\"│\", \"◇  Pick backend\", \"│  Native\"]",
  )

  // MinimalTheme Active & Submitted
  let cm = @core.ConfirmModel("Deploy?", initial_value=true)
  debug_inspect(
    minimal.render_frame(cm.view(), plain, 80),
    content="[\"? Deploy? › Yes / No\"]",
  )
  ignore(cm.on_key(ev(Enter)))
  debug_inspect(
    minimal.render_frame(cm.view(), plain, 80),
    content="[\"✔ Deploy? · Yes\"]",
  )
}

///|
test "InlineDiffRenderer & InlineDriver: expand/shrink, short-circuit, CJK wrap, push-mode end-to-end" {
  let r = @core.InlineDiffRenderer()
  // Frame 1: 1 line
  let f1 = r.patch(["line1"], 40, sync_output=true)
  inspect(f1, content="\u{001b}[?2026hline1\u{001b}[?2026l")
  // Identical frame short-circuits to empty string
  inspect(r.patch(["line1"], 40, sync_output=true), content="")
  // Expand 1 -> 5 lines (cursor was on row 1, so no up-move needed, just \r\x1b[J)
  let f2 = r.patch(["a", "b", "c", "d", "e"], 40, sync_output=false)
  inspect(f2, content="\r\u{001b}[Ja\r\nb\r\nc\r\nd\r\ne")
  // Shrink 5 -> 2 lines -> moves up 4 rows
  let f3 = r.patch(["x", "y"], 40, sync_output=false)
  inspect(f3, content="\u{001b}[4A\r\u{001b}[Jx\r\ny")
  // Narrow 10-col CJK line wraps to 2 physical rows -> next commit moves up 1 row
  ignore(r.patch(["你好世界你好"], 10, sync_output=false))
  let committed = r.commit(["done"], 10, sync_output=true)
  inspect(
    committed,
    content="\u{001b}[?2026h\u{001b}[1A\r\u{001b}[Jdone\r\n\u{001b}[?2026l",
  )

  // InlineDriver pure-sync push-mode full interaction
  let tm = @core.TextModel("Project", placeholder="demo")
  let driver = @core.InlineDriver(
    tm.as_adapter(),
    theme=@core.ClackTheme(),
    styler=@ansi.Styler(level=None),
    cols=60,
    rows=20,
    sync_output=false,
  )
  let init_frame = driver.start()
  inspect(init_frame.contains("◆  Project"), content="true")
  let (_o1, res1) = driver.feed(b"\x1b[200~hello\r\nworld\r\n\x1b[201~")
  debug_inspect(res1, content="None")
  let (final_frame, res2) = driver.feed(b"\r")
  debug_inspect(res2, content="Some(Submitted(\"hello world\"))")
  inspect(final_frame.contains("◇  Project"), content="true")
  inspect(final_frame.contains("hello world"), content="true")

  // Resize clears and re-renders cleanly on an active driver
  let sm = @core.SelectModel("Choose", [
    @core.SelectOption(1, "One"),
    @core.SelectOption(2, "Two"),
  ])
  let sdriver = @core.InlineDriver(
    sm.as_adapter(),
    styler=@ansi.Styler(level=None),
    sync_output=false,
  )
  ignore(sdriver.start())
  let resized = sdriver.resize(40, 12)
  inspect(
    resized.has_prefix("\u{001b}[5A\r\u{001b}[2K\u{001b}[J"),
    content="true",
  )
  let (_c, cancel_res) = sdriver.feed(b"\x03")
  debug_inspect(cancel_res, content="Some(Cancelled)")
  let _ = ctrl_c()
}

///|
test "ClackTheme 1:1 full widget matrix snapshots (Text, Password, Confirm vertical, MultiSelect, GroupMultiSelect, Autocomplete)" {
  let plain = @ansi.Styler(level=None)
  let color = @ansi.Styler(level=Ansi16)
  let clack = @core.ClackTheme()

  // Text: placeholder cursor (colored inverse first char + dim rest), error, submitted, cancelled
  let tm = @core.TextModel("What is your name?", placeholder="Jane Doe", validate=fn(
    s,
  ) {
    if s == "" {
      Some("Name is required")
    } else {
      None
    }
  })
  let text_colored = clack.render_frame(tm.view(), color, 80)
  // First placeholder char is inverse, rest is dim
  inspect(
    text_colored[2].contains(
      "\u{001b}[7mJ\u{001b}[27m\u{001b}[2mane Doe\u{001b}[22m",
    ),
    content="true",
  )
  ignore(tm.on_key(ev(Enter)))
  debug_inspect(
    clack.render_frame(tm.view(), plain, 80),
    content=(
      #|["│", "▲  What is your name?", "│  Jane Doe", "└  Name is required"]
    ),
  )
  ignore(tm.on_key(ev(Char('A'))))
  ignore(tm.on_key(ctrl_c()))
  let text_cancel_colored = clack.render_frame(tm.view(), color, 80)
  // Cancelled value has strikethrough + dim + trailing gray bar
  inspect(text_cancel_colored[2].contains("\u{001b}[9m"), content="true")
  inspect(text_cancel_colored.length(), content="4")

  // Password: mask vs hidden mode
  let pm = @core.PasswordModel("Secret")
  ignore(pm.on_key(ev(Char('x'))))
  ignore(pm.on_key(ev(Char('y'))))
  debug_inspect(
    clack.render_frame(pm.view(), plain, 80),
    content=(
      #|["│", "◆  Secret", "│  ▪▪_", "└"]
    ),
  )
  let pm_hidden = @core.PasswordModel("Hidden Secret", mask=None)
  ignore(pm_hidden.on_key(ev(Char('x'))))
  inspect(pm_hidden.masked(), content="")

  // Confirm vertical layout
  let cm_v = @core.ConfirmModel("Proceed?", initial_value=false, vertical=true)
  debug_inspect(
    clack.render_frame(cm_v.view(), plain, 80),
    content=(
      #|["│", "◆  Proceed?", "│  ○ Yes", "│  ● No", "└"]
    ),
  )

  // GroupMultiSelect tree rendering (│ and └ prefixes)
  let gms = @core.GroupMultiSelectModel("Select packages", [
    @core.GroupOption("Core", [
      @core.SelectOption("a", "ansi"),
      @core.SelectOption("c", "core"),
    ]),
    @core.GroupOption("Host", [@core.SelectOption("t", "term")]),
  ])
  ignore(gms.on_key(ev(Space)))
  debug_inspect(
    clack.render_frame(gms.view(), plain, 80),
    content=(
      #|[
      #|  "│",
      #|  "◆  Select packages",
      #|  "│  ◼ Core",
      #|  "│  │ ◼ ansi",
      #|  "│  └ ◼ core",
      #|  "│  ◻ Host",
      #|  "│  └ ◻ term",
      #|  "│  ↑/↓ to navigate • Space: select • Enter: confirm",
      #|  "└",
      #|]
    ),
  )

  // Autocomplete search, match badge, and No matches found
  let ac = @core.AutocompleteModel(
    "Search framework",
    [
      @core.SelectOption("mbt", "MoonBit", hint="fast"),
      @core.SelectOption("rs", "Rust", hint="systems"),
    ],
    placeholder="Type to search...",
    complete_on_tab=true,
  )
  ignore(ac.on_key(ev(Char('m'))))
  debug_inspect(
    clack.render_frame(ac.view(), plain, 80),
    content=(
      #|[
      #|  "│",
      #|  "◆  Search framework",
      #|  "│",
      #|  "│  Search: m█",
      #|  "│  ● MoonBit (fast)",
      #|  "│  ○ Rust",
      #|  "│  ↑/↓ to select • Tab: complete • Enter: confirm • Type: to search",
      #|  "└",
      #|]
    ),
  )
  ignore(ac.on_key(ev(Char('z'))))
  debug_inspect(
    clack.render_frame(ac.view(), plain, 80),
    content=(
      #|[
      #|  "│",
      #|  "◆  Search framework",
      #|  "│",
      #|  "│  Search: mz█ (0 matches)",
      #|  "│  No matches found",
      #|  "│  ↑/↓ to select • Tab: complete • Enter: confirm • Type: to search",
      #|  "└",
      #|]
    ),
  )
}

///|
test "PromptOutcome helpers, render_box, SelectKey, AutocompleteMultiSelect, MultiLine, Date" {
  // PromptOutcome ergonomic helpers
  let sub : @core.PromptOutcome[Int32] = Submitted(7)
  inspect(sub.is_submitted(), content="true")
  inspect(sub.is_cancelled(), content="false")
  inspect(sub.unwrap_or(0), content="7")
  let can : @core.PromptOutcome[Int32] = Cancelled
  inspect(can.is_cancelled(), content="true")
  inspect(can.unwrap_or(99), content="99")

  // render_box rounded & centered
  let boxed = @core.render_box(
    "Hello Clack",
    title="Box",
    styler=@ansi.Styler(level=None),
    content_align=Center,
    title_align=Center,
  )
  inspect(boxed.contains("╭"), content="true")
  inspect(boxed.contains("Hello Clack"), content="true")
  inspect(boxed.contains("╯"), content="true")

  // SelectKeyModel instant hotkey submit & disabled skip
  let sk = @core.SelectKeyModel("Quick action", [
    @core.SelectKeyOption("a", "abort", "Abort", disabled=true),
    @core.SelectKeyOption("c", "continue", "Continue", hint="default"),
    @core.SelectKeyOption("q", "quit", "Quit"),
  ])
  inspect(sk.cursor(), content="1")
  // Disabled key 'a' is ignored
  debug_inspect(sk.on_key(ev(Char('a'))), content="None")
  // Case-insensitive 'Q' immediately submits "quit"
  debug_inspect(sk.on_key(ev(Char('Q'))), content="Some(Submitted(\"quit\"))")

  // AutocompleteMultiSelectModel: filter + Tab toggle + navigating Space toggle
  let ams = @core.AutocompleteMultiSelectModel(
    "Pick frameworks",
    [
      @core.SelectOption("mbt", "MoonBit"),
      @core.SelectOption("ts", "TypeScript"),
      @core.SelectOption("rs", "Rust"),
    ],
    required=true,
  )
  debug_inspect(ams.on_key(ev(Enter)), content="None")
  ignore(ams.on_key(ev(Char('m'))))
  ignore(ams.on_key(ev(Tab)))
  ignore(ams.on_key(ev(Backspace)))
  ignore(ams.on_key(ev(Down)))
  ignore(ams.on_key(ev(Space)))
  debug_inspect(
    ams.on_key(ev(Enter)),
    content="Some(Submitted([\"mbt\", \"ts\"]))",
  )

  // MultiLineModel: astral emoji integrity (#641) + double-Enter submit
  let ml = @core.MultiLineModel("Bio")
  ignore(ml.on_key(ev(Char('a'))))
  ignore(ml.on_key(ev(Char('🚀'))))
  ignore(ml.on_key(ev(Enter)))
  ignore(ml.on_key(ev(Char('b'))))
  ignore(ml.on_key(ev(Enter)))
  debug_inspect(ml.on_key(ev(Enter)), content="Some(Submitted(\"a🚀\\nb\"))")

  // DateModel: leap-year validation (2024-02-29 valid, 2025-02-29 rejected) + min_date
  let dm = @core.DateModel(
    "Release date",
    format=Ymd,
    min_date=@core.SimpleDate(2024, 1, 1),
  )
  for ch in "20250229".to_array() {
    ignore(dm.on_key(ev(Char(ch))))
  }
  debug_inspect(dm.on_key(ev(Enter)), content="None")
  // Fix year to leap year 2024
  let dm_ok = @core.DateModel(
    "Release date",
    format=Ymd,
    min_date=@core.SimpleDate(2024, 1, 1),
  )
  for ch in "20240229".to_array() {
    ignore(dm_ok.on_key(ev(Char(ch))))
  }
  debug_inspect(
    dm_ok.on_key(ev(Enter)),
    content="Some(Submitted({ year: 2024, month: 2, day: 29 }))",
  )
}

///|
test "slice_viewport_lines, BodyView::CustomLines, and empty commit erase" {
  let many : Array[String] = []
  for i in 0..<20 {
    many.push("Row \{i}")
  }
  let sliced = @core.slice_viewport_lines(many, 10, 80, 5)
  inspect(sliced.length(), content="5")
  inspect(sliced.contains("Row 10"), content="true")
  inspect(sliced[0], content="Row 8")
  inspect(sliced[4], content="Row 12")

  // Frameless CustomLines with clear_on_submit=true
  let plain = @ansi.Styler(level=None)
  let clack = @core.ClackTheme()
  let minimal = @core.MinimalTheme()
  let active_spec : @core.FrameSpec = {
    phase: Active,
    message: "",
    body: CustomLines(
      header=["┃ Header"],
      lines=["line0", "line1", "line2"],
      cursor_line=Some(1),
      footer=["Footer"],
      clear_on_submit=true,
    ),
    submitted_summary: None,
    with_guide: false,
    max_rows: Some(10),
  }
  debug_inspect(
    clack.render_frame(active_spec, plain, 80),
    content="[\"┃ Header\", \"line0\", \"line1\", \"line2\", \"Footer\"]",
  )
  debug_inspect(
    minimal.render_frame(active_spec, plain, 80),
    content="[\"┃ Header\", \"line0\", \"line1\", \"line2\", \"Footer\"]",
  )
  let done_spec : @core.FrameSpec = { ..active_spec, phase: Submitted, }
  debug_inspect(clack.render_frame(done_spec, plain, 80), content="[]")
  debug_inspect(minimal.render_frame(done_spec, plain, 80), content="[]")

  // Empty commit erases previous frame without emitting trailing CRLF
  let renderer = @core.InlineDiffRenderer()
  ignore(renderer.patch(["a", "b"], 40, sync_output=false))
  inspect(
    renderer.commit([], 40, sync_output=false),
    content="\u{001b}[1A\r\u{001b}[J",
  )
}

///|
test "P0 regressions: PasswordModel async clear_on_error, DateModel Down/inline_error, End disabled, SelectKey, Theme error footer" {
  // P0-3: PasswordModel::set_phase(Error(_)) honors clear_on_error
  let pm = @core.PasswordModel("Secret", clear_on_error=true)
  ignore(pm.on_key(ev(Char('a'))))
  ignore(pm.on_key(ev(Char('b'))))
  inspect(pm.value(), content="ab")
  pm.set_phase(Error("Bad password"))
  inspect(pm.value(), content="")

  // P0-4: DateModel blank Down goes to max (12/31) and invalid digits trigger inline_error
  let dm = @core.DateModel("Date", format=Ymd)
  ignore(dm.on_key(ev(Right)))
  ignore(dm.on_key(ev(Down)))
  ignore(dm.on_key(ev(Right)))
  ignore(dm.on_key(ev(Down)))
  inspect(dm.formatted_value(), content="yyyy/12/31")

  let dm_err = @core.DateModel("Date", format=Mdy)
  ignore(dm_err.on_key(ev(Char('1'))))
  ignore(dm_err.on_key(ev(Char('9'))))
  let has_inline = match dm_err.view().body {
    DateInput(inline_error=Some(msg), ..) =>
      msg == "There are only 12 months in a year"
    _ => false
  }
  inspect(has_inline, content="true")

  // P0-6: End key skips trailing disabled options backward (never wraps to 0)
  let opts = [
    @core.SelectOption("a", "A"),
    @core.SelectOption("b", "B"),
    @core.SelectOption("c", "C", disabled=true),
  ]
  let sm = @core.SelectModel("S", opts)
  ignore(sm.on_key(ev(End)))
  inspect(sm.cursor(), content="1")
  let mm = @core.MultiSelectModel("M", opts)
  ignore(mm.on_key(ev(End)))
  inspect(mm.cursor(), content="1")
  let gm = @core.GroupMultiSelectModel(
    "G",
    [@core.GroupOption("Grp", opts)],
    selectable_groups=false,
  )
  ignore(gm.on_key(ev(End)))
  inspect(gm.cursor(), content="2")

  // P0-7: SelectKeyModel matches first character of multi-char key & renders error footer
  let sk = @core.SelectKeyModel("Confirm", [
    @core.SelectKeyOption("yes", "yes", "Yes"),
    @core.SelectKeyOption("no", "no", "No"),
  ])
  debug_inspect(sk.on_key(ev(Char('y'))), content="Some(Submitted(\"yes\"))")
  let sk_dis = @core.SelectKeyModel("Empty", [
    @core.SelectKeyOption("a", "a", "A", disabled=true),
  ])
  let clack = @core.ClackTheme()
  let sk_out = clack
    .render_frame(sk_dis.view(), @ansi.Styler(level=None), 80)
    .join("\n")
  inspect(sk_out.contains("No selectable options available"), content="true")

  // P0-8a: Autocomplete error state uses yellow footer & bar_end (no cyan)
  let ac = @core.AutocompleteModel(
    "Pick",
    [@core.SelectOption("ts", "TypeScript")],
    validate=fn(_) { Some("Invalid") },
  )
  ignore(ac.on_key(ev(Enter)))
  let ac_lines = clack.render_frame(ac.view(), @ansi.Styler(level=Ansi16), 80)
  let tail = ac_lines[ac_lines.length() - 2] +
    "\n" +
    ac_lines[ac_lines.length() - 1]
  inspect(tail.contains("\u{001b}[36m"), content="false")
  inspect(tail.contains("\u{001b}[33m"), content="true")

  // P0-8b: on_resize erases all previous physical rows
  let r = @core.InlineDiffRenderer()
  ignore(r.patch(["l1", "l2", "l3", "l4"], 80, sync_output=false))
  inspect(r.on_resize(), content="\u{001b}[3A\r\u{001b}[2K\u{001b}[J")
}

///|
test "P1 regressions: Date smart entry/bounds/keys, MultiLine double-Enter/Tab, Autocomplete, Theme styling" {
  // P1-1: DateModel pre-fills default_value, clamps to min/max, smart digit, Shift+Tab, vim keys, blank cancel
  let d1 = @core.DateModel(
    "Release",
    format=Ymd,
    default_value=@core.SimpleDate(2026, 6, 15),
    min_date=@core.SimpleDate(2026, 6, 10),
    max_date=@core.SimpleDate(2026, 6, 20),
  )
  inspect(d1.formatted_value(), content="2026/06/15")
  // Down on Year=2026 clamps at min_date.year=2026
  ignore(d1.on_key(ev(Down)))
  inspect(d1.formatted_value(), content="2026/06/15")
  // Vim 'l' moves to Month, 'l' moves to Day, 'j' decrements, Shift+Tab moves back to Month
  ignore(d1.on_key(ev(Char('l'))))
  ignore(d1.on_key(ev(Char('l'))))
  ignore(d1.on_key(ev(Char('j'))))
  inspect(d1.formatted_value(), content="2026/06/14")
  ignore(d1.on_key(ev(BackTab)))
  ignore(d1.on_key(ev(Backspace)))
  inspect(d1.formatted_value(), content="2026/mm/14")
  // Smart single digit '5' on MDY Month -> "05" and advances to Day
  let d2 = @core.DateModel("Date", format=Mdy)
  ignore(d2.on_key(ev(Char('5'))))
  inspect(d2.formatted_value(), content="05/dd/yyyy")
  // Blank cancel produces None summary (no strikethrough yyyy/mm/dd)
  let d3 = @core.DateModel("Blank", format=Ymd)
  ignore(d3.on_key(ev(Escape)))
  debug_inspect(d3.view().submitted_summary, content="None")

  // P1-2: MultiLine requires double Enter even when empty, and Tab inserts '\t' when !show_submit
  let ml = @core.MultiLineModel("Bio", show_submit=false)
  debug_inspect(ml.on_key(ev(Enter)), content="None")
  debug_inspect(ml.on_key(ev(Enter)), content="Some(Submitted(\"\"))")
  let ml2 = @core.MultiLineModel("Bio", show_submit=false, initial_value="hi")
  ignore(ml2.on_key(ev(Tab)))
  inspect(ml2.value(), content="hi\t")
  let ml3 = @core.MultiLineModel("Bio", show_submit=false, initial_value="a\n")
  ignore(ml3.on_key(ev(Left)))
  ignore(ml3.on_key(ev(Right)))
  debug_inspect(ml3.on_key(ev(Enter)), content="None")

  // P1-3: Autocomplete options_fn + explicit filter, value_to_string matching & Tab completion
  let ac_fn = @core.AutocompleteModel(
    "Pick",
    [],
    options_fn=fn(_) {
      [@core.SelectOption("a", "Alpha"), @core.SelectOption("b", "Beta")]
    },
    filter=fn(_q, _opt) { false },
  )
  inspect(ac_fn.filtered_count(), content="0")
  let ac_val = @core.AutocompleteModel(
    "Lang",
    [
      @core.SelectOption("ts", "TypeScript Language"),
      @core.SelectOption("py", "Snake"),
    ],
    complete_on_tab=true,
  )
  ignore(ac_val.on_key(ev(Tab)))
  inspect(ac_val.query(), content="ts")
  let ac_search = @core.AutocompleteModel("Lang", [
    @core.SelectOption("py", "Snake"),
  ])
  ignore(ac_search.on_key(ev(Char('p'))))
  ignore(ac_search.on_key(ev(Char('y'))))
  inspect(ac_search.filtered_count(), content="1")

  // P1-3b: AutocompleteMultiSelect Tab fills placeholder before toggling
  let ams = @core.AutocompleteMultiSelectModel(
    "Tags",
    [@core.SelectOption("cli", "CLI")],
    placeholder="cli",
  )
  ignore(ams.on_key(ev(Tab)))
  inspect(ams.query(), content="cli")
  debug_inspect(ams.selected_indices(), content="[]")

  // P1-4 & P1-6 & P1-7 Theme assertions
  let clack = @core.ClackTheme()
  let color = @ansi.Styler(level=Ansi16)
  let plain = @ansi.Styler(level=None)
  // Password error frame hides cursor
  let pm = @core.PasswordModel("Secret", validate=fn(_) { Some("Too short") })
  ignore(pm.on_key(ev(Char('a'))))
  ignore(pm.on_key(ev(Enter)))
  let pm_lines = clack.render_frame(pm.view(), plain, 80)
  inspect(pm_lines[2], content="│  ▪")
  // MultiSelect required warning renders 2nd-line keycap hint
  let mm = @core.MultiSelectModel(
    "Choose",
    [@core.SelectOption("a", "A")],
    required=true,
  )
  ignore(mm.on_key(ev(Enter)))
  let mm_out = clack.render_frame(mm.view(), plain, 80).join("\n")
  inspect(mm_out.contains("Press  space  to select"), content="true")
  // GroupMultiSelect wrapped line preserves tree prefix '│ '
  let gms = @core.GroupMultiSelectModel("Pkgs", [
    @core.GroupOption("Core", [
      @core.SelectOption(
        "long", "very-long-package-name-that-wraps-across-lines",
      ),
      @core.SelectOption("short", "short"),
    ]),
  ])
  let gms_lines = clack.render_frame(gms.view(), plain, 26)
  let has_tree_cont = gms_lines.any(fn(l) { l.has_prefix("│  │   ") })
  inspect(has_tree_cont, content="true")
  // Confirm multiline title continuation bar is gray (\x1b[90m), not cyan (\x1b[36m)
  let cm = @core.ConfirmModel(
    "A very long confirmation prompt message that wraps across multiple lines",
  )
  let cm_lines = clack.render_frame(cm.view(), color, 28)
  inspect(cm_lines[2].contains("\u{001b}[90m"), content="true")
  inspect(cm_lines[2].contains("\u{001b}[36m"), content="false")
  // MinimalTheme outro & cancel include trailing newline
  let minimal = @core.MinimalTheme()
  inspect(minimal.render_outro("Done", plain).has_suffix("\n"), content="true")
  inspect(minimal.render_cancel("Bye", plain).has_suffix("\n"), content="true")
}

///|
test "InlineDiffRenderer: moves up exact physical rows after CJK early wrap (P0-2)" {
  let renderer = @core.InlineDiffRenderer()
  // "aaaa中aa中" occupies 3 physical rows at cols=5 -> must move up 2 rows (\x1b[2A)
  ignore(renderer.patch(["aaaa中aa中"], 5, sync_output=false))
  inspect(
    renderer.patch(["ok"], 5, sync_output=false),
    content="\u{001b}[2A\r\u{001b}[Jok",
  )

  // P0-1 reflow: 2 lines of width 10 rendered at cols=20 (2 rows) reflow into 4 rows when narrowed to cols=5
  let r2 = @core.InlineDiffRenderer()
  ignore(r2.patch(["0123456789", "abcdefghij"], 20, sync_output=false))
  inspect(
    r2.on_resize(new_cols=5),
    content="\u{001b}[3A\r\u{001b}[2K\u{001b}[J",
  )
}

///|
test "InlineDiffRenderer: common-prefix skipping, pure append, pure truncation, wrapped prefix/tail (P3-2)" {
  let r = @core.InlineDiffRenderer()
  // Initial 3-line frame
  ignore(r.patch(["header", "row1", "row2"], 40, sync_output=false))
  // Partial diff: "header" unchanged -> move up only 1 row (row2 -> row1), leave "header" untouched
  inspect(
    r.patch(["header", "row1-new", "row2-new"], 40, sync_output=false),
    content="\u{001b}[1A\r\u{001b}[Jrow1-new\r\nrow2-new",
  )
  // Pure append (TaskLog streaming pattern): zero cursor-up, zero erase, direct \r\n append
  inspect(
    r.patch(
      ["header", "row1-new", "row2-new", "row3", "row4"],
      40,
      sync_output=false,
    ),
    content="\r\nrow3\r\nrow4",
  )
  // Pure truncation (5 -> 2 lines): keeps "header" untouched, redraws "row1-new" and clears below
  inspect(
    r.patch(["header", "row1-new"], 40, sync_output=false),
    content="\u{001b}[3A\r\u{001b}[Jrow1-new",
  )
  // Subsequent commit still knows exact total physical rows (2 -> \x1b[1A)
  inspect(
    r.commit(["done"], 40, sync_output=false),
    content="\u{001b}[1A\r\u{001b}[Jdone\r\n",
  )

  // Wrapped CJK line in unchanged prefix + wrapped CJK line in changed tail
  let rw = @core.InlineDiffRenderer()
  // "aaaa中aa中" = 3 physical rows at cols=5; "0123456789" = 2 rows; "tail" = 1 row -> total 6
  ignore(rw.patch(["aaaa中aa中", "0123456789", "tail"], 5, sync_output=false))
  // Prefix "aaaa中aa中" (3 rows) unchanged; tail was 3 rows -> moves up 2 rows (\x1b[2A)
  inspect(
    rw.patch(["aaaa中aa中", "ok"], 5, sync_output=false),
    content="\u{001b}[2A\r\u{001b}[Jok",
  )
  // Pure truncation to single line falls back to full erase from top (total was 4 -> \x1b[3A)
  inspect(
    rw.patch(["aaaa中aa中"], 5, sync_output=false),
    content="\u{001b}[3A\r\u{001b}[Jaaaa中aa中",
  )
  // Width change disables prefix skipping and rewrites from top (3 rows -> \x1b[2A)
  inspect(
    rw.patch(["aaaa中aa中", "next"], 20, sync_output=false),
    content="\u{001b}[2A\r\u{001b}[Jaaaa中aa中\r\nnext",
  )
}

///|
test "KeyDecoder: CSI u & modifyOtherKeys + MultiLineModel Shift/Ctrl+Enter (P3-3)" {
  let dec = @core.KeyDecoder()
  // Shift+Enter, Ctrl+Enter, Alt+Enter, plain CSI u Enter
  let enters = dec.feed(b"\x1b[13;2u\x1b[13;5u\x1b[13;3u\x1b[13u")
  debug_inspect(
    enters.map(e => (e.code, e.ctrl, e.alt, e.shift)),
    content=(
      #|[
      #|  (Enter, false, false, true),
      #|  (Enter, true, false, false),
      #|  (Enter, false, true, false),
      #|  (Enter, false, false, false),
      #|]
    ),
  )

  // xterm modifyOtherKeys=2 for Shift+Enter and Ctrl+Enter
  let mok = dec.feed(b"\x1b[27;2;13~\x1b[27;5;13~")
  debug_inspect(
    mok.map(e => (e.code, e.ctrl, e.shift)),
    content="[(Enter, false, true), (Enter, true, false)]",
  )

  // CSI u special keys, CapsLock high bit (64+2=66), shifted alternate key, Ctrl+C/Ctrl+A
  let specials = dec.feed(
    b"\x1b[9;2u\x1b[27u\x1b[127;5u\x1b[99;5u\x1b[97;5u\x1b[97:65;2u\x1b[98;2u\x1b[13;66u",
  )
  debug_inspect(
    specials.map(e => (e.code, e.ctrl, e.shift)),
    content=(
      #|[
      #|  (BackTab, false, true),
      #|  (Escape, false, false),
      #|  (Backspace, true, false),
      #|  (Char('c'), true, false),
      #|  (Home, true, false),
      #|  (Char('A'), false, true),
      #|  (Char('B'), false, true),
      #|  (Enter, false, true),
      #|]
    ),
  )

  // Key release events (:3) and standalone Kitty PUA modifier presses (57441) are ignored
  let ignored = dec.feed(b"\x1b[13;2:3u\x1b[1;1:3A\x1b[57441u\x1b[57414;5u")
  debug_inspect(
    ignored.map(e => (e.code, e.ctrl, e.shift)),
    content="[(Enter, true, false)]",
  )

  // Split across chunks
  inspect(dec.feed(b"\x1b[13").length(), content="0")
  debug_inspect(
    dec.feed(b";2u").map(e => (e.code, e.shift)),
    content="[(Enter, true)]",
  )

  // End-to-end MultiLineModel via InlineDriver: Shift+Enter inserts consecutive blank lines, Ctrl+Enter submits
  let ml = @core.MultiLineModel("Notes", show_submit=false)
  let driver = @core.InlineDriver(
    ml.as_adapter(),
    theme=@core.ClackTheme(),
    styler=@ansi.Styler(level=None),
    cols=60,
    rows=20,
    sync_output=false,
  )
  ignore(driver.start())
  let (_, r1) = driver.feed(b"hi\x1b[13;2u\x1b[13;2uworld")
  debug_inspect(r1, content="None")
  let (_, r2) = driver.feed(b"\x1b[13;5u")
  debug_inspect(r2, content="Some(Submitted(\"hi\\n\\nworld\"))")
}
