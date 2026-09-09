---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Module names are proposals; table and event names are proposals until a migration exists.
---

# The complete architecture: what runs, what wakes, what calls what

`01-OVERVIEW.md` said the engine is an event log with subscribers. This document is the subscriber list, the wake rules, and the call graph, in enough detail that an engineer can see every process and every boundary.

## 1. Processes and the dispatcher

There are two OS processes and one scheduler. That is the existing repository shape (D-001, D-002) and it is enough for the owner and four friends. Every module below runs inside `worker` unless marked `api`.

```mermaid
flowchart LR
  subgraph api["api (Node, request/response)"]
    A1["ingest"]
    A2["Composer"]
    A3["Projector"]
    A4["Why"]
    A5["Ask"]
  end
  subgraph worker["worker (Node, one process)"]
    D["Dispatcher<br/>reads the Ledger tail<br/>routes to subscriptions"]
    J["Job loop<br/>leased job table<br/>500 ms poll"]
    M1["Reducer"]
    M2["Accounts"]
    M3["Cartographer"]
    M4["Quartermaster"]
    M5["Research runner"]
    M6["Room runtime"]
    M7["Steward"]
    M8["Gates"]
    M9["Scribe"]
    M10["Decay sweep"]
  end
  subgraph clock["launchd"]
    C1["heartbeat tick"]
    C2["night session 03:00"]
    C3["hourly decay"]
  end
  L[("Ledger")]
  api --> L
  L --> D
  D --> M1 & M2 & M3 & M4 & M6 & M7 & M8 & M9
  D -->|long work| J
  J --> M3 & M4 & M5 & M6 & M7 & M8
  clock --> L
  C3 --> M10
```

**The Dispatcher** is the only new runtime concept. It is a loop in the worker that reads the Ledger from the last committed cursor and, for each event, finds the subscriptions whose filter matches and enqueues a wake for each. It is about 200 lines. It borrows three rules from Headlong's thinker dispatch, because they are the right rules for any agent bus:

1. **Direct addresses queue in order.** A message to a resident, a branch request from a person, a job result: each distinct payload gets its own wake, FIFO, capped per subscriber (16, then backpressure).
2. **"Something changed" signals coalesce, last wins.** An account update, a chart change, a substrate change: if the subscriber is busy, the pending wake is replaced, not queued. A module that wakes will read current state anyway; it does not need to replay every intermediate signal.
3. **A liveness watchdog synthesizes an idle wake** for the few subscribers that want a heartbeat (the Steward; a room's Keeper) if they have been quiet longer than their `watchdog_secs`. This is the heartbeat. It is not a loop; it is a timer that fires only in silence.

Short work (folding an event into the accounts, updating readiness) runs inline in the dispatcher. Anything that calls a model, a search index, or the video SDK is written to the job table (D-002) as a durable job with a lease, so a crash mid-call resumes rather than repeats. A "turn" of the Steward or a room episode is one job with journaled steps; each model call inside it is a step that is recorded before the next begins. This is DBOS-style in-process durable execution over the table we already have; it needs no new infrastructure.

## 2. The module table

Every module is described by: what wakes it, what it reads, what it may write, whether it calls a model, and what bounds it.

| Module | Process | Wakes on | Reads | Writes (through the reducer) | Model calls | Bound |
|---|---|---|---|---|---|---|
| **Ingest** | api | client request | — | `obs.*` events with the selection receipt id | none | schema |
| **Composer** | api | window request | Inventory readiness, Accounts, Chart, session state, family posteriors | `serve.window` with receipt (families, probabilities, exclusions) | none | 8-item window, ≤ 60 ms |
| **Ask** | api | explicit question | compiled context (Chart summary, current place, kept things) | `obs.ask`, `ask.answer` with receipt | one highspeed call | ≤ 1 call, ≤ 2k output tokens |
| **Why** | api | "why this appeared" | the receipt chain for one item | — | none | — |
| **Reducer** | worker inline | every event | the event and the state it targets | state rows; `state.*` derived events | none | idempotent per event id |
| **Accounts** | worker inline | `obs.*`, `social.*`, hourly decay | Accounts, episodes | account rows; `account.updated` (coalesced) | none | arithmetic |
| **Cartographer** | worker job | `account.updated` crossing a watch line; nightly; `steward.proposal(structure)`; `room.artifact(bridge)` | Accounts, Chart, Substrate, episodes | `structure.proposal`, `world_delta` | one call to name/justify a place when a proposal passes numeric gates | ≤ 1 committed major change per region per day |
| **Quartermaster** | worker inline + job | `obs.branch_request`, `serve.window`, `session.start`, nightly coverage, `sdk.*` | session state, readiness, Accounts, Chart, budgets | briefs, `warm`/`cancel`/`run` calls to the SDK, readiness rows | one call to draft a brief's beats when a brief is created | speculation pool, D-014 caps |
| **Research runner** | worker job | `research.requested` (from Steward, room, Quartermaster) | Substrate, search ports | sources, claims, `research.completed` | planner + claim extraction (bounded tool loop, D-005) | ≤ 8 tool steps, ≤ $0.15 per episode |
| **Room runtime** | worker job | `room.*` matches for a resident; `commitment.due`; `night.allocation`; `obs.thought` | room state, resident journal and memory, Substrate | positions, artifacts, `room.*` events | one controller call per resident step; verifier call per citation set | funded budget per room; active set ≤ 3 |
| **Steward** | worker job | debounced `steward.wake` (event class filter); heartbeat; night | memory blocks, digest, tools over state | typed proposals only | one turn per wake, ≤ 6 tool steps | daily cap; backoff |
| **Gates** | worker job | `sdk.gate.verdict`, `room.artifact.created`, `encounter.drafted` | the artifact, claims, witness observation | verdicts, publication state | epistemic gate uses the vision model (D-006) | per-tier gate set |
| **Scribe** | worker inline | committed `world_delta`, gated artifact, night end | the delta and its evidence | `chronicle.entry` | one call for the sentence, only for visible entries | ≤ 3 visible entries per day |
| **Projector** | api | visit, blend request | Chart, Inventory (shareable subset), visibility policy | projections, blends, `social.*` | none | policy |
| **Decay sweep** | worker | hourly clock | Accounts | mass recomputed; `account.updated` only where a state line is crossed | none | arithmetic |

The word "inline" means the work completes inside the dispatcher's loop within a few milliseconds. The word "job" means it runs under a lease from the job table, can take minutes, and survives restarts.

## 3. Clocks: what runs continuously, what runs on events, what runs on a schedule

```mermaid
flowchart TB
  subgraph always["Always running"]
    a1["api server"]
    a2["worker dispatcher tail"]
    a3["worker job loop"]
  end
  subgraph onevent["Runs only when an event arrives"]
    e1["Reducer · Accounts"]
    e2["Quartermaster fast path<br/>branch horizon · warm · cancel"]
    e3["Room reflex<br/>resident answers a direct address"]
    e4["Gates on a new artifact or verdict"]
    e5["Steward event wake<br/>debounced ≥ 90 s"]
    e6["Cartographer watch-line evaluation"]
  end
  subgraph onclock["Runs on a schedule"]
    c1["Hourly decay sweep<br/>arithmetic only"]
    c2["Steward heartbeat<br/>30 min while active → backs off ×2 → max 24 h"]
    c3["Night session 03:00<br/>Steward digest → allocation → rooms → research → production"]
    c4["Nightly coverage planner<br/>inventory targets"]
  end
  subgraph never["Never"]
    n1["a self-triggering thinking loop"]
    n2["a model call in the swipe path"]
    n3["a direct table write by a model"]
  end
```

The **backoff** is the important part of the heartbeat. While the person has been active in the last two hours, the Steward's watchdog is 30 minutes. Each idle heartbeat that finds nothing to do doubles the interval, to a maximum of 24 hours. Any event wake resets it to 30 minutes. A person who does not open the app for a week costs one Steward turn a day, and that turn is mostly a digest read. This is Headlong's exponential backoff applied to a heartbeat instead of a loop.

## 4. What calls what

The engine has three kinds of edges: **events** (asynchronous, through the Ledger), **reads** (a module queries state), and **calls** (synchronous calls to a port). Only calls can block, and only the Composer and Ask are on a request path.

| Caller | Callee | Kind | When |
|---|---|---|---|
| client | api ingest | call | every observation, batched per second |
| client | Composer | call | window needed (2 items before the end of the current window) |
| Composer | Inventory, Accounts, Chart | read | per window |
| Composer | Ledger | event `serve.window` | per window |
| Dispatcher | Reducer, Accounts | inline | per event |
| Dispatcher | job table | insert | for any subscriber marked job |
| Accounts | Ledger | event `account.updated` (coalesced) | when a tally changes a state line |
| Cartographer | Substrate, Accounts, episodes | read | per evaluation |
| Cartographer | language model | call | once per proposal that passed numeric gates: name, one-sentence rationale, veto option |
| Cartographer | Ledger | event `structure.proposal`, `world_delta` | per decision |
| Quartermaster | Video Harness SDK | call `estimate`, `warm`, `cancel`, `run` | branch horizon change; brief accepted; swipe away |
| Video Harness SDK | Ledger | events `sdk.*` (mirrored from the SDK's own event stream) | as the SDK emits |
| Quartermaster | research runner | event `research.requested` | when a brief lacks admissible claims |
| Room runtime | research runner | event `research.requested` | when a resident's action is "go and check" |
| Room runtime | language model | call | one controller call per resident step; one verifier call per citation set |
| Steward | tools (read state, read chronicle, read room artifacts, read substrate neighbourhood) | read | per turn |
| Steward | Ledger | event `steward.proposal.*` | per turn |
| Reducer | Steward | event `steward.receipt` (outcome of an earlier proposal) | when an outcome is known |
| Gates | vision model | call | per generated take (through the SDK's gate hook) |
| Scribe | language model | call | one sentence per visible entry |
| Projector | Chart, Inventory | read | per visit |

Two rules make this graph safe:

- **Modules never call each other synchronously.** They emit events. The only synchronous calls are to ports (model, search, SDK) and reads of state. This is what lets any module be replayed from the Ledger alone.
- **The reducer is the only writer of engine state.** Modules produce events; the reducer folds them. A module that "writes" a table in the table above does so by emitting an event that the reducer applies. This is the same discipline as the existing `world_delta` lifecycle, applied everywhere.

## 5. The Steward's place in the graph

The Steward is deliberately off the critical path of everything. It receives a digest, not a firehose; it produces proposals, not writes; it is woken by debounced event classes and a backing-off heartbeat, not by every swipe. `10-CORE-AGENT.md` gives its full design. Here is only its interface.

```mermaid
flowchart LR
  subgraph in["What wakes it"]
    w1["event classes:<br/>voluntary marks crossing a line<br/>structure proposals pending<br/>room artifacts gated<br/>research completed<br/>receipts of its own proposals<br/>Ask with world scope"]
    w2["heartbeat with backoff"]
    w3["night session"]
  end
  subgraph turn["One turn"]
    t1["compile context:<br/>memory blocks + digest since last wake + receipts"]
    t2["≤ 6 tool steps: read accounts, chart, substrate, rooms, chronicle"]
    t3["write proposals"]
    t4["edit memory blocks · append journal"]
  end
  subgraph out["What it may emit"]
    o1["research.requested"]
    o2["probe.requested for a frontier"]
    o3["structure: endorse or veto with a name and reason"]
    o4["room.open or room.priority"]
    o5["night.allocation within the cap"]
    o6["invitation.draft"]
    o7["hypothesis.proposal typed per D-004"]
  end
  in --> turn --> out
```

Everything on the right is a typed event that the reducer validates. The Steward cannot rank, publish, spend beyond its allocation, or write a place.

## 6. Failure and recovery

- **Crash during a job:** the lease expires, another worker (or the same one after restart) re-leases the job and resumes from the last journaled step. Model calls are steps; a completed step's output is stored and not re-requested.
- **Crash between event append and reducer fold:** the reducer's cursor is behind the tail; on restart it folds the events it missed. Folding is idempotent per event id.
- **Model returns garbage:** the proposal fails schema or evidence validation; the reducer records `proposal.rejected` with the reason; the module's budget is charged; nothing else changes.
- **SDK late result after cancellation:** quarantined by the SDK's own fencing; KnowScroll records the cost and does not attach the asset (`15-VIDEO-SDK-INTEGRATION.md`).
- **Privacy reset:** increments the user's epoch; every module checks the epoch on wake; pending jobs with the old epoch abort at their next step; the SDK is told `invalidate({scope: 'epoch:n'})`.
- **Provider outage:** research and production degrade to "not now"; the Composer serves from ready inventory; the Quartermaster records a supply gap, which is never interpreted as disinterest.

## 7. Boundaries the drift rule should enforce

The repository already has `pnpm drift` for module boundaries. The new boundaries to add:

- Only `reducer` writes engine tables. Any other module writing a table outside the job/receipt tables fails the build.
- `composer` imports nothing from `providers`. A model call in the Composer fails the build.
- `steward`, `rooms`, `research` import the language-model port only through `providers`; they never import a vendor SDK.
- `quartermaster` is the only importer of the Video Harness SDK.
- `projector` reads only tables marked shareable; a query touching `attention_account`, `hypothesis`, `event` with a user other than the caller fails the build (extends D-001's scoping rule).

## 8. Where this departs from the existing documents

- The existing `ARCHITECTURE.md` §9 describes a fast loop and a slow loop. This design keeps both but makes the slow loop **event-driven with a heartbeat** rather than a periodic pass, and splits it into named modules with distinct wake rules, so "the world evolves while away" is a specific set of subscriptions and a budget, not one nightly pass.
- The existing `2026-09-08-CORE-ENGINE.md` describes five authorities and three clocks. Those survive as the store table in `01-OVERVIEW.md` §4 and the clock table in §3 above. What is new is the **Attention Accounts** layer beneath hypotheses (`06-USER-WORLD-MODEL.md`), the **Steward** as a single persistent agent with a bounded interface (`10-CORE-AGENT.md`), the **Quartermaster** as an explicit demand-and-inventory planner (`15-VIDEO-SDK-INTEGRATION.md`), and the **Dispatcher** with Headlong-style wake semantics.
- D-011 chose "a nightly bounded tick, not Headlong" and queued a Headlong-style resident as a later experiment. This design keeps the night tick as one of the clocks and replaces the queued experiment with a definite answer: residents are **event-woken subscribers with journals**, never perpetual loops. What Headlong got right (trajectory as a DAG, observations in one stream, coalescing wakes, backoff) is borrowed; the perpetual self-trigger and the shell-only tool are not.
