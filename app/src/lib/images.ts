// Scene generation, called directly from the browser. The model only makes the scene;
// product, logo and text are composited afterwards (guidelines.md 6.1).
import type { Settings } from './settings';

export type Aspect = '4:5' | '9:16';

function b64ToBlob(b64: string, type = 'image/png') {
  const bin = atob(b64);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type });
}

export function fullPrompt(prompt: string, negative: string) {
  const neg = negative?.trim() ? `\nAvoid: ${negative.trim()}` : '';
  return `${prompt.trim()}${neg}\nAbsolutely no text, letters, logos, labels or product packaging anywhere in the image.`;
}

export async function generateScene(s: Settings, prompt: string, aspect: Aspect): Promise<Blob> {
  if (s.imageProvider === 'openai') {
    if (!s.openaiKey) throw new Error('Add an OpenAI API key in Settings.');
    const body: Record<string, unknown> = {
      model: s.openaiModel,
      prompt,
      n: 1,
      size: '1024x1536', // portrait; cropped to 4:5 or 9:16 in layout
    };
    if (s.openaiQuality) body.quality = s.openaiQuality;
    const r = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${s.openaiKey}` },
      body: JSON.stringify(body),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(`OpenAI ${r.status}: ${j?.error?.message ?? JSON.stringify(j)}`);
    const d = j.data?.[0];
    if (d?.b64_json) return b64ToBlob(d.b64_json);
    if (d?.url) return fetch(d.url).then((x) => x.blob());
    throw new Error('OpenAI returned no image');
  }
  if (s.imageProvider === 'gemini') {
    if (!s.geminiKey) throw new Error('Add a Gemini API key in Settings.');
    const r = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(s.geminiModel)}:generateContent`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': s.geminiKey },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseModalities: ['IMAGE'], imageConfig: { aspectRatio: aspect } },
        }),
      },
    );
    const j = await r.json();
    if (!r.ok) throw new Error(`Gemini ${r.status}: ${j?.error?.message ?? JSON.stringify(j)}`);
    for (const part of j.candidates?.[0]?.content?.parts ?? []) {
      const d = part.inlineData ?? part.inline_data;
      if (d?.data) return b64ToBlob(d.data, d.mimeType ?? d.mime_type ?? 'image/png');
    }
    throw new Error('Gemini returned no image: ' + JSON.stringify(j).slice(0, 300));
  }
  throw new Error('Image provider is "manual": upload a scene image instead.');
}
