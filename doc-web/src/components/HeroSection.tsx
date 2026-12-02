import { useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, Copy } from 'lucide-react';
import type { ResolvedTheme } from '../lib/theme';
import type { TerminalScenarioId } from '../lib/terminalScripts';
import { HeroSpiralCanvas } from './HeroSpiralCanvas';
import { XTermDemo } from './XTermDemo';
import { Phrases, delayStyle } from './motion';
import { CLACK_VERSION } from '../lib/version';
import { INSTALL_CMD } from '../lib/site';

interface HeroSectionProps {
  theme: ResolvedTheme;
  onNavigate: (route: string) => void;
}

const WORDMARK_CHARS: Array<{ ch: string; kind: 'ns' | 'slash' | 'pkg' }> = [
  ...'unmbt'.split('').map((ch) => ({ ch, kind: 'ns' as const })),
  { ch: '/', kind: 'slash' },
  ...'clack'.split('').map((ch) => ({ ch, kind: 'pkg' as const })),
];

export function HeroSection({ theme, onNavigate }: HeroSectionProps) {
  const [scenario, setScenario] = useState<TerminalScenarioId>('tour');
  const [copied, setCopied] = useState(false);
  const heroCopyRef = useRef<HTMLDivElement>(null);
  const playgroundRef = useRef<HTMLDivElement>(null);
  const keepOutRefs = useMemo(() => [heroCopyRef, playgroundRef], []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(INSTALL_CMD);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28">
      <HeroSpiralCanvas
        theme={theme}
        anchorRef={heroCopyRef}
        keepOutRefs={keepOutRefs}
        onNavigate={onNavigate}
      />
      <div className="pointer-events-none relative z-20 mx-auto max-w-6xl px-5 sm:px-6">
        <div ref={heroCopyRef} className="pointer-events-auto relative mx-auto max-w-3xl text-center">
          {/* ArtCraft-style soft radial scrim keeping hero copy razor-crisp over the orbital tracks */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-x-16 -inset-y-12 -z-10"
            style={{
              background:
                'radial-gradient(closest-side, color-mix(in srgb, var(--surface-canvas) 82%, transparent), transparent)',
            }}
          />

          <div
            style={delayStyle(0)}
            className="moonset-enter mb-5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-xs font-medium tracking-wide text-slate-500 dark:text-slate-400"
          >
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/[0.06] px-2.5 py-0.5 text-indigo-700 dark:border-indigo-400/25 dark:bg-indigo-400/[0.08] dark:text-indigo-300">
              <span className="moonset-live-dot" aria-hidden="true" />
              v{CLACK_VERSION}
            </span>
            <span>Zero Dependencies</span>
            <span aria-hidden="true" className="hidden sm:inline">
              ·
            </span>
            <span className="hidden sm:inline">Native · JS · Wasm · Wasm-GC</span>
          </div>

          {/* Sculptural Hero Wordmark: flies character-by-character into the right ruler directory on scroll */}
          <div className="relative mx-auto inline-flex items-center justify-center">
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-10 -inset-y-4 rounded-full bg-indigo-500/[0.08] blur-2xl dark:bg-indigo-400/[0.14]"
            />
            <div
              data-doc-hero-title="true"
              aria-label="unmbt/clack"
              className="clack-doc-hero-title moonset-fade-in font-wordmark relative select-text text-[clamp(3rem,6.8vw,5.4rem)] font-bold leading-[1.04] tracking-[-0.045em]"
            >
              {WORDMARK_CHARS.map((item, idx) => (
                <span
                  key={idx}
                  data-doc-title-char={idx}
                  data-accent-char={item.kind === 'pkg' ? 'true' : undefined}
                  aria-hidden="true"
                  className={`clack-doc-title-char ${
                    item.kind === 'pkg'
                      ? 'text-indigo-600 dark:text-indigo-400'
                      : item.kind === 'slash'
                        ? 'mx-[0.03em] font-light text-slate-400/80 dark:text-slate-500/80'
                        : 'text-slate-950 dark:text-white'
                  }`}
                >
                  {item.ch}
                </span>
              ))}
            </div>
          </div>

          <h1
            style={delayStyle(90)}
            className="moonset-enter moonset-cjk-heading font-display mt-5 text-[clamp(1.65rem,3.3vw,2.65rem)] font-bold leading-[1.2] tracking-[-0.03em] text-slate-950 dark:text-white"
          >
            <Phrases text="一脉导轨，" />
            <span className="moonset-hero-gradient">
              <Phrases text="交互成诗，跨端皆通。" />
            </span>
          </h1>

          <p
            style={{ ...delayStyle(160), textWrap: 'pretty' }}
            className="moonset-enter mx-auto mt-5 max-w-2xl text-[0.97rem] leading-relaxed text-slate-600 sm:text-[1.0625rem] dark:text-slate-400"
          >
            零外部依赖的 MoonBit 流式 CLI 交互提示、多步骤向导与自定义 TUI 工具箱。内置{' '}
            <code className="font-mono text-[0.9em] text-slate-800 dark:text-slate-200">ClackTheme</code> 与{' '}
            <code className="font-mono text-[0.9em] text-slate-800 dark:text-slate-200">MinimalTheme</code>{' '}
            双主题——下方终端由真实 MoonBit 编译为 JS（<code className="font-mono text-[0.9em] text-slate-800 dark:text-slate-200">CallbackTerminal</code> +{' '}
            <code className="font-mono text-[0.9em] text-slate-800 dark:text-slate-200">core/async</code>）现场驱动。
          </p>

          <div
            style={delayStyle(220)}
            className="moonset-enter mt-8 flex flex-col items-center justify-center gap-3.5 sm:flex-row"
          >
            <a
              href="#/docs/guide/01-getting-started"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/docs/guide/01-getting-started');
              }}
              className="group inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-slate-950 px-6 text-sm font-medium whitespace-nowrap text-white shadow-[0_8px_24px_-12px_rgba(15,23,42,0.5)] transition-[background-color,transform,box-shadow] duration-200 hover:-translate-y-px hover:bg-slate-800 active:translate-y-0 dark:bg-white dark:text-slate-950 dark:shadow-[0_8px_28px_-12px_rgba(165,180,252,0.45)] dark:hover:bg-slate-200"
            >
              阅读使用指南
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>

            <div className="flex h-11 w-full max-w-full items-center gap-2 rounded-xl border border-slate-900/[0.1] bg-white/80 pr-2 pl-4 font-mono text-xs text-slate-700 backdrop-blur-xs sm:w-auto dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-slate-300">
              <span aria-hidden="true" className="text-slate-400 select-none dark:text-slate-500">
                $
              </span>
              <span className="min-w-0 flex-1 truncate text-left select-all">{INSTALL_CMD}</span>
              <button
                type="button"
                onClick={handleCopy}
                aria-label={copied ? '已复制安装命令' : '复制安装命令'}
                className="relative inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-900/[0.06] hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.08] dark:hover:text-white"
              >
                <Copy
                  className={`absolute h-3.5 w-3.5 transition-all duration-200 ${copied ? 'scale-50 opacity-0' : 'scale-100 opacity-100'}`}
                />
                <Check
                  className={`absolute h-3.5 w-3.5 text-emerald-600 transition-all duration-200 dark:text-emerald-400 ${copied ? 'scale-100 opacity-100' : 'scale-50 opacity-0'}`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Dominant visual focal anchor: live MoonBit-to-JS xterm.js Clack interactive wizard */}
        <div
          id="playground"
          ref={playgroundRef}
          style={delayStyle(320)}
          className="pointer-events-auto moonset-enter-up mx-auto mt-14 max-w-4xl scroll-mt-24"
        >
          <XTermDemo theme={theme} activeScenario={scenario} onSelectScenario={setScenario} />
        </div>
      </div>
    </section>
  );
}
