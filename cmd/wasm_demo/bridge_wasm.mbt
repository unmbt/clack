///|
/// Linear-memory Wasm 1.0 MVP (`--target wasm`) scalar `Int32` UTF-8 bridge.
/// Keeps host interop 100% independent of MoonBit internal heap layout and
/// requires zero WASI or Wasm-GC features.
let wasm_session : Ref[WasmDemoSession?] = Ref(None)

///|
let wasm_in_buf : Array[Byte] = []

///|
let wasm_out_buf : Ref[Bytes] = Ref(b"")

///|
fn store_output(out : String) -> Int32 {
  let encoded = @utf8.encode(out[:])
  wasm_out_buf.val = encoded
  encoded.length()
}

///|
#export_name("wasm_demo_start")
pub fn wasm_demo_start(cols : Int32, rows : Int32, minimal : Int32) -> Int32 {
  wasm_in_buf.clear()
  let s = WasmDemoSession(cols~, rows~, minimal=minimal != 0)
  wasm_session.val = Some(s)
  store_output(s.start())
}

///|
#export_name("wasm_demo_push_byte")
pub fn wasm_demo_push_byte(b : Int32) -> Unit {
  wasm_in_buf.push((b & 0xFF).to_byte())
}

///|
#export_name("wasm_demo_feed")
pub fn wasm_demo_feed() -> Int32 {
  guard wasm_session.val is Some(s) else {
    wasm_in_buf.clear()
    return store_output("")
  }
  if wasm_in_buf.is_empty() {
    return store_output("")
  }
  let chunk = Bytes::from_array(wasm_in_buf[:])
  wasm_in_buf.clear()
  store_output(s.feed(chunk[:]))
}

///|
#export_name("wasm_demo_flush_escape")
pub fn wasm_demo_flush_escape() -> Int32 {
  guard wasm_session.val is Some(s) else { return store_output("") }
  store_output(s.flush_escape())
}

///|
#export_name("wasm_demo_has_pending_escape")
pub fn wasm_demo_has_pending_escape() -> Int32 {
  guard wasm_session.val is Some(s) else { return 0 }
  if s.has_pending_escape() {
    1
  } else {
    0
  }
}

///|
#export_name("wasm_demo_resize")
pub fn wasm_demo_resize(cols : Int32, rows : Int32) -> Int32 {
  guard wasm_session.val is Some(s) else { return store_output("") }
  store_output(s.resize(cols, rows))
}

///|
#export_name("wasm_demo_out_byte")
pub fn wasm_demo_out_byte(idx : Int32) -> Int32 {
  let buf = wasm_out_buf.val
  if idx < 0 || idx >= buf.length() {
    return -1
  }
  buf[idx].to_int()
}

///|
#export_name("wasm_demo_is_done")
pub fn wasm_demo_is_done() -> Int32 {
  guard wasm_session.val is Some(s) else { return 1 }
  if s.is_done() {
    1
  } else {
    0
  }
}
