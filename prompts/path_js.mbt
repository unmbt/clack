///|
extern "js" fn js_fs_exists_async(
  p : String,
  _signal : @js_async.AbortSignal,
) -> @js_async.Promise[Bool] =
  #| async (p, _signal) => {
  #|   try {
  #|     const hasNodeRuntime =
  #|       (typeof process !== "undefined" && !!process.versions) ||
  #|       typeof Deno !== "undefined";
  #|     if (!hasNodeRuntime) return false;
  #|     const modName = "node:" + "fs/promises";
  #|     const fs = await import(modName);
  #|     await fs.access(p);
  #|     return true;
  #|   } catch (_) {
  #|     return false;
  #|   }
  #| }

///|
extern "js" fn js_fs_is_dir_async(
  p : String,
  _signal : @js_async.AbortSignal,
) -> @js_async.Promise[Bool] =
  #| async (p, _signal) => {
  #|   try {
  #|     const hasNodeRuntime =
  #|       (typeof process !== "undefined" && !!process.versions) ||
  #|       typeof Deno !== "undefined";
  #|     if (!hasNodeRuntime) return false;
  #|     const modName = "node:" + "fs/promises";
  #|     const fs = await import(modName);
  #|     const st = await fs.lstat(p);
  #|     return !!(st && st.isDirectory());
  #|   } catch (_) {
  #|     return false;
  #|   }
  #| }

///|
extern "js" fn js_fs_list_dir_async(
  dir : String,
  _signal : @js_async.AbortSignal,
) -> @js_async.Promise[FixedArray[String]] =
  #| async (dir, _signal) => {
  #|   try {
  #|     const hasNodeRuntime =
  #|       (typeof process !== "undefined" && !!process.versions) ||
  #|       typeof Deno !== "undefined";
  #|     if (!hasNodeRuntime) return [];
  #|     const modName = "node:" + "fs/promises";
  #|     const fs = await import(modName);
  #|     const entries = await fs.readdir(dir, { withFileTypes: true });
  #|     entries.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  #|     const out = [];
  #|     for (const entry of entries) {
  #|       out.push((entry.isDirectory() ? "D:" : "F:") + entry.name);
  #|     }
  #|     return out;
  #|   } catch (_) {
  #|     return [];
  #|   }
  #| }

///|
async fn platform_exists(p : String) -> Bool {
  @js_async.run_promise(fn(signal) { js_fs_exists_async(p, signal) }) catch {
    _ => false
  }
}

///|
async fn platform_is_dir(p : String) -> Bool {
  @js_async.run_promise(fn(signal) { js_fs_is_dir_async(p, signal) }) catch {
    _ => false
  }
}

///|
async fn platform_list_dir(dir : String) -> Array[PathEntry] {
  let raw : FixedArray[String] = @js_async.run_promise(fn(signal) {
    js_fs_list_dir_async(dir, signal)
  }) catch {
    _ => []
  }
  let out : Array[PathEntry] = []
  for item in raw {
    if item.has_prefix("D:") {
      out.push(PathEntry(path_join(dir, item[2:].to_owned()), true))
    } else if item.has_prefix("F:") {
      out.push(PathEntry(path_join(dir, item[2:].to_owned()), false))
    }
  }
  out
}
