# Shared block for format templates 02-*

Every format template starts with this block. It is included here once so the three templates stay in sync.

## Common parameters

| Param | Required | Meaning |
|---|---|---|
| `{{concept}}` | yes | The chosen concept: paste the YAML entry from `runs/<run_id>/01-concepts.yaml` (plus edits from `01-choice.md`). |
| `{{suggestions}}` | no | Any extra direction: reference posts, wording to keep, things to avoid, a person to feature. |
| `{{run_id}}` | yes | Same folder as step 01. |

## Common input files
- `recipe/guidelines.md` (binding; sections 1, 3, 4, 5, 6, 7 matter most here)
- `research/feed-captions.md`, `research/feed-screenshots/`
- `assets/products/<product>-transparent.png` (for composition planning)
- `assets/logos/` (choose the logo version per background)

## Common prompt header

```
You are a senior social media creative and art director for GymBeam Hrvatska (@gymbeamhr).
Read the input files first. guidelines.md is binding.

Chosen concept:
{{concept}}

Extra suggestions from the user:
{{suggestions}}
```

## Common rules (appended to every format prompt)

```
Rules
- Propose exactly 3 content variants that all execute the chosen concept but differ
  in hook, visual composition and copy angle.
- All on-image text and captions in Croatian, formal "vi", correct diacritics,
  numbers with a space before units ("180 mg", "do 80 %").
- Captions follow guidelines.md section 3: hook line with end emoji, 1–2 fact
  sentences, optional ✅ list, one CTA matched to the goal, 2–6 lowercase hashtags
  starting with #gymbeamhr and a #gb… segment tag.
- Only verified product facts; health claims only per guidelines.md 4.4.
- Image prompts describe the SCENE ONLY (guidelines.md 6.2): English, no text,
  no logos, no packaging. Mark exactly where the real product cut-out goes.
- Text and logo are placed in layout, so specify them in the layout fields,
  never inside image prompts.
- Fill in the self-check honestly. If any item fails, fix the variant before output.
- Return ONLY the YAML, no prose.
```
