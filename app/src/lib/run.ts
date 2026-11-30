import { load, save, remove, listKeys, blobs } from './storage';
import type { Frame } from './compose';

export type LogEntry = { at: string; phase: string; kind: 'llm' | 'image' | 'human' | 'info'; detail: Record<string, unknown> };
export type Scene = {
  id: string;
  prompt: string;
  negative: string;
  aspect: '4:5' | '9:16';
  attempts: string[]; // IndexedDB keys
  selected: number;
};
export type Run = {
  id: string;
  createdAt: string;
  updatedAt: string;
  brief: {
    postNumber: string;
    product: string; // assets/products/...-transparent.png
    productName: string;
    type: 'post' | 'carousel' | 'reel' | 'story';
    goal: string;
    audience: string;
    season: string;
    notes: string;
    links: string;
    slides: string;
    duration: string;
    production: string;
    references: string[]; // IndexedDB keys of uploaded reference images
  };
  briefConfirmed?: boolean;
  analysis?: { text: string; source: 'bundled' | 'generated' };
  concepts?: { raw: string; parsed?: any; prompt: string };
  conceptChoice?: { id: string; edits: string };
  variants?: { raw: string; parsed?: any; prompt: string };
  variantChoice?: { id: string; edits: string };
  scenes?: Scene[];
  frames?: Frame[];
  caption?: string;
  qa?: { checks: Record<string, boolean>; notes: string; review?: string };
  log: LogEntry[];
  demo?: boolean; // pre-baked demo run from public/demo/
};

export const PHASES = [
  { key: 'brief', label: '1. Brief' },
  { key: 'analysis', label: '2. Brand analysis' },
  { key: 'plan', label: '3. Plan: concepts' },
  { key: 'copy', label: '4. Generation: copy & art direction' },
  { key: 'visuals', label: '5. Generation: visuals & layout' },
  { key: 'qa', label: '6. QA & delivery' },
] as const;

/** Furthest phase whose inputs exist; used to resume. */
export function resumePhase(r: Run): number {
  if (!r.briefConfirmed) return 0;
  if (!r.analysis) return 1;
  if (!r.conceptChoice) return 2;
  if (!r.variantChoice) return 3;
  if (!r.frames) return 4;
  return r.qa ? 5 : 4;
}
export function phaseDone(r: Run, i: number): boolean {
  return [!!r.briefConfirmed, !!r.analysis, !!r.conceptChoice, !!r.variantChoice, !!r.frames, !!r.qa?.review || Object.values(r.qa?.checks ?? {}).some(Boolean)][i];
}

export function newRun(product: string, productName: string): Run {
  const now = new Date().toISOString();
  return {
    id: now.slice(0, 10) + '_' + Math.random().toString(36).slice(2, 7),
    createdAt: now,
    updatedAt: now,
    brief: {
      postNumber: '1',
      product,
      productName,
      type: 'post',
      goal: 'product interest',
      audience: '',
      season: new Date().toLocaleDateString('hr-HR', { month: 'long', year: 'numeric' }),
      notes: '',
      links: 'https://gymbeam.hr/ · https://www.instagram.com/gymbeamhr/',
      slides: '6',
      duration: '15',
      production: 'motion-graphics',
      references: [],
    },
    log: [],
  };
}

export const listRuns = (): Run[] =>
  listKeys('run.')
    .map((k) => load<Run | null>(k, null))
    .filter((r): r is Run => !!r)
    .sort((a, b) => (+a.brief.postNumber || 99) - (+b.brief.postNumber || 99) || a.createdAt.localeCompare(b.createdAt));
export const getRun = (id: string) => load<Run | null>('run.' + id, null);
export function saveRun(r: Run) {
  r.updatedAt = new Date().toISOString();
  save('run.' + r.id, r);
}
/** Save as-is (keeps updatedAt), used when seeding demo runs. */
export const saveRunRaw = (r: Run) => save('run.' + r.id, r);
export async function deleteRun(id: string) {
  remove('run.' + id);
  await blobs.delPrefix(`run/${id}/`);
}
export function addLog(r: Run, e: Omit<LogEntry, 'at'>) {
  r.log = [...r.log, { ...e, at: new Date().toISOString() }];
}

export function chosenConcept(r: Run): any {
  return r.concepts?.parsed?.concepts?.find((c: any) => c.id === r.conceptChoice?.id);
}
export function chosenVariant(r: Run): any {
  return r.variants?.parsed?.variants?.find((v: any) => v.id === r.variantChoice?.id);
}
