///|
#derive(Debug)
priv struct ScaffoldConfig {
  project_name : String
  use_advanced : Bool
  target : String
}

///|
async test "root @clack facade: end-to-end wizard with StepBack, Bracketed Paste, and Clack visual flow" {
  let vt = @clack.VirtualTerminal([
    b"\x1b[200~my-cli\r\nextra\r\n\x1b[201~", b"\r", b"n", b"\x1b[Z", b"y", b"\r",
  ])
  let session = @clack.Session(term=vt, color_level=None)
  @clack.intro("create-moon-app", session~)
  let init : ScaffoldConfig = {
    project_name: "",
    use_advanced: false,
    target: "native",
  }
  let steps : Array[@clack.Step[ScaffoldConfig]] = [
    @clack.Step("name", (st, s, allow_back) => {
      match
        @clack.text(
          "Project name",
          initial_value=st.project_name,
          allow_back~,
          session=s,
        ) {
        Submitted(name) => Submitted({ ..st, project_name: name, })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),
    @clack.Step("advanced", (st, s, allow_back) => {
      match
        @clack.confirm(
          "Enable advanced mode?",
          initial_value=st.use_advanced,
          allow_back~,
          session=s,
        ) {
        Submitted(flag) => Submitted({ ..st, use_advanced: flag, })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),
    @clack.Step("target", (st, s, allow_back) => {
      match
        @clack.select(
          "Target backend",
          [
            @clack.SelectOption("native", "Native"),
            @clack.SelectOption("js", "JavaScript"),
          ],
          allow_back~,
          session=s,
        ) {
        Submitted(t) => Submitted({ ..st, target: t, })
        Cancelled => Cancelled
        StepBack => StepBack
      }
    }),
  ]
  let outcome = @clack.run_wizard(init, steps, session~)
  debug_inspect(
    outcome,
    content="Submitted({ project_name: \"my-cli extra\", use_advanced: true, target: \"native\" })",
  )
  @clack.outro("All set!", session~)
  let rendered = vt.all_output()
  inspect(rendered.contains("┌  create-moon-app"), content="true")
  inspect(rendered.contains("└  All set!"), content="true")
  inspect(vt.in_raw_mode(), content="false")
}

///|
test "root @clack facade exposes stream TTY, color detection, width, and strip helpers" {
  let lvl_no_color = @clack.detect_color_level(is_tty=true, env_lookup=fn(k) {
    if k == "NO_COLOR" {
      Some("1")
    } else {
      None
    }
  })
  debug_inspect(lvl_no_color, content="None")
  let lvl_tty = @clack.detect_color_level(is_tty=true, env_lookup=fn(_) { None })
  debug_inspect(lvl_tty, content="Ansi16")
  let styler = @clack.Styler(level=Ansi16)
  let styled = styler.bold("moonset") + "@" + styler.green("0.4.3")
  inspect(@clack.strip_ansi(styled), content="moonset@0.4.3")
  inspect(@clack.display_width(styled), content="13")
  let out_ansi = @clack.enable_ansi_output()
  let err_ansi = @clack.enable_ansi_output(stderr=true)
  assert_true(!out_ansi || @clack.is_stdout_tty())
  assert_true(!err_ansi || @clack.is_stderr_tty())
}
