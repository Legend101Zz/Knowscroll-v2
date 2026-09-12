---
status: current
authority: plan
---

# reel-engine — a brief becomes a plan and approved still pictures, for $0

Status: blocked-on-human
Decisions: D-001, D-002, D-005, D-006, D-007, D-014, D-015, D-023…D-073, D-077, D-078, D-080…D-088 (scope: D-060, D-080, D-088)
Gates: product CHANGES REQUIRED 2026-09-12 adversarial-reviewer · architecture CHANGES REQUIRED 2026-09-12 adversarial-reviewer · program-design CHANGES REQUIRED 2026-09-12 adversarial-reviewer · slices CHANGES REQUIRED 2026-09-12 adversarial-reviewer

> The design is finished — `docs/founding/reel-creation-engine/` specifies L0→L6 and
> `steering/DECISIONS.md` binds it. **Nothing of it exists as code.**
>
> **Cut in two on 2026-09-12 by D-080.** This feature now stops at the approved still pictures.
> Everything after them — the clips, their gates, the narration audio, the assembly — is
> **`reel-render`**, a separate feature with its own gates. The split happened because a reviewer
> found that only the last of eleven slices proved anything, and because the design already refuses
> to make clips from unchecked stills (I-10).
>
> What is left here runs **against a fake provider**, so every stage and every gate in this half is
> executed before one cent is spent.
>
> **The code is built in a different repository** (**D-088**, owner's decision 2026-09-12). This
> repository keeps the decisions, the gates and the proof; the engine's source lives elsewhere.
> Nothing about that loosens ritual 6 or the adversarial review. **Q18** is the open part — how that
> repository reads these decisions and how its journey's result gets recorded here.
>
> **The paid path is a separate, later feature.** It is gated on Q9 and on this one's proof.
> Scope note: the owner scoped this repo's current work to the reel creation engine, its pipeline
> and its SDK on 2026-09-12 — see D-060, which narrows D-017's ordering to allow it.

## Gate 1 — Product (no technical language)

**The problem, in the owner's words.** "I have decided everything about how a reel gets made and
none of it runs. I cannot tell whether the rules I wrote are rules a machine can actually follow,
and the only way I have been offered to find out is to start paying for clips."

**The visible outcome.** The owner asks for a reel about something. A little later there is a plan
for it — what it will say, broken into the pieces a shot each — and one approved picture for each
shot. Beside them is a plain record of how they were chosen: what each shot was meant to show, which
checks it passed, which ones it failed and what happened next, and what it cost. **The cost is
always nothing**, because no picture is really made — they are stand-ins. What is being tested is
not the pictures. It is whether the rules can be followed.

**There is no video at the end of this, and that is on purpose** (D-080). Turning approved pictures
into a video is `reel-render`.

And when a reel cannot be made, the owner is told **which rule stopped it and at which step**,
before anything downstream is attempted.

**Surfaces.** None. This is a command and a file on disk. The player is a different feature and is
out of scope.

**The one measure allowed for this feature.** Whether a reel that should pass passes, and a reel
that should fail fails **at the step the design says it should fail at** — the cheap one. Never
watch time, never anything about the owner.

**What must NOT happen.** No silent degradation. If a shot was held as a still, or fell back to a
picture with no reference, or was trimmed, the record says so in words, and the owner can ask
afterwards for every reel that had one. A degradation that is not written down did not happen —
it was a lie. And nothing may quietly cost money: this feature's whole point is that it does not.

## Gate 2 — Architecture

**Modules touched, and the boundary that decides which.**

| Package | Owns | May not |
|---|---|---|
| `packages/contracts` | every schema — keyframe manifest, render manifest, `WitnessObservation`, verdict, receipt, job payloads | import anything internal; it is the shared leaf |
| `packages/pipeline` | **the stages and the gates as pure functions** — L1…L6, Gates 1, 1S, 2–8 | import `apps/*`; and it does not import `domain`, so **no stage touches the database** |
| `packages/providers` | the fal and MiniMax adapters, and the **fake provider** | import `domain`; adapters return typed results and write no durable state |
| `packages/domain` | tables, migrations, the job queue, the budget ledger | — |
| `apps/worker` | the runner: claims a job, calls stages in order, persists what they return, enforces the budget | — |
| `apps/api` | submitting a reel job and reading its record | import `providers` — a slow provider must degrade a job, not a request |

**Why the pipeline is pure.** `packages/pipeline` already declares no dependency on `domain`, and
`pnpm drift` already enforces `pipeline → apps/*` as forbidden. So a stage takes its inputs and
returns a record; the worker decides what is written. That is what makes every gate runnable in a
test with no server and no database, which is the only way the failure ladders get exercised at all.

**What L0 hands over, and where the epistemic layer sits.** `reel-script` (D-066) is a separate
feature and produces the `Script` — prose, `claimRefs`, sources, truth state — plus the style
contract (D-069). **The whole script crosses** (D-067), and the **epistemic layer lives inside this
engine**: it computes the claim-derived `mustShow` from the script by code, and unions the standing
depiction policy with the reel's own `mustNotShow` additions (D-068). The cinematic layer receives
all of it **as given** and may add but never weaken. This feature runs on **fixture scripts** until
`reel-script` exists, which is why its journey needs no search provider and no network.

**The plan layer forks and closes.** L1 produces **two** storyboards (D-061) differing on a declared
`planVaryOn` axis (D-062); **Gate 0** filters them deterministically with no model call (D-063); a
plan score ranks the survivors (D-064); the loser is recorded and never promoted (D-065). **I-20** is
the shape: fork where it is free, converge before it is not — so nothing downstream doubles and
Config A's four-call plan is untouched.

**Prompt composition is two compilers and one refusal.** Image prompts at L2, clip prompts at L3, and
a validator every outgoing provider call passes, which **refuses** a prompt missing D-008's negative
audio block or a `text-to-video` call without `aspect_ratio: 9:16` (D-071, I-19). MiniMax's
multi-shot grammar is deliberately unused — D-023 makes one clip one shot.

**How the planning code is kept off the truth fields** (**D-085**). Not a `drift` rule — that was
D-034's `Confirmed-by` and it could never have been built. `drift` matches a directory against an
**import specifier prefix**, and D-067 put both layers in one package, so their imports of each
other are **relative** and no prefix matches. Worse, *"or **write** the epistemic fields"* is not an
import question at all. **The planning and cinematic code gets a narrowed view of the script with
those fields absent**, so reading or writing one is a compile error. A type catches the write half,
cannot be bypassed by an unanticipated import, and fails in the editor rather than in a tool that
this repository has just learned can sit broken for weeks.

**Job kinds.** A reel is a **chain** of rows sharing one `correlation_id`, not one row (**D-081**),
and the $3.00 cap is the **sum of `cost_cents` over that group**. **`reel.plan` runs first and is
free** (**D-083**); the next row is created only if its estimate is admitted, which is what D-063's
*"creates no job row"* always required. The kinds here are `reel.plan` and `reel.keyframes`.

**Superseded, kept because it is what the review caught.** This gate said one job kind,
`reel.generate`, on the grounds that splitting *"would put the per-reel cap (I-1) across job
boundaries where nothing can enforce it"*. D-081 shows that argument was wrong: `correlation_id`
is what makes a group of rows one reel, and summing a column over a group is the same check with a
`GROUP BY`. D-002's own `Confirmed-by` had named a chain all along.

**Tables added.** `reel`, `shot`, `take`, `keyframe`, `narration_unit`, `verdict`, `generation_receipt`,
`render_manifest`, `degradation`, `storyboard` (two rows per reel, one marked selected — D-061,
D-065), `style_contract` (versioned, per world — D-069; **authored by `reel-script`, read here**), `depiction_policy` (versioned — D-068). `degradation` is its own table rather than a column because I-4
requires it to be **queryable** — "every reel with a held shot" must be a query, not a scan of JSON.

**Provider calls.** In this feature, **none at all** — no video, no image, and **no model call
either.** The earlier wording here was "none that cost money", which is true of an M3 call, since
the token plan covers it, and that is exactly how the gap below hid: a structured plan call costs
nothing and still needs a credential, so it would have failed the keyless assertion this gate ends
with. `packages/providers` gains a `FakeProvider` selected by configuration, which:

- returns **real MP4 files** produced locally by ffmpeg (`color` source, known duration, known
  geometry), so Gate 2's ffprobe/blackdetect/freezedetect and all of L5's conform-and-assemble run
  against genuine bytes rather than a stub;
- returns **scripted `WitnessObservation` objects**, so a journey can drive a gate to accept, to
  fail on a veto, to fail best-of-2 twice (D-047), or to fail set-consistency (D-050), on purpose;
- **answers every `StructuredCall` with a scripted object that satisfies the schema it was asked
  for.** This is the half the first draft of this gate omitted, and without it the feature cannot
  run: L1 needs **two** storyboards to exist before Gate 0 has anything to filter (D-061, D-063),
  and D-064's plan score needs the reconciler's answers to Gate 7's questions. Both are structured
  model calls, neither costs money, and both need a key. The fake answers them by script, so a
  journey can hand L1 two storyboards that differ on a chosen `planVaryOn` axis, or one Gate 0 must
  reject, without a network;
- records a receipt with `costUsd: 0` and a `fake: true` flag that **cannot be absent** — a receipt
  with neither a real `request_id` nor the flag fails validation, so a fake run can never be
  mistaken later for a paid one. A structured call gets a receipt too: **$0 is a cost, not an
  absence**, and a run that made four plan calls must say so.

**One port for model calls, and D-006 named it nine days before this gate was written**
(**D-084**, superseding D-077 on this point). The port is **`LanguageModelPort`**. `StructuredCall`
is the **shape of one call on it** — prompt, schema and **role** in, the parsed value out — not a
port of its own. The port carries what D-006 and D-005 put there: the **model id in every receipt**,
and a **`model_receipt` row per call**. Stages take the port as an argument: **no stage builds a
model client and no stage names a provider.**

**The wire is not open and never was.** D-005 (2026-09-03, unsuperseded) is *"Vercel AI SDK v7 is the
language-model layer; the job table is the harness"*, naming `generateText` + `Output.object(schema)`
for the shot list, script, judge verdict and reconciliation — these exact call sites. **C-11 is about
Phase 2's interactive shell and does not reopen it.**

**Env keys.** None read — **not for video, not for images, and not for the language model.** The
fake provider needs no credential, and that is an assertion: a journey run with every key unset must
still pass. That assertion is what makes the omission above a defect rather than a preference; it
could not have passed against a real plan call, and nothing else in the gate would have said so.

**Expected runtime path.**

```mermaid
sequenceDiagram
  Owner->>API: POST /reels {brief, joinMode}
  API->>Domain: admit against $3.00/reel and $10/day  (I-1, pre-flight)
  API->>Domain: enqueue reel.generate
  Worker->>Domain: claim job
  Worker->>Pipeline: L1 plan → keyframe manifest (schema-validated)
  Worker->>Pipeline: L2 keyframes → Gate 1 (4 steps) → Gate 1S
  Worker->>Pipeline: L3 clips → Gates 2,3,4,5 → take ladder
  Worker->>Pipeline: narration per shot (D-057) + captions
  Worker->>Pipeline: L5 one ffmpeg pass → MP4
  Worker->>Pipeline: Gates 7,8 on the assembled file (cannot spend, I-18)
  Worker->>Domain: persist render manifest, verdicts, receipts, degradations
  Worker-->>Owner: reel ready, or the rule and the step that stopped it
```

## Gate 3 — Program design

**File locations and why.**

- `packages/contracts/src/reel.ts` — every schema. In contracts because the API produces a job
  payload, the worker persists the records and the pipeline returns them; contracts is the only
  package all three may import.
- `packages/pipeline/src/stages/*.ts` — one file per L-stage, each exporting a pure function from
  typed input to typed output. No I/O except ffmpeg, which is given as an injected runner so a test
  can assert the command without executing it.
- `packages/pipeline/src/gates/*.ts` — one file per gate. **Gate order is data, not control flow**:
  a declared list, cheapest-first, because I-7 makes the ordering a correctness rule and a rule
  spread across `if` statements cannot be asserted.
- `packages/pipeline/src/rank.ts` — D-029's subject ranking and D-032's `varyOn`. Separate file,
  **no model call reachable from it**, because D-034's determinism test has to point at something.
- `packages/contracts/src/model.ts` — **`LanguageModelPort`** (D-006) with `StructuredCall` as one
  call shape on it (**D-084**), plus the `model_receipt` record D-005 requires. It names no provider
  and imports no client.
- `packages/providers/src/fake/*.ts` — the fake provider, including the **scripted `StructuredCall`
  implementation** that lets L1, Gate 0's inputs and D-064's reconciler run with no credential.
- `packages/domain/src/budget.ts` — admission. Called **before** enqueue, never after.
- `apps/worker/src/reel.ts` — the runner. The only place that knows both a stage and a table.

**Signatures.**

```ts
// packages/contracts/src/reel.ts
export const KeyframeManifest: z.ZodObject</* … */>;   // L1's document
export const RenderManifest:   z.ZodObject</* … */>;   // L5's document, D-059
export const WitnessObservation: z.ZodObject</* … */>; // D-041, one type for still and clip
export const Verdict:          z.ZodObject</* … */>;   // carries coverage, I-6

// packages/contracts/src/model.ts — ONE port (D-006), D-084. StructuredCall is a call on it.
export type ModelRole = 'planner' | 'witness' | 'reconciler' | 'splitter';
export interface LanguageModelPort {
  structured<T>(p: { prompt: string; schema: z.ZodType<T>; role: ModelRole }):
    Promise<{ value: T; receipt: ModelReceipt }>;   // model id + usage, D-006 + D-005
}

// packages/pipeline/src/stages/plan.ts — two storyboards, D-061; the axis is D-062's.
// NOTE: this returned one manifest until 2026-09-12, which contradicts D-061 outright.
// Corrected to two. The exact shape — a pair, an array, or a PlanFork carrying the axis —
// is NOT settled and is slice 5's to decide with the owner.
export function planReel(brief: Brief, call: StructuredCall): Promise<[KeyframeManifest, KeyframeManifest]>;

// packages/pipeline/src/rank.ts
export function rankSubjects(m: KeyframeManifest): RankedSubject[];  // no model, deterministic

// packages/pipeline/src/gates/index.ts
export const GATE_ORDER: readonly GateId[];      // cheapest-first, I-7
export function runGates(order, input): Promise<Verdict[]>;

// packages/pipeline/src/stages/assemble.ts
export function assemble(m: RenderManifest, ff: FfmpegRunner): Promise<AssembledReel>;

// packages/domain/src/budget.ts
export type Pot = 'generation' | 'research';                          // D-082
export function admit(pot: Pot, estimateUsd: number, now: Date): AdmitResult;  // I-1, D-082
```

**Journey test names and assertions, written before the code.** One journey, `reel-engine`, per
D-020.

1. `a whole reel is produced against the fake provider for $0` — an MP4 exists, its duration equals
   the sum of the manifest's shot spans plus the end card, and the cost ledger totals zero.
2. `every verdict carries coverage` — no verdict in the run lacks it (I-6).
3. `the gate order is cheapest-first` — `GATE_ORDER` is asserted against I-7's order as data, not
   inferred from a run.
4. `ranking is deterministic and reaches no model` — the same manifest ranks identically twice, and
   the rank module's import graph contains no provider.
5. `a plan that weakens an epistemic criterion is rejected before any call` — D-034.
6. `a keyframe of the wrong subject dies at Gate 1, not at the clip` — the reconcile step, D-042;
   the run's receipts contain no video call.
7. `zero survivors costs one repair call and then fails the reel` — D-047, and the ledger shows
   three image calls and no video.
8. `a set-consistency failure falls back to text-to-video and the reel still completes` — D-050,
   with the degradation queryable.
9. `at the take cap the gated keyframe is held as a still and the hold is recorded` — D-025, I-4.
10. `a shot whose narration is longer than its picture records a hold, in seconds` — D-057.
11. `assembly issues exactly one encode and no concat` — D-054.
12. `the assembler reads nothing but its render manifest` — no database handle, no config module,
    no HTTP, and no `fal.media` URL in the manifest (D-059).
13. `a reel over $3.00 is refused before enqueue` — I-1, and no job row is created.
14. `the run passes with every provider key unset` — the fake path needs no credential.

**The three least confident decisions.**

1. **One feature for the whole engine.** D-020 gives a feature exactly one journey, so all fourteen
   assertions land in `reel-engine.spec.ts`. The alternative was five features (runtime, plan,
   keyframes, clips, assembly), which is five gate-writing passes before any code. **Named seam if
   this proves too big:** split at L3 — `reel-engine` keeps L1, L2, Gate 1 and Gate 1S; a second
   feature takes L3 onward. The seam is chosen because I-10 already forbids crossing it with an
   ungated wave, so the boundary is one the design defends anyway.
2. **The fake provider emitting real MP4s rather than fixtures on disk.** It makes the journey
   depend on ffmpeg being installed. Chosen because L5 is a single ffmpeg pass over provider bytes
   (D-054) and D-055 exists entirely to handle output nobody documented — a fixture file we chose
   the geometry of would assert that our own assumption is consistent with itself, which is the
   failure I-17 is about.
3. **`reel.generate` as one job rather than a job per stage.** Per-stage jobs would give finer
   retry and resumption, which matters in Phase 2. In Phase 1 they would split the per-reel cap
   across job boundaries, and I-1 enforces it before spend. Recorded because Phase 2 will want to
   revisit it, and because D-002's queue is a table, so this is a data-shape decision that outlives
   the code.

## Gate 4 — Slices

- [ ] Slice 1 — contracts and tables: every schema in `packages/contracts` — the `Script` handover
      (D-067), the style contract (D-069), **two** keyframe manifests with `planVaryOn` (D-061,
      D-062), the render manifest (D-059) — plus the migrations, `reel.generate` added to
      `JOB_KINDS`, and the `degradation` table, which is a table because I-4 requires it queryable.
      **Also `LanguageModelPort` in `packages/contracts/src/model.ts` (D-006, D-084)** with
      `StructuredCall` as a call on it, the `model_receipt` record (D-005), and `Pot` (D-082)
- [ ] Slice 2 — tracer bullet: submit a brief, the worker claims the job and writes an empty render
      manifest; budget admission refuses an over-cap reel before enqueue (I-1)
- [ ] Slice 3 — the fake provider: real ffmpeg MP4s, scripted witness observations, **a scripted
      `StructuredCall` that answers L1, Gate 0's inputs and D-064's reconciler with no credential**,
      and receipts that cannot omit `fake` — including receipts for the structured calls, since $0
      is a cost and not an absence
- [ ] Slice 4 — **the epistemic layer, inside the engine** (D-067): claim-derived `mustShow`
      computed from the script by code; `mustNotShow` as standing policy ∪ per-reel additions
      (D-068); and **the `pnpm drift` edge D-034 has always required and nothing implements** —
      the cinematic module may not import or write the epistemic fields (T-11)
- [ ] Slice 5 — **the plan layer forks**: two storyboards on a declared `planVaryOn` axis at
      temperature 0 (D-061, D-062); **Gate 0**, deterministic, no model call, four reject
      conditions (D-063); the plan score ranking survivors with Gate 7's questions asked
      independently by the reconciler (D-064); the loser recorded and never promoted (D-065)
- [ ] Slice 6 — **prompt composition**: the image compiler at L2 and the clip compiler at L3, both
      applying the style contract, and **the validator at the provider boundary** that refuses a
      missing negative audio block or a t2v call without `aspect_ratio: 9:16` (D-071); expansion
      mode configured and recorded (D-072)
- [ ] Slice 7 — L2, Gate 1's four steps, Gate 1S, best-of-2 and the score; the zero-survivor and
      t2v-fallback ladders
- [ ] Slice 8 — the journey: every assertion in this half, run with every provider key unset

**Moved to `reel-render` by D-080.** What used to be slices 8, 9 and 10 — L3 and Gates 2 to 5, the
take ladder and the still-hold, the narration audio and captions, and the one-pass assembly with
Gates 7 and 8 — are that feature's, and are not built here.

**Still to fix in these slices before they are approved.** The reviewer's findings are listed under
*Gate review* below and none of them is done: no slice but the last one proves anything, D-073's
splitter has no slice at all, and slice 1 is a layer rather than a slice.

**Six assertions added to Gate 3's list by D-061…D-072**, and they belong with the fourteen there:

15. `exactly two storyboards exist and exactly one is selected` — D-061.
16. `no receipt of any kind references the unselected storyboard` — I-20; the fork closed at L1.
17. `Gate 0 imports no provider and no model client` — D-063, a grep over live source.
18. `a provider call missing the negative audio block is refused, not flagged` — D-071, and the same
    for a t2v call without `aspect_ratio: 9:16`.
19. `no schema type or field is named beat or beats` — D-070.
20. `both compilers include the style contract in every outgoing prompt` — D-069.

**Two assertions added by D-077**, which is also what closed Gate 2's fake-provider gap:

21. `no StructuredCall type is exported as a standalone port` — D-084. It exists only inside
    `LanguageModelPort`. A second port is how a seam stops being a seam, and D-077 briefly made one.
22. `no file under packages/pipeline/src imports a provider or a model client` — D-084, the import
    graph, widening assertion 4's `rank.ts` check to the whole package. Catches a stage building its
    own client, which assertion 14 would only catch by failing obscurely on a missing key.
23. `every structured call writes a model_receipt carrying a model id and a role` — D-006, D-005.
24. `the plan score's call is made with the reconciler role and never witness` — D-064.
25. `a reel's rows share one correlation_id and the cap reads SUM(cost_cents) over that group` — D-081.
26. `a reel whose storyboards both breach $3.00 leaves one reel.plan row and no generation row` — D-083.

## Outcome

- [ ] A brief becomes a plan and one approved picture per shot, against the fake provider, and the
      ledger says $0.00
- [ ] Every verdict carries coverage, and every degradation is queryable in words
- [ ] Each failure ladder in this half lands at the step the design names, and the receipts prove
      nothing downstream was attempted — in particular **no clip was ever asked for** (I-10)
- [ ] The run passes on a machine with no provider credentials at all — **including no language
      model key**. How that is done depends on **Q17**, which is unanswered
- [ ] No video file is produced, and no slice here tries to make one (D-080)

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**None blocking.** **Q9** (the real fal video rate) gates the *paid* feature that follows this one,
not this one — everything here runs for $0 by construction. **M-1, M-2, O-4 and M-7** are
measurements this feature makes *reachable*: once the fake path runs, swapping one provider
configuration is what turns them from questions into numbers.


## Gate review — 2026-09-12, adversarial reviewer, evidence pack only

**Verdict: CHANGES REQUIRED on all four gates. Feature flipped to `blocked-on-human` on bars (a)
and (c)** of `PROMPT_SESSION_00.md` §C.4 — a gate that contradicts a founding-doc decision, and a
gate that touches an already-open question. Run per §C.4: the reviewer received an evidence pack
(this file, `DECISIONS.md`, `DESIGN_CONTRACT.md`, `contentions.md`, the two pipeline designs,
`CLAUDE.md`, and `scripts/drift.mjs`) and was denied the repository.

**Nothing below is fixed yet.** It is recorded so the fixes are not re-derived, and because several
findings need the owner rather than an author.

### Bar (a) — the gate contradicts ratified decisions. Verified against `DECISIONS.md` directly.

1. **Two ports for one job.** **D-006** reads *"All **text and vision** through one
   `LanguageModelPort`; the model id is recorded in every receipt."* **D-077**, written 2026-09-12,
   declares `StructuredCall` as *the* port for every structured model call and carries **no
   `Supersedes`**. That is a second port over ground D-006 already assigned, and it makes D-077's own
   assertion 21 — *declared in exactly one file* — unprovable, because the fork is in the decision
   record rather than in the source.
2. **D-005 is unsuperseded, uncited, and live.** *"Vercel AI SDK v7 is the language-model layer; the
   job table is the harness"* (2026-09-03), naming `generateText` + `Output.object(schema)` for the
   shot list, script, judge verdict and reconciliation — **exactly D-077's call sites** — and
   requiring a **`model_receipt` row per call** with `result.steps`, `response.messages` and `usage`.
   Gate 2's table list has no `model_receipt`. D-077's framing, *"before the harness is chosen"*,
   overstates the openness: **the language-model layer was chosen on 2026-09-03.**
3. **The port signature cannot carry what three decisions demand.**
   `StructuredCall = <T>(prompt, schema) => Promise<T>` has no **model id** (D-006), no **role**
   (D-064 requires a test that the plan score's call is the *reconciler* and never the *witness*),
   and no **usage or receipt** (D-005). Gate 2 promises *"a structured call gets a receipt too"* while
   the port returns only `T` and adapters may write no durable state — **the receipt has no way out
   of the port.**
4. **D-002's `Confirmed-by` names a job *chain*** — journey S-4, `reel.brief → … → reel.publish`,
   which **D-015** also names — and Gate 2 builds one `reel.generate` job while calling D-002 a
   *"closed vocabulary"* it does not contain.
5. **D-076 requires two envelopes** and Gate 2/3 build one: `admit(estimateUsd, now)` has no envelope
   discriminator, so the ledger is already wrong for *"two ledgers recorded separately"*.

### Bar (c) — the gate touches open questions

- **Slice 6** requires D-072's expansion mode, which **O-20 / T-10** leaves unnameable: *"configure
  the least-rewriting value currently names a setting we cannot select."*
- **Slice 4**'s drift edge rested on a tool recorded broken under **Q15**. **Now stale** — the CRLF
  defect was fixed this session (`_lib.mjs`, commit `44f9bd4`) and `pnpm drift` reaches its boundary
  checks for the first time. The reviewer flagged honestly that `_lib.mjs` was **not in its pack**.
- **Q9** is correctly handled: this feature spends nothing and D-060 carries the scope change.

### The defect that repeated, and it is the one worth remembering

**The fake provider still cannot run the feature.** **D-008** makes narration a separate **MiniMax
T2A** call with word-level timestamps, and **D-019** records T2A as covered by the token plan with
**no fallback** — so the real path reads a MiniMax credential. The fake answers MP4s, witness
observations and structured calls, and nothing else. **Slice 9, assertion 10, assertion 14 and
Outcome bullet 5 cannot all be true.** Its MP4s are also **silent** — an ffmpeg `color` source has no
audio stream — so D-055's audio conform, D-008's ducking and I-17's *"sample rate, channel layout"*
are never exercised.

This is the **same shape** as the structured-call gap closed earlier the same day: the gate
enumerated the fake's capabilities from **the stages it remembered**, not from **every call site that
reads a credential**. That is the general rule this feature needs and did not have.

### Structural findings, by gate

**Gate 1.** Technical language the gate forbids itself: *"a command and a file on disk"*, *"burned
in"*, and **"degradation"** three times as a term of art. *"The cost is always zero"* is a property
asserted of a **setting** — the fake is *"selected by configuration"*, and nothing makes the paid
path unreachable. No product-law violation found; copy voice clean.

**Gate 2.** **Gate 0 missing** from the pipeline's owned list (D-063 requires `GATE_ORDER` to start
with it). **L4 SELECT and Gate 6 are claimed as built and appear in no slice.** *"No provider calls
at all"* is now false in the other direction — slice 6 and assertion 18 require a **provider call**
to be refused, and the fake is a provider; the precise claim is **no call leaves the machine and no
call reads a credential**. **`pipeline → domain` is not a drift edge** — the edge the whole *"no
stage touches the database"* argument rests on — and neither is `pipeline → providers`, assertion
22's subject. **D-034's edge cannot be expressed in `drift.mjs` at all**: both modules live inside
`packages/pipeline`, so their imports are relative and no specifier prefix matches, and *"or **write**
the epistemic fields"* is not an import question. Line 13's *"thirty-seven entries"* is stale.

**Gate 3.** Assertion 1 says **duration** where D-054 says **frame count, exactly** — I-17 exists to
stop trusting a header number. Assertion 11 greps `apps/worker` while Gate 3 puts the assembler in
`packages/pipeline`. Assertion 3 is scoped to prose; write `GATE_ORDER` as literal data. **Assertion
13 can never pass as the runtime path is drawn** — D-063 requires *both storyboards breaching $3.00
to create **no job row***, and storyboards exist only at L1, inside the worker, after the row.
**Seven modules the slices build have no file location**, including `packages/pipeline/src/split/`.
Eight assertions demanded by cited decisions are absent. Least-confident #2's I-17 argument is
self-defeating — an ffmpeg source whose duration and geometry **we pass on the command line** is
exactly *"our own assumption consistent with itself"*; the honest reason is that D-055's conform runs
over a real container, and the fake should emit at least one file that is **not** 9:16.

**Gate 4.** **No slice but 11 is independently provable** — slice 11 is *"the journey: every
assertion"*, the classic deferred-verification shape. **Slice 7 is proved by slices 8 and 10.**
**D-073 is missing entirely** — it puts `packages/pipeline/src/split/` in this package *specifically
so `reel-engine` stays provable without another feature*, and D-062's `shotCount` axis requires it.
**Slice 1 is a horizontal layer**, not a vertical slice.

### What the reviewer could not check

`.dependency-cruiser.cjs` (so the five-edge count is exact for the fast pre-check only), `_lib.mjs`,
`QUESTIONS.md`, `07-BUILD`, `SYSTEM.md`, the package manifests and the live `JOB_KINDS`, `BUDGET.md`,
and the L0–L6 documents beyond the two supplied.

## Session notes

**2026-09-12 — session 05c.** Written after the owner scoped the repo's current work to the reel
engine, its pipeline and its SDK, and asked for Gates 1–4 before the SDK question. Gates are
**written, not approved** — the three verified features in this repo were each approved by an
adversarial reviewer rather than by their author, and ritual 6 forbids an implementation file until
that happens. Found while writing Gate 2: **D-034 claims a `pnpm drift` rule that does not exist**;
slice 4 adds it.

**2026-09-12 — session 06.** Opened on the handoff's sequencing worry — that slices 4–8 build stage
and gate machinery an adopted harness would have supplied, so the build might be ordered ahead of
**C-11**, which decides its shape. **The worry did not survive reading C-11.** That section already
records that *"pi gives the shell; it never gives the core"*, that the Cut, the scheduler,
incremental render, gates and continuity *"exist in no surveyed harness"*, and that C-11 *"does not
block L5 and it is not due until Phase 2."* Gate 0, the plan score, L2, Gate 1, Gate 1S, L3 and
Gates 2–5 are ours under every outcome. **One type was the whole seam** — settled as **D-077**.

**Three defects found while settling it, none by a check** — the same way §5 of the handoff describes
finding the previous three:

1. **Gate 2's fake provider could not run the feature.** It listed MP4s, `WitnessObservation`s and
   receipts, and **not structured text responses** — yet L1 needs two storyboards before Gate 0 has
   anything to filter, and D-064's plan score needs the reconciler's answers. Hidden by the phrase
   *"no provider calls that cost money"*, which is true of an M3 call and irrelevant, because the
   binding constraint is the **key**, not the price. Fixed here; the gate now says **none at all**.
2. **Gate 3's `planReel` returned one manifest**, contradicting **D-061** outright. Corrected to two.
   **The exact shape is deliberately left open** — pair, array, or a `PlanFork` carrying the axis is
   slice 5's decision with the owner, not this session's.
3. **Structured calls had no receipt.** $0 is a cost, not an absence; a run that made four plan calls
   must say so. Slice 3 now requires it.

Gates remain **written and unapproved**. Nothing here approves them.

**Superseded within the same day.** The adversarial review below returned **CHANGES REQUIRED on all
four gates** and flipped this feature to `blocked-on-human`. It found that **D-077 — written in this
same session — contradicts D-006**, which had declared a `LanguageModelPort` for *text and vision*
nine days earlier, and that the fake provider **still** could not run the feature, for the same
reason the structured-call gap existed: capabilities enumerated from remembered stages rather than
from every call site that reads a credential. See **Q17**.
