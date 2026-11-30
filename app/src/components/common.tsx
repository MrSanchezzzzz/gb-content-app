import { useRef, useState } from 'react';

export function useAsync() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [stream, setStream] = useState('');
  const abort = useRef<AbortController | null>(null);
  async function go(fn: (signal: AbortSignal, onText: (t: string) => void) => Promise<void>) {
    setBusy(true);
    setError('');
    setStream('');
    abort.current = new AbortController();
    try {
      await fn(abort.current.signal, setStream);
    } catch (e: any) {
      if (e?.name !== 'AbortError' && !/abort/i.test(String(e?.message))) setError(String(e?.message ?? e));
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, stream, go, stop: () => abort.current?.abort(), setError };
}

export function Busy({ a, label }: { a: ReturnType<typeof useAsync>; label: string }) {
  if (!a.busy && !a.error) return null;
  return (
    <div>
      {a.busy && (
        <div className="note row">
          <span>⏳ {label}… {a.stream ? `${a.stream.length} chars received` : 'thinking (this can take 1–3 minutes)'}</span>
          <button onClick={a.stop}>Stop</button>
        </div>
      )}
      {a.busy && a.stream && <pre className="out">{a.stream.slice(-3000)}</pre>}
      {a.error && <div className="err">{a.error}</div>}
    </div>
  );
}

export function PromptPreview({ text }: { text: string }) {
  return (
    <details style={{ margin: '8px 0' }}>
      <summary className="muted">Show the exact prompt that will be sent ({text.length} chars, plus the knowledge files as system context)</summary>
      <pre className="out">{text}</pre>
    </details>
  );
}

export function download(name: string, blob: Blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
