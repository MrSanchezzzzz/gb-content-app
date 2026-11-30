import { useEffect, useMemo, useState } from 'react';
import { marked } from 'marked';
import { getText, getDefaultText, isOverridden, resetFile, resetAll, isImage, getImageUrl, putImage } from '../lib/kb';
import { folders, readEntry, writeEntry, entryEdited, type Entry } from '../lib/sections';
import { load, save } from '../lib/storage';

function Thumb({ file, tick }: { file: string; tick: number }) {
  const [u, setU] = useState('');
  useEffect(() => { getImageUrl(file).then(setU); }, [file, tick]);
  return u ? <img src={u} className="kthumb" /> : null;
}

export default function Knowledge() {
  const [tick, setTick] = useState(0);
  const fs = useMemo(() => folders(), [tick]); // eslint-disable-line
  const [open, setOpen] = useState<Record<string, boolean>>(load('kb.open', { general: true }));
  const [cur, setCur] = useState<Entry>(fs[0].entries[0]);
  const [mode, setMode] = useState<'preview' | 'edit'>('preview');
  const [draft, setDraft] = useState(readEntry(cur));
  const [img, setImg] = useState('');
  const [q, setQ] = useState('');
  const [newName, setNewName] = useState('');
  const refresh = () => setTick((t) => t + 1);

  useEffect(() => {
    if (isImage(cur.file)) getImageUrl(cur.file).then(setImg);
    else setDraft(readEntry(cur));
  }, [cur.id, tick]); // eslint-disable-line

  const toggle = (id: string) => { const n = { ...open, [id]: !open[id] }; setOpen(n); save('kb.open', n); };
  const select = (e: Entry) => {
    if (mode === 'edit' && draft !== readEntry(cur) && !confirm('Discard unsaved changes?')) return;
    setCur(e); setMode('preview');
  };
  const folderOf = fs.find((f) => f.entries.some((e) => e.id === cur.id));
  const dirty = !isImage(cur.file) && draft !== readEntry(cur);
  const edited = isImage(cur.file) ? isOverridden(cur.file) : entryEdited(cur);
  const resetEntry = async () => {
    if (isImage(cur.file) || !cur.heading) await resetFile(cur.file);
    else {
      writeEntry(cur, readEntry(cur, true));
      if (getText(cur.file) === getDefaultText(cur.file)) await resetFile(cur.file);
    }
    refresh();
  };
  const ql = q.trim().toLowerCase();

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <h2>Sources & knowledge</h2>
          <p className="muted" style={{ margin: 0 }}>Everything the recipe reads, grouped by topic. Edits stay in this browser; reset brings back the bundled default.</p>
        </div>
        <button className="danger" onClick={async () => { if (confirm('Reset every source to the bundled default?')) { await resetAll(); refresh(); } }}>Reset all to defaults</button>
      </div>
      <div className="kbgrid" style={{ marginTop: 14 }}>
        <div className="kbnav">
          <input placeholder="Filter sections…" value={q} onChange={(e) => setQ(e.target.value)} style={{ marginBottom: 8 }} />
          {fs.map((f) => {
            const entries = f.entries.filter((e) => !ql || e.title.toLowerCase().includes(ql) || f.title.toLowerCase().includes(ql));
            if (!entries.length) return null;
            const isOpen = !!ql || !!open[f.id];
            const nEdited = f.entries.filter((e) => (isImage(e.file) ? isOverridden(e.file) : entryEdited(e))).length;
            return (
              <div key={f.id} className={'kfolder' + (isOpen ? ' open' : '')}>
                <button className="khead" onClick={() => toggle(f.id)}>
                  <span className="chev">{isOpen ? '▾' : '▸'}</span>
                  <span className="kicon">{f.icon}</span>
                  <span className="ktitle">{f.title}</span>
                  {nEdited > 0 && <span className="tag orange">{nEdited} edited</span>}
                  <span className="kcount">{f.entries.length}</span>
                </button>
                {isOpen && (
                  <div className="kbody">
                    <div className="kblurb">{f.blurb}</div>
                    {entries.map((e) => (
                      <button key={e.id} className={'kentry' + (e.id === cur.id ? ' active' : '')} onClick={() => select(e)}>
                        {isImage(e.file) && <Thumb file={e.file} tick={tick} />}
                        <span>{e.title}</span>
                        {(isImage(e.file) ? isOverridden(e.file) : entryEdited(e)) && <span className="dot" title="edited" />}
                      </button>
                    ))}
                    {f.id === 'products' && (
                      <div className="kadd">
                        <div className="muted">Add a product cut-out (transparent PNG)</div>
                        <input placeholder="slug, e.g. just-whey-chocolate" value={newName} onChange={(e) => setNewName(e.target.value.replace(/[^a-z0-9-]/gi, '-').toLowerCase())} />
                        <input type="file" accept="image/png" disabled={!newName} onChange={async (e) => {
                          const fl = e.target.files?.[0];
                          if (!fl) return;
                          const p = `assets/products/${newName}-transparent.png`;
                          await putImage(p, fl);
                          setNewName('');
                          refresh();
                          setCur({ id: p, title: p.split('/').pop()!, file: p });
                        }} />
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="card kview">
          <div className="kcrumb">{folderOf?.icon} {folderOf?.title}</div>
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 4 }}>
            <h3 style={{ fontSize: 19, margin: 0 }}>{cur.title} {edited && <span className="tag orange">edited</span>}</h3>
            <div className="row">
              {!isImage(cur.file) && (
                <div className="seg">
                  <button className={mode === 'preview' ? 'on' : ''} onClick={() => setMode('preview')}>Preview</button>
                  <button className={mode === 'edit' ? 'on' : ''} onClick={() => setMode('edit')}>Edit</button>
                </div>
              )}
              {mode === 'edit' && <button className="primary" disabled={!dirty} onClick={() => { writeEntry(cur, draft); refresh(); setMode('preview'); }}>Save</button>}
              {mode === 'edit' && dirty && <button onClick={() => setDraft(readEntry(cur))}>Discard</button>}
              {edited && <button onClick={resetEntry}>Reset to default</button>}
            </div>
          </div>
          <div className="muted" style={{ fontSize: 12, marginBottom: 12 }}>
            <code>{cur.file}</code>{cur.heading && <> › section “{cur.heading.replace(/^## /, '')}”</>}{cur.hint && <> · {cur.hint}</>}
          </div>
          {isImage(cur.file) ? (
            <div>
              <img src={img} className="kimg" />
              <div className="row" style={{ marginTop: 10 }}>
                <span className="muted">Replace this image (kept in this browser):</span>
                <input type="file" accept="image/*" style={{ width: 'auto' }} onChange={async (e) => { const fl = e.target.files?.[0]; if (fl) { await putImage(cur.file, fl); refresh(); } }} />
              </div>
            </div>
          ) : mode === 'preview' ? (
            readEntry(cur) ? <div className="md" dangerouslySetInnerHTML={{ __html: marked.parse(readEntry(cur), { async: false }) as string }} />
              : <div className="note">This section's heading was not found in <code>{cur.file}</code> (it may have been renamed). Edit the whole file under “Other files”, or reset it.</div>
          ) : (
            <textarea value={draft} onChange={(e) => setDraft(e.target.value)} style={{ height: '68vh' }} spellCheck={false} />
          )}
        </div>
      </div>
    </div>
  );
}
