---
status: handoff — read this before touching anything in this directory
authority: none — a session record, not a decision
date: 2026-09-11
project: KnowScroll reel creation engine
---

# Session Handoff

_Rewritten 2026-09-11 after the ratification session. Supersedes the 2026-09-11 handoff written
at the end of the design session, which is now wrong in most of its sections — every choice it
described as "agreed in conversation, not binding" is binding, and everything it listed as
outstanding cleanup is done._

**If you are a fresh session: read `steering/STATE.md` first (repo ritual), then this file, then
the three documents in this directory. Do not assume anything not written here.**

---

## 0. Start here — the prompt to resume with

Paste this to continue:

> Read `docs/founding/reel-creation-engine/handoff.md`, then `VideoGenerationFlow.md`,
> `contentions.md` and `multi-reel-pipeline.md` in that same directory. The reel pipeline's six
> design choices are all ratified — **D-023…D-030** in `steering/DECISIONS.md`, which is the
> authority. The three documents here are the reasoning behind them and are marked where they
> have been superseded. Recite the state back, then continue from §6 "Next step". Do not
> re-derive what is settled, and do not treat anything in these three files as authority.

---

## 1. Goal

Design, before any code, how KnowScroll turns a brief into a finished reel: what layers exist,
what each does, where an agent checks the output, and what happens when a check fails. The design
must fit inside binding decisions already made — chiefly **D-014** ($40 seed budget, $3.00 per
reel, $10/day, all enforced pre-flight), **D-007** (`fal-ai/minimax-h3-turbo/*` is the only video
path, 768P only), **D-008** (narration is a separate T2A track), and **D-015** (the full gated
pipeline runs in Phase 1 for the seed library, generated offline).

Two sessions. Both were research, design and ratification only. **No implementation happened and
no paid generation happened.**

---

## 2. Current state

**All six session choices are ratified and binding.** Under `CLAUDE.md` ritual 3 a choice is not
a decision until it is a `steering/DECISIONS.md` entry with `Rejected` and `Confirmed-by`. Eight
such entries now exist for this work:

| Entry | What it binds |
|---|---|
| **D-023** (S-1) | The unit of generation is the shot, not the reel |
| **D-024** (S-3) | Three paid clip takes per shot, counted in takes, on three separate counters |
| **D-025** (S-4) | At the take cap: label, hold the gated keyframe as a still, fail the reel |
| **D-026** (S-6) | Reference semantics live at the image layer; the image model must accept references |
| **D-027** | Phase 1 keyframes use **Config A** — 1 canonical, 2 derived, 2 bare shots, 4 planned image calls, 2 held in reserve. Scoped to Phase 1; Phase 2 left open |
| **D-028** | The image model is a **registry with a configured default**, not one hardcoded slug. Image layer only — D-007 still hard-locks video |
| **D-029** (S-5) | Keyframes key to subjects; **the two tiers collapse**; subjects selected by **rank under a cap**, not by threshold |
| **D-030** (S-2) | **Best-of-2 on the canonical only**; single on derived; none on `text-to-video` shots |

A Phase 1 reel is now an **enforceable $2.20** at four image calls (best case), $2.52 average
with one clip retry — not the $2.50 the design docs carried, and not a plausible figure but a
priceable one.

`steering/STATE.md` still reads Phase 0 → validation gate, `validation-gate` planned 0/7. Both
sessions worked entirely outside the feature system, which is legitimate — ritual 6 requires gates
before code — but nothing here becomes code until it has a feature file.

---

## 3. Files

| File | State |
|---|---|
| `VideoGenerationFlow.md` | Complete, front matter now `fully ratified`. The L0→L6 flow (L2 redrawn for the collapsed tiers), S-1…S-6 each marked with its `D-0nn` and amended where the decision differs from the reasoning, §3 cost model with the superseded two-tier arithmetic kept below a line, open questions O-1…**O-16**. |
| `contentions.md` | Complete. Invariants I-1…I-14, contentions C-1…C-11 (**C-1 resolved**, **C-5 resolved**, **C-7** narrowed and paired with O-16, **C-8** narrowed), traps T-1…**T-8** (**T-1 closed**, **T-8 new**), §4 the full cost and latency model. |
| `multi-reel-pipeline.md` | Complete. Batching, the vertical/horizontal split, §4 money, §5 throughput, §6 the two together, open M-1…M-6. Its $2.52 figures now carry a note that they are ceilings priced on the dearest admitted image model. |
| `steering/DECISIONS.md` | D-027…D-030 appended. **Append-only — never edit a line above.** |
| `steering/BUDGET.md` | New "Image models — verified rates (2026-09-11)" section; the nano-banana-pro UNVERIFIED row is gone; reel economics no longer hardcodes $0.15. |
| `docs/research/building-blocks.md` | Superseded note under its keyframe table. The 2026-09-03 record is kept intact. |

No source file was created or edited in either session.

---

## 4. What is binding, in one page

**Shape.** A reel is 4–6 shots, ~40 s, 768P, 9:16 (D-014). Five 8-second clips at $0.04/s =
$1.60 of video, which never changes with or without keyframes — a shot costs the same either way
(I-3).

**Keyframes.** Keyed to **subjects**, not shots. Pool built at plan time (L1), before shots are
allocated, because otherwise reuse is impossible by construction. **One tier, not two**: every
generated image is frame 1 of a real shot, and the canonical doubles as the reference derived
frames compose from. Props declared in L1's manifest. Solid backgrounds are ffmpeg, $0. Scope is
**per reel, not per world** (owner's ruling: per-world goes stale). Heroes may be empty.

**Which subjects earn one.** Rank, not threshold. Eligibility floor ≥2 shots → rank by shot count
→ rank 1 is the canonical → remaining planned calls buy derived frames for the next-ranked →
everything else is `text-to-video` with an explicit `aspect_ratio: 9:16`. Ties break by earliest
first appearance, then manifest order. **The reel's topic competes like any other subject.**

**Selection.** Best-of-2 on the canonical only. Single call on derived, regenerated only on gate
failure. Nothing on t2v shots.

**Failure.** Three paid clip takes per shot, counted in **takes**, on three separate counters. At
the cap: `accept_with_label` → hold the gated keyframe as a still → fail the reel. Never cut a
shot, never drop a `mustShow`.

**Money.** 4 image calls planned, hard ceiling 6, two held in reserve — one for a canonical that
fails best-of-2, one for a consistency repair. The per-reel $3.00 cap binds long before the
per-shot take cap does (I-2).

---

## 5. Dead ends — do not re-derive these

Each was worked through and closed. Repeating them wastes a session.

- **Best-of-3 whole videos.** Selection is not correction — against a wrong brief it picks the
  best of three wrongs. ViMax's ablation puts k=2 as sufficient.
- **Splitting a reel into ~3 larger sections.** Inherits every seam and identity-drift problem of
  per-shot splitting with none of the parallelism or cheap-kill benefit.
- **Keyframes on every shot.** Breached D-014 — $3.10 against a $3.00 cap before any retry.
- **`reference-to-video` for Phase 1.** Priced out at $0.08/s plus unquantified token-billed refs,
  and off D-007's path. Parked, not dead — C-3.
- **Cap of 2 takes**, and cap of 4 (breaches the per-reel cap).
- **"Cut the shot" as a failure fallback.** Narration is a separate T2A track (D-008), so removing
  picture desynchronises every downstream beat.
- **A cascade-invalidation worry that was wrong.** A failed canonical does not invalidate derived
  children: the gate runs *between* waves, so if the canonical fails the children were never
  generated. Invariant **I-10**.
- **Assuming throughput was the constraint.** Money misses the requirement by ~1000× while
  throughput clears it comfortably. Effort on parallelism or batch sizing is effort on the wrong
  constraint.
- **Using `04-FAST` §2's 3-shot / 15 s reel.** An illustration with no authority. D-014 binds 4–6
  shots and ~40 s. Trap **T-4**.
- **Config B (2 canonicals).** Worst case needs 7 image calls against a cap of 6, and the reel
  dies with no repair path. Its only advantage — a second pinned subject at no time cost — is
  unpriced until Phase 2 exists. D-027.
- **Raising the image-call cap from 6 to 8.** The way to make Config B safe; unnecessary once A is
  chosen, and raising a cap to fit a config is the wrong direction of fit.
- **"≥2 shots" as the keyframe selection rule.** A *filter*, not a cap — three subjects each in
  two shots all pass, which is 6 calls before a single derived frame. Survives only as the
  eligibility floor inside the ranking. D-029.
- **A guaranteed keyframe for the reel's topic.** 25% of the image budget to pin something that,
  appearing once, has nothing to be consistent with. D-029.
- **Two live tiers** with references never sent to the video model. 6 calls, $2.50; contradicts
  D-027 and buys images the viewer never sees. D-029.
- **Single-keyframe-everywhere with retry-on-failure.** Genuinely cheaper in expectation and the
  strongest rival to best-of-2; rejected because it surrenders the pipeline's only selection point
  exactly where T-8 says a choice is needed. D-030.
- **Hardcoding one image model.** What every prior document assumed. Locks a 4× rate spread and an
  unmeasured quality ordering at the moment of least information. D-028.

---

## 6. Next step

In order. Item 1 is the only one the owner must do personally.

### 6.1 Q9 — the owner reads the fal dashboard

Open since 2026-09-03. **D-014 blocks the seed library until it is answered.** Every video cost
figure is budgeted on `$0.04/s`, which is **unread**. fal exposes no billing endpoint
(`/billing/user_spending` and `/billing/balance` both 404), so nothing automated can get it. If
the real rate differs, the pass-rate table, the $10/day arithmetic and the Config A recommendation
all move. **Note:** the *image* rates are no longer unknown — all four were read off fal on
2026-09-11 and are in `BUDGET.md`. Q9 is now about video alone.

### 6.2 O-16 + C-7 — the selection criterion, and they must be answered together

**D-030 named this as its own load-bearing half.** Best-of-2 is ratified and **nothing defines
what "better" means** — `VideoGenerationFlow.md` §3 says "the better is selected" and names no
judge. Without a criterion, best-of-2 is paying twice for a random draw. Candidates: the witness
model; an embedding comparison against the manifest's declared subject; a deterministic technical
score.

C-7 asks how far the two candidate prompts should differ. **Neither is answerable alone** — a
criterion that cannot see the axis the prompts vary on selects at random regardless. Free, no
spend, no owner research. This is the cheapest real work available.

### 6.3 O-15 — does `h3-turbo` expose FLF2V?

Read the API schema. Free. Settles **C-6** (within-shot state change: prompt-driven or FLF2V).

### 6.4 O-4 / C-8 — the image-model default, by bake-off

D-028 made the model a registry, so this is now "which default first", not "which model forever".
Answered by generating the same canonical plus two derived on each candidate and comparing
identity retention — **about $1.06** across the three plausible entries. Authorized as a provider
spike by `PROMPT_SESSION_00` §0.2; **not** blocked by Q9, which blocks the seed library rather
than spikes.

Price no longer separates the candidates: flux beats nano-banana-2 by $0.11 a reel, one third of a
single clip take. The live question is identity retention, which is **M-1**.

### 6.5 M-1 — the gate pass rate

Never measured, not once. It decides whether twelve seeds fit $40 (at 80% they barely do; at 70%
they do not) *and* it decides O-4. The most load-bearing unmeasured number in the design.

### 6.6 The horizontal case

Never designed. Branches are derived from the reel being watched, cannot be batched blind, and are
the only place the owner's 5–10 s target still applies. `multi-reel-pipeline.md` §4.3 puts
speculative branches at $6.60 per swipe — about 1.5 swipes per day against the $10 cap. Biggest
genuinely open design area.

### 6.7 The parked question

**C-11 / O-9 — which harness, if any, is adopted rather than built.** Deliberately parked. The
forkable layer (session loop, event log, tool registry, context assembly) lands in Phase 2; the
layer Phase 0 and Phase 1 need — the Cut, the scheduler, incremental render, gates, continuity —
exists in **no** surveyed harness. **pi** is the best candidate (MIT, TypeScript,
`packages/agent` explicitly knows nothing about files or sessions) and may be usable as a **pinned
dependency rather than a fork**, since its `AgentLoopConfig` hooks map closely onto what Cutroom
needs. pi is mid-rewrite, so forking now is the worst timing. One unresolved research question:
**what `hermes` is** — installed per `PROMPT_SESSION_00.md:52`, never researched, and the owner
named it as a candidate.

---

## 7. Things you must fix before ending a session here

**Nothing outstanding.** The previous handoff's two items are both done: the false journal entry
was rewritten on 2026-09-10, and everything was committed (`9b48aac`, `d410d92`).

Two corrections the previous handoff listed as outstanding are **still outstanding**, and they are
in the source documents rather than in this directory:

- `video-harness/03-HOW-IT-WORKS.md:427` still reads `~1.15×`. At recorded rates a keyframe is 75%
  of a clip, not 15%, and the real figure is ~1.43×. The policy's justification is not cost at all
  — D-030 settled that it is selection. Trap **T-5**.
- `video-harness/04-FAST.md:36` still uses a 3-shot / 15 s reel with no caveat. D-014 binds 4–6
  shots and ~40 s. Trap **T-4**.

Both are one-line edits. They were deferred twice; they are not hard, just unglamorous.

---

## 8. Environment notes

- **`pnpm` is not on PATH on this machine.** Node 22.14.0 and corepack are installed; pnpm is not.
  Every ritual command in `CLAUDE.md` (`pnpm state`, `pnpm journey`, `pnpm truth`) fails as
  written. Workaround used in both sessions: run the scripts directly — `node scripts/state.mjs`,
  `node scripts/truth.mjs`, `node scripts/journey.mjs`. Permanent fix would be
  `corepack enable pnpm`; the owner has not been asked.
- The runtime is **not reachable** at `http://127.0.0.1:8787`. `pnpm truth` reports nothing is
  proven while it is down. Nothing in either session needed it.
- A `SessionStart` hook enables a terse output style. Unrelated to the work.
- Windows, Git Bash available. A quoted heredoc (`<<'EOF'`) failed on a long markdown document in
  the first session; heredocs worked for appending `DECISIONS.md` entries in the second. **Prefer
  `Write` or `Edit` for anything large, and prefer `Edit` over `sed -i` line-number edits** — line
  numbers shift under you when earlier edits in the same pass add lines, and a mistargeted
  `sed -i 'Ns|.*|…|'` silently overwrites the wrong line.

---

## 9. Open questions, consolidated

Everything still unanswered, gathered from all three documents.

### Blocking nothing, but load-bearing

| # | Where | Question |
|---|---|---|
| **O-16** | flow | **What does "better" mean?** Opened by D-030. Best-of-2 is ratified with no selection criterion. Must pair with C-7. |
| **C-7** | contentions | How much should the two best-of-2 prompts differ? Now one decision per reel, not per shot. Pairs with O-16. |
| **C-4** | contentions | Max depth 2 in the keyframe tree — proposed, never confirmed. |
| **T-8** | contentions | The canonical serves two masters — a good opening frame and a good reference. Structural since D-029, never measured. |
| **T-2** | contentions | The consistency gate will flag *intended* state changes as defects. The manifest must declare intended differences. Needs a schema field, not a decision. |

### Empirical

| # | Question |
|---|---|
| **Q9** | The real fal **video** rate. Owner-only. Gates the seed library. Image rates are now READ. |
| **M-1** | Gate pass rate. Decides whether twelve seeds fit $40, and decides O-4. Never measured. |
| **O-4 / C-8** | Which image model is the default. Narrowed by D-028 to a bake-off, ~$1.06. |
| **M-2** | fal concurrency and rate limits. |
| **O-15** | Does `h3-turbo` expose FLF2V? Free schema read. Settles C-6. |

### Design, open

| # | Question |
|---|---|
| **O-1** | Cuts by default, chains by exception — asserted, never confirmed. |
| **O-2** | Who plans shots: KnowScroll passes beats + script and the harness plans, or KnowScroll authors shots fully? |
| **O-3** | Who writes the acceptance criteria (`mustShow` etc.) — planner model or KnowScroll? |
| **O-5** | Which gates run per lane/tier; what "witness-lite" is. |
| **O-6** | Which model runs the witness; frames or full video. |
| **O-8** | HLS/fMP4 or progressive MP4. |
| **C-6** | Within-shot state change: prompt-driven or FLF2V? Waits on O-15. |
| **C-9** | "Reel type" — the owner used the phrase; it is undefined in the repo. |
| **C-10 / O-14** | Who pays for a reference shared across reels. |
| **M-3** | Does the $10/day cap survive Phase 2? |
| **M-4** | Is a failed reel salvageable — do passing shots survive a repair? |
| **M-5** | Are unwatched speculative branches kept as supply? If yes, speculation is far cheaper. |
| **Phase 2** | D-027 scoped Config A to Phase 1 deliberately. Phase 2's keyframe config is open and should be decided against latency histograms that do not yet exist. |

---

## 10. The three numbers to remember

If everything else is forgotten, these three shaped every decision:

1. **7 s wall, 2.5 s inference** — the one real latency measurement (5 s clip, h3-turbo,
   2026-09-03). Only 2.5 s was the model; ~4.5 s was round-trip. So a sub-5-second reel is below
   one round trip and cannot be reached by generating faster. Image-generation latency has still
   never been measured (T-6).
2. **+$0.60 and +22 s** — what consistency costs against generating with no keyframes at all.
   That is the entire trade the keyframe design buys. On the cheapest admitted image model it is
   +$0.14.
3. **~4 reels per day** — $10/day ÷ $2.52 per reel, across all five users, against a demand of
   roughly $1,134/hour if five people watched continuously. **The feed cannot be
   generation-driven.** It has to be a library with generation at the frontier.
