///|
/// `Spinner` & `with_spinner` — 加载动画与实时计时器演示
pub async fn demo_spinner(session : @clack.Session) -> Unit {
  @clack.intro("Spinner · 加载动画", session~)
  let total_files : Int32 = @clack.with_spinner(
    "正在扫描工作区...",
    async fn(spin) {
      @async.sleep(650)
      spin.message("正在解析 moon.mod 依赖图")
      @async.sleep(750)
      18
    },
    done_message="扫描完成（发现 18 个文件）",
    session~,
  )
  let _ = @clack.with_spinner(
    "正在执行集成校验",
    async fn(_spin) { @async.sleep(1100) },
    done_message="全部集成校验通过",
    indicator=Timer,
    session~,
  )
  @clack.outro("处理完成（共 \{total_files} 个文件）", session~)
}
