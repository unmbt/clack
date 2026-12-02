///|
/// `path_with` — 路径补全演示（注入虚拟目录树，在浏览器中也能实时补全）
pub async fn demo_path(session : @clack.Session) -> Unit raise @clack.TermError {
  @clack.intro("path · 路径补全", session~)
  let root_entries : Array[@clack.PathEntry] = [
    @clack.PathEntry("src/core", true),
    @clack.PathEntry("src/prompts", true),
    @clack.PathEntry("src/flow", true),
    @clack.PathEntry("src/main.mbt", false),
    @clack.PathEntry("src/moon.pkg", false),
  ]
  match
    @clack.path_with(
      "选择输出路径（支持输入过滤与 Tab 补全）",
      exists=fn(p) {
        p == "src" ||
        p == "src/" ||
        root_entries.iter().any(fn(e) { e.path == p })
      },
      is_dir=fn(p) {
        p == "src" ||
        p == "src/" ||
        root_entries.iter().any(fn(e) { e.path == p && e.is_dir })
      },
      list_dir=fn(_dir) { root_entries },
      root="src",
      initial_value="src/",
      session~,
    ) {
    Submitted(p) => @clack.outro("已选择路径：\{p}", session~)
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
