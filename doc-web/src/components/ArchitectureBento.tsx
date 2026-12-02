import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Phrases, Reveal, SpotlightCard, useCountUp, useInView } from './motion';

interface ArchitectureBentoProps {
  onNavigate: (route: string) => void;
}

const CARD_BASE =
  'flex flex-col justify-between rounded-2xl border border-slate-900/[0.08] bg-white/75 p-7 dark:border-white/[0.08] dark:bg-[#10121C]/75';

function CoreStats() {
  const [ref, inView] = useInView<HTMLDivElement>({ threshold: 0.4 });
  const targets = useCountUp(4, inView, 900);
  const components = useCountUp(20, inView, 1000);

  return (
    <div
      ref={ref}
      className="mt-8 grid grid-cols-3 gap-6 border-t border-slate-900/[0.07] pt-6 font-mono tabular-nums dark:border-white/[0.07]"
    >
      <div>
        <div className="text-2xl font-semibold text-slate-950 dark:text-white">
          0<span className="ml-1 text-base text-slate-500 dark:text-slate-400">Deps</span>
        </div>
        <div className="mt-1 font-sans text-xs text-slate-500 dark:text-slate-400">仅依赖 core 与 core/async</div>
      </div>
      <div>
        <div className="text-2xl font-semibold text-slate-950 dark:text-white">
          {targets}
          <span className="ml-1 text-base text-slate-500 dark:text-slate-400">Targets</span>
        </div>
        <div className="mt-1 font-sans text-xs text-slate-500 dark:text-slate-400">Native · JS · Wasm · Wasm-GC</div>
      </div>
      <div>
        <div className="text-2xl font-semibold text-slate-950 dark:text-white">
          {components}
          <span className="ml-1 text-base text-slate-500 dark:text-slate-400">Components</span>
        </div>
        <div className="mt-1 font-sans text-xs text-slate-500 dark:text-slate-400">输入 · 选择 · 进度 · 排版全覆盖</div>
      </div>
    </div>
  );
}

function CardLink({ label, route, onNavigate }: { label: string; route: string; onNavigate: (route: string) => void }) {
  return (
    <a
      href={`#${route}`}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(route);
      }}
      className="group/link inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400"
    >
      {label}
      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover/link:translate-x-0.5" />
    </a>
  );
}

export function ArchitectureBento({ onNavigate }: ArchitectureBentoProps) {
  return (
    <section
      id="engineering-bento"
      className="relative scroll-mt-20 border-t border-slate-900/[0.06] py-24 sm:py-32 dark:border-white/[0.06]"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-6">
        <Reveal className="mb-14 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-xl">
            <p className="text-xs font-medium tracking-wide text-indigo-600 dark:text-indigo-400">
              终端安全 · 工程打磨
            </p>
            <h2 className="moonset-cjk-heading font-display mt-3 text-[clamp(1.85rem,3.2vw,2.65rem)] font-bold leading-[1.15] tracking-[-0.025em] text-slate-950 dark:text-white">
              <Phrases text="既守导轨美学，亦经得起生产检验。" />
            </h2>
          </div>

          <a
            href="#/docs/components/overview"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/docs/components/overview');
            }}
            className="group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium text-slate-700 underline decoration-slate-900/20 underline-offset-4 transition-colors hover:text-indigo-600 hover:decoration-indigo-500 dark:text-slate-300 dark:decoration-white/20 dark:hover:text-indigo-300"
          >
            浏览全部 20 款组件手册
            <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
          </a>
        </Reveal>

        {/* Asymmetric bento grid */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <SpotlightCard className={`${CARD_BASE} md:col-span-2`}>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">01. 零外部依赖 · 一码多端</div>
              <h3 className="font-display mt-2.5 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                不依赖 Node / Rust Sidecar，原生与浏览器一致流畅
              </h3>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                仅基于 <code className="font-mono text-xs text-slate-800 dark:text-slate-200">moonbitlang/core</code> 与{' '}
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200">moonbitlang/core/async</code>，一等支持 Win32/POSIX 原生终端、Node/Deno/Bun、WASI 与浏览器{' '}
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200">xterm.js</code>，纯内核额外支持{' '}
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200">wasm-gc</code>。
              </p>
            </div>
            <CoreStats />
          </SpotlightCard>

          <SpotlightCard className={CARD_BASE} delay={80}>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">02. 终端安全 · 结构化取消</div>
              <h3 className="font-display mt-2.5 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                异常与 Ctrl+C 绝不污染终端
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                借助 <code className="font-mono text-xs text-slate-800 dark:text-slate-200">defer</code> +{' '}
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200">nocancel</code>，无论用户中断、校验抛错或异步取消，均保证恢复原始模式、物理光标与括号粘贴状态。
              </p>
            </div>
            <div className="mt-6 border-t border-slate-900/[0.07] pt-4 dark:border-white/[0.07]">
              <CardLink label="查阅快捷键与最佳实践" route="/docs/guide/08-cookbook-and-faq" onNavigate={onNavigate} />
            </div>
          </SpotlightCard>

          <SpotlightCard className={CARD_BASE} delay={60}>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">03. 真实工程验证 · 深度扩展</div>
              <h3 className="font-display mt-2.5 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                实战驱动：moon-taze 与 moonset
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                在 <code className="font-mono text-xs text-slate-800 dark:text-slate-200">moon-taze</code> 中驱动双视图依赖更新 TUI 与后台并发刷新，在{' '}
                <code className="font-mono text-xs text-slate-800 dark:text-slate-200">moonset</code> 中驱动多包分组选择与 StepBack 发版向导。
              </p>
            </div>
            <div className="mt-6 border-t border-slate-900/[0.07] pt-4 dark:border-white/[0.07]">
              <CardLink label="拆解自定义 UI 实战" route="/docs/guide/06-custom-ui" onNavigate={onNavigate} />
            </div>
          </SpotlightCard>

          <SpotlightCard className={`${CARD_BASE} md:col-span-2`} delay={140}>
            <div>
              <div className="text-xs text-slate-500 dark:text-slate-400">04. 模块边界 · 六层正交子包</div>
              <h3 className="font-display mt-2.5 text-xl font-semibold tracking-tight text-slate-950 dark:text-white">
                完整门面开箱即用，底层内核亦可按需单取
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                日常开发直接导入根包 <code className="font-mono text-xs">unmbt/clack</code>；只需要纯函数 SGR 样式或无头状态机（如{' '}
                <code className="font-mono text-xs">wasm-gc</code>）时可仅引入{' '}
                <code className="font-mono text-xs">ansi</code> 与 <code className="font-mono text-xs">core</code>。
              </p>
            </div>

            <div className="mt-6 rounded-xl border border-slate-900/[0.06] bg-slate-50/85 p-4 font-mono text-xs dark:border-white/[0.06] dark:bg-[#0A0C13]">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-2 text-slate-800 dark:text-slate-200">
                <span className="text-slate-500 dark:text-slate-400">your-cli</span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">→</span>
                <span className="text-indigo-600 dark:text-indigo-400">flow / prompts / minimal</span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">→</span>
                <span>term</span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">→</span>
                <span>core</span>
                <span aria-hidden="true" className="text-slate-400 dark:text-slate-600">→</span>
                <span className="text-slate-500 dark:text-slate-400">ansi</span>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-900/[0.06] pt-2.5 text-[11px] text-slate-500 dark:border-white/[0.06] dark:text-slate-400">
                <span>moon add unmbt/clack</span>
                <span>VirtualTerminal · CallbackTerminal · InlineDriver</span>
              </div>
            </div>
          </SpotlightCard>
        </div>

        {/* Closing calm CTA strip */}
        <Reveal className="mt-20 flex flex-col items-start justify-between gap-6 border-t border-slate-900/[0.08] pt-14 sm:flex-row sm:items-center dark:border-white/[0.08]">
          <div>
            <h3 className="moonset-cjk-heading font-display text-2xl font-bold tracking-tight text-slate-950 dark:text-white">
              <Phrases text="一脉导轨，交互成诗；零依轻量，跨端皆通。" />
            </h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              从 5 分钟快速上手到 20 篇独立组件参考与自定义 TUI 拆解，全部文档皆可随时双击 Shift 检索。
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-5">
            <a
              href="#/docs/components/overview"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/docs/components/overview');
              }}
              className="text-sm font-medium whitespace-nowrap text-slate-600 transition-colors hover:text-slate-950 dark:text-slate-400 dark:hover:text-white"
            >
              浏览组件手册
            </a>
            <a
              href="#/docs/guide/overview"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/docs/guide/overview');
              }}
              className="group inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-slate-950 px-5 text-sm font-medium whitespace-nowrap text-white transition-[background-color,transform] duration-200 hover:-translate-y-px hover:bg-slate-800 dark:bg-white dark:text-slate-950 dark:hover:bg-slate-200"
            >
              进入使用指南
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
