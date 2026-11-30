# Template 01: Concepts (product + type + goal → 3 concepts)

**Phase:** Plan. **Run in:** any chat/agent model with file access (Claude, ChatGPT). Paste the prompt below, fill the `{{ }}` params, attach or point to the input files.

## Parameters

| Param | Required | Values / example |
|---|---|---|
| `{{product}}` | yes | Exact shop name, e.g. `Magnesium Chelate - GymBeam (180 caps)` |
| `{{type}}` | yes | `post` · `carousel` · `reel` · `story` |
| `{{goal}}` | yes | `education/saves` · `engagement/comments` · `shares` · `product interest` · `awareness` |
| `{{audience}}` | no | Persona, e.g. "žena 22–30, početnica u teretani". Default: pick from research file section 4. |
| `{{season}}` | no | Date or occasion, e.g. "prosinac, blagdani". Default: today's date. |
| `{{notes}}` | no | Any extra direction from the user (must-haves, things to avoid). |
| `{{run_id}}` | no | Folder name for outputs. Default: `<date>_<product-slug>`. |

## Input files (read all before answering)
- `recipe/guidelines.md` (rules; sections 1–5 and 8 matter most here)
- `research/gymbeam-hr-style-and-audience.md`
- `research/feed-captions.md` and `research/feed-screenshots/` (real tone and visuals)
- Product image from `assets/products/` (read label facts from it)

## Prompt

```
You are a senior social media creative for GymBeam Hrvatska (@gymbeamhr).
Read the input files listed above first. guidelines.md is binding: any concept
that breaks section 1 (non-negotiables) is invalid.

Brief
- Product: {{product}}
- Format type: {{type}}
- Goal: {{goal}}
- Audience: {{audience}}
- Season / date: {{season}}
- Extra notes: {{notes}}

Task
Propose exactly 3 concept variants for one Instagram {{type}} that serves the goal.
Make the 3 clearly different in angle (e.g. one educational, one humorous/relatable,
one lifestyle/aspirational), not three wordings of the same idea.

Rules
- Use only product facts you can see on the label or in the input files. List each
  fact you use with its source. If a fact is not verified, do not use it.
- Health claims only with the wording in guidelines.md 4.4. Collagen: no health claims.
  MOXY: caffeine warning required.
- No prices, discounts, codes, dates or real-person quotes unless given in Extra notes.
- Copy snippets in Croatian, formal "vi". Everything else in English.
- Each concept must be producible with: an image model for the scene, the real
  product cut-out composited in, and text/logo added in layout.

Output
Return ONLY the YAML below, no prose before or after. Save it as
runs/{{run_id}}/01-concepts.yaml.
Follow exactly this YAML schema:
[paste the Output schema block of this template here]
```

## Output schema

```yaml
brief:
  product: ""
  type: ""            # post | carousel | reel | story
  goal: ""
  audience: ""
  season: ""
  notes: ""
concepts:
  - id: C1
    title: ""                 # 2–5 words, English
    angle: ""                 # educational | humour | lifestyle | seasonal | meme | ...
    concept: ""               # 2–3 sentences: what the viewer sees and why they care
    highlights:
      hook_hr: ""             # first line / first frame text, Croatian, ≤ 80 chars
      key_message_hr: ""      # one sentence the viewer should remember
      product_facts:          # only verified facts
        - fact: ""
          source: ""          # e.g. "label: assets/products/moxy-...png" or a URL
      visual_idea: ""         # setting, product placement, people (if any), palette
      cta_hr: ""              # matched to goal, using guidelines.md section 3 phrasings
      why_it_fits: ""         # 1–2 sentences linking to brand evidence (feed/research)
    goal_fit: ""              # how it moves the stated goal (saves, comments, clicks...)
    risks: ""                 # compliance or production risks and how to avoid them
  - id: C2
    # same fields
  - id: C3
    # same fields
recommendation:
  pick: C1                   # the model's pick
  reason: ""
```

## Human step
Pick one concept (or merge two) and write the choice in `runs/{{run_id}}/01-choice.md`, with any edits. Then run the matching format template (02-post, 02-carousel or 02-reel).
