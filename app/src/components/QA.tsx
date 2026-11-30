import { useEffect, useState } from 'react';
import JSZip from 'jszip';
import type { Run } from '../lib/run';
import { addLog, chosenConcept, chosenVariant } from '../lib/run';
import type { Upd } from './RunView';
import { briefText } from './RunView';
import { blobs } from '../lib/storage';
import { qaChecklist, QA_PROMPT, parseYaml } from '../lib/recipe';
import { callClaude, systemContext, imageBlocks } from '../lib/llm';
import { getSettings } from '../lib/settings';
import { useAsync, Busy, PromptPreview, download } from './common';
import { renderAll } from './Visuals';

const fmtName = (t: string) => (t === 'post' ? 'image' : t === 'carousel' ? 'carousel' : 'story');

export default function QA({ run, update }: { run: Run; update: Upd }) {
  const [finals, setFinals] = useState<string[]>([]);
  const [notes, setNotes] = useState(run.qa?.notes ?? '');
  const a = useAsync();
  const z = useAsync();
  const list = qaChecklist();
  const checks = run.qa?.checks ?? {};
  useEffect(() => {
    (async () => {
      const out: string[] = [];
      for (let i = 0; i < (run.frames?.length ?? 0); i++) {
        const b = await blobs.get(`run/${run.id}/final/${i}`);
        if (b) out.push(URL.createObjectURL(b));
      }
      setFinals(out);
    })();
  }, [run.id, run.updatedAt]);

  const prompt = QA_PROMPT.replace('{{format}}', run.brief.type).replace('{{goal}}', run.brief.goal)
    .replace('{{product}}', run.brief.productName).replace('{{caption}}', run.caption ?? '');
  let review: any;
  try { review = run.qa?.review ? parseYaml(run.qa.review) : undefined; } catch { review = undefined; }

  const aiReview = () => a.go(async (signal, onText) => {
    const s = getSettings();
    const bl: Blob[] = [];
    for (let i = 0; i < (run.frames?.length ?? 0); i++) { const b = await blobs.get(`run/${run.id}/final/${i}`); if (b) bl.push(b); }
    const t0 = Date.now();
    const res = await callClaude(s, {
      system: systemContext(),
      content: [...(await imageBlocks({ screenshots: false, product: run.brief.product, finals: bl })), { type: 'text', text: prompt }],
      onText, signal,
    });
    update((r) => {
      r.qa = { ...(r.qa ?? { checks: {}, notes: '' }), review: res.text };
      addLog(r, { phase: 'qa', kind: 'llm', detail: { model: res.model, effort: s.effort, prompt, usage: res.usage, seconds: (Date.now() - t0) / 1000 } });
    });
  });

  const zip = () => z.go(async () => {
    const r = run;
    const n = r.brief.postNumber || '1';
    const fmt = fmtName(r.brief.type);
    const zf = new JSZip();
    const dir = zf.folder(`post-${n}`)!;
    const finalsBl = await renderAll(r);
    finalsBl.forEach((b, i) => dir.file(`post-${n}_${fmt}_${String(i + 1).padStart(2, '0')}.png`, b));
    dir.file(`post-${n}_caption.txt`, r.caption ?? '');
    const c = chosenConcept(r), v = chosenVariant(r);
    dir.file(`post-${n}_README.md`, [
      `# Post ${n}: ${r.brief.productName}`, '',
      `- Instagram profile: https://www.instagram.com/gymbeamhr/`,
      `- Format: ${r.brief.type} (${finalsBl.length} image${finalsBl.length > 1 ? 's' : ''})`,
      `- Goal: ${r.brief.goal}`,
      `- Concept: ${c?.id} ${c?.title} (${c?.angle})`,
      `- Variant: ${v?.id} ${v?.name}`, '',
      `## Why it fits the brand`, c?.highlights?.why_it_fits ?? '', '',
      `## How it serves the goal`, v?.goal_fit ?? c?.goal_fit ?? '', '',
      `## Alt text`, v?.alt_text_hr ?? '', '',
      r.brief.type === 'reel' ? `## Note\nDelivered as a 9:16 frame sequence (motion-graphics storyboard). Shot timings: see 02-reel.yaml.\n` : '',
    ].join('\n'));
    const w = dir.folder('working')!;
    w.file('00-brief.md', briefText(r));
    if (r.analysis) w.file('02-brand-analysis.md', r.analysis.text);
    if (r.concepts) { w.file('01-concepts.prompt.txt', r.concepts.prompt); w.file('01-concepts.yaml', r.concepts.raw); }
    if (r.conceptChoice) w.file('01-choice.md', `Picked: ${r.conceptChoice.id}\n\n${r.conceptChoice.edits}`);
    const t = r.brief.type === 'story' ? 'reel' : r.brief.type;
    if (r.variants) { w.file(`02-${t}.prompt.txt`, r.variants.prompt); w.file(`02-${t}.yaml`, r.variants.raw); }
    if (r.variantChoice) w.file('02-choice.md', `Picked: ${r.variantChoice.id}\n\n${r.variantChoice.edits}`);
    w.file('03-layout.json', JSON.stringify({ frames: r.frames, scenes: r.scenes }, null, 2));
    for (const sc of r.scenes ?? []) {
      const k = sc.attempts[sc.selected];
      if (k) { const b = await blobs.get(k); if (b) w.file(`03-scene-${sc.id}.png`, b); }
      w.file(`03-scene-${sc.id}.prompt.txt`, sc.prompt + (sc.negative ? `\n\nAvoid: ${sc.negative}` : ''));
    }
    w.file('04-qa.md', [
      '# QA (guidelines.md section 9)', '',
      ...list.map((it) => `- [${checks[it.text] ? 'x' : ' '}] ${it.blocking ? '**' : ''}${it.text}${it.blocking ? '**' : ''}`),
      '', '## Notes', r.qa?.notes ?? '', '', '## AI review', '```yaml', r.qa?.review ?? '(not run)', '```',
    ].join('\n'));
    w.file('generation-log.json', JSON.stringify(r.log, null, 2));
    w.file('run.json', JSON.stringify(r, null, 2));
    download(`post-${n}_${r.brief.productName.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}.zip`, await zf.generateAsync({ type: 'blob' }));
    update((x) => { addLog(x, { phase: 'qa', kind: 'info', detail: { exported: true } }); });
  });

  const blocking = list.filter((i) => i.blocking && !checks[i.text]);
  return (
    <div>
      <div className="card">
        <h3>Phase 6 · QA & delivery</h3>
        <p className="muted">Input: final slides + caption. Output: QA record and a ZIP with media, caption, rationale, all intermediate outputs, prompts and the generation log.</p>
        <div className="slidestrip">{finals.map((u, i) => <a key={i} href={u} target="_blank"><img src={u} /></a>)}</div>
        <pre className="out" style={{ background: '#fafafa', color: '#222', border: '1px solid #eee' }}>{run.caption}</pre>
      </div>
      <div className="card">
        <h3>AI review (second pass, model only finds errors)</h3>
        <PromptPreview text={prompt} />
        <button className="primary" disabled={a.busy} onClick={aiReview}>{run.qa?.review ? 'Re-run' : 'Run'} AI QA review</button>
        <Busy a={a} label="Reviewing" />
        {review?.checks && (
          <>
            <p><span className={'tag ' + (review.verdict === 'ready' ? 'ok' : 'bad')}>{review.verdict}</span> {review.summary}</p>
            <table className="qa"><tbody>
              {review.checks.map((c: any, i: number) => (
                <tr key={i}><td><span className={'tag ' + (c.result === 'pass' ? 'ok' : c.result === 'fail' ? 'bad' : '')}>{c.result}</span></td><td>{c.item}</td><td className="muted">{c.note}</td></tr>
              ))}
            </tbody></table>
            {(review.proofreading ?? []).length > 0 && (
              <><h3 style={{ marginTop: 12 }}>Proofreading</h3>
                <table className="qa"><tbody>{review.proofreading.map((p: any, i: number) => <tr key={i}><td>{p.original}</td><td>→ <b>{p.fix}</b></td><td className="muted">{p.why}</td></tr>)}</tbody></table></>
            )}
            <p className="muted">Fix issues in phase 5 (text, layout) or regenerate a scene, then re-run.</p>
          </>
        )}
        {run.qa?.review && !review?.checks && <pre className="out">{run.qa.review}</pre>}
      </div>
      <div className="card">
        <h3>Human checklist (from recipe/guidelines.md section 9)</h3>
        <table className="qa"><tbody>
          {list.map((it) => (
            <tr key={it.text}>
              <td><input type="checkbox" checked={!!checks[it.text]} onChange={(e) => update((r) => { r.qa ??= { checks: {}, notes: '' }; r.qa.checks[it.text] = e.target.checked; })} /></td>
              <td>{it.blocking ? <b>{it.text}</b> : it.text}</td><td className="muted">{it.group}</td>
            </tr>
          ))}
        </tbody></table>
        <label className="f" style={{ marginTop: 10 }}>QA notes and fixes made
          <textarea className="prose" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => update((r) => { r.qa ??= { checks: {}, notes: '' }; r.qa.notes = notes; })} />
        </label>
      </div>
      {blocking.length > 0 && <div className="note">{blocking.length} blocking (bold) item{blocking.length > 1 ? 's are' : ' is'} not ticked yet. You can still export a draft.</div>}
      <Busy a={z} label="Building ZIP" />
      <button className="primary" disabled={z.busy} onClick={zip}>Download delivery ZIP</button>
    </div>
  );
}
