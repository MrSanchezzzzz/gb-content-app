// Turns the chosen 02-* variant (YAML) into editable layout frames + scene prompts.
import type { Frame, LogoPos } from './compose';
import type { Run, Scene } from './run';
import { chosenVariant } from './run';

const s = (v: unknown) => (v == null ? '' : String(v)).trim();

function placement(text: string, story: boolean): { x: number; y: number; h: number } {
  const t = text.toLowerCase();
  const x = /left/.test(t) ? 28 : /right/.test(t) ? 72 : 50;
  const pct = t.match(/(\d{2})\s*%/);
  const h = pct ? Math.min(60, Math.max(20, +pct[1])) : story ? 32 : 40;
  return { x, y: story ? 78 : 92, h };
}
function logoFrom(text: string, bg: Frame['bg']): Frame['logo'] {
  const t = text.toLowerCase();
  const pos = (['top-left', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'] as LogoPos[]).find((p) => t.includes(p)) ??
    (t.includes('top') && t.includes('right') ? 'top-right' : t.includes('top') ? 'top-left' : 'bottom-left');
  const pct = t.match(/(\d{2})\s*%/);
  const variant = t.includes('orange') && bg === 'light' ? 'orange' : bg === 'light' ? 'black' : 'white';
  return { variant, pos, width: pct ? Math.min(30, +pct[1]) : 22 };
}
function bgFrom(text: string, hasScene: boolean): Frame['bg'] {
  const t = text.toLowerCase();
  if (hasScene && /photo|scene|image|full-bleed|overlay/.test(t)) return 'scene';
  if (/orange|#ff8c32/.test(t) && !/black|dark|#1/.test(t)) return 'orange';
  if (/white|light/.test(t) && !/dark|black/.test(t)) return 'light';
  if (hasScene) return 'scene';
  return 'dark';
}
const pad = (n: number, N: number) => `${String(n).padStart(2, '0')} / ${String(N).padStart(2, '0')}`;

export function buildFrames(run: Run): { frames: Frame[]; scenes: Scene[]; caption: string } {
  const v = chosenVariant(run);
  if (!v) throw new Error('No chosen variant');
  const type = run.brief.type;
  const story = type === 'reel' || type === 'story';
  const W = 1080, H = story ? 1920 : 1350;
  const aspect = story ? '9:16' : '4:5';
  const scenes: Scene[] = [];
  const sceneFor = (prompt: string, negative = '') => {
    if (!prompt) return undefined;
    let sc = scenes.find((x) => x.prompt === prompt);
    if (!sc) {
      sc = { id: 'S' + (scenes.length + 1), prompt, negative, aspect, attempts: [], selected: 0 };
      scenes.push(sc);
    }
    return sc.id;
  };
  const base = (bg: Frame['bg'], logo: Frame['logo']): Frame => ({
    w: W, h: H, bg, overlay: bg === 'scene' ? 0.55 : 0,
    product: { file: run.brief.product, show: true, ...placement('', story) },
    logo, textPos: 'top', upper: true,
    kicker: '', headline: '', body: '', specs: [], badge: '', footer: '', legal: '', counter: '',
  });
  const frames: Frame[] = [];

  if (type === 'post') {
    const L = v.layout ?? {};
    const sceneId = sceneFor(s(v.image?.prompt), s(v.image?.negative_prompt));
    const bg = bgFrom(s(L.background_treatment), !!sceneId);
    const f = base(bg, logoFrom(s(L.logo), bg));
    Object.assign(f, {
      sceneId,
      product: { file: run.brief.product, show: true, ...placement(s(v.image?.product_placement), false) },
      headline: s(L.headline_hr), body: s(L.subline_hr), badge: s(L.badge_hr), legal: s(L.legal_hr),
      specs: (L.spec_list_hr ?? []).map(s),
    });
    frames.push(f);
  } else if (type === 'carousel') {
    const T = v.template ?? {};
    const slides: any[] = v.slides ?? [];
    let lastScene: string | undefined;
    const bgText = s(T.background);
    slides.forEach((sl, i) => {
      const sid = sceneFor(s(sl.image_prompt)) ?? (/photo|scene/i.test(bgText) ? lastScene : undefined);
      lastScene = sid ?? lastScene;
      const bg = bgFrom(bgText, !!sid);
      const f = base(bg, logoFrom(s(T.logo), bg));
      const visual = s(sl.visual).toLowerCase();
      const showProduct = /product|cut-?out|packshot|tub|can|pouch/.test(visual) || i === 0 || i === slides.length - 1;
      Object.assign(f, {
        sceneId: sid,
        product: { file: run.brief.product, show: showProduct, x: 70, y: 94, h: i === 0 ? 42 : 34 },
        kicker: s(sl.kicker_hr), headline: s(sl.headline_hr), body: s(sl.body_hr), footer: s(sl.footer_hr),
        counter: pad(i + 1, slides.length),
      });
      frames.push(f);
    });
    // carousels reuse one scene where possible: if the model gave none, offer one
    if (!scenes.length && /photo|scene/i.test(bgText)) sceneFor(bgText);
  } else {
    const shots: any[] = v.shots ?? [];
    shots.forEach((sh, i) => {
      const sid = sceneFor(s(sh.image_or_video_prompt));
      const bg: Frame['bg'] = sid ? 'scene' : 'dark';
      const prod = s(sh.product).toLowerCase();
      const f = base(bg, { variant: 'white', pos: 'top-left', width: 20 });
      Object.assign(f, {
        sceneId: sid,
        product: { file: run.brief.product, show: !!prod && prod !== 'none', ...placement(prod, true) },
        headline: s(sh.on_screen_text_hr), counter: `${i + 1}/${shots.length + 1}`,
        footer: s(sh.t) ? `${s(sh.t)} s` : '',
      });
      frames.push(f);
    });
    const end = v.end_card ?? {};
    const f = base('orange', { variant: 'white', pos: 'bottom-center', width: 40 });
    Object.assign(f, { headline: s(end.text_hr), legal: s(end.legal_hr), counter: `${shots.length + 1}/${shots.length + 1}`, product: { file: run.brief.product, show: true, x: 50, y: 70, h: 34 } });
    frames.push(f);
  }
  const tags: string[] = (v.hashtags ?? []).map(s);
  let caption = s(v.caption_hr);
  if (tags.length && !tags.every((t) => caption.includes(t))) caption += '\n\n' + tags.join(' ');
  return { frames, scenes, caption };
}
