---
status: handoff — read this before touching anything in this directory
authority: none — a session record, not a decision
date: 2026-09-11
project: KnowScroll reel creation engine
---

# Session Handoff

_Rewritten 2026-09-11 at the end of session 03. Three sessions are now complete. **Every cheap
question is answered and the gates cluster is closed.** What remains is in §6, and it is the
expensive set plus one large undesigned area._

**If you are a fresh session: read `steering/STATE.md` first (repo ritual), then this file, then
the three documents in this directory. `steering/DECISIONS.md` is the only authority.**

---

## 0. Start here — the prompt to resume with

**The owner chose the next session's work on 2026-09-11: L5 ASSEMBLE.** Paste this:

> Read `steering/STATE.md`, then `docs/founding/reel-creation-engine/handoff.md`, then
> `VideoGenerationFlow.md`, `contentions.md` and `multi-reel-pipeline.md` in that directory.
> `steering/DECISIONS.md` is the authority: the reel pipeline is ratified through **D-023…D-053**.
> **Do not re-derive anything in handoff §4 or §5.**
>
> Your one job is **L5 ASSEMBLE** — the only stage the flow diagram still marks `UNDECIDED`, and
> the last free design area before Phase 1. Decide how a reel becomes a file:
>
> - segment render vs. whole-timeline render, and **stream-copy concat vs. re-encode**
> - **O-8** — HLS/fMP4 manifest, progressive MP4, or both. `07-BUILD` Q22 leans HLS/fMP4 plus a
>   final MP4 because the Android/Media3 client plays HLS natively; that is a leaning, not a
>   decision
> - how **D-008's separate T2A narration track** and the captions are muxed, and what keeps them
>   in sync when a shot's duration shifts
> - what the output **manifest** actually contains (L6 says "manifest + final MP4 + receipts +
>   verdicts with coverage")
> - where **Gate 7** sits relative to assembly, and what an edit-only repair (trim, retime,
>   recaption) re-renders
> - the **seam problem**: `07-BUILD` §1.5 names "seamless assembly from independently encoded
>   segments" as a hard problem. D-023 makes every reel 4–6 independently generated clips, and
>   D-036 allows chains where the join must be frame-accurate
>
> Constraints that bind you: **D-036** (join mode per reel, `cut` default, Phase 1 chains are
> sequential last-frame via ffmpeg), **D-050** (a shot may arrive as `text-to-video` with a
> recorded degradation), **D-015** (Phase 1 is offline, so wall-clock is worth $0 — do not price
> latency, that error has been made twice), **I-4** (degradation is recorded or it does not
> happen), **I-6** (coverage recorded on every verdict).
>
> Follow the ritual: any choice between alternatives becomes a `DECISIONS.md` entry with
> `Rejected` and `Confirmed-by`, appended never edited, **one concern per entry**. Sync
> `VideoGenerationFlow.md`, `contentions.md` and `multi-reel-pipeline.md` as you go, not at the
> end. `pnpm` is not on PATH — run `node scripts/state.mjs` directly.

**After L5 the design is complete and the engine still cannot start.** `validation-gate.md`'s own
text binds it: *"Phase 1's Engine does not start until this gate's evidence is in"* (README §17,
ARCHITECTURE §25). That gate is the product shell on fixture content — it builds **no** schema and
**no** job queue — and its Gate 1 evidence requires the owner and a friend using it on real phones.
See §6.6.

---

## 1. Goal

Design, before any code, how KnowScroll turns a brief into a finished reel: what layers exist,
what each does, where an agent checks the output, and what happens when a check fails. The design
must fit inside decisions already binding — chiefly **D-014** ($40 seed budget, $3.00 per reel,
$10/day, all enforced pre-flight), **D-007** (`fal-ai/minimax-h3-turbo/*` is the only video path,
768P only), **D-008** (narration is a separate T2A track), and **D-015** (the full gated pipeline
runs in Phase 1 for the seed library, generated offline).

Three sessions. Design and ratification only. **No implementation happened and no paid generation
happened.**

---

## 2. Current state

**Thirty-one decisions cover this work — D-023 through D-053.** All six original session choices
(S-1…S-6) are ratified; twelve further decisions came from the questions they left open; and
thirteen more (D-041…D-053) specified the gates.

| Entry | What it binds |
|---|---|
| **D-023** (S-1) | The unit of generation is the shot, not the reel |
| **D-024** (S-3) | Three paid clip takes per shot, counted in **takes**, on three separate counters |
| **D-025** (S-4) | At the take cap: label, hold the gated keyframe as a still, fail the reel |
| **D-026** (S-6) | Reference semantics live at the image layer; the image model must accept references |
| **D-027** | Phase 1 uses **Config A** — 4 planned image calls, ceiling 6, 2 held in reserve |
| **D-028** | The image model is a **registry with a configured default** |
| **D-029** (S-5) | Keyframes key to subjects; **the two tiers collapse**; subjects chosen by **rank under a cap** |
| **D-030** (S-2) | **Best-of-2 on the canonical only**; single on derived; none on `text-to-video` |
| **D-031** | Selection by **score, higher wins**. **Reference quality outranks composition.** *(veto placement superseded by D-046)* |
| **D-032** | Both candidate prompts are **two renderings of one manifest entry**, differing only on a declared `varyOn` axis |
| **D-033** | The **clip prompt is composed at L3** from the manifest × Gate 1's observations |
| **D-034** | **Epistemic and cinematic are separate layers of one engine**, enforced by `pnpm drift` |
| **D-035** | The manifest comes from **one structured model call** |
| **D-036** | **Join mode declared per reel**; `cut` default; Phase 1 chains are sequential last-frame at **zero image calls** |
| **D-037** | A declared **discrete state change pins both ends** with `end_image_url` |
| **D-038** | **Max keyframe-tree depth 1** in Phase 1 |
| **D-039** | **"Reel type" is dropped**, not defined |
| **D-040** | The reel that **generates** a lineage reference pays in full; reuse downstream is $0 |
| **D-041** | `WitnessObservation` is a **structured object, not prose**; carried on `accept`, not only on failure |
| **D-042** | **Gate 1 is four steps** — technical → text → blind witness → **reconcile** |
| **D-043** | Criteria are typed **`presence`** or **`event`** by their shape; presence is checked at keyframe *and* clip |
| **D-044** | The **frame-edge clipping veto is a closed question to the witness**, not a detector |
| **D-045** | The score **makes no vision call**; it reads Gate 1's verdict. Gate 1's witness runs at **temperature 0** |
| **D-046** | **The vetoes move into Gate 1**; the score contains no rejecting term. Supersedes D-031's placement |
| **D-047** | Zero survivors → **one informed repair call**, then the reel fails |
| **D-048** | A declared state change **plans 5, holds 1**; the canonical repair has first claim |
| **D-049** | **Gate 1S** — the set-consistency gate, specified: embeddings rank, one grid call adjudicates |
| **D-050** | An unrepairable derived keyframe **falls back to t2v**, degradation recorded, reel completes |
| **D-051** | Gate 4's witness sees **the whole clip as video**; frames are the recorded fallback |
| **D-052** | Phase 1 runs **one profile, every gate**; the tiered set parks with the horizontal case |
| **D-053** | **"Witness-lite" is dropped.** One witness; only the input differs |

**A Phase 1 reel costs $2.20** at four image calls, best case — **$1.90 if chained**. $2.52 average
with one clip retry. **The worst early death is now specified too: $0.45** — three image calls, zero
video, when a canonical fails best-of-2 and then fails its repair (D-047).

`steering/STATE.md` still reads Phase 0 → validation gate, `validation-gate` planned 0/7. All three
sessions worked outside the feature system, which ritual 6 permits — but **nothing here becomes
code until it has a feature file**.

---

## 3. Files

| File | State |
|---|---|
| `VideoGenerationFlow.md` | Complete. The L0→L6 diagram carries every decision inline, including **Gate 1's four steps**, **Gate 1S**, the `presence`/`event` typing at L1, the score without its veto factor, the zero-survivor path, and Gate 4's video input. Open questions O-1…O-18; **O-5, O-6 and O-16 now answered or amended in place.** |
| `contentions.md` | Complete. Invariants I-1…**I-16** (**I-15, I-16 new**; I-9 and I-14 amended earlier for D-034), contentions C-1…**C-12** (**C-12 new**, parking the subject detector; **C-5 corrected** — it blamed Phase 2 for a reopening D-037 caused in Phase 1), traps T-1…T-8 (**T-2 amended** — its gate did not exist until D-049), §4 the full cost and latency model. |
| `multi-reel-pipeline.md` | Complete. "The design fails cheap" now carries the **$0.45 floor** D-047 put under it. |
| `steering/DECISIONS.md` | D-041…D-053 appended. **Append-only — never edit a line above.** |
| `docs/founding/video-harness/03-HOW-IT-WORKS.md`, `04-FAST.md` | The dropped term removed (D-053); T-4 and T-5 corrected in an earlier session. |

No source file was created or edited in any of the three sessions.

---

## 4. What is binding, in one page

**Shape.** 4–6 shots, ~40 s, 768P, 9:16 (D-014). Five 8-second clips at $0.04/s = $1.60 of video,
which never changes with or without keyframes (I-3).

**Keyframes.** Keyed to **subjects**, pooled at plan time before shots are allocated. **One tier**;
**max depth 1**. Rank by shot count, floor ≥2 shots, rank 1 is canonical, remaining planned calls
buy derived frames, everything else is `text-to-video` with explicit `aspect_ratio: 9:16`. Ranking
is **computed by code, never by the model**.

**Criteria.** Typed **`presence`** (a thing is/is not in frame) or **`event`** (something happens
over time), **by their own shape — nobody authors the tag**. Presence is checked at the keyframe
*and* the clip; event at the clip only. Gate 5 runs every criterion regardless, so the keyframe
check is pure addition.

**Gate 1.** Four steps on one still: technical → text → **blind** witness → **reconcile against
the brief**. Its verdict carries a **structured `WitnessObservation`** — on `accept`, not only on
failure — and the witness runs at **temperature 0**. The two veto conditions (subject clipped,
wrong subject count) are **failure conditions here**, not score terms.

**Gate 1S.** The set-consistency check, across the pool, after every frame passes Gate 1.
Embeddings **rank suspicion**; one grid model call **adjudicates**. Declared FLF2V pairs excluded.
Fail → repair from reserve if free, else the frame is discarded and that shot goes t2v with the
degradation recorded.

**Selection.** Best-of-2 on the canonical only, two renderings of one manifest entry differing on a
declared `varyOn`. The gate **filters**; the score **ranks survivors** and contains no rejecting
term. Its model terms are **read from Gate 1's verdict — no vision call of its own.** Zero
survivors → one informed repair call → then the reel fails.

**One witness.** One contract, one model (`MiniMax-M3`, D-006), one blindness rule, one
temperature. Only the input differs: a still at Gate 1, **the whole clip as video** at Gate 4, with
frames as the recorded fallback. `coverage.strategy` says which ran, and `'full'` means the clip was
*supplied* whole, never that the model attended to every frame.

**Money.** 4 image calls planned, ceiling 6, two in reserve — **but a declared state change plans 5
and holds 1**, and the canonical repair has first claim. The per-reel $3.00 cap binds long before
the per-shot take cap (I-2). **Gates are ~$0**: the token plan covers M3.

---

## 5. Dead ends — do not re-derive these

Each was worked through and closed. Repeating them wastes a session. **Sessions 01–02's list stands
unchanged** — best-of-3 whole videos; ~3-section splits; keyframes on every shot; Config B; raising
the image cap; "≥2 shots" as a selection rule; a guaranteed topic keyframe; two live tiers; depth 2;
an open "which is better" model call; embedding comparison to *select*; a pure weighted sum with no
vetoes; seed-only prompt variation; multi-axis variation; single-keyframe-everywhere; authoring the
clip prompt at L1; a fresh vision call on the gated keyframe; free-text camera direction; the
cinematic layer authoring criteria; a KnowScroll/Cutroom product split; staged or per-shot planning
calls; `reference-to-video` in Phase 1; cuts as a global rule; chains as the default; parallel FLF2V
in Phase 1; re-anchoring at 4 hops; amortising a shared reference; forbidding cross-reel reuse; take
caps of 2 and 4; "cut the shot" as a fallback; assuming throughput was the constraint; `04-FAST`
§2's 3-shot reel.

**Session 03 adds:**

- **Prose witness observations** — cannot be normalised to 0–1 or replayed (D-031 rules 1 and 5),
  and they move the disagreement downstream into whoever reads the essay.
- **A separate vision call for the scorer** — two records of one image, no rule for which wins; at
  temperature 0 a duplicate call is a duplicate answer.
- **Both the gate and the scorer holding a veto** — "if any says no it's no" is the right instinct
  and the wrong mechanism: temperature 0 makes the second call redundant, and AND-ing two calls
  with false-reject rate `r` gives `1 − (1 − r)²`, spending M-1 to guard something that cannot
  happen. The concern is answered by **D-046** instead.
- **An object detector for the clipping veto** — rejected on dependency cost, **not** quality, and
  **parked as C-12**: a box gives a continuous 0–1 term where a boolean can only veto. M-1 decides.
- **Keeping the vetoes in the score plus "a zero can never win"** — the minimal patch; leaves a
  rejecting term inside the ranker for every future rule to remember.
- **A bare cosine threshold for set consistency** — two honest shots of one subject differ in pose
  and framing, so it fails correct frames.
- **Sampled frames as Gate 4's default** — cannot check the `event` criteria D-043 exists to defer
  to that gate.
- **A lighter gate profile for speculative content** — its motivation is cost and latency; gates are
  ~$0 and D-015 puts Phase 1 offline. Belongs to the horizontal case.
- **Renaming the dropped "lite" witness term to something better** — the fix was removing the need
  for a term at all, not choosing a nicer one (D-053).

**The error made twice, still worth naming.** Pricing latency as though it mattered in Phase 1.
**D-015 generates offline, so wall-clock is worth $0 there.** It broke best-of-2's stated
justification (D-030), then the cuts-versus-chains recommendation (D-036) — and it is the reason
O-5's lighter gate set was parked rather than designed.

**A second error, named this session.** Assuming a gate model call costs money. The token plan
covers `M3/M2.7/image/speech` (`minimax-h3.md:880`); only H3 video is excluded. That one line killed
the cost argument in **three** separate questions the same day.

---

## 6. Next step

**Two free areas remain, and then it is money or the owner.**

### 6.1 L5 ASSEMBLE — still marked `UNDECIDED` in the flow diagram

**Nothing has been decided about how a reel becomes a file.** Segment render, stream-copy concat,
manifest — with **O-8** (HLS/fMP4 or progressive MP4) inside it. `07-BUILD` Q22 leans HLS/fMP4 plus
a final MP4, on the grounds that the Android/Media3 client plays HLS natively. Free to design, and
now the largest *specified-as-missing* hole left.

### 6.2 The horizontal branch case

Never designed, and now the largest genuinely open area by a distance. Branches derive from the reel
being watched, cannot be batched blind, and are the only place the owner's 5–10 s target still
applies. `multi-reel-pipeline.md` §4.3 puts speculative branches at **$6.60 per swipe** — about 1.5
swipes per day against the $10 cap. **D-052 deliberately parked the tiered gate profile here**, so
this case now owes an answer on gates as well as on supply.

### 6.3 The checks that cost money

- **M-1 — gate pass rate.** Never measured, and **more load-bearing after this session than
  before**: it decides whether twelve seeds fit $40, O-4's default, **D-049's suspicion threshold**,
  **D-031's weights**, **C-12** (whether a detector earns its dependency), and whether **D-051's**
  video input actually beats frames.
- **O-4 / C-8 — the image-model default**, by bake-off, ~$1.06. Authorized as a provider spike by
  `PROMPT_SESSION_00` §0.2; **not** blocked by Q9. Price no longer separates the candidates.
- **M-2 — fal concurrency and rate limits.**

### 6.4 Q9 — the owner reads the fal dashboard

Open since 2026-09-03, re-checked 2026-09-11: the endpoint page still renders no price, only a
signed-out placeholder, and fal exposes no billing endpoint. **The dashboard is the only source.**
D-014 blocks the seed library until it is answered. Image rates are all READ and in `BUDGET.md`;
this is about **video rates alone**.

### 6.5 What stands between a finished design and a first implementation file

Recorded 2026-09-11 after the owner asked directly. **The remaining distance is not design.**

| Step | Status |
|---|---|
| **L5 ASSEMBLE** | one session, free — after it the pipeline spec is complete |
| **validation-gate evidence** | **hard gate.** `steering/features/validation-gate.md`: *"Phase 1's Engine does not start until this gate's evidence is in."* All four of its gates are `pending`; its Gate 3 says "To be written"; seven slices; and its Gate 1 evidence needs **the owner and a friend using it on real phones** |
| **a reel-engine feature file** | does not exist. `steering/features/` holds five and none is this. Ritual 6 forbids an implementation file before its Gates 1–4 are approved |
| **schema (D-001) + job queue (D-002)** | decided, unbuilt — and the validation gate does **not** build them, since its Gate 2 is "fixture content only — no Engine" |
| **Q9** | blocks the paid seed batch, not the code |

**The correction worth keeping:** the validation gate is the product *shell*, not infrastructure.
It gives the engine no runtime to land in. That work is Phase 1 Engine and comes after its
evidence.

### 6.6 The parked question

**C-11 / O-9 — which harness, if any, is adopted rather than built.** Still parked; **D-034 was
written so it does not depend on the answer.** pi is the best candidate (MIT, TypeScript) and may
work as a pinned dependency rather than a fork; it is mid-rewrite, so forking now is the worst
timing. One unresolved research question: **what `hermes` is** — installed per
`PROMPT_SESSION_00.md:52`, never researched, and the owner named it as a candidate.

**REWEIGHTED 2026-09-11 — read C-11 before forming a view.** The owner stated the goal the harness
survey did not have: the target is **Cutroom, an interactive video agent — "Claude Code for video"**,
and **the reel pipeline is one consumer of it, not the engine.** `harness-sdks.md` §8 recommends the
AI SDK partly on the premise of *"an interactive coding context you do not have"*, which is false for
Phase 2. **pi moves from fallback to genuine architectural candidate for Phase 2's shell** — and the
core (Cut, op vocabulary, scheduler, incremental render, gates, continuity) stays ours under any
harness, because it exists in none of them. **D-005 still stands for Phase 1**, which is an offline
batch of schema-shaped calls. Settled by a **bounded source-reading spike**, described at the end of
C-11; it does not block L5 and is not due until Phase 2.

---

## 7. Things you must fix before ending a session here

**Nothing outstanding.** Everything this session touched is committed.

---

## 8. Environment notes

- **`pnpm` is not on PATH on this machine.** Node 22.14.0 and corepack are installed; pnpm is not.
  Every ritual command in `CLAUDE.md` (`pnpm state`, `pnpm journey`, `pnpm truth`) fails as written.
  Run the scripts directly: `node scripts/state.mjs`, `node scripts/truth.mjs`,
  `node scripts/journey.mjs`. Permanent fix would be `corepack enable pnpm`; the owner has not been
  asked.
- The runtime is **not reachable** at `http://127.0.0.1:8787`. Nothing in any of the three sessions
  needed it.
- A `SessionStart` hook enables a terse output style. Unrelated to the work.
- **Editing large markdown on Windows/Git Bash — three lessons, each learned the hard way:**
  1. **A quoted heredoc (`<<'EOF'`) fails on long markdown.** **Write the block to a scratch file
     with `Write`, then `cat scratch >> target`.** Used throughout session 03; works reliably.
  2. **Prefer `Edit` over `sed -i 'Ns|.*|…|'`.** Line numbers shift under you, and a mistargeted
     `sed` **silently overwrites the wrong line**. Content-matched `sed s|…|…|` is safe; positional
     `sed` is not.
  3. For multi-point replacements in one file, a short `python - <<'PYEOF'` heredoc doing string
     replacement is safer than chained `sed`.
- **Write `Confirmed-by` clauses that can actually pass.** D-053's was first written as "the string
  appears in no file under `docs/` or `steering/`" — impossible, because `DECISIONS.md` and
  `JOURNAL.md` are append-only and legitimately record every earlier use. Scope grep-based tests to
  **live design documents** and exempt the append-only records explicitly.
- `steering/STATE.md` always reports the *previous* commit and "N uncommitted files", because it is
  generated before the commit that contains it. Every session's STATE has this off-by-one. Harmless.

---

## 9. Open questions, consolidated

### Load-bearing but not blocking

| # | Where | Question |
|---|---|---|
| **O-8** | flow | HLS/fMP4 or progressive MP4 — part of L5, which is otherwise undesigned. |
| **O-16 · values** | flow | D-031 fixed the score's **shape**; the parameter list and weights are unmeasured and provisional. Needs M-1. |
| **D-049 · threshold** | decisions | Gate 1S's suspicion threshold is config and unmeasured. It sets how many pairs reach the model call, never what passes. Needs M-1. |
| **C-7 · default axis** | contentions | D-032 requires a declared `varyOn`; **which axis is the right default is unmeasured**. |
| **T-8** | contentions | The canonical serves two masters. D-031 decided which wins when they conflict; it did not establish that one image can be both. **Narrowed by D-048** — a state-change reel has no spare slot to buy the separation. |
| **T-6** | contentions | Every latency figure descends from **one 7 s sample**. Image latency has never been measured at all. |
| **C-2** | contentions | One keyframe policy across both phases, or two and switch. Needs latency histograms that do not exist. |
| **C-12** | contentions | A subject detector for the clipping veto — parked by D-044, reopened by M-1 if the witness proves unreliable. |
| **Phase 2** | — | D-027, D-036, D-038 and D-052 all scoped themselves to Phase 1 deliberately. Phase 2's keyframe config, join policy, tree depth and gate profile are open. |

### Empirical

| # | Question |
|---|---|
| **Q9** | The real fal **video** rate. Owner-only, dashboard-only. Gates the seed library. |
| **M-1** | Gate pass rate. Now decides the $40 fit, O-4, D-049's threshold, D-031's weights, C-12 and D-051's input mode. |
| **O-4 / C-8** | Which image model is the default. A ~$1.06 bake-off. |
| **M-2** | fal concurrency and rate limits. |

### Design, open

| # | Question |
|---|---|
| **L5** | How a reel becomes a file. `UNDECIDED` in the diagram in its own words. |
| **horizontal** | The whole branch case, including the gate profile D-052 parked here. |
| **C-3** | `reference-to-video` is parked, not dead. |
| **C-11 / O-9** | Which harness, if any, is adopted rather than built. **D-034 does not depend on it.** |
| **M-3** | Does the $10/day cap survive Phase 2? |
| **M-4** | Is a failed reel salvageable — do passing shots survive a repair? **D-050 is one data point**: a Gate 1S failure no longer fails the reel. |
| **M-5** | Are unwatched speculative branches kept as supply? |
| **T-2 · remainder** | Intended difference that is *not* a within-shot state change — a subject legitimately restyled between two distant shots — still has no declaration mechanism. |

---

## 10. The three numbers to remember

1. **7 s wall, 2.5 s inference** — the one real latency measurement (5 s clip, h3-turbo,
   2026-09-03). Only 2.5 s was the model; ~4.5 s was round-trip. A sub-5-second reel is below one
   round trip and **cannot be reached by generating faster**. Image latency has still never been
   measured.
2. **$2.20 completed, $0.45 failed early** — a Phase 1 reel against the worst cheap death (D-047:
   three image calls, zero video). The whole gate design exists to make failures land at the second
   number.
3. **~4 reels per day** — $10/day ÷ $2.52, across all five users, against roughly **$1,134/hour** of
   demand if five people watched continuously. Three orders of magnitude. **The feed cannot be
   generation-driven.** It has to be a library with generation at the frontier.
