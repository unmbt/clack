///|
pub async fn log_info(
  message : StringView,
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_info(
    message,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn log_step(
  message : StringView,
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_step(
    message,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn log_success(
  message : StringView,
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_success(
    message,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn log_warn(
  message : StringView,
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_warn(
    message,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn log_warning(
  message : StringView,
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_warning(
    message,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn log_error(
  message : StringView,
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_error(
    message,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn log_message(
  message : StringView,
  symbol~ : StringView = "message",
  spacing~ : Int32 = 1,
  secondary_symbol? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.log_message(
    message,
    symbol~,
    spacing~,
    secondary_symbol?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn stream_log(
  kind~ : StringView = "message",
  session? : @prompts.Session,
) -> @prompts.StreamLog raise @term.TermError {
  @prompts.StreamLog::start(kind~, session=resolve_minimal_session(session))
}

///|
pub async fn stream_message(
  chunks : Array[String],
  symbol~ : StringView = "message",
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_message(
    chunks,
    symbol~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn stream_info(
  chunks : Array[String],
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_info(chunks, session=resolve_minimal_session(session))
}

///|
pub async fn stream_success(
  chunks : Array[String],
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_success(chunks, session=resolve_minimal_session(session))
}

///|
pub async fn stream_step(
  chunks : Array[String],
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_step(chunks, session=resolve_minimal_session(session))
}

///|
pub async fn stream_warn(
  chunks : Array[String],
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_warn(chunks, session=resolve_minimal_session(session))
}

///|
pub async fn stream_warning(
  chunks : Array[String],
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_warning(chunks, session=resolve_minimal_session(session))
}

///|
pub async fn stream_error(
  chunks : Array[String],
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.stream_error(chunks, session=resolve_minimal_session(session))
}

///|
pub fn spinner(
  session? : @prompts.Session,
  frames? : Array[String],
  interval_ms? : Int32,
  indicator~ : @prompts.SpinnerIndicator = Dots,
  show_timer~ : Bool = false,
  style_frame? : (String) -> String,
  on_cancel? : () -> Unit,
  cancel_message? : String,
  error_message? : String,
) -> @prompts.Spinner {
  @prompts.Spinner(
    session=resolve_minimal_session(session),
    frames?,
    interval_ms?,
    indicator~,
    show_timer~,
    style_frame?,
    on_cancel?,
    cancel_message?,
    error_message?,
  )
}

///|
pub async fn[T] with_spinner(
  message : StringView,
  task : async (@prompts.Spinner) -> T,
  done_message? : StringView,
  error_message? : StringView,
  cancel_message? : StringView,
  indicator~ : @prompts.SpinnerIndicator = Dots,
  show_timer~ : Bool = false,
  interval_ms? : Int32,
  style_frame? : (String) -> String,
  on_cancel? : () -> Unit,
  session? : @prompts.Session,
) -> T {
  @prompts.with_spinner(
    message,
    task,
    done_message?,
    error_message?,
    cancel_message?,
    indicator~,
    show_timer~,
    interval_ms?,
    style_frame?,
    on_cancel?,
    session=resolve_minimal_session(session),
  )
}

///|
pub fn progress(
  total~ : Int32,
  width~ : Int32 = 40,
  style~ : @prompts.ProgressStyle = Heavy,
  cancel_message? : String,
  error_message? : String,
  session? : @prompts.Session,
) -> @prompts.Progress {
  @prompts.Progress(
    total~,
    width~,
    style~,
    cancel_message?,
    error_message?,
    session=resolve_minimal_session(session),
  )
}

///|
pub fn task_log(
  title~ : String,
  limit? : Int32,
  spacing~ : Int32 = 1,
  retain_log~ : Bool = false,
  session? : @prompts.Session,
) -> @prompts.TaskLog {
  @prompts.TaskLog(
    title~,
    limit?,
    spacing~,
    retain_log~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn tasks(
  items : Array[@prompts.Task],
  session? : @prompts.Session,
) -> Unit {
  @prompts.tasks(items, session=resolve_minimal_session(session))
}
