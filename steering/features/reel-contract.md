---
status: current
authority: plan
---

# reel-contract — how anything outside the engine asks it for a reel, and what it gets back

Status: blocked-on-human
Decisions: I-1, I-4, I-14, D-002, D-014, D-020, D-034, D-056, D-062, D-068, D-069, D-081, D-083, D-086, D-089, D-092, D-093, D-094, D-095, D-096, D-097, D-098
Gates: product CHANGES REQUIRED 2026-09-14 (2nd review) · architecture CHANGES REQUIRED 2026-09-14 (2nd review) · program-design CHANGES REQUIRED 2026-09-14 (2nd review) · slices CHANGES REQUIRED 2026-09-14 (2nd review)

> **Created 2026-09-14 by D-093**, at the owner's request: the engine that calls us *"needs to know how
> to call us, and how we input, output"*. That caller is designed as the **Quartermaster**
> (`core-engine/15-VIDEO-SDK-INTEGRATION.md`, still `proposed`). This feature is the written agreement
> between it and the engine — **one engine**, whatever `reel-engine` and `reel-render` do inside.
>
> **Built in the engine repository** as `@cutroom/reel-contract` (D-094), and served by the engine
> running as its own service (D-098). The engine receives criteria and claim labels, never evidence
> (D-096). This file is reviewed here; where it lives after approval is decided then.

## Gate 1 — Product (no technical language)

**The problem.** Two things are being built apart: the part of KnowScroll that decides which reels
should exist, and the engine that makes them. The first time they meet should not be the first time
either learns what the other expects.

**The visible outcome.** A written, checkable agreement that says, for anyone who wants a reel made:

- **what to hand over** — the words the reel will say, sentence by sentence, each marked with a label
  for the claim it rests on; what each shot must show and must never show, already worked out; which
  place the reel belongs to and the look it should have; the most it may spend; and a name for the
  request, so that asking twice does not make two reels;
- **what stays behind** — where the claims came from and how sure we are of them never leave
  KnowScroll. The engine gets labels, not the evidence;
- **how to ask** — you send the request and are answered at once with a ticket, or told straight
  away why it was turned down;
- **what you hear while it works** — numbered updates you can ask for at any time, so if you lose
  track, or the machine restarts, you pick up exactly where you left off;
- **what you get at the end** — the reel, with a record of anything made worse; or a plain statement
  of which rule stopped it and at which step; or a refusal before any picture or video was paid for,
  with the figures; or confirmation that you cancelled it;
- **how to ask what it would cost** — ask for a plan only. That pays for no pictures or video, and
  the answer is the real figure, not a guess.

**Surfaces.** None. This is an agreement between two programs, not a screen.

**The one measure allowed.** Whether something that follows the agreement gets exactly what it
promises — nothing missing, nothing extra — and whether something that breaks it is told so plainly.

**What must NOT happen.** The asker must never need to know how the engine works inside. It must never
receive a reel that looks finished but is not. And the engine must never be handed the evidence
behind a claim.

## Gate 2 — Architecture

**The engine is its own service** (D-098). The engine repository's `apps/api` takes requests and serves
results; `apps/worker` does the work. A caller reaches it over HTTP **on the local machine**. Every
message is **plain JSON**, validated by schema on both sides, with money in **integer cents**.
KnowScroll never loads engine code. *Phase 1 assumes loopback-only with no authentication; that is an
assumption, recorded in D-098, not a design.*

**Where the contract lives, and what may depend on it** (D-094).

| Package | Owns | Depends on |
|---|---|---|
| `@cutroom/reel-contract` | the message types, their schemas, the route shapes as types, and `CONTRACT_VERSION` — **nothing else** | `zod` only, checked by a test reading its `package.json` |
| `@cutroom/contracts` | the engine's internal shapes | **not** `@cutroom/reel-contract` — `contracts-are-a-leaf` forbids it, confirmed by running it |
| `apps/api`, `apps/worker`, `packages/pipeline`, `packages/domain` | the implementation | `@cutroom/reel-contract` directly, where they need a message type |
| callers — the Quartermaster, a seed-batch script | nothing of the engine's | the JSON over HTTP; how KnowScroll obtains the types is the orchestrator's concern (D-098) |

**One new boundary rule, `reel-contract-is-a-leaf`**: `packages/reel-contract` imports no other
`@cutroom/*` package. **It cannot work until the engine repository's resolver can see package-name
imports** — an experiment on 2026-09-14 showed its current config leaves `@cutroom/*` imports
unresolved, so every such rule stays silent, and one setting (`exportsFields: ['exports']`) fixes it.
That fix is the engine repository's work and precedes this rule.

**What crosses in** (D-096). The narration as **sentences, each carrying opaque claim ids**; the derived
**`mustShow` and `mustNotShow`**, computed on the KnowScroll side against a named depiction-policy
version; the **world id**; and the **style contract** with its id and version. **Never** a source, a
claim's text, a truth state or exposure — those stay in KnowScroll under **I-14**. The engine receives
criteria **as given** and may add cinematic criteria but never weaken one (D-034).

**Routes** — version in the path, and each is a view over records the engine keeps.

| Route | Returns |
|---|---|
| `POST /v1/runs` | `SubmitResponse` — accepted with a `runId`, or refused at once |
| `GET /v1/runs?requestId=` | `RunStatus` — find a run again by the caller's own name for it |
| `GET /v1/runs/:runId` | `RunStatus` |
| `GET /v1/runs/:runId/events?since=n` | `EventsPage` — every event after `n`, in order |
| `GET /v1/runs/:runId/result` | `RunResult` once finished, otherwise `RunStatus` |
| `POST /v1/runs/:runId/cancel` | `RunStatus` |

**Identity, and why a refusal has no run.** A request is **accepted or refused synchronously**.
Refused — unsupported version, invalid body, a ceiling above the engine's cap, a `requestId` reused with
a different body, or an `until` the engine cannot yet produce — creates **no run and no `runId`**. Only
an accepted request becomes a run, and **its `runId` is the chain's `correlation_id`** (D-081).

**Events need somewhere to live, and D-002's job table is not it.** A job row is updated in place, so
replaying numbered events from it is impossible. The engine keeps an **append-only event record per
run**, numbered from 1; `events?since=n` reads it. This is the engine's storage, and a consequence for
`reel-engine` recorded below.

**Idempotency.** The engine stores each accepted `requestId` with a hash of its body. The same id with
the same body returns the same run; the same id with a different body is refused as a conflict. **An
estimate and a real run are different requests** and take different ids.

**Cost.** The honest estimate comes from the winning plan (D-083), so there is **no instant estimate
call**: `until: 'plan'` runs planning, pays for no pictures or video, and returns the figure. A budget
refusal needs that figure, so it is **not** synchronous: it is a run whose result is `refused` for
budget, **before any stills stage starts**. The engine also **writes the question to its own
`QUESTIONS.md`** (D-097). A cap breached **after** spending has started is not a refusal — it is
`stopped`, with the rule named. The per-reel cap's **value is not in the contract**: it lives in the
engine's configuration (D-014 keeps caps out of code), and the caller's `budgetCents` may only lower it.

**Pictures and video** are returned as **paths under the engine's configured artifact root** (D-086),
never as bytes; the video is one progressive MP4 (D-056) with narration and captions already in it.

**Version 1 is Phase 1 only** (D-095). No lanes, tiers, deadline classes, epochs or prewarming.

**Env keys.** None in the contract.

**Expected call path.**

```mermaid
sequenceDiagram
  Caller->>API: POST /v1/runs { contractVersion, requestId, worldId, narration, criteria, style, options }
  API-->>Caller: accepted { runId }   or   refused { reason, detail }   (no run)
  loop until terminal
    Caller->>API: GET /v1/runs/:runId/events?since=n
    API-->>Caller: EventsPage { events, nextSince, terminal }
  end
  Caller->>API: GET /v1/runs/:runId/result
  API-->>Caller: completed | refused(budget) | stopped(rule, step) | cancelled
```

## Gate 3 — Program design

**File locations**, all in the engine repository.

- `packages/reel-contract/src/version.ts` — `CONTRACT_VERSION`.
- `packages/reel-contract/src/request.ts` — `SubmitRequest` and the shapes inside it.
- `packages/reel-contract/src/responses.ts` — `SubmitResponse`, `RunStatus`, `EventsPage`, `RunResult`.
- `packages/reel-contract/src/events.ts` — `RunEvent`.
- `packages/reel-contract/src/routes.ts` — the route table, **as types only**.
- `packages/reel-contract/src/index.ts` — the public surface: everything above.
- **The stand-in service and the conformance tests live in the engine repository's `tests/`, not in the
  package** — D-094 says the package holds *"only"* types, schemas and the version.

**Signatures.**

```ts
// version.ts — D-095
export const CONTRACT_VERSION = 1 as const;
type V = { contractVersion: typeof CONTRACT_VERSION };

// request.ts — D-096: labels and criteria, never evidence
export type ClaimId = string;                                   // opaque; KnowScroll owns its meaning
export type PlanVaryOn = 'shotCount' | 'order' | 'canonicalSubject' | 'angle';   // D-062
export interface NarrationSentence { text: string; claimIds: ClaimId[] }
export interface Criterion { id: string; text: string; claimId?: ClaimId }
export interface Criteria {
  mustShow: Criterion[];                                        // claim-derived, computed in KnowScroll (D-034)
  mustNotShow: Criterion[];                                     // policy ∪ per-reel additions (D-068)
  depictionPolicyVersion: string;                               // what the union was computed against
}
export interface StyleContract { id: string; version: number; text: string }     // D-069
export interface RunOptions {
  until: 'plan' | 'stills' | 'video';
  budgetCents?: number;                                         // may only lower the engine's configured cap
  planVaryOn?: PlanVaryOn;                                      // absent → engine default (D-092)
}
export interface SubmitRequest extends V {
  requestId: string;
  worldId: string;
  narration: NarrationSentence[];
  criteria: Criteria;
  style: StyleContract;
  options: RunOptions;
}

// responses.ts
export type SubmitResponse = V & (
  | { outcome: 'accepted'; requestId: string; runId: string; replayed: boolean }
  | { outcome: 'refused'; requestId: string;
      reason: 'version' | 'invalid' | 'conflict' | 'unsupported'; detail: string }  // no runId: no run exists
);
export type RunStatus = V & { runId: string; requestId: string; state: 'running' | 'finished'; lastSeq: number };
export type EventsPage = V & { runId: string; events: RunEvent[]; nextSince: number; terminal: boolean };

export interface StillRef { shotId: string; path: string }     // under the artifact root, D-086
export interface VideoRef { path: string }                      // one progressive MP4, D-056
export interface Degradation { shotId: string; reason: string } // I-4

type Finished = V & { runId: string; requestId: string; costCents: number };
export type RunResult = Finished & (
  | { status: 'completed'; until: 'plan';   estimateCents: number }
  | { status: 'completed'; until: 'stills'; estimateCents: number; stills: StillRef[]; degradations: Degradation[] }
  | { status: 'completed'; until: 'video';  estimateCents: number; stills: StillRef[]; video: VideoRef;
      degradations: Degradation[] }
  | { status: 'refused'; reason: 'budget'; cap: 'reel' | 'day' | 'seed'; estimateCents: number; ceilingCents: number }
  | { status: 'stopped'; rule: string; step: string; detail: string }   // includes a cap breached mid-chain
  | { status: 'cancelled' }
);

// events.ts
export type RunEvent = V & { runId: string; seq: number; at: string } & (
  | { type: 'run.accepted' }
  | { type: 'stage.started' | 'stage.finished'; stage: 'plan' | 'stills' | 'video' }
  | { type: 'verdict'; gate: string; outcome: 'accept' | 'fail'; shotId?: string }
  | { type: 'degraded'; shotId: string; reason: string }
  | { type: 'run.finished'; status: RunResult['status'] }
);
```

**D-095 says *"Every schema … has a required `contractVersion`"*.** The package exports **exactly five
schemas** — `SubmitRequest`, `SubmitResponse`, `RunStatus`, `EventsPage`, `RunResult` — and each has it.
The shapes nested inside them are types, not exported schemas, so they are validated as part of the
message that carries them.

**Checks, written before the code.** One journey, `reel-contract` (D-020), run in the engine repository
against a **stand-in service** that honours the contract, so this feature proves itself without either
engine half.

1. `each of the five exported schemas requires contractVersion, and no other schema is exported` — D-095.
2. `every schema round-trips through JSON.stringify and JSON.parse unchanged` — D-098.
3. `no field is named lane, tier, deadlineClass, epoch or warm` — D-095.
4. `no field is named source, sources, truthState, claimText or exposure` — D-096, I-14.
5. `a claim reference that is not a string fails validation` — D-096.
6. `an unknown planVaryOn fails validation; an absent one passes` — D-062, D-092.
7. `the package's only runtime dependency is zod`, read from its `package.json` — D-094.
8. `reel-contract imports no other @cutroom package` — D-094; `drift:prove` must include a **package-name** import case, since relative-path cases alone proved nothing on 2026-09-14.
9. `an unsupported contractVersion is refused with reason 'version' and no runId` — D-095.
10. `a malformed body is refused with reason 'invalid' and a detail` — D-098.
11. `a budgetCents above the engine's configured per-reel cap is refused with reason 'invalid'` — I-1, D-014; the cap is read from configuration, never from the contract.
12. `the same requestId with the same body returns the same runId with replayed true; with a different body it is refused as 'conflict'`.
13. `an accepted submit returns before any stage finishes` — D-002.
14. `event seq starts at 1 and strictly increases; events?since=n returns exactly the events after n; terminal is true only once finished`.
15. `a completed result carries exactly the fields its until promises — stills without video for 'stills', both for 'video'` — Gate 1's "never a reel that looks finished but is not".
16. `stills and video are returned as paths under the artifact root, never as bytes` — D-086.
17. `until 'plan' completes with an estimate and pays for no stills or video` — D-083.
18. `an estimate above the ceiling finishes as refused for budget, carrying cap, estimate and ceiling, with no stills stage started` — I-1, D-083, D-097.
19. `a cap breached after spending has started finishes as stopped with rule 'budget', not as refused`.
20. `after cancel, no stage starts and the result is cancelled`.
21. `after the service restarts, the run is found by requestId and events resume after the last seen number without gaps or repeats` — Gate 1's restart promise.
22. `a service that cannot yet produce the requested until refuses the submit with reason 'unsupported'`.

**The three least confident decisions.**

1. **Events are fetched by asking, not pushed.** `events?since=n` is the simplest thing that survives a
   restart on both sides. A live stream can be added in version 2 without breaking a caller that polls.
2. **Criterion text crosses as plain text.** I-14 names claims, sources, truth states and exposure; a
   depiction criterion such as *"a folded letter"* is an instruction, not evidence. But a careless
   criterion can restate a claim's content, and nothing in the schema can tell. The guard is on the
   KnowScroll side, where the criteria are written.
3. **Stage names are visible** — `plan`, `stills`, `video`. Coarse on purpose; a caller watching a
   minutes-long run needs to know roughly where it is.

## Gate 4 — Slices

- [ ] **Slice 1 — the package and its five schemas.** `@cutroom/reel-contract`, its version, its
      schemas and route types, and the `reel-contract-is-a-leaf` rule with a package-name `--prove`
      case. **Depends on** the engine repository's resolver fix. **Proves: 1, 2, 3, 4, 5, 6, 7, 8.**
- [ ] **Slice 2 — ask, and be turned down at once.** A stand-in service in `tests/` answering
      `POST /v1/runs` with accepted or refused. **Proves: 9, 10, 11, 12.**
- [ ] **Slice 3 — watch and receive.** Events, status and result on a successful run for each
      `until`. **Proves: 13, 14, 15, 16, 17.**
- [ ] **Slice 4 — the answers that are not a reel.** Budget refusal from the plan's estimate, a
      mid-chain stop, cancel, and an unsupported `until`. **Proves: 18, 19, 20, 22.**
- [ ] **Slice 5 — survive a restart, and the journey.** Stop and restart the stand-in; re-find the run
      and resume its events. Then every check in one run. **Proves: 21, and re-runs 1–22.**

## Outcome

- [ ] A caller can ask for a reel, watch it, lose track or restart, pick up again, and receive exactly
      what was promised — using plain JSON and the contract's types, and no engine code
- [ ] Every way of not getting a reel is a typed answer, never a crash and never a partial reel
- [ ] Nothing the engine receives lets it see the evidence behind a claim

## Evidence (newest first; appended by the journey, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**None blocking these gates.** The blocking question from the first review — whether truth data may
enter the engine repository — was answered by the owner as **D-096**. D-097 and D-098 settled who
writes a budget question and how a caller reaches the engine.

**Depends on work in the engine repository, not a decision.** The resolver setting that lets its
boundary rules see package-name imports, and `--prove` cases that import that way. Without it, check 8
cannot fail.

**Where this file lives after approval is decided then.** D-089 moves `reel-engine` and `reel-render` to
the engine repository and names only those two.

**Consequences for `reel-engine`'s next fix pass**, so they are not rediscovered:

- **Its epistemic slice leaves** (D-096). No `Script` with truth fields arrives; `narration` and
  `criteria` do. D-085's narrowed view has nothing to narrow, and the engine repository's
  `plan-no-epistemic` rule names a folder that will not exist.
- **`PlanVaryOn` belongs to this package**; D-092's *default* stays in the engine.
- **Two new records**: a `run` record holding `requestId` and a body hash, and an **append-only event
  record** per run. D-002's job table can hold neither.
- **`admit` needs the caller's ceiling** alongside the configured cap, and must say which cap refused.
- **A budget refusal writes to the engine repository's `QUESTIONS.md`** (D-097) — `reel-engine`'s check
  28 is answered.
- **The style contract is received, not authored**: the engine records the snapshot it was given.
- **The world id is recorded** with the run.
- **Its runtime diagram starts at `POST /v1/runs`**, not a bespoke `POST /reels`.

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

## Session notes

**2026-09-14.** Written after four reviews of `reel-engine` showed the caller-facing surface missing
entirely, and after the owner chose its placement (D-094) and scope (D-095). The decisions whose words
this file quotes — D-014, D-056, D-062, D-066, D-067, D-081, D-083 — were re-read from
`DECISIONS.md` before it was written; the others are cited for what they decide, not quoted. Gates are
**written, not approved**.
