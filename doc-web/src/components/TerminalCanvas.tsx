import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import { WebglAddon } from '@xterm/addon-webgl';
import '@xterm/xterm/css/xterm.css';
// Self-hosted terminal fonts bundled into the lazy xterm chunk (matching cmd/web_demo/index.html)
import '@fontsource/cascadia-mono/latin-400.css';
import '@fontsource/cascadia-mono/latin-700.css';
import '@fontsource/cascadia-mono/symbols2-400.css';
import '@fontsource/cascadia-mono/symbols2-700.css';
import '@fontsource/cascadia-mono/braille-400.css';
import '@fontsource/jetbrains-mono/latin-400.css';
import '@fontsource/jetbrains-mono/latin-700.css';
import type { ResolvedTheme } from '../lib/theme';
import { startClackSession, type ClackSessionHandle } from '../lib/clackBridge';
import {
  getScenarioById,
  isDemoFinishedChunk,
  type TerminalScenarioId,
} from '../lib/terminalScripts';
import {
  DARK_XTERM_THEME,
  LIGHT_XTERM_THEME,
  TERMINAL_FONT,
  waitForTerminalFont,
} from '../lib/xtermConfig';

export type TerminalStatus = 'playing' | 'interactive' | 'finished';

export interface TerminalCanvasProps {
  theme: ResolvedTheme;
  activeScenario: TerminalScenarioId;
  replayNonce: number;
  onRequestReplay: () => void;
  onStatusChange: (status: TerminalStatus) => void;
}

export const TERMINAL_LAYOUT = {
  wide: { rows: 22, fontSize: 14 },
  narrow: { rows: 26, fontSize: 11.5 },
  narrowBreakpointPx: 560,
  lineHeight: 1.0,
} as const;

export default function TerminalCanvas({
  theme,
  activeScenario,
  replayNonce,
  onRequestReplay,
  onStatusChange,
}: TerminalCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const termRef = useRef<Terminal | null>(null);
  const sessionRef = useRef<ClackSessionHandle | null>(null);
  const autoPlayCancelRef = useRef<(() => void) | null>(null);
  const statusRef = useRef<TerminalStatus>('interactive');

  const callbacksRef = useRef({ onRequestReplay, onStatusChange });
  callbacksRef.current = { onRequestReplay, onStatusChange };
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const [terminalReady, setTerminalReady] = useState(false);
  const scenario = getScenarioById(activeScenario);

  const setStatus = (next: TerminalStatus) => {
    statusRef.current = next;
    callbacksRef.current.onStatusChange(next);
  };

  // Initialize xterm.js once the mono font is available so box-drawing glyphs align cleanly.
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

        const narrow = host.clientWidth < TERMINAL_LAYOUT.narrowBreakpointPx;
        const layout = narrow ? TERMINAL_LAYOUT.narrow : TERMINAL_LAYOUT.wide;

        term = new Terminal({
          fontFamily: TERMINAL_FONT,
          fontSize: layout.fontSize,
          lineHeight: TERMINAL_LAYOUT.lineHeight,
          letterSpacing: 0,
          cursorBlink: false,
          customGlyphs: true,
          convertEol: true,
          scrollback: 300,
          rows: layout.rows,
          theme: themeRef.current === 'dark' ? DARK_XTERM_THEME : LIGHT_XTERM_THEME,
        });
        const fitAddon = new FitAddon();
        term.loadAddon(fitAddon);
        term.open(host);

        // Enable WebGL renderer for crisp custom box-drawing glyphs (matching cmd/web_demo/index.html)
        try {
          const webglAddon = new WebglAddon();
          webglAddon.onContextLoss(() => {
            webglAddon.dispose();
          });
          term.loadAddon(webglAddon);
          term.clearTextureAtlas();
        } catch {
          // Gracefully fall back to DOM renderer if WebGL is unavailable
        }

        if (document.fonts?.ready) {
          document.fonts.ready
            .then(() => {
              if (cancelled || !term) return;
              term.clearTextureAtlas();
              applyLayout(true);
            })
            .catch(() => undefined);
        }

        let lastWidth = -1;
        const applyLayout = (force = false) => {
          if (cancelled || !term) return;
          const width = host.clientWidth;
          if (!force && width === lastWidth) return;
          lastWidth = width;
          const isNarrow = width < TERMINAL_LAYOUT.narrowBreakpointPx;
          const next = isNarrow ? TERMINAL_LAYOUT.narrow : TERMINAL_LAYOUT.wide;
          if (term.options.fontSize !== next.fontSize) {
            term.options.fontSize = next.fontSize;
          }
          try {
            const dims = fitAddon.proposeDimensions();
            const cols = dims && Number.isFinite(dims.cols) ? Math.max(24, dims.cols) : term.cols;
            if (cols !== term.cols || next.rows !== term.rows) {
              term.resize(cols, next.rows);
            }
          } catch {
            // Ignore measurements taken before layout settles
          }
        };

        window.requestAnimationFrame(() => applyLayout());
        resizeObserver = new ResizeObserver(() => applyLayout());
        resizeObserver.observe(host);

        resizeDisposable = term.onResize(({ cols, rows }) => {
          sessionRef.current?.resize(cols, rows);
        });

        dataDisposable = term.onData((data) => {
          // Pressing Enter / r after the wizard finishes conveniently restarts the session
          if (statusRef.current === 'finished') {
            if (data === '\r' || data === ' ' || data === 'r' || data === 'R') {
              callbacksRef.current.onRequestReplay();
            }
            return;
          }

          // Any keypress during auto-tour immediately hands live control to the user
          if (statusRef.current === 'playing') {
            autoPlayCancelRef.current?.();
            autoPlayCancelRef.current = null;
            setStatus('interactive');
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
      autoPlayCancelRef.current?.();
      autoPlayCancelRef.current = null;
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

  // Sync palette before paint so View Transitions capture the new terminal theme
  useLayoutEffect(() => {
    const term = termRef.current;
    if (!term || !terminalReady) return;
    term.options.theme = theme === 'dark' ? DARK_XTERM_THEME : LIGHT_XTERM_THEME;
    term.clearTextureAtlas();
  }, [theme, terminalReady]);

  // Launch a real MoonBit `unmbt/clack` session for the selected scenario
  useEffect(() => {
    const term = termRef.current;
    if (!term || !terminalReady) return;

    autoPlayCancelRef.current?.();
    autoPlayCancelRef.current = null;
    sessionRef.current?.cancel();
    sessionRef.current = null;

    term.reset();

    let disposed = false;
    const timers: number[] = [];

    const cancelAutoPlay = () => {
      for (const id of timers) window.clearTimeout(id);
      timers.length = 0;
    };

    const session = startClackSession({
      onWrite: (chunk) => {
        if (disposed) return;
        term.write(chunk);
        if (isDemoFinishedChunk(chunk)) {
          cancelAutoPlay();
          setStatus('finished');
        }
      },
      cols: term.cols,
      rows: term.rows,
      minimal: scenario.minimal,
    });
    sessionRef.current = session;

    const reduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!scenario.autoSteps || scenario.autoSteps.length === 0 || reduced) {
      setStatus('interactive');
      return () => {
        disposed = true;
        cancelAutoPlay();
        session.cancel();
        if (sessionRef.current === session) sessionRef.current = null;
      };
    }

    setStatus('playing');
    let autoCancelled = false;
    autoPlayCancelRef.current = () => {
      autoCancelled = true;
      cancelAutoPlay();
    };

    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timers.push(window.setTimeout(resolve, ms));
      });

    (async () => {
      for (const step of scenario.autoSteps!) {
        if (disposed || autoCancelled || session.isClosed()) return;
        await wait(step.delayMs);
        if (disposed || autoCancelled || session.isClosed()) return;
        if (step.typewriter) {
          const charDelay = step.charDelayMs ?? 65;
          for (const ch of Array.from(step.data)) {
            if (disposed || autoCancelled || session.isClosed()) return;
            session.pushInput(ch);
            await wait(charDelay);
          }
        } else {
          session.pushInput(step.data);
        }
      }
    })();

    return () => {
      disposed = true;
      autoCancelled = true;
      cancelAutoPlay();
      session.cancel();
      if (sessionRef.current === session) sessionRef.current = null;
    };
  }, [scenario, replayNonce, terminalReady]);

  return (
    <div
      ref={containerRef}
      data-terminal-ready={terminalReady ? 'true' : 'false'}
      onClick={() => termRef.current?.focus()}
      className={`w-full cursor-text transition-opacity duration-500 ${terminalReady ? 'opacity-100' : 'opacity-0'}`}
    />
  );
}
