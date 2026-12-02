export type ComponentDemoMode = 'interactive' | 'async' | 'static';

export interface ComponentDemoSpec {
  /** Canonical ID matching `docs/components/<id>.md` and `cmd/web_demo/demos/registry.mbt`. */
  id: string;
  /** Short component label shown in the demo chrome. */
  title: string;
  /** Repo-relative MoonBit demo source file (compiled to JS & displayed in code view). */
  sourcePath: string;
  /** Repo-relative original component Markdown documentation path on GitHub. */
  docPath: string;
  /** Interaction style for status pill and keyboard hints. */
  mode: ComponentDemoMode;
  /** Tailored terminal row count so each demo fits snugly without dead space. */
  rows: number;
  /** Plain-language key hint shown below the live terminal. */
  hint: string;
}

export const COMPONENT_DEMOS: readonly ComponentDemoSpec[] = [
  {
    id: 'text',
    title: 'text',
    sourcePath: 'cmd/web_demo/demos/text.mbt',
    docPath: 'docs/components/text.md',
    mode: 'interactive',
    rows: 11,
    hint: '点击终端直接输入（试试输入带空格触发校验）· Enter 提交 · Ctrl+C 取消',
  },
  {
    id: 'password',
    title: 'password',
    sourcePath: 'cmd/web_demo/demos/password.mbt',
    docPath: 'docs/components/password.md',
    mode: 'interactive',
    rows: 11,
    hint: '点击终端输入至少 6 位字符 · Enter 提交 · Ctrl+C 取消',
  },
  {
    id: 'multiline',
    title: 'multiline',
    sourcePath: 'cmd/web_demo/demos/multiline.mbt',
    docPath: 'docs/components/multiline.md',
    mode: 'interactive',
    rows: 16,
    hint: 'Enter 换行 · Tab 切到 Submit 按钮后按 Enter 提交 · Ctrl+C 取消',
  },
  {
    id: 'date',
    title: 'date',
    sourcePath: 'cmd/web_demo/demos/date.mbt',
    docPath: 'docs/components/date.md',
    mode: 'interactive',
    rows: 11,
    hint: '← → 切换年/月/日 · ↑ ↓ 或直接输入数字调整 · Enter 提交',
  },
  {
    id: 'path',
    title: 'path_with',
    sourcePath: 'cmd/web_demo/demos/path.mbt',
    docPath: 'docs/components/path.md',
    mode: 'interactive',
    rows: 15,
    hint: '输入路径筛选 · ↑↓ 选择 · Tab 补全 · Enter 提交（使用虚拟目录）',
  },
  {
    id: 'confirm',
    title: 'confirm',
    sourcePath: 'cmd/web_demo/demos/confirm.mbt',
    docPath: 'docs/components/confirm.md',
    mode: 'interactive',
    rows: 11,
    hint: '← → 或 y / n 切换选项 · Enter 确认 · Ctrl+C 取消',
  },
  {
    id: 'select',
    title: 'select',
    sourcePath: 'cmd/web_demo/demos/select.mbt',
    docPath: 'docs/components/select.md',
    mode: 'interactive',
    rows: 14,
    hint: '↑↓ / j k 上下移动（自动跳过禁用项）· Enter 提交',
  },
  {
    id: 'select-key',
    title: 'select_key',
    sourcePath: 'cmd/web_demo/demos/select_key.mbt',
    docPath: 'docs/components/select-key.md',
    mode: 'interactive',
    rows: 13,
    hint: '直接按 c / d / q 立即提交，无需再按回车',
  },
  {
    id: 'multiselect',
    title: 'multiselect',
    sourcePath: 'cmd/web_demo/demos/multiselect.mbt',
    docPath: 'docs/components/multiselect.md',
    mode: 'interactive',
    rows: 15,
    hint: '↑↓ 移动 · Space 勾选 · a 全选 · i 反选 · Enter 提交',
  },
  {
    id: 'group-multiselect',
    title: 'group_multiselect',
    sourcePath: 'cmd/web_demo/demos/group_multiselect.mbt',
    docPath: 'docs/components/group-multiselect.md',
    mode: 'interactive',
    rows: 18,
    hint: '↑↓ 移动 · 在分组标题按 Space 整组勾选/取消 · Enter 提交',
  },
  {
    id: 'autocomplete',
    title: 'autocomplete',
    sourcePath: 'cmd/web_demo/demos/autocomplete.mbt',
    docPath: 'docs/components/autocomplete.md',
    mode: 'interactive',
    rows: 16,
    hint: '直接打字实时筛选 · ↑↓ 选择 · Tab 补全 · Enter 提交',
  },
  {
    id: 'autocomplete-multiselect',
    title: 'autocomplete_multiselect',
    sourcePath: 'cmd/web_demo/demos/autocomplete_multiselect.mbt',
    docPath: 'docs/components/autocomplete-multiselect.md',
    mode: 'interactive',
    rows: 17,
    hint: '边搜边勾 · ↑↓ 移动 · Space 勾选 · Enter 提交已选集合',
  },
  {
    id: 'spinner',
    title: 'Spinner',
    sourcePath: 'cmd/web_demo/demos/spinner.mbt',
    docPath: 'docs/components/spinner.md',
    mode: 'async',
    rows: 12,
    hint: '实时运行 Dots 动效与 Timer 计时器 · 点击右上角或按 Enter 重播',
  },
  {
    id: 'progress',
    title: 'Progress',
    sourcePath: 'cmd/web_demo/demos/progress.mbt',
    docPath: 'docs/components/progress.md',
    mode: 'async',
    rows: 11,
    hint: '实时推进确定性进度条 · 点击右上角或按 Enter 重播',
  },
  {
    id: 'tasks',
    title: 'tasks',
    sourcePath: 'cmd/web_demo/demos/tasks.mbt',
    docPath: 'docs/components/tasks.md',
    mode: 'async',
    rows: 14,
    hint: '按顺序执行命名异步任务（自动跳过 enabled=false）· 按 Enter 重播',
  },
  {
    id: 'task-log',
    title: 'TaskLog',
    sourcePath: 'cmd/web_demo/demos/task_log.mbt',
    docPath: 'docs/components/task-log.md',
    mode: 'async',
    rows: 13,
    hint: '运行期最多显示 3 行滚动日志，成功后自动折叠 · 按 Enter 重播',
  },
  {
    id: 'stream-log',
    title: 'StreamLog',
    sourcePath: 'cmd/web_demo/demos/stream_log.mbt',
    docPath: 'docs/components/stream-log.md',
    mode: 'async',
    rows: 13,
    hint: '逐段流式输出并自动按宽度折行对齐导轨 · 按 Enter 重播',
  },
  {
    id: 'intro-outro-cancel',
    title: 'intro / outro / cancel',
    sourcePath: 'cmd/web_demo/demos/intro_outro_cancel.mbt',
    docPath: 'docs/components/intro-outro-cancel.md',
    mode: 'interactive',
    rows: 13,
    hint: '切换选项分别体验 outro 成功收尾与 cancel 取消效果',
  },
  {
    id: 'log',
    title: 'log_*',
    sourcePath: 'cmd/web_demo/demos/log.mbt',
    docPath: 'docs/components/log.md',
    mode: 'static',
    rows: 18,
    hint: '一次展示 6 级日志样式 · 点击右上角切换 Clack / Minimal 对比效果',
  },
  {
    id: 'note-and-box',
    title: 'note & box',
    sourcePath: 'cmd/web_demo/demos/note_and_box.mbt',
    docPath: 'docs/components/note-and-box.md',
    mode: 'static',
    rows: 20,
    hint: '自适应宽度边框与中文宽字符对齐 · 切换 Clack / Minimal 对比效果',
  },
];

const DEMO_BY_ID = new Map<string, ComponentDemoSpec>(
  COMPONENT_DEMOS.map((spec) => [spec.id, spec]),
);

export function getComponentDemoById(id: string): ComponentDemoSpec | undefined {
  return DEMO_BY_ID.get(id);
}

/** Resolves a docs repoPath (e.g. `docs/components/text.md`) to its registered component demo ID. */
export function getComponentDemoIdForDocPath(repoPath: string): string | null {
  if (!repoPath.startsWith('docs/components/') || !repoPath.endsWith('.md')) {
    return null;
  }
  const id = repoPath.slice('docs/components/'.length, -3);
  return DEMO_BY_ID.has(id) ? id : null;
}
