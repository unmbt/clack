///|
/// WASI / Wasm terminal using `@stdio.stdin`/`@stdio.stdout` with safe
/// non-interactive fallback when raw TTY control is unavailable.
pub struct WasmTerminal {}

///|
pub fn WasmTerminal::WasmTerminal() -> WasmTerminal {
  WasmTerminal::{ }
}

///|
pub impl Terminal for WasmTerminal with fn is_tty(_self) {
  false
}

///|
fn parse_positive_env_int(raw : String?, fallback : Int32) -> Int32 {
  guard raw is Some(s) else { return fallback }
  let trimmed = s.trim()
  if trimmed.length() == 0 {
    return fallback
  }
  let mut acc : Int32 = 0
  for ch in trimmed {
    if ch < '0' || ch > '9' {
      return fallback
    }
    let digit = ch.to_int() - '0'.to_int()
    if acc > 100_000 {
      return fallback
    }
    acc = acc * 10 + digit
  }
  if acc > 0 && acc <= 100_000 {
    acc
  } else {
    fallback
  }
}

///|
pub impl Terminal for WasmTerminal with fn size(_self) {
  let cols = parse_positive_env_int(@env.get_env_var("COLUMNS"), 80)
  let rows = parse_positive_env_int(@env.get_env_var("LINES"), 24)
  (cols, rows)
}

///|
pub impl Terminal for WasmTerminal with fn env_get(_self, key) {
  @env.get_env_var(key)
}

///|
pub impl Terminal for WasmTerminal with fn enter_raw_mode(_self) {
  ()
}

///|
pub impl Terminal for WasmTerminal with fn leave_raw_mode(_self) {
  ()
}

///|
pub impl Terminal for WasmTerminal with fn read_bytes(_self) {
  @stdio.stdin.read() catch {
    err => raise IoFailure("\{Repr(err)}")
  }
}

///|
pub impl Terminal for WasmTerminal with fn write_str(_self, data) {
  let encoded = @utf8.encode(data)
  if encoded.length() == 0 {
    return
  }
  @stdio.stdout.write(encoded) catch {
    err => raise IoFailure("\{Repr(err)}")
  }
}

///|
pub impl Terminal for WasmTerminal with fn write_final(_self, data) {
  let encoded = @utf8.encode(data)
  if encoded.length() == 0 {
    return
  }
  @async.protect_from_cancel(() => {
    @stdio.stdout.write(encoded) catch {
      _ => ()
    }
  })
}

///|
fn notify_async_loop() -> Unit {
  ()
}

///|
/// Return whether `stdout` is connected to an interactive terminal (false on WASI/Wasm).
pub fn is_stdout_tty() -> Bool {
  false
}

///|
/// Return whether `stderr` is connected to an interactive terminal (false on WASI/Wasm).
pub fn is_stderr_tty() -> Bool {
  false
}

///|
/// Check whether `stdout` (or `stderr` when `stderr=true`) is an ANSI-capable TTY (false on WASI/Wasm).
pub fn enable_ansi_output(stderr~ : Bool = false) -> Bool {
  let _ = stderr
  false
}

///|
pub fn default_terminal() -> &Terminal {
  WasmTerminal()
}
