import {
  cancel_web_demo,
  push_web_input,
  resize_web_demo,
  start_web_demo,
  type WebDemoHandle,
} from '../generated/clack_web_demo.mjs';

export interface ClackSessionOptions {
  onWrite: (chunk: string) => void;
  cols: number;
  rows: number;
  minimal?: boolean;
}

export interface ClackSessionHandle {
  pushInput: (data: string) => void;
  resize: (cols: number, rows: number) => void;
  cancel: () => void;
  isClosed: () => boolean;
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

  return {
    pushInput(data: string) {
      if (closed || !data) return;
      push_web_input(rawHandle, data);
    },
    resize(nextCols: number, nextRows: number) {
      if (closed) return;
      resize_web_demo(
        rawHandle,
        Math.max(24, Math.floor(nextCols)),
        Math.max(8, Math.floor(nextRows)),
      );
    },
    cancel() {
      if (closed) return;
      closed = true;
      try {
        cancel_web_demo(rawHandle);
      } catch {
        // Ignore teardown race if the async wizard has already resolved
      }
    },
    isClosed() {
      return closed;
    },
  };
}
