// Portions of this file are adapted from `@clack/prompts` v1.9.0
// (https://github.com/bombshell-dev/clack).
// Copyright (c) 2025-Present Bombshell contributors (https://bomb.sh/team)
// Licensed under the MIT License; see THIRD_PARTY_NOTICES.md and third_party/clack-MIT.txt.

///|
/// Sequential task item executed by `tasks()` (1:1 upstream `@clack/prompts` `tasks`).
pub struct Task {
  title : String
  enabled : Bool
  run : async (Spinner) -> String?
}

///|
pub fn Task::Task(
  title : String,
  enabled~ : Bool = true,
  run : async (Spinner) -> String?,
) -> Task {
  { title, enabled, run, }
}

///|
/// Execute an array of tasks sequentially, wrapping each enabled task with an animated `Spinner`.
pub async fn tasks(items : Array[Task], session? : Session) -> Unit {
  let s = resolve_session(session)
  for item in items {
    if !item.enabled {
      continue
    }
    with_spinner(
      item.title,
      async fn(spin) {
        let custom_msg = (item.run)(spin)
        let final_msg = match custom_msg {
          Some(m) if m != "" => m
          _ => item.title
        }
        spin.message(final_msg)
      },
      session=s,
    )
  }
}
