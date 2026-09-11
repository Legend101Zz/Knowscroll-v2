---
status: handoff — read this before touching anything in this directory
authority: none — a session record, not a decision
date: 2026-09-11
project: KnowScroll reel creation engine
---

# Session Handoff

_Rewritten 2026-09-11 at the end of the ratification session. Two sessions of design and
ratification are now complete: **every cheap question is answered.** What remains is the expensive
set — see §6._

**If you are a fresh session: read `steering/STATE.md` first (repo ritual), then this file, then
the three documents in this directory. `steering/DECISIONS.md` is the only authority.**

---

## 0. Start here — the prompt to resume with

Paste this to continue:

> Read `docs/founding/reel-creation-engine/handoff.md`, then `VideoGenerationFlow.md`,
> `contentions.md` and `multi-reel-pipeline.md` in that directory. The reel pipeline is **fully
> designed and ratified: D-023…D-040** in `steering/DECISIONS.md`, which is the authority. The
> three documents here are the reasoning, marked where superseded. **Do not re-derive anything in
> §4 or §5 of the handoff.** Recite the state back, then pick from §6 "Next step" — everything free
> is done, so the next move is L5 ASSEMBLE, the gates cluster, the horizontal case, or one of the
> checks that costs money.

---

## 1. Goal

Design, before any code, how KnowScroll turns a brief into a finished reel: what layers exist,
what each does, where an agent checks the output, and what happens when a check fails. The design
must fit inside decisions already binding — chiefly **D-014** ($40 seed budget, $3.00 per reel,
$10/day, all enforced pre-flight), **D-007** (`fal-ai/minimax-h3-turbo/*` is the only video path,
768P only), **D-008** (narration is a separate T2A track), and **D-015** (the full gated pipeline
runs in Phase 1 for the seed library, generated offline).

Two sessions. Both design and ratification only. **No implementation happened and no paid
generation happened.**

---

## 2. Current state

**Eighteen decisions cover this work — D-023 through D-040.** All six original session choices
(S-1…S-6) are ratified, and twelve further decisions came out of the questions they left open.

| Entry | What it binds |
|---|---|
| **D-023** (S-1) | The unit of generation is the shot, not the reel |
| **D-024** (S-3) | Three paid clip takes per shot, counted in **takes**, on three separate counters |
| **D-025** (S-4) | At the take cap: label, hold the gated keyframe as a still, fail the reel |
| **D-026** (S-6) | Reference semantics live at the image layer; the image model must accept references |
| **D-027** | Phase 1 uses **Config A** — 1 canonical, 2 derived, 2 bare shots, 4 planned image calls, 2 held in reserve. Phase 2 left open |
| **D-028** | The image model is a **registry with a configured default**. Image layer only — D-007 still hard-locks video |
| **D-029** (S-5) | Keyframes key to subjects; **the two tiers collapse**; subjects chosen by **rank under a cap** |
| **D-030** (S-2) | **Best-of-2 on the canonical only**; single on derived; none on `text-to-video` |
| **D-031** | Selection by **score, higher wins**: `veto × Σ wᵢ·normalise(paramᵢ)`. **Reference quality outranks composition** |
| **D-032** | Both candidate prompts are **two renderings of one manifest entry**, differing only on a declared `varyOn` axis |
| **D-033** | The **clip prompt is composed at L3** from the manifest × Gate 1's observations. `camera` is a closed enum; `expanded_prompt` recorded |
| **D-034** | **Epistemic and cinematic are separate layers of one engine**, enforced by `pnpm drift`. Add criteria, never weaken one |
| **D-035** | The manifest comes from **one structured model call** |
| **D-036** | **Join mode declared per reel**; `cut` default; Phase 1 chains are sequential last-frame at **zero image calls**; re-anchor after 3 hops |
| **D-037** | A declared **discrete state change pins both ends** with `end_image_url` |
| **D-038** | **Max keyframe-tree depth 1** in Phase 1 |
| **D-039** | **"Reel type" is dropped**, not defined |
| **D-040** | The reel that **generates** a lineage reference pays in full; reuse downstream is $0 |

**A Phase 1 reel costs $2.20** at four image calls, best case — **$1.90 if chained**, because a
chain supplies continuity free where cuts buy derived keyframes. $2.52 average with one clip retry.
These are enforceable figures, not plausible ones.

`steering/STATE.md` still reads Phase 0 → validation gate, `validation-gate` planned 0/7. Both
sessions worked outside the feature system, which ritual 6 permits — but **nothing here becomes
code until it has a feature file**.

---

## 3. Files

| File | State |
|---|---|
| `VideoGenerationFlow.md` | Complete. The L0→L6 flow diagram now carries every decision inline — layers at L0/L1, score and vetoes at L2, prompt composition between Gate 1 and L3, join mode and FLF2V at L3. S-1…S-6 each marked with its `D-0nn` and amended where the decision differs from the reasoning. Open questions O-1…**O-18**. |
| `contentions.md` | Complete. Invariants I-1…I-14 (**I-9 and I-14 amended** for D-034), contentions C-1…C-11 (**C-1, C-4, C-5, C-6, C-7, C-9, C-10 resolved**; C-8 narrowed; **C-2, C-3, C-11 still open**), traps T-1…T-8 (**T-1 closed, T-2 largely closed, T-4 and T-5 fixed**; **T-3, T-6, T-7, T-8 live**), §4 the full cost and latency model. |
| `multi-reel-pipeline.md` | Complete. Its $2.52 figures carry a note that they are **ceilings** priced on the dearest admitted image model. |
| `steering/DECISIONS.md` | D-027…D-040 appended. **Append-only — never edit a line above.** |
| `steering/BUDGET.md` | "Image models — verified rates (2026-09-11)"; the Q9 re-check; reel economics no longer hardcodes $0.15. |
| `docs/research/building-blocks.md` | Superseded note under its keyframe table; the 2026-09-03 record kept intact. |
| `video-harness/03-HOW-IT-WORKS.md`, `04-FAST.md` | **T-5 and T-4 corrected** after three deferrals. |

No source file was created or edited in either session.

---

## 4. What is binding, in one page

**Shape.** 4–6 shots, ~40 s, 768P, 9:16 (D-014). Five 8-second clips at $0.04/s = $1.60 of video,
which never changes with or without keyframes — a shot costs the same either way (I-3).

**Keyframes.** Keyed to **subjects**, pooled at plan time before shots are allocated (otherwise
reuse is impossible by construction). **One tier**: every generated image is frame 1 of a real
shot, and the canonical doubles as the reference derived frames compose from. **Max depth 1.**
Props declared in the manifest. Solid backgrounds are ffmpeg, $0. Scope **per reel**; heroes may be
empty.

**Which subjects earn one.** Rank, not threshold — floor ≥2 shots, rank by shot count, rank 1 is
canonical, remaining planned calls buy derived frames, everything else is `text-to-video` with an
explicit `aspect_ratio: 9:16`. Ties: earliest first appearance, then manifest order. **The topic
competes.** Ranking is **computed by code, never by the model.**

**Selection.** Best-of-2 on the canonical only. The two candidates are **two renderings of one
manifest entry** differing only on a declared `varyOn` axis. Winner by **score, higher wins** —
two vetoes (subject clipped, wrong subject count) zero it outright, and **reference quality
outranks composition**. No open "which is better" model call exists anywhere; the score ranks
survivors and never admits.

**Prompts.** The **clip** prompt is composed at **L3**, after gating, from the manifest entry ×
**Gate 1's recorded observations** — no second vision call. `camera` is MiniMax's closed enum.
`expanded_prompt` recorded in every video receipt. A retry prompt also consumes the failed take's
verdict.

**Joins.** Declared per reel: `cut` (default) or `chain`. Phase 1 chains are **sequential
last-frame** — ffmpeg extracts, zero image calls — re-anchored after 3 hops. A declared **discrete
state change** pins both ends with `end_image_url`, +1 call. **Parallel FLF2V is available and
parked for Phase 2.**

**Who authors what.** Two layers, enforced by `pnpm drift`. **Epistemic**: script with `claimRefs`,
`mustNotShow`, beats — and claim-derived `mustShow` is **computed from the script by code**.
**Cinematic**: shot count and order, camera, duration, framing, subject placement — may **add**
criteria, never weaken one. One structured model call produces the manifest.

**Failure.** Three paid clip takes per shot, in **takes**, on three counters. At the cap:
`accept_with_label` → hold the gated keyframe as a still → fail the reel. Never cut a shot, never
drop a `mustShow`.

**Money.** 4 image calls planned, ceiling 6, two in reserve. The per-reel $3.00 cap binds long
before the per-shot take cap (I-2). A lineage reference is paid for by the reel that generated it.

---

## 5. Dead ends — do not re-derive these

Each was worked through and closed. Repeating them wastes a session.

**On structure**
- **Best-of-3 whole videos** — selection is not correction; ViMax puts k=2 as sufficient.
- **Splitting a reel into ~3 larger sections** — every seam and drift problem of per-shot
  splitting, none of the parallelism.
- **Keyframes on every shot** — $3.10 against D-014's $3.00 before any retry.
- **Config B, two canonicals** — worst case 7 calls against a ceiling of 6, no repair path (T-1).
- **Raising the image-call cap 6 → 8** — raising a cap to fit a config is the wrong direction.
- **"≥2 shots" as the selection rule** — a *filter*, not a cap; three qualifying subjects is 6
  calls before a single derived frame. Survives as the eligibility floor inside the ranking.
- **A guaranteed keyframe for the topic** — 25% of the image budget on something that, appearing
  once, has nothing to be consistent with.
- **Two live tiers** with references never sent to the video model — 6 calls, $2.50, contradicts
  D-027, buys images no viewer sees.
- **Max depth 2, and an uncapped tree** — depth is the only thing that costs latency, the budget
  has no room for a third level, and depth compounds T-8.

**On selection**
- **Asking a model "which of these two is better"** — Artifact-Bench: under 10% on fine-grained
  artifact detection, 47.5% best model against 87.7% human. Closed yes/no questions are fine; open
  aesthetic comparison is the failing task.
- **Embedding comparison to select the canonical** — circular; it is by construction the first
  image of that subject, and the manifest holds words, not pixels. Retained downstream for drift.
- **A pure weighted sum with no vetoes**, and **a minimised cost function** — an `argmin` silently
  keeps the worse candidate with nothing failing: T-3's bug in a new unit.
- **Seed-only prompt variation**, and **variation left to the model** — the first cannot rescue a
  prompt-induced failure, which is the one thing best-of-2 is for; the second may not vary at all,
  or may vary where the score is blind.
- **Varying on more than one axis** — the score cannot attribute the win, so nothing is learned for
  tuning D-031's provisional weights.
- **Single-keyframe-everywhere with retry-on-failure** — cheaper in expectation and the strongest
  rival; rejected because it surrenders the only selection point exactly where T-8 needs one.

**On prompts and layers**
- **Authoring the clip prompt at L1 from the storyboard alone** — Gate 1 admits without
  guaranteeing fidelity (D-025's `accept_with_label`), so the prompt can describe a frame that does
  not exist, and the mismatch surfaces at the $0.32 clip instead of the $0.15 image.
- **A fresh vision call on the gated keyframe** — manufactures a second, possibly conflicting
  description of one frame.
- **Free-text camera direction** — the vocabulary is published and closed; off-vocabulary terms are
  the documented soft-failure example, and a soft failure burns a take.
- **Letting the cinematic layer author acceptance criteria** — it would grade its own homework;
  Gate 4's blind witness protects the observation, not the standard.
- **Deciding the author boundary as a KnowScroll/Cutroom product split** — C-11 is parked and
  `06-SDK-CLI-KNOWSCROLL.md` is `status: proposed`.
- **Two staged planning calls, and one call per shot** — the latter cannot produce D-029's
  cross-shot ranking at all.

**On joins and money**
- **`reference-to-video` for Phase 1** — $0.08/s puts a 40 s reel at $3.20 before any keyframe,
  plus unquantified token-billed refs, and it is off D-007's path. Parked (C-3).
- **Cuts as a global rule** — cannot express a reel that must flow. **Chains as the default** —
  surrenders D-023's failure isolation on every reel to buy flow most reels do not need.
- **Parallel FLF2V chains in Phase 1** — 6 junction keyframes is the ceiling with zero reserve,
  7 with best-of-2. T-1 in a new costume.
- **Re-anchoring at 4 hops** — that is the documented decay edge, not a margin inside it.
- **Amortising a shared reference across a lineage** — pre-flight would have to price a reel
  against reels that do not exist yet. **Forbidding cross-reel reuse** — pays repeatedly for
  identical images down a branch where continuity is the point.
- **Cap of 2 takes**, and **cap of 4** (breaches the per-reel cap). **"Cut the shot" as a fallback**
  — D-008's separate audio track desynchronises.
- **Assuming throughput was the constraint** — money misses by ~1000× while throughput clears
  comfortably.
- **Using `04-FAST` §2's 3-shot / 15 s reel** — an illustration; D-014 binds 4–6 shots, ~40 s. Now
  caveated in place (T-4).

**One error made twice, worth naming so it is not made a third time.** Pricing latency as though it
mattered in Phase 1. **D-015 generates offline, so wall-clock is worth $0 there.** It first broke
best-of-2's stated justification (D-030) and then broke the cuts-versus-chains recommendation
(D-036), where it turned out a chained reel is *cheaper*, not dearer.

---

## 6. Next step

**Everything free is done.** What remains is genuinely expensive — in money, in design effort, or
in the owner's own time.

### 6.1 Q9 — the owner reads the fal dashboard

Open since 2026-09-03, and **re-checked on 2026-09-11: the endpoint page still renders no price**,
only a signed-out placeholder. fal exposes no billing endpoint (`/billing/user_spending` and
`/billing/balance` both 404). **The dashboard is the only source.** D-014 blocks the seed library
until it is answered, and every *video* figure is budgeted on an unread `$0.04/s`. **Image rates are
no longer unknown** — all four were read on 2026-09-11 and are in `BUDGET.md`.

### 6.2 L5 ASSEMBLE — still marked `UNDECIDED` in the flow diagram

**Nothing has been decided about how a reel becomes a file.** Segment render, stream-copy concat,
manifest — and **O-8** (HLS/fMP4 or progressive MP4) sits inside it. This is the largest
*specified-as-missing* hole: the diagram says UNDECIDED in its own words. Free to design.

### 6.3 The gates cluster — O-5 and O-6

**Now load-bearing and still unspecified.** D-033 has the clip prompt consuming "Gate 1's recorded
observations" and **nothing says what those are**. D-031's score depends on Gate 1 admitting before
it ranks. O-5 asks which gates run per lane/tier and what "witness-lite" actually is; O-6 asks which
model runs the witness and whether it sees frames or full video. Gates 1–8 are named in the flow and
mostly undefined. Free.

### 6.4 The horizontal branch case

Never designed. Branches derive from the reel being watched, cannot be batched blind, and are the
only place the owner's 5–10 s target still applies. `multi-reel-pipeline.md` §4.3 puts speculative
branches at $6.60 per swipe — about 1.5 swipes per day against the $10 cap. Largest genuinely open
*design* area, as opposed to unspecified area.

### 6.5 The checks that cost money

- **M-1 — gate pass rate.** Never measured. Decides whether twelve seeds fit $40 (at 80% barely; at
  70% not) **and** decides O-4's default. The most load-bearing unmeasured number in the design.
- **O-4 / C-8 — the image-model default**, by bake-off. ~$1.06 across the three plausible entries.
  Authorized as a provider spike by `PROMPT_SESSION_00` §0.2; **not** blocked by Q9, which blocks
  the seed library rather than spikes. Price no longer separates the candidates — flux beats
  nano-banana-2 by $0.11 a reel, a third of one clip take — so this is an identity-retention
  question, which is M-1.
- **M-2 — fal concurrency and rate limits.**

### 6.6 The parked question

**C-11 / O-9 — which harness, if any, is adopted rather than built.** Still parked, and **D-034 was
deliberately written so it does not depend on the answer.** The forkable layer (session loop, event
log, tool registry, context assembly) lands in Phase 2; the layer Phase 0 and Phase 1 need — the
Cut, the scheduler, incremental render, gates, continuity — exists in **no** surveyed harness. **pi**
is the best candidate (MIT, TypeScript, `packages/agent` knows nothing about files or sessions) and
may work as a **pinned dependency rather than a fork**. pi is mid-rewrite, so forking now is the
worst timing. One unresolved research question: **what `hermes` is** — installed per
`PROMPT_SESSION_00.md:52`, never researched, and the owner named it as a candidate.

---

## 7. Things you must fix before ending a session here

**Nothing outstanding.** Both previously-listed corrections (T-4, T-5) were made on 2026-09-11 after
three deferrals, and everything is committed through `4a75990`.

---

## 8. Environment notes

- **`pnpm` is not on PATH on this machine.** Node 22.14.0 and corepack are installed; pnpm is not.
  Every ritual command in `CLAUDE.md` (`pnpm state`, `pnpm journey`, `pnpm truth`) fails as written.
  Run the scripts directly: `node scripts/state.mjs`, `node scripts/truth.mjs`,
  `node scripts/journey.mjs`. Permanent fix would be `corepack enable pnpm`; the owner has not been
  asked.
- The runtime is **not reachable** at `http://127.0.0.1:8787`. Nothing in either session needed it.
- A `SessionStart` hook enables a terse output style. Unrelated to the work.
- **Editing large markdown on Windows/Git Bash — three lessons, each learned the hard way:**
  1. **A quoted heredoc (`<<'EOF'`) fails on long markdown.** It failed twice across the two
     sessions with `unexpected EOF while looking for matching`. **Write the block to a scratch file
     with `Write`, then `cat scratch >> target`.** That works reliably.
  2. **Prefer `Edit` over `sed -i 'Ns|.*|…|'`.** Line numbers shift under you when earlier edits in
     the same pass add lines, and a mistargeted `sed` **silently overwrites the wrong line** — it
     happened once and cost a recovery.
  3. For multi-point replacements in one file, a short `python - <<'PYEOF'` heredoc doing string
     replacement is safer than chained `sed`, because it matches on content rather than position.
- `steering/STATE.md` always reports the *previous* commit and "N uncommitted files", because it is
  generated before the commit that contains it. Every session's STATE has this off-by-one. Harmless.

---

## 9. Open questions, consolidated

### Load-bearing but not blocking

| # | Where | Question |
|---|---|---|
| **O-5, O-6** | flow | **The gates cluster.** D-033 consumes "Gate 1's observations" and nothing defines them; D-031's score depends on Gate 1 admitting first. Which gates per tier, what "witness-lite" is, which model runs the witness, frames or full video. |
| **O-8** | flow | HLS/fMP4 or progressive MP4 — part of L5. |
| **O-16 · values** | flow | D-031 fixed the score's **shape**; the parameter list and weights are unmeasured and provisional. Needs M-1's data. |
| **C-7 · default axis** | contentions | D-032 requires a declared `varyOn`; **which axis is the right default is unmeasured** — framing is an expectation, not a finding. |
| **T-8** | contentions | The canonical serves two masters — a good opening frame *and* a good reference. Structural since D-029, **never measured**. D-031 decided which wins when they conflict; it did not establish that one image can be both. |
| **T-6** | contentions | Every latency figure descends from **one 7 s sample**. Image-generation latency has never been measured at all. |
| **C-2** | contentions | One keyframe policy across both phases, or two and switch. Needs latency histograms that do not exist. |
| **Phase 2** | — | D-027, D-036 and D-038 all scoped themselves to Phase 1 deliberately. Phase 2's keyframe config, join policy and tree depth are open and should be decided against real timing data. |

### Empirical

| # | Question |
|---|---|
| **Q9** | The real fal **video** rate. Owner-only, dashboard-only. Gates the seed library. |
| **M-1** | Gate pass rate. Never measured. Decides both the $40 fit and O-4. |
| **O-4 / C-8** | Which image model is the default. A ~$1.06 bake-off. |
| **M-2** | fal concurrency and rate limits. |

### Design, open

| # | Question |
|---|---|
| **C-3** | `reference-to-video` is parked, not dead — reopens if the per-reel cap rises or h3-max pricing moves. |
| **C-11 / O-9** | Which harness, if any, is adopted rather than built. Parked; **D-034 does not depend on it.** |
| **M-3** | Does the $10/day cap survive Phase 2? |
| **M-4** | Is a failed reel salvageable — do passing shots survive a repair? |
| **M-5** | Are unwatched speculative branches kept as supply? If yes, speculation is far cheaper. |
| **T-2 · remainder** | Intended difference that is *not* a within-shot state change — a subject legitimately restyled between two distant shots — still has no declaration mechanism. |
| **horizontal** | The whole branch case. §6.4. |

---

## 10. The three numbers to remember

1. **7 s wall, 2.5 s inference** — the one real latency measurement (5 s clip, h3-turbo,
   2026-09-03). Only 2.5 s was the model; ~4.5 s was round-trip. A sub-5-second reel is below one
   round trip and **cannot be reached by generating faster**. Image latency has still never been
   measured.
2. **+$0.60 and +22 s** — what consistency costs against no keyframes at all, on the dearest
   admitted image model. **+$0.14 on the cheapest.** That is the whole trade the keyframe design
   buys.
3. **~4 reels per day** — $10/day ÷ $2.52, across all five users, against roughly **$1,134/hour** of
   demand if five people watched continuously. Three orders of magnitude. **The feed cannot be
   generation-driven.** It has to be a library with generation at the frontier.
