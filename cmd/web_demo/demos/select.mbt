///|
/// `select` — 单选列表演示（带副提示与禁用项）
pub async fn demo_select(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("select · 单选列表", session~)
  match
    @clack.select(
      "选择主力编译目标",
      [
        @clack.SelectOption("native", "Native", hint="零依赖原生二进制"),
        @clack.SelectOption("js", "JavaScript", hint="Node / 浏览器"),
        @clack.SelectOption("wasm", "WebAssembly", hint="WASI / moonrun"),
        @clack.SelectOption(
          "enterprise",
          "Custom Target",
          hint="暂不可用",
          disabled=true,
        ),
      ],
      session~,
    ) {
    Submitted(target) => @clack.outro("已选择目标：\{target}", session~)
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
