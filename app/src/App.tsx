import { useEffect, useState } from 'react';
import { initKb, productFiles, productLabel } from './lib/kb';
import { listRuns, newRun, saveRun, getRun, deleteRun, resumePhase, PHASES, type Run } from './lib/run';
import { getSettings } from './lib/settings';
import Settings from './components/Settings';
import Knowledge from './components/Knowledge';
import RunView from './components/RunView';
import { seedDemo, reloadDemo } from './lib/demo';

type View = { kind: 'home' } | { kind: 'settings' } | { kind: 'knowledge' } | { kind: 'run'; id: string };

export default function App() {
  const [ready, setReady] = useState(false);
  const [err, setErr] = useState('');
  const [view, setView] = useState<View>({ kind: 'home' });
  const [runs, setRuns] = useState<Run[]>([]);
  useEffect(() => {
    initKb().then(seedDemo).then(() => { setReady(true); setRuns(listRuns()); }).catch((e) => setErr(String(e)));
  }, []);
  if (err) return <div className="err">Could not load bundled defaults: {err}</div>;
  if (!ready) return <p style={{ padding: 24 }}>Loading recipe…</p>;

  const create = () => {
    const p = productFiles()[0] ?? '';
    const r = newRun(p, productLabel(p));
    r.brief.postNumber = String(runs.length + 1);
    saveRun(r);
    setRuns(listRuns());
    setView({ kind: 'run', id: r.id });
  };
  const s = getSettings();
  const current = view.kind === 'run' ? getRun(view.id) : null;

  return (
    <div className="app">
      <nav className="side">
        <div className="brand">GymBeam HR <span>AI recipe</span></div>
        <button className={'nav' + (view.kind === 'home' ? ' active' : '')} onClick={() => setView({ kind: 'home' })}>How it works</button>
        <button className={'nav' + (view.kind === 'settings' ? ' active' : '')} onClick={() => setView({ kind: 'settings' })}>Settings & API keys {!s.anthropicKey && '⚠️'}</button>
        <button className={'nav' + (view.kind === 'knowledge' ? ' active' : '')} onClick={() => setView({ kind: 'knowledge' })}>Sources & knowledge</button>
        <div className="sec">Posts</div>
        {runs.map((r) => (
          <button key={r.id} className={'nav' + (view.kind === 'run' && view.id === r.id ? ' active' : '')} onClick={() => setView({ kind: 'run', id: r.id })}>
            Post {r.brief.postNumber}: {r.brief.productName.slice(0, 22)}
            <div style={{ fontSize: 11, opacity: 0.7 }}>{r.demo && 'demo · '}{r.brief.type} · {PHASES[resumePhase(r)].label}</div>
          </button>
        ))}
        <button className="nav" style={{ color: '#ff8c32' }} onClick={create}>+ New post</button>
        <div style={{ flex: 1 }} />
        {view.kind === 'run' && (
          <button className="nav" style={{ color: '#f88' }} onClick={async () => {
            if (!confirm('Delete this post run and its images?')) return;
            await deleteRun(view.id);
            setRuns(listRuns());
            setView({ kind: 'home' });
          }}>Delete this run</button>
        )}
        <div className="small">Everything is stored in this browser (localStorage + IndexedDB). No backend.</div>
      </nav>
      <main>
        {view.kind === 'home' && <Home onNew={create} hasKey={!!s.anthropicKey} goSettings={() => setView({ kind: 'settings' })} onReloadDemo={async () => { if (!confirm('Restore the 3 demo runs to their bundled state? Edits made to them are lost.')) return; await reloadDemo(); setRuns(listRuns()); }} />}
        {view.kind === 'settings' && <Settings />}
        {view.kind === 'knowledge' && <Knowledge />}
        {view.kind === 'run' && current && <RunView key={current.id} initial={current} phase0={resumePhase(current)} onChange={() => setRuns(listRuns())} />}
      </main>
    </div>
  );
}

function Home({ onNew, hasKey, goSettings, onReloadDemo }: { onNew: () => void; hasKey: boolean; goSettings: () => void; onReloadDemo: () => void }) {
  return (
    <div>
      <h2>From Instagram brand to finished posts: a repeatable recipe</h2>
      <p className="muted">Brand: GymBeam Hrvatska, <a href="https://www.instagram.com/gymbeamhr/" target="_blank">@gymbeamhr</a>. Run one "post" per finished Instagram post (3 for the assignment).</p>
      {!hasKey && <div className="note">Start by adding your API keys: <button className="link" onClick={goSettings}>Settings & API keys</button>. Anthropic is required; an image key (OpenAI or Gemini) is optional, since you can upload scenes made in any tool.</div>}
      <div className="card">
        <h3>Phases</h3>
        <table className="qa"><tbody>
          <tr><td><b>1. Brief</b></td><td>Product, format, goal, audience, season, links, references</td><td className="muted">you</td></tr>
          <tr><td><b>2. Brand analysis</b></td><td>Claude reads research files + feed screenshots and writes a brief-specific analysis (or reuse the bundled research)</td><td className="muted">Claude</td></tr>
          <tr><td><b>3. Plan</b></td><td>Template 01-concepts → 3 concepts → <b>you pick or merge one</b></td><td className="muted">Claude + you</td></tr>
          <tr><td><b>4. Copy & art direction</b></td><td>Template 02-post / 02-carousel / 02-reel → 3 variants with caption, scene prompt and layout → <b>you pick one</b></td><td className="muted">Claude + you</td></tr>
          <tr><td><b>5. Visuals & layout</b></td><td>Image model makes the scene only; the real product cut-out, real logo and Croatian text are composited in the browser</td><td className="muted">image model + you</td></tr>
          <tr><td><b>6. QA & delivery</b></td><td>Checklist from guidelines.md §9, AI review + proofreading, ZIP with media, caption, rationale, prompts and log</td><td className="muted">Claude + you</td></tr>
        </tbody></table>
        <p className="muted">Every phase saves its output as soon as it finishes. Close the tab any time; the run reopens at the next unfinished phase.</p>
      </div>
      <div className="card">
        <h3>Bundled sources (editable under Sources & knowledge, with reset to default)</h3>
        <ul>
          <li><code>recipe/guidelines.md</code>: binding brand, copy, claims, visual and QA rules</li>
          <li><code>recipe/templates/</code>: the prompt templates the app sends (edit them to change the recipe)</li>
          <li><code>research/</code>: sources, style & audience analysis, real feed captions, 6 feed screenshots</li>
          <li><code>assets/</code>: official logo files and product cut-outs</li>
        </ul>
      </div>
      <div className="card">
        <h3>Demo run (pre-baked)</h3>
        <p>
          Posts 1–3 in the sidebar are a complete run of this recipe, saved phase by phase: brief, brand analysis, 3 concepts and the pick,
          3 variants and the pick, scenes and layout, QA. Open any post to see every phase's prompt, raw YAML, choices and the generation log,
          or go to phase 6 to download its delivery ZIP. No API key is needed to browse them.
        </p>
        <p className="muted">
          The text phases were executed with Claude (claude-opus-5-5) using exactly the prompts the app builds from the templates; scenes were
          generated in ChatGPT from the scene prompts and uploaded (the "manual" image option). Editing a demo run changes your local copy only.
        </p>
        <button onClick={onReloadDemo}>Restore demo runs</button>
      </div>
      <button className="primary" onClick={onNew}>+ Start a new post</button>
    </div>
  );
}
