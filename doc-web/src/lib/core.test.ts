import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  computeCircularRevealGeometry,
  nextThemePreference,
  parseStoredTheme,
  resolveTheme,
  resolveThemeTransitionOrigin,
} from './theme';
import {
  computeSectionProgress,
  computeTimelineState,
} from './scrollTimeline';
import {
  extractHeadings,
  injectComponentDemoBlock,
  rehypeHeadingIds,
  resolveRelativeDocSlug,
  resolveRelativeRepoPath,
  slugifyHeading,
  stripFrontMatter,
  stripGuideNumberPrefix,
} from './markdown';
import {
  ALL_DOCS,
  DEFAULT_DOC_SLUG,
  DOC_SECTIONS,
  getDocBySlug,
  getDocNeighbors,
  searchDocs,
} from './docsCatalog';
import {
  COMPONENT_DEMOS,
  getComponentDemoById,
  getComponentDemoIdForDocPath,
} from './componentDemos';
import {
  TERMINAL_SCENARIOS,
  TOUR_AUTO_STEPS,
  getScenarioById,
  isDemoFinishedChunk,
} from './terminalScripts';
import { startClackComponentDemo, startClackSession } from './clackBridge';
import {
  DEFAULT_SMOOTH_SCROLL_CONFIG,
  accumulateScrollTarget,
  normalizeWheelDelta,
  softLimitWheelDelta,
  stepInertialScroll,
} from './smoothScroll';
import {
  highlightCodeLines,
  normalizeCodeLanguage,
} from './highlight';
import {
  INITIAL_PAN_ZOOM_STATE,
  applyPanDelta,
  clampScale,
  computePinchSnapshot,
  computeWheelZoomScale,
  stepPinchTransform,
  zoomAtPoint,
} from './panZoom';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../../..');

test('theme defaults to system and toggles with immediate visual change', () => {
  assert.equal(parseStoredTheme(null), 'system');
  assert.equal(resolveTheme('system', true), 'dark');
  assert.equal(resolveTheme('system', false), 'light');

  const step1Dark = nextThemePreference('system', true);
  assert.equal(step1Dark, 'light');
  assert.equal(resolveTheme(step1Dark, true), 'light');
  assert.equal(nextThemePreference(step1Dark, true), 'system');

  const step1Light = nextThemePreference('system', false);
  assert.equal(step1Light, 'dark');
  assert.equal(resolveTheme(step1Light, false), 'dark');
  assert.equal(nextThemePreference(step1Light, false), 'system');
});

test('circular View Transition origin and radius geometry cover full viewport from click or keyboard', () => {
  const viewport = { width: 1440, height: 900 };
  const buttonRect = { left: 1200, top: 14, width: 36, height: 36 };

  const pointerOrigin = resolveThemeTransitionOrigin(
    { clientX: 1215, clientY: 31, detail: 1 },
    buttonRect,
    viewport,
  );
  assert.deepEqual(pointerOrigin, { x: 1215, y: 31 });

  const keyboardOrigin = resolveThemeTransitionOrigin(
    { clientX: 0, clientY: 0, detail: 0 },
    buttonRect,
    viewport,
  );
  assert.deepEqual(keyboardOrigin, { x: 1218, y: 32 });

  const geom = computeCircularRevealGeometry(pointerOrigin, viewport);
  assert.equal(geom.x, 1215);
  assert.equal(geom.y, 31);
  assert.ok(Math.abs(geom.endRadius - Math.hypot(1215, 900 - 31)) < 0.001);

  const clamped = computeCircularRevealGeometry({ x: -40, y: 1200 }, viewport);
  assert.equal(clamped.x, 0);
  assert.equal(clamped.y, 900);
  assert.ok(Math.abs(clamped.endRadius - Math.hypot(1440, 900)) < 0.001);
});

test('scroll timeline computes bounded progress and active chapters', () => {
  assert.equal(computeSectionProgress(200, 2000, 800), 0);
  assert.equal(computeSectionProgress(-600, 2000, 800), 0.5);
  assert.equal(computeSectionProgress(-1600, 2000, 800), 1);

  const start = computeTimelineState(0, 5);
  assert.equal(start.activeIndex, 0);
  assert.equal(start.weights[0], 1);

  const mid = computeTimelineState(0.5, 5);
  assert.equal(mid.activeIndex, 2);
  assert.equal(mid.weights[2], 1);

  const end = computeTimelineState(1, 5);
  assert.equal(end.activeIndex, 4);
  assert.equal(end.weights[4], 1);
});

test('markdown heading extraction ignores fenced code blocks and deduplicates IDs', () => {
  const md = [
    '# Title',
    '## 快速开始',
    '```bash',
    '## not a heading',
    '```',
    '### 向导 `run_wizard` 编排',
    '## 快速开始',
  ].join('\n');

  const headings = extractHeadings(md);
  assert.equal(headings.length, 3);
  assert.equal(headings[0].id, slugifyHeading('快速开始'));
  assert.equal(headings[1].text, '向导 run_wizard 编排');
  assert.equal(headings[2].id, `${slugifyHeading('快速开始')}-1`);

  const ast: {
    type: string;
    children: Array<{
      type: string;
      tagName: string;
      properties: Record<string, unknown>;
      children: unknown[];
    }>;
  } = {
    type: 'root',
    children: [
      { type: 'element', tagName: 'h2', properties: {}, children: [{ type: 'text', value: '快速开始' }] },
      {
        type: 'element',
        tagName: 'h3',
        properties: {},
        children: [
          { type: 'text', value: '向导 ' },
          { type: 'element', tagName: 'code', children: [{ type: 'text', value: 'run_wizard' }] },
          { type: 'text', value: ' 编排' },
        ],
      },
      { type: 'element', tagName: 'h2', properties: {}, children: [{ type: 'text', value: '快速开始' }] },
    ],
  };
  rehypeHeadingIds()(ast as never);
  assert.deepEqual(
    ast.children.map((node) => node.properties.id),
    headings.map((h) => h.id),
  );
});

test('relative doc link resolution maps unmbt/clack guide and component markdown paths', () => {
  assert.deepEqual(
    resolveRelativeDocSlug('docs/guide/README.md', '01-getting-started.md'),
    { route: '/docs/guide/01-getting-started', hash: undefined },
  );
  assert.deepEqual(
    resolveRelativeDocSlug('docs/guide/README.md', '../components/README.md'),
    { route: '/docs/components/overview', hash: undefined },
  );
  assert.deepEqual(
    resolveRelativeDocSlug('docs/guide/02-prompts-and-validation.md', '../components/text.md'),
    { route: '/docs/components/text', hash: undefined },
  );
  assert.deepEqual(
    resolveRelativeDocSlug('docs/components/text.md', '../guide/04-wizard-flows.md#stepback'),
    { route: '/docs/guide/04-wizard-flows', hash: 'stepback' },
  );
  assert.deepEqual(
    resolveRelativeDocSlug('docs/components/README.md', 'spinner.md'),
    { route: '/docs/components/spinner', hash: undefined },
  );
  assert.deepEqual(
    resolveRelativeDocSlug('docs/guide/README.md', '../README.md'),
    { route: '/docs/guide/overview' },
  );
  // Anchored spec link outside guide/components returns null so renderer opens it on GitHub
  assert.equal(
    resolveRelativeDocSlug('docs/guide/08-cookbook-and-faq.md', '../README.md#sdd'),
    null,
  );
  assert.equal(
    resolveRelativeRepoPath('docs/guide/08-cookbook-and-faq.md', '../README.md'),
    'docs/README.md',
  );
  assert.equal(
    resolveRelativeDocSlug('docs/guide/README.md', 'https://github.com/unmbt/clack'),
    null,
  );

  assert.equal(
    stripFrontMatter('---\ntitle: demo\n---\n\n# unmbt/clack\n'),
    '# unmbt/clack\n',
  );
  assert.equal(stripFrontMatter('# No front matter\n'), '# No front matter\n');
});

test('docs catalog strictly contains guide and components docs and every file exists on disk', () => {
  const sectionIds = DOC_SECTIONS.map((s) => s.id);
  assert.deepEqual(sectionIds, ['guide', 'components']);
  assert.equal(ALL_DOCS.length, 30);
  assert.equal(DEFAULT_DOC_SLUG, 'guide/overview');

  for (const doc of ALL_DOCS) {
    assert.ok(
      doc.repoPath.startsWith('docs/guide/') || doc.repoPath.startsWith('docs/components/'),
      `unexpected doc path outside guide/components: ${doc.repoPath}`,
    );
    const absPath = path.join(repoRoot, doc.repoPath);
    assert.ok(fs.existsSync(absPath), `missing markdown file for ${doc.slug}: ${absPath}`);
  }

  assert.equal(getDocBySlug('guide/01-getting-started')?.repoPath, 'docs/guide/01-getting-started.md');
  assert.equal(getDocBySlug('components/spinner')?.repoPath, 'docs/components/spinner.md');

  const neighbors = getDocNeighbors('guide/01-getting-started');
  assert.equal(neighbors.prev?.slug, 'guide/overview');
  assert.equal(neighbors.next?.slug, 'guide/02-prompts-and-validation');

  const hits = searchDocs('Spinner', {
    'docs/components/spinner.md': 'Spinner and with_spinner async loading animation',
  });
  assert.ok(hits.length >= 1);
  assert.equal(hits[0].item.slug, 'components/spinner');
});

test('MoonBit-compiled JS bridge drives real Clack wizard (ClackTheme & MinimalTheme) cleanly', async () => {
  assert.equal(TERMINAL_SCENARIOS.length, 3);
  assert.equal(getScenarioById('tour').id, 'tour');
  assert.equal(getScenarioById('minimal').minimal, true);
  assert.ok(TOUR_AUTO_STEPS.some((s) => s.data === '\x1b[Z'));
  assert.equal(isDemoFinishedChunk('└  Demo complete!'), true);
  assert.equal(isDemoFinishedChunk('◆  Package name'), false);

  const chunks: string[] = [];
  const session = startClackSession({
    onWrite: (chunk) => chunks.push(chunk),
    cols: 80,
    rows: 24,
    minimal: false,
  });

  // Drive the real MoonBit wizard: type name -> Enter -> Down -> Shift+Tab -> append -> Enter -> Enter
  await new Promise((r) => setTimeout(r, 40));
  session.pushInput('demo');
  session.pushInput('\r');
  await new Promise((r) => setTimeout(r, 40));
  session.pushInput('\x1b[B');
  session.pushInput('\x1b[Z');
  await new Promise((r) => setTimeout(r, 40));
  session.pushInput('-cli');
  session.pushInput('\r');
  await new Promise((r) => setTimeout(r, 40));
  session.pushInput('\r');
  await new Promise((r) => setTimeout(r, 450));

  const output = chunks.join('');
  assert.ok(output.includes('unmbt/clack'), 'expected intro banner from real MoonBit demo');
  assert.ok(output.includes('demo-cli'), 'expected StepBack-edited package name in summary');
  assert.ok(output.includes('Demo complete!'), 'expected outro completion line');

  session.cancel();
  assert.equal(session.isClosed(), true);
});

test('all 20 component demos exist on disk, inject cleanly into docs, and run via MoonBit JS bridge', async () => {
  assert.equal(COMPONENT_DEMOS.length, 20);
  assert.equal(stripGuideNumberPrefix('01 快速开始'), '快速开始');
  assert.equal(stripGuideNumberPrefix('指南总览'), '指南总览');
  assert.equal(getComponentDemoIdForDocPath('docs/components/README.md'), null);
  assert.equal(getComponentDemoIdForDocPath('docs/components/text.md'), 'text');

  for (const spec of COMPONENT_DEMOS) {
    assert.equal(getComponentDemoById(spec.id)?.sourcePath, spec.sourcePath);
    const srcAbs = path.join(repoRoot, spec.sourcePath);
    const docAbs = path.join(repoRoot, spec.docPath);
    assert.ok(fs.existsSync(srcAbs), `missing MoonBit demo source: ${srcAbs}`);
    assert.ok(fs.existsSync(docAbs), `missing component doc: ${docAbs}`);

    const docRaw = fs.readFileSync(docAbs, 'utf8');
    const injected = injectComponentDemoBlock(docRaw, spec.id);
    assert.ok(
      injected.includes(`\`\`\`clack-demo\n${spec.id}\n\`\`\``),
      `expected clack-demo fence injected into ${spec.docPath}`,
    );
  }

  // Interactive component demo: text -> type project name -> Enter -> onDone fires
  const textChunks: string[] = [];
  let textDone = false;
  const textSession = startClackComponentDemo({
    demoId: 'text',
    onWrite: (c) => textChunks.push(c),
    onDone: () => {
      textDone = true;
    },
    cols: 80,
    rows: 12,
    minimal: false,
  });
  await new Promise((r) => setTimeout(r, 40));
  textSession.pushInput('hello-cli\r');
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(textDone, true, 'expected text component demo onDone callback');
  assert.ok(textChunks.join('').includes('hello-cli'), 'expected typed input in text demo output');
  textSession.cancel();

  // Static component demo: log -> runs immediately in MinimalTheme -> onDone fires
  const logChunks: string[] = [];
  let logDone = false;
  const logSession = startClackComponentDemo({
    demoId: 'log',
    onWrite: (c) => logChunks.push(c),
    onDone: () => {
      logDone = true;
    },
    cols: 80,
    rows: 18,
    minimal: true,
  });
  await new Promise((r) => setTimeout(r, 80));
  assert.equal(logDone, true, 'expected log component demo onDone callback');
  assert.ok(logChunks.join('').includes('日志输出演示完成'), 'expected outro line from log demo');
  logSession.cancel();
});

test('smooth scroll soft-limits fast wheel bursts and caps maximum vertical velocity', () => {
  assert.equal(normalizeWheelDelta(3, 1, 900), 108);
  assert.ok(softLimitWheelDelta(1200, 190) <= 190);
  assert.ok(softLimitWheelDelta(-1200, 190) >= -190);
  assert.ok(Math.abs(softLimitWheelDelta(20, 190) - 20) < 0.5);

  const boundedTarget = accumulateScrollTarget(500, 1100, 180, 5000, 680);
  assert.equal(boundedTarget, 1180);

  const dtMs = 16;
  const maxAllowedStep = DEFAULT_SMOOTH_SCROLL_CONFIG.maxVelocityPxPerSec * (dtMs / 1000);
  const step = stepInertialScroll(0, 5000, dtMs, DEFAULT_SMOOTH_SCROLL_CONFIG);
  assert.equal(step.settled, false);
  assert.ok(step.nextY <= maxAllowedStep + 0.001);

  const done = stepInertialScroll(99.8, 100, 16, DEFAULT_SMOOTH_SCROLL_CONFIG);
  assert.equal(done.settled, true);
  assert.equal(done.nextY, 100);
});

test('shiki highlighter normalizes aliases and produces dual-theme syntax tokens losslessly', () => {
  assert.equal(normalizeCodeLanguage('sh'), 'bash');
  assert.equal(normalizeCodeLanguage('YML'), 'yaml');
  assert.equal(normalizeCodeLanguage('mbt'), 'moonbit');
  assert.equal(normalizeCodeLanguage('ps1'), 'powershell');
  assert.equal(normalizeCodeLanguage('jsonc'), 'json');
  assert.equal(normalizeCodeLanguage('text'), null);
  assert.equal(normalizeCodeLanguage('unknown-lang'), null);

  const samples: Array<{ lang: string; code: string }> = [
    { lang: 'bash', code: 'moon add unmbt/clack\nmoon test' },
    { lang: 'json', code: '{\n  "theme": "clack",\n  "guide": true\n}' },
    { lang: 'yaml', code: 'name: Deploy Docs\non:\n  push:\n    branches: [master]' },
    { lang: 'moonbit', code: 'pub async fn ask() -> Unit {\n  @clack.intro("hello")\n}' },
    { lang: 'powershell', code: 'irm https://example.com/install.ps1 | iex' },
  ];

  for (const sample of samples) {
    const res = highlightCodeLines(sample.code, sample.lang);
    assert.equal(res.language, sample.lang);
    const roundTripped = res.lines.map((line) => line.map((t) => t.content).join('')).join('\n');
    assert.equal(roundTripped, sample.code);

    const flatTokens = res.lines.flat();
    const lightColors = new Set(flatTokens.map((t) => t.lightColor).filter(Boolean));
    const darkColors = new Set(flatTokens.map((t) => t.darkColor).filter(Boolean));
    assert.ok(lightColors.size >= 2, `expected multiple light token colors for ${sample.lang}`);
    assert.ok(darkColors.size >= 2, `expected multiple dark token colors for ${sample.lang}`);
  }

  const plain = highlightCodeLines('hello\nworld', 'text');
  assert.equal(plain.language, null);
  assert.equal(plain.lines.length, 2);
  assert.equal(plain.lines[0][0].content, 'hello');
});

test('pan-zoom gesture math anchors focal point on wheel zoom and supports two-finger pinch + pan', () => {
  assert.equal(clampScale(0.05), 0.4);
  assert.equal(clampScale(20), 6);

  assert.ok(computeWheelZoomScale(1, -120) > 1);
  assert.ok(computeWheelZoomScale(1, 120) < 1);

  const center = { x: 500, y: 400 };
  const focal = { x: 700, y: 500 };
  const zoomed = zoomAtPoint(INITIAL_PAN_ZOOM_STATE, 2, focal, center);
  assert.equal(zoomed.scale, 2);
  assert.equal(zoomed.x, -200);
  assert.equal(zoomed.y, -100);

  const panned = applyPanDelta(zoomed, 35, -20);
  assert.equal(panned.x, -165);
  assert.equal(panned.y, -120);

  const startPinch = computePinchSnapshot({ x: 450, y: 400 }, { x: 550, y: 400 });
  const endPinch = computePinchSnapshot({ x: 420, y: 430 }, { x: 620, y: 430 });
  assert.equal(startPinch.distance, 100);
  assert.deepEqual(startPinch.midpoint, { x: 500, y: 400 });
  assert.equal(endPinch.distance, 200);
  assert.deepEqual(endPinch.midpoint, { x: 520, y: 430 });

  const pinched = stepPinchTransform(INITIAL_PAN_ZOOM_STATE, startPinch, endPinch, center);
  assert.equal(pinched.scale, 2);
  assert.equal(pinched.x, 20);
  assert.equal(pinched.y, 30);
});
