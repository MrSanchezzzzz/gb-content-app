import { useEffect, useRef, useState } from 'react';
import type { Run, Scene } from '../lib/run';
import { addLog } from '../lib/run';
import type { Upd } from './RunView';
import { renderFrame, canvasToBlob, logoFile, type Frame } from '../lib/compose';
import { generateScene, fullPrompt } from '../lib/images';
import { getSettings } from '../lib/settings';
import { getImageBlob, productFiles, productLabel } from '../lib/kb';
import { blobs, blobUrl } from '../lib/storage';
import { useAsync, Busy } from './common';

export async function frameAssets(run: Run, f: Frame) {
  const sc = run.scenes?.find((s) => s.id === f.sceneId);
  const sceneKey = sc?.attempts[sc.selected];
  return {
    scene: sceneKey ? await blobs.get(sceneKey) : undefined,
    product: f.product.show ? await getImageBlob(f.product.file) : undefined,
    logo: f.logo.width > 0 ? await getImageBlob(logoFile(f.logo.variant)) : undefined,
  };
}

export async function renderAll(run: Run): Promise<Blob[]> {
  const out: Blob[] = [];
  for (const [i, f] of (run.frames ?? []).entries()) {
    const b = await canvasToBlob(await renderFrame(f, await frameAssets(run, f)));
    await blobs.set(`run/${run.id}/final/${i}`, b);
    out.push(b);
  }
  return out;
}

function SceneCard({ run, sc, update }: { run: Run; sc: Scene; update: Upd }) {
  const a = useAsync();
  const [prompt, setPrompt] = useState(sc.prompt);
  const [neg, setNeg] = useState(sc.negative);
  const [urls, setUrls] = useState<string[]>([]);
  useEffect(() => { Promise.all(sc.attempts.map((k) => blobUrl(k))).then((u) => setUrls(u as string[])); }, [sc.attempts.join()]);
  const s = getSettings();
  const usedBy = (run.frames ?? []).map((f, i) => (f.sceneId === sc.id ? i + 1 : 0)).filter(Boolean);
  const saveText = (r: Run) => { const x = r.scenes!.find((y) => y.id === sc.id)!; x.prompt = prompt; x.negative = neg; return x; };
  const addAttempt = async (b: Blob, detail: Record<string, unknown>) => {
    const k = `run/${run.id}/scene/${sc.id}/${Date.now()}`;
    await blobs.set(k, b);
    update((r) => {
      const x = saveText(r);
      x.attempts = [...x.attempts, k];
      x.selected = x.attempts.length - 1;
      addLog(r, { phase: 'visuals', kind: 'image', detail: { scene: sc.id, ...detail, attempt: x.attempts.length } });
    });
  };
  return (
    <div className="card">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h3>Scene {sc.id} <span className="tag">{sc.aspect}</span> <span className="muted" style={{ fontWeight: 400 }}>used on slide {usedBy.join(', ') || '–'}</span></h3>
      </div>
      <div className="grid2">
        <label className="f">Scene prompt (scene only: no text, logos or packaging)<textarea className="prose" rows={5} value={prompt} onChange={(e) => setPrompt(e.target.value)} onBlur={() => update((r) => { saveText(r); })} /></label>
        <label className="f">Avoid (negative prompt)<textarea className="prose" rows={5} value={neg} onChange={(e) => setNeg(e.target.value)} onBlur={() => update((r) => { saveText(r); })} /></label>
      </div>
      <div className="row" style={{ margin: '10px 0' }}>
        {s.imageProvider !== 'manual' && (
          <button className="primary" disabled={a.busy} onClick={() => a.go(async () => {
            const p = fullPrompt(prompt, neg);
            const t0 = Date.now();
            const b = await generateScene(s, p, sc.aspect);
            await addAttempt(b, { provider: s.imageProvider, model: s.imageProvider === 'openai' ? s.openaiModel : s.geminiModel, prompt: p, aspect: sc.aspect, seconds: (Date.now() - t0) / 1000 });
          })}>{sc.attempts.length ? 'Generate another' : 'Generate scene'} ({s.imageProvider})</button>
        )}
        <label className="row" style={{ gap: 6 }}>
          <span className="muted">or upload:</span>
          <input type="file" accept="image/*" style={{ width: 'auto' }} onChange={async (e) => { const f = e.target.files?.[0]; if (f) await addAttempt(f, { provider: 'manual upload', file: f.name, prompt: fullPrompt(prompt, neg) }); }} />
        </label>
        <button onClick={() => navigator.clipboard.writeText(fullPrompt(prompt, neg))}>Copy prompt</button>
      </div>
      <Busy a={a} label="Generating scene (often 20–90 s)" />
      <div className="thumbs">
        {urls.map((u, i) => <img key={i} src={u} className={i === sc.selected ? 'sel' : ''} title={`attempt ${i + 1}`} onClick={() => update((r) => { r.scenes!.find((y) => y.id === sc.id)!.selected = i; addLog(r, { phase: 'visuals', kind: 'human', detail: { scene: sc.id, picked: i + 1 } }); })} />)}
      </div>
      {urls.length > 1 && <p className="muted">Click an attempt to use it. Pick the one with no AI artefacts (hands, warped objects, gibberish text).</p>}
    </div>
  );
}

function FrameEditor({ run, idx, update }: { run: Run; idx: number; update: Upd }) {
  const f = run.frames![idx];
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let alive = true;
    const t = setTimeout(async () => {
      const c = await renderFrame(f, await frameAssets(run, f));
      if (alive && ref.current) { ref.current.innerHTML = ''; ref.current.appendChild(c); }
    }, 120);
    return () => { alive = false; clearTimeout(t); };
  }, [JSON.stringify(f), JSON.stringify(run.scenes)]);
  const set = (fn: (x: Frame) => void) => update((r) => fn(r.frames![idx]));
  const txt = (k: 'kicker' | 'headline' | 'body' | 'badge' | 'footer' | 'legal' | 'counter', label: string, rows = 1) => (
    <label className="f">{label}
      {rows > 1 ? <textarea className="prose" rows={rows} value={f[k]} onChange={(e) => set((x) => { x[k] = e.target.value; })} />
        : <input value={f[k]} onChange={(e) => set((x) => { x[k] = e.target.value; })} />}
    </label>
  );
  const range = (label: string, v: number, min: number, max: number, fn: (x: Frame, v: number) => void, step = 1) => (
    <label className="f">{label}: {v}<input type="range" min={min} max={max} step={step} value={v} onChange={(e) => set((x) => fn(x, +e.target.value))} /></label>
  );
  return (
    <div className="editor">
      <div className="preview" ref={ref} />
      <div className="card">
        <div className="grid2">
          <label className="f">Background
            <select value={f.bg} onChange={(e) => set((x) => { x.bg = e.target.value as Frame['bg']; })}>
              <option value="scene">AI scene</option><option value="dark">dark #111</option><option value="orange">orange #FF8C32</option><option value="light">white</option>
            </select>
          </label>
          <label className="f">Scene
            <select value={f.sceneId ?? ''} onChange={(e) => set((x) => { x.sceneId = e.target.value || undefined; })}>
              <option value="">none</option>
              {(run.scenes ?? []).map((s) => <option key={s.id} value={s.id}>{s.id}: {s.prompt.slice(0, 40)}…</option>)}
            </select>
          </label>
          {f.bg === 'scene' && range('Text shade on photo', f.overlay, 0, 0.9, (x, v) => { x.overlay = v; }, 0.05)}
          <label className="f">Text block
            <select value={f.textPos} onChange={(e) => set((x) => { x.textPos = e.target.value as Frame['textPos']; })}><option value="top">top</option><option value="bottom">bottom</option></select>
          </label>
        </div>
        <h3 style={{ marginTop: 14 }}>Text (orange keywords in **double asterisks**)</h3>
        <div className="grid2">
          {txt('kicker', 'Kicker (small, uppercase)')}
          <label className="f">Headline<textarea className="prose" rows={2} value={f.headline} onChange={(e) => set((x) => { x.headline = e.target.value; })} />
            <small><label className="row" style={{ gap: 4 }}><input type="checkbox" checked={f.upper} onChange={(e) => set((x) => { x.upper = e.target.checked; })} /> uppercase</label></small>
          </label>
          {txt('body', 'Body / subline', 2)}
          <label className="f">Spec list (one per line)<textarea className="prose" rows={3} value={f.specs.join('\n')} onChange={(e) => set((x) => { x.specs = e.target.value.split('\n'); })} /></label>
          {txt('badge', 'Badge (orange box)')}
          {txt('legal', 'Legal small print', 2)}
          {txt('footer', 'Footer (e.g. LISTAJTE →)')}
          {txt('counter', 'Slide counter')}
        </div>
        <h3 style={{ marginTop: 14 }}>Product cut-out (real asset)</h3>
        <div className="grid2">
          <label className="f"><span className="row" style={{ gap: 6 }}><input type="checkbox" checked={f.product.show} onChange={(e) => set((x) => { x.product.show = e.target.checked; })} /> Show product</span>
            <select value={f.product.file} onChange={(e) => set((x) => { x.product.file = e.target.value; })}>{productFiles().map((p) => <option key={p} value={p}>{productLabel(p)}</option>)}</select>
          </label>
          {range('Height % of canvas', f.product.h, 10, 80, (x, v) => { x.product.h = v; })}
          {range('Centre X %', f.product.x, 5, 95, (x, v) => { x.product.x = v; })}
          {range('Bottom Y %', f.product.y, 20, 100, (x, v) => { x.product.y = v; })}
        </div>
        <h3 style={{ marginTop: 14 }}>Logo (real asset)</h3>
        <div className="grid2">
          <label className="f">Version<select value={f.logo.variant} onChange={(e) => set((x) => { x.logo.variant = e.target.value as Frame['logo']['variant']; })}><option value="white">white (dark/orange/photo)</option><option value="black">black (light)</option><option value="orange">orange (white)</option></select></label>
          <label className="f">Position<select value={f.logo.pos} onChange={(e) => set((x) => { x.logo.pos = e.target.value as Frame['logo']['pos']; })}>{['top-left', 'top-right', 'bottom-left', 'bottom-center', 'bottom-right'].map((p) => <option key={p}>{p}</option>)}</select></label>
          {range('Width % (0 = hide)', f.logo.width, 0, 45, (x, v) => { x.logo.width = v; })}
        </div>
      </div>
    </div>
  );
}

export default function Visuals({ run, update, next }: { run: Run; update: Upd; next: () => void }) {
  const [idx, setIdx] = useState(0);
  const [thumbs, setThumbs] = useState<string[]>([]);
  const a = useAsync();
  const [caption, setCaption] = useState(run.caption ?? '');
  useEffect(() => {
    if (run.frames) renderAll(run).then((bl) => setThumbs(bl.map((b) => URL.createObjectURL(b))));
  }, [JSON.stringify(run.frames), JSON.stringify(run.scenes)]); // eslint-disable-line
  if (!run.frames) return <p>Pick a variant in phase 4 first.</p>;
  return (
    <div>
      <div className="card">
        <h3>Phase 5 · Generation: visuals & layout</h3>
        <p className="muted">
          The image model makes only the scene. The real product cut-out, real logo and all Croatian text are composited here
          (guidelines.md 6.1), so label and diacritics stay exact. Text and positions are prefilled from the chosen variant; adjust freely.
        </p>
        {(run.scenes ?? []).length === 0 && <p className="muted">This variant uses no AI scene (graphic slides only).</p>}
      </div>
      {(run.scenes ?? []).map((sc) => <SceneCard key={sc.id} run={run} sc={sc} update={update} />)}
      <div className="card">
        <h3>Slides ({run.frames.length})</h3>
        <div className="slidestrip">{thumbs.map((u, i) => <img key={i} src={u} className={i === idx ? 'sel' : ''} onClick={() => setIdx(i)} />)}</div>
        <div className="row" style={{ marginTop: 6 }}>
          <button onClick={() => update((r) => { r.frames!.splice(idx + 1, 0, structuredClone(r.frames![idx])); })}>Duplicate slide</button>
          <button className="danger" disabled={run.frames.length < 2} onClick={() => { update((r) => { r.frames!.splice(idx, 1); }); setIdx(Math.max(0, idx - 1)); }}>Delete slide</button>
          <button disabled={idx === 0} onClick={() => { update((r) => { const f = r.frames!; [f[idx - 1], f[idx]] = [f[idx], f[idx - 1]]; }); setIdx(idx - 1); }}>← Move</button>
          <button disabled={idx >= run.frames.length - 1} onClick={() => { update((r) => { const f = r.frames!; [f[idx + 1], f[idx]] = [f[idx], f[idx + 1]]; }); setIdx(idx + 1); }}>Move →</button>
        </div>
      </div>
      {run.frames[idx] && <FrameEditor run={run} idx={idx} update={update} />}
      <div className="card" style={{ marginTop: 16 }}>
        <h3>Caption</h3>
        <textarea className="prose" rows={9} value={caption} onChange={(e) => setCaption(e.target.value)} onBlur={() => update((r) => { r.caption = caption; })} />
        <p className="muted">{caption.length} characters</p>
      </div>
      <Busy a={a} label="Rendering" />
      <button className="primary" onClick={() => a.go(async () => { update((r) => { r.caption = caption; r.qa ??= { checks: {}, notes: '' }; }); await renderAll(run); next(); })}>Render final slides & go to QA →</button>
    </div>
  );
}
