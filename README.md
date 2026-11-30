# GymBeam Hrvatska · AI recipe for three Instagram posts

A repeatable AI recipe that goes from a brief to finished Instagram posts for [@gymbeamhr](https://www.instagram.com/gymbeamhr/), with a browser app that runs every phase and composites the real packshots and logo over AI-generated scenes.

Read first: [`docs/GymBeam-HR_AI-recept_upute-i-osvrt.pdf`](docs/GymBeam-HR_AI-recept_upute-i-osvrt.pdf) (2 pages: how to run, phases, decisions, QA, limits, time spent, proposed improvement).

## Quick start

```bash
cd app
npm install
npm run dev        # http://localhost:5173  (or: npm run build && npm run preview)
```

The finished demo run (all three posts, every phase) loads on first launch, with no API key needed. To run new posts, open **Settings & API keys**: Anthropic is required, and OpenAI or Gemini is optional for scenes (or use "manual" and upload a scene made in any tool). See [`app/config.example.json`](app/config.example.json) for all settings, with empty keys. Never commit a `config.json` with keys (it is git-ignored). Full details are in [`app/README.md`](app/README.md).

`npm run dev` and `npm run build` copy `recipe/`, `research/` and `assets/` into `app/public/defaults/` (git-ignored), so editing those folders changes what the app uses.

## Repository layout

| Path | Contents |
|---|---|
| `app/` | React + TypeScript app (no backend), with the demo run in `app/public/demo/` |
| `recipe/` | `guidelines.md` (binding rules, QA checklist §9), prompt templates per phase/format, `SCENE-PROMPTS.md` |
| `research/` | Instagram profile and sources, style and audience analysis, real feed captions, 6 feed screenshots |
| `assets/` | Real GymBeam logos and product cut-outs (input references, with `SOURCES.md`) |
| `runs/` | One saved run per post: brief, every prompt, raw model output, human picks, layout, scenes, QA, generation log, and `final/` images with caption and rationale |
| `docs/` | The PDF with instructions and review |

## The three posts

| | Product | Format | Goal |
|---|---|---|---|
| Objava 1 | Magnesium Chelate - GymBeam (180 kapsula) | Carousel, 6 slides | Education / saves |
| Objava 2 | MOXY Power+ 330 ml Wild Berries | Single image | Engagement / comments |
| Objava 3 | RunCollg® Collagen, okus naranče (500 g) | Story, 5 frames | Product interest |

## Prompt-pack alternative (no code)

Attach `recipe/guidelines.md`, `research/*` and the product cut-outs to a Claude chat, then paste `recipe/templates/01-concepts.md` and the matching `02-*.md` template with the brief filled in. See [`recipe/templates/README.md`](recipe/templates/README.md).
