# Changelog

All notable changes to `unmbt/clack` are documented in this file.

## [0.4.1] - 2026-12-24

### Changed

- **MoonBit `1.0.0-rc3` compatibility (`[0102] pub_struct_all_private`)**:
  - Updated all 25 opaque public structs across `core`, `prompts`, `term`, `cmd/wasm_demo`, and `cmd/web_demo` from `pub struct { priv ... }` to abstract `struct { ... }` syntax, eliminating all `Warning [0102]` diagnostics under `--deny-warn` with zero breaking API changes.
  - Regenerated `.mbti` interface files under MoonBit `1.0.0-rc3+59b6157b9`.
  - Updated GitHub Actions workflows (`ci.yml`, `deploy-docs.yml`) to MoonBit `1.0.0-rc3+59b6157b9`.

## [0.4.0] - 2026-12-17

### Added

- **Single-stream TTY & Windows VT output helpers (`unmbt/clack/term` & root `@clack`)**:
  - Added `is_stdout_tty()`, `is_stderr_tty()`, and `enable_ansi_output(stderr? : Bool) -> Bool` across `native`, `js`, and `wasm` backends so non-interactive CLI commands and `stderr` diagnostics can probe TTY capability and enable Windows `ENABLE_VIRTUAL_TERMINAL_PROCESSING` without maintaining separate C stubs.
  - `NativeTerminal::write_str` lazily enables Windows VT output on first write so `intro`, `log_*`, `note`, `box`, and `outro` render ANSI colors reliably even outside raw mode.
  - Re-exported `detect_color_level`, `display_width`, `strip_ansi`, `is_stdout_tty`, `is_stderr_tty`, and `enable_ansi_output` from root package `unmbt/clack`.
- **Full `minimal` package API parity & latest-wins background cancellation (P2)**:
  - Completed `minimal` package parity with `prompts` (`run_prompt`, `path`/`path_with`, `log_*`, `stream_*`, `stream_log`, `spinner`, `with_spinner`, `progress`, `task_log`, `tasks`, plus `error_message` and missing prompt options).
  - Added `cancel_previous_background? : Bool` to `run_prompt` for latest-wins background async tasks.
- **License & third-party notices**:
  - Shipped root `LICENSE` (MIT), `THIRD_PARTY_NOTICES.md`, `third_party/clack-MIT.txt`, `third_party/PROVENANCE.md`, and upstream `bombshell-dev/clack` attribution headers in ported/adapted source files.
- **Interactive web docs**:
  - Added per-component live `xterm.js` demos in `cmd/web_demo` and `doc-web`.

### Changed

- Extracted shared non-interactive validation helper across text/autocomplete/multiline/date/path prompts.
- Trimmed non-library files (`bun.lock`, `package.json`, `scripts/`, `README.md`, `AGENTS.md`) via `.moonignore` for cleaner Mooncakes archives.
- Expanded CI multi-target verification to build and test `cmd/wasm_demo` on `wasm` and `wasm-gc`.

## [0.3.0] - 2026-12-02

### Added

- Cross-backend browser demos (`cmd/web_demo` on JS and zero-WASI `cmd/wasm_demo` on `wasm` / `wasm-gc`) and WASI `COLUMNS`/`LINES` size fallback (P1).
- Non-blocking async `prompts/path` on JS via `node:fs/promises` + `core/async/js_async`.
- Bilingual README, progressive user guide (`docs/guide/`), component manuals (`docs/components/`), and VitePress/React documentation site (`doc-web`).
- Kitty/Fixterms CSI `u` and xterm `modifyOtherKeys` keyboard protocol support in `KeyDecoder` (P3-3).

### Fixed & Optimized

- Reactive terminal resize reflow (`wait_resize`) tracking both `cols` and `rows` (P0-1).
- Wide-character / CJK / Emoji physical wrapped line count accuracy (P0-2).
- Terminal cleanup ordering, POSIX signal restoration (`SIGTERM`/`SIGHUP`/`SIGINT`/`SIGQUIT`), JS per-instance listener cleanup, and Native FFI zero-copy writes with `raw_depth` refcounting (P0-3, P1-3).
- Reduced `ansi::display_width` allocations via `StringView` scanning and added common-prefix line skipping in `InlineDiffRenderer` (P3-1, P3-2).

## [0.2.0] - 2026-11-30

### Added

- Closed upstream `@clack/prompts` v1.9.0 parity across `spinner`, `tasks`, `date`, `path`, `select`, `group_multiselect`, `task_log`, `stream_log`, `box`, `note`, `ACCESSIBLE` mode, and `PromptOutcome` helpers.

## [0.1.2] - 2026-11-28

### Added

- Added `BodyView::CustomLines` frameless viewport canvas and `run_prompt(after_key=..., on_background=...)` async hooks for custom interactive TUIs.

## [0.1.1] - 2026-11-27

### Added

- Initial release of `unmbt/clack`: zero-dependency streaming CLI prompts, dual `ClackTheme` / `MinimalTheme`, `run_wizard` with `StepBack`, `VirtualTerminal`, `CallbackTerminal`, and multi-target (`native`, `js`, `wasm`, pure-core `wasm-gc`) support.
