// Turns the editable template markdown files into ready prompts, and parses YAML output.
import { load as yamlLoad, dump as yamlDump } from 'js-yaml';
import { getText } from './kb';

function section(md: string, heading: string): string {
  const i = md.indexOf(heading);
  if (i < 0) return '';
  const rest = md.slice(i + heading.length);
  const next = rest.search(/\n## /);
  return next < 0 ? rest : rest.slice(0, next);
}
function firstFence(s: string): string {
  const m = s.match(/```[a-z]*\n([\s\S]*?)\n```/);
  return m ? m[1] : s.trim();
}

/** Build the prompt from template `path` (its "## Prompt" block + "## Output schema" block). */
export function buildPrompt(path: string, params: Record<string, string>): string {
  const md = getText(path);
  let prompt = firstFence(section(md, '## Prompt'));
  const schema = firstFence(section(md, '## Output schema'));
  prompt = prompt.replace(/\[paste the Output schema block of this template here\]/i, '```yaml\n' + schema + '\n```');
  // The app stores outputs itself; drop the "Save it as runs/..." lines.
  prompt = prompt.replace(/^.*Save (it|the result) as runs\/.*\n?/gim, '');
  prompt = prompt.replace(/\{\{(\w+)\}\}/g, (_, k) => (params[k] ?? '').trim() || '(not given)');
  return prompt;
}

export function parseYaml(text: string): unknown {
  const m = text.match(/```(?:yaml|yml)?\s*\n([\s\S]*?)\n```/);
  return yamlLoad(m ? m[1] : text.trim());
}
export const toYaml = (v: unknown) => yamlDump(v, { lineWidth: 100, noRefs: true });

export const TEMPLATE_FOR_TYPE: Record<string, string> = {
  post: 'recipe/templates/02-post.md',
  carousel: 'recipe/templates/02-carousel.md',
  reel: 'recipe/templates/02-reel.md',
  story: 'recipe/templates/02-reel.md',
};

/** "- [ ] **text**" lines from guidelines.md section 9. */
export function qaChecklist(): { text: string; blocking: boolean; group: string }[] {
  const md = getText('recipe/guidelines.md');
  const sec = section(md, '## 9.');
  const out: { text: string; blocking: boolean; group: string }[] = [];
  let group = '';
  for (const line of sec.split('\n')) {
    const g = line.match(/^\*\*(.+)\*\*\s*$/);
    if (g) group = g[1];
    const m = line.match(/^- \[ \] (.+)$/);
    if (m) out.push({ text: m[1].replace(/\*\*/g, ''), blocking: m[1].startsWith('**'), group });
  }
  return out;
}

export const ANALYSIS_PROMPT = `Phase 2: Brand analysis.
Using the input files and the attached @gymbeamhr feed screenshots, write a concise brand analysis
for the brief below (Markdown, max ~450 words, English with Croatian examples quoted as-is).
Cover: tone of voice, audience, recurring themes, visual style and colours, how products and people
are shown, and 3–5 concrete implications for this brief. Mark each point [V] (verified, cite the file
or URL) or [A] (assumption). List any source you could not access.

Brief:
{{brief}}`;

export const QA_PROMPT = `Phase 6: QA. You are a strict reviewer for GymBeam HR.
Check the attached final rendered slides and the caption below against guidelines.md section 9
(and sections 1–4). Also proofread the Croatian (spelling, diacritics, formal "vi") without rewriting style.

Post format: {{format}}
Goal: {{goal}}
Product: {{product}}
Caption:
{{caption}}

Return ONLY YAML:
checks:
  - item: ""        # checklist item, shortened
    result: pass    # pass | fail | n/a
    note: ""        # what you saw; for fail, the exact fix
proofreading:
  - original: ""
    fix: ""
    why: ""
verdict: ready      # ready | fix-needed
summary: ""`;
