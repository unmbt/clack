///|
async fn simulated_prompt_session(
  term : &@term.Terminal,
) -> String raise @term.TermError {
  term.enter_raw_mode()
  term.write_str("\u{001b}[?25l\u{001b}[?2004h")
  defer (try {
    term.write_final("\u{001b}[?2004l\u{001b}[?25h\u{001b}[?2026l")
    term.leave_raw_mode()
  } catch {
    _ => ()
  })
  let dec = @core.KeyDecoder()
  for ;; {
    let chunk_opt : Bytes? = if dec.has_pending_escape() {
      let waited : Bytes?? = @async.with_timeout_opt(20, () => term.read_bytes()) catch {
        @term.TermError::IoFailure(msg) => raise IoFailure(msg)
        @term.TermError::NotInteractive(msg) => raise NotInteractive(msg)
        @term.TermError::EndOfInput => raise EndOfInput
        err => raise IoFailure("\{Repr(err)}")
      }
      match waited {
        Some(res) => res
        None =>
          match dec.flush_escape() {
            Some(ev) if ev.code == Escape => return "escaped"
            _ => continue
          }
      }
    } else {
      term.read_bytes()
    }
    match chunk_opt {
      None => return "eof"
      Some(bytes) => {
        let events = dec.feed(bytes[:])
        for ev in events {
          if ev.ctrl && ev.code == Char('c') {
            return "cancelled"
          }
          if ev.code == Enter {
            return "submitted"
          }
          if ev.code == Up {
            return "up"
          }
        }
      }
    }
  }
}

///|
async test "VirtualTerminal: normal submit & Ctrl+C restore raw mode and emit cleanup sequence" {
  let vt1 = @term.VirtualTerminal([b"hello", b"\r"])
  let r1 = simulated_prompt_session(vt1)
  inspect(r1, content="submitted")
  inspect(vt1.in_raw_mode(), content="false")
  let frames1 = vt1.frames()
  inspect(
    frames1[frames1.length() - 1],
    content="\u{001b}[?2004l\u{001b}[?25h\u{001b}[?2026l",
  )

  let vt2 = @term.VirtualTerminal([b"\x03"])
  let r2 = simulated_prompt_session(vt2)
  inspect(r2, content="cancelled")
  inspect(vt2.in_raw_mode(), content="false")
  let frames2 = vt2.frames()
  inspect(
    frames2[frames2.length() - 1],
    content="\u{001b}[?2004l\u{001b}[?25h\u{001b}[?2026l",
  )
}

///|
async test "CallbackTerminal: push_text, set_size, Esc 20ms disambiguation, and with_timeout cancellation cleanup" {
  let captured : Array[String] = []
  let ct = @term.CallbackTerminal(
    on_write=fn(s) { captured.push(s.to_owned()) },
    cols=100,
    rows=30,
  )
  debug_inspect(ct.size(), content="(100, 30)")
  ct.set_size(60, 18)
  debug_inspect(ct.size(), content="(60, 18)")

  // 1. Bare ESC times out after 20ms -> flushed as Escape
  ct.push_text("\u{001b}")
  let res_esc = simulated_prompt_session(ct)
  inspect(res_esc, content="escaped")
  inspect(ct.in_raw_mode(), content="false")

  // 2. External with_timeout cancellation while awaiting read_bytes() must run defer + nocancel cleanup
  captured.clear()
  let timed_out = @async.with_timeout_opt(25, () => simulated_prompt_session(ct))
  debug_inspect(timed_out, content="None")
  inspect(ct.in_raw_mode(), content="false")
  inspect(
    captured[captured.length() - 1],
    content="\u{001b}[?2004l\u{001b}[?25h\u{001b}[?2026l",
  )
}

///|
async test "CallbackTerminal: wait_resize wakes on set_size and coalesces burst resizes (P0-1)" {
  let ct = @term.CallbackTerminal(on_write=fn(_) { () }, cols=80, rows=24)
  // Burst of rapid resizes should coalesce to the latest (cols, rows)
  ct.set_size(60, 20)
  ct.set_size(40, 12)
  ct.set_size(32, 10)
  debug_inspect(ct.wait_resize(), content="Some((32, 10))")

  // Live async wakeup from another task
  let received : Ref[(Int32, Int32)?] = Ref(None)
  @async.with_task_group(group => {
    group.spawn_bg(async fn() { received.val = ct.wait_resize() })
    @async.sleep(10)
    ct.set_size(32, 8)
  })
  debug_inspect(received.val, content="Some((32, 8))")

  // Closing terminal terminates wait_resize with None
  ct.close()
  debug_inspect(ct.wait_resize(), content="None")
}

///|
test "single-stream TTY and ANSI output capability helpers are callable across targets" {
  let out_tty = @term.is_stdout_tty()
  let err_tty = @term.is_stderr_tty()
  let out_ansi = @term.enable_ansi_output()
  let err_ansi = @term.enable_ansi_output(stderr=true)
  // ANSI output capability can never be true if the underlying stream is not a TTY
  assert_true(!out_ansi || out_tty)
  assert_true(!err_ansi || err_tty)
}
