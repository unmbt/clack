import { useState } from 'react';
import { Phrases, Reveal } from './motion';

interface FlowNode {
  id: string;
  label: string;
  sublabel: string;
  note: string;
}

const INPUT_NODES: FlowNode[] = [
  {
    id: 'ansi',
    label: 'unmbt/clack/ansi',
    sublabel: 'SGR · 宽字符 · ANSI 折行',
    note: 'Layer 0 纯函数零 I/O：颜色探测、Styler 着色、CJK/Emoji 显示宽度计算与 ANSI 安全折行，支持包括 wasm-gc 在内的全 4 目标。',
  },
  {
    id: 'core',
    label: 'unmbt/clack/core',
    sublabel: '状态机 · 主题 · DiffRenderer',
    note: 'Layer 1 无头内核：KeyDecoder、全部交互 Model、Clack/Minimal 主题、行内差分渲染与纯同步 InlineDriver，零 I/O 可单测。',
  },
  {
    id: 'term',
    label: 'unmbt/clack/term',
    sublabel: 'Win32 · POSIX · JS · WASI',
    note: 'Layer 2 终端抽象：统一 Terminal trait，内置原生 TTY、Node/Deno/Bun、VirtualTerminal 测试替身与浏览器 CallbackTerminal。',
  },
  {
    id: 'session',
    label: 'Session & Theme',
    sublabel: '双主题 · CI / ACCESSIBLE',
    note: '不可变 Session 统一管理终端、主题、颜色等级、导轨开关与无障碍模式，无需全局变量即可并发或隔离测试。',
  },
];

const OUTPUT_NODES: FlowNode[] = [
  {
    id: 'prompts',
    label: 'prompts & minimal',
    sublabel: '20 款内置组件与异步反馈',
    note: '提供 text、select、multiselect、path、date、Spinner、Progress、tasks、TaskLog、StreamLog 等全套命令式 API 与极简入口。',
  },
  {
    id: 'flow',
    label: 'unmbt/clack/flow',
    sublabel: 'run_wizard 与 StepBack',
    note: '声明式多步骤向导编排引擎，自动维护不可变历史状态栈、when 条件跳过与 Shift+Tab / Esc 步进回退。',
  },
  {
    id: 'custom-ui',
    label: 'Custom TUI',
    sublabel: 'CustomLines · on_background',
    note: '通过 PromptAdapter、无框 BodyView::CustomLines 与非阻塞后台异步刷新，轻松构建如 moon-taze 的复杂双视图交互界面。',
  },
  {
    id: 'targets',
    label: '4 Compilation Targets',
    sublabel: 'Native · JS · Wasm · Wasm-GC',
    note: '零外部第三方依赖，一等支持 native/js/wasm，纯无头内核（ansi + core）额外兼容纯同步 wasm-gc 浏览器驱动。',
  },
];

const ROW_Y = [32, 96, 164, 228];
const CORE = { x: 110, y: 130 };

function inputPath(y: number) {
  return `M 0 ${y} C 62 ${y}, 68 ${CORE.y}, ${CORE.x} ${CORE.y}`;
}

function outputPath(y: number) {
  return `M ${CORE.x} ${CORE.y} C 152 ${CORE.y}, 158 ${y}, 220 ${y}`;
}

interface NodeButtonProps {
  node: FlowNode;
  selected: boolean;
  side: 'input' | 'output';
  onFocusNode: (id: string) => void;
}

function NodeButton({ node, selected, side, onFocusNode }: NodeButtonProps) {
  return (
    <button
      type="button"
      onMouseEnter={() => onFocusNode(node.id)}
      onFocus={() => onFocusNode(node.id)}
      onClick={() => onFocusNode(node.id)}
      aria-pressed={selected}
      className={`group flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left transition-[border-color,background-color,box-shadow,transform] duration-300 ${
        selected
          ? `border-indigo-500/45 bg-white shadow-[0_10px_30px_-18px_rgba(79,70,229,0.45)] dark:border-indigo-400/45 dark:bg-[#141726] ${
              side === 'input' ? 'lg:translate-x-1' : 'lg:-translate-x-1'
            }`
          : 'border-slate-900/[0.07] bg-white/60 hover:border-slate-900/[0.15] dark:border-white/[0.07] dark:bg-white/[0.02] dark:hover:border-white/[0.15]'
      }`}
    >
      <div>
        <div className="font-mono text-xs font-medium text-slate-950 dark:text-white">{node.label}</div>
        <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{node.sublabel}</div>
      </div>
      <span
        aria-hidden="true"
        className={`relative h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
          selected
            ? side === 'input'
              ? 'bg-indigo-600 dark:bg-indigo-400'
              : 'bg-amber-500 dark:bg-amber-400'
            : 'bg-slate-300 dark:bg-slate-700'
        }`}
      >
        {selected && (
          <span
            className={`absolute inset-0 animate-ping rounded-full ${
              side === 'input' ? 'bg-indigo-500/60' : 'bg-amber-500/60'
            }`}
          />
        )}
      </span>
    </button>
  );
}

export function EcosystemFlowSection() {
  const [focusedId, setFocusedId] = useState<string>('core');

  const activeNode =
    [...INPUT_NODES, ...OUTPUT_NODES].find((n) => n.id === focusedId) ?? INPUT_NODES[1];

  return (
    <section
      id="architecture-flow"
      className="relative scroll-mt-20 border-t border-slate-900/[0.06] py-24 sm:py-32 dark:border-white/[0.06]"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Reveal className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400">
            状态机与终端驱动完全正交
          </p>
          <h2 className="moonset-cjk-heading font-display mt-3 text-[clamp(1.85rem,3.2vw,2.65rem)] font-bold leading-[1.15] tracking-[-0.025em] text-slate-950 dark:text-white">
            <Phrases text="一套无头纯内核，贯通原生与浏览器。" />
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-slate-600 sm:text-base dark:text-slate-400">
            底层 <code className="font-mono text-xs text-slate-800 dark:text-slate-200">ansi</code> 与{' '}
            <code className="font-mono text-xs text-slate-800 dark:text-slate-200">core</code> 零 I/O 纯函数构建，上层通过{' '}
            <code className="font-mono text-xs text-slate-800 dark:text-slate-200">term</code> 无缝对接原生 TTY、虚拟测试终端与浏览器{' '}
            <code className="font-mono text-xs text-slate-800 dark:text-slate-200">xterm.js</code>。
          </p>
        </Reveal>

        <Reveal
          delay={120}
          className="relative mt-14 grid grid-cols-1 items-center gap-6 lg:grid-cols-[1fr_220px_1fr] lg:gap-0"
        >
          <div className="space-y-3">
            {INPUT_NODES.map((node) => (
              <NodeButton
                key={node.id}
                node={node}
                side="input"
                selected={focusedId === node.id}
                onFocusNode={setFocusedId}
              />
            ))}
          </div>

          {/* Center SVG beams + clack core */}
          <div className="relative flex flex-col items-center justify-center py-2 lg:py-0">
            <div aria-hidden="true" className="relative mb-3 h-8 w-px overflow-hidden bg-slate-900/[0.1] lg:hidden dark:bg-white/[0.1]">
              <span className="moonset-flow-v absolute inset-x-0 top-0 h-full bg-gradient-to-b from-transparent via-indigo-500 to-transparent" />
            </div>

            <svg
              aria-hidden="true"
              viewBox="0 0 220 260"
              className="hidden h-[260px] w-[220px] lg:block"
              fill="none"
              data-pipeline-focus={focusedId}
            >
              <g className="text-slate-900/[0.1] dark:text-white/[0.1]" stroke="currentColor" strokeWidth="1">
                {ROW_Y.map((y, idx) => (
                  <path
                    key={`gi-${y}`}
                    d={inputPath(y)}
                    className={`pipeline-guide ${INPUT_NODES[idx].id === focusedId ? 'is-active' : ''}`}
                  />
                ))}
                {ROW_Y.map((y, idx) => (
                  <path
                    key={`go-${y}`}
                    d={outputPath(y)}
                    className={`pipeline-guide ${OUTPUT_NODES[idx].id === focusedId ? 'is-active' : ''}`}
                  />
                ))}
              </g>

              <g stroke="url(#clackBeam)" strokeWidth="1.75" strokeLinecap="round">
                {ROW_Y.map((y, idx) => {
                  const active = INPUT_NODES[idx].id === focusedId;
                  return (
                    <path
                      key={`bi-${y}`}
                      d={inputPath(y)}
                      className={`${idx % 2 === 0 ? 'pipeline-flow-line' : 'pipeline-flow-line-slow'} ${
                        active ? 'is-active' : ''
                      }`}
                    />
                  );
                })}
                {ROW_Y.map((y, idx) => {
                  const active = OUTPUT_NODES[idx].id === focusedId;
                  return (
                    <path
                      key={`bo-${y}`}
                      d={outputPath(y)}
                      className={`${idx % 2 === 0 ? 'pipeline-flow-line-slow' : 'pipeline-flow-line'} ${
                        active ? 'is-active' : ''
                      }`}
                    />
                  );
                })}
              </g>

              <defs>
                <linearGradient id="clackBeam" x1="0" y1="0" x2="220" y2="260" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#6366F1" stopOpacity="0.15" />
                  <stop offset="50%" stopColor="#818CF8" stopOpacity="0.95" />
                  <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.45" />
                </linearGradient>
              </defs>
            </svg>

            {/* Core emblem */}
            <div
              key={focusedId}
              className="moonset-core-ping flex h-24 w-24 flex-col items-center justify-center rounded-2xl border border-indigo-500/30 bg-white shadow-[0_14px_40px_-16px_rgba(79,70,229,0.28)] lg:absolute dark:border-indigo-400/30 dark:bg-[#121524] dark:shadow-[0_14px_44px_-12px_rgba(99,102,241,0.4)]"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-7 w-7 text-indigo-600 dark:text-indigo-400"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="12 3 20 12 12 21 4 12" />
                <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
              </svg>
              <span className="font-mono mt-1.5 text-[11px] font-medium text-slate-700 dark:text-slate-200">
                clack core
              </span>
            </div>

            <div aria-hidden="true" className="relative mt-3 h-8 w-px overflow-hidden bg-slate-900/[0.1] lg:hidden dark:bg-white/[0.1]">
              <span className="moonset-flow-v absolute inset-x-0 top-0 h-full bg-gradient-to-b from-transparent via-amber-500 to-transparent [animation-delay:600ms]" />
            </div>
          </div>

          <div className="space-y-3">
            {OUTPUT_NODES.map((node) => (
              <NodeButton
                key={node.id}
                node={node}
                side="output"
                selected={focusedId === node.id}
                onFocusNode={setFocusedId}
              />
            ))}
          </div>
        </Reveal>

        {/* Focused node explanation strip */}
        <div
          aria-live="polite"
          className="mx-auto mt-8 max-w-2xl rounded-xl border border-slate-900/[0.07] bg-white/70 px-5 py-3.5 text-center text-sm text-slate-600 dark:border-white/[0.07] dark:bg-white/[0.025] dark:text-slate-300"
        >
          <span key={activeNode.id} className="moonset-fade-in inline">
            <span className="font-mono font-medium text-slate-950 dark:text-white">{activeNode.label}</span>
            <span aria-hidden="true" className="mx-2.5 text-slate-300 dark:text-slate-700">
              /
            </span>
            <span>{activeNode.note}</span>
          </span>
        </div>
      </div>
    </section>
  );
}
