---
status: handoff — read this before touching anything in this directory
authority: none — a session record, not a decision
date: 2026-09-14
project: KnowScroll reel creation engine
---

# Session Handoff

> **Out of date since session 07, 2026-09-14 — read `steering/JOURNAL.md`'s latest entries first.** The owner
> answered §3.1 (split, written by removing promises): `reel-engine` is now **`reel-plan`** (gates written,
> narrow-checked) and **`reel-stills`** (stub), D-107…D-114. **D-115: decisions about Cutroom are now written in
> Cutroom's `DECISIONS.md`**, not here; D-001…D-114 stay here and bind it. A first Cutroom-native feature,
> `video-edits`, is a stub in Cutroom's `docs/features/`. Everything below describes the state before that.

_Rewritten 2026-09-14 at the end of session 06. **106 decisions exist; D-023…D-106 are this engine's.**
One engine feature is verified (`reel-contract`, in the engine repository). `reel-engine` is the next job and
is blocked on one choice by the owner._

**If you are a fresh session: read `steering/STATE.md` first (repo ritual), then this file.
`steering/DECISIONS.md` is the only authority. Nothing here outranks it; where this file and a decision
disagree, the decision wins and this file is wrong.**

---

## 0. In plain words, for the owner

**Where we are.**

- **The contract is done.** It says how anything asks the engine for a reel and every answer it can get back.
  It is approved, built as code in the engine repository (`C:\Users\XZNON\Cutroom`), tested (41 tests), and
  marked verified by a script, not by hand. The orchestrator can build against it today.
- **The engine itself has no code yet.** Its plan (`steering/features/reel-engine.md`) failed its fourth review
  and is now also out of date: fourteen decisions written after that review (D-093…D-106) changed what it must do.
- **Video has no plan yet.** `reel-render` is a stub.

**When implementation starts.**

| What | Code starts when | Realistic |
|---|---|---|
| The contract | **Started and finished.** | Done — verified 2026-09-14 |
| The orchestrator (KnowScroll side) | It has its own feature file with approved gates. **It can be designed now**, against the contract. | Not started; no feature file exists |
| `reel-engine` — the engine's first code | Its plan is rewritten and **an adversarial reviewer approves all four gates** (rule 6). Then the file moves to the engine repository and Slice 1 begins there. | **One or two sessions** if the owner picks option B or C in §3.1. Unknown if option A — four full reviews have not converged |
| `reel-render` — the video | `reel-engine` is approved **and built**; its own gates are then written and approved. | After `reel-engine` |
| Anything that spends money | `reel-render` proven on the stand-in, and **Q9** (the real video rate) answered. | Last |

**The next session's job.** Fix `reel-engine`'s plan. **First, the owner picks how** — §3.1. Nothing should be
rewritten before that answer.

---

## 1. Start here — how to work

**Do not decide anything alone.** On 2026-09-12 a session wrote six decisions and a feature file without
asking, and the owner stopped it: *"wtf stop, what did you decide and write all on your own, we are supposed to
talk and discuss and then come to the decision"*. The pattern that works:

1. Read until you can state the fork precisely.
2. Put it to the owner with **every option's real cost** and a recommendation you are willing to see rejected.
3. Only then write. One concern per decision, with `Rejected` and `Confirmed-by`.

**Talk to the owner in plain words and short answers.** The owner asked for it: *"write less and write simple no big
ass tough terminologies"*. Documents keep their own register; chat does not.

**Four lessons from 2026-09-14, each paid for.**

1. **Re-read recent decisions before writing a new one.** Four times in one day a new decision contradicted one
   written hours earlier: D-077 against D-006, D-094 against D-098, D-104 against D-095, and prose in gates
   against the decisions they cite. Read the `Chose`, `Why` and `Confirmed-by` of every decision you cite and of
   every decision written the same day, and trace the consequence two steps. **Read the tail of `DECISIONS.md`
   right before appending** — another session may have written the next number (a duplicate D-090 was caught
   and withdrawn).
2. **Run the tool instead of arguing about it.** Four prose reviews of `reel-engine` argued about how
   dependency-cruiser behaves. Twenty minutes of running it (journal, *"the experiment"*) settled four of review
   4's claims and found that the engine's boundary rules could not see package-name imports at all — which no
   reviewer raised, because no reviewer could run anything.
3. **Prove every check can fail.** A test that has never failed proves nothing. Write it first, see it fail, then
   break the code on purpose and see it caught. Every engine-repository slice so far was proven this way.
4. **Fixing a plan by adding sentences does not converge; removing promises does.** `reel-contract` took five
   full reviews, each finding defects in the sentences added to fix the last. The owner switched method — *fix
   by removing promises, add none, then a narrow final check with a written deferral list* — and it was
   approved in one round.

---

## 2. Where everything is

### Two repositories

| | Path | Role |
|---|---|---|
| **KnowScroll** | `C:\Users\XZNON\Knowscroll-v2` | Steering and design authority. `steering/DECISIONS.md` binds both repositories (D-088). Public. |
| **Cutroom** (the engine) | `C:\Users\XZNON\Cutroom` | Engine code (D-088). Reads the decisions through a pinned submodule at `steering-ref/` (D-090). Its own `S-` setup decisions, `JOURNAL.md`, hooks, `node scripts/check.mjs`. |

### Features

| Feature | Lives in | State |
|---|---|---|
| **`reel-contract`** | Cutroom `docs/features/reel-contract.md` | **Verified 2026-09-14.** Gates approved after 6 reviews; 5 slices built; journey PASS at `0ae20f8`, 41 tests |
| **`reel-engine`** | KnowScroll `steering/features/reel-engine.md` | **Blocked on the owner.** 4 reviews, CHANGES REQUIRED; out of date against D-093…D-106. Moves to Cutroom once approved (D-089) |
| **`reel-render`** | KnowScroll `steering/features/reel-render.md` | Stub. Gates unwritten. Five prerequisites listed in the file |
| **`reel-script`** | KnowScroll `steering/features/reel-script.md` | Gates written 2026-09-12 and **never reviewed** (`Gates:` all pending); now affected by D-096 and D-102 (§4) |
| **the orchestrator** | — | **No feature file.** Designed as the Quartermaster in `core-engine/15-VIDEO-SDK-INTEGRATION.md`, still `proposed` |

`STATE.md` lists `reel-script` and `reel-render` under "Ready". **Neither is ready** — unapproved gates forbid
code under rule 6.

### What the contract is, for anyone building against it

- **The document:** Cutroom `docs/features/reel-contract.md` — Gates 2 and 3 are the caller's reference: routes,
  when to call them, every answer.
- **The package:** Cutroom `packages/reel-contract/` — `@cutroom/reel-contract`, zod schemas and types, depends
  on `zod` only. The one engine package anything outside may depend on (D-099).
- **The decisions behind it:** D-093…D-106.
- **In one breath:** a local HTTP service (D-098); `POST /v1/runs` with sentences carrying opaque claim ids, a
  claim list with `main`/`supporting` roles (D-102), `mustShow`/`mustNotShow` already computed (D-096), world id,
  style contract, and options `until` (`plan`/`stills`/`video`), `budgetCents` (required), optional `planVaryOn`.
  Answered at once with a run id or a refusal; followed by numbered events; ended by a result — completed,
  refused for budget, stopped for budget or for a rule, failed, or cancelled. Never sources, claim text or truth
  states (D-096, I-14). No sources card in the video (D-101).

### Engine repository commits from this session

`efd2a4e` resolver fix · `b61f50f` Slice 1 · `09dbb36` Slice 2 · `466d55a` Slice 3 · `3059445` Slice 4 ·
`73f0032` Slice 5 · `f8e1584` `scripts/journey.mjs` (S-016) · `0ae20f8` pin bump and the first journey, a FAIL ·
`cfc8bb0` the second journey, PASS, `reel-contract` verified.

---

## 3. The next job — fix `reel-engine`'s plan

### 3.1 The owner's choice, before anything is rewritten

**How to fix it.** Put these three to the owner, plainly, and wait.

**A. Patch the current plan against the list in §3.2, then a fifth full review.**
Least new writing. **Cost:** review findings went 33, 20, 17, 23 — not converging — and the list below is long,
so the patch adds many new sentences, which is exactly where the last five reviews of the contract found their
defects. No way to say when code starts.

**B. Rewrite it by removing promises — the method that approved the contract.**
Cut every promise the engine's first code does not need, add none, record what was cut in a deferral list, then
a narrow final check with three questions only (contradicts a decision? touches an open question? could an
engineer build it?). **Cost:** one rewrite session; the deferral list grows and must be carried; some of the 50
checks leave and must be listed, not lost.

**C. Cut it smaller first, then do B on the smaller part.** A **plan-only** feature: the engine answers
`until: 'plan'` — the service and its runs and events, grouping the given sentences into shots, two plans, Gate
0, the plan score, and the budget answers. **No pictures, $0.** Pictures (L2, Gate 1, Gate 1S, the stand-in's
picture files) become the next feature; until then the service answers `unsupported` for `stills`, which the
contract already allows. **Cost:** one more split decision beside D-080, two feature files, two reviews instead
of one. **Gain:** each review is about half the size, and the first engine code comes soonest.

> **Recommendation: C, done with B's method.** D-093's own reason for making the contract a separate feature
> was that *"a small plan that is mostly types reviews faster"*, and it did. The contract's `until` and
> `unsupported` answers already describe an engine that can plan before it can draw.

### 3.2 What the fix must cover

Whatever the method, the rewrite has to answer all of this. **Under B or C, "answer" may mean "remove the
promise and list it as deferred"** — but it may never mean silently dropping it.

**A. Review 4's three bar-(a) findings — each verified against source.**

1. *"One approved picture per shot"* contradicts **D-027** — two shots are `text-to-video` with no keyframe.
   In Gate 1, check 1 and Outcome bullet 1.
2. **Check 47** (*"no Phase 1 reel plans more than 4 image calls"*) misses **D-048** point 1 — a reel declaring
   one discrete state change plans 5.
3. **D-073's type rule cannot fire on legal code** — confirmed by running it. `no-reaching-into-internals` forces
   every import of `@cutroom/contracts` through its `index.ts`; the index re-exports `cinematic.ts`; so the
   splitter's import path never contains `cinematic` and `split-no-cinematic` stays silent.

**B. Review 4's structural findings — four confirmed by running the tools.**

- `drift --audit` goes red with the pipeline's first file: `plan-no-epistemic` and
  `split-entered-through-its-index` name `packages/pipeline/src/cinematic/`, which no gate creates. *(confirmed)*
- The rule table overclaims: `import 'ai'`, `import 'drizzle-orm'` or a bare `fetch()` inside the pipeline
  passes every rule. *(confirmed)*
- `observe({ image })` rejects an extra field only on a fresh object literal; a variable, or
  `{ image: { path: 'a blue bicycle' } }`, compiles — so check 48 holds for one spelling. *(confirmed)* And
  `structured` accepts images, a free prompt and any schema, so a sighted "witness" call compiles by that route.
- Gate 1's technical and text sensors and Gate 1S's embeddings must read pixels, which `pipeline-no-io` forbids;
  no port names them.
- The runtime diagram shows the worker calling the splitter, which D-073 and `split-imported-only-by-plan` forbid.
- `observe` receipts carry no role; check 10 no longer covers witness calls; check 11's "never witness" half
  cannot fail.
- D-092's `Confirmed-by` clauses have no check; check 28 still calls a closed point open.

**C. Two items the owner deferred that review 4 says cannot be deferred.**

- **D-062** — *"an absent axis fails schema validation"* — contradicts filling in D-092's default at parse time.
  (The contract sidesteps it: `planVaryOn` is optional on the request and the engine applies its default. The
  engine's internal manifest still has to satisfy D-062.)
- **D-084** — *"no module constructs a model client"* — has no check that can fail, because no rule catches an
  npm client (see B).

**D. What D-093…D-106 changed. None of this is in the plan yet.**

| Decision | What the plan must now say |
|---|---|
| **D-096**, **D-103** | **The epistemic layer leaves the engine.** KnowScroll computes `mustShow`, `mustNotShow` and truth state before calling; the engine receives criteria as given and opaque claim ids. **Slice 5 goes.** `ScriptView` and D-085 are retired — no type of that name may exist. The script-handover section of Gate 2 and `script.ts` in Gate 3 are wrong. **D-034's rule still binds** at the boundary: a plan narrower than the criteria supplied is rejected before any paid call — that test stays. **`plan-no-epistemic` must be re-examined against D-034, not deleted on the contract's say-so.** No `depiction_policy` table; record the policy version, the style contract as received, and the world id. |
| **D-098** | **The engine is a service.** `apps/api` on loopback serves the contract's routes; `apps/worker` does the work. The plan must build the storage behind the contract's rules: runs found by `requestId` with content comparison, an append-only event record per run, cancel, files kept at the returned paths. `POST /reels {brief}` in the diagram becomes `POST /v1/runs`. **The engine takes a `SubmitRequest`, not a brief** — `planReel(brief, …)` in Gate 3 is wrong. |
| **D-093**, **D-094**, **D-099** | No caller-facing type is declared in `@cutroom/contracts`. **`PlanVaryOn` and `Criterion` live only in `@cutroom/reel-contract`**; `contracts` imports them. That needs **`contracts-are-a-leaf` amended** — today it still forbids the import (checked 2026-09-14). D-092's default stays in `contracts/src/cinematic.ts`; the enum does not. |
| **D-100** | **The engine's admission is generation-only**, against two limits: the **per-reel cap, read from `steering-ref/steering/BUDGET.md`** ($3.00 today), and the **caller's `budgetCents`**. The $40 seed total and $10/day move to the orchestrator — **`Pot` and `admit(pot, …)` leave the engine**, and Slice 2's "refuse when the day or seed ceiling is reached" goes. Gate 0's $3.00 and the cap must be **one figure**, so the `capCents` a caller receives is the one Gate 0 applied. |
| **D-097**, **D-100** | **Check 28 is answered.** Only a **per-reel cap** refusal or stop writes a question — to **the engine repository's own `QUESTIONS.md`** (it does not exist yet). A ceiling refusal is returned, not written. Every budget answer carries limit, estimate, ceiling and cap. |
| **D-102** | Claims arrive as `{ id, role: 'main' \| 'supporting' }`. D-062's `order` axis orders by the `main` claim. |
| **D-101** | No end card anywhere — that is `reel-render`'s to absorb (D-054's frame count, D-059's manifest). |
| **D-095**, **D-106** | No Phase 2 fields. Every message and event the service sends carries `contractVersion`. |
| **D-105**, **S-016** | Once approved, the file moves to Cutroom `docs/features/reel-engine.md`. Its journey is `node scripts/journey.mjs reel-engine`, which **counts only `tests/reel-engine-*.test.ts`** and refuses without one — name the journey tests that way. Package-local tests still run under `check.mjs`. |

**E. The contract's own hand-off list** (Cutroom `docs/features/reel-contract.md`, *Pending*) — mostly covered
in D above; three items are not:

- **Proving the real engine keeps the contract.** The contract's 41 tests run against a stand-in in
  `tests/stand-in/`; the engine must prove its own service gives the same answers.
- **The estimate's reproducibility** (D-062) — proven against the real planner.
- **Which figure a `stills` run is admitted against** — the whole reel's estimate or the stills' share — and
  **whether Gate 1's four steps stop at the first failure** (so whether a failed candidate has an observation)
  are undecided anywhere. Both are the engine's to settle — with the owner.

**F. One tension with no decision — put it to the owner.** **D-073** says `reel-script` sends **prose** and the
engine's splitter cuts it, never splitting a sentence, tested over *"a fixture with abbreviations and quoted
speech"*. The approved contract sends **sentences already split**, so sentence detection happens in KnowScroll.
The contract's hand-off says the splitter's tests *"still run and still bind"* and now test grouping. **No
decision moves sentence detection out of the engine.** The contract's third review named this; it was never
recorded. It needs a decision clarifying D-073 — small, but it is the owner's.

**G. The ten items the owner deferred after review 3** are listed in `reel-engine.md` under *Pending human
decisions*. They stay deferred unless the rewrite removes them. **Tell the reviewer about them**, or it will
report them as regressions.

**H. Engine-repository gaps, for the first slice with source.** No package has its own `test` script; nothing
proves that deleting one package leaves the others' tests passing.

### 3.3 How to do the rewrite

- **Read the real files before writing a sentence about them** — Cutroom's `.dependency-cruiser.cjs` (16 rules
  now, not 15), `scripts/drift.mjs`, `packages/reel-contract/src/`, and the contract document. Every claim about
  a tool gets a run, not a recollection.
- **Re-read every decision cited** — `Chose`, `Why`, `Confirmed-by` — and all fifteen from 2026-09-14 (D-092…D-106) in full.
- **The evidence pack for the reviewer** should carry: the feature file, `DECISIONS.md`, `contentions.md`, the
  two pipeline designs, Cutroom's `.dependency-cruiser.cjs`, `scripts/drift.mjs` and `package.json`, the contract
  document and `packages/reel-contract/src/`, and the deferral list. Every past review that lacked a file asked
  for it.
- **Tell the reviewer the method** if the owner chose B or C — the three narrow questions, and that deferred
  items are not findings.

---

## 4. Everything else that is still open

### Other features

- **`reel-script`** — its gates predate D-096 and D-102. It is now the natural owner of the epistemic layer
  (D-096: *"where on that side is not decided here; `reel-script` is the natural owner"*), and it must produce
  sentences, claim roles and criteria for the contract. **Where the epistemic layer lives in KnowScroll is an
  owner decision.**
- **`reel-render`** — gates unwritten. Its file lists five prerequisites: `reel-engine` approved and built; a
  fake narration audio with timings; fake video with sound; L4 and Gate 6 settled; the money ledger. Add
  **D-101** — no end card.
- **The orchestrator** — no feature file. D-099 says *how KnowScroll obtains the contract package* is its first
  decision. D-100 gives it the $40 and $10 budgets and the ledgers. D-060 scoped current work to the engine, its
  pipeline and its SDK — **whether the orchestrator is inside that scope is the owner's to say.**
- `validation-gate` (Q16), `system-runtime-abi` (Q14), `truth-node-engine` (Q13) — blocked on the owner,
  untouched this session.
- **C-11 / O-9 (which harness, if any) and `hermes`** — **not urgent**, found on 2026-09-12: C-11 already
  records that the core — gates, scheduler, the Cut — exists in no harness and is ours under every outcome, and
  it is not due until Phase 2. `hermes` is still unresearched; its three known facts are in journal entry
  *session 05g*. D-005 (Vercel AI SDK v7) stands for Phase 1.

### Questions

| # | Question | State |
|---|---|---|
| **Q19** | How a viewer sees a reel's sources, now that the engine does not put them in the video | **Open.** Default in effect: the player shows them. Not blocking the engine |
| **Q9** | The real fal video rate | Open, owner-only. Gates the paid path |
| **Q17**, **Q18** | — | **Closed**, but `STATE.md` still lists them as open: `state.mjs` only recognises a literal `**Answer:**` followed by text, and their answers are written differently. Not fixed |
| **Q15** | `state` cannot read slices or pending decisions | Open |

### Measurements still open (from the design)

**M-1** gate pass rate · **O-4** default image model · **M-2** fal concurrency · **M-7** H3 output geometry
(one ffprobe, $0) · **M-8** `prompt_expansion_mode` values (one schema read, $0) · **M-9** Exa's rate. M-2, M-7
and M-8 are video questions and belong to `reel-render`. D-092's `shotCount` default is provisional until M-1.

### Known and deferred in the contract

Clips are not in the run record; Q9's unverified rate means real spend can differ from estimates; D-106 narrowed
D-095's `Confirmed-by` wording without asking the owner. Full list in the contract's *Pending*.

### Small leftovers

- **Cutroom `CLAUDE.md` is stale**: it says "fifteen" boundary rules (16 since `reel-contract-is-a-leaf`) and
  that all six packages are empty (a seventh, `reel-contract`, has source).
- **Cutroom has no `QUESTIONS.md`** and its session-start hook surfaces none (D-097 accepted that cost).
- **KnowScroll `node scripts/drift.mjs` reports 7 problems** — six `docs/founding/video-harness/` files with no
  `authority:` and `docs/research/KnowScroll-risks.md` with no front matter. Real, old, unrelated to the engine,
  not fixed.

---

## 5. What is binding, in one page

**Shape.** 4–6 shots, ~40 s, 768P, 9:16 (D-014). Five 8-second clips at $0.04/s = $1.60 of video.

**Where things run.** The engine is its own repository (D-088) and its own local HTTP service (D-098). KnowScroll
never loads engine code and depends on one engine package, `@cutroom/reel-contract` (D-099).

**L0 · the script — KnowScroll's side.** `reel-script` (D-066) researches end to end — SERPdive primary, Exa as
the independent second index, Jina fetch, snapshots — under its own ladder R-1…R-3 (D-075) and spends outside
the per-reel cap (D-076). **The epistemic layer runs in KnowScroll before the engine is called** (D-096,
superseding D-067): `mustShow` by code, `mustNotShow` as standing policy ∪ per-reel additions (D-068), the reel's
truth state as its weakest claim's (D-074). **The engine receives sentences with opaque claim ids, claim roles
(D-102), criteria as given, and the style contract** — never sources, claim text or truth states (I-14). The
planning side may add cinematic criteria and never weaken one (D-034, now enforced at the boundary, D-103). The
style contract is text only in Phase 1 (D-069). "Beats" is dropped (D-070).

**L1 · two plans.** Two complete manifests from two structured calls (D-061), differing on one declared axis
from a closed enum — `shotCount | order | canonicalSubject | angle` — at temperature 0 (D-062); default
`shotCount`, provisional (D-092). L1 returns a `PlanFork` carrying its axis (D-078). **Gate 0** filters by
counting, no model call (D-063). The **plan score** ranks survivors with Gate 7's questions asked by the
reconciler (D-064). The loser is recorded, never a fallback (D-065). Only the winner generates (I-20). The plan
job runs first and is free; the next row exists only if admitted (D-083). A reel is a chain of jobs sharing a
`correlation_id` (D-081).

**Model calls.** One `LanguageModelPort` for text and vision (D-006); `StructuredCall` is a call shape on it, not
a port (D-084). Vercel AI SDK v7 is the language-model layer, with a `model_receipt` per call (D-005).

**L2 · keyframes.** Config A: one canonical subject best-of-2, two derived keyframes, remaining shots
`text-to-video` with no keyframe (D-027); a declared state change plans 5 (D-048). **Gate 1** is four steps on
one still with a structured `WitnessObservation` at temperature 0; the witness is blind (D-042, I-8). **Gate 1S**
checks set consistency (D-049). Canonical fails twice → one informed repair → the reel fails (D-047). A derived
picture failing 1S → one informed repair if a slot is free; **the reel does not fail and the shot is never cut**
(D-050).

**Money.** The **orchestrator** holds $40 seed and $10/day across research and generation (D-100). The **engine**
holds the **$3.00 per-reel cap**, read from `steering/BUDGET.md` through its pin, and the caller's ceiling. Only
the per-reel cap writes a question, to the engine's own `QUESTIONS.md` (D-097, D-100).

**L3–L5 · `reel-render`'s** (D-080). Two prompt compilers and one refusing validator (D-071, I-19); expansion
recorded, never gated (D-072); one ffmpeg pass (D-054); one conformed profile (D-055); one progressive MP4
(D-056); the shot is the sync unit (D-057); Gates 7 and 8 cannot spend (D-058); the render manifest is the
assembler's only input (D-059). **No sources end card — the engine sends the video only** (D-101, superseding
that part of D-008, D-054 and D-059).

**Files.** One configured path for generated files, default inside the repository and git-ignored (D-086). The
stand-in writes real picture files, never committed (D-087).

---

## 6. Dead ends — do not re-derive these

**From sessions 01–05, unchanged:** best-of-3 whole videos; ~3-section splits; keyframes on every shot; Config
B; raising the image cap; two live tiers; depth 2; an open "which is better" model call; embedding comparison to
select; seed-only prompt variation; authoring the clip prompt at L1; a fresh vision call on the gated keyframe;
the cinematic layer authoring criteria; staged or per-shot planning calls; `reference-to-video` in Phase 1; cuts
as a global rule; chains as the default; parallel FLF2V in Phase 1; amortising a shared reference; take caps of 2
and 4; "cut the shot" as a fallback; assuming throughput was the constraint; prose witness observations; a
separate vision call for the scorer; both gate and scorer holding a veto; sampled frames as Gate 4's default; a
lighter gate profile for speculative content; segment render plus stream-copy concat; trusting fal's output
parameters; HLS in Phase 1; one reel-length narration track; Gate 7 able to order a new take; two storyboards
that both generate; a model inside Gate 0; the witness judging a storyboard; promoting the losing storyboard;
`reel-script` emitting narration units; a separate splitter feature; a prompt template instead of a boundary
validator; the dominant claim setting a reel's truth state.

**Added 2026-09-12 to 2026-09-14:**

- **`StructuredCall` as a port of its own** — a second port over ground D-006 assigned (Q17, D-084).
- **A narrowed script type inside the engine** — a guard against fields that no longer arrive (D-103).
- **The full script, with sources and truth states, crossing into the engine** — once the engine is its own
  repository, that is what I-14 forbids (D-096).
- **The engine tracking $40 and $10** — it cannot see research spend (D-100).
- **The engine drawing a sources card** — sources would have to enter it (D-101).
- **KnowScroll importing the engine as a library** — the repositories would be separate only on disk (D-098).
- **A copy of the contract's schema kept in KnowScroll** — two copies to keep equal (D-099).
- **Phase 2 fields in contract version 1** — untestable promises from a `proposed` document (D-095).
- **The contract as a section of `reel-engine`** — exposes the internal split to callers (D-093).
- **Naming the contract package `@cutroom/sdk`** — claims Cutroom's facade name before Cutroom is designed
  (D-094).
- **Boundary-rule proofs that import only by relative path** — proven, and still blind to the imports real code
  writes. Cutroom's `drift --prove` now also imports by package name.
- **Ticked slices counting as verified** — typed by the hand that ticks them (S-016).
- **Another full prose review round as the default fix** — see §1, lesson 4.

**Errors made more than once, still worth naming.** Pricing latency as though it mattered in Phase 1 (D-015
generates offline, so wall-clock is worth $0). Assuming a gate model call costs money (the token plan covers M3).
Treating a discussion document as settled. **And, three times in one day: writing from memory of a decision, a
design or a list instead of from the file.**

---

## 7. Things to fix before ending a session here

**Nothing outstanding.** Everything this session touched is committed and pushed in both repositories.

---

## 8. Environment notes

- **`pnpm` is not on PATH.** Run scripts directly: `node scripts/state.mjs`, `node scripts/drift.mjs`. In
  Cutroom: `node scripts/check.mjs`, `node scripts/journey.mjs <slug>`, or `corepack pnpm <script>`.
- **KnowScroll's `drift.mjs` now runs on Windows.** The CRLF front-matter bug that produced 139 false problems
  was fixed in `_lib.mjs` (Q15's family). What it reports today — 7 problems — is real (§4).
- **Every push to KnowScroll turns Cutroom's check red** until its pin is bumped — `decisions pin` fails when
  `steering-ref` is behind KnowScroll's remote, even for a journal-only commit. That is D-090 working. Fix:
  `git submodule update --remote steering-ref && git add steering-ref`, then **commit** — the check reads the pin
  from the last commit, so it stays red until then. A journey run right after a KnowScroll push will fail first.
- **KnowScroll's working tree is CRLF; Cutroom's is LF** (its `.gitattributes`). `sed`, `awk` and `grep` in Git
  Bash strip `\r`, so they lie about line endings — count bytes with `tr -cd '\r' < file | wc -c`. Open files in
  Python with `newline=''` to keep CRLF.
- **Long heredocs fail** (quoting, and backslashes halved in transit). Write scripts and blocks with the `Write`
  tool, then run or append them. **Verify regexes in the file on disk, not the command typed** — a doubled
  backslash once collapsed in a boundary rule and matched any character.
- **Under Node's test runner, a child process inherits `NODE_TEST_CONTEXT`**, and a nested `node --test` then
  reports in the runner's format and prints no TAP. Clear it for nested runs (`scripts/journey.mjs` does).
- **Cutroom runs TypeScript tests with `--experimental-strip-types`** on Node 22.14; pass a quoted glob and let
  Node expand it. `node:sqlite` prints an ExperimentalWarning; harmless.
- A `Stop` hook in each repository refuses to end a session with no journal entry — in KnowScroll
  `steering/JOURNAL.md`, in Cutroom `JOURNAL.md` — **even a session that only reads.**
- `steering/STATE.md` always reports the previous commit, because it is generated before the commit containing
  it. Harmless.
- The KnowScroll runtime is not reachable at `http://127.0.0.1:8787`. Nothing in the engine work needs it.

---

## 9. The numbers to remember

1. **7 s wall, 2.5 s inference** — the one real latency measurement (5 s clip, h3-turbo, 2026-09-03). A
   sub-5-second reel is below one round trip and cannot be reached by generating faster.
2. **$2.20 completed, $0.45 failed early — generation only** since D-076. Research is a second envelope.
3. **$0** — what a badly shaped reel costs to reject: the plan layer forks for free and only the winner
   generates.
4. **~4 reels per day** — $10/day ÷ $2.52 across all five users. **The feed cannot be generation-driven**; it is
   a library with generation at the frontier.
5. **33, 20, 17, 23** — `reel-engine`'s findings per review. **6** — reviews the contract took, the last one
   approving after the method changed. **41** — the contract's tests. **16** — Cutroom's boundary rules, each
   proven to fire.
