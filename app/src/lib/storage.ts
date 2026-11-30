// localStorage is the "backend" for all text state (settings, edited defaults, runs).
// Binary images (generated scenes, uploaded/replaced assets, rendered slides) go to
// IndexedDB because localStorage is limited to ~5 MB.
import { get, set, del, keys } from 'idb-keyval';

const PREFIX = 'gbrecipe.';

export function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(PREFIX + key);
    return raw == null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown) {
  localStorage.setItem(PREFIX + key, JSON.stringify(value));
}

export function remove(key: string) {
  localStorage.removeItem(PREFIX + key);
}

export function listKeys(prefix: string): string[] {
  const out: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX + prefix)) out.push(k.slice(PREFIX.length));
  }
  return out;
}

export const blobs = {
  get: (key: string) => get<Blob>(key),
  set: (key: string, b: Blob) => set(key, b),
  del: (key: string) => del(key),
  async delPrefix(prefix: string) {
    for (const k of await keys()) if (typeof k === 'string' && k.startsWith(prefix)) await del(k);
  },
};

const urlCache = new Map<string, string>();
export async function blobUrl(key: string): Promise<string | undefined> {
  const b = await blobs.get(key);
  if (!b) return undefined;
  const old = urlCache.get(key);
  if (old) URL.revokeObjectURL(old);
  const u = URL.createObjectURL(b);
  urlCache.set(key, u);
  return u;
}
