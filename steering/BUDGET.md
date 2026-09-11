---
status: current
authority: plan
---

# Budget

Caps are enforced by the worker **before** a paid call, not reported after it (D-014).
Exceeding a cap stops the job and writes a question here and in `QUESTIONS.md`.
It never silently degrades quality and never silently overspends.

`pnpm cost` totals every `generation_receipt` and `model_receipt` against these caps and exits
non-zero if any is breached.

## Caps

| Cap | Limit | Enforced by |
|---|---|---|
| Seed library, total | **$40.00** | worker pre-flight + `pnpm cost` |
| Per day | **$10.00** | worker pre-flight |
| Per requested branch | **$3.00** | worker pre-flight |
| Per reel, all-in | **$3.00** | worker pre-flight |
| Retries per shot | **2** | pipeline stage 5 |
| Resolution | **768P only** — never 2K/4K | contract test on every receipt |
| Night tick | **$0.50/night, ≤8 steps** | tick envelope (D-011) |

## Observed rates

**Nothing here is confirmed yet.** These are the rates I will budget against until the Phase 0.2
spike reads the real charge from the fal dashboard. Where research disagrees with the founding
prompt, the **higher** figure is used — budgeting on the optimistic number is how a $40 budget
becomes an $80 one.

| Item | Budgeting rate | Status |
|---|---|---|
| H3 Turbo 768P video | **$0.04 / second** | endpoint VERIFIED working 2026-09-03; **rate still unread** (Q9) |
| H3 Max 768P video (fallback) | $0.08 / second | verified from fal page |
| `reference-to-video` (h3-max only) | **$0.08 / second + token-billed refs** | verified; 2× the workhorse |
| keyframe image | **varies by model — see the image-model table below** | all four rates READ from fal 2026-09-11 |
| MiniMax M2.7 / M2.7-highspeed / M3 | per token, plan-covered | token plan, no marginal cost expected |
| MiniMax T2A speech | plan-covered or fallback | UNVERIFIED — Q3 |
| SERPdive | 1,000 free credits/month; `krill` free | `moby` = 1.5 credits, `mako` = 1 |
| Exa | search $7/1k, contents $1/1k pages | free tier first |

### Image models — verified rates (2026-09-11)

Read directly off the fal model pages on 2026-09-11, not inferred. The image model is
**configurable, not fixed** (D-028); these are the candidates the registry may hold and the
rates pre-flight charges against. Every one of them is priced **per image**, so a reel's image
spend is `calls × rate`, and the rate moves when the configured model moves.

| Model | Rate | Refs | 9:16 | Config A (4 calls, D-027) |
|---|---|---|---|---|
| `fal-ai/nano-banana-pro/edit` | **$0.15** / image; 4K ×2 | 14 | explicit | $0.60 |
| `fal-ai/nano-banana-2/edit` | **$0.08** / image; 2K ×1.5, 4K ×2, 0.5K ×0.75 | 14 | explicit | $0.32 |
| `bytedance/seedream/v5/lite/edit` | **$0.035** / image, flat, ≤9MP | 10 | **not documented** | $0.14 |
| `fal-ai/flux-2-pro/edit` | **$0.03** first MP of output + **$0.015** per extra MP of *input and output*, rounded up | 9 (9MP total in) | via `portrait_16_9` = 576×1024, or custom | ~$0.21 |

Four corrections to what the repo previously recorded:

1. **`nano-banana-2` is $0.08**, half its Pro sibling, with the same 14 references and the same
   explicit 9:16. `docs/research/building-blocks.md` carried it as "cheaper tier (INFERRED)"
   with no price ever read. It is the cheapest candidate that clears both hard requirements.
2. **flux-2-pro bills input megapixels too.** The "≈$0.045 for 1080p" figure in
   `building-blocks.md` reasons from output alone. An edit call carrying a 1MP canonical as a
   reference pays for roughly 2MP, so a derived keyframe is ~$0.06, not $0.03.
3. **`portrait_16_9` is 576×1024 — below 768P.** Clips are 768P (D-014), so flux needs custom
   dimensions around 768×1365 = 1.05MP, which rounds *up* into the second megapixel tier. Its
   headline rate does not survive our actual frame size.
4. **The $0.15 for nano-banana-pro was right.** It carried UNVERIFIED since 2026-09-03 and is
   now confirmed.

**The spread is smaller than it looks.** Cheapest to dearest across all four is $0.46 per reel —
about 1.4 clip takes. flux beats nano-banana-2 by **$0.11 a reel, one third of a single clip
take ($0.32)**. So price no longer separates the cheap candidates; only nano-banana-pro is a
real outlier at 2× its sibling. The choice is a gate-pass-rate question (M-1, never measured),
not a price question, and a keyframe that fails costs a $0.32 clip downstream, not $0.08.

**One requirement fails silently.** `image-to-video` has no `aspect_ratio` field; a non-vertical
`image_url` yields a 16:9 video with no error. Seedream does not document 9:16 anywhere. Any
model entering the registry is asserted on both counts — references (D-026) and true 9:16 —
before it is allowed to run.

### The first real job (2026-09-03)

One 5-second 768P 9:16 clip on `fal-ai/minimax-h3-turbo/text-to-video`, request
`01a06410-dd21-76e1-a920-9f87dc6de8fd`. Completed in **7 s wall, 2.5 s inference**. Returned
768×1344 h264 + aac, 5.184 s, 4.47 MB, with a 1297-character `expanded_prompt` and **no seed**
(as D-019 predicted for this endpoint).

**Re-checked 2026-09-11: the endpoint page still renders no pricing block.** Eight days on, the
`fal-ai/minimax-h3-turbo/image-to-video` page shows only a signed-out placeholder ("$0 per compute
second"). Q9 cannot be answered by reading fal's public pages — the dashboard is the only source.
The same read did settle **O-15**: the endpoint exposes `end_image_url`, so FLF2V is available on
the permitted path (D-036, D-037), and its resolution enum is `480P, 768P, 1080P` rather than the
2K/4K recorded for the non-turbo path.

**The charge is still unread.** fal exposes no public billing endpoint —
`/billing/user_spending` and `/billing/balance` both 404. At the budgeted $0.04/s this clip
cost **$0.20**; during the promo it would be $0.05. **Owner: read the fal dashboard and put the
real number here** (Q9). Until then the seed library does not run — D-014.

**The launch promo is ignored on purpose.** fal's own pages render two contradictory promo end
dates (September 1 and September 7) for the same discount. Budget on regular rates; if the promo
is live when the seeds run, the seed library simply costs less than planned.

## Reel economics at the budgeted rate

A 40-second reel of five 8-second clips at $0.04/s = **$1.60** of video.
Plus keyframes at the configured model's rate where continuity needs them, plus up to 2 retries
per shot. Under D-027 that is four image calls per reel, so image spend runs **$0.14 to $0.60**
depending on which model is configured — a reel total of **$1.74 to $2.20** before any retry.

To fit twelve reels inside $40 (~$3.33 each, target $3.00):

- 4–6 shots per reel, not more;
- `text-to-video` for establishing shots — saves the keyframe entirely;
- keyframes keyed to recurring subjects, not to shots, and only where continuity actually needs
  them (D-027);
- **judge the keyframe before animating it** — rejecting at one image call instead of $1.60 is
  the single biggest lever in this budget, and it gets cheaper as the configured model does;
- `reference-to-video` only for genuinely character-heavy shots, costed at 2×.

## Spend to date

`pnpm cost` writes the current totals below. Do not hand-edit.

<!-- COST:BEGIN -->
| Scope | Spent | Cap | Remaining |
|---|---|---|---|
| Seed library | $0.00 | $40.00 | $40.00 |
| Today | $0.00 | $10.00 | $10.00 |

_No receipts yet. Phase 0.2 spikes will be the first entries._
<!-- COST:END -->
