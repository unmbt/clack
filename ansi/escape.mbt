// Portions of this file are ported or adapted from `@clack/prompts` v1.9.0
// (https://github.com/bombshell-dev/clack).
// Copyright (c) 2025-Present Bombshell contributors (https://bomb.sh/team)
// Licensed under the MIT License; see THIRD_PARTY_NOTICES.md and third_party/clack-MIT.txt.

///|
/// Skip an ANSI escape sequence (CSI, OSC, DCS/APC/PM/SOS, or 2-char ESC)
/// starting at UTF-16 code-unit offset `index` where `s[index] == 0x1B`,
/// returning the next UTF-16 code-unit offset.
fn skip_ansi_escape_view(s : StringView, index : Int32) -> Int32 {
  let len = s.length()
  let mut i = index + 1
  if i >= len {
    return i
  }
  let next = s[i]
  if next == 0x5B {
    // CSI sequence: ESC [ <params/intermediates> <final byte 0x40..0x7E>
    i += 1
    while i < len && !(s[i] >= 0x40 && s[i] <= 0x7E) {
      i += 1
    }
    if i < len {
      i += 1
    }
    i
  } else if next == 0x5D {
    // OSC sequence: ESC ] ... (BEL 0x07 | ST ESC \)
    i += 1
    while i < len {
      if s[i] == 0x07 {
        i += 1
        break
      }
      if s[i] == 0x1B && i + 1 < len && s[i + 1] == 0x5C {
        i += 2
        break
      }
      i += 1
    }
    i
  } else if next == 0x50 || next == 0x5F || next == 0x5E || next == 0x58 {
    // DCS / APC / PM / SOS string terminated by ST (ESC \)
    i += 1
    while i < len {
      if s[i] == 0x1B && i + 1 < len && s[i + 1] == 0x5C {
        i += 2
        break
      }
      i += 1
    }
    i
  } else {
    // 2-char ESC sequence (e.g. ESC M, ESC 7, ESC 8); step by full scalar
    match s.get_char(i) {
      Some(ch) => i + ch.utf16_len()
      None => i + 1
    }
  }
}

///|
/// Strip all CSI / OSC / ESC ANSI sequences and return visible text.
pub fn strip_ansi(input : StringView) -> String {
  if !input.contains_code_unit(0x1B) {
    return input.to_owned()
  }
  let len = input.length()
  let buf = StringBuilder()
  let mut i : Int32 = 0
  let mut seg_start : Int32 = 0
  while i < len {
    if input[i] == 0x1B {
      if i > seg_start {
        buf.write_view(input.unsafe_view(start=seg_start, end=i))
      }
      i = skip_ansi_escape_view(input, i)
      seg_start = i
    } else {
      i += 1
    }
  }
  if seg_start < len {
    buf.write_view(input.unsafe_view(start=seg_start, end=len))
  }
  buf.to_string()
}

///|
fn is_destructive_csi_final_u16(u : UInt16) -> Bool {
  u == 0x41 || // 'A'
  u == 0x42 || // 'B'
  u == 0x43 || // 'C'
  u == 0x44 || // 'D'
  u == 0x45 || // 'E'
  u == 0x46 || // 'F'
  u == 0x47 || // 'G'
  u == 0x48 || // 'H'
  u == 0x66 || // 'f'
  u == 0x4A || // 'J'
  u == 0x4B || // 'K'
  u == 0x53 || // 'S'
  u == 0x54 || // 'T'
  u == 0x73 || // 's'
  u == 0x75 // 'u'
}

///|
/// Strip destructive CSI sequences (cursor move, erase, scroll, save/restore)
/// matching upstream Clack `/\x1b\[(?:\d+;)*\d*[ABCDEFGHfJKSTsu]|\x1b\[(s|u)/g`,
/// while keeping SGR color/style sequences intact.
pub fn strip_destructive_ansi(input : StringView) -> String {
  if !input.contains_code_unit(0x1B) {
    return input.to_owned()
  }
  let len = input.length()
  let buf = StringBuilder()
  let mut i : Int32 = 0
  let mut seg_start : Int32 = 0
  while i < len {
    if input[i] == 0x1B && i + 1 < len && input[i + 1] == 0x5B {
      let mut j = i + 2
      let mut all_digits_or_semi = true
      while j < len && !(input[j] >= 0x40 && input[j] <= 0x7E) {
        let u = input[j]
        if !((u >= 0x30 && u <= 0x39) || u == 0x3B) {
          all_digits_or_semi = false
        }
        j += 1
      }
      if j < len && all_digits_or_semi && is_destructive_csi_final_u16(input[j]) {
        if i > seg_start {
          buf.write_view(input.unsafe_view(start=seg_start, end=i))
        }
        i = j + 1
        seg_start = i
        continue
      }
    }
    i += 1
  }
  if seg_start < len {
    buf.write_view(input.unsafe_view(start=seg_start, end=len))
  }
  buf.to_string()
}
