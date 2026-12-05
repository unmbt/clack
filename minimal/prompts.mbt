///|
pub using @prompts {
  type PathEntry,
  type Progress,
  type ProgressStyle,
  type Session,
  type Spinner,
  type SpinnerIndicator,
  type StreamLog,
  type Task,
  type TaskLog,
  type TaskLogGroup,
}

///|
pub fn minimal_session(
  term? : &@term.Terminal,
  color_level? : @ansi.ColorLevel,
  non_interactive~ : @term.NonInteractivePolicy = UseDefaults,
  unicode~ : Bool = true,
  accessible? : Bool,
  cancel_message~ : String = "Canceled",
  error_message~ : String = "Something went wrong",
) -> @prompts.Session {
  @prompts.Session(
    term?,
    theme=@core.MinimalTheme(unicode~),
    color_level?,
    non_interactive~,
    with_guide=false,
    unicode~,
    accessible?,
    cancel_message~,
    error_message~,
  )
}

///|
fn resolve_minimal_session(session : @prompts.Session?) -> @prompts.Session {
  match session {
    Some(s) => s
    None => minimal_session()
  }
}

///|
pub async fn[T] run_prompt(
  adapter : @core.PromptAdapter[T],
  allow_back~ : Bool = false,
  after_key? : async () -> Unit noraise,
  on_background? : async (async () -> Unit noraise) -> Unit noraise,
  cancel_previous_background~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[T] raise @term.TermError {
  @prompts.run_prompt(
    adapter,
    allow_back~,
    after_key?,
    on_background?,
    cancel_previous_background~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn intro(
  title : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.intro(title, session=resolve_minimal_session(session))
}

///|
pub async fn outro(
  message : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.outro(message, session=resolve_minimal_session(session))
}

///|
pub async fn cancel(
  message? : StringView,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.cancel(message?, session=resolve_minimal_session(session))
}

///|
pub async fn note(
  title : StringView,
  body : StringView,
  format? : (String) -> String,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.note(title, body, format?, session=resolve_minimal_session(session))
}

///|
pub async fn box(
  message : StringView,
  title~ : StringView = "",
  content_align~ : @core.BoxAlign = Left,
  title_align~ : @core.BoxAlign = Left,
  width~ : @core.BoxWidth = Auto,
  title_padding~ : Int32 = 1,
  content_padding~ : Int32 = 2,
  rounded~ : Bool = false,
  format_border? : (String) -> String,
  session? : @prompts.Session,
) -> Unit raise @term.TermError {
  @prompts.box(
    message,
    title~,
    content_align~,
    title_align~,
    width~,
    title_padding~,
    content_padding~,
    rounded~,
    format_border?,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn text(
  message : String,
  placeholder? : String,
  default_value? : String,
  initial_value~ : String = "",
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[String] raise @term.TermError {
  @prompts.text(
    message,
    placeholder?,
    default_value?,
    initial_value~,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn password(
  message : String,
  mask~ : Char? = Some('*'),
  clear_on_error~ : Bool = false,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[String] raise @term.TermError {
  @prompts.password(
    message,
    mask~,
    clear_on_error~,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn confirm(
  message : String,
  initial_value~ : Bool = true,
  active_label~ : String = "Yes",
  inactive_label~ : String = "No",
  vertical~ : Bool = false,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[Bool] raise @term.TermError {
  @prompts.confirm(
    message,
    initial_value~,
    active_label~,
    inactive_label~,
    vertical~,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn[T : Eq] select(
  message : String,
  options : Array[@core.SelectOption[T]],
  initial_index~ : Int32 = 0,
  initial_value? : T,
  max_items? : Int32,
  show_instructions~ : Bool = true,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[T] raise @term.TermError {
  @prompts.select(
    message,
    options,
    initial_index~,
    initial_value?,
    max_items?,
    show_instructions~,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn[T : Eq] select_key(
  message : String,
  options : Array[@core.SelectKeyOption[T]],
  initial_index~ : Int32 = 0,
  initial_value? : T,
  case_sensitive~ : Bool = false,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[T] raise @term.TermError {
  @prompts.select_key(
    message,
    options,
    initial_index~,
    initial_value?,
    case_sensitive~,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn[T : Eq] multiselect(
  message : String,
  options : Array[@core.SelectOption[T]],
  initial_indices~ : Array[Int32] = [],
  initial_values? : Array[T],
  cursor_at? : T,
  required~ : Bool = true,
  max_items? : Int32,
  show_instructions~ : Bool = true,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[Array[T]] raise @term.TermError {
  @prompts.multiselect(
    message,
    options,
    initial_indices~,
    initial_values?,
    cursor_at?,
    required~,
    max_items?,
    show_instructions~,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn[T : Eq] group_multiselect(
  message : String,
  groups : Array[@core.GroupOption[T]],
  initial_values~ : Array[T] = [],
  cursor_at? : T,
  required~ : Bool = true,
  max_items? : Int32,
  selectable_groups~ : Bool = true,
  group_spacing~ : Int32 = 0,
  show_instructions~ : Bool = true,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[Array[T]] raise @term.TermError {
  @prompts.group_multiselect(
    message,
    groups,
    initial_values~,
    cursor_at?,
    required~,
    max_items?,
    selectable_groups~,
    group_spacing~,
    show_instructions~,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn[T : Eq + Show] autocomplete(
  message : String,
  options : Array[@core.SelectOption[T]],
  placeholder? : String,
  initial_user_input~ : String = "",
  initial_value? : T,
  max_items? : Int32,
  complete_on_tab~ : Bool = false,
  filter? : (String, @core.SelectOption[T]) -> Bool,
  options_fn? : (String) -> Array[@core.SelectOption[T]],
  value_to_string? : (T) -> String,
  empty_error~ : String = "No matching option selected",
  validate? : (T) -> String?,
  validate_async? : async (T) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[T] raise @term.TermError {
  @prompts.autocomplete(
    message,
    options,
    placeholder?,
    initial_user_input~,
    initial_value?,
    max_items?,
    complete_on_tab~,
    filter?,
    options_fn?,
    value_to_string?,
    empty_error~,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn[T : Eq + Show] autocomplete_multiselect(
  message : String,
  options : Array[@core.SelectOption[T]],
  initial_indices~ : Array[Int32] = [],
  initial_values? : Array[T],
  placeholder? : String,
  required~ : Bool = false,
  max_items? : Int32,
  filter? : (String, @core.SelectOption[T]) -> Bool,
  options_fn? : (String) -> Array[@core.SelectOption[T]],
  value_to_string? : (T) -> String,
  validate? : (Array[T]) -> String?,
  validate_async? : async (Array[T]) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[Array[T]] raise @term.TermError {
  @prompts.autocomplete_multiselect(
    message,
    options,
    initial_indices~,
    initial_values?,
    placeholder?,
    required~,
    max_items?,
    filter?,
    options_fn?,
    value_to_string?,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn multiline(
  message : String,
  placeholder? : String,
  default_value? : String,
  initial_value~ : String = "",
  show_submit~ : Bool = false,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[String] raise @term.TermError {
  @prompts.multiline(
    message,
    placeholder?,
    default_value?,
    initial_value~,
    show_submit~,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn date(
  message : String,
  format~ : @core.DateFormat = Ymd,
  separator~ : String = "/",
  initial_value? : @core.SimpleDate,
  default_value? : @core.SimpleDate,
  min_date? : @core.SimpleDate,
  max_date? : @core.SimpleDate,
  validate? : (@core.SimpleDate) -> String?,
  validate_async? : async (@core.SimpleDate) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[@core.SimpleDate] raise @term.TermError {
  @prompts.date(
    message,
    format~,
    separator~,
    initial_value?,
    default_value?,
    min_date?,
    max_date?,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn path_with(
  message : String,
  exists~ : async (String) -> Bool,
  is_dir~ : async (String) -> Bool,
  list_dir~ : async (String) -> Array[@prompts.PathEntry],
  root? : String,
  directory~ : Bool = false,
  initial_value? : String,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[String] raise @term.TermError {
  @prompts.path_with(
    message,
    exists~,
    is_dir~,
    list_dir~,
    root?,
    directory~,
    initial_value?,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}

///|
pub async fn path(
  message : String,
  root? : String,
  directory~ : Bool = false,
  initial_value? : String,
  validate? : (String) -> String?,
  validate_async? : async (String) -> String?,
  allow_back~ : Bool = false,
  session? : @prompts.Session,
) -> @core.PromptOutcome[String] raise @term.TermError {
  @prompts.path(
    message,
    root?,
    directory~,
    initial_value?,
    validate?,
    validate_async?,
    allow_back~,
    session=resolve_minimal_session(session),
  )
}
