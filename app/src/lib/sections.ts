// How the Knowledge ("sources") tab groups the bundled files into readable sections.
// An entry can show a whole file, or one "## " section of a file. Editing a section
// writes it back into the same file, so the model still receives whole files.
import { files, getText, setText, getDefaultText, isImage } from './kb';

export type Entry = { id: string; title: string; file: string; heading?: string; hint?: string };
export type Folder = { id: string; title: string; icon: string; blurb: string; entries: Entry[] };

const g = 'recipe/guidelines.md';
const sa = 'research/gymbeam-hr-style-and-audience.md';
const part = (file: string, heading: string, title: string, hint?: string): Entry => ({ id: `${file}#${heading}`, title, file, heading, hint });
const whole = (file: string, title: string, hint?: string): Entry => ({ id: file, title, file, hint });

const FOLDERS: Folder[] = [
  {
    id: 'general', title: 'General guidelines', icon: '📏',
    blurb: 'Binding rules for every post: non-negotiables, voice, Croatian copy, claims.',
    entries: [
      part(g, '## 1.', 'Non-negotiables', 'Fail QA if broken'),
      part(g, '## 2.', 'Brand voice & Croatian copy rules'),
      part(g, '## 4.', 'Product facts & allowed claims', 'Label facts, EU health claims, MOXY warning'),
    ],
  },
  {
    id: 'post', title: 'Post guidelines', icon: '🖼️',
    blurb: 'How a post is built: caption structure, formats, post-type patterns, QA.',
    entries: [
      part(g, '## 3.', 'Caption structure'),
      part(g, '## 7.', 'Format specs (feed, carousel, story, reel)'),
      part(g, '## 8.', 'Post-type patterns by goal'),
      part(g, '## 9.', 'QA checklist', 'Phase 6 reads its checkboxes from here'),
    ],
  },
  {
    id: 'visual', title: 'Visual identity & image generation', icon: '🎨',
    blurb: 'Colours, logo, typography, photo style, and how scenes are prompted.',
    entries: [
      part(g, '## 5.', 'Visual identity'),
      part(g, '## 6.', 'Image generation conventions'),
    ],
  },
  {
    id: 'brand', title: 'Brand info', icon: '🏷️',
    blurb: 'Who GymBeam HR is: voice, product range, packaging, visual style (with sources).',
    entries: [
      part(sa, '## 1.', 'Brand voice and copy style'),
      part(sa, '## 2.', 'Product naming and range'),
      part(sa, '## 3.', 'Visual style'),
      part(sa, '## Update: packaging', 'Packaging (verified from product images)'),
    ],
  },
  {
    id: 'audience', title: 'Audience', icon: '👥',
    blurb: 'Target groups and personas.',
    entries: [part(sa, '## 4.', 'Target audience & personas')],
  },
  {
    id: 'feed', title: 'Instagram feed examples', icon: '📱',
    blurb: 'Real @gymbeamhr captions and screenshots the models learn the tone from.',
    entries: [whole('research/feed-captions.md', 'Real feed captions')],
  },
  {
    id: 'sources', title: 'Sources & open items', icon: '🔗',
    blurb: 'Links behind every [V] claim, and what still needs checking by hand.',
    entries: [
      whole('research/gymbeam-hr-sources.md', 'Source links'),
      part(sa, '## Sources still worth checking', 'Sources still worth checking'),
      part(g, '## 10.', 'Open items to verify by hand'),
    ],
  },
  {
    id: 'templates', title: 'Prompt templates (the recipe)', icon: '🧪',
    blurb: 'The prompts each phase sends. Edit the "## Prompt" block to change the recipe.',
    entries: [
      whole('recipe/templates/README.md', 'Run order & pick points'),
      whole('recipe/templates/01-concepts.md', '01 · Concepts (Plan)'),
      whole('recipe/templates/02-post.md', '02 · Single-image post'),
      whole('recipe/templates/02-carousel.md', '02 · Carousel'),
      whole('recipe/templates/02-reel.md', '02 · Reel / story'),
      whole('recipe/templates/_format-common.md', 'Shared block for 02 templates'),
    ],
  },
  { id: 'products', title: 'Product images', icon: '📦', blurb: 'Packshots and transparent cut-outs composited into posts.', entries: [] },
  { id: 'logos', title: 'Logos', icon: '✳️', blurb: 'Official logo files (black, white, orange).', entries: [] },
];

/** Folders with image folders filled from the file list, and an "Other" folder for anything unassigned. */
export function folders(): Folder[] {
  const all = files();
  const out = FOLDERS.map((f) => ({ ...f, entries: [...f.entries] }));
  const nice = (p: string) => {
    const n = p.split('/').pop()!;
    if (!isImage(p)) return n;
    const base = n.replace(/\.(png|jpe?g|webp|svg)$/i, '');
    const kind = /-transparent$/.test(base) ? ' · cut-out' : p.startsWith('assets/products/') ? ' · packshot' : /\.svg$/i.test(n) ? ' · SVG' : '';
    const t = base.replace(/-transparent$/, '').replace(/-/g, ' ');
    return t.charAt(0).toUpperCase() + t.slice(1) + kind;
  };
  const add = (id: string, p: string) => out.find((f) => f.id === id)!.entries.push(whole(p, nice(p)));
  for (const p of all) {
    if (p.startsWith('assets/products/')) add('products', p);
    else if (p.startsWith('assets/logos/')) add('logos', p);
    else if (p.startsWith('research/feed-screenshots/') && isImage(p)) add('feed', p);
  }
  const used = new Set(out.flatMap((f) => f.entries.map((e) => e.file)));
  const other = all.filter((p) => !used.has(p));
  if (other.length) out.push({ id: 'other', title: 'Other files', icon: '📄', blurb: 'Files not in a section above.', entries: other.map((p) => whole(p, p)) });
  return out;
}

function slice(text: string, heading: string): [number, number] | null {
  const lines = text.split('\n');
  const start = lines.findIndex((l) => l.startsWith(heading));
  if (start < 0) return null;
  let end = lines.findIndex((l, i) => i > start && /^## /.test(l));
  if (end < 0) end = lines.length;
  // drop a trailing "---" separator and blank lines (they belong between sections)
  while (end - 1 > start && /^(---)?\s*$/.test(lines[end - 1])) end--;
  const offs = (n: number) => lines.slice(0, n).reduce((a, l) => a + l.length + 1, 0);
  return [offs(start), offs(end) - 1];
}

export function readEntry(e: Entry, fromDefault = false): string {
  const t = fromDefault ? getDefaultText(e.file) : getText(e.file);
  if (!e.heading) return t;
  const s = slice(t, e.heading);
  return s ? t.slice(s[0], s[1]) : '';
}

export function writeEntry(e: Entry, v: string) {
  if (!e.heading) return setText(e.file, v);
  const t = getText(e.file);
  const s = slice(t, e.heading);
  setText(e.file, s ? t.slice(0, s[0]) + v.replace(/\n+$/, '') + t.slice(s[1]) : t + '\n\n' + v);
}

export const entryEdited = (e: Entry) => !isImage(e.file) && readEntry(e) !== readEntry(e, true);
