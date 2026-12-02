import { useEffect, useRef, useState } from 'react';
import {
  computeSectionProgress,
  computeTimelineState,
} from '../lib/scrollTimeline';
import { Phrases, Reveal, SpotlightCard } from './motion';

interface StoryChapter {
  index: string;
  title: string;
  command: string;
  summary: string;
  detail: string;
  docRoute: string;
}

const CHAPTERS: StoryChapter[] = [
  {
    index: '01.',
    title: '一套代码，双主题美学开箱即用',
    command: 'ClackTheme · MinimalTheme · Theme trait',
    summary: '默认 1:1 复刻 @clack/prompts 导轨时间线美学，同时内置紧凑清爽的 MinimalTheme 单行风格。',
    detail:
      '支持无导轨、ASCII 降级、CI 非交互检测与 ACCESSIBLE 无障碍模式，亦可通过实现 Theme trait 定制品牌边框与符号。',
    docRoute: '/docs/guide/05-theming-and-sessions',
  },
  {
    index: '02.',
    title: '20 款完备组件与同步/异步校验',
    command: 'text · select · multiselect · path · date',
    summary: '覆盖输入、单选、分组多选、模糊搜索、分段日期与路径补全，均支持 Bracketed Paste 粘贴保护。',
    detail:
      '内置同步 validate 与异步 validate_async（自动展示 Validating... 动效），错误态不清空输入，允许立即修正重提。',
    docRoute: '/docs/guide/02-prompts-and-validation',
  },
  {
    index: '03.',
    title: '声明式多步骤向导与历史回退',
    command: 'run_wizard(init, steps, session~)',
    summary: '用不可变状态快照栈编排复杂向导流，原生支持 when 条件跳过与 Shift+Tab / Esc 一键 StepBack。',
    detail:
      '每步只返回 Submitted / Cancelled / StepBack 三态枚举，轻松驾驭发版、脚手架与多包变更选择等真实工程流程。',
    docRoute: '/docs/guide/04-wizard-flows',
  },
  {
    index: '04.',
    title: '异步反馈与防破坏终端排版',
    command: 'Spinner · Progress · tasks · TaskLog',
    summary: '有机串联旋转计时 Spinner、三风格进度条、串行任务清单、限高可折叠 TaskLog 与流式 StreamLog。',
    detail:
      'TaskLog 自动清洗破坏布局的 ANSI 控制序列，成功时优雅折叠、失败时展开排错；note 与 box 自适应终端宽度折行。',
    docRoute: '/docs/guide/03-feedback-and-async',
  },
  {
    index: '05.',
    title: '深度自定义 TUI 与零 PTY 确定性测试',
    command: 'BodyView::CustomLines · VirtualTerminal',
    summary: '通过无框自由画布与 on_background 异步重绘突破标准组件边界，打造 moon-taze 级双视图 TUI。',
    detail:
      '测试期直接用 VirtualTerminal 注入原始字节、粘贴与窗口缩放，CI 无需真实 PTY 即可端到端断言完整渲染帧。',
    docRoute: '/docs/guide/06-custom-ui',
  },
];

interface ScrollStorySectionProps {
  onNavigate: (route: string) => void;
}

function StageArtifact({ activeIndex }: { activeIndex: number }) {
  const counter = String(activeIndex + 1).padStart(2, '0');
  return (
    <SpotlightCard
      reveal={false}
      className="w-full min-w-0 overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-white/85 p-6 shadow-[0_24px_60px_-36px_rgba(15,23,42,0.25)] backdrop-blur-sm sm:p-8 dark:border-white/[0.09] dark:bg-[#10121C]/90 dark:shadow-[0_28px_70px_-36px_rgba(0,0,0,0.8)]"
    >
      {/* Subtle top metadata line */}
      <div className="mb-6 flex items-center justify-between border-b border-slate-900/[0.07] pb-4 text-xs text-slate-500 dark:border-white/[0.07] dark:text-slate-400">
        <span key={`cmd-${activeIndex}`} className="moonset-fade-in min-w-0 truncate pr-3 font-mono">
          {CHAPTERS[activeIndex].command}
        </span>
        <span className="shrink-0 font-mono tabular-nums">
          <span className="inline-block overflow-hidden align-bottom">
            <span key={`n-${activeIndex}`} className="moonset-digit-in text-indigo-600 dark:text-indigo-400">
              {counter}
            </span>
          </span>{' '}
          / {String(CHAPTERS.length).padStart(2, '0')}
        </span>
      </div>

      <div key={`stage-${activeIndex}`} className="moonset-stage-in min-h-[356px]">
        <StageBody activeIndex={activeIndex} />
      </div>

      {/* Chapter progress pips */}
      <div aria-hidden="true" className="mt-6 flex gap-1.5">
        {CHAPTERS.map((chapter, idx) => (
          <span
            key={chapter.index}
            className={`h-1 flex-1 rounded-full transition-colors duration-500 ${
              idx <= activeIndex
                ? 'bg-indigo-500/80 dark:bg-indigo-400/80'
                : 'bg-slate-900/[0.07] dark:bg-white/[0.07]'
            }`}
          />
        ))}
      </div>
    </SpotlightCard>
  );
}

function StageBody({ activeIndex }: { activeIndex: number }) {
  return (
    <>
      {/* Stage 0: Dual Themes */}
      {activeIndex === 0 && (
        <div className="space-y-4">
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
            ClackTheme（导轨风） vs MinimalTheme（极简风）
          </div>
          <pre className="overflow-x-auto rounded-xl border border-slate-900/[0.07] bg-slate-50/90 p-5 font-mono text-[12.5px] leading-relaxed text-slate-800 dark:border-white/[0.07] dark:bg-[#0A0C13] dark:text-slate-200">
{`┌  create-moon-app                create-moon-app
│
◇  Project name                   ✔ Project name · my-cli
│  my-cli                         ? Target backend ›
│                                   ❯ Native  fast binary
◆  Target backend                     JavaScript  Node / browser
│  ● Native  (fast binary)            WebAssembly  WASI / moonrun
│  ○ JavaScript  (Node / browser)
│  ○ WebAssembly  (WASI / moonrun)
└`}
          </pre>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>同一份交互逻辑 · 仅切换 Session theme</span>
            <span className="font-mono">unmbt/clack</span>
          </div>
        </div>
      )}

      {/* Stage 1: Prompts & Async Validation */}
      {activeIndex === 1 && (
        <div className="space-y-4">
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
            PromptOutcome + 同步 / 异步校验（Validating...）
          </div>
          <pre className="overflow-x-auto rounded-xl border border-slate-900/[0.07] bg-slate-50/90 p-5 font-mono text-[13px] leading-relaxed text-slate-800 dark:border-white/[0.07] dark:bg-[#0A0C13] dark:text-slate-200">
{`let name = @clack.text(
  "Package name",
  placeholder="unmbt/my-cli",
  validate=fn(v) {
    if v.is_empty() { Some("Package name is required") }
    else { None }
  },
  validate_async=async fn(v) {
    if check_registry_taken(v) { Some("Already exists") }
    else { None }
  },
)`}
          </pre>
          <div className="grid grid-cols-2 gap-3 pt-1 font-mono text-xs">
            <div className="rounded-lg border border-slate-900/[0.07] bg-slate-50/70 px-3.5 py-2.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
              <div className="text-slate-400">三态返回值</div>
              <div className="mt-1 text-slate-800 dark:text-slate-200">Submitted | Cancelled | StepBack</div>
            </div>
            <div className="rounded-lg border border-slate-900/[0.07] bg-slate-50/70 px-3.5 py-2.5 dark:border-white/[0.07] dark:bg-white/[0.02]">
              <div className="text-slate-400">安全粘贴</div>
              <div className="mt-1 text-slate-800 dark:text-slate-200">Bracketed Paste 保护</div>
            </div>
          </div>
        </div>
      )}

      {/* Stage 2: Wizard Flows */}
      {activeIndex === 2 && (
        <div className="space-y-4">
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
            @clack.run_wizard · 不可变状态快照栈 + Shift+Tab 回退
          </div>
          <pre className="overflow-x-auto rounded-xl border border-slate-900/[0.07] bg-slate-50/90 p-5 font-mono text-[13px] leading-relaxed text-slate-800 dark:border-white/[0.07] dark:bg-[#0A0C13] dark:text-slate-200">
{`let steps : Array[@clack.Step[WizardState]] = [
  @clack.Step("name", (st, s, allow_back) =>
    match @clack.text("Project", initial_value=st.name, allow_back~, session=s) {
      Submitted(name) => Submitted({ ..st, name })
      Cancelled => Cancelled
      StepBack => StepBack
    }),
  @clack.Step("git", when=st => !st.bare, (st, s, allow_back) =>
    match @clack.confirm("Init git?", allow_back~, session=s) {
      Submitted(git) => Submitted({ ..st, git })
      Cancelled => Cancelled
      StepBack => StepBack
    }),
]
let outcome = @clack.run_wizard(init, steps)`}
          </pre>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>条件分支自动跳过 · 回退无损还原历史快照</span>
            <span className="font-mono">unmbt/clack/flow</span>
          </div>
        </div>
      )}

      {/* Stage 3: Async Feedback & Layout */}
      {activeIndex === 3 && (
        <div className="space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Feedback &amp; Progress Suite · 异步反馈组件矩阵</span>
            <span className="font-mono text-indigo-600 dark:text-indigo-400">
              core/async · cancel-safe
            </span>
          </div>
          <div className="overflow-hidden rounded-xl border border-slate-900/[0.07] dark:border-white/[0.07]">
            <table className="w-full text-left font-mono text-xs tabular-nums">
              <thead className="bg-slate-50 text-slate-500 dark:bg-white/[0.03] dark:text-slate-400">
                <tr>
                  <th className="px-3.5 py-2.5 font-medium">组件</th>
                  <th className="px-3.5 py-2.5 font-medium">典型场景</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-900/[0.06] text-slate-800 dark:divide-white/[0.06] dark:text-slate-200">
                <tr>
                  <td className="px-3.5 py-2.5 text-indigo-600 dark:text-indigo-400">Spinner / with_spinner</td>
                  <td className="px-3.5 py-2.5 font-sans text-slate-500 dark:text-slate-400">Dots 动效与 Timer 计时器，异常自动收敛</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 text-emerald-600 dark:text-emerald-400">Progress</td>
                  <td className="px-3.5 py-2.5 font-sans text-slate-500 dark:text-slate-400">Light / Heavy / Block 三风格确定性进度条</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 text-amber-600 dark:text-amber-400">TaskLog / StreamLog</td>
                  <td className="px-3.5 py-2.5 font-sans text-slate-500 dark:text-slate-400">限高滚动、ANSI 清洗、成功折叠与流式折行</td>
                </tr>
                <tr>
                  <td className="px-3.5 py-2.5 text-sky-600 dark:text-sky-400">tasks / note / box</td>
                  <td className="px-3.5 py-2.5 font-sans text-slate-500 dark:text-slate-400">串行任务清单与圆角自适应宽度卡片</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            配合 <code className="font-mono">defer</code> + <code className="font-mono">nocancel</code>，即使在异步任务中途按 <code className="font-mono">Ctrl+C</code> 也能完整恢复终端光标与状态。
          </div>
        </div>
      )}

      {/* Stage 4: Custom UI & VirtualTerminal Testing */}
      {activeIndex === 4 && (
        <div className="space-y-4">
          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
            VirtualTerminal 确定性测试 · 零真实 PTY 端到端验证
          </div>
          <pre className="overflow-x-auto rounded-xl border border-slate-900/[0.07] bg-slate-50/90 p-5 font-mono text-[13px] leading-relaxed text-slate-800 dark:border-white/[0.07] dark:bg-[#0A0C13] dark:text-slate-200">
{`async test "wizard with StepBack" {
  let vt = @clack.VirtualTerminal([
    b"my-cli", b"\\r", b"\\x1b[Z", b"-v2", b"\\r", b"y"
  ])
  let session = @clack.Session(term=vt, color_level=None)
  let outcome = @clack.run_wizard(("", false), steps, session~)
  debug_inspect(outcome, content="Submitted((\\"my-cli-v2\\", true))")
  inspect(vt.in_raw_mode(), content="false")
}`}
          </pre>
          <div className="text-xs text-slate-500 dark:text-slate-400">
            进阶场景还可使用 <code className="font-mono">BodyView::CustomLines</code> + <code className="font-mono">run_prompt(on_background=...)</code> 打造类 <code className="font-mono">moon-taze</code> 的双视图 TUI。
          </div>
        </div>
      )}
    </>
  );
}

export function ScrollStorySection({ onNavigate }: ScrollStorySectionProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const itemRefs = useRef<Array<HTMLElement | null>>([]);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [weights, setWeights] = useState<number[]>([1, 0.35, 0.2, 0.2, 0.2]);

  useEffect(() => {
    let rafId = 0;

    const handleScroll = () => {
      rafId = 0;
      const section = sectionRef.current;
      if (!section) return;
      const rect = section.getBoundingClientRect();
      const progress = computeSectionProgress(
        rect.top,
        rect.height,
        window.innerHeight,
      );
      const state = computeTimelineState(progress, CHAPTERS.length);
      setScrollProgress(state.progress);
      setActiveIndex(state.activeIndex);
      setWeights(state.weights);
    };

    const onScroll = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(handleScroll);
      }
    };

    handleScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const jumpToChapter = (idx: number) => {
    setActiveIndex(idx);
    const target = itemRefs.current[idx];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  return (
    <section
      id="pipeline-story"
      ref={sectionRef}
      data-testid="scroll-story-section"
      data-active-chapter={activeIndex}
      className="relative scroll-mt-20 border-t border-slate-900/[0.06] py-24 sm:py-32 dark:border-white/[0.06]"
    >
      <div className="mx-auto max-w-6xl px-6">
        {/* Section opening */}
        <Reveal className="mb-16 max-w-2xl">
          <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400">
            从简单提示到完整自定义 TUI
          </p>
          <h2 className="moonset-cjk-heading font-display mt-3 text-[clamp(1.85rem,3.4vw,2.75rem)] font-bold leading-[1.15] tracking-[-0.025em] text-slate-950 dark:text-white">
            <Phrases text="把终端交互，编织成五段从容的体验。" />
          </h2>
        </Reveal>

        {/* 2-column sticky stage + scroll-illuminated timeline */}
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-16">
          {/* Left sticky visual stage */}
          <div className="min-w-0 lg:sticky lg:top-28">
            <StageArtifact activeIndex={activeIndex} />
          </div>

          {/* Right scroll-driven timeline rail */}
          <div className="relative min-w-0 pl-8 sm:pl-10">
            <div
              aria-hidden="true"
              data-testid="timeline-base-rail"
              className="absolute top-3 bottom-3 left-[7px] w-[2px] rounded-full bg-slate-900/[0.08] dark:bg-white/[0.08]"
            />

            <div
              aria-hidden="true"
              data-testid="timeline-progress-beam"
              className="absolute top-3 left-[7px] w-[2px] origin-top rounded-full bg-gradient-to-b from-indigo-500 via-indigo-400 to-amber-400/80 transition-transform duration-150 will-change-transform"
              style={{
                height: 'calc(100% - 1.5rem)',
                transform: `scaleY(${Math.max(0.06, scrollProgress).toFixed(3)})`,
              }}
            />

            <ol className="space-y-8 sm:space-y-10">
              {CHAPTERS.map((chapter, idx) => {
                const isActive = idx === activeIndex;
                const weight = weights[idx] ?? 0.35;
                const textOpacity = 0.58 + weight * 0.42;
                const shiftY = (1 - weight) * 6;

                return (
                  <li
                    key={chapter.index}
                    ref={(el) => {
                      itemRefs.current[idx] = el;
                    }}
                    className="relative py-3 lg:py-6"
                  >
                    <button
                      type="button"
                      onClick={() => jumpToChapter(idx)}
                      aria-label={`跳转到第 ${idx + 1} 步：${chapter.title}`}
                      data-testid={`timeline-dot-${idx}`}
                      className={`absolute top-6 -left-[31px] flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all duration-200 sm:-left-[39px] ${
                        isActive
                          ? 'scale-110 border-indigo-600 bg-indigo-600 dark:border-indigo-400 dark:bg-indigo-400'
                          : 'border-slate-300 bg-[#FAFAFC] hover:border-indigo-500 dark:border-slate-700 dark:bg-[#08090E]'
                      }`}
                    />

                    <div
                      className="transition-transform duration-200 will-change-transform"
                      style={{
                        opacity: textOpacity,
                        transform: `translate3d(0, ${shiftY.toFixed(1)}px, 0)`,
                      }}
                    >
                      <button
                        type="button"
                        onClick={() => jumpToChapter(idx)}
                        className="group text-left focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-500"
                      >
                        <div className="flex items-baseline gap-3">
                          <span className="font-mono text-xs font-medium text-indigo-600 tabular-nums dark:text-indigo-400">
                            {chapter.index}
                          </span>
                          <h3 className="font-display text-xl font-semibold tracking-tight text-slate-950 transition-colors group-hover:text-indigo-600 sm:text-2xl dark:text-white dark:group-hover:text-indigo-300">
                            {chapter.title}
                          </h3>
                        </div>
                      </button>

                      <p className="mt-3 text-[0.98rem] leading-relaxed text-slate-700 dark:text-slate-300">
                        {chapter.summary}
                      </p>

                      <p className="mt-2.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                        {chapter.detail}
                      </p>

                      <div className="mt-4 flex items-center gap-4 text-xs">
                        <code className="font-mono text-slate-700 dark:text-slate-300">
                          {chapter.command}
                        </code>
                        <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                          ·
                        </span>
                        <a
                          href={`#${chapter.docRoute}`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(chapter.docRoute);
                          }}
                          className="font-medium text-indigo-600 underline decoration-indigo-500/35 underline-offset-4 transition-colors hover:decoration-indigo-500 dark:text-indigo-400"
                        >
                          查看指南
                        </a>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
