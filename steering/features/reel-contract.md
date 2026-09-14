---
status: current
authority: plan
---

# reel-contract — how anything outside the engine asks it for a reel, and what it gets back

Status: blocked-on-human
Decisions: D-002, D-014, D-015, D-020, D-056, D-062, D-066, D-067, D-069, D-076, D-080, D-081, D-082, D-083, D-086, D-088, D-089, D-092, D-093, D-094, D-095
Gates: product CHANGES REQUIRED 2026-09-14 · architecture CHANGES REQUIRED 2026-09-14 · program-design CHANGES REQUIRED 2026-09-14 · slices CHANGES REQUIRED 2026-09-14

> **Created 2026-09-14 by D-093**, at the owner's request: the engine that calls us *"needs to know how
> to call us, and how we input, output"*. That caller is designed as the **Quartermaster**
> (`core-engine/15-VIDEO-SDK-INTEGRATION.md`, still `proposed`). This feature is the written agreement
> between it and the engine — **one engine**, whatever `reel-engine` and `reel-render` do inside.
>
> **Built in the engine repository** as `@cutroom/reel-contract` (D-094). Like the two engine features,
> this file is expected to move there once its gates are approved (D-089's reasoning; D-089 names only
> the other two).

## Gate 1 — Product (no technical language)

**The problem.** Two things are being built apart: the part of KnowScroll that decides which reels
should exist, and the engine that makes them. The first time they meet should not be the first time
either learns what the other expects.

**The visible outcome.** A written, checkable agreement that says, for anyone who wants a reel made:

- **what to hand over** — a finished, researched script with its sources and how sure we are of each
  claim, the look the reel should have, how much it may spend, and a name for the request so that
  asking twice does not make two reels;
- **how to ask** — you ask, and you are answered straight away with a ticket, because making a reel
  takes minutes and has to survive the machine restarting;
- **what you hear while it works** — numbered updates, so if you lose track you can pick up exactly
  where you left off;
- **what you get at the end** — the reel, with a record of anything that was made worse and what it
  cost; or a plain statement of which rule stopped it and at which step; or a refusal before anything
  was spent; or confirmation that you cancelled it;
- **how to ask what it would cost** without spending anything.

**Surfaces.** None. This is an agreement, not a screen.

**The one measure allowed.** Whether something that follows the agreement gets exactly what the
agreement promises — nothing missing, nothing extra — and whether something that breaks it is told so
plainly rather than getting a half-made reel.

**What must NOT happen.** The asker must never have to know how the engine is built inside. And it
must never receive a reel that looks finished but is not: a reel that could not be completed is
reported as not completed, with the reason.

## Gate 2 — Architecture

**Where it lives, and what may depend on it** (D-094).

| Package | Owns | May import |
|---|---|---|
| `@cutroom/reel-contract` | the caller-facing types, their schemas, the contract version, and a conformance test kit | nothing internal — `zod` only |
| `@cutroom/contracts` | the engine's internal shapes | `@cutroom/reel-contract` |
| engine packages | the implementation | `@cutroom/reel-contract` through `@cutroom/contracts` or directly |
| **callers** — the Quartermaster, `reel-script`, a seed-batch script | nothing of the engine's | **`@cutroom/reel-contract` and nothing else** |

**What crosses in, and why it is the whole script.** The caller hands over a **finished script** —
prose, claim references, sources, truth state — **not a topic**. Research is `reel-script`'s job
(**D-066**), on the KnowScroll side, and **D-067** is explicit that *"the full script crosses into the
engine"* with the epistemic layer inside it.

**This contradicts one line of the Quartermaster's design, and the ratified decision wins.**
`15-VIDEO-SDK-INTEGRATION.md` §1 says *"nothing epistemic enters the harness except as opaque
metadata"*. D-067, ratified later, puts the truth fields inside. That document is `proposed`; D-067
binds. When the Quartermaster is designed for real, that line changes, not this contract.

**The style contract crosses too** (D-069) — authored by `reel-script`, read by the engine — carried
with its id and version so every reel records which contract it was made against.

**How a call becomes work.** A run is the chain of job rows D-081 describes, and **the run's id is its
`correlation_id`**. The handle is a view over those rows, which is why it survives a restart (D-002).
Events are derived from job state changes, verdicts and recorded degradations, numbered per run.

**Cost, and the one thing this changes about "free estimates".** D-083 says the reel's cost is
estimated **from the winning plan**, after a free `reel.plan` job, and rejects estimating from the
brief by name. So **there is no separate instant estimate call**: a caller asks for a run that stops
after planning (`until: 'plan'`), which costs $0 and returns the real estimate. Only the generation pot
is involved (D-082); research spend is `reel-script`'s envelope (D-076).

**Refusal is an answer, not an error.** Over-budget, unsupported version, malformed input, and a
request for more than the engine can currently produce all come back as a **refused** result before
any spending stage starts. Recording a refusal for the owner is the **caller's** job — the engine
answers to nothing in the steering repository (D-089).

**Pictures and video are returned as paths under the configured artifact root** (D-086), never as
bytes. The video, when produced, is one progressive MP4 (D-056).

**Transport.** In-process only in version 1. The interface is written so the same shape can later be
served over a network without changing callers — not built, and not promised in version 1.

**Version 1 is Phase 1 only** (D-095): no lanes, tiers, deadline classes, epochs or prewarming.

**Env keys.** None. The contract reads nothing.

**Expected call path.**

```mermaid
sequenceDiagram
  Caller->>Engine: run({ contractVersion:1, requestId, script, style, options })
  Engine-->>Caller: RunHandle { runId }          (immediately)
  Caller->>Engine: handle.events(since?)
  Engine-->>Caller: run.accepted · stage.started(plan) · stage.finished(plan) · verdict · …
  Caller->>Engine: handle.result()
  Engine-->>Caller: completed | stopped(rule, step) | refused(reason) | cancelled
```

## Gate 3 — Program design

**File locations.**

- `packages/reel-contract/src/request.ts` — `ReelRequest`, `Script`, `StyleContractRef`, `RunOptions`.
- `packages/reel-contract/src/events.ts` — `EngineEvent`.
- `packages/reel-contract/src/result.ts` — `RunResult`, `StillRef`, `VideoRef`, `Degradation`.
- `packages/reel-contract/src/engine.ts` — the `ReelEngine` and `RunHandle` interfaces.
- `packages/reel-contract/src/version.ts` — `CONTRACT_VERSION` and the supported-version check.
- `packages/reel-contract/src/conformance/` — the test kit any implementation must pass. Its own entry
  point, so a caller that only wants the types never loads it.
- `packages/reel-contract/src/index.ts` — the public surface; everything above except `conformance/`.

**Signatures.**

```ts
// version.ts — D-095
export const CONTRACT_VERSION = 1 as const;

// request.ts
export type PlanVaryOn = 'shotCount' | 'order' | 'canonicalSubject' | 'angle';   // D-062, caller-facing
export interface Script {                       // D-066, D-067: the whole script, truth fields included
  prose: string;
  claimRefs: ClaimRef[];
  sources: SourceRef[];
  truthState: TruthState;
}
export interface StyleContractRef { id: string; version: number; text: string }  // D-069
export interface RunOptions {
  until?: 'plan' | 'stills' | 'video';          // default 'video'; 'plan' is the $0 estimate (D-083)
  budgetUsd?: number;                           // a ceiling at or below $3.00 (I-1, D-014)
  planVaryOn?: PlanVaryOn;                      // absent → the engine's default, shotCount (D-092)
}
export interface ReelRequest {
  contractVersion: typeof CONTRACT_VERSION;
  requestId: string;                            // same id twice → same run, one chain (D-081)
  script: Script;
  style: StyleContractRef;
  options?: RunOptions;
}

// engine.ts
export interface ReelEngine {
  run(req: ReelRequest, opts?: { signal?: AbortSignal }): Promise<RunHandle>;   // returns at once
}
export interface RunHandle {
  runId: string;                                // the chain's correlation_id (D-081)
  events(since?: number): AsyncIterable<EngineEvent>;
  result(): Promise<RunResult>;
  cancel(): Promise<void>;
}

// events.ts — numbered per run; resume with events(lastSeq)
type Base = { contractVersion: 1; runId: string; seq: number; at: string };
export type EngineEvent = Base & (
  | { type: 'run.accepted' }
  | { type: 'stage.started' | 'stage.finished'; stage: 'plan' | 'stills' | 'video' }
  | { type: 'verdict'; gate: string; outcome: 'accept' | 'fail'; shotId?: string }
  | { type: 'degraded'; shotId: string; reason: string }                         // I-4
  | { type: 'run.completed' | 'run.stopped' | 'run.refused' | 'run.cancelled' }
);

// result.ts
type Common = { contractVersion: 1; runId: string; requestId: string; costUsd: number };
export type RunResult = Common & (
  | { status: 'completed'; estimateUsd: number; stills?: StillRef[]; video?: VideoRef;
      degradations: Degradation[] }
  | { status: 'stopped'; rule: string; step: string; reason: string }
  | { status: 'refused'; reason: 'budget' | 'version' | 'invalid' | 'unsupported'; detail: string }
  | { status: 'cancelled' }
);
export interface StillRef { shotId: string; path: string }   // under the artifact root, D-086
export interface VideoRef { path: string }                    // one progressive MP4, D-056
```

**Checks, written before the code.** One journey, `reel-contract` (D-020), proven against a stand-in
implementation that lives in the tests — so this feature proves itself without either engine half.

1. `every schema requires contractVersion` — D-095.
2. `an unsupported contractVersion returns a refused result with reason 'version', and nothing throws` — D-095.
3. `no schema field is named lane, tier, deadlineClass, epoch or warm` — D-095.
4. `@cutroom/reel-contract depends on no other @cutroom package` — D-094, a boundary rule proven by `pnpm drift:prove`.
5. `a script missing claimRefs, sources or truthState is refused with reason 'invalid'` — D-067: the whole script crosses.
6. `an unknown planVaryOn is refused with reason 'invalid'; an absent one is accepted` — D-062, D-092.
7. `a budgetUsd above 3.00 is refused with reason 'invalid'` — I-1.
8. `run returns a handle before any stage finishes` — D-002.
9. `event seq strictly increases within a run, and events(n) yields exactly the events after n` — resume without gaps or repeats.
10. `the same requestId twice yields the same runId and one chain` — D-081.
11. `until 'plan' costs $0 and its estimate comes from the winning plan, not the brief` — D-083.
12. `a request whose estimate exceeds its ceiling is refused with reason 'budget' before the stills stage starts` — I-1, D-083.
13. `an engine that cannot produce the requested 'until' refuses with reason 'unsupported' rather than returning less` — Gate 1's "never a half-made reel".
14. `a stopped result names a rule and a step` — `reel-engine` Gate 1's promise.
15. `after cancel, no stage starts and the result is cancelled` — D-002's cancellation.
16. `costUsd on a completed result equals the sum of the run's receipts` — D-014.
17. `stills and video are returned as paths under the artifact root, never as bytes` — D-086.
18. `the conformance kit passes against the stand-in implementation` — the journey.

**The three least confident decisions.**

1. **No separate estimate call.** The Cutroom sketch says *"estimate is free, never spends, never
   queues"*. D-083 says an honest estimate needs the winning plan, which is a (free) job. Folding
   estimate into `until: 'plan'` obeys D-083 at the cost of the estimate queueing. If callers need an
   instant, rough bound, it becomes a separate call explicitly labelled as not admissible.
2. **Stage names are visible to callers** — `plan`, `stills`, `video`. Coarse on purpose, but still a
   little of the inside showing through. Chosen because a caller watching a minutes-long run needs to
   know roughly where it is.
3. **The conformance kit ships inside the contract package.** It keeps "what the contract promises"
   next to "how to check a promise is kept", and lets `reel-engine`, `reel-render` and any future
   network transport prove themselves against one suite. The cost is a test-only entry point in a
   package that is otherwise pure types.

## Gate 4 — Slices

- [ ] **Slice 1 — the package, the schemas, the version.** `@cutroom/reel-contract` created with its
      boundary rule; every schema; `CONTRACT_VERSION`; each schema refusing a fixture built to
      violate it. **Proves: 1, 2, 3, 4, 5, 6, 7.**
- [ ] **Slice 2 — ask, watch, receive.** The interfaces, a stand-in implementation in the tests, and a
      caller driving `run` → `events` → `result` on a happy path. **Proves: 8, 9, 16, 17.**
- [ ] **Slice 3 — the answers that are not a reel.** Budget refusal before spending, unsupported
      `until`, stopped-with-rule, and cancel. **Proves: 12, 13, 14, 15.**
- [ ] **Slice 4 — asking twice, and asking what it costs.** Duplicate `requestId`, and `until: 'plan'`
      as the $0 estimate. **Proves: 10, 11.**
- [ ] **Slice 5 — the conformance kit, and the journey.** The kit exported on its own entry point and
      run against the stand-in. **Proves: 18, and re-runs 1–17 through the kit.**

## Outcome

- [ ] A caller that follows the contract can ask for a reel, watch it, resume after losing track, and
      receive exactly the promised result — using `@cutroom/reel-contract` and nothing else
- [ ] Every way of not getting a reel is a typed answer, never an exception and never a partial reel
- [ ] `reel-engine` and `reel-render` can each prove they honour the contract by running one kit

## Evidence (newest first; appended by the journey, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**Blocking: I-14 against D-088.** I-14 keeps claims, sources and truth states out of the harness;
D-067 sent the full script into `reel-engine` on the grounds that `reel-engine` was not the harness;
D-088 and D-089 then moved `reel-engine` into the `@cutroom/*` repository the owner says becomes
Cutroom. Either the truth data stays in KnowScroll and only derived criteria plus opaque claim ids
cross — which supersedes D-067's placement of the epistemic layer — or I-14 is narrowed so that the
reel engine does not count as the harness. **The owner's call; the contract's input cannot be
written until it is made.** See *Gate review 1*.

**Consequences for `reel-engine`'s next fix pass, recorded so they are not rediscovered.**

- **`Script` and `PlanVaryOn` move here.** `reel-engine`'s Gate 3 puts the script handover in
  `@cutroom/contracts` and `PlanVaryOn` in `cinematic.ts`. Both are caller-facing — the caller hands
  over the script and D-062 says *the brief* declares the axis — so they belong to this package, and
  the engine imports them. D-092's *default* stays engine-side.
- **`reel-engine`'s check 28** asked which repository's `QUESTIONS.md` a refused reel writes to. This
  contract answers it: the engine returns a refusal, and **recording it is the caller's job**.
- **`reel-engine`'s runtime diagram** starts with `POST /reels`. It should start with a `ReelRequest`
  through this interface, with the API as one caller among several.

## Gate review 1 — 2026-09-14, adversarial reviewer, evidence pack only

**Verdict: CHANGES REQUIRED on all four gates. Bar (a) fires; (b) and (c) do not.** The feature is
`blocked-on-human` on one question only the owner can answer (below). Every bar-(a) instance was
verified against `DECISIONS.md` before being recorded.

**The finding that changes the feature's shape, and corrects something told to the owner.** Gate 2
claimed that ratified D-067 overrules the Quartermaster design's line *"nothing epistemic enters the
harness"*, and the owner was told that line was out of date. **Both claims were wrong.** That line
restates **I-14**, a ratified invariant — *"Claims, sources, truth states and exposure stay in
KnowScroll, reaching the harness only as opaque metadata"*. And **D-067 does not overrule it; D-067
relies on it:** *"I-14 is about the harness, and the harness is parked … A full script reaching
`reel-engine` does not cross I-14's line."*

**But D-067's reason no longer holds, and nobody noticed.** When D-067 was written, `reel-engine` lived
in KnowScroll, so a script reaching it stayed inside KnowScroll. **D-088 and D-089 then moved the
engine into its own repository, whose packages are `@cutroom/*`, and the owner has said it becomes part
of Cutroom.** A full script with claims, sources and truth states entering that repository is exactly
what I-14 forbids. **Two ratified positions now point in opposite directions**, and a contract cannot
be written until one gives way. See *Pending human decisions*.

**Bar (a), verified.**

1. **D-014** — *"Exceeding any cap stops the job and writes a question to `QUESTIONS.md`."* Gate 2 moved
   that duty to the caller and cited D-089, which is about where features are tracked, not what happens
   at runtime. A duty cannot move without a superseding decision.
2. **D-074** — *"Every claim carries its own `truthState`"* and the reel's is computed by code.
   `Script.truthState` as one caller-supplied field is the option D-074 rejects.
3. **D-068** — per-reel `mustNotShow` additions are *"supplied by `reel-script` alongside the script"*.
   `ReelRequest` has no field for them, and callers may import nothing else.
4. **D-094** — the package holds *"only"* types, schemas and the version; Gate 3 adds a conformance kit.
5. **D-095** — *"Every schema … has a required `contractVersion`"*; nested schemas such as `Script`,
   `StyleContractRef` and `StillRef` do not.

**The run model cannot be delivered as written.** A refusal before any job row has no
`correlation_id` to serve as `runId`. `events(since)` promises stable, replayable numbering, but D-002's
job row is updated in place and no event log exists anywhere. There is no way to re-attach to a run
after a restart except resending the whole request. And "in-process only" cannot coexist with "callers
import the contract and nothing else" — a package of interfaces cannot hand anyone a working engine.

**Also:** `ClaimRef`, `SourceRef`, `TruthState` and `Degradation` are used and never defined; `video?`
optional on a completed video run permits the half-made reel Gate 1 forbids; a budget refusal drops the
estimate figure; `requestId` idempotency cites D-081, which says nothing about request ids, and has no
column to live in; $3.00 is hardcoded while D-014 keeps caps in `BUDGET.md`; `admit()` takes no caller
ceiling; a mid-chain cap breach happens after spending, which "refused before spending" cannot
describe; checks 2, 5, 6 and 7 need `run()`, which arrives a slice later; check 16 against a stand-in
tests itself; and four checks cannot run through a kit that sees only the contract surface.

**Confirmed independently by the experiment the same day:** `@cutroom/contracts` importing
`@cutroom/reel-contract` trips `contracts-are-a-leaf`, and no rule enforces D-094's direction.

## Session notes

**2026-09-14.** Written after four reviews of `reel-engine` showed the caller-facing surface missing
entirely, and after the owner chose its placement (D-094) and scope (D-095). The decisions whose words
this file quotes — D-014, D-056, D-062, D-066, D-067, D-081, D-083 — were re-read from
`DECISIONS.md` before it was written; the others are cited for what they decide, not quoted. Gates are
**written, not approved**.
