import { useEffect, useState } from 'react';
import { PHASES, saveRun, addLog, phaseDone, chosenConcept, chosenVariant, type Run } from '../lib/run';
import { productFiles, productLabel, getImageUrl, getText } from '../lib/kb';
import { marked } from 'marked';
import { getSettings } from '../lib/settings';
import { callClaude, systemContext, imageBlocks } from '../lib/llm';
import { buildPrompt, parseYaml, toYaml, TEMPLATE_FOR_TYPE, ANALYSIS_PROMPT } from '../lib/recipe';
import { buildFrames } from '../lib/frames';
import { blobs, blobUrl } from '../lib/storage';
import { useAsync, Busy, PromptPreview } from './common';
import Visuals from './Visuals';
import QA from './QA';

export type Upd = (fn: (r: Run) => void) => void;

export function briefText(r: Run) {
  const b = r.brief;
  return [
    `Product: ${b.productName}`,
    `Format type: ${b.type}`,
    `Goal: ${b.goal}`,
    `Audience: ${b.audience || '(pick from research file section 4)'}`,
    `Season / date: ${b.season}`,
    `Links / sources: ${b.links}`,
    `Extra notes: ${b.notes || '-'}`,
  ].join('\n');
}

export default function RunView({ initial, phase0, onChange }: { initial: Run; phase0: number; onChange: () => void }) {
  const [run, setRun] = useState<Run>(initial);
  const [phase, setPhase] = useState(phase0);
  useEffect(() => { setRun(initial); setPhase(phase0); }, [initial.id]); // eslint-disable-line
  const update: Upd = (fn) => {
    setRun((prev) => {
      const next: Run = structuredClone(prev);
      fn(next);
      saveRun(next);
      return next;
    });
    setTimeout(onChange, 0);
  };
  const go = (i: number) => { setPhase(i); window.scrollTo(0, 0); };

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h2>Post {run.brief.postNumber}: {run.brief.productName} · {run.brief.type}</h2>
        <span className="muted">run {run.id} · saved {new Date(run.updatedAt).toLocaleTimeString()}</span>
      </div>
      <div className="phases">
        {PHASES.map((p, i) => (
          <button key={p.key} className={(i === phase ? 'cur ' : '') + (phaseDone(run, i) ? 'done' : '')} disabled={i > 0 && !phaseDone(run, i - 1)} onClick={() => go(i)}>
            {p.label}
          </button>
        ))}
      </div>
      {phase === 0 && <Brief run={run} update={update} next={() => go(1)} />}
      {phase === 1 && <Analysis run={run} update={update} next={() => go(2)} />}
      {phase === 2 && <Concepts run={run} update={update} next={() => go(3)} />}
      {phase === 3 && <Variants run={run} update={update} next={() => go(4)} />}
      {phase === 4 && <Visuals run={run} update={update} next={() => go(5)} />}
      {phase === 5 && <QA run={run} update={update} />}
    </div>
  );
}

const GOALS = ['education/saves', 'engagement/comments', 'shares', 'product interest', 'awareness'];

function Brief({ run, update, next }: { run: Run; update: Upd; next: () => void }) {
  const b = run.brief;
  const [thumb, setThumb] = useState('');
  const [refs, setRefs] = useState<string[]>([]);
  useEffect(() => { getImageUrl(b.product).then(setThumb); }, [b.product]);
  useEffect(() => { Promise.all(b.references.map((k) => blobUrl(k))).then((u) => setRefs(u.filter(Boolean) as string[])); }, [b.references.join()]);
  const set = (p: Partial<Run['brief']>) => update((r) => { Object.assign(r.brief, p); });
  const field = (k: keyof Run['brief'], label: string, hint = '', area = false) => (
    <label className="f">
      {label}
      {area ? <textarea className="prose" rows={3} value={b[k] as string} onChange={(e) => set({ [k]: e.target.value })} />
        : <input value={b[k] as string} onChange={(e) => set({ [k]: e.target.value })} />}
      {hint && <small>{hint}</small>}
    </label>
  );
  return (
    <div>
      <div className="card">
        <h3>Phase 1 · Brief and inputs</h3>
        <p className="muted">Input: your answers. Output: the brief that every later phase reads. Everything saves as you type.</p>
        <div className="grid2">
          <label className="f">
            Product (real cut-out from assets/products)
            <select value={b.product} onChange={(e) => set({ product: e.target.value })}>
              {productFiles().map((p) => <option key={p} value={p}>{productLabel(p)}</option>)}
            </select>
            <small>Add more products under Sources &amp; knowledge → Product images.</small>
          </label>
          <div className="row">{thumb && <img src={thumb} style={{ height: 90 }} />}</div>
          {field('productName', 'Exact shop name', 'e.g. "MOXY Power+ Wild Berries - GymBeam (330 ml)"')}
          {field('postNumber', 'Post number (for file names)', '1, 2 or 3')}
          <label className="f">
            Format
            <select value={b.type} onChange={(e) => set({ type: e.target.value as Run['brief']['type'] })}>
              <option value="post">post (single image 4:5)</option>
              <option value="carousel">carousel (4:5 slides)</option>
              <option value="story">story (9:16 frames)</option>
              <option value="reel">reel (9:16 frames + shot list)</option>
            </select>
          </label>
          <label className="f">
            Goal
            <select value={GOALS.includes(b.goal) ? b.goal : 'other'} onChange={(e) => set({ goal: e.target.value === 'other' ? '' : e.target.value })}>
              {GOALS.map((g) => <option key={g}>{g}</option>)}
              <option value="other">other…</option>
            </select>
            {!GOALS.includes(b.goal) && (
              <input autoFocus placeholder='Describe the goal, e.g. "newsletter sign-ups" or "launch awareness for a new flavour"' value={b.goal} onChange={(e) => set({ goal: e.target.value })} />
            )}
          </label>
          {field('audience', 'Audience (optional)', 'e.g. "žena 22–30, početnica u teretani". Empty = model picks from research.')}
          {field('season', 'Season / date')}
          {b.type === 'carousel' && field('slides', 'Number of slides', '5–10')}
          {(b.type === 'reel' || b.type === 'story') && field('duration', 'Target length (s)')}
          {field('links', 'Website, shop and inspiration links', 'Listed in the brief; the model cannot browse, so paste key facts into notes.', true)}
          {field('notes', 'Extra notes (must-haves, things to avoid, facts)', '', true)}
        </div>
        <div style={{ marginTop: 12 }}>
          <div className="f" style={{ fontWeight: 600, fontSize: 12 }}>Reference images (optional: inspiration posts, mood)</div>
          <div className="thumbs" style={{ margin: '6px 0' }}>{refs.map((u, i) => <img key={i} src={u} />)}</div>
          <div className="row">
            <input type="file" accept="image/*" multiple style={{ width: 'auto' }} onChange={async (e) => {
              const keys: string[] = [];
              for (const f of Array.from(e.target.files ?? [])) {
                const k = `run/${run.id}/ref/${Date.now()}-${keys.length}`;
                await blobs.set(k, f);
                keys.push(k);
              }
              update((r) => { r.brief.references = [...r.brief.references, ...keys]; });
            }} />
            {b.references.length > 0 && <button onClick={() => update((r) => { r.brief.references = []; })}>Clear references</button>}
          </div>
        </div>
      </div>
      <button className="primary" disabled={!b.product || !b.productName || !b.goal.trim()} onClick={() => { update((r) => { r.briefConfirmed = true; }); next(); }}>Continue to brand analysis →</button>
    </div>
  );
}

function Analysis({ run, update, next }: { run: Run; update: Upd; next: () => void }) {
  const a = useAsync();
  const [text, setText] = useState(run.analysis?.text ?? '');
  const [editing, setEditing] = useState(false);
  const prompt = ANALYSIS_PROMPT.replace('{{brief}}', briefText(run));
  const generate = () => a.go(async (signal, onText) => {
    const s = getSettings();
    const refs = await Promise.all(run.brief.references.map((k) => blobs.get(k)));
    const t0 = Date.now();
    const res = await callClaude(s, {
      system: systemContext(),
      content: [...(await imageBlocks({ screenshots: s.includeScreenshots, product: run.brief.product, references: refs.filter(Boolean) as Blob[] })), { type: 'text', text: prompt }],
      onText, signal,
    });
    setText(res.text);
    update((r) => {
      r.analysis = { text: res.text, source: 'generated' };
      addLog(r, { phase: 'analysis', kind: 'llm', detail: { model: res.model, effort: s.effort, prompt, usage: res.usage, seconds: (Date.now() - t0) / 1000 } });
    });
  });
  return (
    <div>
      <div className="card">
        <h3>Phase 2 · Brand analysis</h3>
        <p className="muted">
          Input: brief + research files + feed screenshots. Output: a short analysis used as context in phases 3–4. The bundled research
          (Sources & knowledge → Brand info, Audience) already holds the verified analysis; generate a fresh one focused on this brief, or reuse the bundled file.
        </p>
        <PromptPreview text={prompt} />
        <div className="row">
          <button className="primary" disabled={a.busy} onClick={generate}>{run.analysis?.source === 'generated' ? 'Regenerate' : 'Generate'} analysis with Claude</button>
          <button disabled={a.busy} onClick={() => {
            const t = getText(BUNDLED_ANALYSIS);
            setText(t);
            update((r) => { r.analysis = { text: t, source: 'bundled' }; addLog(r, { phase: 'analysis', kind: 'human', detail: { choice: 'use bundled research' } }); });
          }}>Use bundled research as-is</button>
        </div>
        <Busy a={a} label="Analysing the brand" />
      </div>
      {run.analysis && (
        <div className="card">
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 8 }}>
            <h3 style={{ margin: 0 }}>
              {run.analysis.source === 'bundled' ? 'Bundled research: style & audience' : 'Analysis for this brief'}{' '}
              <span className="tag">{run.analysis.source === 'bundled' ? 'research/gymbeam-hr-style-and-audience.md' : 'generated'}</span>
            </h3>
            <div className="row">
              <div className="seg">
                <button className={!editing ? 'on' : ''} onClick={() => setEditing(false)}>Preview</button>
                <button className={editing ? 'on' : ''} onClick={() => setEditing(true)}>Edit</button>
              </div>
              {editing && <button className="primary" disabled={text === run.analysis.text} onClick={() => { update((r) => { r.analysis = { text, source: r.analysis!.source }; }); setEditing(false); }}>Save edits</button>}
            </div>
          </div>
          {run.analysis.source === 'bundled' && <p className="muted" style={{ marginTop: 0 }}>This is the full research file the next phases read. Edits here apply to this post only; to change it for every post, edit it under Sources & knowledge.</p>}
          {editing
            ? <textarea className="prose" rows={22} value={text} onChange={(e) => setText(e.target.value)} />
            : <div className="md" dangerouslySetInnerHTML={{ __html: marked.parse(run.analysis.text, { async: false }) as string }} />}
        </div>
      )}
      <button className="primary" disabled={!run.analysis} onClick={next}>Continue to concepts →</button>
    </div>
  );
}

function YamlEditor({ raw, onSave }: { raw: string; onSave: (raw: string) => void }) {
  const [t, setT] = useState(raw);
  useEffect(() => setT(raw), [raw]);
  return (
    <details style={{ marginTop: 8 }}>
      <summary className="muted">View / edit the raw YAML output</summary>
      <textarea rows={18} value={t} onChange={(e) => setT(e.target.value)} spellCheck={false} />
      <button disabled={t === raw} onClick={() => onSave(t)}>Save YAML & re-parse</button>
    </details>
  );
}

const BUNDLED_ANALYSIS = 'research/gymbeam-hr-style-and-audience.md';

function analysisExtra(run: Run) {
  // The bundled file is already in the system context; only send the analysis when it adds something.
  const same = run.analysis?.source === 'bundled' && run.analysis.text.trim() === getText(BUNDLED_ANALYSIS).trim();
  return run.analysis && !same ? `<brand_analysis_for_this_run>\n${run.analysis.text}\n</brand_analysis_for_this_run>` : '';
}

function tryParse(raw: string): { parsed?: any; err?: string } {
  try { return { parsed: parseYaml(raw) }; } catch (e: any) { return { err: String(e.message ?? e) }; }
}

function Concepts({ run, update, next }: { run: Run; update: Upd; next: () => void }) {
  const a = useAsync();
  const b = run.brief;
  const prompt = buildPrompt('recipe/templates/01-concepts.md', {
    product: b.productName, type: b.type, goal: b.goal, audience: b.audience, season: b.season,
    notes: [b.notes, b.links && `Links: ${b.links}`].filter(Boolean).join('\n'), run_id: run.id,
  });
  const [sel, setSel] = useState(run.conceptChoice?.id ?? '');
  const [edits, setEdits] = useState(run.conceptChoice?.edits ?? '');
  const parsed = run.concepts?.parsed;
  const err = run.concepts && !parsed ? tryParse(run.concepts.raw).err : '';
  const generate = () => a.go(async (signal, onText) => {
    const s = getSettings();
    const refs = await Promise.all(b.references.map((k) => blobs.get(k)));
    const t0 = Date.now();
    const res = await callClaude(s, {
      system: systemContext(analysisExtra(run)),
      content: [...(await imageBlocks({ screenshots: s.includeScreenshots, product: b.product, references: refs.filter(Boolean) as Blob[] })), { type: 'text', text: prompt }],
      onText, signal,
    });
    const p = tryParse(res.text).parsed;
    update((r) => {
      r.concepts = { raw: res.text, parsed: p, prompt };
      r.conceptChoice = undefined; r.variants = undefined; r.variantChoice = undefined; r.frames = undefined; r.scenes = undefined; r.qa = undefined;
      addLog(r, { phase: 'plan', kind: 'llm', detail: { template: '01-concepts.md', model: res.model, effort: s.effort, prompt, usage: res.usage, seconds: (Date.now() - t0) / 1000 } });
    });
    setSel(p?.recommendation?.pick ?? '');
  });
  return (
    <div>
      <div className="card">
        <h3>Phase 3 · Plan: 3 concepts</h3>
        <p className="muted">Template: recipe/templates/01-concepts.md. Output: 01-concepts.yaml. Then you pick (or merge) one concept.</p>
        <PromptPreview text={prompt} />
        <button className="primary" disabled={a.busy} onClick={generate}>{run.concepts ? 'Regenerate concepts' : 'Generate 3 concepts'}</button>
        <Busy a={a} label="Writing concepts" />
        {err && <div className="err">Could not parse the YAML: {err}. Fix it below.</div>}
        {run.concepts && <YamlEditor raw={run.concepts.raw} onSave={(raw) => update((r) => { r.concepts = { ...r.concepts!, raw, parsed: tryParse(raw).parsed }; })} />}
      </div>
      {parsed?.concepts && (
        <>
          {parsed.recommendation && <div className="note"><b>Model's pick: {parsed.recommendation.pick}.</b> {parsed.recommendation.reason}</div>}
          <div className="grid3">
            {parsed.concepts.map((c: any) => (
              <div key={c.id} className={'pick' + (sel === c.id ? ' sel' : '')} onClick={() => setSel(c.id)}>
                <h3><span className="tag orange">{c.id}</span>{c.title}</h3>
                <p><span className="tag">{c.angle}</span></p>
                <p>{c.concept}</p>
                <dl className="kv">
                  <dt>Hook</dt><dd>{c.highlights?.hook_hr}</dd>
                  <dt>Key message</dt><dd>{c.highlights?.key_message_hr}</dd>
                  <dt>Visual</dt><dd>{c.highlights?.visual_idea}</dd>
                  <dt>CTA</dt><dd>{c.highlights?.cta_hr}</dd>
                  <dt>Facts</dt><dd>{(c.highlights?.product_facts ?? []).map((f: any) => `• ${f.fact}`).join('\n')}</dd>
                  <dt>Why it fits</dt><dd>{c.highlights?.why_it_fits}</dd>
                  <dt>Goal fit</dt><dd>{c.goal_fit}</dd>
                  <dt>Risks</dt><dd>{c.risks}</dd>
                </dl>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Your pick: {sel || '(click a concept)'}</h3>
            <label className="f">Edits or merge notes (optional; sent to the next phase as part of the concept)
              <textarea className="prose" rows={3} value={edits} onChange={(e) => setEdits(e.target.value)} placeholder='e.g. "Use C2 but with the evening setting from C3; avoid the word detoks"' />
            </label>
            <button className="primary" style={{ marginTop: 8 }} disabled={!sel} onClick={() => {
              update((r) => {
                const changed = r.conceptChoice?.id !== sel || r.conceptChoice?.edits !== edits;
                r.conceptChoice = { id: sel, edits };
                if (changed) { r.variants = undefined; r.variantChoice = undefined; r.frames = undefined; r.scenes = undefined; r.qa = undefined; }
                addLog(r, { phase: 'plan', kind: 'human', detail: { pick: sel, edits, modelPick: parsed.recommendation?.pick } });
              });
              next();
            }}>Confirm concept & continue →</button>
          </div>
        </>
      )}
    </div>
  );
}

function Variants({ run, update, next }: { run: Run; update: Upd; next: () => void }) {
  const a = useAsync();
  const b = run.brief;
  const [suggestions, setSuggestions] = useState('');
  const concept = chosenConcept(run);
  const conceptText = toYaml(concept) + (run.conceptChoice?.edits ? `\nEdits from the user:\n${run.conceptChoice.edits}\n` : '');
  const template = TEMPLATE_FOR_TYPE[b.type];
  const prompt = buildPrompt(template, {
    concept: conceptText, suggestions: [suggestions, b.type === 'story' ? 'This is a STORY: treat each shot as a story frame (max ~15 words per frame, sticker CTA).' : ''].filter(Boolean).join('\n'),
    run_id: run.id, slides: b.slides, duration: b.duration, production: b.type === 'story' ? 'motion-graphics' : b.production,
  });
  const [sel, setSel] = useState(run.variantChoice?.id ?? '');
  const [edits, setEdits] = useState(run.variantChoice?.edits ?? '');
  const parsed = run.variants?.parsed;
  const err = run.variants && !parsed ? tryParse(run.variants.raw).err : '';
  const generate = () => a.go(async (signal, onText) => {
    const s = getSettings();
    const t0 = Date.now();
    const res = await callClaude(s, {
      system: systemContext(analysisExtra(run)),
      content: [...(await imageBlocks({ screenshots: s.includeScreenshots, product: b.product })), { type: 'text', text: prompt }],
      onText, signal,
    });
    const p = tryParse(res.text).parsed;
    update((r) => {
      r.variants = { raw: res.text, parsed: p, prompt };
      r.variantChoice = undefined; r.frames = undefined; r.scenes = undefined; r.qa = undefined;
      addLog(r, { phase: 'copy', kind: 'llm', detail: { template, model: res.model, effort: s.effort, prompt, usage: res.usage, seconds: (Date.now() - t0) / 1000 } });
    });
    setSel(p?.recommendation?.pick ?? '');
  });
  return (
    <div>
      <div className="card">
        <h3>Phase 4 · Generation: copy & art direction (3 variants)</h3>
        <p className="muted">Template: {template}. Input: the chosen concept. Output: 02-{b.type === 'story' ? 'reel' : b.type}.yaml with captions, scene prompts and layout. Then you pick one variant.</p>
        <label className="f">Extra suggestions (optional)
          <textarea className="prose" rows={2} value={suggestions} onChange={(e) => setSuggestions(e.target.value)} placeholder="wording to keep, things to avoid, a person to feature…" />
        </label>
        <PromptPreview text={prompt} />
        <button className="primary" disabled={a.busy} onClick={generate}>{run.variants ? 'Regenerate variants' : 'Generate 3 variants'}</button>
        <Busy a={a} label="Writing variants" />
        {err && <div className="err">Could not parse the YAML: {err}. Fix it below.</div>}
        {run.variants && <YamlEditor raw={run.variants.raw} onSave={(raw) => update((r) => { r.variants = { ...r.variants!, raw, parsed: tryParse(raw).parsed }; })} />}
      </div>
      {parsed?.variants && (
        <>
          {parsed.recommendation && <div className="note"><b>Model's pick: {parsed.recommendation.pick}.</b> {parsed.recommendation.reason}</div>}
          <div className="grid3">
            {parsed.variants.map((v: any) => (
              <div key={v.id} className={'pick' + (sel === v.id ? ' sel' : '')} onClick={() => setSel(v.id)}>
                <h3><span className="tag orange">{v.id}</span>{v.name}</h3>
                <p>{v.idea}</p>
                <dl className="kv">
                  {v.layout && <><dt>Headline</dt><dd>{v.layout.headline_hr}</dd><dt>Subline</dt><dd>{v.layout.subline_hr}</dd></>}
                  {v.slides && <><dt>Slides</dt><dd>{v.slides.map((sl: any) => `${sl.n}. ${sl.headline_hr}`).join('\n')}</dd></>}
                  {v.shots && <><dt>Shots</dt><dd>{v.shots.map((sh: any) => `${sh.t}: ${sh.on_screen_text_hr}`).join('\n')}</dd></>}
                  {v.image && <><dt>Scene</dt><dd>{v.image.prompt}</dd></>}
                  <dt>Caption</dt><dd>{v.caption_hr}</dd>
                  <dt>Hashtags</dt><dd>{(v.hashtags ?? []).join(' ')}</dd>
                  <dt>Self-check</dt><dd>{Object.entries(v.self_check ?? {}).map(([k, x]) => `${x ? '✓' : '✗'} ${k}`).join('\n')}</dd>
                </dl>
              </div>
            ))}
          </div>
          <div className="card" style={{ marginTop: 16 }}>
            <h3>Your pick: {sel || '(click a variant)'}</h3>
            <label className="f">Notes on edits (recorded as 02-choice.md; you edit the actual text and layout in phase 5)
              <textarea className="prose" rows={2} value={edits} onChange={(e) => setEdits(e.target.value)} />
            </label>
            {run.frames && <p className="muted">You already have a layout for this run. Confirming rebuilds it from the variant (scene images you generated are dropped).</p>}
            <button className="primary" style={{ marginTop: 8 }} disabled={!sel} onClick={() => {
              const same = run.variantChoice?.id === sel && run.frames;
              update((r) => {
                r.variantChoice = { id: sel, edits };
                addLog(r, { phase: 'copy', kind: 'human', detail: { pick: sel, edits, modelPick: parsed.recommendation?.pick } });
                if (!same) {
                  const v = chosenVariant(r);
                  if (v) {
                    const { frames, scenes, caption } = buildFrames(r);
                    r.frames = frames; r.scenes = scenes; r.caption = caption; r.qa = undefined;
                  }
                }
              });
              next();
            }}>Confirm variant & build layout →</button>
          </div>
        </>
      )}
    </div>
  );
}
