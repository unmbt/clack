# Third-party notices

Original `unmbt/clack` code is Copyright (c) 2026 UnMoonBit and licensed under
MIT ([LICENSE](LICENSE)). That license does not replace the licenses of the
upstream components below. Preserve their copyright, license, and attribution
notices when redistributing source, Mooncakes packages, or compiled binaries.

| Component | Source / version | License and scope |
|---|---|---|
| `bombshell-dev/clack` (`@clack/prompts`) | https://github.com/bombshell-dev/clack, v1.9.0 | MIT; ported and adapted layout algorithms, visual formatting, and prompt/widget behaviors |
| `bombshell-dev/clack` (`@clack/core`) | https://github.com/bombshell-dev/clack, v1.6.0 (dependency of `@clack/prompts@1.9.0`) | MIT; adapted headless prompt state-machine interaction semantics |
| MoonBit core and Native runtime | Host MoonBit toolchain (`moonbitlang/core`, `moonbitlang/core/async`) | Apache-2.0, plus toolchain runtime notices (`simdutf` MIT, `libbacktrace` BSD-3-Clause); not vendored in this library, linked by the host compiler when building binaries |

## Affected files (`bombshell-dev/clack`: `@clack/prompts` v1.9.0 & `@clack/core` v1.6.0)

- **Ported algorithms & renderers**:
  - `core/limit_options.mbt` (`limitOptions` sliding-window and physical-row option trimming)
  - `core/box.mbt` (`box()` bordered layout renderer)
  - `ansi/escape.mbt` (`strip_destructive_ansi` CSI filter matching `task-log.ts`)
  - `ansi/width.mbt` (`wrap_text_with_prefix` matching `wrapTextWithPrefix`)
- **Adapted theme, prompt state machines, and interactive widgets**:
  - `core/theme_clack.mbt` (`ClackTheme` guide-rail symbols, note/autocomplete layouts, instruction footer)
  - `core/model_confirm.mbt`, `core/model_select.mbt`, `core/model_select_key.mbt`, `core/model_multiselect.mbt`, `core/model_group_multiselect.mbt`, `core/model_autocomplete.mbt`, `core/model_autocomplete_multiselect.mbt`, `core/model_multiline.mbt`, `core/model_date.mbt`, `core/model_text.mbt`
  - `prompts/box.mbt`, `prompts/log.mbt`, `prompts/path.mbt`, `prompts/progress.mbt`, `prompts/prompts.mbt`, `prompts/spinner.mbt`, `prompts/stream.mbt`, `prompts/task_log.mbt`, `prompts/tasks.mbt`

## Scope and host dependencies

- `unmbt/clack` declares zero external Mooncakes dependencies and builds solely
  on `moonbitlang/core` and `moonbitlang/core/async`.
- `term/native_stub.c` is original UnMoonBit code adapted from
  `unmbt/moonset/cli/tty_native.c` (same copyright holder, MIT), calling only
  Win32 Console APIs on Windows and POSIX `termios`/`ioctl`/`sigaction` system
  APIs on Linux/macOS; no third-party C library is vendored or statically
  linked.
- `core/theme_minimal.mbt` and `minimal/` take visual inspiration (`?` / `✔` /
  `›`) from `terkelg/prompts` and are implemented from scratch in MoonBit.
- `doc-web/` is a private documentation site (`package.json`, excluded from
  Mooncakes packages via `.moonignore`) not compiled into the `unmbt/clack`
  MoonBit library. Its npm/Bun dependencies retain their own licenses if
  `node_modules` or built site outputs are redistributed.

## Where to find the texts

- **Source checkout & Mooncakes package**: `LICENSE`, `THIRD_PARTY_NOTICES.md`,
  `third_party/clack-MIT.txt`, and `third_party/PROVENANCE.md`.

## License texts

### `bombshell-dev/clack` (`@clack/prompts` v1.9.0 & `@clack/core` v1.6.0)

- Source: https://github.com/bombshell-dev/clack
- Verbatim file: [third_party/clack-MIT.txt](third_party/clack-MIT.txt)

```text
MIT License

MIT License Copyright (c) 2025-Present [Bombshell contributors](https://bomb.sh/team)

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
```
