import { useState } from 'react';
import { DEFAULT_SETTINGS, getSettings, saveSettings, type Settings as S } from '../lib/settings';

export default function Settings() {
  const [s, setS] = useState<S>(getSettings());
  const [saved, setSaved] = useState(false);
  const up = (p: Partial<S>) => {
    setS({ ...s, ...p });
    setSaved(false);
  };
  const key = (k: keyof S, label: string, hint: string) => (
    <label className="f">
      {label}
      <input type="password" autoComplete="off" value={s[k] as string} onChange={(e) => up({ [k]: e.target.value.trim() } as Partial<S>)} placeholder="not set" />
      <small>{hint}</small>
    </label>
  );
  return (
    <div>
      <h2>Settings & API keys</h2>
      <p className="muted">
        Keys are stored only in this browser's localStorage and sent only to the provider's own API. Nothing is sent to any other
        server. Use a key with a spending limit, and clear it when you're done.
      </p>
      <div className="card">
        <h3>Text model (all phases): Anthropic Claude</h3>
        <div className="grid2">
          {key('anthropicKey', 'Anthropic API key', 'console.anthropic.com → API keys')}
          <label className="f">
            Model
            <input value={s.anthropicModel} onChange={(e) => up({ anthropicModel: e.target.value })} />
            <small>Default claude-opus-5-5</small>
          </label>
          <label className="f">
            Effort
            <select value={s.effort} onChange={(e) => up({ effort: e.target.value as S['effort'] })}>
              {['low', 'medium', 'high', 'xhigh', 'max'].map((x) => <option key={x}>{x}</option>)}
            </select>
            <small>Higher is slower and costs more. "high" is a good default for creative planning.</small>
          </label>
          <label className="f">
            <span className="row"><input type="checkbox" checked={s.includeScreenshots} onChange={(e) => up({ includeScreenshots: e.target.checked })} /> Send the feed screenshots with each call</span>
            <small>Lets the model see the real @gymbeamhr style (6 images, downscaled).</small>
          </label>
        </div>
      </div>
      <div className="card">
        <h3>Image model (scenes only)</h3>
        <div className="row" style={{ marginBottom: 12 }}>
          {(['openai', 'gemini', 'manual'] as const).map((p) => (
            <label key={p} className="row" style={{ gap: 6 }}>
              <input type="radio" checked={s.imageProvider === p} onChange={() => up({ imageProvider: p })} />
              {p === 'openai' ? 'OpenAI' : p === 'gemini' ? 'Google Gemini' : 'Manual upload (any tool)'}
            </label>
          ))}
        </div>
        {s.imageProvider === 'openai' && (
          <div className="grid2">
            {key('openaiKey', 'OpenAI API key', 'platform.openai.com → API keys. Image models may need a verified organization.')}
            <label className="f">Model<input value={s.openaiModel} onChange={(e) => up({ openaiModel: e.target.value })} /><small>e.g. gpt-image-2 or gpt-image-1</small></label>
            <label className="f">Quality<input value={s.openaiQuality} onChange={(e) => up({ openaiQuality: e.target.value })} /><small>low · medium · high · auto (leave empty to omit)</small></label>
          </div>
        )}
        {s.imageProvider === 'gemini' && (
          <div className="grid2">
            {key('geminiKey', 'Gemini API key', 'aistudio.google.com → Get API key')}
            <label className="f">Model<input value={s.geminiModel} onChange={(e) => up({ geminiModel: e.target.value })} /><small>e.g. gemini-3.1-flash-image-preview</small></label>
          </div>
        )}
        {s.imageProvider === 'manual' && (
          <p className="muted">In phase 5 the app shows each scene prompt; generate it in any tool (Midjourney, ChatGPT, Firefly…) and upload the result.</p>
        )}
      </div>
      <div className="row">
        <button className="primary" onClick={() => { saveSettings(s); setSaved(true); }}>Save settings</button>
        <button onClick={() => { setS({ ...DEFAULT_SETTINGS, anthropicKey: s.anthropicKey, openaiKey: s.openaiKey, geminiKey: s.geminiKey }); setSaved(false); }}>Reset models to defaults</button>
        <button className="danger" onClick={() => { const n = { ...s, anthropicKey: '', openaiKey: '', geminiKey: '' }; setS(n); saveSettings(n); setSaved(true); }}>Clear all keys</button>
        <button onClick={() => {
          const { anthropicKey, openaiKey, geminiKey, ...rest } = s; void anthropicKey; void openaiKey; void geminiKey;
          const a = document.createElement('a');
          a.href = URL.createObjectURL(new Blob([JSON.stringify({ ...rest, anthropicKey: '', openaiKey: '', geminiKey: '' }, null, 2)], { type: 'application/json' }));
          a.download = 'config.json';
          a.click();
        }}>Export config (without keys)</button>
        <label className="row" style={{ gap: 6 }}><span className="muted">Import config:</span>
          <input type="file" accept="application/json" style={{ width: 'auto' }} onChange={async (e) => {
            const f = e.target.files?.[0];
            if (!f) return;
            const j = JSON.parse(await f.text());
            const n = { ...s, ...Object.fromEntries(Object.entries(j).filter(([k, v]) => k in DEFAULT_SETTINGS && !(k.endsWith('Key') && !v))) } as S;
            setS(n); saveSettings(n); setSaved(true);
          }} />
        </label>
        {saved && <span className="tag ok">Saved</span>}
      </div>
    </div>
  );
}
