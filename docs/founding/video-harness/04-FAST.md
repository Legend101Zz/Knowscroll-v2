---
status: proposed
authority: architecture
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. Latency figures are cited measurements or vendor claims, dated; none are guarantees.
---

# Fast: latency, concurrency, prefetch and cancellation

KnowScroll is an infinite reel feed. The viewer does not wait for a render farm. This document sets out what is physically possible today, what the runtime can promise, and which architectural choices keep the door open to a continuously generated feed without pretending generation is free.

## 1. The numbers (September 2026)

| Step | Measured or claimed | Source | Status |
|---|---|---|---|
| 5 s clip, 768P 9:16, `minimax/h3-max-turbo` t2v on fal | **7 s wall, 2.5 s inference** | KnowScroll's own first job, 2026-09-03 (`steering/BUDGET.md`) | measured, n=1 |
| 5 s clip, H3 Max on fal | "approximately three seconds of wall time" | fal press release, 2026-09-01 | vendor claim |
| 15 s clip, H3 Max on fal | "about 15 seconds" | orcarouter page | third-party claim |
| `prompt_expansion_mode: quality` | adds "up to ~30 s" | fal endpoint docs | vendor claim |
| official MiniMax H3 endpoint (2K) | **P50 ≈ 361 s** end-to-end | OpenRouter stats | third-party measurement |
| keyframe image (nano-banana-pro class) | a few seconds | unverified | assumption |
| TTS with word timestamps (MiniMax T2A) | seconds | KnowScroll spike D-019 | measured, small n |
| vision model call on 8 frames (witness) | 2–10 s | typical for hosted VLMs | assumption, to measure |
| ffmpeg preview render of a 5 s 768P segment | < 1 s | typical | assumption, to measure |
| 5 s clip, Kling O3 Standard on fal | **~94 s** (Pro: ~318 s) | fal endpoint page, 2026-09-09 | vendor-printed |
| Veo 3.1 via Gemini API | "Min: 11 seconds; Max: 6 minutes" | Google docs, 2026-09-09 | vendor range |
| Veo 3.1 / Kling v3 / Seedance 2.0 / Wan 2.6 / LTX-2.5 Fast price per second | $0.10–0.40 / $0.084–0.126 / $0.30–0.68 / $0.10–0.15 / $0.09–0.30 | vendor pages, 2026-09-09 | dated |
| Gemini Omni Flash (`gemini-omni-1.1-flash`) | ~$0.10/s; latency unpublished | Google docs, 2026-09-09 | unmeasured |
| fal queue wait | variable, concurrency-limited per account | fal docs | unknown |

`research/03-*` extends this table across providers. The conclusion does not depend on the exact figures: **provider choice dominates latency by two orders of magnitude** (7 s vs 361 s for the same model family), and a turbo endpoint generates a 5-second clip faster than the clip plays.

## 2. What that means for a reel

> **Caveat added 2026-09-11 (trap T-4). The reel below is an illustration and carries no
> authority.** KnowScroll's reel shape is bound by **D-014: 4–6 shots, ~40 s** — five 8-second
> clips, not three 5-second ones. Four decisions in the 2026-09-10 design session were briefly
> built on this 3-shot / 15 s figure before it was caught. **Any per-reel arithmetic quoting this
> section is suspect.** The authoritative cost and latency model is `contentions.md` §4; a Phase 1
> reel is $2.20 at four image calls (D-027, D-029). The *shape* of the argument below — that
> keyframe-first parallel shots beat a sequential anchor chain on latency — survives; the numbers
> do not.

A 15-second, three-shot vertical reel, keyframe-first, all shots independent:

```
t=0     plan (LLM structured call)                      ~3 s
t=3     3 keyframes in parallel                         ~6 s
t=9     keyframe gates (technical + text + witness + reconcile) ~3 s
t=12    3 clips in parallel (i2v, 5 s each)              ~7 s   ← narration + captions run in parallel here
t=19    per-take gates in parallel                       ~5 s
t=24    anchors, select takes, ops → version              ~1 s
t=25    render segment 1 → playable                       ~1 s   ← viewer can start
t=27    segments 2, 3 → complete
```

**~25 seconds to playable, ~27 to complete, for roughly $0.60 of video plus keyframes.** A sequential anchor chain (each shot conditioned on the previous shot's frame) would be ~3× the clip stage: ~45 s. That is the first architectural lever: **plan for parallel shots joined by cuts unless the brief requires continuation.**

Two harder truths:

- **The viewer watches a 15 s reel in 15 s.** Generating strictly on demand keeps the viewer waiting ~10 s per reel. A feed that feels continuous needs prefetch depth ≥ 1 for generated items, or a supply of already-made items for most vertical swipes (which is what KnowScroll's seed library and Tier 0 retrieval are for).
- **Every speculative reel costs money.** Prefetching three branches per reel at $0.60 each is $1.80 per swipe. The scheduler must spend a speculation budget on probability-weighted candidates, not on everything.

### 2.1 Prefetch depth is a cost knob, and it decides the provider

`research/03-*` §C puts the arithmetic plainly: a feed that never stalls needs, per viewer, **D ≥ ⌈T_gen / T_watch⌉ reels already rendered**. With a 10-second dwell:

| Lane | Model class | T_gen for a 5–10 s clip | D per viewer | Where it can live |
|---|---|---|---|---|
| **fast** | H3 Max / H3 Max Turbo on fal; Wan Flash; LTX-2.5 Fast; self-hosted causal models at 480p | 3–10 s | 1–2 | per viewer, per branch |
| **quality** | Veo 3.1 Fast, Kling v3, Seedance 2.0 | 60–320 s | 4–32 | only as a **shared** speculative pool (many viewers, the same likely branches) |
| **repair** | any FLF2V-capable model from a keyframe pair | one clip | — | one shot at a time |

No queued model delivers anything before completion; the only sub-completion signals are queue position and progress. So personalization must happen on the fast lane and in **keyframes** (images take seconds), and the quality lane is filled speculatively and shared. This is why the Cut's keyframe-first plan (`02-THE-CUT.md` §7.4) is a latency decision, not a style decision: with keyframes first, every clip between adjacent keyframes can be in flight at once; ViMax's camera-tree DAG (`research/03-*` §6.1) is the scheduling rule, generating first the shots that others depend on.

A second consequence for gates: a witness call that adds 5 s to a 60 s clip is noise; the same call doubles the time-to-playable of a 3 s H3 Max clip. **The fast lane runs the deterministic gate set before playback and the model gates after**, under a policy the consumer chooses per tier (KnowScroll: full gates before any factual encounter; lighter gates for explicitly fictional speculative branches, recorded as such).

## 3. Response tiers: what the runtime can promise

Consumers pass `needBy` and `maxTier`. The runtime classifies the work and either commits to a tier or answers `cannotMeet` immediately with the alternatives.

| Tier | Path | Time to playable | Examples |
|---|---|---|---|
| **T0 cache** | an existing render or asset satisfies the request | milliseconds | replay; same brief and anchor already generated; segment cache hit |
| **T1 edit-only** | ops on the Cut + re-render of invalidated segments; **no model calls** | 1–5 s | change pacing, trim, reorder, recaption, swap in existing footage, retime, change music, title cards |
| **T2 fast generation** | turbo model, ≤ 5–6 s shots, keyframe-first, parallel, light gate set | 20–40 s | a new short reel; a branch continuation; replace one shot |
| **T3 quality generation** | reference-to-video, quality prompt expansion, 10–15 s shots, continuation chains, full gate set | minutes | character-consistent series; cinematic rework; anything chained |

Classification is deterministic from the diff: a pending batch with `generationRequired: []` is T1 by construction. This is why the Cut model matters for speed: most of the example instructions in `01-WHAT-IT-IS.md` §3 are T1.

## 4. The scheduler

```mermaid
flowchart LR
  subgraph Admission
    E[estimate from capability snapshot<br/>+ latency histograms p50/p90]
    B[budget reservation<br/>project · session · speculation pool]
    D{needBy feasible at p90?}
  end
  subgraph Queues["Priority classes"]
    Q1[interactive]
    Q2[deadline · EDF]
    Q3[speculative · by expected value]
    Q4[background]
  end
  subgraph Execution
    PC[per-provider concurrency limits]
    W[workers]
    C[cancellation · fencing · quarantine]
  end
  E --> D --> B --> Q1 & Q2 & Q3 & Q4 --> PC --> W --> C
```

Rules:

1. **Classes are strict.** Interactive work (a human or a viewer explicitly waiting) is served before deadline work, which is served before speculative work, which is served before background (seed libraries, batch).
2. **Within `deadline`, earliest deadline first.** Within `speculative`, highest expected value first: `p(use) × latencySaved / costUsd`, supplied by the consumer's `warm()` call.
3. **Timeline order inside a render.** Segment 1 of a cut is scheduled before segment 2. Shot 1's generation is scheduled before shot 3's when both are ready. Playback of early segments buys time for late ones.
4. **Admission is honest.** A `needBy` job is admitted only if the p90 estimate for its path fits; otherwise the caller gets `cannotMeet` with the tiers that would fit (e.g. "T1 in 3 s; T2 in ~30 s"). No silent quality downgrade: the caller chooses.
5. **Per-provider concurrency** is a configured limit refined by observed 429s; the scheduler never queues more than the provider will run in parallel.
6. **Preemption.** An interactive arrival cancels queued speculative jobs beyond a keep-N; running provider jobs are cancelled only if the adapter supports cancel and the job is early enough that cancelling saves money (the provider bills on completion in most cases; check per adapter).
7. **Dedupe.** Two requests with the same `inputHash` share one job. A speculative job that becomes interactive is promoted, not duplicated.

## 5. Progressive availability

A render is a growing manifest, not a file that appears at the end.

```
render r_12 (cut v9, profile reel-9x16)
  segments: [S1 ready 0.0–5.0] [S2 ready 4.5–10.9] [S3 rendering] [S4 queued]
  playable: true (from S1)   complete: false
  outputs: manifest.m3u8 (fMP4 segments) · progressive.mp4 (appended as segments land) · frames/
```

Events: `render.segment { index, range, url }` → `render.playable` (first segment) → `render.complete`. A consumer's player can start at `playable`. In the reel case, S1 is ready ~1 s after its take is accepted, so the honest "preparing" state lasts as long as the first shot's generation and gating, not the whole reel.

The same manifest is the final artifact: HLS/fMP4 for streaming players, plus a single MP4 produced by stream-copy concat for download and for KnowScroll's existing player contract.

## 6. Prefetch: the `warm()` API

```ts
project.warm({
  candidates: [
    { key: 'branch:oppose:…', brief, anchorIn: 'an_…', probability: 0.45, needBy: '+20s', maxUsd: 0.80, tier: 'T2' },
    { key: 'branch:deepen:…', brief, anchorIn: 'an_…', probability: 0.30, needBy: '+20s', maxUsd: 0.80, tier: 'T2' },
    { key: 'branch:example:…', brief, probability: 0.15, tier: 'T1' /* footage exists */ },
  ],
  pool: 'session:ses_…',          // which speculation budget pays
  expiresAt: '+5m',
});
```

The runtime selects candidates under the pool's budget by expected value, submits them as `speculative` jobs tagged with `key`, and emits `warm.ready { key }` as each becomes playable. Unused results are kept as cached takes and renders; they are not thrown away, and they are not reported as "served" (exposure semantics belong to the consumer).

When the viewer swipes elsewhere: `project.cancel({ tag: 'branch:*' , except: ['branch:oppose:…'] })`. Queued jobs die immediately; running ones are cancelled where the provider allows; late results are quarantined **unless** they are accepted takes with reusable briefs, in which case they enter the cache as speculative supply.

This is exactly KnowScroll's Tier 0/1/2 speculation model, generalized: Tier 0 is a cache lookup, Tier 1 is a plan and a warm anchor, Tier 2 is a `warm()` call with a budget.

## 7. Reuse before regeneration

| Mechanism | Saves | How |
|---|---|---|
| **generation memo** | whole takes | `inputHash` over provider, model, params, input asset hashes, seed; identical request → cached take |
| **segment cache** | render time | render key per segment (`02-THE-CUT.md` §5) |
| **warm anchors** | seconds of prep per continuation | compute `anchorOut` eagerly for every accepted take; a branch starts with zero preparation |
| **keyframe reuse** | identity work | same identity references across shots and projects |
| **shot library** | entire generations | accepted takes indexed by brief text, witness observation and style; `assets.search` proposes reuse; rights and privacy scope labels stop personally conditioned material from being reused elsewhere |
| **first-frame thumbnails** | perceived latency | the first frame of a keyframe is available in ~2 s and can back an honest "preparing" card |

Reuse is offered, never forced. The brief gate still runs on a reused take against the new brief.

## 8. Parallelism map

| Level | What runs in parallel | Constraint |
|---|---|---|
| shots | all shots without an `anchorIn` dependency | provider concurrency |
| takes | `takes: n` variants of one shot | budget |
| gates | technical/text/audio/witness per take; per-take gates across takes | vision-provider concurrency |
| keyframes | all keyframes of a plan | image-provider concurrency |
| narration | TTS runs while clips generate | none |
| segments | render segments in parallel, publish in order | CPU |
| sessions | many sessions on many projects (KnowScroll: many viewers) | global budgets, provider limits |

Anchor chains are the exception and the planner treats them as a cost: a chain of k shots costs k× the clip latency. The plan compiler prefers keyframe-first with cuts and reserves chains for shots that must flow.

## 9. Cancellation and fencing, end to end

```mermaid
sequenceDiagram
  participant K as Consumer
  participant P as Project API
  participant S as Scheduler
  participant F as fal adapter
  K->>P: cancel({ tag: 'branch:deepen' })
  P->>S: mark jobs cancel-requested (fence++)
  S-->>S: queued jobs → cancelled
  S->>F: PUT …/cancel for submitted jobs
  F-->>S: 202 CANCELLATION_REQUESTED | 400 ALREADY_COMPLETED
  S-->>P: cancel receipt { acknowledged: true/false }
  Note over F,S: a late COMPLETED arrives with the old fence
  F-->>S: result (stale fence)
  S-->>S: quarantine; cost recorded; not attached; cache if reusable
```

The contract with consumers: cancel means "stop future authorized work"; it never promises a refund; it always records what the provider said.

Cancel support decides where speculation is cheap (`research/03-*` §5.9, 2026-09-09):

| Provider | Cancel | Consequence for speculative work |
|---|---|---|
| fal | yes, guaranteed while queued; best-effort once running | preferred lane for deep speculation |
| Runway | yes | usable |
| Replicate | yes, billed to date | usable |
| MiniMax direct, Google Veo, Luma, Kling (undocumented) | no | a speculative job is sunk cost the moment it starts; keep speculation shallow or off on these |

Every provider's output URL is ephemeral (about one hour on Replicate, "time-limited" on MiniMax, two days server-side on Veo). Copy-out into the object store on `succeeded` is mandatory and is also the only durable branch point on providers without server-side handles.

## 10. Choices evaluated against the continuous-reel workload

| Choice | Alternative | Verdict for KnowScroll |
|---|---|---|
| **segment render + concat** | render the whole cut each time | segment render: a caption fix re-renders one segment; progressive playback falls out for free |
| **keyframe-first parallel shots** | anchor chain by default | keyframe-first: ~3× faster for a 3-shot reel; chains only where continuity requires |
| **jobs with durable `jobs.wait`** | synchronous tool calls inside a model turn | jobs: a turn can span minutes and restarts; the model is not blocked while shots render |
| **priority classes + EDF + expected value** | one FIFO queue | classes: a swipe's branch outranks the seed library; speculation cannot starve interactive work |
| **admission with `cannotMeet`** | always accept and hope | admission: the feed can show an honest preparing state or pick a cached item instead of stalling |
| **`warm()` with a speculation pool** | consumer manages its own prefetch jobs | `warm()`: dedupe, promotion, cancellation and cache reuse live in one place; KnowScroll keeps the exposure semantics |
| **in-process runtime first** | a separate service from day one | in-process: zero network hops, shared SQLite, the worker already exists; the job table's leases make a later split cheap |
| **Cut as JSON with content-addressed assets** | an NLE project format (FCPXML, prproj) | JSON: diffable in microseconds, hashable, exportable to OTIO; NLE formats are import/export targets, not the working model |
| **turbo endpoint as the default video path** | the official endpoint for quality | turbo: 7 s vs 361 s; quality tiers are an explicit T3 choice with a stated cost |
| **light gate set for speculative fictional content** | full gate set always | policy per tier: a consumer may allow fewer gates for explicitly fictional branches and require the full set for factual ones; the harness records which set ran |
| **best-of-2 takes in parallel for the first shot** | retry on failure | for the playable shot, two takes in parallel cost 2× and add no latency; a retry costs the same 2× only on failure but adds a full generation to time-to-playable. ViMax's ablation found best-of-2 sufficient and 3–4 useless (`research/03-*` §1.8); the policy is per tier |
| **fast lane + shared quality pool** | one provider for everything | a per-viewer fast lane (H3-Max class) with keyframes as the unit of personalization; a shared speculative pool on the quality lane; a repair lane from keyframe pairs |

## 11. Honest limits

- The runtime cannot beat provider latency; it can only avoid paying it twice and start playback early.
- Gates add seconds. A witness call is a model call. The gate set per tier is a policy decision with a latency cost the consumer sees in the estimate.
- Rate limits and queue waits on shared providers are outside our control; the histograms make them visible, not smaller.
- Streaming models (Director-style sessions) change the picture for explicitly staged experiences, but unbuffered output cannot have passed a gate. They are a capability flag and a `generate.stream` job kind in v2, not a v1 dependency.
- Speculation spends money on things nobody watches. The pool makes that spend visible and bounded; it does not make it free.
