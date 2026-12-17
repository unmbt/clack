///|
extern "js" fn js_is_tty() -> Bool =
  #| () => typeof process !== "undefined" && !!(process.stdin && process.stdin.isTTY && process.stdout && process.stdout.isTTY)

///|
extern "js" fn js_is_stdout_tty() -> Bool =
  #| () => typeof process !== "undefined" && !!(process.stdout && process.stdout.isTTY)

///|
extern "js" fn js_is_stderr_tty() -> Bool =
  #| () => typeof process !== "undefined" && !!(process.stderr && process.stderr.isTTY)

///|
/// Return whether `stdout` is connected to an interactive terminal.
pub fn is_stdout_tty() -> Bool {
  js_is_stdout_tty()
}

///|
/// Return whether `stderr` is connected to an interactive terminal.
pub fn is_stderr_tty() -> Bool {
  js_is_stderr_tty()
}

///|
/// Check whether `stdout` (or `stderr` when `stderr=true`) is an ANSI-capable TTY.
pub fn enable_ansi_output(stderr~ : Bool = false) -> Bool {
  if stderr {
    js_is_stderr_tty()
  } else {
    js_is_stdout_tty()
  }
}

///|
extern "js" fn js_cols() -> Int32 =
  #| () => (typeof process !== "undefined" && process.stdout && typeof process.stdout.columns === "number" && process.stdout.columns > 0) ? (process.stdout.columns | 0) : 80

///|
extern "js" fn js_rows() -> Int32 =
  #| () => (typeof process !== "undefined" && process.stdout && typeof process.stdout.rows === "number" && process.stdout.rows > 0) ? (process.stdout.rows | 0) : 24

///|
extern "js" fn js_write_stdout(data : String) -> Unit =
  #| (data) => { if (typeof process !== "undefined" && process.stdout && typeof process.stdout.write === "function") { process.stdout.write(data); } }

///|
extern "js" fn js_has_stdin() -> Bool =
  #| () => typeof process !== "undefined" && !!process.stdin

///|
extern "js" fn js_attach_tty(
  on_data : (Bytes) -> Unit,
  on_end : () -> Unit,
  on_resize : (Int32, Int32) -> Unit,
) -> () -> Unit =
  #| (on_data, on_end, on_resize) => {
  #|   const stdin = process.stdin;
  #|   const stdout = process.stdout;
  #|   let detached = false;
  #|   if (typeof stdin.setRawMode === "function") {
  #|     try { stdin.setRawMode(true); } catch (_) {}
  #|   }
  #|   const dataHandler = (chunk) => {
  #|     let bytes;
  #|     if (typeof chunk === "string") {
  #|       bytes = new TextEncoder().encode(chunk);
  #|     } else if (chunk instanceof Uint8Array) {
  #|       bytes = new Uint8Array(chunk.buffer, chunk.byteOffset, chunk.byteLength);
  #|     } else {
  #|       bytes = new Uint8Array(0);
  #|     }
  #|     on_data(bytes);
  #|   };
  #|   const endHandler = () => on_end();
  #|   const resizeHandler = () => {
  #|     const c = (stdout && typeof stdout.columns === "number" && stdout.columns > 0) ? (stdout.columns | 0) : 80;
  #|     const r = (stdout && typeof stdout.rows === "number" && stdout.rows > 0) ? (stdout.rows | 0) : 24;
  #|     on_resize(c, r);
  #|   };
  #|   const exitHandler = () => {
  #|     if (detached) return;
  #|     detached = true;
  #|     if (stdout && typeof stdout.write === "function") {
  #|       try { stdout.write("\x1b[0m\x1b[?2004l\x1b[?25h\x1b[?2026l"); } catch (_) {}
  #|     }
  #|     if (typeof stdin.setRawMode === "function") {
  #|       try { stdin.setRawMode(false); } catch (_) {}
  #|     }
  #|   };
  #|   stdin.on("data", dataHandler);
  #|   stdin.on("end", endHandler);
  #|   if (stdout && typeof stdout.on === "function") {
  #|     stdout.on("resize", resizeHandler);
  #|   }
  #|   if (typeof process.once === "function") {
  #|     process.once("exit", exitHandler);
  #|   }
  #|   stdin.resume();
  #|   return () => {
  #|     if (detached) return;
  #|     detached = true;
  #|     stdin.removeListener("data", dataHandler);
  #|     stdin.removeListener("end", endHandler);
  #|     if (stdout && typeof stdout.removeListener === "function") {
  #|       stdout.removeListener("resize", resizeHandler);
  #|     }
  #|     if (typeof process.removeListener === "function") {
  #|       process.removeListener("exit", exitHandler);
  #|     }
  #|     if (typeof stdin.setRawMode === "function") {
  #|       try { stdin.setRawMode(false); } catch (_) {}
  #|     }
  #|     if (typeof stdin.pause === "function") {
  #|       stdin.pause();
  #|     }
  #|   };
  #| }

///|
/// JS runtime terminal (Node.js / Deno / Bun CLI; gracefully reports non-TTY in browsers).
pub struct JsTerminal {
  priv input_queue : @aqueue.Queue[Bytes?]
  priv resize_queue : @aqueue.Queue[(Int32, Int32)?]
  priv mut detach : (() -> Unit)?
  priv mut raw_active : Bool
}

///|
pub fn JsTerminal::JsTerminal() -> JsTerminal {
  {
    input_queue: @aqueue.Queue(kind=Unbounded),
    resize_queue: @aqueue.Queue(kind=Unbounded),
    detach: None,
    raw_active: false,
  }
}

///|
pub impl Terminal for JsTerminal with fn is_tty(_self) {
  js_is_tty()
}

///|
pub impl Terminal for JsTerminal with fn size(_self) {
  (js_cols(), js_rows())
}

///|
pub impl Terminal for JsTerminal with fn env_get(_self, key) {
  @env.get_env_var(key)
}

///|
/// Wake the `core/async` JS coroutine scheduler after an external JS callback
/// (e.g. `xterm.onData`, `xterm.onResize`, `process.stdin.on("data")`) pushes
/// into an `@aqueue.Queue`.
fn notify_async_loop() -> Unit {
  ignore(@js_async.Promise::from_async(() => ()))
}

///|
pub impl Terminal for JsTerminal with fn enter_raw_mode(self) {
  if self.raw_active {
    return
  }
  if !js_has_stdin() {
    raise NotInteractive("No interactive JS stdin available")
  }
  let q = self.input_queue
  let rq = self.resize_queue
  let detach_fn = js_attach_tty(
    fn(bytes) {
      ignore(q.try_put(Some(bytes))) catch {
        _ => ()
      }
      notify_async_loop()
    },
    fn() {
      ignore(q.try_put(None)) catch {
        _ => ()
      }
      notify_async_loop()
    },
    fn(cols, rows) {
      ignore(rq.try_put(Some((cols, rows)))) catch {
        _ => ()
      }
      notify_async_loop()
    },
  )
  self.detach = Some(detach_fn)
  self.raw_active = true
}

///|
pub impl Terminal for JsTerminal with fn leave_raw_mode(self) {
  if self.raw_active {
    match self.detach {
      Some(detach_fn) => detach_fn()
      None => ()
    }
    self.detach = None
    self.raw_active = false
  }
}

///|
pub impl Terminal for JsTerminal with fn read_bytes(self) {
  self.input_queue.get() catch {
    _ => None
  }
}

///|
pub impl Terminal for JsTerminal with fn write_str(_self, data) {
  js_write_stdout(data.to_owned())
}

///|
pub impl Terminal for JsTerminal with fn write_final(_self, data) {
  js_write_stdout(data.to_owned())
}

///|
pub impl Terminal for JsTerminal with fn wait_resize(self) {
  let first = self.resize_queue.get() catch { _ => return None }
  match first {
    None => None
    Some(init_sz) => {
      let mut latest = init_sz
      for ;; {
        match (self.resize_queue.try_get() catch { _ => None }) {
          Some(Some(next_sz)) => latest = next_sz
          Some(None) => return None
          None => break
        }
      }
      Some(latest)
    }
  }
}

///|
pub fn default_terminal() -> &Terminal {
  JsTerminal()
}
