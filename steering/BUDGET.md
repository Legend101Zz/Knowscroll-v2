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
| nano-banana-pro keyframe | $0.15 / image | UNVERIFIED — not corroborated by the H3 research doc |
| MiniMax M2.7 / M2.7-highspeed / M3 | per token, plan-covered | token plan, no marginal cost expected |
| MiniMax T2A speech | plan-covered or fallback | UNVERIFIED — Q3 |
| SERPdive | 1,000 free credits/month; `krill` free | `moby` = 1.5 credits, `mako` = 1 |
| Exa | search $7/1k, contents $1/1k pages | free tier first |

### The first real job (2026-09-03)

One 5-second 768P 9:16 clip on `fal-ai/minimax-h3-turbo/text-to-video`, request
`01a06410-dd21-76e1-a920-9f87dc6de8fd`. Completed in **7 s wall, 2.5 s inference**. Returned
768×1344 h264 + aac, 5.184 s, 4.47 MB, with a 1297-character `expanded_prompt` and **no seed**
(as D-019 predicted for this endpoint).

**The charge is still unread.** fal exposes no public billing endpoint —
`/billing/user_spending` and `/billing/balance` both 404. At the budgeted $0.04/s this clip
cost **$0.20**; during the promo it would be $0.05. **Owner: read the fal dashboard and put the
real number here** (Q9). Until then the seed library does not run — D-014.

**The launch promo is ignored on purpose.** fal's own pages render two contradictory promo end
dates (September 1 and September 7) for the same discount. Budget on regular rates; if the promo
is live when the seeds run, the seed library simply costs less than planned.

## Reel economics at the budgeted rate

A 40-second reel of five 8-second clips at $0.04/s = **$1.60** of video.
Plus keyframes at $0.15 where continuity needs them, plus up to 2 retries per shot.

To fit twelve reels inside $40 (~$3.33 each, target $3.00):

- 4–6 shots per reel, not more;
- `text-to-video` for establishing shots — saves the $0.15 keyframe entirely;
- keyframes only where continuity actually needs them, not by default;
- **judge the keyframe before animating it** — rejecting at $0.15 instead of $1.60 is the single
  biggest lever in this budget;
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
