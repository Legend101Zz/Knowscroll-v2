---
status: handoff — read this before touching anything in this directory
authority: none — a session record, not a decision
date: 2026-09-12
project: KnowScroll reel creation engine
---

# Session Handoff

_Rewritten 2026-09-12 at the end of session 05. Five working sessions are complete._

> **AMENDED the same day, session 05d.** Section 0's "there is no next design session" **was wrong**, and it was wrong because the design had never been read aloud to the owner. Asked where storyboards were made, he answered that there are **two per reel** — which the design did not have. That one question produced **twelve decisions, D-061…D-072**: a forked plan layer with **Gate 0** and a plan score, a defined **style contract**, **"beats" dropped**, L0 moved to its own feature `reel-script` with research in scope, the **epistemic layer placed inside this engine**, and prompt composition given two compilers and a refusing validator. **Read §2's table and §4 before believing any other section of this file.**

**The reel pipeline design is finished.** L0 through L6 are specified and ratified, `UNDECIDED`
appears nowhere in the flow diagram, and **there is no free design area left in this directory.**
What remains is in §6 and none of it is design: it is the owner, money, or the validation gate.

**If you are a fresh session: read `steering/STATE.md` first (repo ritual), then this file, then
the three documents in this directory. `steering/DECISIONS.md` is the only authority.**

---

## 0. Start here — there is no next design session

**Do not open a fifth design session on this directory.** Every question it could take is either
answered (§4, §5), owned by the owner (§6.1, §6.2), costs money to answer (§6.3), or belongs to
Phase 2 (§6.4). A session that starts here without one of those will re-derive something in §5.

**What the owner most likely wants next is one of three things**, and they are not
interchangeable — §6.5 is the map:

1. **`validation-gate`** — the only entry under "Ready" in `STATE.md`, planned 0/7, and a **hard
   gate**: its own feature file says *"Phase 1's Engine does not start until this gate's evidence
   is in."* It is the product shell on fixture content. It builds no schema, no queue and no
   engine. Its Gate 1 evidence needs the owner and a friend on real phones.
2. **Q9** — the fal video rate, dashboard-only, owner-only. It gates the paid seed batch.
3. **The horizontal branch case** — genuinely undesigned, but it is **Phase 2** and it is the one
   place the 5–10 s latency target still lives. Designing it now designs against unmeasured
   numbers (M-1, M-2) on a phase that has not started.

If the owner asks for reel-engine *implementation*, the answer is §6.5: a feature file does not
exist, and ritual 6 forbids an implementation file before its Gates 1–4 are approved.

---

## 1. Goal

Design, before any code, how KnowScroll turns a brief into a finished reel: what layers exist,
what each does, where an agent checks the output, and what happens when a check fails. The design
must fit inside decisions already binding — chiefly **D-014** ($40 seed budget, $3.00 per reel,
$10/day, all enforced pre-flight), **D-007** (`fal-ai/minimax-h3-turbo/*` is the only video path,
768P only), **D-008** (narration is a separate T2A track), and **D-015** (the full gated pipeline
runs in Phase 1 for the seed library, generated offline).

Four sessions. Design and ratification only. **No implementation happened and no paid generation
happened.**

---

## 2. Current state

**Thirty-seven decisions cover this work — D-023 through D-059.** Fifty-nine decisions exist in
total. All six original session choices (S-1…S-6) are ratified; twelve further decisions came from
the questions they left open; thirteen more (D-041…D-053) specified the gates; and **six
(D-054…D-059) specified L5 ASSEMBLE and closed the last free area.**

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
| **D-035** | The keyframe manifest comes from **one structured model call** |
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
| **D-054** | L5 is **one ffmpeg pass**. No segment cache, no concat, nothing stream-copied |
| **D-055** | **One output profile**, and every input is **conformed from ffprobe**, never assumed |
| **D-056** | **O-8 answered — one progressive MP4.** No HLS, no fMP4, no `.m3u8` in Phase 1 |
| **D-057** | **The shot is the sync unit**: one narration unit per shot, never spanning a boundary |
| **D-058** | Gates 7 and 8 run on the assembled file and **cannot spend**; repairs are edit-only |
| **D-059** | The **render manifest** is the assembler's only input and the reel's only record |

**A Phase 1 reel costs $2.20** at four image calls, best case — **$1.90 if chained**. $2.52 average
with one clip retry. **The worst early death is $0.45** — three image calls, zero video, when a
canonical fails best-of-2 and then fails its repair (D-047). **L5 adds about $0.01** of narration
and $0 of ffmpeg, which every figure above absorbs inside its rounding.

`steering/STATE.md` still reads Phase 0 → validation gate, `validation-gate` planned 0/7. All four
sessions worked outside the feature system, which ritual 6 permits — but **nothing here becomes
code until it has a feature file**.

---

## 3. Files

| File | State |
|---|---|
| `VideoGenerationFlow.md` | **Complete, and `UNDECIDED` no longer appears in it.** The L0→L6 diagram carries every decision inline, including Gate 1's four steps, Gate 1S, the `presence`/`event` typing, the score without its veto factor, Gate 4's video input, **and L5's single pass, conform rule, sync unit, gate placement and render manifest**. Open questions O-1…**O-19** (**O-19 new** — the unmeasured output geometry and frame rate); **O-8 answered in place.** |
| `contentions.md` | Complete. Invariants I-1…**I-18** (**I-17, I-18 new**; **I-12 amended** — D-057 narrows its mechanism and the rule stands), contentions C-1…C-12, traps T-1…**T-9** (**T-9 new** — the unratified Android client premise), §4 the full cost and latency model, now with narration, assembly and the cut gates as rows. |
| `multi-reel-pipeline.md` | Complete. **M-7 added** — what H3 actually returns. A note records that assembly moves no cost row. |
| `steering/DECISIONS.md` | D-054…D-059 appended. **Append-only — never edit a line above.** |
| `docs/founding/video-harness/07-BUILD.md` | **Q22's premise corrected** — there is no ratified Android client. The row stands as Cutroom's answer, not as evidence for KnowScroll's. |

No source file was created or edited in any of the four sessions.

---

## 4. What is binding, in one page

**Shape.** 4–6 shots, ~40 s, 768P, 9:16 (D-014). Five 8-second clips at $0.04/s = $1.60 of video,
which never changes with or without keyframes (I-3).

**Keyframes.** Keyed to **subjects**, pooled at plan time before shots are allocated. **One tier**;
**max depth 1**. Rank by shot count, floor ≥2 shots, rank 1 is canonical, remaining planned calls
buy derived frames, everything else is `text-to-video` with explicit `aspect_ratio: 9:16`. Ranking
is **computed by code, never by the model**.

**Criteria.** Typed **`presence`** or **`event`** by their own shape — nobody authors the tag.
Presence is checked at the keyframe *and* the clip; event at the clip only.

**Gate 1.** Four steps on one still: technical → text → **blind** witness → **reconcile against the
brief**. Structured `WitnessObservation` on `accept`, witness at **temperature 0**, the two vetoes
as **failure conditions**.

**Gate 1S.** Set consistency across the pool. Embeddings **rank suspicion**; one grid call
**adjudicates**. Declared FLF2V pairs excluded. Fail → repair from reserve, else t2v with the
degradation recorded.

**Selection.** Best-of-2 on the canonical only. The gate **filters**; the score **ranks survivors**
and contains no rejecting term, reading its model terms from Gate 1's verdict. Zero survivors → one
informed repair call → the reel fails.

**One witness.** One contract, one model (`MiniMax-M3`, D-006), one blindness rule, one temperature.
Only the input differs: a still at Gate 1, the whole clip as video at Gate 4.

**Assembly.** **One ffmpeg pass** over the whole timeline — clips, still-holds, burned ASS captions,
H3 ambience ducked under narration, and the **sources end card**. No segments, no concat, nothing
stream-copied: captions burn over every shot so segmentation saves no encode, and concatenation is
the sole source of `07-BUILD` §1.5's seam problem. **One output profile**, and every input measured
with ffprobe and conformed to it. **One progressive MP4**, `faststart`, over HTTP Range — no HLS.

**Sync.** The **shot** is the sync unit. One T2A narration unit per shot, never spanning a boundary,
schema-enforced at L1. A shot's span is `max(narration, picture)`; tail-trim is ordinary, a
final-frame hold is recorded degradation. **A duration shift is contained in the shot it happened
in.**

**The last gates.** Gates 7 and 8 run on the assembled file, before publication, and **cannot
spend**. Their repairs are `reorder`, `retime`, `recaption`, `reselect-take` — each re-runs L5. No
edit that fixes it → label the reel, publish nothing.

**The record.** The **render manifest** is the assembler's only input and the reel's only record.
Local asset paths, never fal CDN URLs — fal's media retention is per-request and expires. It is a
different document from L1's **keyframe manifest**; both used to be "the manifest".

**Money.** 4 image calls planned, ceiling 6, two in reserve — but a declared state change plans 5
and holds 1. The per-reel $3.00 cap binds long before the per-shot take cap (I-2). **Gates are
~$0**: the token plan covers M3. Narration is ~$0.01. ffmpeg is $0.

---

## 5. Dead ends — do not re-derive these

Each was worked through and closed. Repeating them wastes a session. **Sessions 01–03's list stands
unchanged** — best-of-3 whole videos; ~3-section splits; keyframes on every shot; Config B; raising
the image cap; "≥2 shots" as a selection rule; a guaranteed topic keyframe; two live tiers; depth 2;
an open "which is better" model call; embedding comparison to *select*; a pure weighted sum with no
vetoes; seed-only prompt variation; multi-axis variation; single-keyframe-everywhere; authoring the
clip prompt at L1; a fresh vision call on the gated keyframe; free-text camera direction; the
cinematic layer authoring criteria; a KnowScroll/Cutroom product split; staged or per-shot planning
calls; `reference-to-video` in Phase 1; cuts as a global rule; chains as the default; parallel FLF2V
in Phase 1; re-anchoring at 4 hops; amortising a shared reference; forbidding cross-reel reuse; take
caps of 2 and 4; "cut the shot" as a fallback; assuming throughput was the constraint; `04-FAST`
§2's 3-shot reel; prose witness observations; a separate vision call for the scorer; both gate and
scorer holding a veto; an object detector for the clipping veto (parked as C-12); keeping the vetoes
in the score plus "a zero can never win"; a bare cosine threshold for set consistency; sampled frames
as Gate 4's default; a lighter gate profile for speculative content; renaming the dropped "lite"
witness term.

**Session 05 adds:**

- **Segment render plus stream-copy concat for Phase 1** — the `02-THE-CUT` §5 machinery. It saves
  **no encode**, because D-008 burns captions over every shot and a burned segment is an encoded
  segment. What it actually buys is a re-render *cache*, priced entirely in wall-clock, which
  **D-015 values at $0**. And it is the sole reason `07-BUILD` §1.5's seam problem exists at all.
- **Segment render plus re-encode at concat** — the seams *and* two encodes of every pixel.
- **Stream-copying the provider's clips** — unavailable at any price: captions burn over them, the
  output profile is ours and not fal's, and the audio must be mixed against a separate track.
- **Trusting fal's output parameters** — **`fps` exists on no H3 endpoint** and the output geometry
  is documented nowhere. D-019 already shipped this bug class once (`aspect_ratio` absent from
  `image-to-video`, *"the trap that would have shipped a 16:9 clip into a 9:16 product"*).
- **HLS/fMP4 in Phase 1** — both things it buys are absent: nothing to play progressively when
  D-015 generates offline, and no ladder when D-014 binds one resolution.
- **Waiting for the client decision before answering O-8** — unnecessary, because MP4 is native to
  both candidate clients and HLS to one. The answer does not depend on the open question.
- **One reel-length narration track with offsets into it** — every clip duration shift becomes a
  global re-time, and `duration` is a *request*, so shifts are expected rather than exceptional.
- **Re-generating narration to fit the picture** — spends money to make the script serve the
  footage, inverting D-034's layering.
- **Time-stretching audio to fit picture** — audible, and it moves the word timings captions burn
  from.
- **Gate 7 able to order a new take** — unbounded spend after I-1's cap was enforced pre-flight,
  which makes the pre-flight estimate a fiction (now I-18).
- **Gate 7 before assembly** — it would judge an unrendered sequence and could not see the burned
  captions, the mix, or the conform, which are three of the things it exists to check.

**The error made twice, still worth naming.** Pricing latency as though it mattered in Phase 1.
**D-015 generates offline, so wall-clock is worth $0 there.** It broke best-of-2's stated
justification (D-030), then the cuts-versus-chains recommendation (D-036), and **it was waiting
again in L5**: every argument for a segment cache is an argument about re-render speed.

**A second error, still worth naming.** Assuming a gate model call costs money. The token plan
covers `M3/M2.7/image/speech` (`minimax-h3.md:880`); only H3 video is excluded.

**A third error, named this session.** **Treating a discussion document as settled.** `07-BUILD`
Q22 answered a real question with "the Android/Media3 client plays HLS natively", and there is no
Android client decision — the source says of itself *"a discussion document, not a decision"* and
asks for a `D-`entry that was never appended. Recorded as **T-9**, whose point is the pattern: that
same document proposes nine other "change now" items, and nothing enumerates which documents assume
them.

---

## 6. What is left

**No free design area remains in this directory.** Everything below is the owner, money, Phase 2, or
the validation gate.

### 6.1 Q9 — the owner reads the fal dashboard

Open since 2026-09-03, re-checked 2026-09-11: the endpoint page renders no price, only a signed-out
placeholder, and fal exposes no billing endpoint. **The dashboard is the only source.** D-014 blocks
the seed library until it is answered. Image rates are all READ and in `BUDGET.md`; this is about
**video rates alone**.

### 6.2 The validation gate — the hard gate before any engine code

`steering/features/validation-gate.md`: *"Phase 1's Engine does not start until this gate's evidence
is in."* All four of its gates are `pending`; its Gate 3 says "To be written"; seven slices; and its
Gate 1 evidence needs **the owner and a friend using it on real phones**. It is the only entry under
"Ready" in `STATE.md`. **It is the product shell on fixture content and builds no schema, no queue
and no engine.**

### 6.3 The checks that cost money

- **M-1 — gate pass rate.** Never measured, and the most load-bearing unmeasured number in the
  design: it decides whether twelve seeds fit $40, O-4's default, **D-049's suspicion threshold**,
  **D-031's weights**, **C-12** (whether a detector earns its dependency), and whether **D-051's**
  video input beats frames.
- **O-4 / C-8 — the image-model default**, by bake-off, ~$1.06. Authorized as a provider spike by
  `PROMPT_SESSION_00` §0.2; **not** blocked by Q9. Price no longer separates the candidates.
- **M-2 — fal concurrency and rate limits.** Partly answered by documentation and worth knowing
  before the test is designed: `minimax-h3.md` §(c) records that **every new account starts at 2
  concurrent requests**, scaling to 40 on paid invoices. `multi-reel-pipeline.md` §5.1's batch of
  six is **30 concurrent video jobs**. If the documented figure holds, §5.1's model is wrong by an
  order of magnitude — and it does not matter, because §4.2's money constraint binds a thousand
  times harder.
- **M-7 — what H3 actually returns**, geometry and frame rate. **One ffprobe of one already-paid
  clip, $0.** D-055 conforms from ffprobe so nothing is blocked; the config values are simply
  unknown.

### 6.4 Phase 2, designed by nobody

- **The horizontal branch case.** Branches derive from the reel being watched, cannot be batched
  blind, and are the only place the 5–10 s target still applies. `multi-reel-pipeline.md` §4.3 puts
  speculative branches at **$6.60 per swipe** — about 1.5 swipes per day against the $10 cap.
  **D-052 parked the tiered gate profile here**, so it owes an answer on gates as well as supply.
  Segment render and progressive output (D-054, D-056) also become live questions here, because this
  is where a person waits.
- **C-11 / O-9 — which harness, if any, is adopted rather than built.** Parked; **D-034 was written
  so it does not depend on the answer.** **REWEIGHTED 2026-09-11:** the owner's target is **Cutroom,
  an interactive video agent — "Claude Code for video"** — and **the reel pipeline is one consumer of
  it, not the engine**. `harness-sdks.md` §8 recommends the AI SDK partly on the premise of *"an
  interactive coding context you do not have"*, which is false for Phase 2. **pi moves from fallback
  to genuine architectural candidate.** The core (Cut, op vocabulary, scheduler, incremental render,
  gates, continuity) stays ours under any harness. **D-005 still stands for Phase 1.** One
  unresolved research question: **what `hermes` is** — installed per `PROMPT_SESSION_00.md:52`, never
  researched, named by the owner as a candidate.
- **D-027, D-036, D-038 and D-052** all scoped themselves to Phase 1 deliberately. Phase 2's keyframe
  config, join policy, tree depth and gate profile are open.

### 6.5 What stands between a finished design and a first implementation file

**The design is now finished, and the remaining distance is unchanged by that.**

| Step | Status |
|---|---|
| **L5 ASSEMBLE** | **done — D-054…D-059, 2026-09-12.** The pipeline spec is complete |
| **validation-gate evidence** | **hard gate.** Four gates `pending`, Gate 3 "To be written", seven slices, and Gate 1 evidence needs the owner and a friend on real phones |
| **a reel-engine feature file** | does not exist. `steering/features/` holds five and none is this. Ritual 6 forbids an implementation file before its Gates 1–4 are approved |
| **schema (D-001) + job queue (D-002)** | decided, unbuilt — and the validation gate does **not** build them, since its Gate 2 is "fixture content only — no Engine" |
| **Q9** | blocks the paid seed batch, not the code |

**The correction worth keeping:** the validation gate is the product *shell*, not infrastructure.
It gives the engine no runtime to land in. That work is Phase 1 Engine and comes after its evidence.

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
- The runtime is **not reachable** at `http://127.0.0.1:8787`. Nothing in any of the four sessions
  needed it.
- A `SessionStart` hook enables a terse output style. Unrelated to the work.
- A `Stop` hook refuses to end a session that did not touch `steering/JOURNAL.md`. **Even a session
  that only reads must journal**, honestly, that it only read.
- **Editing large markdown on Windows/Git Bash — four lessons, each learned the hard way:**
  1. **A quoted heredoc (`<<'EOF'`) fails on long markdown.** **Write the block to a scratch file
     with `Write`, then `cat scratch >> target`.** Used in sessions 03 and 05; works reliably.
  2. **Prefer `Edit` over `sed -i 'Ns|.*|…|'`.** Line numbers shift under you, and a mistargeted
     `sed` **silently overwrites the wrong line**. Content-matched `sed s|…|…|` is safe; positional
     `sed` is not.
  3. For multi-point replacements or for **moving** a block inside one file, a short
     `python - <<'PYEOF'` heredoc doing string surgery is safer than chained `sed`.
  4. **`Edit` matches the file's real bytes, not the rendered text.** A long table cell or a wrapped
     blockquote line will not match what a `grep` excerpt showed you. `grep -n … | cat -A` shows the
     true line.
- **Write `Confirmed-by` clauses that can actually pass.** D-053's was first written as "the string
  appears in no file under `docs/` or `steering/`" — impossible, because `DECISIONS.md` and
  `JOURNAL.md` are append-only and legitimately record every earlier use. Scope grep-based tests to
  **live source and live design documents** and exempt the append-only records explicitly. D-059's
  naming clause was written the same wrong way first and rewritten to check **schema type and field
  names**, which is testable.
- `steering/STATE.md` always reports the *previous* commit and "N uncommitted files", because it is
  generated before the commit that contains it. Every session's STATE has this off-by-one. Harmless.

---

## 9. Open questions, consolidated

### Load-bearing but not blocking

| # | Where | Question |
|---|---|---|
| **O-16 · values** | flow | D-031 fixed the score's **shape**; the parameter list and weights are unmeasured and provisional. Needs M-1. |
| **O-19 · new** | flow | H3's **output geometry and frame rate** are documented nowhere and `fps` is unrequestable. D-055 conforms from ffprobe so nothing is blocked. Needs M-7. |
| **D-049 · threshold** | decisions | Gate 1S's suspicion threshold is config and unmeasured. It sets how many pairs reach the model call, never what passes. Needs M-1. |
| **C-7 · default axis** | contentions | D-032 requires a declared `varyOn`; **which axis is the right default is unmeasured**. |
| **T-8** | contentions | The canonical serves two masters. D-031 decided which wins when they conflict; it did not establish that one image can be both. **Narrowed by D-048.** |
| **T-6** | contentions | Every latency figure descends from **one 7 s sample**. Image latency has never been measured; **neither has the assembly pass**. |
| **T-9 · new** | contentions | `07-BUILD` Q22 leaned on an unratified Android client. **D-056 neutralises the instance**; nothing enumerates what else assumes it. |
| **C-2** | contentions | One keyframe policy across both phases, or two and switch. Needs latency histograms that do not exist. |
| **C-12** | contentions | A subject detector for the clipping veto — parked by D-044, reopened by M-1 if the witness proves unreliable. |
| **Phase 2** | — | D-027, D-036, D-038, D-052 and now D-054/D-056 all scoped themselves to Phase 1 deliberately. |

### Empirical

| # | Question |
|---|---|
| **Q9** | The real fal **video** rate. Owner-only, dashboard-only. Gates the seed library. |
| **M-1** | Gate pass rate. Decides the $40 fit, O-4, D-049's threshold, D-031's weights, C-12 and D-051's input mode. |
| **O-4 / C-8** | Which image model is the default. A ~$1.06 bake-off. |
| **M-2** | fal concurrency and rate limits. Documentation says new accounts start at **2 concurrent**. |
| **M-7 · new** | H3's output geometry and frame rate. **One ffprobe of one already-paid clip, $0.** |

### Design, open

| # | Question |
|---|---|
| **horizontal** | The whole branch case, including the gate profile D-052 parked here — **Phase 2**. |
| **C-3** | `reference-to-video` is parked, not dead. |
| **C-11 / O-9** | Which harness, if any, is adopted rather than built. **D-034 does not depend on it.** |
| **M-3** | Does the $10/day cap survive Phase 2? |
| **M-4** | Is a failed reel salvageable — do passing shots survive a repair? **D-050 is one data point**; **D-058's `reselect-take` is a second**, since it is why rejected takes are kept. |
| **M-5** | Are unwatched speculative branches kept as supply? |
| **T-2 · remainder** | Intended difference that is *not* a within-shot state change still has no declaration mechanism. |

**Nothing in this table is a reel-pipeline design question.** The pipeline is specified.

---

## 10. The three numbers to remember

1. **7 s wall, 2.5 s inference** — the one real latency measurement (5 s clip, h3-turbo,
   2026-09-03). Only 2.5 s was the model; ~4.5 s was round-trip. A sub-5-second reel is below one
   round trip and **cannot be reached by generating faster**. Image latency has still never been
   measured, and neither has the assembly pass.
2. **$2.20 completed, $0.45 failed early** — a Phase 1 reel against the worst cheap death (D-047:
   three image calls, zero video). The whole gate design exists to make failures land at the second
   number.
3. **~4 reels per day** — $10/day ÷ $2.52, across all five users, against roughly **$1,134/hour** of
   demand if five people watched continuously. Three orders of magnitude. **The feed cannot be
   generation-driven.** It has to be a library with generation at the frontier.
