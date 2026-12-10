// Portions of this file are adapted from `@clack/prompts` v1.9.0 and
// `@clack/core` v1.6.0 (https://github.com/bombshell-dev/clack).
// Copyright (c) 2025-Present Bombshell contributors (https://bomb.sh/team)
// Licensed under the MIT License; see THIRD_PARTY_NOTICES.md and third_party/clack-MIT.txt.

///|
pub fn SimpleDate::SimpleDate(
  year : Int32,
  month : Int32,
  day : Int32,
) -> SimpleDate {
  { year, month, day, }
}

///|
fn is_leap_year(year : Int32) -> Bool {
  (year % 4 == 0 && year % 100 != 0) || year % 400 == 0
}

///|
pub fn days_in_month(year : Int32, month : Int32) -> Int32 {
  match month {
    1 | 3 | 5 | 7 | 8 | 10 | 12 => 31
    4 | 6 | 9 | 11 => 30
    2 => if is_leap_year(year) { 29 } else { 28 }
    _ => 31
  }
}

///|
fn pad_digits(n : Int32, width : Int32) -> String {
  let s = n.to_string()
  let len = s.length()
  if len >= width {
    s
  } else {
    repeat_str("0", width - len) + s
  }
}

///|
fn pad_left_underscore(s : String, width : Int32) -> String {
  let len = s.length()
  if len >= width {
    s
  } else {
    repeat_str("_", width - len) + s
  }
}

///|
fn strip_underscores(s : String) -> String {
  s.replace_all(old="_", new="")
}

///|
fn is_segment_blank(s : String) -> Bool {
  strip_underscores(s) == ""
}

///|
pub fn SimpleDate::to_iso_string(self : SimpleDate) -> String {
  pad_digits(self.year, 4) +
  "-" +
  pad_digits(self.month, 2) +
  "-" +
  pad_digits(self.day, 2)
}

///|
pub fn SimpleDate::compare(self : SimpleDate, other : SimpleDate) -> Int32 {
  if self.year != other.year {
    return if self.year < other.year { -1 } else { 1 }
  }
  if self.month != other.month {
    return if self.month < other.month { -1 } else { 1 }
  }
  if self.day != other.day {
    return if self.day < other.day { -1 } else { 1 }
  }
  0
}

///|
priv enum DateSegmentKind {
  Year
  Month
  Day
}

///|
fn format_segment_order(fmt : DateFormat) -> Array[DateSegmentKind] {
  match fmt {
    Ymd => [Year, Month, Day]
    Mdy => [Month, Day, Year]
    Dmy => [Day, Month, Year]
  }
}

///|
fn segment_width(kind : DateSegmentKind) -> Int32 {
  match kind {
    Year => 4
    Month | Day => 2
  }
}

///|
fn segment_label(kind : DateSegmentKind) -> String {
  match kind {
    Year => "yyyy"
    Month => "mm"
    Day => "dd"
  }
}

///|
fn parse_digits_opt(s : String) -> Int32? {
  let clean = strip_underscores(s)
  if clean == "" {
    return None
  }
  let mut acc : Int32 = 0
  for ch in clean.to_array() {
    if ch < '0' || ch > '9' {
      return None
    }
    acc = acc * 10 + (ch.to_int() - '0'.to_int())
  }
  Some(acc)
}

///|
fn clamp_i32(val : Int32, lo : Int32, hi : Int32) -> Int32 {
  if val < lo {
    lo
  } else if val > hi {
    hi
  } else {
    val
  }
}

///|
/// Headless segmented date picker state machine (1:1 upstream `@clack/prompts` `date`).
pub struct DateModel {
  priv message : String
  priv separator : String
  priv segments : Array[DateSegmentKind]
  priv mut year_buf : String
  priv mut month_buf : String
  priv mut day_buf : String
  priv mut seg_index : Int32
  priv mut segment_selected : Bool
  priv mut pending_tens_digit : Char?
  priv default_value : SimpleDate?
  priv min_date : SimpleDate?
  priv max_date : SimpleDate?
  priv validate : ((SimpleDate) -> String?)?
  priv mut inline_error : String?
  priv mut phase : PromptPhase
  priv with_guide : Bool
  priv mut final_date : SimpleDate?
}

///|
pub fn DateModel::DateModel(
  message : String,
  format~ : DateFormat = Ymd,
  separator~ : String = "/",
  initial_value? : SimpleDate,
  default_value? : SimpleDate,
  min_date? : SimpleDate,
  max_date? : SimpleDate,
  validate? : (SimpleDate) -> String?,
  with_guide~ : Bool = true,
) -> DateModel {
  let prefill = match initial_value {
    Some(d) => Some(d)
    None => default_value
  }
  let (yb, mb, db) = match prefill {
    Some(d) =>
      (pad_digits(d.year, 4), pad_digits(d.month, 2), pad_digits(d.day, 2))
    None => ("", "", "")
  }
  {
    message,
    separator,
    segments: format_segment_order(format),
    year_buf: yb,
    month_buf: mb,
    day_buf: db,
    seg_index: 0,
    segment_selected: true,
    pending_tens_digit: None,
    default_value,
    min_date,
    max_date,
    validate,
    inline_error: None,
    phase: Initial,
    with_guide,
    final_date: None,
  }
}

///|
pub fn DateModel::set_phase(self : DateModel, phase : PromptPhase) -> Unit {
  self.phase = phase
}

///|
fn DateModel::get_buf(self : DateModel, kind : DateSegmentKind) -> String {
  match kind {
    Year => self.year_buf
    Month => self.month_buf
    Day => self.day_buf
  }
}

///|
fn DateModel::set_buf(
  self : DateModel,
  kind : DateSegmentKind,
  val : String,
) -> Unit {
  match kind {
    Year => self.year_buf = val
    Month => self.month_buf = val
    Day => self.day_buf = val
  }
}

///|
pub fn DateModel::formatted_value(self : DateModel) -> String {
  let parts : Array[String] = []
  for seg in self.segments {
    let raw = self.get_buf(seg)
    parts.push(
      if is_segment_blank(raw) {
        segment_label(seg)
      } else {
        raw.replace_all(old="_", new=" ")
      },
    )
  }
  parts.join(self.separator)
}

///|
fn DateModel::format_simple_date(self : DateModel, d : SimpleDate) -> String {
  let parts : Array[String] = []
  for seg in self.segments {
    match seg {
      Year => parts.push(pad_digits(d.year, 4))
      Month => parts.push(pad_digits(d.month, 2))
      Day => parts.push(pad_digits(d.day, 2))
    }
  }
  parts.join(self.separator)
}

///|
fn DateModel::try_current_valid_date(self : DateModel) -> SimpleDate? {
  if self.year_buf.contains("_") ||
    self.month_buf.contains("_") ||
    self.day_buf.contains("_") {
    return None
  }
  let y = match parse_digits_opt(self.year_buf) {
    Some(v) if v >= 1 && v <= 9999 => v
    _ => return None
  }
  let m = match parse_digits_opt(self.month_buf) {
    Some(v) if v >= 1 && v <= 12 => v
    _ => return None
  }
  let max_d = days_in_month(y, m)
  let d = match parse_digits_opt(self.day_buf) {
    Some(v) if v >= 1 && v <= max_d => v
    _ => return None
  }
  Some(SimpleDate(y, m, d))
}

///|
fn DateModel::segment_bounds(
  self : DateModel,
  kind : DateSegmentKind,
) -> (Int32, Int32) {
  let cur_y = parse_digits_opt(self.year_buf).unwrap_or(0)
  let cur_m = parse_digits_opt(self.month_buf).unwrap_or(0)
  match kind {
    Year => {
      let lo = match self.min_date {
        Some(d) => d.year
        None => 1
      }
      let hi = match self.max_date {
        Some(d) => d.year
        None => 9999
      }
      (lo, hi)
    }
    Month => {
      let lo = match self.min_date {
        Some(d) if cur_y == d.year => d.month
        _ => 1
      }
      let hi = match self.max_date {
        Some(d) if cur_y == d.year => d.month
        _ => 12
      }
      (lo, hi)
    }
    Day => {
      let eff_y = if cur_y > 0 { cur_y } else { 2001 }
      let eff_m = if cur_m >= 1 && cur_m <= 12 { cur_m } else { 1 }
      let lo = match self.min_date {
        Some(d) if cur_y == d.year && cur_m == d.month => d.day
        _ => 1
      }
      let hi = match self.max_date {
        Some(d) if cur_y == d.year && cur_m == d.month => d.day
        _ => days_in_month(eff_y, eff_m)
      }
      (lo, hi)
    }
  }
}

///|
fn DateModel::navigate(self : DateModel, dir : Int32) -> Unit {
  self.inline_error = None
  self.pending_tens_digit = None
  let next = clamp_i32(self.seg_index + dir, 0, self.segments.length() - 1)
  self.seg_index = next
  self.segment_selected = true
}

///|
fn DateModel::step_segment(self : DateModel, delta : Int32) -> Unit {
  let kind = self.segments[self.seg_index]
  let raw = self.get_buf(kind)
  let blank = is_segment_blank(raw)
  let (lo, hi) = self.segment_bounds(kind)
  let eff_lo = if lo <= hi { lo } else { hi }
  let eff_hi = if lo <= hi { hi } else { lo }
  let next = if blank {
    if delta > 0 {
      eff_lo
    } else {
      eff_hi
    }
  } else {
    let cur = parse_digits_opt(raw).unwrap_or(0)
    clamp_i32(cur + delta, eff_lo, eff_hi)
  }
  self.set_buf(kind, pad_digits(next, segment_width(kind)))
  self.segment_selected = true
  self.pending_tens_digit = None
}

///|
fn DateModel::validate_and_build(
  self : DateModel,
) -> Result[SimpleDate, String] {
  if is_segment_blank(self.year_buf) &&
    is_segment_blank(self.month_buf) &&
    is_segment_blank(self.day_buf) {
    match self.default_value {
      Some(d) => return Ok(d)
      None => return Err("Please enter a valid date")
    }
  }
  if self.year_buf.contains("_") ||
    self.month_buf.contains("_") ||
    self.day_buf.contains("_") {
    return Err("Please enter a valid date")
  }
  let y = match parse_digits_opt(self.year_buf) {
    Some(v) if v >= 1 && v <= 9999 => v
    _ => return Err("Please enter a valid date")
  }
  let m = match parse_digits_opt(self.month_buf) {
    Some(v) if v >= 1 && v <= 12 => v
    Some(v) if v > 12 => return Err("There are only 12 months in a year")
    _ => return Err("Please enter a valid date")
  }
  let max_d = days_in_month(y, m)
  let d = match parse_digits_opt(self.day_buf) {
    Some(v) if v >= 1 && v <= max_d => v
    Some(v) if v > max_d =>
      return Err("There are only \{max_d} days in month \{m}")
    _ => return Err("Please enter a valid date")
  }
  let date = SimpleDate(y, m, d)
  match self.min_date {
    Some(min_d) if date.compare(min_d) < 0 =>
      return Err("Date must be on or after \{min_d.to_iso_string()}")
    _ => ()
  }
  match self.max_date {
    Some(max_d) if date.compare(max_d) > 0 =>
      return Err("Date must be on or before \{max_d.to_iso_string()}")
    _ => ()
  }
  match self.validate {
    Some(vfn) =>
      match vfn(date) {
        Some(err) => return Err(err)
        None => ()
      }
    None => ()
  }
  Ok(date)
}

///|
fn DateModel::handle_digit(self : DateModel, ch : Char) -> Unit {
  let kind = self.segments[self.seg_index]
  let max_w = segment_width(kind)
  let cur = self.get_buf(kind)
  let blank = is_segment_blank(cur)

  // Pending tens digit for Month / Day smart 2-digit entry
  if self.segment_selected && !blank {
    match self.pending_tens_digit {
      Some(tens) => {
        let new_val = tens.to_string() + ch.to_string()
        let parsed = parse_digits_opt(new_val).unwrap_or(0)
        match kind {
          Month if parsed == 0 || parsed > 12 => {
            self.inline_error = Some("There are only 12 months in a year")
            self.pending_tens_digit = None
            self.segment_selected = false
            return
          }
          Day if parsed == 0 || parsed > 31 => {
            self.inline_error = Some("There are only 31 days in any month")
            self.pending_tens_digit = None
            self.segment_selected = false
            return
          }
          _ => ()
        }
        self.inline_error = None
        self.set_buf(kind, new_val)
        self.pending_tens_digit = None
        self.segment_selected = false
        // Surface calendar day-count inline error (e.g. 2025-02-29) without blocking entry
        if kind is Day {
          match
            (parse_digits_opt(self.year_buf), parse_digits_opt(self.month_buf)) {
            (Some(y), Some(m)) if y >= 1 &&
              y <= 9999 &&
              m >= 1 &&
              m <= 12 &&
              !self.year_buf.contains("_") => {
              let max_d = days_in_month(y, m)
              if parsed > max_d {
                self.inline_error = Some(
                  "There are only \{max_d} days in month \{m}",
                )
              }
            }
            _ => ()
          }
        }
        if self.seg_index + 1 < self.segments.length() {
          self.seg_index += 1
          self.segment_selected = true
        }
        return
      }
      None => ()
    }
  }

  // Clear-on-type when typing into a selected filled segment
  let mut working = cur
  if self.segment_selected && !blank {
    working = ""
  }
  self.segment_selected = false
  self.pending_tens_digit = None

  match kind {
    Year => {
      let digits = strip_underscores(working)
      let next_digits = if digits.length() >= max_w {
        ch.to_string()
      } else {
        digits + ch.to_string()
      }
      let padded = pad_left_underscore(next_digits, max_w)
      self.set_buf(Year, padded)
      self.inline_error = None
      if !padded.contains("_") && self.seg_index + 1 < self.segments.length() {
        self.seg_index += 1
        self.segment_selected = true
      }
    }
    Month | Day => {
      let digit = ch.to_int() - '0'.to_int()
      let new_val = "0" + ch.to_string()
      self.set_buf(kind, new_val)
      self.inline_error = None
      let max_tens = if kind is Month { 1 } else { 2 }
      if digit <= max_tens {
        self.segment_selected = true
        self.pending_tens_digit = Some(ch)
      } else if self.seg_index + 1 < self.segments.length() {
        self.seg_index += 1
        self.segment_selected = true
      } else {
        self.segment_selected = true
      }
    }
  }
}

///|
pub fn DateModel::on_key(
  self : DateModel,
  event : KeyEvent,
  allow_back~ : Bool = false,
) -> PromptOutcome[SimpleDate]? {
  if is_cancel_event(event) {
    self.phase = Cancelled
    return Some(Cancelled)
  }
  // Shift+Tab moves to previous date segment when not at segment 0;
  // at segment 0 with allow_back=true it steps back in the wizard.
  if event.code == BackTab && self.seg_index > 0 {
    if self.phase is (Initial | Warning(_) | Error(_)) {
      self.phase = Active
    }
    self.navigate(-1)
    return None
  }
  if is_back_event(event, allow_back) {
    self.phase = Reverted
    return Some(StepBack)
  }
  if event.code == Escape {
    self.phase = Cancelled
    return Some(Cancelled)
  }
  if self.phase is (Initial | Warning(_) | Error(_)) {
    self.phase = Active
  }
  match event.code {
    Left => self.navigate(-1)
    Right | Tab => self.navigate(1)
    BackTab => self.navigate(-1)
    Up => {
      self.inline_error = None
      self.step_segment(1)
    }
    Down => {
      self.inline_error = None
      self.step_segment(-1)
    }
    Char('h') if !event.ctrl && !event.alt => self.navigate(-1)
    Char('l') if !event.ctrl && !event.alt => self.navigate(1)
    Char('k') if !event.ctrl && !event.alt => {
      self.inline_error = None
      self.step_segment(1)
    }
    Char('j') if !event.ctrl && !event.alt => {
      self.inline_error = None
      self.step_segment(-1)
    }
    Backspace => {
      self.inline_error = None
      self.pending_tens_digit = None
      let kind = self.segments[self.seg_index]
      if is_segment_blank(self.get_buf(kind)) {
        self.navigate(-1)
      } else {
        self.set_buf(kind, "")
        self.segment_selected = true
      }
    }
    Char(ch) if !event.ctrl && !event.alt && ch >= '0' && ch <= '9' =>
      self.handle_digit(ch)
    Enter =>
      match self.validate_and_build() {
        Ok(date) => {
          self.final_date = Some(date)
          self.inline_error = None
          self.phase = Submitted
          return Some(Submitted(date))
        }
        Err(msg) => {
          self.phase = Error(msg)
          return None
        }
      }
    _ => ()
  }
  None
}

///|
pub fn DateModel::view(self : DateModel) -> FrameSpec {
  let seg_views : Array[DateSegmentView] = []
  for i in 0..<self.segments.length() {
    let kind = self.segments[i]
    let raw = self.get_buf(kind)
    let display = if is_segment_blank(raw) {
      ""
    } else {
      raw.replace_all(old="_", new=" ")
    }
    seg_views.push({
      text: display,
      label: segment_label(kind),
      is_active: i == self.seg_index,
    })
  }
  let summary : String? = match self.phase {
    Submitted =>
      match self.final_date {
        Some(d) => Some(self.format_simple_date(d))
        None => Some(self.formatted_value())
      }
    Cancelled =>
      match self.try_current_valid_date() {
        Some(d) => Some(self.format_simple_date(d))
        None => None
      }
    _ => None
  }
  {
    phase: self.phase,
    message: self.message,
    body: DateInput(
      segments=seg_views,
      separator=self.separator,
      inline_error=self.inline_error,
    ),
    submitted_summary: summary,
    with_guide: self.with_guide,
    max_rows: None,
  }
}

///|
pub fn DateModel::as_adapter(self : DateModel) -> PromptAdapter[SimpleDate] {
  PromptAdapter(on_key=fn(ev, allow_back) { self.on_key(ev, allow_back~) }, view=fn() {
    self.view()
  })
}
