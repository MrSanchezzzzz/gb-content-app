# GymBeam HR · AI post recipe (web app)

A small React app with no backend. It runs the whole recipe in the browser, from the brief to three finished Instagram posts for [@gymbeamhr](https://www.instagram.com/gymbeamhr/). Everything is stored locally: text in `localStorage`, images in IndexedDB. API calls go straight from the browser to Anthropic and to OpenAI or Google.

## Run it

Requirements: Node 20+ and a current Chrome, Edge or Firefox.

```bash
cd app
npm install
npm run dev          # http://localhost:5173
# or a production build:
npm run build && npm run preview
```

After `npm run build`, you can also serve `dist/` with any static server, for example `npx serve dist`. It has to be served over http(s), because it won't run from `file://`.

Then open **Settings & API keys**:

| Key | Needed for | Default model |
|---|---|---|
| Anthropic | phases 2, 3, 4 and the AI QA review (required) | `claude-opus-5-5`, adaptive thinking, effort `high`, server-side refusal fallback |
| OpenAI **or** Gemini | scene images in phase 5 (optional) | `gpt-image-2` / `gemini-3.1-flash-image-preview` |
| none ("manual") | upload a scene made in any tool | n/a |

Keys stay in this browser's localStorage and are only sent to the provider's own API. `config.example.json` shows every setting without keys. Use **Export config (without keys)** / **Import config** to move settings between browsers. Never commit a `config.json` that contains keys (it is git-ignored).

## Phases (each saves its output; a closed tab resumes at the next unfinished phase)

| # | Phase | Input | What happens | Output (saved, and in the ZIP under `working/`) |
|---|---|---|---|---|
| 1 | Brief | You | Product (real cut-out), format, goal, audience, season, links, notes, reference images | `00-brief.md` |
| 2 | Brand analysis | Brief, research files, 6 feed screenshots | Claude writes an analysis for this brief with [V]/[A] marks, or you reuse the bundled research | `02-brand-analysis.md` |
| 3 | Plan | Brief, analysis, `recipe/templates/01-concepts.md` | 3 concepts; **you pick or merge one** | `01-concepts.yaml`, `01-choice.md`, prompt |
| 4 | Copy & art direction | Chosen concept, `02-post/02-carousel/02-reel.md` | 3 variants with caption, scene prompt, layout and a self-check; **you pick one** | `02-<type>.yaml`, `02-choice.md`, prompt |
| 5 | Visuals & layout | Chosen variant | The image model makes the **scene only**. The real product cut-out, real logo and Croatian text are composited on a canvas (Anton headline, Inter body). Everything stays editable: text, positions, logo version, scene attempts | slides PNG, `03-layout.json`, scenes and their prompts |
| 6 | QA & delivery | Slides and caption | Checklist parsed from `guidelines.md` §9, an AI review with proofreading, your notes, then **Download delivery ZIP** | `post-<n>_<format>_<NN>.png`, `post-<n>_caption.txt`, `post-<n>_README.md` (goal, format, rationale), `04-qa.md`, `generation-log.json`, `run.json` |

Run one post per finished Instagram post (Post 1, 2, 3).

## Demo run (pre-baked, no API key needed)

`public/demo/` holds one complete run of the recipe for all three posts, and the app loads it into the browser on first launch (Posts 1–3 in the sidebar, tagged "demo"). Every phase is filled in, with the exact prompt the app builds from the templates, the raw YAML output, the human pick at each step, the scenes, the layout, the QA review and the generation log. Open phase 6 to download a post's delivery ZIP.

| Post | Product | Format · goal | Concept → variant |
|---|---|---|---|
| 1 | Magnesium Chelate (bisglicinat) | carousel, 6 slides · education/saves | C1 myth vs fact → K1 strikethrough myths |
| 2 | MOXY Power+ Wild Berries | single image · engagement/comments | C1 meeting or workout → P1 office/gym split |
| 3 | RunCollg® Collagen Orange | story, 5 frames · product interest | C1 orange morning smoothie → R1 step-by-step |

How it was made: the text phases (2–4 and the QA review) were run with Claude (`claude-opus-5-5`) using the app's prompts verbatim. The scenes were generated in ChatGPT from the scene prompts and uploaded (the "manual" image option), then composited with this app's own `compose.ts`. Hand edits made in phase 5 and QA are recorded in each run's generation log. **Restore demo runs** on the home page resets them; deleting a demo run keeps it deleted. The same files also sit outside the app in `../runs/`.

## Editable defaults

**Sources & knowledge** groups everything the recipe reads into collapsible sections: General guidelines, Post guidelines, Visual identity & image generation, Brand info, Audience, Instagram feed examples, Sources & open items, Prompt templates, Product images and Logos. Guideline and research files are shown section by section (for example "Caption structure" is `guidelines.md` §3); editing a section writes it back into the same file, so the models still get whole files. Each section has a rendered preview, an editor and **Reset to default**; images can be replaced, and new product cut-outs added. Section mapping lives in `src/lib/sections.ts`. The prompts come straight from the templates (their `## Prompt` and `## Output schema` blocks), so editing a template changes the recipe.

The defaults are copied from `../recipe`, `../research` and `../assets` into `public/defaults/` by `scripts/sync-defaults.mjs`, which runs before `dev` and `build`. If those folders are missing, the bundled copy is used.

## What can vary between runs

The models are not deterministic, so wording, concepts and scenes change from run to run. The rules stay fixed: verified facts only, EU claim wording, the MOXY caffeine warning, formal "vi", the real logo and packaging, formats and file names. For repeatability, the generation log records the model, effort, the full prompt, token usage and timing for every call, plus the provider, model, prompt and picked attempt for every scene.

## Limits

- Reels and stories are delivered as 9:16 frame sequences (a motion-graphics storyboard with shot timings), not as rendered video.
- The model can't browse. Facts come from the bundled research and the product packshot, so paste any new facts into the brief notes.
- Browser-side keys are fine for a local demo. A shared deployment would need a small proxy so keys stay on a server.
- localStorage holds about 5 MB of text, which is plenty for dozens of runs. Images go to IndexedDB.

## Code map

```
src/lib/kb.ts        bundled defaults + local overrides (reset to default)
src/lib/sections.ts  how the sources tab groups files into sections
src/lib/recipe.ts    template → prompt, YAML parsing, QA checklist from guidelines §9
src/lib/llm.ts       Claude calls (streaming, cached system context, images)
src/lib/images.ts    OpenAI / Gemini scene generation
src/lib/frames.ts    chosen variant → editable layout frames + scene list
src/lib/compose.ts   canvas compositor (scene + real cut-out + real logo + text)
src/lib/run.ts       run state, phases, resume, generation log
src/components/*     Settings, Knowledge, phase screens, QA/ZIP
```
