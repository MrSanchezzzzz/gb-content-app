# Template 02-post: Single image post (concept → 3 content variants)

**Phase:** Generation (copy + art direction). Common params (`{{concept}}`, `{{suggestions}}`, `{{run_id}}`) and input files are listed in `_format-common.md`; the prompt below is complete and ready to paste.
**Specs:** 1080×1350 (4:5); key content inside the 3:4 grid crop; see guidelines.md section 7.

## Prompt

```
You are a senior social media creative and art director for GymBeam Hrvatska (@gymbeamhr).
Read the input files first. guidelines.md is binding.

Chosen concept:
{{concept}}

Extra suggestions from the user:
{{suggestions}}

Task
Turn the chosen concept into 3 single-image Instagram post variants (1080×1350).
For each, give the full art direction, the scene image prompt, the layout of text
and logo over it, and the final caption.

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

Save the result as runs/{{run_id}}/02-post.yaml.
Follow exactly this YAML schema:
[paste the Output schema block of this template here]
```

## Output schema

```yaml
format: post
concept_id: C1
variants:
  - id: P1
    name: ""                       # short English label
    idea: ""                       # 1–2 sentences: how this variant differs
    image:
      prompt: ""                   # scene only, guidelines.md 6.2 template
      negative_prompt: ""          # from guidelines.md 6.3 + specifics
      aspect_ratio: "4:5"
      product_placement: ""        # e.g. "right third, on table, 38% canvas height, label facing camera, light from left"
      people: ""                   # none | description (realistic, consistent)
    layout:
      background_treatment: ""     # photo full-bleed | orange #FF8C32 panel | dark overlay ...
      headline_hr: ""              # ≤ 8 words; mark orange keywords with **double asterisks**
      subline_hr: ""               # optional, ≤ 12 words
      spec_list_hr: []             # optional, label facts in ruled-list style
      badge_hr: ""                 # optional, e.g. "BISGLICINAT" in orange box
      fonts: ""                    # headline font + Inter for body
      logo: ""                     # file + position + width, e.g. "gymbeam-logo-white.svg, bottom-left, 22%"
      legal_hr: ""                 # e.g. MOXY caffeine warning, small print
    caption_hr: |
      ...
    hashtags: ["#gymbeamhr", "#gb..."]
    alt_text_hr: ""                # accessibility description
    goal_fit: ""
    self_check:
      facts_verified: true
      no_invented_prices_quotes: true
      claims_compliant: true
      vi_form_and_diacritics: true
      prompt_has_no_text_or_logo: true
  - id: P2
  - id: P3
recommendation:
  pick: P1
  reason: ""
```

## Human step
Pick one variant (note edits in `runs/{{run_id}}/02-choice.md`), then go to image generation and layout.
