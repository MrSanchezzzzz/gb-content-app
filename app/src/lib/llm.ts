// Claude calls, directly from the browser (the key never leaves this browser except
// to api.anthropic.com).
import Anthropic from '@anthropic-ai/sdk';
import type { Settings } from './settings';
import { files, getText, getImageBlob, isImage } from './kb';

/** The always-on input files (recipe/templates/README.md "Always-on inputs"). */
export const CONTEXT_TEXT_FILES = [
  'recipe/guidelines.md',
  'research/gymbeam-hr-style-and-audience.md',
  'research/feed-captions.md',
  'research/gymbeam-hr-sources.md',
];

export function systemContext(extra = ''): string {
  const docs = CONTEXT_TEXT_FILES.filter((p) => files().includes(p))
    .map((p) => `<file path="${p}">\n${getText(p)}\n</file>`)
    .join('\n\n');
  return (
    'You are part of a repeatable content recipe for GymBeam Hrvatska (@gymbeamhr). ' +
    'The input files below are binding project knowledge. Images attached to the user turn are the real ' +
    'feed screenshots (research/feed-screenshots/), the real product packshot, and any user references.\n\n' +
    docs +
    (extra ? `\n\n${extra}` : '')
  );
}

type ImgBlock = { type: 'image'; source: { type: 'base64'; media_type: 'image/jpeg' | 'image/png'; data: string } };

async function blobToBlock(b: Blob, maxSide = 1280, keepPng = false): Promise<ImgBlock> {
  const bmp = await createImageBitmap(b);
  const scale = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  const ctx = c.getContext('2d')!;
  if (!keepPng) {
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
  }
  ctx.drawImage(bmp, 0, 0, c.width, c.height);
  const type = keepPng ? 'image/png' : 'image/jpeg';
  const url = c.toDataURL(type, 0.85);
  return { type: 'image', source: { type: 'base64', media_type: type, data: url.split(',')[1] } };
}

export async function imageBlocks(opts: {
  screenshots: boolean;
  product?: string;
  references?: Blob[];
  finals?: Blob[];
}): Promise<Anthropic.Beta.BetaContentBlockParam[]> {
  const out: Anthropic.Beta.BetaContentBlockParam[] = [];
  const label = (t: string) => out.push({ type: 'text', text: t });
  if (opts.screenshots) {
    const shots = files().filter((f) => f.startsWith('research/feed-screenshots/') && isImage(f));
    for (const s of shots) {
      label(`Feed screenshot: ${s}`);
      out.push(await blobToBlock(await getImageBlob(s)));
    }
  }
  if (opts.product) {
    const packshot = opts.product.replace(/-transparent\.png$/i, '.png');
    const p = files().includes(packshot) ? packshot : opts.product;
    label(`Product packshot (read label facts from it): ${p}`);
    out.push(await blobToBlock(await getImageBlob(p), 1000));
  }
  for (const [i, r] of (opts.references ?? []).entries()) {
    label(`User reference image ${i + 1}`);
    out.push(await blobToBlock(r));
  }
  for (const [i, r] of (opts.finals ?? []).entries()) {
    label(`Final rendered slide ${i + 1}`);
    out.push(await blobToBlock(r, 1350, true));
  }
  return out;
}

export async function callClaude(
  s: Settings,
  args: {
    system: string;
    content: Anthropic.Beta.BetaContentBlockParam[];
    onText?: (soFar: string) => void;
    signal?: AbortSignal;
  },
): Promise<{ text: string; usage: unknown; model: string }> {
  if (!s.anthropicKey) throw new Error('Add an Anthropic API key in Settings.');
  const client = new Anthropic({ apiKey: s.anthropicKey, dangerouslyAllowBrowser: true });
  const stream = client.beta.messages.stream(
    {
      model: s.anthropicModel,
      max_tokens: 64000,
      thinking: { type: 'adaptive' },
      output_config: { effort: s.effort },
      // Server-side refusal fallback: if the model declines, the API reruns on a fallback model.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: [{ type: 'text', text: args.system, cache_control: { type: 'ephemeral' } }],
      messages: [{ role: 'user', content: args.content }],
    },
    { signal: args.signal },
  );
  let soFar = '';
  stream.on('text', (t) => {
    soFar += t;
    args.onText?.(soFar);
  });
  const msg = await stream.finalMessage();
  if (msg.stop_reason === 'refusal') throw new Error('The model declined this request (refusal).');
  const text = msg.content
    .filter((b): b is Anthropic.Beta.BetaTextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('');
  if (msg.stop_reason === 'max_tokens') throw new Error('Output hit max_tokens; try again or lower effort.');
  return { text, usage: msg.usage, model: msg.model };
}
