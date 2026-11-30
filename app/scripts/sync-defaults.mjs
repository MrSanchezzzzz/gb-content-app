// Copies the recipe, research and assets folders that sit next to this app
// (../recipe, ../research, ../assets) into public/defaults and writes a manifest.
// If those folders are missing (e.g. the app folder was shipped alone), the
// existing public/defaults is kept as-is.
import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync, rmSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const appDir = join(dirname(fileURLToPath(import.meta.url)), '..');
const rootDir = join(appDir, '..');
const outDir = join(appDir, 'public', 'defaults');
const folders = ['recipe', 'research', 'assets'];

if (folders.every((f) => existsSync(join(rootDir, f)))) {
  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  for (const f of folders) cpSync(join(rootDir, f), join(outDir, f), { recursive: true, dereference: true });
  console.log('[sync-defaults] copied', folders.join(', '), 'from', rootDir);
} else if (!existsSync(outDir)) {
  console.error('[sync-defaults] no ../recipe etc. and no public/defaults: nothing to bundle');
  process.exit(1);
} else {
  console.log('[sync-defaults] using bundled public/defaults');
}

const files = [];
(function walk(dir) {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name !== 'manifest.json' && !name.startsWith('.')) files.push(relative(outDir, p).split('\\').join('/'));
  }
})(outDir);
writeFileSync(join(outDir, 'manifest.json'), JSON.stringify({ files }, null, 2));
console.log('[sync-defaults]', files.length, 'files in manifest');
