# Template 02-carousel: Carousel (concept → 3 content variants)

**Phase:** Generation (copy + art direction). Common params (`{{concept}}`, `{{suggestions}}`, `{{run_id}}`) and input files are listed in `_format-common.md`; the prompt below is complete and ready to paste.
**Specs:** 1080×1350 per slide, 5–10 slides recommended; same template on every slide; slide counter `01 / N`. Reference layout: the "Horoskopski znakovi" carousel (guidelines.md section 5, Carousel template).

## Extra parameter

| Param | Required | Meaning |
|---|---|---|
| `{{slides}}` | no | Number of slides, default 6. |

## Prompt

```
You are a senior social media creative and art director for GymBeam Hrvatska (@gymbeamhr).
Read the input files first. guidelines.md is binding.

Chosen concept:
{{concept}}

Extra suggestions from the user:
{{suggestions}}

Task
Turn the chosen concept into 3 carousel variants of {{slides}} slides each
(1080×1350). Slide 1 is the hook and must work alone in the feed. The last slide
is the CTA with the logo. Every slide uses one shared template so the set looks
like one piece. Reuse one scene/background across slides where possible to keep
generation cheap and consistent; packshots on cards are fine.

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

Save the result as runs/{{run_id}}/02-carousel.yaml.
Follow exactly this YAML schema:
[paste the Output schema block of this template here]
```

## Output schema

```yaml
format: carousel
concept_id: C1
variants:
  - id: K1
    name: ""
    idea: ""
    template:                       # shared by all slides
      background: ""                # e.g. "solid #111, or scene photo with 60% dark overlay"
      grid: ""                      # margins, kicker top-left, logo top-right, counter bottom-right
      fonts: ""
      colours: ""
      logo: ""                      # file + position + width
    slides:
      - n: 1
        role: hook                  # hook | point | fact | example | summary | cta
        kicker_hr: ""               # small uppercase, optional
        headline_hr: ""             # orange keywords in **double asterisks**
        body_hr: ""                 # ≤ 25 words
        visual: ""                  # what's on the slide: product cut-out, icon, scene crop
        image_prompt: ""            # only if this slide needs a new generated scene; else ""
        footer_hr: ""               # e.g. "LISTAJTE →"
      - n: 2
      # ... up to {{slides}}
    caption_hr: |
      ...
    hashtags: ["#gymbeamhr", "#gb..."]
    alt_text_hr: ""
    goal_fit: ""
    self_check:
      facts_verified: true
      no_invented_prices_quotes: true
      claims_compliant: true
      vi_form_and_diacritics: true
      prompt_has_no_text_or_logo: true
      slide1_works_alone: true
  - id: K2
  - id: K3
recommendation:
  pick: K1
  reason: ""
```

## Human step
Pick one variant (notes in `runs/{{run_id}}/02-choice.md`), then build slides in layout.
