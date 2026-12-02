import {
  Suspense,
  lazy,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from 'react';
import { Check, ChevronDown, Code2, Copy, ExternalLink, RotateCcw } from 'lucide-react';
import { getComponentDemoById } from '../lib/componentDemos';
import { getCachedDemoSource, loadDemoSource } from '../lib/componentDemoSources';
import { highlightCodeLines } from '../lib/highlight';
import { REPO_BLOB_BASE } from '../lib/site';
import type { ResolvedTheme } from '../lib/theme';
import type { ComponentDemoStatus } from './ComponentTerminalCanvas';

const ComponentTerminalCanvas = lazy(() => import('./ComponentTerminalCanvas'));

interface ComponentDemoCardProps {
  demoId: string;
  theme: ResolvedTheme;
  docRepoPath?: string;
}

function DemoTerminalSkeleton({ rows }: { rows: number }) {
  const heightPx = Math.max(170, Math.round(rows * 17.5));
  return (
    <div aria-hidden="true" style={{ minHeight: `${heightPx}px` }} className="space-y-2.5 pt-2">
      <div className="h-3 w-44 rounded bg-slate-900/[0.06] dark:bg-white/[0.06]" />
      <div className="h-3 w-72 max-w-full rounded bg-slate-900/[0.045] dark:bg-white/[0.045]" />
      <div className="h-3 w-56 max-w-full rounded bg-slate-900/[0.045] dark:bg-white/[0.045]" />
    </div>
  );
}

/**
 * Interactive UI-library-style demo card for component documentation pages:
 * - Shows a live MoonBit-driven xterm.js preview by default
 * - Lets readers toggle between Clack & Minimal themes and replay at any time
 * - Smoothly expands/collapses the exact compiled MoonBit source code on click
 *   without unmounting or resetting the running terminal session
 * - Links directly to both the GitHub demo source and the original GitHub doc
 */
export function ComponentDemoCard({ demoId, theme, docRepoPath }: ComponentDemoCardProps) {
  const spec = getComponentDemoById(demoId);
  const [minimal, setMinimal] = useState(false);
  const [replayNonce, setReplayNonce] = useState(0);
  const [status, setStatus] = useState<ComponentDemoStatus>('running');
  const [codeExpanded, setCodeExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [source, setSource] = useState<string>(() =>
    spec ? (getCachedDemoSource(spec.sourcePath) ?? '') : '',
  );

  // Load the real MoonBit source file once expanded (or when copying)
  useEffect(() => {
    if (!spec) return;
    const cached = getCachedDemoSource(spec.sourcePath);
    if (cached !== undefined) {
      setSource(cached);
      return;
    }
    if (!codeExpanded) return;
    let alive = true;
    loadDemoSource(spec.sourcePath).then((loaded) => {
      if (alive) setSource(loaded);
    });
    return () => {
      alive = false;
    };
  }, [spec, codeExpanded]);

  const highlighted = useMemo(
    () => (source ? highlightCodeLines(source, 'moonbit') : null),
    [source],
  );

  if (!spec) return null;

  const sourceGitHubUrl = `${REPO_BLOB_BASE}/${spec.sourcePath}`;
  const docGitHubUrl = `${REPO_BLOB_BASE}/${docRepoPath ?? spec.docPath}`;
  const minHeightPx = Math.max(176, Math.round(spec.rows * 17.5 + 18));

  const handleCopy = async () => {
    try {
      const codeToCopy = source || (await loadDemoSource(spec.sourcePath));
      if (!codeToCopy) return;
      if (!source) setSource(codeToCopy);
      await navigator.clipboard.writeText(codeToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      setCopied(false);
    }
  };

  const statusText =
    status === 'finished'
      ? '演示结束 · Enter 或点重播再试'
      : spec.mode === 'interactive'
        ? '实时可交互'
        : spec.mode === 'async'
          ? '动画运行中'
          : '实时渲染';

  return (
    <div
      data-testid="component-demo-card"
      data-demo-id={spec.id}
      className="not-prose my-6 overflow-hidden rounded-2xl border border-slate-900/[0.09] bg-[#F7F8FC] shadow-[0_18px_46px_-28px_rgba(15,23,42,0.18)] transition-colors dark:border-white/[0.1] dark:bg-[#0D0F17] dark:shadow-[0_24px_60px_-32px_rgba(0,0,0,0.75)]"
    >
      {/* Top chrome: status + Clack/Minimal switcher + replay */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-900/[0.07] bg-white/80 px-4 py-2.5 dark:border-white/[0.07] dark:bg-[#121521]/90">
        <div className="flex min-w-0 items-center gap-2.5">
          <div aria-hidden="true" className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
            <span className="h-2.5 w-2.5 rounded-full bg-slate-300 dark:bg-slate-700" />
          </div>
          <span className="truncate font-mono text-xs font-medium text-slate-700 dark:text-slate-200">
            {spec.title}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-900/[0.07] bg-slate-900/[0.03] px-2 py-0.5 text-[11px] text-slate-500 dark:border-white/[0.08] dark:bg-white/[0.04] dark:text-slate-400">
            {status === 'running' && (
              <span className="moonset-live-dot" aria-hidden="true" />
            )}
            <span>{statusText}</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <div
            role="group"
            aria-label="切换终端主题风格"
            className="flex items-center gap-0.5 rounded-lg bg-slate-900/[0.045] p-0.5 dark:bg-white/[0.05]"
          >
            <button
              type="button"
              onClick={() => setMinimal(false)}
              aria-pressed={!minimal}
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-medium transition-[color,background-color,box-shadow] ${
                !minimal
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-[#1E2235] dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Clack
            </button>
            <button
              type="button"
              onClick={() => setMinimal(true)}
              aria-pressed={minimal}
              className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-medium transition-[color,background-color,box-shadow] ${
                minimal
                  ? 'bg-white text-slate-950 shadow-xs dark:bg-[#1E2235] dark:text-white'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white'
              }`}
            >
              Minimal
            </button>
          </div>

          <button
            type="button"
            onClick={() => setReplayNonce((n) => n + 1)}
            aria-label="重新运行演示"
            title="重新运行"
            className="group inline-flex h-7 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-slate-500 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.07] dark:hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5 transition-transform duration-500 group-hover:-rotate-180" />
            <span className="hidden sm:inline">重播</span>
          </button>
        </div>
      </div>

      {/* Live xterm.js preview (always mounted so expanding code never resets session state) */}
      <div
        style={{ minHeight: `${minHeightPx}px` }}
        className="moonset-xterm px-3 py-3 sm:px-4"
      >
        <Suspense fallback={<DemoTerminalSkeleton rows={spec.rows} />}>
          <ComponentTerminalCanvas
            demoId={spec.id}
            theme={theme}
            minimal={minimal}
            rows={spec.rows}
            replayNonce={replayNonce}
            onRequestReplay={() => setReplayNonce((n) => n + 1)}
            onStatusChange={setStatus}
          />
        </Suspense>
      </div>

      {/* Key hint + action bar (copy / expand code / GitHub links) */}
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-slate-900/[0.07] bg-white/70 px-4 py-2 text-xs text-slate-500 dark:border-white/[0.07] dark:bg-[#10121C]/85 dark:text-slate-400">
        <span className="min-w-0 flex-1 text-[11.5px] leading-snug text-slate-500 dark:text-slate-400">
          {spec.hint}
        </span>

        <div className="flex shrink-0 flex-wrap items-center gap-1.5">
          <a
            href={docGitHubUrl}
            target="_blank"
            rel="noreferrer"
            title="在 GitHub 查看本组件原始 Markdown 文档"
            className="moonset-demo-link inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-slate-500 no-underline transition-colors hover:bg-slate-900/[0.05] hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            <span>GitHub 原文档</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>

          <a
            href={sourceGitHubUrl}
            target="_blank"
            rel="noreferrer"
            title={`在 GitHub 查看演示源码 ${spec.sourcePath}`}
            className="moonset-demo-link hidden items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-slate-500 no-underline transition-colors hover:bg-slate-900/[0.05] hover:text-slate-950 sm:inline-flex dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            <span>演示源码</span>
            <ExternalLink className="h-3 w-3 opacity-70" />
          </a>

          <button
            type="button"
            onClick={handleCopy}
            aria-label={copied ? '已复制演示代码' : '复制演示代码'}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11.5px] text-slate-500 transition-colors hover:bg-slate-900/[0.05] hover:text-slate-950 dark:text-slate-400 dark:hover:bg-white/[0.06] dark:hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                <span>已复制</span>
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" />
                <span>复制</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => setCodeExpanded((open) => !open)}
            aria-expanded={codeExpanded}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
              codeExpanded
                ? 'border-indigo-500/30 bg-indigo-500/[0.09] text-indigo-700 dark:border-indigo-400/30 dark:bg-indigo-400/[0.12] dark:text-indigo-300'
                : 'border-slate-900/[0.1] bg-white/90 text-slate-700 hover:border-slate-900/[0.18] hover:text-slate-950 dark:border-white/[0.1] dark:bg-white/[0.04] dark:text-slate-200 dark:hover:border-white/[0.2] dark:hover:text-white'
            }`}
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{codeExpanded ? '收起代码' : '展开代码'}</span>
            <ChevronDown
              className={`h-3 w-3 transition-transform duration-200 ${
                codeExpanded ? 'rotate-180' : 'rotate-0'
              }`}
            />
          </button>
        </div>
      </div>

      {/* Expandable real MoonBit source code drawer */}
      <div
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-[cubic-bezier(0.22,0.8,0.24,1)] ${
          codeExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
        inert={!codeExpanded}
      >
        <div className="overflow-hidden">
          <div className="border-t border-slate-900/[0.07] bg-[#F2F4FA] dark:border-white/[0.07] dark:bg-[#090B12]">
            <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-4 py-1.5 text-[11px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
              <a
                href={sourceGitHubUrl}
                target="_blank"
                rel="noreferrer"
                className="moonset-demo-link inline-flex items-center gap-1 font-mono text-[11px] text-slate-500 no-underline transition-colors hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-300"
              >
                <span>{spec.sourcePath}</span>
                <ExternalLink className="h-3 w-3 opacity-65" />
              </a>
              <span className="font-mono text-[10.5px] opacity-75">moonbit · 实时编译运行</span>
            </div>

            {highlighted ? (
              <pre className="m-0 overflow-x-auto p-4 font-mono text-[12.5px] leading-[1.68] text-slate-800 dark:text-slate-200">
                <code className="block">
                  {highlighted.lines.map((line, lineIndex) => (
                    <span key={lineIndex} className="block min-h-[1.68em]">
                      {line.length === 0
                        ? '\n'
                        : line.map((token, tokenIndex) => {
                            const hasThemeColor = Boolean(token.lightColor || token.darkColor);
                            if (
                              !hasThemeColor &&
                              !token.italic &&
                              !token.bold &&
                              !token.underline
                            ) {
                              return <span key={tokenIndex}>{token.content}</span>;
                            }
                            const tokenStyle = hasThemeColor
                              ? ({
                                  ...(token.lightColor ? { '--shiki-light': token.lightColor } : {}),
                                  ...(token.darkColor ? { '--shiki-dark': token.darkColor } : {}),
                                } as CSSProperties)
                              : undefined;
                            const tokenClasses = [
                              hasThemeColor ? 'moonset-shiki-token' : '',
                              token.italic ? 'italic' : '',
                              token.bold ? 'font-semibold' : '',
                              token.underline ? 'underline' : '',
                            ]
                              .filter(Boolean)
                              .join(' ');
                            return (
                              <span key={tokenIndex} className={tokenClasses} style={tokenStyle}>
                                {token.content}
                              </span>
                            );
                          })}
                    </span>
                  ))}
                </code>
              </pre>
            ) : (
              <div className="p-4 font-mono text-xs text-slate-400">正在加载源码…</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
