///|
const SEQ_ENTER_INTERACTIVE : String = "\u{001b}[?25l\u{001b}[?2004h"

///|
const SEQ_LEAVE_INTERACTIVE : String = "\u{001b}[?2004l\u{001b}[?25h\u{001b}[?2026l"

///|
priv enum ActiveStep {
  Name(@core.InlineDriver[String])
  Target(@core.InlineDriver[String])
  Confirm(@core.InlineDriver[Bool])
  Done
}

///|
/// Pure synchronous multi-step Clack wizard built solely on `ansi` + `core`
/// (`InlineDriver[T]`), with zero `core/async` and zero WASI dependencies.
/// Designed for browser `xterm.js` demos compiled to `--target wasm` or
/// `--target wasm-gc`.
pub struct WasmDemoSession {
  priv theme : &@core.Theme
  priv styler : @ansi.Styler
  priv with_guide : Bool
  priv mut cols : Int32
  priv mut rows : Int32
  priv mut pkg_name : String
  priv mut target : String
  priv mut confirmed : Bool
  priv mut step : ActiveStep
  priv mut started : Bool
  priv mut done : Bool
}

///|
fn normalize_crlf(text : String) -> String {
  let buf = StringBuilder()
  let mut prev_cr = false
  for ch in text {
    if ch == '\n' && !prev_cr {
      buf.write_char('\r')
    }
    buf.write_char(ch)
    prev_cr = ch == '\r'
  }
  buf.to_string()
}

///|
fn clamp_dim(v : Int32, fallback : Int32) -> Int32 {
  if v > 0 {
    v
  } else {
    fallback
  }
}

///|
pub fn WasmDemoSession::WasmDemoSession(
  cols~ : Int32 = 80,
  rows~ : Int32 = 24,
  minimal~ : Bool = false,
  color_level~ : @ansi.ColorLevel = TrueColor,
) -> WasmDemoSession {
  let theme : &@core.Theme = if minimal {
    @core.MinimalTheme() as &@core.Theme
  } else {
    @core.ClackTheme()
  }
  {
    theme,
    styler: @ansi.Styler(level=color_level),
    with_guide: !minimal,
    cols: clamp_dim(cols, 80),
    rows: clamp_dim(rows, 24),
    pkg_name: "",
    target: "native",
    confirmed: true,
    step: Done,
    started: false,
    done: false,
  }
}

///|
fn WasmDemoSession::make_name_driver(
  self : WasmDemoSession,
) -> @core.InlineDriver[String] {
  let model = @core.TextModel(
    "Package name",
    placeholder="my-clack-cli",
    default_value="my-clack-cli",
    initial_value=self.pkg_name,
    validate=fn(v) {
      if v.trim().length() == 0 {
        Some("Package name cannot be empty")
      } else {
        None
      }
    },
    with_guide=self.with_guide,
  )
  @core.InlineDriver(
    model.as_adapter(),
    theme=self.theme,
    styler=self.styler,
    cols=self.cols,
    rows=self.rows,
    allow_back=false,
    sync_output=true,
  )
}

///|
fn target_options() -> Array[@core.SelectOption[String]] {
  [
    @core.SelectOption("native", "Native", hint="zero-dependency binary"),
    @core.SelectOption("js", "JavaScript", hint="Node / browser ESM"),
    @core.SelectOption("wasm", "WebAssembly", hint="Wasm 1.0 MVP"),
    @core.SelectOption("wasm-gc", "Wasm-GC", hint="js-string builtins"),
  ]
}

///|
fn target_index(target : String) -> Int32 {
  let opts = target_options()
  for i in 0..<opts.length() {
    if opts[i].value == target {
      return i
    }
  }
  0
}

///|
fn WasmDemoSession::make_target_driver(
  self : WasmDemoSession,
) -> @core.InlineDriver[String] {
  let model = @core.SelectModel(
    "Pick target backend (Shift+Tab or Esc to go back)",
    target_options(),
    initial_index=target_index(self.target),
    with_guide=self.with_guide,
  )
  @core.InlineDriver(
    model.as_adapter(),
    theme=self.theme,
    styler=self.styler,
    cols=self.cols,
    rows=self.rows,
    allow_back=true,
    sync_output=true,
  )
}

///|
fn WasmDemoSession::make_confirm_driver(
  self : WasmDemoSession,
) -> @core.InlineDriver[Bool] {
  let model = @core.ConfirmModel(
    "Create project now? (Shift+Tab or Esc to go back)",
    initial_value=self.confirmed,
    with_guide=self.with_guide,
  )
  @core.InlineDriver(
    model.as_adapter(),
    theme=self.theme,
    styler=self.styler,
    cols=self.cols,
    rows=self.rows,
    allow_back=true,
    sync_output=true,
  )
}

///|
fn WasmDemoSession::enter_name_step(self : WasmDemoSession) -> String {
  let drv = self.make_name_driver()
  self.step = Name(drv)
  drv.start()
}

///|
fn WasmDemoSession::enter_target_step(self : WasmDemoSession) -> String {
  let drv = self.make_target_driver()
  self.step = Target(drv)
  drv.start()
}

///|
fn WasmDemoSession::enter_confirm_step(self : WasmDemoSession) -> String {
  let drv = self.make_confirm_driver()
  self.step = Confirm(drv)
  drv.start()
}

///|
fn WasmDemoSession::finish_submitted(self : WasmDemoSession) -> String {
  self.step = Done
  self.done = true
  let action = if self.confirmed { "Scaffold project" } else { "Dry run only" }
  let body = "Package : \{self.pkg_name}\nTarget  : \{self.target}\nAction  : \{action}"
  let note_block = normalize_crlf(
    self.theme.render_note_with("Summary", body, self.styler, self.cols, None) +
    "\n",
  )
  let outro_block = normalize_crlf(
    self.theme.render_outro(
      "Pure Wasm demo complete! Zero WASI imports.",
      self.styler,
    ) +
    "\n",
  )
  note_block + outro_block + SEQ_LEAVE_INTERACTIVE
}

///|
fn WasmDemoSession::finish_cancelled(self : WasmDemoSession) -> String {
  self.step = Done
  self.done = true
  let cancel_block = normalize_crlf(
    self.theme.render_cancel("Operation canceled.", self.styler) + "\n",
  )
  cancel_block + SEQ_LEAVE_INTERACTIVE
}

///|
/// Start the demo session and return the initial ANSI frame sequence.
pub fn WasmDemoSession::start(self : WasmDemoSession) -> String {
  if self.started {
    return ""
  }
  self.started = true
  self.done = false
  let intro = normalize_crlf(
    self.theme.render_intro(
      "unmbt/clack · Pure Wasm xterm.js Demo",
      self.styler,
    ) +
    "\n",
  )
  SEQ_ENTER_INTERACTIVE + intro + self.enter_name_step()
}

///|
fn WasmDemoSession::apply_name_result(
  self : WasmDemoSession,
  out : String,
  outcome : @core.PromptOutcome[String]?,
) -> String {
  match outcome {
    None => out
    Some(Submitted(name)) => {
      self.pkg_name = name
      out + self.enter_target_step()
    }
    Some(Cancelled) | Some(StepBack) => out + self.finish_cancelled()
  }
}

///|
fn WasmDemoSession::apply_target_result(
  self : WasmDemoSession,
  out : String,
  outcome : @core.PromptOutcome[String]?,
) -> String {
  match outcome {
    None => out
    Some(Submitted(target)) => {
      self.target = target
      out + self.enter_confirm_step()
    }
    Some(StepBack) => out + self.enter_name_step()
    Some(Cancelled) => out + self.finish_cancelled()
  }
}

///|
fn WasmDemoSession::apply_confirm_result(
  self : WasmDemoSession,
  out : String,
  outcome : @core.PromptOutcome[Bool]?,
) -> String {
  match outcome {
    None => out
    Some(Submitted(confirmed)) => {
      self.confirmed = confirmed
      out + self.finish_submitted()
    }
    Some(StepBack) => out + self.enter_target_step()
    Some(Cancelled) => out + self.finish_cancelled()
  }
}

///|
/// Feed raw UTF-8 terminal input bytes (e.g. from `xterm.onData`) and return
/// the incremental ANSI output string to write to `xterm.write(...)`.
pub fn WasmDemoSession::feed(
  self : WasmDemoSession,
  chunk : BytesView,
) -> String {
  if self.done || chunk.length() == 0 {
    return ""
  }
  match self.step {
    Name(drv) => {
      let (out, outcome) = drv.feed(chunk)
      self.apply_name_result(out, outcome)
    }
    Target(drv) => {
      let (out, outcome) = drv.feed(chunk)
      self.apply_target_result(out, outcome)
    }
    Confirm(drv) => {
      let (out, outcome) = drv.feed(chunk)
      self.apply_confirm_result(out, outcome)
    }
    Done => ""
  }
}

///|
/// Convenience wrapper encoding a UTF-16 MoonBit/JS `StringView` to UTF-8 and
/// feeding it into the session.
pub fn WasmDemoSession::feed_text(
  self : WasmDemoSession,
  text : StringView,
) -> String {
  if self.done || text.length() == 0 {
    return ""
  }
  let encoded = @utf8.encode(text)
  self.feed(encoded[:])
}

///|
/// Flush a pending bare `0x1B` byte after the 20ms Escape disambiguation timer.
pub fn WasmDemoSession::flush_escape(self : WasmDemoSession) -> String {
  if self.done {
    return ""
  }
  match self.step {
    Name(drv) => {
      let (out, outcome) = drv.flush_escape()
      self.apply_name_result(out, outcome)
    }
    Target(drv) => {
      let (out, outcome) = drv.flush_escape()
      self.apply_target_result(out, outcome)
    }
    Confirm(drv) => {
      let (out, outcome) = drv.flush_escape()
      self.apply_confirm_result(out, outcome)
    }
    Done => ""
  }
}

///|
/// Report whether a trailing bare `0x1B` is awaiting 20ms disambiguation.
pub fn WasmDemoSession::has_pending_escape(self : WasmDemoSession) -> Bool {
  match self.step {
    Name(drv) => drv.has_pending_escape()
    Target(drv) => drv.has_pending_escape()
    Confirm(drv) => drv.has_pending_escape()
    Done => false
  }
}

///|
/// Notify the session of a terminal viewport resize and return the reflow ANSI output.
pub fn WasmDemoSession::resize(
  self : WasmDemoSession,
  cols : Int32,
  rows : Int32,
) -> String {
  self.cols = clamp_dim(cols, 1)
  self.rows = clamp_dim(rows, 1)
  if self.done {
    return ""
  }
  match self.step {
    Name(drv) => drv.resize(self.cols, self.rows)
    Target(drv) => drv.resize(self.cols, self.rows)
    Confirm(drv) => drv.resize(self.cols, self.rows)
    Done => ""
  }
}

///|
pub fn WasmDemoSession::is_done(self : WasmDemoSession) -> Bool {
  self.done
}
