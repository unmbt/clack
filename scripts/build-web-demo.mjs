import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const builtJsPath = path.join(
  repoRoot,
  '_build',
  'js',
  'release',
  'build',
  'cmd',
  'web_demo',
  'web_demo.js',
);
const targetDir = path.join(repoRoot, 'doc-web', 'src', 'generated');
const targetPath = path.join(targetDir, 'clack_web_demo.mjs');

const moonBin = process.platform === 'win32' ? 'moon.exe' : 'moon';
console.log('[build-web-demo] Building cmd/web_demo (--target js --release)...');
execFileSync(moonBin, ['build', 'cmd/web_demo', '--target', 'js', '--release'], {
  cwd: repoRoot,
  stdio: 'inherit',
});

if (!fs.existsSync(builtJsPath)) {
  throw new Error(`Expected MoonBit JS artifact not found: ${builtJsPath}`);
}

fs.mkdirSync(targetDir, { recursive: true });
fs.copyFileSync(builtJsPath, targetPath);

const sizeKb = (fs.statSync(targetPath).size / 1024).toFixed(1);
console.log(`[build-web-demo] Synced ${path.relative(repoRoot, targetPath)} (${sizeKb} KB)`);
