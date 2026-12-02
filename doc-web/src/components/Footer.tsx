import { ArrowUpRight } from 'lucide-react';
import { REPO_URL } from '../lib/site';
import { CLACK_VERSION } from '../lib/version';

interface FooterProps {
  onNavigate: (route: string) => void;
}

interface FooterLink {
  label: string;
  route?: string;
  href?: string;
}

const COLUMNS: Array<{ title: string; links: FooterLink[] }> = [
  {
    title: '使用指南',
    links: [
      { label: '指南总览', route: '/docs/guide/overview' },
      { label: '01 快速开始', route: '/docs/guide/01-getting-started' },
      { label: '04 多步骤向导实战', route: '/docs/guide/04-wizard-flows' },
      { label: '06 深度自定义 UI', route: '/docs/guide/06-custom-ui' },
    ],
  },
  {
    title: '组件手册',
    links: [
      { label: '组件全景与选型', route: '/docs/components/overview' },
      { label: 'text · 单行文本', route: '/docs/components/text' },
      { label: 'select · 单选列表', route: '/docs/components/select' },
      { label: 'Spinner · 加载动画', route: '/docs/components/spinner' },
    ],
  },
  {
    title: '项目',
    links: [
      { label: 'mooncakes.io', href: 'https://mooncakes.io/docs/unmbt/clack' },
      { label: 'GitHub 仓库', href: REPO_URL },
      { label: 'GitHub Releases', href: `${REPO_URL}/releases` },
      { label: '问题反馈', href: `${REPO_URL}/issues` },
    ],
  },
];

export function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="border-t border-slate-900/[0.07] text-sm text-slate-500 dark:border-white/[0.07] dark:text-slate-400">
      <div className="mx-auto grid max-w-6xl grid-cols-2 gap-10 px-5 py-14 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div className="col-span-2 md:col-span-1">
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="font-wordmark inline-flex items-center gap-2 text-base font-bold tracking-[-0.03em] text-slate-950 dark:text-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-4.5 w-4.5 text-indigo-600 dark:text-indigo-400"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="12 3 20 12 12 21 4 12" />
              <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
            </svg>
            unmbt/clack
          </a>
          <p className="mt-3 max-w-xs text-[13px] leading-relaxed">
            一脉导轨，交互成诗。零外部依赖的 MoonBit 流式 CLI 交互提示、多步骤向导与自定义 TUI 工具箱。
          </p>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-slate-900/[0.08] px-2.5 py-1 font-mono text-[11px] dark:border-white/[0.08]">
            <span className="moonset-live-dot" aria-hidden="true" />
            v{CLACK_VERSION} · MIT
          </div>
        </div>

        {COLUMNS.map((column) => (
          <nav key={column.title} aria-label={column.title}>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{column.title}</div>
            <ul className="mt-4 space-y-2.5 text-[13px]">
              {column.links.map((link) => (
                <li key={link.label}>
                  {link.route ? (
                    <a
                      href={`#${link.route}`}
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate(link.route!);
                      }}
                      className="transition-colors hover:text-slate-950 dark:hover:text-white"
                    >
                      {link.label}
                    </a>
                  ) : (
                    <a
                      href={link.href}
                      target="_blank"
                      rel="noreferrer"
                      className="group inline-flex items-center gap-0.5 transition-colors hover:text-slate-950 dark:hover:text-white"
                    >
                      {link.label}
                      <ArrowUpRight className="h-3 w-3 opacity-50 transition-[opacity,transform] group-hover:-translate-y-px group-hover:translate-x-px group-hover:opacity-100" />
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </nav>
        ))}
      </div>

      <div className="border-t border-slate-900/[0.06] dark:border-white/[0.06]">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-2 px-5 py-5 text-xs sm:flex-row sm:items-center sm:px-6">
          <span>MIT Licensed · Crafted for MoonBit</span>
          <span className="inline-flex items-center gap-1.5">
            随时双击
            <kbd className="rounded border border-slate-900/[0.1] px-1 font-mono text-[10px] dark:border-white/[0.12]">Shift</kbd>
            搜索文档
          </span>
        </div>
      </div>
    </footer>
  );
}
