///|
/// `autocomplete` — 模糊搜索单选演示（键入关键词实时过滤，支持 Tab 补全）
pub async fn demo_autocomplete(
  session : @clack.Session,
) -> Unit raise @clack.TermError {
  @clack.intro("autocomplete · 模糊单选", session~)
  match
    @clack.autocomplete(
      "搜索并选择常用开源协议",
      [
        @clack.SelectOption("MIT", "MIT", hint="宽松、简洁，商业友好"),
        @clack.SelectOption(
          "Apache-2.0",
          "Apache-2.0",
          hint="附带专利授权条款",
        ),
        @clack.SelectOption(
          "BSD-3-Clause",
          "BSD-3-Clause",
          hint="三条款 BSD 协议",
        ),
        @clack.SelectOption("MPL-2.0", "MPL-2.0", hint="文件级弱传染"),
        @clack.SelectOption(
          "GPL-3.0",
          "GPL-3.0",
          hint="强著佐权开源协议",
        ),
        @clack.SelectOption("Unlicense", "Unlicense", hint="进入公共领域"),
      ],
      placeholder="输入关键词，例如 mit / apache / bsd...",
      max_items=5,
      session~,
    ) {
    Submitted(license) => @clack.outro("已选择协议：\{license}", session~)
    Cancelled | StepBack => @clack.cancel(session~)
  }
}
