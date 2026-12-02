export interface DocNavItem {
  slug: string;
  title: string;
  subtitle?: string;
  repoPath: string;
  sectionId: string;
}

export interface DocNavSection {
  id: string;
  title: string;
  defaultOpen?: boolean;
  items: DocNavItem[];
}

export const DOC_SECTIONS: DocNavSection[] = [
  {
    id: 'guide',
    title: '使用指南',
    defaultOpen: true,
    items: [
      {
        slug: 'guide/overview',
        title: '指南总览',
        subtitle: '学习路线图、环境前置与全篇导览',
        repoPath: 'docs/guide/README.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/01-getting-started',
        title: '01 快速开始',
        subtitle: '安装依赖、首个交互 CLI、PromptOutcome 与 Session',
        repoPath: 'docs/guide/01-getting-started.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/02-prompts-and-validation',
        title: '02 交互与校验体系',
        subtitle: '输入/选择选型、粘贴保护、同步与异步校验',
        repoPath: 'docs/guide/02-prompts-and-validation.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/03-feedback-and-async',
        title: '03 反馈排版与异步任务',
        subtitle: 'Spinner、Progress、tasks、TaskLog、StreamLog 与 note/box',
        repoPath: 'docs/guide/03-feedback-and-async.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/04-wizard-flows',
        title: '04 多步骤向导实战',
        subtitle: 'run_wizard、条件跳过、StepBack 与 moonset 风格工作流',
        repoPath: 'docs/guide/04-wizard-flows.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/05-theming-and-sessions',
        title: '05 主题系统与 Session',
        subtitle: 'Clack / Minimal 双主题、CI 无障碍降级与自定义 Theme',
        repoPath: 'docs/guide/05-theming-and-sessions.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/06-custom-ui',
        title: '06 深度自定义 UI 实战',
        subtitle: 'BodyView::CustomLines、on_background 与 moon-taze 拆解',
        repoPath: 'docs/guide/06-custom-ui.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/07-testing-and-multi-target',
        title: '07 确定性测试与跨端嵌入',
        subtitle: 'VirtualTerminal 单测、xterm.js 与纯 Wasm / Wasm-GC',
        repoPath: 'docs/guide/07-testing-and-multi-target.md',
        sectionId: 'guide',
      },
      {
        slug: 'guide/08-cookbook-and-faq',
        title: '08 最佳实践与 FAQ',
        subtitle: '快捷键总表、环境变量行为、按需导入与排障指南',
        repoPath: 'docs/guide/08-cookbook-and-faq.md',
        sectionId: 'guide',
      },
    ],
  },
  {
    id: 'components',
    title: '组件手册',
    defaultOpen: true,
    items: [
      {
        slug: 'components/overview',
        title: '组件全景与选型',
        subtitle: '快速选型决策树与 20 款组件完整索引',
        repoPath: 'docs/components/README.md',
        sectionId: 'components',
      },
      {
        slug: 'components/text',
        title: 'text · 单行文本',
        subtitle: '自由输入、占位符、括号粘贴保护与同步/异步校验',
        repoPath: 'docs/components/text.md',
        sectionId: 'components',
      },
      {
        slug: 'components/password',
        title: 'password · 密码输入',
        subtitle: '掩码输入、clear_on_error 与安全非交互拒绝',
        repoPath: 'docs/components/password.md',
        sectionId: 'components',
      },
      {
        slug: 'components/multiline',
        title: 'multiline · 多行编辑',
        subtitle: 'Commit 正文与摘要编辑，支持双击回车提交',
        repoPath: 'docs/components/multiline.md',
        sectionId: 'components',
      },
      {
        slug: 'components/date',
        title: 'date · 日期选择',
        subtitle: 'Ymd/Mdy/Dmy 分段编辑与 min/max 范围校验',
        repoPath: 'docs/components/date.md',
        sectionId: 'components',
      },
      {
        slug: 'components/path',
        title: 'path · 路径补全',
        subtitle: '文件系统与 path_with 虚拟目录实时补全',
        repoPath: 'docs/components/path.md',
        sectionId: 'components',
      },
      {
        slug: 'components/confirm',
        title: 'confirm · 二元确认',
        subtitle: '是/否确认开关，支持自定义文案与横向/纵向布局',
        repoPath: 'docs/components/confirm.md',
        sectionId: 'components',
      },
      {
        slug: 'components/select',
        title: 'select · 单选列表',
        subtitle: '带 hint 副文案、disabled 禁用项与滚动视口裁剪',
        repoPath: 'docs/components/select.md',
        sectionId: 'components',
      },
      {
        slug: 'components/select-key',
        title: 'select_key · 单键快选',
        subtitle: '按单个快捷键即刻提交，零多余回车',
        repoPath: 'docs/components/select-key.md',
        sectionId: 'components',
      },
      {
        slug: 'components/multiselect',
        title: 'multiselect · 多选列表',
        subtitle: '空格勾选、全选/反选与 required 必选约束',
        repoPath: 'docs/components/multiselect.md',
        sectionId: 'components',
      },
      {
        slug: 'components/group-multiselect',
        title: 'group_multiselect · 分组多选',
        subtitle: '树形分组标题与整组联动勾选',
        repoPath: 'docs/components/group-multiselect.md',
        sectionId: 'components',
      },
      {
        slug: 'components/autocomplete',
        title: 'autocomplete · 模糊单选',
        subtitle: '关键词实时过滤、动态 options_fn 与 Tab 补全',
        repoPath: 'docs/components/autocomplete.md',
        sectionId: 'components',
      },
      {
        slug: 'components/autocomplete-multiselect',
        title: 'autocomplete_multiselect · 模糊多选',
        subtitle: '边搜边勾的大规模多选，切换筛选词保留已选',
        repoPath: 'docs/components/autocomplete-multiselect.md',
        sectionId: 'components',
      },
      {
        slug: 'components/spinner',
        title: 'Spinner · 加载动画',
        subtitle: 'Dots 动效与 Timer 计时器，异常取消自动清理',
        repoPath: 'docs/components/spinner.md',
        sectionId: 'components',
      },
      {
        slug: 'components/progress',
        title: 'Progress · 进度条',
        subtitle: 'Light / Heavy / Block 三风格确定性进度条',
        repoPath: 'docs/components/progress.md',
        sectionId: 'components',
      },
      {
        slug: 'components/tasks',
        title: 'tasks · 串行任务清单',
        subtitle: '按序执行命名异步任务并支持 enabled 条件跳过',
        repoPath: 'docs/components/tasks.md',
        sectionId: 'components',
      },
      {
        slug: 'components/task-log',
        title: 'TaskLog · 滚动任务日志',
        subtitle: '限高滚动、ANSI 清洗、成功折叠 / 失败展开排错',
        repoPath: 'docs/components/task-log.md',
        sectionId: 'components',
      },
      {
        slug: 'components/stream-log',
        title: 'StreamLog · 流式日志',
        subtitle: '逐 chunk 写入并沿导轨自动折行',
        repoPath: 'docs/components/stream-log.md',
        sectionId: 'components',
      },
      {
        slug: 'components/intro-outro-cancel',
        title: 'intro / outro / cancel',
        subtitle: '导轨会话首尾开启、收口与取消状态落幕',
        repoPath: 'docs/components/intro-outro-cancel.md',
        sectionId: 'components',
      },
      {
        slug: 'components/log',
        title: 'log_* · 导轨日志',
        subtitle: '6 级语义化结构日志，无缝嵌入时间线导轨',
        repoPath: 'docs/components/log.md',
        sectionId: 'components',
      },
      {
        slug: 'components/note-and-box',
        title: 'note & box · 卡片盒子',
        subtitle: '圆角/直角自适应宽度卡片与多方向对齐容器',
        repoPath: 'docs/components/note-and-box.md',
        sectionId: 'components',
      },
    ],
  },
];

export const ALL_DOCS: DocNavItem[] = DOC_SECTIONS.flatMap((section) => section.items);

export const DEFAULT_DOC_SLUG = 'guide/overview';

export function getDocBySlug(slug: string): DocNavItem | undefined {
  return ALL_DOCS.find((doc) => doc.slug === slug);
}

export function getDocNeighbors(slug: string): {
  prev?: DocNavItem;
  next?: DocNavItem;
} {
  const index = ALL_DOCS.findIndex((doc) => doc.slug === slug);
  if (index === -1) return {};
  return {
    prev: index > 0 ? ALL_DOCS[index - 1] : undefined,
    next: index < ALL_DOCS.length - 1 ? ALL_DOCS[index + 1] : undefined,
  };
}

export interface SearchHit {
  item: DocNavItem;
  sectionTitle: string;
  snippet: string;
  score: number;
}

export function searchDocs(
  query: string,
  contentByRepoPath: Record<string, string>,
): SearchHit[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];

  const sectionNameMap = new Map(DOC_SECTIONS.map((s) => [s.id, s.title]));
  const hits: SearchHit[] = [];

  for (const item of ALL_DOCS) {
    const rawContent = contentByRepoPath[item.repoPath] ?? '';
    const titleLower = item.title.toLowerCase();
    const subtitleLower = (item.subtitle ?? '').toLowerCase();
    const contentLower = rawContent.toLowerCase();

    let score = 0;
    if (titleLower.includes(normalized)) score += 100;
    if (subtitleLower.includes(normalized)) score += 40;
    const bodyIdx = contentLower.indexOf(normalized);
    if (bodyIdx !== -1) score += 20;

    if (score > 0) {
      let snippet = item.subtitle ?? '';
      if (bodyIdx !== -1) {
        const start = Math.max(0, bodyIdx - 36);
        const end = Math.min(rawContent.length, bodyIdx + normalized.length + 72);
        snippet = rawContent
          .slice(start, end)
          .replace(/[#`*>\[\]]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        if (start > 0) snippet = `…${snippet}`;
        if (end < rawContent.length) snippet = `${snippet}…`;
      }
      hits.push({
        item,
        sectionTitle: sectionNameMap.get(item.sectionId) ?? '文档',
        snippet,
        score,
      });
    }
  }

  return hits.sort((a, b) => b.score - a.score).slice(0, 12);
}
