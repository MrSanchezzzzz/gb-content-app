# Recipe templates

Prompt templates for the Plan and Generation phases. Each step reads files, writes one YAML file into `runs/<run_id>/`, and the next step reads that file, so a stopped run can resume from the last saved step.

## Flow

| Step | Template | Input | Output |
|---|---|---|---|
| 1 | `01-concepts.md` | product, type, goal (+ optional audience, season, notes) | `runs/<run_id>/01-concepts.yaml`: 3 concepts with highlights |
| 1h | human | pick/merge a concept | `runs/<run_id>/01-choice.md` |
| 2 | `02-post.md` · `02-carousel.md` · `02-reel.md` (by type) | chosen concept + optional suggestions | `runs/<run_id>/02-<type>.yaml`: 3 content variants |
| 2h | human | pick a variant, note edits | `runs/<run_id>/02-choice.md` |
| 3 | (next: image generation + layout) | chosen variant | media files |
| 4 | QA | media + caption | checklist from `guidelines.md` section 9 |

`_format-common.md` holds the header, params and rules shared by all three 02 templates. They are already inlined in each 02 prompt; if you change the shared rules, update all three.

Story: run step 1 with `type: story`, then use `02-reel.md` with `production: motion-graphics` and treat each shot as a story frame (max ~15 words per frame, sticker CTA).

## Always-on inputs
`recipe/guidelines.md`, `research/gymbeam-hr-style-and-audience.md`, `research/feed-captions.md`, `research/feed-screenshots/`, `assets/products/`, `assets/logos/`.
