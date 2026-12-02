/*
 * Loads the real MoonBit component demo source files (`cmd/web_demo/demos/*.mbt`)
 * via Vite raw imports so the code shown in ComponentDemoCard is always 100%
 * identical to the compiled code running in xterm.js (single source of truth).
 */
const demoSourceGlob = import.meta.glob<string>('../../../cmd/web_demo/demos/*.mbt', {
  query: '?raw',
  import: 'default',
});

function normalizeRepoPath(vitePath: string): string {
  const idx = vitePath.indexOf('/cmd/');
  if (idx !== -1) return vitePath.slice(idx + 1);
  return vitePath.replace(/^(\.\.\/)+/, '');
}

const SOURCE_LOADERS: Record<string, () => Promise<string>> = {};
for (const [key, loader] of Object.entries(demoSourceGlob)) {
  SOURCE_LOADERS[normalizeRepoPath(key)] = loader;
}

const cache = new Map<string, string>();
const inflight = new Map<string, Promise<string>>();

export function getCachedDemoSource(sourcePath: string): string | undefined {
  return cache.get(sourcePath);
}

export function loadDemoSource(sourcePath: string): Promise<string> {
  const cached = cache.get(sourcePath);
  if (cached !== undefined) return Promise.resolve(cached);
  const pending = inflight.get(sourcePath);
  if (pending) return pending;

  const loader = SOURCE_LOADERS[sourcePath];
  if (!loader) {
    cache.set(sourcePath, '');
    return Promise.resolve('');
  }

  const promise = loader()
    .then((raw) => {
      const cleaned = raw.replace(/\r\n/g, '\n').trimEnd();
      cache.set(sourcePath, cleaned);
      inflight.delete(sourcePath);
      return cleaned;
    })
    .catch(() => {
      inflight.delete(sourcePath);
      return '';
    });

  inflight.set(sourcePath, promise);
  return promise;
}
