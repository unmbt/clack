///|
/// Dispatch a component demo by its canonical slug ID (matching `docs/components/<id>.md`).
pub async fn run_component_demo(
  demo_id : String,
  session : @clack.Session,
) -> Unit {
  match demo_id {
    "text" => demo_text(session)
    "password" => demo_password(session)
    "multiline" => demo_multiline(session)
    "date" => demo_date(session)
    "path" => demo_path(session)
    "confirm" => demo_confirm(session)
    "select" => demo_select(session)
    "select-key" => demo_select_key(session)
    "multiselect" => demo_multiselect(session)
    "group-multiselect" => demo_group_multiselect(session)
    "autocomplete" => demo_autocomplete(session)
    "autocomplete-multiselect" => demo_autocomplete_multiselect(session)
    "spinner" => demo_spinner(session)
    "progress" => demo_progress(session)
    "tasks" => demo_tasks(session)
    "task-log" => demo_task_log(session)
    "stream-log" => demo_stream_log(session)
    "intro-outro-cancel" => demo_intro_outro_cancel(session)
    "log" => demo_log(session)
    "note-and-box" => demo_note_and_box(session)
    _ => {
      @clack.intro("unmbt/clack", session~)
      @clack.log_warn("未知的演示 ID：\{demo_id}", session~)
      @clack.outro("请从组件手册选择有效演示", session~)
    }
  }
}
