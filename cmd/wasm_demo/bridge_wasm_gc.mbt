///|
/// Wasm-GC (`--target wasm-gc` with `use-js-builtin-string: true`) zero-copy
/// direct JS `String` bridge. Instantiate in browsers / Node 22+ with:
/// `WebAssembly.instantiateStreaming(fetch(url), {}, { builtins: ["js-string"], importedStringConstants: "_" })`.
let wasm_gc_session : Ref[WasmDemoSession?] = Ref(None)

///|
#export_name("wasm_demo_start")
pub fn wasm_demo_start(cols : Int32, rows : Int32, minimal : Bool) -> String {
  let s = WasmDemoSession(cols~, rows~, minimal~)
  wasm_gc_session.val = Some(s)
  s.start()
}

///|
#export_name("wasm_demo_feed")
pub fn wasm_demo_feed(data : String) -> String {
  guard wasm_gc_session.val is Some(s) else { return "" }
  s.feed_text(data[:])
}

///|
#export_name("wasm_demo_flush_escape")
pub fn wasm_demo_flush_escape() -> String {
  guard wasm_gc_session.val is Some(s) else { return "" }
  s.flush_escape()
}

///|
#export_name("wasm_demo_has_pending_escape")
pub fn wasm_demo_has_pending_escape() -> Bool {
  guard wasm_gc_session.val is Some(s) else { return false }
  s.has_pending_escape()
}

///|
#export_name("wasm_demo_resize")
pub fn wasm_demo_resize(cols : Int32, rows : Int32) -> String {
  guard wasm_gc_session.val is Some(s) else { return "" }
  s.resize(cols, rows)
}

///|
#export_name("wasm_demo_is_done")
pub fn wasm_demo_is_done() -> Bool {
  guard wasm_gc_session.val is Some(s) else { return true }
  s.is_done()
}
