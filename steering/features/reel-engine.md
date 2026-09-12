---
status: current
authority: plan
---

# reel-engine — a reel is made end to end, through every gate, for $0

Status: planned
Decisions: D-001, D-002, D-005, D-006, D-007, D-008, D-014, D-015, D-023…D-072, D-077 (scope: D-060)
Gates: product pending · architecture pending · program-design pending · slices pending

> The design is finished — `docs/founding/reel-creation-engine/` specifies L0→L6 and
> `steering/DECISIONS.md` binds it in thirty-seven entries. **Nothing of it exists as code.**
> This feature builds the runtime those decisions describe and runs a whole reel through it
> **against a fake provider**, so every stage, every gate, every failure ladder and the assembly
> are executed before one cent is spent.
>
> **The paid path is a separate, later feature.** It is gated on Q9 and on this one's proof.
> Scope note: the owner scoped this repo's current work to the reel creation engine, its pipeline
> and its SDK on 2026-09-12 — see D-060, which narrows D-017's ordering to allow it.

## Gate 1 — Product (no technical language)

**The problem, in the owner's words.** "I have decided everything about how a reel gets made and
none of it runs. I cannot tell whether the rules I wrote are rules a machine can actually follow,
and the only way I have been offered to find out is to start paying for clips."

**The visible outcome.** The owner asks for a reel about something. A little later there is a
finished vertical video file, about forty seconds long, with narration and captions burned in and a
sources card at the end. Alongside it is a plain record of how it was made: what each shot was meant
to show, which checks it passed, which ones it failed and what happened next, what was made worse on
purpose and why, and what it cost. **On this feature the cost is always zero**, because nothing real
is generated — the pictures are stand-ins. What is being tested is not the pictures. It is whether
the rules run.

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

**A drift rule this feature must add, because a decision already claims it.** **D-034's**
`Confirmed-by` requires *"a `pnpm drift` rule that the planning layer's module cannot import or
write the epistemic fields"*. **That edge does not exist in `scripts/drift.mjs`.** The five edges
there are the web/api/providers/pipeline ones. A decision that claims an enforcement mechanism it
does not have is a wish, in the decision file's own words — this feature adds the edge.

**Job kinds.** One added to D-002's closed vocabulary: `reel.generate`. It carries the brief, the
join mode (D-036), and the budget ceiling it was admitted under. Sub-stages are **not** separate
jobs in Phase 1 — D-015 generates offline in batches, so a reel is one unit of work with one cost
ceiling, and splitting it would put the per-reel cap (I-1) across job boundaries where nothing can
enforce it.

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

**One port for every structured model call, and it is written before the harness is chosen**
(**D-077**). `StructuredCall` — prompt and schema in, a validated object of that schema out — is
declared once in `packages/contracts` and **injected** into every stage that needs a model to answer
in a shape. `planReel(brief, call: StructuredCall)` below is the rule, not an example: **no stage
constructs a model client and no stage names a provider.** This is D-006's one-port-for-vision move
applied to the language model, and it is the only place in this feature the **C-11** harness question
touches. It is settled here deliberately: C-11 records that *"pi gives the shell; it never gives the
core"* and that it *"does not block L5 and it is not due until Phase 2"*, so whichever harness wins
arrives as an adapter inside `packages/providers`. D-077 records the cost accepted — pi has no
first-class schema output, so under pi the adapter is the inferred `submit_result` workaround, and
nobody has measured it.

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
- `packages/contracts/src/call.ts` — **`StructuredCall`, declared exactly once** (D-077). Its own
  file rather than a line in `reel.ts`, because D-077's confirmation counts declarations across live
  source and a one-file rule is the cheapest thing to assert. It names no provider and imports no
  client; it is a function type.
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

// packages/contracts/src/call.ts — the one port, D-077. Declared here and nowhere else.
export type StructuredCall = <T>(prompt: string, schema: z.ZodType<T>) => Promise<T>;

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
export function admit(estimateUsd: number, now: Date): AdmitResult;  // I-1, pre-flight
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
      **Also `StructuredCall` in `packages/contracts/src/call.ts` (D-077)** — the one port every
      structured model call passes through, written here so slices 5, 6 and 7 are not waiting on
      C-11, which is not due until Phase 2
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
- [ ] Slice 8 — L3, Gates 2–5, the take ladder and the still-hold
- [ ] Slice 9 — narration per shot and captions from word timings (D-057)
- [ ] Slice 10 — L5 assembly in one pass, the conform, the render manifest, Gates 7 and 8
- [ ] Slice 11 — the journey: every assertion, run with every provider key unset

**Six assertions added to Gate 3's list by D-061…D-072**, and they belong with the fourteen there:

15. `exactly two storyboards exist and exactly one is selected` — D-061.
16. `no receipt of any kind references the unselected storyboard` — I-20; the fork closed at L1.
17. `Gate 0 imports no provider and no model client` — D-063, a grep over live source.
18. `a provider call missing the negative audio block is refused, not flagged` — D-071, and the same
    for a t2v call without `aspect_ratio: 9:16`.
19. `no schema type or field is named beat or beats` — D-070.
20. `both compilers include the style contract in every outgoing prompt` — D-069.

**Two assertions added by D-077**, which is also what closed Gate 2's fake-provider gap:

21. `StructuredCall is declared in exactly one file` — D-077, a count over live source. More than one
    declaration means the port has been forked, which is how a seam stops being a seam.
22. `no file under packages/pipeline/src imports a provider or a model client` — D-077, the import
    graph, widening assertion 4's `rank.ts` check to the whole package. This is the assertion that
    catches a stage constructing its own client, which assertion 14 would only catch by failing
    obscurely at runtime with a missing key.

## Outcome

- [ ] A whole reel is produced end to end against the fake provider, and the ledger says $0.00
- [ ] Every verdict carries coverage, and every degradation is queryable in words
- [ ] Each failure ladder lands at the step the design names, and the receipts prove nothing
      downstream was attempted
- [ ] The assembler is a pure function of its render manifest
- [ ] The run passes on a machine with no provider credentials at all — **including no language
      model key**, because every structured call goes through one faked port (D-077)

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**None blocking.** **Q9** (the real fal video rate) gates the *paid* feature that follows this one,
not this one — everything here runs for $0 by construction. **M-1, M-2, O-4 and M-7** are
measurements this feature makes *reachable*: once the fake path runs, swapping one provider
configuration is what turns them from questions into numbers.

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
