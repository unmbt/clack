/**
 * Type declarations for the MoonBit-compiled JS ES Module generated from
 * `cmd/web_demo` (`moon build cmd/web_demo --target js --release`).
 */
export type WebDemoHandle = object;

export declare function start_web_demo(
  on_write: (chunk: string) => void,
  cols: number,
  rows: number,
  minimal: boolean,
): WebDemoHandle;

export declare function start_component_demo(
  demo_id: string,
  on_write: (chunk: string) => void,
  on_done: () => void,
  cols: number,
  rows: number,
  minimal: boolean,
): WebDemoHandle;

export declare function push_web_input(handle: WebDemoHandle, data: string): void;

export declare function resize_web_demo(
  handle: WebDemoHandle,
  cols: number,
  rows: number,
): void;

export declare function cancel_web_demo(handle: WebDemoHandle): void;
