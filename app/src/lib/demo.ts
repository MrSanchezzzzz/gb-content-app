// Pre-baked demo runs (public/demo/): the full recipe executed once, phase by phase,
// with human picks at each step. Seeded into localStorage + IndexedDB on first launch
// so a reviewer can click through every phase and download the ZIPs without API keys.
import { load, save, blobs } from './storage';
import { saveRunRaw, type Run } from './run';

const DEMO = import.meta.env.BASE_URL + 'demo/';
type Manifest = { runs: { id: string; run: string; blobs: Record<string, string> }[] };

async function fetchManifest(): Promise<Manifest | null> {
  try {
    const r = await fetch(DEMO + 'manifest.json');
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

async function loadOne(m: Manifest['runs'][number]) {
  const run: Run = await fetch(DEMO + m.run).then((r) => r.json());
  for (const [key, file] of Object.entries(m.blobs)) {
    await blobs.set(key, await fetch(DEMO + file).then((r) => r.blob()));
  }
  saveRunRaw(run);
}

/** First launch only: seed demo runs that were never seeded before (a deleted demo stays deleted). */
export async function seedDemo(): Promise<number> {
  const seeded = load<string[]>('demo.seeded', []);
  const m = await fetchManifest();
  if (!m) return 0;
  let n = 0;
  for (const r of m.runs) {
    if (seeded.includes(r.id)) continue;
    await loadOne(r);
    seeded.push(r.id);
    n++;
  }
  save('demo.seeded', seeded);
  return n;
}

/** Restore all demo runs to their bundled state (overwrites edits made to them). */
export async function reloadDemo(): Promise<number> {
  const m = await fetchManifest();
  if (!m) return 0;
  for (const r of m.runs) await loadOne(r);
  save('demo.seeded', m.runs.map((r) => r.id));
  return m.runs.length;
}
