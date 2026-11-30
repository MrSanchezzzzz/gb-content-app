# Template 02-reel: Reel (concept → 3 content variants)

**Phase:** Generation (script + art direction). Common params (`{{concept}}`, `{{suggestions}}`, `{{run_id}}`) and input files are listed in `_format-common.md`; the prompt below is complete and ready to paste.
**Specs:** 1080×1920 (9:16), 7–30 s, text inside safe zone (not in top ~250 px / bottom ~340 px), burned-in Croatian subtitles, cover frame readable in 4:5 / 3:4 crop. See guidelines.md section 7.

## Extra parameters

| Param | Required | Meaning |
|---|---|---|
| `{{duration}}` | no | Target length in seconds, default 15. |
| `{{production}}` | no | `ai-video` (image-to-video clips) · `motion-graphics` (animated stills + packshot) · `filmed` (shot list for a real person). Default `motion-graphics`, the most reliable for keeping the label accurate. |

## Prompt

```
You are a senior social media creative and art director for GymBeam Hrvatska (@gymbeamhr).
Read the input files first. guidelines.md is binding.

Chosen concept:
{{concept}}

Extra suggestions from the user:
{{suggestions}}

Task
Turn the chosen concept into 3 Reel variants of about {{duration}} s, produced as
{{production}}. Give a timed shot list. The hook must land in the first 1–2 s.
For any AI-generated clip, the product must be composited from the real cut-out
or shown as a static packshot, never generated. If a person speaks to camera,
casual spoken Croatian ("ekipa") is allowed on screen, but the caption stays
formal "vi" (guidelines.md section 2).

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

Save the result as runs/{{run_id}}/02-reel.yaml.
Follow exactly this YAML schema:
[paste the Output schema block of this template here]
```

## Output schema

```yaml
format: reel
concept_id: C1
variants:
  - id: R1
    name: ""
    idea: ""
    duration_s: 15
    production: motion-graphics
    audio: ""                      # trending-style description or IG library; no named copyrighted tracks
    voiceover_hr: ""               # optional full VO script
    shots:
      - t: "0.0–1.5"
        visual: ""                 # what is on screen
        image_or_video_prompt: ""  # scene only, no text/logo/packaging; "" if packshot/graphic
        motion: ""                 # camera move / animation
        on_screen_text_hr: ""      # inside safe zone
        product: ""                # none | composited cut-out (where, size) | static packshot
      - t: "1.5–4.0"
      # ...
    end_card:
      text_hr: ""
      logo: ""                     # file + position
      legal_hr: ""                 # e.g. MOXY caffeine warning
    cover_frame: ""                # which shot + title text for the grid
    caption_hr: |
      ...
    hashtags: ["#gymbeamhr", "#gb..."]
    goal_fit: ""
    self_check:
      facts_verified: true
      no_invented_prices_quotes: true
      claims_compliant: true
      vi_form_and_diacritics: true
      prompt_has_no_text_or_logo: true
      hook_in_first_2s: true
      text_in_safe_zone: true
  - id: R2
  - id: R3
recommendation:
  pick: R1
  reason: ""
```

## Human step
Pick one variant (notes in `runs/{{run_id}}/02-choice.md`), then generate clips and edit.
