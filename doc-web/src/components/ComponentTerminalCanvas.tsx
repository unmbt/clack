import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import '@xterm/xterm/css/xterm.css';
import '@fontsource/cascadia-mono/latin-400.css';
import '@fontsource/cascadia-mono/latin-700.css';
import '@fontsource/cascadia-mono/symbols2-400.css';
import '@fontsource/cascadia-mono/symbols2-700.css';
import '@fontsource/cascadia-mono/braille-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import type { ResolvedTheme } from '../lib/theme';
import { startClackComponentDemo, type ClackSessionHandle } from '../lib/clackBridge';
import {
  DARK_XTERM_THEME,
  LIGHT_XTERM_THEME,
  TERMINAL_FONT,
  waitForTerminalFont,
} from '../lib/xtermConfig';

export type ComponentDemoStatus = 'running' | 'finished';

export interface ComponentTerminalCanvasProps {
  demoId: string;
  theme: ResolvedTheme;
  minimal: boolean;
  rows: number;
  replayNonce: number;
  onRequestReplay: () => void;
  onStatusChange: (status: ComponentDemoStatus) => void;
}

const NARROW_BREAKPOINT_PX = 520;

export default function ComponentTerminalCanvas({
  demoId,
  theme,
  minimal,
  rows,
  replayNonce,
  onRequestReplay,
  onStatusChange,
}: ComponentTerminalCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const sessionRef = useRef<ClackSessionHandle | null>(null);
  const statusRef = useRef<ComponentDemoStatus>('running');
  const rowsRef = useRef(rows);
  rowsRef.current = rows;

  const callbacksRef = useRef({ onRequestReplay, onStatusChange });
  callbacksRef.current = { onRequestReplay, onStatusChange };
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const [terminalReady, setTerminalReady] = useState(false);

  const setStatus = (next: ComponentDemoStatus) => {
    statusRef.current = next;
    callbacksRef.current.onStatusChange(next);
  };

  useEffect(() => {
    let cancelled = false;
    let term: Terminal | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let dataDisposable: { dispose: () => void } | null = null;
    let resizeDisposable: { dispose: () => void } | null = null;
    let rafId = 0;

    waitForTerminalFont(1500).then(() => {
      rafId = window.requestAnimationFrame(() => {
        const host = containerRef.current;
        if (cancelled || !host) return;

        const isNarrow = host.clientWidth < NARROW_BREAKPOINT_PX;
        const fontSize = isNarrow ? 11.5 : 13.5;

        term = new Terminal({
          fontFamily: TERMINAL_FONT,
          fontSize,
          lineHeight: 1.05,
          letterSpacing: 0,
          cursorBlink: false,
          customGlyphs: true,
          convertEol: true,
          scrollback: 200,
          rows: rowsRef.current,
          theme: themeRef.current === 'dark' ? DARK_XTERM_THEME : LIGHT_XTERM_THEME,
        });
        const fitAddon = new FitAddon();
        term.loadAddon(fitAddon);
        term.open(host);

        try {
          const webglAddon = new WebglAddon();
          webglAddon.onContextLoss(() => {
            webglAddon.dispose();
          });
          term.loadAddon(webglAddon);
          term.clearTextureAtlas();
        } catch {
          // Gracefully fall back to DOM renderer when WebGL is unavailable
        }

        let lastWidth = -1;
        const applyLayout = (force = false) => {
          if (cancelled || !term) return;
          const width = host.clientWidth;
          if (!force && width === lastWidth) return;
          lastWidth = width;
          const nextFont = width < NARROW_BREAKPOINT_PX ? 11.5 : 13.5;
          if (term.options.fontSize !== nextFont) {
            term.options.fontSize = nextFont;
          }
          try {
            const dims = fitAddon.proposeDimensions();
            const cols = dims && Number.isFinite(dims.cols) ? Math.max(28, dims.cols) : term.cols;
            if (cols !== term.cols || rowsRef.current !== term.rows) {
              term.resize(cols, rowsRef.current);
            }
          } catch {
            // Ignore transient layout measurements
          }
        };

        if (document.fonts?.ready) {
          document.fonts.ready
            .then(() => {
              if (cancelled || !term) return;
              term.clearTextureAtlas();
              applyLayout(true);
            })
            .catch(() => undefined);
        }

        window.requestAnimationFrame(() => applyLayout(true));
        resizeObserver = new ResizeObserver(() => applyLayout());
        resizeObserver.observe(host);

        resizeDisposable = term.onResize(({ cols, rows: nextRows }) => {
          sessionRef.current?.resize(cols, nextRows);
        });

        dataDisposable = term.onData((data) => {
          if (statusRef.current === 'finished') {
            if (data === '\r' || data === ' ' || data === 'r' || data === 'R') {
              callbacksRef.current.onRequestReplay();
            }
            return;
          }
          sessionRef.current?.pushInput(data);
        });

        termRef.current = term;
        setTerminalReady(true);
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(rafId);
      sessionRef.current?.cancel();
      sessionRef.current = null;
      dataDisposable?.dispose();
      resizeDisposable?.dispose();
      resizeObserver?.disconnect();
      term?.dispose();
      termRef.current = null;
      setTerminalReady(false);
    };
  }, []);

  // Resize rows cleanly if demoId changes to a component with a different height
  useEffect(() => {
    const term = termRef.current;
    if (!term || !terminalReady) return;
    if (term.rows !== rows) {
      term.resize(term.cols, rows);
    }
  }, [rows, terminalReady]);

  // Keep xterm color scheme in sync with site light/dark theme
  useLayoutEffect(() => {
    const term = termRef.current;
    if (!term || !terminalReady) return;
    term.options.theme = theme === 'dark' ? DARK_XTERM_THEME : LIGHT_XTERM_THEME;
    term.clearTextureAtlas();
  }, [theme, terminalReady]);

  // Run the real MoonBit component demo inside xterm.js
  useEffect(() => {
    const term = termRef.current;
    if (!term || !terminalReady) return;

    sessionRef.current?.cancel();
    sessionRef.current = null;
    term.reset();
    setStatus('running');

    let disposed = false;
    const session = startClackComponentDemo({
      demoId,
      onWrite: (chunk) => {
        if (!disposed) term.write(chunk);
      },
      onDone: () => {
        if (!disposed) setStatus('finished');
      },
      cols: term.cols,
      rows: term.rows,
      minimal,
    });
    sessionRef.current = session;

    return () => {
      disposed = true;
      session.cancel();
      if (sessionRef.current === session) sessionRef.current = null;
    };
  }, [demoId, minimal, replayNonce, terminalReady]);

  return (
    <div
      ref={containerRef}
      data-component-terminal-ready={terminalReady ? 'true' : 'false'}
      onClick={() => termRef.current?.focus()}
      className={`w-full cursor-text transition-opacity duration-300 ${
        terminalReady ? 'opacity-100' : 'opacity-0'
      }`}
    />
  );
}
