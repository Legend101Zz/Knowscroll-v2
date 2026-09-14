---
status: current
authority: plan
---

# reel-contract — how anything outside the engine asks it for a reel, and what it gets back

Status: planned
Decisions: I-1, I-4, I-14, D-002, D-014, D-015, D-020, D-034, D-054, D-056, D-059, D-062, D-063, D-065, D-067, D-069, D-073, D-081, D-082, D-083, D-085, D-086, D-092, D-093, D-094, D-095, D-096, D-097, D-098, D-099, D-100, D-101, D-102, D-103, D-104, D-105
Gates: product CHANGES REQUIRED 2026-09-14 (3rd review) · architecture CHANGES REQUIRED 2026-09-14 (3rd review) · program-design CHANGES REQUIRED 2026-09-14 (3rd review) · slices CHANGES REQUIRED 2026-09-14 (3rd review)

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

**The problem.** Two things are being built apart: the part of KnowScroll that decides which reels
should exist, and the engine that makes them. The first time they meet should not be the first time
either learns what the other expects.

**The visible outcome.** A written, checkable agreement that says, for anyone who wants a reel made:

- **what to hand over** — the words the reel will say, sentence by sentence, each marked with labels for
  the claims it rests on; which of those claims is the main one; what each shot must show and must never
  show, already worked out; which place the reel belongs to and the look it should have; the most this
  reel may spend; and a name for the request, so that asking twice does not make two reels;
- **what stays behind** — where the claims came from and how sure we are of them never leave KnowScroll.
  The engine gets labels, not the evidence;
- **how to ask** — you send the request and are answered at once with a ticket, or told straight away why
  it was turned down;
- **what you hear while it works** — numbered updates you can ask for at any time, so if you lose track,
  or the machine restarts, you pick up exactly where you left off;
- **what you get at the end** — the video, with its narration and captions; or a plain statement of which
  rule stopped it and at which step; or a refusal before any picture or video was paid for, with the
  figures; or confirmation that you cancelled it. **Showing the viewer where the claims came from is
  KnowScroll's job, not the engine's**;
- **how it was made** — for every picture, which checks it passed or failed and what was made worse, kept
  and reachable afterwards;
- **how to ask what it would cost** — ask for a plan only. That pays for no pictures or video. The same
  request plans the same way every time, so the figure is what the real run commits to. Retries while
  making it can add to that; if they would pass the limit, the run stops and says so, with the figures.

**Surfaces.** None. This is an agreement between two programs, not a screen.

**The one measure allowed.** Whether something that follows the agreement gets exactly what it promises —
nothing missing, nothing extra — and whether something that breaks it is told so plainly.

**What must NOT happen.** The asker must never need to know how the engine works inside. It must never
receive a reel that looks finished but is not. And the engine must never be handed the evidence behind a
claim.

## Gate 2 — Architecture

**The engine is its own service** (D-098). Its `apps/api` takes requests and serves results; its
`apps/worker` does the work. A caller reaches it over HTTP **on the local machine**. Every message is
**plain JSON**, validated by schema on both sides, money in **integer cents**. KnowScroll never loads
engine code. *Loopback-only with no authentication is Phase 1's recorded assumption, not a design.*

**Who may depend on the contract** (D-094, D-099).

| Package | Owns | Depends on |
|---|---|---|
| `@cutroom/reel-contract` | the message types, their schemas, the route shapes as types, `CONTRACT_VERSION` — nothing else | `zod` only, checked by a test reading its `package.json` |
| `@cutroom/contracts` | the engine's internal shapes | **`@cutroom/reel-contract`**, so `PlanVaryOn` and `Criterion` are declared once (D-099) |
| `apps/api`, `apps/worker`, `packages/pipeline`, `packages/domain` | the implementation | `@cutroom/reel-contract` where they need a message type |
| KnowScroll's callers | nothing of the engine's | **`@cutroom/reel-contract` only** (D-099); how they obtain it is the orchestrator's first decision |

**Two boundary rules change in the engine repository.** `contracts-are-a-leaf` is amended to allow
`@cutroom/contracts` to import `@cutroom/reel-contract` and nothing else internal (D-099). A new rule,
`reel-contract-is-a-leaf`, forbids the contract importing any other `@cutroom/*` package (D-094). **Neither
can fire until the engine repository's resolver can see package-name imports.** An experiment on
2026-09-14 showed its current config leaves `@cutroom/*` imports unresolved and every rule silent; with
`exportsFields: ['exports']` added, `contracts-are-a-leaf` fired on a contracts→contract import. That fix
is the engine repository's own work and precedes both rules.

**What crosses in** (D-096, D-102). The narration as **sentences**, each referencing claims **by opaque id
string**; a **claim list** giving each id once with its **role, `main` or `supporting`**; the derived
**`mustShow` and `mustNotShow`**, computed on the KnowScroll side against a named depiction-policy version;
the **world id**; the **style contract** with its id and version. **Never** a source, a claim's text, a
truth state or exposure (I-14). Schemas are **strict**: a body carrying any field the contract does not
define — `sources` included — is refused, never silently stripped. The engine receives criteria as given,
may add cinematic ones, and may never weaken or remove one (D-034, D-103).

**What comes out** (D-101). The **video, with narration and captions**. **No sources end card** — showing
sources is KnowScroll's (Q19). Pictures and the video are returned as **absolute paths on the engine's
machine** under its configured artifact root (D-086), never as bytes; the video is one progressive MP4
(D-056).

**Routes** — version in the path; each is a view over records the engine keeps.

| Route | Returns |
|---|---|
| `POST /v1/runs` | `SubmitResponse` — accepted with a `runId`, or refused at once |
| `GET /v1/runs?requestId=` | `RunStatus`, or `ErrorResponse` if no such request |
| `GET /v1/runs/:runId` | `RunStatus`, or `ErrorResponse` |
| `GET /v1/runs/:runId/events?since=n` | `EventsPage`, or `ErrorResponse` for an unknown run or a bad `since` |
| `GET /v1/runs/:runId/result` | `RunResult` once finished, otherwise `RunStatus` |
| `GET /v1/runs/:runId/record` | `RunRecord` — every verdict with its observation and reconciliation ids, and every degradation |
| `POST /v1/runs/:runId/cancel` | `RunStatus`; cancelling a finished run returns its finished status, not an error |

**Why `record` exists.** D-015 requires *"every `reel_asset` … resolves to a `witness_observation` and an
`encounter_reconciliation` row"*. Those rows now live in the engine; this route is how KnowScroll reaches
them.

**Identity.** A request is **accepted or refused synchronously**. Refused — unsupported version, invalid
body, a ceiling above the per-reel cap, a `requestId` reused with a different body, or an `until` the
service cannot yet produce — creates **no run and no `runId`**; a malformed body may not even have a
`requestId`, and the refusal says so. Only an accepted request becomes a run, and **its `runId` is the
chain's `correlation_id`** (D-081).

**Events need somewhere to live.** D-002's job row is updated in place, so it cannot replay numbered
events. The engine keeps an **append-only event record per run**, numbered from 1; `events?since=n` reads
it. A consequence for `reel-engine`, recorded below.

**Idempotency.** The engine stores each accepted `requestId` with a **SHA-256 of the body's canonical JSON**
— keys sorted at every level, no insignificant whitespace — so the same request with keys in a different
order is the same request. Same id and same hash: the same run. Same id and a different hash: refused as a
conflict. **An estimate and a real run are different requests** and take different ids.

**Budget** (D-100). **The orchestrator** holds the $40 seed total and $10 per day across research and
generation, and gives each run a **ceiling**. **The engine** enforces, on generation spend only, the
**per-reel cap read from `steering/BUDGET.md` through its pinned `steering-ref`**, and **the ceiling**.
Neither figure is written in the contract.

- **At planning.** Gate 0 still rejects any storyboard estimated above **$3.00** (D-063), and the losing
  storyboard is never promoted (D-065). The winner's estimate is then admitted against the ceiling. So **a
  ceiling below the winner's estimate refuses the run even if the losing storyboard would have fit** —
  stated here, not changed.
- **A refusal** — the winner's estimate over the cap or the ceiling — is a run whose result is `refused`
  for budget, **before any stills stage starts**, carrying which limit, the estimate and the limit. The
  engine writes to **its own `QUESTIONS.md` only when the per-reel cap fired** (D-097, D-100); a ceiling
  refusal is returned and not written.
- **A stop** — retries during making would pass a limit — is `stopped` for budget, carrying the same
  figures plus what was already spent.

**Why the estimate is the real figure.** Both storyboard calls run at temperature 0 (D-062), and D-062's
replay test requires the same brief and axis to produce the same two storyboards. So `until: 'plan'` and a
later real run with the same inputs plan identically and estimate identically. What can differ is retries
during making — the take ladder and repair calls — which is exactly what a budget `stopped` reports.

**Version 1 is Phase 1 only** (D-095). Each top-level message carries `contractVersion`; nested objects
inherit it (D-104).

**Env keys.** None in the contract.

**Where this feature lives** (D-105). Its journey runs in the engine repository against a stand-in service;
once approved, this file moves there and this repository stops tracking it.

**Expected call path.**

```mermaid
sequenceDiagram
  Caller->>API: POST /v1/runs { contractVersion, requestId, worldId, narration, claims, criteria, style, options }
  API-->>Caller: accepted { runId }   or   refused { reason, detail }   (no run)
  loop until terminal
    Caller->>API: GET /v1/runs/:runId/events?since=n
    API-->>Caller: EventsPage { events, nextSince, terminal }
  end
  Caller->>API: GET /v1/runs/:runId/result
  API-->>Caller: completed | refused(budget) | stopped(budget | rule) | cancelled
  Caller->>API: GET /v1/runs/:runId/record
  API-->>Caller: RunRecord { verdicts, degradations }
```

## Gate 3 — Program design

**File locations**, all in the engine repository.

- `packages/reel-contract/src/version.ts` — `CONTRACT_VERSION`.
- `packages/reel-contract/src/request.ts` — `SubmitRequest` and what it contains.
- `packages/reel-contract/src/responses.ts` — `SubmitResponse`, `RunStatus`, `EventsPage`, `RunResult`.
- `packages/reel-contract/src/record.ts` — `RunRecord`.
- `packages/reel-contract/src/errors.ts` — `ErrorResponse`.
- `packages/reel-contract/src/events.ts` — `RunEvent`.
- `packages/reel-contract/src/routes.ts` — the route table, **as types only**.
- `packages/reel-contract/src/index.ts` — the public surface: everything above.
- **The stand-in service and the conformance suite live in the engine repository's `tests/`**, not in the
  package (D-094). The suite takes a **base URL**, so the same suite runs against the stand-in here and
  against the real `apps/api` in `reel-engine`'s journey.

**Signatures.**

```ts
// version.ts — D-095, D-104
export const CONTRACT_VERSION = 1 as const;
type V = { contractVersion: typeof CONTRACT_VERSION };     // on top-level messages only (D-104)

// request.ts — D-096, D-102: labels and criteria, never evidence. All schemas .strict().
export type ClaimId = string;                                          // opaque
export interface ClaimRef { id: ClaimId; role: 'main' | 'supporting' } // D-102
export type PlanVaryOn = 'shotCount' | 'order' | 'canonicalSubject' | 'angle';   // D-062, declared here (D-099)
export interface NarrationSentence { text: string; claimIds: ClaimId[] }          // references by id string
export interface Criterion { id: string; text: string; claimId?: ClaimId }        // declared here (D-099)
export interface Criteria { mustShow: Criterion[]; mustNotShow: Criterion[]; depictionPolicyVersion: string }
export interface StyleContract { id: string; version: number; text: string }     // D-069
export interface RunOptions {
  until: 'plan' | 'stills' | 'video';
  budgetCents?: number;                        // the orchestrator's ceiling; may not exceed the per-reel cap
  planVaryOn?: PlanVaryOn;                     // absent → engine default (D-092)
}
export interface SubmitRequest extends V {
  requestId: string; worldId: string;
  narration: NarrationSentence[]; claims: ClaimRef[];
  criteria: Criteria; style: StyleContract; options: RunOptions;
}

// responses.ts
export type SubmitResponse = V & (
  | { outcome: 'accepted'; requestId: string; runId: string; replayed: boolean }
  | { outcome: 'refused'; requestId?: string;                                // a malformed body may have none
      reason: 'version' | 'invalid' | 'conflict' | 'unsupported'; detail: string }
);
export type RunStatus = V & { runId: string; requestId: string; state: 'running' | 'finished'; lastSeq: number };
export type EventsPage = V & { runId: string; events: RunEvent[]; nextSince: number; terminal: boolean };

export interface StillRef { shotId: string; path: string }    // absolute, under the artifact root (D-086)
export interface VideoRef { path: string }                     // one progressive MP4 (D-056); no end card (D-101)
export interface Degradation { shotId: string; reason: string }
type BudgetFigures = { limit: 'reel' | 'ceiling'; estimateCents: number; limitCents: number };   // D-100

type Finished = V & { runId: string; requestId: string; costCents: number };
export type RunResult = Finished & (
  | { status: 'completed'; until: 'plan';   estimateCents: number }
  | { status: 'completed'; until: 'stills'; estimateCents: number; stills: StillRef[]; degradations: Degradation[] }
  | { status: 'completed'; until: 'video';  estimateCents: number; stills: StillRef[]; video: VideoRef;
      degradations: Degradation[] }
  | ({ status: 'refused'; reason: 'budget' } & BudgetFigures)
  | ({ status: 'stopped'; reason: 'budget'; spentCents: number } & BudgetFigures)
  | { status: 'stopped'; reason: 'rule'; rule: string; step: string; detail: string }
  | { status: 'cancelled' }
);

// record.ts — D-015, I-4
export type RunRecord = V & {
  runId: string;
  verdicts: Array<{ gate: string; step?: string; shotId?: string;
                    outcome: 'accept' | 'accept_with_label' | 'fail';
                    observationId?: string; reconciliationId?: string }>;
  degradations: Degradation[];
};

// errors.ts
export type ErrorResponse = V & { error: 'not-found' | 'invalid'; detail: string };

// events.ts — carries no version of its own; its page's governs (D-104)
export type RunEvent = { runId: string; seq: number; at: string } & (
  | { type: 'run.accepted' }
  | { type: 'stage.started' | 'stage.finished'; stage: 'plan' | 'stills' | 'video' }
  | { type: 'verdict'; gate: string; outcome: 'accept' | 'accept_with_label' | 'fail'; shotId?: string }
  | { type: 'degraded'; shotId: string; reason: string }
  | { type: 'run.finished'; status: RunResult['status'] }
);
```

**Seven top-level messages** — `SubmitRequest`, `SubmitResponse`, `RunStatus`, `EventsPage`, `RunResult`,
`RunRecord`, `ErrorResponse` — each carrying `contractVersion`, per D-104.

**Checks, written before the code.** One journey, `reel-contract` (D-020, D-105), run in the engine
repository against a stand-in service. **These checks prove the contract's shape and behaviour, not the
engine's truthfulness** — whether a real run's figures, ledger and questions file are right is proven by
running the same suite, plus its own checks, in `reel-engine`'s journey.

*Shapes*
1. `each of the seven top-level messages requires contractVersion; no nested schema declares one; a page whose event claims another version is refused` — D-095, D-104.
2. `every message round-trips through JSON.stringify and JSON.parse unchanged` — D-098.
3. `no field is named lane, tier, deadlineClass, epoch or warm` — D-095.
4. `no field is named source, sources, truthState, claimText, exposure or endCard` — D-096, D-101, I-14.
5. `a submit body carrying a field the contract does not define, such as sources, is refused as invalid, not stripped` — D-096 at runtime.
6. `sentences reference claims by id string; a sentence referencing an id absent from the claim list is refused` — D-096, D-102.
7. `planVaryOn 'order' with no main claim is refused; an unknown planVaryOn is refused; an absent one is accepted` — D-062, D-092, D-102.
8. `the package's only runtime dependency is zod` — D-094.
9. `reel-contract imports no other @cutroom package, and contracts may import reel-contract and nothing else internal`, each proven by a `drift:prove` case importing **by package name** — D-094, D-099. **Blocked until the engine repository's resolver fix lands; no other check waits on it.**

*Asking*
10. `an unsupported contractVersion is refused with reason 'version' and no runId` — D-095.
11. `a malformed body is refused as invalid, with or without a requestId` — D-098.
12. `a budgetCents above the per-reel cap read from steering-ref BUDGET.md is refused as invalid` — D-100, D-014.
13. `the same requestId with the same body in a different key order returns the same runId, replayed true; with a different body it is refused as conflict`.
14. `a service that cannot yet produce the requested until refuses with reason 'unsupported'`.
15. `an unknown runId or requestId returns ErrorResponse not-found; a non-numeric since returns ErrorResponse invalid`.

*Watching and receiving*
16. `an accepted submit returns before any stage finishes` — D-002.
17. `event seq starts at 1 and strictly increases; events?since=n returns exactly the events after n; terminal is true only once finished`.
18. `a completed result carries exactly the fields its until promises — stills and no video for 'stills', both for 'video', neither for 'plan'`.
19. `stills and video are absolute paths under the artifact root, never bytes, and the video result has no end-card field` — D-086, D-101.
20. `record lists a verdict for every picture with its observation and reconciliation ids, and outcomes may be accept_with_label` — D-015, I-4.

*Answers that are not a reel*
21. `until 'plan' completes with an estimate and pays for no stills or video` — D-083.
22. `the same request planned twice yields the same estimate` — D-062.
23. `a winner estimated above the ceiling finishes refused for budget with limit, estimate and limit figures, and no stills stage started` — D-100, I-1.
24. `retries that would pass a limit finish stopped for budget with limit, estimate, limit and spent figures` — D-100.
25. `a rule stop names the rule and the step`.
26. `after cancel, no stage starts and the result is cancelled; cancelling a finished run returns its finished status`.

*Surviving a restart*
27. `after the service restarts, the run is found by requestId and events resume after the last seen number without gaps or repeats`.
28. `the suite runs unchanged against any base URL` — so `reel-engine` can run it against the real API.

**The four least confident decisions**, each local to this feature and each with what it rejected.

1. **Events are fetched by asking, not pushed.** Simplest thing that survives a restart on both sides.
   *Rejected:* a live stream now — more machinery, and version 2 can add one without breaking a poller.
2. **Criterion text crosses as plain text.** A depiction instruction is not evidence, but a careless one can
   restate a claim. *Rejected:* criteria as ids only — the engine could not plan a shot from an id. The
   guard is where criteria are written, in KnowScroll.
3. **A ceiling above the per-reel cap is refused, not quietly lowered.** *Rejected:* clamping — a caller that
   believes it granted $5 should be told it cannot.
4. **Paths are absolute.** Valid only on the engine's machine, which is where D-098 puts every caller.
   *Rejected:* a root plus relative paths — one more field to get wrong for no Phase 1 benefit.

## Gate 4 — Slices

- [ ] **Slice 1 — the package and its seven messages.** `@cutroom/reel-contract`, strict schemas, route
      types, version; the amended `contracts-are-a-leaf` and the new `reel-contract-is-a-leaf`.
      **Proves: 1, 2, 3, 4, 5, 6, 7, 8, and 9 once the engine repository's resolver fix has landed.**
- [ ] **Slice 2 — ask, and be answered at once.** A stand-in service in `tests/` **with durable storage from
      the start** — runs, request hashes and events in a temporary database file — answering `POST /v1/runs`
      and the lookup routes. **Proves: 10, 11, 12, 13, 14, 15.**
- [ ] **Slice 3 — watch and receive.** Events, status, result and record for a successful run of each
      `until`. **Proves: 16, 17, 18, 19, 20.**
- [ ] **Slice 4 — the answers that are not a reel.** Plan-only estimates and their replay, budget refusal and
      stop with figures, rule stops, cancel. **Proves: 21, 22, 23, 24, 25, 26.**
- [ ] **Slice 5 — restart, and the journey.** Stop and restart the stand-in on the same storage; re-find the
      run and resume. Then the whole suite, taking its base URL from configuration. **Proves: 27, 28, and
      re-runs 1–26.**

## Outcome

- [ ] A caller can ask for a reel, watch it, lose track or restart, pick up again, and receive exactly what
      was promised — using plain JSON and the contract's types, and no engine code
- [ ] Every way of not getting a reel is a typed answer, never a crash and never a partial reel
- [ ] Nothing the engine receives lets it see the evidence behind a claim
- [ ] The same suite that proves the contract here can be pointed at the real engine

## Evidence (newest first; appended by the journey, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**None blocking these gates.** The second review's open questions were answered by the owner as D-099
(dependency), D-100 (budget), D-101 (no end card) and D-102 (claim roles). D-103, D-104 and D-105 record
the consequences. **Q19** — how a viewer sees sources — is open and does not touch this contract, which
promises no sources.

**Prerequisite owned by the engine repository.** The resolver setting that lets its boundary rules see
package-name imports, and `--prove` cases that import that way. Check 9 waits on it.

**A note on D-095's reasoning.** Its second reason cited D-067 contradicting the caller's design; D-096 has
since superseded D-067. That reason no longer applies. D-095's conclusion stands on its first — fields
Phase 1 cannot exercise are fields nothing proves.

**Consequences for `reel-engine`'s next fix pass:**

- **Its epistemic slice leaves** (D-096); D-085's narrowed view is retired (D-103); the engine repository's
  `plan-no-epistemic` rule guards nothing and should go.
- **`PlanVaryOn` and `Criterion` come from `@cutroom/reel-contract`**, imported by `@cutroom/contracts`
  (D-099); D-092's default stays engine-side.
- **Sentences arrive already split** — D-073's "never split a sentence" holds by construction, and its
  abbreviation-and-quotes test becomes KnowScroll's, where sentences are made.
- **Two new records**: runs with `requestId` and body hash; an append-only event log per run.
- **Admission is generation-only** against the per-reel cap read through `steering-ref` and the caller's
  ceiling (D-100, superseding D-082); a per-reel-cap refusal writes to the engine repository's
  `QUESTIONS.md` (D-097) — `reel-engine`'s check 28 is answered.
- **The style contract is received and recorded**, not authored; the **world id** is recorded.
- **`depiction_policy` is not a table there** — the policy is applied on the KnowScroll side; the engine
  records only the version it was told.
- **Its journey must run this contract's suite against the real `apps/api`**, and carry the engine-side
  confirmations nobody else can: D-096's repository-wide field ban and criteria-narrowing test, D-097's and
  D-100's questions-file tests, D-100's `BUDGET.md` read, and D-098's loopback binding.
- **Its runtime diagram starts at `POST /v1/runs`.**

**Consequences for `reel-render`:** no end card (D-101) — D-054's frame count is the shot spans alone, and
D-059's render manifest carries no end-card element.

**Consequences for `reel-script`, on the KnowScroll side:** it now produces the sentences, the claim roles
and the criteria (D-096, D-102) — its gates are due a revision.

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
