// Knowledge base: the bundled defaults (recipe, research, assets) plus the user's
// local overrides. Text overrides live in localStorage, image overrides in IndexedDB.
import { load, save, remove, blobs } from './storage';

export const BASE = import.meta.env.BASE_URL + 'defaults/';
let manifest: string[] = [];
const defaultText = new Map<string, string>();

export const isText = (p: string) => /\.(md|txt|ya?ml|json)$/i.test(p);
export const isImage = (p: string) => /\.(png|jpe?g|webp|svg)$/i.test(p);

export async function initKb() {
  const m = await fetch(BASE + 'manifest.json').then((r) => r.json());
  manifest = m.files as string[];
  await Promise.all(
    manifest.filter(isText).map(async (p) => defaultText.set(p, await fetch(BASE + p).then((r) => r.text()))),
  );
}

export function files(): string[] {
  const extra = load<string[]>('kb.extraFiles', []);
  return [...manifest, ...extra.filter((e) => !manifest.includes(e))];
}

export function getDefaultText(p: string) {
  return defaultText.get(p) ?? '';
}
export function getText(p: string): string {
  return load<string | null>('kb.text.' + p, null) ?? getDefaultText(p);
}
export function setText(p: string, v: string) {
  save('kb.text.' + p, v);
}
export function isOverridden(p: string) {
  return load<string | null>('kb.text.' + p, null) != null || load<string[]>('kb.imgOverrides', []).includes(p);
}
export async function resetFile(p: string) {
  remove('kb.text.' + p);
  const ov = load<string[]>('kb.imgOverrides', []);
  if (ov.includes(p)) {
    await blobs.del('kb/' + p);
    save('kb.imgOverrides', ov.filter((x) => x !== p));
  }
  const extra = load<string[]>('kb.extraFiles', []);
  if (extra.includes(p)) save('kb.extraFiles', extra.filter((x) => x !== p));
}
export async function resetAll() {
  for (const p of files()) await resetFile(p);
}

/** Replace a bundled image, or add a new one (e.g. a new product cut-out). */
export async function putImage(p: string, b: Blob) {
  await blobs.set('kb/' + p, b);
  const ov = load<string[]>('kb.imgOverrides', []);
  if (!ov.includes(p)) save('kb.imgOverrides', [...ov, p]);
  if (!manifest.includes(p)) {
    const extra = load<string[]>('kb.extraFiles', []);
    if (!extra.includes(p)) save('kb.extraFiles', [...extra, p]);
  }
}

export async function getImageBlob(p: string): Promise<Blob> {
  const b = await blobs.get('kb/' + p);
  if (b) return b;
  return fetch(BASE + p).then((r) => r.blob());
}

export async function getImageUrl(p: string): Promise<string> {
  const b = await blobs.get('kb/' + p);
  return b ? URL.createObjectURL(b) : BASE + p;
}

/** Product cut-outs: every assets/products/*-transparent.png */
export function productFiles(): string[] {
  return files().filter((f) => f.startsWith('assets/products/') && /-transparent\.png$/i.test(f));
}
export function productLabel(p: string) {
  return p.replace('assets/products/', '').replace(/-transparent\.png$/i, '');
}
