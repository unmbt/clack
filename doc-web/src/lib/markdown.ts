export interface DocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export interface ChangelogEntry {
  text: string;
  commitHash?: string;
  commitUrl?: string;
  author?: string;
}

export interface ChangelogGroup {
  title: string;
  items: ChangelogEntry[];
}

export interface ChangelogRelease {
  version: string;
  date: string;
  groups: ChangelogGroup[];
}

/**
 * Strips leading YAML front matter (`---\n...\n---`) from Markdown documents
 * such as Agent Skill files (`SKILL.md`).
 */
export function stripFrontMatter(markdown: string): string {
  const normalized = markdown.replace(/^\uFEFF/, '');
  const match = /^---\r?\n[\s\S]*?\r?\n---(?:\r?\n|$)/.exec(normalized);
  return match ? normalized.slice(match[0].length).replace(/^\r?\n/, '') : markdown;
}

/**
 * Strips numeric chapter prefixes (e.g. `01 快速开始` -> `快速开始`) from guide H1 titles
 * on the web portal so headings stay visually consistent with the clean sidebar.
 */
export function stripGuideNumberPrefix(title: string): string {
  return title.replace(/^\d{2}\s+/, '');
}

const PREVIEW_SECTION_RE = /(^##\s+终端渲染预览\r?\n\r?\n)```text\r?\n[\s\S]*?\r?\n```/m;

/**
 * Replaces the static ASCII art preview fence inside `## 终端渲染预览` with a live
 * `clack-demo` fence when rendering a component doc on the web portal, keeping the
 * underlying GitHub Markdown files 100% pure and readable.
 */
export function injectComponentDemoBlock(markdown: string, demoId: string | null): string {
  if (!demoId) return markdown;
  if (!PREVIEW_SECTION_RE.test(markdown)) return markdown;
  return markdown.replace(PREVIEW_SECTION_RE, `$1\`\`\`clack-demo\n${demoId}\n\`\`\``);
}

/**
 * Deterministically converts a heading (Chinese or English) into an HTML id.
 */
export function slugifyHeading(text: string): string {
  const cleaned = text
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_~]/g, '')
    .trim()
    .toLowerCase();

  return cleaned
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function createHeadingIdFactory() {
  const counts = new Map<string, number>();
  let index = 0;
  return (rawText: string): string => {
    index += 1;
    const baseId = slugifyHeading(rawText) || `section-${index}`;
    const seen = counts.get(baseId) ?? 0;
    counts.set(baseId, seen + 1);
    return seen === 0 ? baseId : `${baseId}-${seen}`;
  };
}

interface HastNode {
  type?: string;
  tagName?: string;
  value?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
}

function getHastText(node: HastNode): string {
  if (node.type === 'text' && typeof node.value === 'string') {
    return node.value;
  }
  if (Array.isArray(node.children)) {
    return node.children.map(getHastText).join('');
  }
  return '';
}

/**
 * Pure rehype plugin that assigns deterministic heading IDs to h2/h3 nodes
 * inside the unified AST pipeline (immune to React StrictMode double-renders).
 */
export function rehypeHeadingIds() {
  return (tree: HastNode) => {
    const nextId = createHeadingIdFactory();
    const visit = (node: HastNode) => {
      if (
        node.type === 'element' &&
        (node.tagName === 'h2' || node.tagName === 'h3')
      ) {
        const text = getHastText(node).trim();
        node.properties = node.properties ?? {};
        node.properties.id = nextId(text);
      }
      if (Array.isArray(node.children)) {
        for (const child of node.children) {
          visit(child);
        }
      }
    };
    visit(tree);
  };
}

/**
 * Extracts H2 and H3 headings from Markdown while ignoring fenced code blocks.
 */
export function extractHeadings(markdown: string): DocHeading[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const headings: DocHeading[] = [];
  const nextId = createHeadingIdFactory();
  let inFence = false;
  let fenceChar = '';

  for (const line of lines) {
    const trimmed = line.trimStart();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      const marker = trimmed.slice(0, 3);
      if (!inFence) {
        inFence = true;
        fenceChar = marker[0];
      } else if (marker[0] === fenceChar) {
        inFence = false;
        fenceChar = '';
      }
      continue;
    }
    if (inFence) continue;

    const match = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line);
    if (!match) continue;

    const level = match[1].length as 2 | 3;
    const rawText = match[2]
      .replace(/`([^`]+)`/g, '$1')
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
      .replace(/[*~]/g, '')
      .replace(/(^|\s)_+|_+(\s|$)/g, '$1$2')
      .trim();

    const id = nextId(rawText);
    headings.push({ id, text: rawText, level });
  }

  return headings;
}

/**
 * Resolves a relative path against the current repository Markdown file path.
 */
export function resolveRelativeRepoPath(currentDocPath: string, targetPath: string): string {
  const baseParts = currentDocPath.split('/').slice(0, -1);
  const relParts = targetPath.split('/');
  const combined = [...baseParts];

  for (const part of relParts) {
    if (!part || part === '.') continue;
    if (part === '..') {
      combined.pop();
    } else {
      combined.push(part);
    }
  }

  return combined.join('/');
}

/**
 * Resolves a relative Markdown link inside a doc page to an internal doc slug
 * (covering `docs/guide/*` and `docs/components/*`), or returns null for external
 * links and uncatalogued repository files.
 */
export function resolveRelativeDocSlug(
  currentDocPath: string,
  href: string,
): { route: string; hash?: string } | null {
  if (!href || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('mailto:')) {
    return null;
  }
  if (href.startsWith('#')) {
    return { route: '', hash: href.slice(1) };
  }

  const [rawPath, hash] = href.split('#');
  const normalizedTarget = rawPath.trim();
  if (!normalizedTarget || !normalizedTarget.endsWith('.md')) {
    return null;
  }

  const resolvedPath = resolveRelativeRepoPath(currentDocPath, normalizedTarget);

  if (resolvedPath === 'docs/guide/README.md') {
    return { route: '/docs/guide/overview', hash };
  }
  if (resolvedPath.startsWith('docs/guide/') && resolvedPath.endsWith('.md')) {
    const file = resolvedPath.slice('docs/guide/'.length, -3);
    return { route: `/docs/guide/${file}`, hash };
  }
  if (resolvedPath === 'docs/components/README.md') {
    return { route: '/docs/components/overview', hash };
  }
  if (resolvedPath.startsWith('docs/components/') && resolvedPath.endsWith('.md')) {
    const file = resolvedPath.slice('docs/components/'.length, -3);
    return { route: `/docs/components/${file}`, hash };
  }
  // Breadcrumb "← 返回文档中心" without a specific spec anchor stays inside the docs portal
  if (resolvedPath === 'docs/README.md' && !hash) {
    return { route: '/docs/guide/overview' };
  }

  return null;
}

/**
 * Parses a standard Keep-a-Changelog / Changesets CHANGELOG.md into structured releases.
 */
export function parseChangelog(markdown: string): ChangelogRelease[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const releases: ChangelogRelease[] = [];
  let currentRelease: ChangelogRelease | null = null;
  let currentGroup: ChangelogGroup | null = null;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    const releaseMatch = /^##\s+([^\s]+)(?:\s*-\s*(.+))?$/.exec(line);
    if (releaseMatch) {
      currentRelease = {
        version: releaseMatch[1].trim(),
        date: (releaseMatch[2] ?? '').trim(),
        groups: [],
      };
      releases.push(currentRelease);
      currentGroup = null;
      continue;
    }

    const groupMatch = /^###\s+(.+)$/.exec(line);
    if (groupMatch && currentRelease) {
      currentGroup = {
        title: groupMatch[1].trim(),
        items: [],
      };
      currentRelease.groups.push(currentGroup);
      continue;
    }

    const itemMatch = /^-\s+(.+)$/.exec(line);
    if (itemMatch && currentRelease) {
      if (!currentGroup) {
        currentGroup = { title: 'Changes', items: [] };
        currentRelease.groups.push(currentGroup);
      }
      const body = itemMatch[1];

      // Pattern 1: [`2095fc4`](url) Thanks [@User](url)! - Description
      const leadingCommit = /^\[`([0-9a-f]{7,12})`\]\(([^)]+)\)(?:\s+Thanks\s+\[@([^\]]+)\]\([^)]+\)!)?\s*-\s*(.+)$/.exec(body);
      if (leadingCommit) {
        currentGroup.items.push({
          commitHash: leadingCommit[1],
          commitUrl: leadingCommit[2],
          author: leadingCommit[3],
          text: leadingCommit[4].trim(),
        });
        continue;
      }

      // Pattern 2: Description ([badcec44](url))
      const trailingCommit = /^(.+?)\s*\(\[([0-9a-f]{7,12})\]\(([^)]+)\)\)\s*$/.exec(body);
      if (trailingCommit) {
        currentGroup.items.push({
          text: trailingCommit[1].trim(),
          commitHash: trailingCommit[2],
          commitUrl: trailingCommit[3],
        });
        continue;
      }

      currentGroup.items.push({ text: body });
    }
  }

  return releases;
}
