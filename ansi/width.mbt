// Portions of this file are ported or adapted from `@clack/prompts` v1.9.0
// (https://github.com/bombshell-dev/clack).
// Copyright (c) 2025-Present Bombshell contributors (https://bomb.sh/team)
// Licensed under the MIT License; see THIRD_PARTY_NOTICES.md and third_party/clack-MIT.txt.

///|
fn char_is_combining(ch : Char) -> Bool {
  (ch >= '\u{0300}' && ch <= '\u{036f}') ||
  (ch >= '\u{0483}' && ch <= '\u{0489}') ||
  (ch >= '\u{0591}' && ch <= '\u{05bd}') ||
  ch == '\u{05bf}' ||
  (ch >= '\u{05c1}' && ch <= '\u{05c2}') ||
  (ch >= '\u{0610}' && ch <= '\u{061a}') ||
  (ch >= '\u{064b}' && ch <= '\u{065f}') ||
  (ch >= '\u{06d6}' && ch <= '\u{06ed}') ||
  (ch >= '\u{1ab0}' && ch <= '\u{1aff}') ||
  (ch >= '\u{1dc0}' && ch <= '\u{1dff}') ||
  (ch >= '\u{20d0}' && ch <= '\u{20ff}') ||
  (ch >= '\u{1f3fb}' && ch <= '\u{1f3ff}') ||
  (ch >= '\u{fe00}' && ch <= '\u{fe0f}') ||
  (ch >= '\u{fe20}' && ch <= '\u{fe2f}') ||
  ch == '\u{200d}'
}

///|
/// Unicode Emoji_Presentation symbols in U+2300..U+27BF (excludes narrow
/// symbols like `✓` U+2713, `✗` U+2717, arrows, and box-drawing glyphs).
fn char_is_emoji_presentation_bmp(ch : Char) -> Bool {
  (ch >= '\u{231a}' && ch <= '\u{231b}') ||
  (ch >= '\u{23e9}' && ch <= '\u{23ec}') ||
  ch == '\u{23f0}' ||
  ch == '\u{23f3}' ||
  (ch >= '\u{25fd}' && ch <= '\u{25fe}') ||
  (ch >= '\u{2614}' && ch <= '\u{2615}') ||
  (ch >= '\u{2648}' && ch <= '\u{2653}') ||
  ch == '\u{267f}' ||
  ch == '\u{2693}' ||
  ch == '\u{26a1}' ||
  (ch >= '\u{26aa}' && ch <= '\u{26ab}') ||
  (ch >= '\u{26bd}' && ch <= '\u{26be}') ||
  (ch >= '\u{26c4}' && ch <= '\u{26c5}') ||
  ch == '\u{26ce}' ||
  ch == '\u{26d4}' ||
  ch == '\u{26ea}' ||
  (ch >= '\u{26f2}' && ch <= '\u{26f3}') ||
  ch == '\u{26f5}' ||
  ch == '\u{26fa}' ||
  ch == '\u{26fd}' ||
  ch == '\u{2705}' ||
  (ch >= '\u{270a}' && ch <= '\u{270b}') ||
  ch == '\u{2728}' ||
  ch == '\u{274c}' ||
  ch == '\u{274e}' ||
  (ch >= '\u{2753}' && ch <= '\u{2755}') ||
  ch == '\u{2757}' ||
  (ch >= '\u{2795}' && ch <= '\u{2797}') ||
  ch == '\u{27b0}' ||
  ch == '\u{27bf}'
}

///|
fn char_is_wide(ch : Char) -> Bool {
  (ch >= '\u{1100}' && ch <= '\u{115f}') ||
  ch == '\u{2329}' ||
  ch == '\u{232a}' ||
  (ch >= '\u{2e80}' && ch <= '\u{a4cf}') ||
  (ch >= '\u{ac00}' && ch <= '\u{d7a3}') ||
  (ch >= '\u{f900}' && ch <= '\u{faff}') ||
  (ch >= '\u{fe10}' && ch <= '\u{fe19}') ||
  (ch >= '\u{fe30}' && ch <= '\u{fe6f}') ||
  (ch >= '\u{ff01}' && ch <= '\u{ff60}') ||
  (ch >= '\u{ffe0}' && ch <= '\u{ffe6}') ||
  char_is_emoji_presentation_bmp(ch) ||
  (ch >= '\u{1f000}' && ch <= '\u{1faff}') ||
  (ch >= '\u{20000}' && ch <= '\u{3fffd}')
}

///|
fn char_is_regional_indicator(ch : Char) -> Bool {
  ch >= '\u{1f1e6}' && ch <= '\u{1f1ff}'
}

///|
fn next_char_in_view(s : StringView, i : Int32) -> (Char?, Int32) {
  match s.get_char(i) {
    Some(ch) => (Some(ch), i + ch.utf16_len())
    None => (None, i + 1)
  }
}

///|
fn has_emoji_variation_selector_view(s : StringView, next_i : Int32) -> Bool {
  next_i < s.length() && s[next_i] == 0xFE0F
}

///|
fn is_keycap_emoji_view(s : StringView, base : Char, next_i : Int32) -> Bool {
  let is_keycap_base = base == '#' ||
    base == '*' ||
    (base >= '0' && base <= '9')
  if !is_keycap_base {
    return false
  }
  let suffix = if has_emoji_variation_selector_view(s, next_i) {
    next_i + 1
  } else {
    next_i
  }
  suffix < s.length() && s[suffix] == 0x20E3
}

///|
/// Compute terminal cell width of scalar `ch` (ending at UTF-16 offset `next_i`)
/// and update grapheme state without allocating intermediate buffers.
fn step_cell_width_view(
  s : StringView,
  ch : Char,
  next_i : Int32,
  column : Int32,
  join_next : Bool,
  previous_was_regional : Bool,
) -> (Int32, Bool, Bool) {
  if ch == '\t' {
    return (8 - column % 8, false, false)
  }
  if ch <= '\u{001f}' || (ch >= '\u{007f}' && ch <= '\u{009f}') {
    return (0, false, false)
  }
  if ch == '\u{200d}' {
    return (0, true, previous_was_regional)
  }
  if char_is_combining(ch) {
    return (0, join_next, previous_was_regional)
  }
  if char_is_regional_indicator(ch) {
    if previous_was_regional {
      return (0, false, false)
    }
    return (if join_next { 0 } else { 2 }, false, true)
  }
  let cell_width : Int32 = if join_next {
    0
  } else if char_is_wide(ch) ||
    is_keycap_emoji_view(s, ch, next_i) ||
    has_emoji_variation_selector_view(s, next_i) {
    2
  } else {
    1
  }
  (cell_width, false, false)
}

///|
/// Compute display width of a string in terminal cells, ignoring ANSI escape sequences.
pub fn display_width(input : StringView) -> Int32 {
  let len = input.length()
  let mut width : Int32 = 0
  let mut i : Int32 = 0
  let mut join_next = false
  let mut previous_was_regional = false
  while i < len {
    if input[i] == 0x1B {
      i = skip_ansi_escape_view(input, i)
      previous_was_regional = false
      continue
    }
    let (ch_opt, next_i) = next_char_in_view(input, i)
    match ch_opt {
      Some(ch) => {
        let (cell, next_join, next_regional) = step_cell_width_view(
          input, ch, next_i, width, join_next, previous_was_regional,
        )
        width += cell
        join_next = next_join
        previous_was_regional = next_regional
      }
      None => ()
    }
    i = next_i
  }
  width
}

///|
/// Compute physical terminal rows occupied by a single line under terminal width `cols`
/// (respecting VT100 delayed-wrap and early wrapping of wide characters at line end).
pub fn wrapped_line_count(line : StringView, cols : Int32) -> Int32 {
  let limit : Int32 = if cols < 1 { 1 } else { cols }
  let len = line.length()
  if len == 0 {
    return 1
  }
  let mut rows : Int32 = 1
  let mut col : Int32 = 0
  let mut i : Int32 = 0
  let mut join_next = false
  let mut prev_reg = false
  while i < len {
    if line[i] == 0x1B {
      i = skip_ansi_escape_view(line, i)
      prev_reg = false
      continue
    }
    let (ch_opt, next_i) = next_char_in_view(line, i)
    match ch_opt {
      Some('\n') => {
        rows += 1
        col = 0
        join_next = false
        prev_reg = false
      }
      Some(ch) => {
        let (cw, nj, pr) = step_cell_width_view(
          line, ch, next_i, col, join_next, prev_reg,
        )
        if cw > 0 && col > 0 && col + cw > limit {
          rows += 1
          col = 0
        }
        col += cw
        join_next = nj
        prev_reg = pr
      }
      None => ()
    }
    i = next_i
  }
  rows
}

///|
fn is_sgr_sequence_view(s : StringView, start : Int32, end : Int32) -> Bool {
  end - start >= 3 &&
  s[start] == 0x1B &&
  s[start + 1] == 0x5B &&
  s[end - 1] == 0x6D
}

///|
fn update_active_sgr(active : Array[String], seq : String) -> Unit {
  if seq == "\u{001b}[0m" || seq == "\u{001b}[m" {
    active.clear()
  } else {
    active.push(seq)
  }
}

///|
fn wrap_single_line_hard(line : StringView, max_cols : Int32) -> Array[String] {
  let limit : Int32 = if max_cols < 1 { 1 } else { max_cols }
  if line.is_empty() || display_width(line) <= limit {
    return [line.to_owned()]
  }
  let len = line.length()
  let out : Array[String] = []
  let active_sgr : Array[String] = []
  let buf = StringBuilder()
  let mut col : Int32 = 0
  let mut i : Int32 = 0
  let mut join_next = false
  let mut prev_reg = false
  while i < len {
    if line[i] == 0x1B {
      let next_i = skip_ansi_escape_view(line, i)
      let seq_view = line.unsafe_view(start=i, end=next_i)
      buf.write_view(seq_view)
      if is_sgr_sequence_view(line, i, next_i) {
        update_active_sgr(active_sgr, seq_view.to_owned())
      }
      i = next_i
      prev_reg = false
      continue
    }
    let (ch_opt, next_i) = next_char_in_view(line, i)
    match ch_opt {
      Some(ch) => {
        let (cw, nj, pr) = step_cell_width_view(
          line, ch, next_i, col, join_next, prev_reg,
        )
        if cw > 0 && col > 0 && col + cw > limit {
          if !active_sgr.is_empty() {
            buf.write_string("\u{001b}[0m")
          }
          out.push(buf.to_string())
          buf.reset()
          for seq in active_sgr {
            buf.write_string(seq)
          }
          col = 0
        }
        buf.write_char(ch)
        col += cw
        join_next = nj
        prev_reg = pr
      }
      None => buf.write_view(line.unsafe_view(start=i, end=next_i))
    }
    i = next_i
  }
  out.push(buf.to_string())
  out
}

///|
/// Hard-wrap text (which may contain newlines and ANSI sequences) to `max_cols`.
pub fn wrap_ansi(text : StringView, max_cols : Int32) -> Array[String] {
  let limit : Int32 = if max_cols < 1 { 1 } else { max_cols }
  let out : Array[String] = []
  for part in text.split("\n") {
    let segs = wrap_single_line_hard(part, limit)
    for seg in segs {
      out.push(seg)
    }
  }
  if out.is_empty() {
    [""]
  } else {
    out
  }
}

///|
/// Wrap text to fit `cols` accounting for prefix widths, applying `first_prefix`
/// on the first line, `prefix` on middle lines, and `end_prefix` on the last line
/// (when there are multiple lines).
pub fn wrap_text_with_prefix(
  text : StringView,
  cols : Int32,
  prefix : StringView,
  first_prefix? : StringView,
  end_prefix? : StringView,
) -> Array[String] {
  let mid_p = prefix.to_owned()
  let first_p = match first_prefix {
    Some(fp) => fp.to_owned()
    None => mid_p
  }
  let end_p = match end_prefix {
    Some(ep) => ep.to_owned()
    None => mid_p
  }
  let p_width = {
    let w1 = display_width(first_p)
    let w2 = display_width(mid_p)
    let w3 = display_width(end_p)
    let m12 = if w1 > w2 { w1 } else { w2 }
    if m12 > w3 {
      m12
    } else {
      w3
    }
  }
  let avail = if cols - p_width > 1 { cols - p_width } else { 1 }
  let wrapped = wrap_ansi(text, avail)
  let total = wrapped.length()
  let out : Array[String] = []
  for i in 0..<total {
    let line_prefix = if i == 0 {
      first_p
    } else if i == total - 1 {
      end_p
    } else {
      mid_p
    }
    out.push(line_prefix + wrapped[i])
  }
  out
}
