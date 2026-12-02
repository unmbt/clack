import {
  cancel_web_demo,
  push_web_input,
  resize_web_demo,
  start_component_demo,
  start_web_demo,
  type WebDemoHandle,
} from '../generated/clack_web_demo.mjs';

export interface ClackSessionOptions {
  onWrite: (chunk: string) => void;
  cols: number;
  rows: number;
  minimal?: boolean;
}

export interface ClackComponentDemoOptions extends ClackSessionOptions {
  demoId: string;
  onDone?: () => void;
}

export interface ClackSessionHandle {
  pushInput: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  cancel: () => void;
  isClosed: () => boolean;
}

function wrapHandle(rawHandle: WebDemoHandle, getClosed: () => boolean, markClosed: () => void): ClackSessionHandle {
  return {
    pushInput(data: string) {
      if (getClosed() || !data) return;
      push_web_input(rawHandle, data);
    },
    resize(nextCols: number, nextRows: number) {
      if (getClosed()) return;
      resize_web_demo(
        rawHandle,
        Math.max(24, Math.floor(nextCols)),
        Math.max(8, Math.floor(nextRows)),
      );
    },
    cancel() {
      if (getClosed()) return;
      markClosed();
      try {
        cancel_web_demo(rawHandle);
      } catch {
        // Ignore teardown race if the async session has already resolved
      }
    },
    isClosed() {
      return getClosed();
    },
  };
}

/**
 * Starts a real MoonBit-compiled `unmbt/clack` async wizard session (`CallbackTerminal`
 * + `core/async`) and returns a lifecycle-safe handle for xterm.js integration.
 */
export function startClackSession(options: ClackSessionOptions): ClackSessionHandle {
  let closed = false;
  const cols = Math.max(24, Math.floor(options.cols));
  const rows = Math.max(8, Math.floor(options.rows));
  const minimal = Boolean(options.minimal);

  const rawHandle: WebDemoHandle = start_web_demo(
    (chunk: string) => {
      if (!closed && chunk) {
        options.onWrite(chunk);
      }
    },
    cols,
    rows,
    minimal,
  );

  return wrapHandle(
    rawHandle,
    () => closed,
    () => {
      closed = true;
    },
  );
}

/**
 * Starts a real MoonBit-compiled single-component interactive demo
 * (`cmd/web_demo/demos/<id>.mbt`) bound to xterm.js callbacks.
 */
export function startClackComponentDemo(
  options: ClackComponentDemoOptions,
): ClackSessionHandle {
  let closed = false;
  const cols = Math.max(24, Math.floor(options.cols));
  const rows = Math.max(8, Math.floor(options.rows));
  const minimal = Boolean(options.minimal);

  const rawHandle: WebDemoHandle = start_component_demo(
    options.demoId,
    (chunk: string) => {
      if (!closed && chunk) {
        options.onWrite(chunk);
      }
    },
    () => {
      if (!closed) {
        options.onDone?.();
      }
    },
    cols,
    rows,
    minimal,
  );

  return wrapHandle(
    rawHandle,
    () => closed,
    () => {
      closed = true;
    },
  );
}
