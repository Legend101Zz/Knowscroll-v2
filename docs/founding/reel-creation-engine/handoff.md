---
status: handoff — read this before touching anything in this directory
authority: none — a session record, not a decision
date: 2026-09-11
project: KnowScroll reel creation engine
---

# Session Handoff

_Generated 2026-09-11. Covers the design session of 2026-09-10 → 09-11._

**If you are a fresh session: read `steering/STATE.md` first (repo ritual), then this file, then
the three documents in this directory. Do not assume anything not written here.**

---

## 0. Start here — the prompt to resume with

Paste this to continue:

> Read `docs/founding/reel-creation-engine/handoff.md`, then `VideoGenerationFlow.md`,
> `contentions.md` and `multi-reel-pipeline.md` in that same directory. We are designing
> KnowScroll's reel generation pipeline. Six choices (S-1…S-6) were agreed in conversation but
> **none are in `steering/DECISIONS.md` yet**, so none are binding. Recite the state back,
> then continue from §6 "Next step" of the handoff. Do not re-derive what is already settled,
> and do not treat anything in these three files as authority — `steering/DECISIONS.md`
> overrides them everywhere.

---

## 1. Goal

Design, before any code, how KnowScroll turns a brief into a finished reel: what layers exist,
what each does, where an agent checks the output, and what happens when a check fails. The
design must fit inside binding decisions already made — chiefly **D-014** ($40 seed budget,
$3.00 per reel, $10/day, all enforced pre-flight), **D-007** (`fal-ai/minimax-h3-turbo/*` is
the only video path, 768P only), **D-008** (narration is a separate T2A track), and **D-015**
(the full gated pipeline runs in Phase 1 for the seed library, generated offline).

The session was research and discussion only. **No implementation was authorized and none
happened. No paid generation happened.**

---

## 2. Current state

Three documents exist in `docs/founding/reel-creation-engine/`. All are **untracked in git** and
all carry `authority: none until ratified`.

Six choices (S-1…S-6) were agreed **in conversation**. Under `CLAUDE.md` ritual 3 a choice is
not a decision until it is a `steering/DECISIONS.md` entry with `Rejected` and `Confirmed-by`.
**No such entries were written.** So the current state is: a coherent design, fully reasoned,
with zero binding force.

Four of the six (S-1, S-3, S-4, S-6) are ready to ratify now. Two (S-2, S-5) are blocked on one
open fork (C-1).

`steering/STATE.md` still reads Phase 0 → validation gate, `validation-gate` planned 0/7. This
session worked entirely outside the feature system, which is legitimate — ritual 6 requires
gates before code — but nothing here can become code until it is ratified and has a feature file.

---

## 3. Files

| File | State |
|---|---|
| `docs/founding/reel-creation-engine/VideoGenerationFlow.md` | Complete. The master doc: the L0→L6 flow, decisions S-1…S-6, cost model, §3.1 plain-language config comparison, §3.2 batching summary, open questions O-1…O-15, §5 the D-014 conflict and its resolution. |
| `docs/founding/reel-creation-engine/contentions.md` | Complete. Invariants I-1…I-14, contentions C-1…C-11, traps T-1…T-7, and §4 the full cost and latency model every number elsewhere derives from. |
| `docs/founding/reel-creation-engine/multi-reel-pipeline.md` | Complete. Batching many reels; the vertical/horizontal split; §4 money analysis; §5 throughput analysis; §6 the two together; open M-1…M-6. |
| `steering/JOURNAL.md` | **Modified and now WRONG.** See §7. |
| `steering/STATE.md` | Regenerated early in the session. Harmless, uncommitted. |

Nothing else was touched. No source file was created or edited.

---

## 4. What was decided (in conversation only — not binding)

| # | Decision | Confirmed by owner? |
|---|---|---|
| **S-1** | The unit of generation is the **shot** (~5–15 s), not a whole reel, not 3 large sections. | yes |
| **S-2** | **best-of-2 keyframes, retry clips.** Justified by latency and blast radius — *not* cost. | yes, then narrowed by S-5 |
| **S-3** | **Cap = 3 paid clip takes per shot** (1 initial + 2 retries). Counted in *takes*. Keyframes and provider-transient-errors get separate counters. | yes (chose 2, then reverted to 3) |
| **S-4** | At the cap: `accept_with_label` → **hold the gated keyframe as a still** → fail the reel. Never cut a shot; never drop a `mustShow`. | yes |
| **S-5** | Keyframes keyed to **subjects**, not shots. Pooled, built **before** shot allocation. Two tiers: **A = references** (backgrounds, heroes, props — never sent to the video model), **B = shot keyframes** (the literal frame 1, composed from A). Props declared in the plan. Solid backgrounds are ffmpeg, $0. **Scope per reel, not per world** (owner's ruling: per-world goes stale). | yes |
| **S-6** | Reference semantics applied at the **image** layer, not the video layer. `reference-to-video` priced out. Creates a hard requirement: the image model **must accept reference images**. | yes |

Also confirmed by the owner: **≥2 shots** as the recurrence threshold, and **6 paid image calls
per reel** as the cap — the latter conditional on all keyframes being mutually consistent, which
is what added the set-consistency gate.

---

## 5. Dead ends — do not re-derive these

Each of these was worked through and closed. Repeating them wastes a session.

- **Best-of-3 whole videos.** Rejected. Selection is not correction — against a wrong brief it
  picks the best of three wrongs. ViMax's ablation puts k=2 as sufficient, 3–4 adding nothing.
  The owner spotted the flaw unprompted.
- **Splitting a reel into ~3 larger sections.** Rejected. Inherits every seam and identity-drift
  problem of per-shot splitting with none of the parallelism or cheap-kill benefit.
- **Keyframes on every shot.** Breached D-014 — $3.10 against a $3.00 cap before any retry.
  Resolved by keying keyframes to subjects (S-5), which lands at $2.50.
- **`reference-to-video` for Phase 1.** Priced out: $0.08/s puts a 40 s reel at $3.20 before any
  keyframe, plus unquantified token-billed refs, and it is off D-007's path. Parked, not dead —
  see C-3.
- **Cap of 2 takes.** Chosen, then reverted to 3 by the owner. Cap of 4 breaches the per-reel cap.
- **"Cut the shot" as a failure fallback.** Rejected — narration is a separate T2A track (D-008),
  so removing picture desynchronises every downstream beat.
- **A cascade-invalidation worry that turned out to be wrong.** I initially assumed a failed
  canonical keyframe would invalidate its derived children. It does not: the gate runs *between*
  waves, so if the canonical fails, the children were never generated. This is why Config A's
  worst case still fits the budget. It is now invariant **I-10**.
- **Assuming throughput was the constraint.** It is not. Money misses the requirement by roughly
  **1000×** while throughput clears it with room to spare. Effort spent on parallelism,
  scheduling or batch sizing is effort on the wrong constraint.
- **Using `04-FAST` §2's 3-shot / 15 s reel.** That is an illustration with no authority. D-014
  binds **4–6 shots and ~40 s**. Four decisions were briefly built on the wrong shape before it
  was caught. Trap **T-4**.

---

## 6. Next step

In order. Item 1 is the only one the owner must do personally.

### 6.1 Q9 — the owner reads the fal dashboard

Open since 2026-09-03. **D-014 blocks the seed library until it is answered.** Every cost figure
in all three documents is budgeted on `$0.04/s`, which is **unread**. fal exposes no billing
endpoint (`/billing/user_spending` and `/billing/balance` both 404), so nothing automated can
get it. If the real rate differs, the pass-rate table, the four configs, the $10/day arithmetic
and the Config A recommendation all move.

### 6.2 Ratify the four that are ready

Draft `steering/DECISIONS.md` entries for **S-1, S-3, S-4, S-6**, each with `Rejected` (the
dead ends in §5 supply them) and `Confirmed-by`. S-2 and S-5 wait on C-1.

Two corrections belong in the same pass, so a later session does not rediscover them:
`03-HOW-IT-WORKS` §7.1's "~1.15×" (actually ~1.43× at recorded rates), and `04-FAST` §2's reel
shape (T-4 above).

### 6.3 Three cheap checks

- **O-15** — does `h3-turbo` expose FLF2V? Read the API schema. Free. Settles C-6.
- **M-2** — fal concurrency and rate limits. Submit N jobs, measure wall-clock against N. Small
  spend. `multi-reel-pipeline.md` §5.1's whole model rests on it.
- **O-4** — which image model, and does it accept reference images? S-6 made that a hard
  requirement, not a preference. No decision exists anywhere; `BUDGET.md` pencils in
  nano-banana-pro at $0.15/image marked UNVERIFIED.

### 6.4 The horizontal case

Never designed. Branches are derived from the reel being watched, cannot be batched blind, and
are the only place the owner's 5–10 s target still applies. `multi-reel-pipeline.md` §4.3 puts
speculative branches at $6.60 per swipe — about 1.5 swipes per day against the $10 cap. Biggest
genuinely open design area.

### 6.5 The parked question

**C-11 / O-9 — which harness, if any, is adopted rather than built.** Discussed early in the
session and deliberately parked. Summary of what was found: the forkable layer (session loop,
event log, tool registry, context assembly) lands in Phase 2; the layer Phase 0 and Phase 1 need
— the Cut, the scheduler, incremental render, gates, continuity — exists in **no** surveyed
harness. **pi** is the best candidate (MIT, TypeScript, `packages/agent` explicitly knows nothing
about files or sessions) and may be usable as a **pinned dependency rather than a fork**, since
its `AgentLoopConfig` hooks map closely onto what Cutroom needs. pi is mid-rewrite
(`packages/agent/src/harness/`, ~25k lines), so forking now is the worst timing. One unresolved
research question: **what `hermes` is** — it is installed per `PROMPT_SESSION_00.md:52` but was
never researched, and the owner named it as a candidate.

---

## 7. Things you must fix before ending a session here

**The journal entry is false.** `steering/JOURNAL.md` has an entry dated 2026-09-10, "session 01,
opened and held", which says *"Changed. Nothing but this entry."* It was written at the start of
the session before any work happened. **That is now untrue** — a full day of design followed.
Rewrite it to describe what actually happened, or the record claims the work did not occur.

**Nothing is committed.** Three new files plus two modified steering files, all untracked or
dirty. The stop-gate hook (`.claude/hooks/stop-gate.sh`) will refuse to end a session whose
`steering/JOURNAL.md` is untouched — it was satisfied by the now-false entry above.

---

## 8. Environment notes

- **`pnpm` is not on PATH on this machine.** Node 22.14.0 and corepack are installed; pnpm is
  not. Every ritual command in `CLAUDE.md` (`pnpm state`, `pnpm journey`, `pnpm truth`) fails as
  written. Workaround used all session: run the scripts directly — `node scripts/state.mjs`,
  `node scripts/truth.mjs`, `node scripts/journey.mjs`. Permanent fix would be
  `corepack enable pnpm`; the owner has not been asked.
- The runtime is **not reachable** at `http://127.0.0.1:8787`. `pnpm truth` reports nothing is
  proven while it is down. Nothing in this session needed it.
- A `SessionStart` hook enables a terse output style. Unrelated to the work.
- Windows, Git Bash available. A quoted heredoc (`<<'EOF'`) failed on a long markdown document
  mid-session; the `Write` tool was used instead. Prefer `Write` for large markdown.

---

## 9. Open questions, consolidated

Everything still unanswered, gathered from all three documents.

### Blocking a decision

| # | Where | Question |
|---|---|---|
| **C-1** | contentions | Config A (1 canonical) or B (2)? B's worst case needs **7 image calls against a cap of 6**. Blocks ratifying S-2 and S-5. |
| **C-5** | contentions | Does a repair call come out of the 6? Proposed: plan ≤5, hold 1 in reserve — but that single slot must cover both a consistency repair *and* a both-failed canonical. |
| **C-4** | contentions | Max depth 2 in the keyframe tree — proposed, never confirmed. |
| **O-11** | flow | The countable rule for what earns a keyframe. Owner confirmed ≥2 shots; the "topic appears once" case is still unanswered. |
| **O-12** | flow | Does best-of-2 apply only to shared keyframes? Assumed by §3's worked example. |

### Empirical, cheap

| # | Question |
|---|---|
| **Q9** | The real fal rate. Owner-only. Gates everything. |
| **M-1** | Gate pass rate. Decides whether twelve seeds fit $40. Never measured; the most load-bearing unknown in the design. |
| **M-2** | fal concurrency and rate limits. |
| **O-15** | Does `h3-turbo` expose FLF2V? |

### Design, open

| # | Question |
|---|---|
| **O-1** | Cuts by default, chains by exception — asserted, never confirmed. |
| **O-2** | Who plans shots: KnowScroll passes beats + script and the harness plans, or KnowScroll authors shots fully? |
| **O-3** | Who writes the acceptance criteria (`mustShow` etc.) — planner model or KnowScroll? |
| **O-4** | Which image model (must accept references — S-6). |
| **O-5** | Which gates run per lane/tier; what "witness-lite" is. |
| **O-6** | Which model runs the witness; frames or full video. |
| **O-8** | HLS/fMP4 or progressive MP4. |
| **C-6** | Within-shot state change: prompt-driven or FLF2V? |
| **C-7** | How much should the two best-of-2 prompts differ? |
| **C-9** | "Reel type" — the owner used the phrase; it is undefined in the repo. |
| **C-10** | Who pays for a reference shared across reels. |
| **M-3** | Does the $10/day cap survive Phase 2? |
| **M-4** | Is a failed reel salvageable — do passing shots survive a repair? Materially changes the X/Y ratio. |
| **M-5** | Are unwatched speculative branches kept as supply? If yes, speculation is far cheaper. |
| **T-2** | The consistency gate will flag *intended* state changes as defects. The manifest must declare intended differences. Needs a schema field, not a decision. |

---

## 10. The three numbers to remember

If everything else is forgotten, these three shaped every decision:

1. **7 s wall, 2.5 s inference** — the one real latency measurement (5 s clip, h3-turbo,
   2026-09-03). Only 2.5 s was the model; ~4.5 s was round-trip. So a sub-5-second reel is below
   one round trip and cannot be reached by generating faster.
2. **+$0.60 and +22 s** — what consistency costs, measured against generating with no keyframes
   at all. That is the entire trade the keyframe design is buying.
3. **~4 reels per day** — $10/day cap ÷ $2.52 per reel, across all five users, against a demand
   of roughly $1,134/hour if five people watched continuously. **The feed cannot be
   generation-driven.** It has to be a library with generation at the frontier.
