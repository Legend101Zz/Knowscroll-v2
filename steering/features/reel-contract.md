---
status: current
authority: plan
---

# reel-contract — how anything outside the engine asks it for a reel, and what it gets back

Status: planned
Decisions: I-4, I-14, D-015, D-020, D-056, D-062, D-069, D-086, D-093, D-094, D-095, D-096, D-098, D-099, D-100, D-101, D-102, D-105, D-106
Named only as work handed to the engine features, not relied on here: D-034, D-054, D-059, D-063, D-073, D-082, D-085, D-097, D-103, D-104
Gates: product REVISED 2026-09-14, awaiting 4th review · architecture REVISED 2026-09-14, awaiting 4th review · program-design REVISED 2026-09-14, awaiting 4th review · slices REVISED 2026-09-14, awaiting 4th review

> **Created 2026-09-14 by D-093**, at the owner's request: the engine that calls us *"needs to know how
> to call us, and how we input, output"*. That caller is designed as the **Quartermaster**
> (`core-engine/15-VIDEO-SDK-INTEGRATION.md`, still `proposed`). This feature is the written agreement
> between it and the engine — **one engine**, whatever `reel-engine` and `reel-render` do inside.
>
> **Built in the engine repository** as `@cutroom/reel-contract` (D-094), and served by the engine
> running as its own service (D-098). The engine receives criteria and claim labels, never evidence
> (D-096), and returns the video without a sources card (D-101). This file is reviewed here and moves to
> the engine repository once approved (D-105).

## Gate 1 — Product (no technical language)

**The problem.** Two things are being built apart: the part of KnowScroll that decides which reels should
exist, and the engine that makes them. The first time they meet should not be the first time either learns
what the other expects.

**What this is, and what it is not.** A description of the engine **as seen from outside** — what to send,
how and when to ask, and everything that can come back. It says **nothing about how the engine reaches its
answers**; that is the engine's own business, written in the engine's own plans. Anything that uses the
engine — the orchestrator first — should be able to work from this alone.

**The visible outcome.** A written, checkable agreement that says:

- **what to hand over** — the words the reel will say, sentence by sentence, each marked with labels for the
  claims it rests on, and which claims are the main ones; what each shot must show and must never show,
  already worked out; which place the reel belongs to and the look it should have; the most this reel may
  spend; and a name for the request, so that asking twice does not make two reels;
- **what must never be handed over** — where the claims came from and how sure anyone is of them. The engine
  gets labels, not evidence. Anything extra is turned away, not quietly ignored;
- **how to ask** — send the request, and hear at once either that it was taken, with a ticket, or why it was
  turned down;
- **what to ask while it works** — numbered updates, available at any time, so if you lose track or either
  side restarts, you carry on from the last number you saw;
- **what you get at the end** — the video, with its narration and captions; or which rule stopped it and at
  which step; or that it would cost too much, with the figures; or that you cancelled it. **The engine never
  sends where the claims came from — showing that to a viewer is KnowScroll's job**;
- **how it was made** — for every picture, which checks it passed or failed and what was made worse,
  available afterwards;
- **what it would cost** — ask for a plan only. That makes no pictures and no video and costs nothing to
  generate, and gives the planned cost. The real reel can cost more if making it needs extra attempts, but it
  never goes past the limit you gave: if it would, it stops and tells you, with the figures.

**Surfaces.** None. An agreement between programs.

**The one measure allowed.** Whether something that follows the agreement gets exactly what it promises —
nothing missing, nothing extra — and whether something that breaks it is told so plainly.

**What must NOT happen.** The caller must never need to know how the engine works inside. It must never
receive a reel that looks finished but is not. And it must never be able to hand the engine the evidence
behind a claim.

## Gate 2 — Architecture

**Scope** (D-093, confirmed by the owner on 2026-09-14: a caller only needs the details of the API — how to
call it, what to call when, and what comes back). This gate describes the engine's outside only. Engine-internal
behaviour behind each answer — how plans are filtered, where a budget limit is read from, what the engine
records for itself — is `reel-engine`'s and `reel-render`'s, and is listed at the end as work handed to them.

**How to reach it** (D-098). The engine is a service on **the same machine**, reached over **HTTP** with
**JSON** bodies; money is **integer cents**; routes carry the version in the path (`/v1`). *Version 1 assumes
the loopback address and no authentication.*

**The package** (D-094, D-099). `@cutroom/reel-contract` holds the message types, their schemas, the route
table as types, and `CONTRACT_VERSION`. It depends on **`zod` only** and imports no other `@cutroom/*` package,
so a caller that installs it gets nothing else of the engine. **A caller depends on this package and on no
other engine package.**

**Versions** (D-095, D-106). Every top-level message **and every event** carries `contractVersion`. A request
with a version the engine does not support is refused. Version 1 carries Phase 1's fields only.

**What to send** (D-096, D-102, D-062, D-069).

- the narration as **sentences**, each referencing claims **by opaque id string**;
- a **claim list** naming each id **once**, with its role, `main` or `supporting`;
- **`mustShow` and `mustNotShow`**, already computed, with the depiction-policy version they were computed
  against;
- the **world id** and the **style contract** (id, version, text);
- **options**: `until` — `plan`, `stills` or `video`; **`budgetCents`, required** — the most this run may
  spend (D-100); and optionally `planVaryOn`, one of `shotCount`, `order`, `canonicalSubject`, `angle`,
  which the engine chooses itself when absent.

**What must not be sent** (D-096, I-14). Sources, claim text, truth states, exposure. **Every schema is
strict**: a body containing any field the contract does not define is refused, never silently stripped.

**Routes and when to call them.**

| When | Call | Success | Failure |
|---|---|---|---|
| to start | `POST /v1/runs` | `202` `SubmitResponse` accepted | `409` refused — conflict · `422` refused — version, invalid, unsupported |
| to find a run again by your own name | `GET /v1/runs?requestId=` | `200` `RunStatus` | `404` `ErrorResponse` |
| to check where it is | `GET /v1/runs/:runId` | `200` `RunStatus` | `404` `ErrorResponse` |
| to follow it | `GET /v1/runs/:runId/events?since=n` | `200` `EventsPage` | `404` unknown run · `400` bad `since` — `ErrorResponse` |
| when events say it has finished | `GET /v1/runs/:runId/result` | `200` `RunResult` | `404` `ErrorResponse`; `409` `RunStatus` if not finished |
| for the record of how it was made | `GET /v1/runs/:runId/record` | `200` `RunRecord` | `404` `ErrorResponse` |
| to stop it | `POST /v1/runs/:runId/cancel` | `200` `RunStatus` — a finished run returns its finished status | `404` `ErrorResponse` |

**Rules a caller can rely on.**

- **Taken or refused at once.** A refused request creates no run and has no `runId`. A malformed body may have
  no `requestId` either, and the refusal says so.
- **Asking twice.** The same `requestId` with the same content — compared as JSON values, so key order and
  spacing do not matter, while strings are compared exactly as sent — returns the same run with
  `replayed: true`. The same `requestId` with different content is refused as a conflict. **An estimate
  (`until: 'plan'`) and a real run are different requests**, with different ids.
- **Following a run.** Events are numbered from 1 per run and never renumbered; `since=n` returns exactly the
  events after `n`. The last event says the run has finished. A run and its events survive either side
  restarting.
- **Budget answers** (D-100). A run whose planned cost is over its limit **finishes as refused for budget**,
  before any picture is made, carrying which limit applied, the estimate and the limit. A run that would pass
  its limit while being made **finishes as stopped for budget**, carrying the same plus what was spent.
  **A plan-only request is never refused for budget** — it spends nothing on generation and simply reports
  the estimate; the caller decides.
- **The estimate.** It is the planned cost. The same request content, with nothing reconfigured on the engine
  in between, plans the same way (D-062). The real run can cost more through extra attempts, and never past
  `budgetCents`.
- **What comes back.** Pictures and the video are **absolute file paths on the engine's machine** (D-086),
  never bytes; the video is one progressive MP4 (D-056) with narration and captions, and **no sources card**
  (D-101). **Version 1 promises nothing about how long files stay** — a caller that needs a file afterwards
  copies it.
- **The record.** For every picture, each check with its outcome — `accept`, `accept_with_label` or `fail`
  (I-4) — and the ids of the observation and reconciliation behind it, so KnowScroll can trace every picture
  as D-015 requires; and every degradation.

**Where this is proven** (D-105). A journey in the engine repository, against a stand-in service; this file
moves there once approved.

**Expected call path.**

```mermaid
sequenceDiagram
  Caller->>Engine: POST /v1/runs { contractVersion, requestId, worldId, narration, claims, criteria, style, options }
  Engine-->>Caller: 202 accepted { runId }   or   409/422 refused { reason, detail }
  loop until the last event says finished
    Caller->>Engine: GET /v1/runs/:runId/events?since=n
    Engine-->>Caller: EventsPage
  end
  Caller->>Engine: GET /v1/runs/:runId/result
  Engine-->>Caller: completed | refused(budget) | stopped(budget | rule) | cancelled
  Caller->>Engine: GET /v1/runs/:runId/record
```

## Gate 3 — Program design

**File locations**, in the engine repository.

- `packages/reel-contract/src/version.ts` — `CONTRACT_VERSION`.
- `packages/reel-contract/src/request.ts` — `SubmitRequest` and what it contains.
- `packages/reel-contract/src/responses.ts` — `SubmitResponse`, `RunStatus`, `EventsPage`, `RunResult`.
- `packages/reel-contract/src/events.ts` — `RunEvent`.
- `packages/reel-contract/src/record.ts` — `RunRecord`.
- `packages/reel-contract/src/errors.ts` — `ErrorResponse`.
- `packages/reel-contract/src/routes.ts` — the route table, as types.
- `packages/reel-contract/src/index.ts` — the public surface.
- **Tests and the stand-in service live in the engine repository's `tests/`**, not in the package (D-094).

**Signatures.**

```ts
export const CONTRACT_VERSION = 1 as const;
type V = { contractVersion: typeof CONTRACT_VERSION };           // messages and events (D-106)

// request.ts — all schemas .strict()
export type ClaimId = string;
export interface ClaimRef { id: ClaimId; role: 'main' | 'supporting' }                 // D-102
export type PlanVaryOn = 'shotCount' | 'order' | 'canonicalSubject' | 'angle';          // D-062
export interface NarrationSentence { text: string; claimIds: ClaimId[] }
export interface Criterion { id: string; text: string; claimId?: ClaimId }
export interface Criteria { mustShow: Criterion[]; mustNotShow: Criterion[]; depictionPolicyVersion: string }
export interface StyleContract { id: string; version: number; text: string }
export interface RunOptions { until: 'plan' | 'stills' | 'video'; budgetCents: number; planVaryOn?: PlanVaryOn }
export interface SubmitRequest extends V {
  requestId: string; worldId: string;
  narration: NarrationSentence[]; claims: ClaimRef[];
  criteria: Criteria; style: StyleContract; options: RunOptions;
}

// responses.ts
export type SubmitResponse = V & (
  | { outcome: 'accepted'; requestId: string; runId: string; replayed: boolean }
  | { outcome: 'refused'; requestId?: string; reason: 'version' | 'invalid' | 'conflict' | 'unsupported'; detail: string }
);
export type RunStatus  = V & { runId: string; requestId: string; state: 'running' | 'finished'; lastSeq: number };
export type EventsPage = V & { runId: string; events: RunEvent[]; nextSince: number };

export interface StillRef { shotId: string; path: string }       // absolute, on the engine's machine
export interface VideoRef { path: string }
export interface Degradation { shotId: string; reason: string }
type BudgetFigures = { limit: 'reel' | 'ceiling'; estimateCents: number; limitCents: number };

type Finished = V & { runId: string; requestId: string; costCents: number };
export type RunResult = Finished & (
  | { status: 'completed'; until: 'plan';   estimateCents: number }
  | { status: 'completed'; until: 'stills'; estimateCents: number; stills: StillRef[]; degradations: Degradation[] }
  | { status: 'completed'; until: 'video';  estimateCents: number; stills: StillRef[]; video: VideoRef; degradations: Degradation[] }
  | ({ status: 'refused'; reason: 'budget' } & BudgetFigures)
  | ({ status: 'stopped'; reason: 'budget'; spentCents: number } & BudgetFigures)
  | { status: 'stopped'; reason: 'rule'; rule: string; step: string; detail: string }
  | { status: 'cancelled' }
);

// events.ts — each event carries its own version (D-106)
export type RunEvent = V & { runId: string; seq: number; at: string } & (
  | { type: 'run.accepted' }
  | { type: 'stage.started' | 'stage.finished'; stage: 'plan' | 'stills' | 'video' }
  | { type: 'verdict'; gate: string; outcome: 'accept' | 'accept_with_label' | 'fail'; shotId?: string }
  | { type: 'degraded'; shotId: string; reason: string }
  | { type: 'run.finished'; status: RunResult['status'] }
);

// record.ts
export type RunRecord = V & {
  runId: string;
  verdicts: Array<{ gate: string; step?: string; shotId?: string; outcome: 'accept' | 'accept_with_label' | 'fail';
                    observationId?: string; reconciliationId?: string }>;
  degradations: Degradation[];
};

// errors.ts
export type ErrorResponse = V & { error: 'not-found' | 'invalid'; detail: string };
```

**Checks, written before the code.** One journey, `reel-contract` (D-020, D-105). They come in two kinds, and
say which:

- **Shape checks** examine the schemas and the package themselves. They run anywhere and need no service.
- **Behaviour checks** drive a **stand-in service** that honours the contract and can be told to produce each
  outcome — a refusal, a stop, a restart. **They prove the contract is complete and consistent, not that the
  real engine keeps it.** Whether the real engine keeps it is `reel-engine`'s and `reel-render`'s to prove.

*Shape — run anywhere*

1. `every top-level message schema and the event schema require contractVersion; no other nested schema declares one` — D-106.
2. `every message round-trips through JSON.stringify and JSON.parse unchanged` — D-098.
3. `no field is named lane, tier, deadlineClass, epoch or warm` — D-095.
4. `no field is named source, sources, truthState, claimText, exposure or endCard` — D-096, D-101.
5. `every schema rejects a field it does not define, such as sources` — strictness at the schema.
6. `the request schema rejects a sentence referencing an id missing from the claim list, and a claim id listed twice` — D-102.
7. `the request schema rejects an unknown planVaryOn, and planVaryOn 'order' with no main claim; it accepts planVaryOn absent` — D-062, D-102.
8. `the request schema rejects a missing budgetCents` — D-100.
9. `the package's only runtime dependency is zod` — D-094.
10. `@cutroom/reel-contract imports no other @cutroom package`, proven by a `drift:prove` case that imports **by package name** — D-094. **Blocked until the engine repository's resolver can see package-name imports; no other check waits on it.**

*Behaviour — against the stand-in*

11. `a submit with an unsupported contractVersion is refused 422 'version' with no runId`.
12. `a malformed submit is refused 422 'invalid', with or without a requestId; a body carrying sources is refused, not stripped`.
13. `the same requestId and the same content in a different key order returns the same runId with replayed true; different content is refused 409 'conflict'`.
14. `a submit for an until the service cannot produce is refused 422 'unsupported'`.
15. `an accepted submit returns 202 before any stage finishes`.
16. `unknown runId or requestId on every route returns 404 ErrorResponse`.
17. `events are numbered from 1 and never renumbered; since=n returns exactly the events after n; a non-numeric since returns 400`.
18. `every event in a page carries contractVersion, and a page containing an event with a different version is refused` — D-106.
19. `result before the run finishes returns 409 with RunStatus; after, a RunResult whose fields match its until`.
20. `stills and video are absolute paths, never bytes, and a video result has no end-card field` — D-101.
21. `record returns each picture's verdicts with outcome and observation and reconciliation ids` — D-015, I-4.
22. `a plan-only request completes with an estimate and is never refused for budget, even above budgetCents`.
23. `a run refused for budget finishes with limit, estimateCents and limitCents, and no stills stage event` — D-100.
24. `a run stopped for budget finishes with limit, estimateCents, limitCents and spentCents` — D-100.
25. `a rule stop names the rule and the step`.
26. `cancel stops further stages and finishes as cancelled; cancelling a finished run returns 200 with its finished status`.
27. `after the stand-in restarts, the run is found by requestId and events resume after the last seen number without gaps or repeats`.

**The three least confident decisions.**

1. **Events are fetched by asking, not pushed.** It survives a restart on either side with no extra machinery.
   *Rejected:* a live stream now — version 2 can add one without breaking a caller that asks.
2. **Criterion text crosses as plain text.** It is an instruction, not evidence, but a careless one can restate
   a claim, and no schema can tell. *Rejected:* criteria as ids only — nothing could plan a shot from an id.
3. **No promise about how long files stay.** Honest for version 1, and it pushes copying onto callers.
   *Rejected:* a retention period — nothing yet decides one, and a promise nothing enforces is not a contract.

## Gate 4 — Slices

- [ ] **Slice 1 — the package and its schemas.** `@cutroom/reel-contract`, strict schemas, route types,
      version. **Proves: 1–9, and 10 once the engine repository's resolver fix has landed.**
- [ ] **Slice 2 — ask, and be answered at once.** A stand-in service in `tests/` with durable storage from the
      start, answering submit and the lookup routes. **Proves: 11, 12, 13, 14, 15, 16.**
- [ ] **Slice 3 — follow and receive.** Events, status, result and record for a completed run of each
      `until`. **Proves: 17, 18, 19, 20, 21.**
- [ ] **Slice 4 — the answers that are not a reel.** Plan-only estimates, budget refusal and stop, rule stop,
      cancel — each outcome forced through the stand-in. **Proves: 22, 23, 24, 25, 26.**
- [ ] **Slice 5 — restart, and the journey.** Stop and restart the stand-in on the same storage, then run every
      check. **Proves: 27, and re-runs 1–26.**

## Outcome

- [ ] Anything using the engine can work from this contract alone: what to send, when to call what, and every
      possible answer
- [ ] Every way of not getting a reel is a typed answer, never a crash and never a partial reel
- [ ] Nothing a caller can send lets the engine see the evidence behind a claim

## Evidence (newest first; appended by the journey, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**None blocking.** The owner confirmed on 2026-09-14 that the contract covers only what a caller needs, which
is D-093's definition. D-106 corrected D-104.

**Prerequisite owned by the engine repository:** the resolver setting that lets its boundary rules see
package-name imports. Check 10 waits on it.

**Q19** (how a viewer sees sources) is open and not touched: this contract promises no sources.

**Handed to `reel-engine` and `reel-render` — engine behaviour behind this contract's answers, removed from
this file on purpose:**

- **Proving the real engine keeps the contract.** Behaviour checks here run against a stand-in; the engine
  features prove their own implementation, including the answers above.
- **Budget internals** (D-100): the per-reel cap read from `steering/BUDGET.md` through `steering-ref`; which
  questions file a refusal or a stop writes to (D-097, D-100); how Gate 0's $3.00 threshold (D-063) relates to
  that cap so a `limit: 'reel'` refusal is reachable; D-100's own literal "$3.00"; D-082's admission moving to
  the orchestrator.
- **Storage behind the rules above**: runs with their request ids and content comparison; an append-only event
  record per run; keeping files at the paths returned.
- **The estimate's reproducibility** (D-062) — proven against the real planner, not a stand-in.
- **Boundary rules inside the engine**: amending `contracts-are-a-leaf` so `@cutroom/contracts` may import the
  contract (D-099); D-103 retired D-085 but not D-034's drift test, which is binding again — the engine
  repository's `plan-no-epistemic` rule should be re-examined against it, not deleted on this file's say-so.
- **Sentences arrive already split**; how D-073's splitter tests read now that it groups given sentences.
- **The epistemic slice leaving the engine** (D-096), the style contract recorded as received, the world id
  recorded, and no `depiction_policy` table.
- **No end card** (D-101) — D-054's frame count and D-059's manifest, both `reel-render`'s.

**Handed to `reel-script`, on the KnowScroll side:** producing sentences, claim roles and criteria (D-096,
D-102).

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

## Gate review 2 — 2026-09-14, second pass

**Verdict: CHANGES REQUIRED on all four gates. Bar (a) fires; (b) and (c) do not.** Most first-review
findings were verified genuinely fixed — D-074, D-068, undefined types, the optional video, refusals
with no run, re-attaching, in-process versus import, slice ordering. The new findings are mostly
**consequences of D-096 and D-098 that nobody traced**, and one contradiction between two decisions
written the same day. The four below were verified against `DECISIONS.md`.

1. **D-094 and D-098 contradict each other.** D-094: *"A caller such as the Quartermaster depends on
   this package"*. D-098's `Confirmed-by`: *"No `@cutroom/*` package is a dependency of any package in
   the KnowScroll repository."* D-098 was written hours after D-094 without re-reading it, and carries
   no `Supersedes`. And D-098's *"validated by schema at both ends"* needs the schema on the KnowScroll
   side, which one of the two forbids.
2. **D-096 left duties behind that need what it keeps out.** **D-008**: *"Captions and the sources end
   card are burned by ffmpeg from the app's own text"* — the engine no longer receives source text, so
   the end card silently disappears. **D-076**: *"D-014's $40 seed total and $10/day still bind
   everything together"*, research included — research stays in KnowScroll, so the engine cannot compute
   the day or seed caps the contract promises to report. **D-015**: *"every `reel_asset` in the seed
   library resolves to a `witness_observation` and an `encounter_reconciliation` row"* — those rows now
   live in the engine and no route reaches them. And **D-062's `order` axis**, *"chronological against
   claim-first"*, needs to know which claim leads, which opaque ids alone do not say.
3. **`PlanVaryOn` has nowhere legal to live.** The contract moves it into `reel-contract` and forbids
   `contracts` importing that package; D-092 puts the default in `contracts/src/cinematic.ts`; D-094's
   `Confirmed-by` bans declaring caller types in `contracts`. The alternative — amending
   `contracts-are-a-leaf` so `contracts` may import the contract — was never weighed.
4. **D-097 and D-014, again.** D-097 says the engine *"refuses **or stops**"* and returns *"estimate,
   ceiling, which cap"*; `stopped` carries none of them. D-014 says *"Caps live in
   `steering/BUDGET.md`"*; the contract moved them into engine configuration and called that D-014.

**Also:** Gate 1's *"the real figure, not a guess"* has no mechanism — an estimate is its own run and
the real run re-plans; a refused `SubmitResponse` requires a `requestId` a malformed body may not have;
a verdict is `accept | fail` while I-4 has `accept_with_label`; unknown fields are silently stripped by
default, so a body carrying `sources` would be accepted; the body hash is unspecified (key order alone
causes false conflicts); unknown `runId`, bad `since` and cancel-after-finish have no typed answer;
**checks 9–22 prove a stand-in, and nothing requires the same suite against the real service**; D-095
was satisfied by redefining "schema" inside a gate rather than by a recorded clarification; D-085's
`Confirmed-by` stays binding and can no longer be met; D-095's reasoning still rests on D-067.

**The pattern, stated once.** Every new decision today solved the question in front of it and was not
re-read against the decisions written just before it. D-077 against D-006 this morning; D-094 against
D-098 this afternoon.

## Gate review 3 — 2026-09-14, third pass

**Verdict: CHANGES REQUIRED on all four. Bar (a) fires; (b) and (c) do not.** This pass mostly
**confirmed fixes**: D-067/I-14, D-074, D-068, the conformance kit's placement, undefined types, the
optional video, refusals without a run, the event log, re-attaching, D-094 against D-098, the end card
(traced two steps — none remains outside superseded text), the day and seed caps, D-015's rows, the
`order` axis, `PlanVaryOn`'s home, `accept_with_label`, strict schemas and the body hash are all
recorded as genuinely fixed.

**Bar (a), what remains — verified where marked.**

1. **D-104 contradicts D-095 and itself** (verified). D-095: *"Every input, event and result carries
   `contractVersion`"*. D-104 says nested objects *"do not carry their own"* and, one sentence later,
   that *"an event inside a page carries the page's version"*. The gate followed the first half and gave
   events no version. Under strict schemas, check 1's mismatch clause cannot fail on its own.
2. **The per-reel cap is still written in two places.** The contract says the cap is read from
   `BUDGET.md`, then restates D-063's literal $3.00 for Gate 0. With both at $3.00, a winner can never
   exceed the cap, so `refused` for `limit: 'reel'` is unreachable; the real cap event — both storyboards
   over $3.00 — maps to no result. D-100's cap-refusal question test has no typed path.
3. **A cap *stop* writes no question.** D-097 says the engine *"refuses or stops … it does both"*; the
   contract attaches the question only to refusals, and `BudgetFigures` carries one limit where D-097's test
   asks for estimate, ceiling and the cap that fired.
4. **D-103 revives D-034's drift test.** Retiring D-085 *"entirely"* removes what replaced D-034's
   `Confirmed-by`, which D-103 did not supersede — while the contract tells `reel-engine` to delete the rule.
5. **D-073's abbreviation-and-quotes test moves to KnowScroll with no decision.**

**Structural.** Check 28 — the suite runs unchanged against the real API — cannot hold: checks 14, 24, 25
and 27 need controls no route offers, and `reel-engine` stops at stills. Check 9's "contracts *may*
import" half is a non-violation `--prove` cannot show. Checks 5–7 say "refused", a service answer, in a
slice with no service; check 15 needs a route built a slice later. The ceiling is optional though D-100
says every run gets one. Gate 1's *"the same request plans the same way"* conflicts with estimates and runs
being different requests, and ignores reconfiguration. Artifact file lifetime is unstated, which Q19's
append-a-card option would need.

**The reviewer's diagnosis of what is left.** Most remaining bar-(a) hits come from the contract
**re-describing engine internals** — Gate 0's threshold, which questions file, which drift rule — and
citing the decisions that govern them. A caller needs none of that.

## Session notes

**2026-09-14.** Written after four reviews of `reel-engine` showed the caller-facing surface missing
entirely, and after the owner chose its placement (D-094) and scope (D-095). The decisions whose words
this file quotes — D-014, D-056, D-062, D-066, D-067, D-081, D-083 — were re-read from
`DECISIONS.md` before it was written; the others are cited for what they decide, not quoted. Gates are
**written, not approved**.
