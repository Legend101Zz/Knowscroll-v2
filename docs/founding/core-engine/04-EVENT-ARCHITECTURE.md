---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Event names are proposals; the shape of the envelope is the contract.
---

# Event architecture: the Ledger, subscriptions, and wake rules

Everything the engine knows happened is an event. Everything the engine decided is an event. Everything a model proposed, and what the reducer did with the proposal, is an event. This document defines the envelope, the topics, the ordering rules, the subscription language, and the two wake semantics.

## 1. Why one log

The alternatives were considered and rejected:

- **Separate queues per module** (a research queue, a room queue, a generation queue): each module would need its own audit trail, and "why did this happen" would require joining five logs. The existing `observation_event`, `world_delta`, `agent_message`, `generation_receipt` tables in `ARCHITECTURE.md` §7 are exactly this fragmentation; they remain as *projections* but the source of truth becomes one ordered log.
- **A message broker** (Redis streams, NATS): a second daemon for five users, and job state would leave the transaction that writes receipts. D-002 already rejected this for jobs; the same argument applies to events.
- **A persistent agent's trajectory as the log** (Headlong): correct for one agent, wrong for a system with a person, ten modules, and privacy scopes. The trajectory idea is used per agent (`10-CORE-AGENT.md`, `12-PERSISTENT-AGENTS.md`); the system log is typed.

One SQLite table with a monotonic sequence, WAL mode, and consumer cursors gives ordering, replay, and audit with nothing to operate.

## 2. The envelope

```ts
type Event = {
  seq: number;                 // monotonic per database; the only ordering
  id: string;                  // ulid; idempotency key
  at: string;                  // event time (ISO)
  ingested_at: string;         // when the engine saw it
  user_id: string | null;      // null for shared-substrate and system events
  epoch: number;               // the user's privacy epoch at emit time
  scope: { kind: 'universe'|'place'|'room'|'branch'|'session'|'blend'|'substrate'|'system'; id: string };
  type: string;                // dotted topic, see §3
  actor: { kind: 'person'|'module'|'resident'|'steward'|'sdk'|'clock'|'friend'; id: string };
  cause: string[];             // ids of events that caused this one (the causal chain)
  context: { origin: 'own'|'visit'|'blend'|'shared_item'|'room'|'system'; via?: string };
  payload: object;             // typed per event type (zod)
  receipt?: string;            // model_receipt or generation_receipt id, when a model or provider was involved
};
```

Three fields carry most of the design:

- **`cause`** makes "Why this appeared" a graph walk and makes every structural change traceable to the observations that produced it.
- **`context.origin`** is how social exposure is kept out of personal evidence (`13-SOCIAL-BLEND.md`): the Accounts module reads it and routes the event to the social ledger instead of the attention ledger.
- **`epoch`** is how a privacy reset fences late work: a consumer compares the event's epoch to the user's current epoch and drops stale work.

## 3. Topics

Topics are dotted and hierarchical so subscriptions can match by prefix.

| Prefix | Emitted by | Examples |
|---|---|---|
| `obs.` | ingest (the person) | `obs.offered`, `obs.visible`, `obs.played` (with visible interval), `obs.skip`, `obs.branch_request` (kind), `obs.keep`, `obs.ask`, `obs.enter_world`, `obs.return_to_place`, `obs.prediction`, `obs.thought` (in a room), `obs.correction` (wrong connection, less like this), `obs.useful`, `obs.mute`, `obs.session.start`, `obs.session.end` |
| `serve.` | Composer | `serve.window` (receipt: families, probabilities, exclusions, quotas), `serve.branch` (explicit request resolved) |
| `account.` | Accounts | `account.updated` (coalescing), `account.line_crossed` (which state line, which concept) |
| `episode.` | Accounts | `episode.opened`, `episode.closed` (the clustering of events into one evidence episode) |
| `structure.` | Cartographer | `structure.proposal`, `structure.evaluated`, `world_delta.committed`, `world_delta.rejected` |
| `hypothesis.` | rules, Steward via reducer | `hypothesis.proposed`, `hypothesis.updated`, `hypothesis.decayed` |
| `supply.` | Quartermaster | `supply.forecast`, `supply.brief.created`, `supply.gap`, `readiness.changed` |
| `sdk.` | Video Harness SDK (mirrored) | `sdk.job.*`, `sdk.gate.verdict`, `sdk.render.playable`, `sdk.warm.ready`, `sdk.budget.metered` |
| `research.` | research runner | `research.requested`, `research.completed`, `claim.added`, `source.added`, `claim.corrected` |
| `room.` | Room runtime | `room.opened`, `room.thread.opened`, `room.post`, `room.position.changed`, `room.test.proposed`, `room.artifact.created`, `room.ladder.moved`, `room.episode.started`, `room.episode.ended`, `room.quiet`, `room.dormant` |
| `resident.` | Room runtime | `resident.woke`, `resident.rested`, `resident.commitment.made`, `resident.commitment.due` |
| `steward.` | Steward | `steward.woke`, `steward.proposal.<kind>`, `steward.memory.edited`, `steward.slept` |
| `proposal.` | reducer | `proposal.accepted`, `proposal.rejected` (reason) |
| `gate.` | Gates | `gate.verdict`, `publish.state.changed` |
| `chronicle.` | Scribe | `chronicle.entry` (visibility: quiet, card, none) |
| `social.` | Projector | `social.visit.started`, `social.seen` (friend's item viewed), `social.share`, `blend.created`, `blend.ended` |
| `clock.` | launchd | `clock.hour`, `clock.heartbeat`, `clock.night` |
| `policy.` | operator | `policy.version`, `epoch.incremented`, `budget.changed` |

## 4. Ordering and idempotency

- **Order is `seq`.** Event time (`at`) is data; consumers never sort by it.
- **A consumer has one cursor** (`consumer_cursor(name, seq)`), advanced only after its work for that event is durably done. Restart resumes from the cursor.
- **Folding is idempotent per event id.** The reducer keeps `applied(event_id)`; an event applied twice is a no-op. This is what makes replay safe.
- **A module that emits in response to an event includes that event's id in `cause`.** Loops are detected by depth: a cause chain longer than 32 is rejected and alarmed.

## 5. Subscriptions

A subscription is a row, not code:

```ts
type Subscription = {
  subscriber: string;                 // 'accounts' | 'cartographer' | 'steward' | 'resident:r_17' | ...
  filter: {
    types: string[];                  // prefixes: ['obs.', 'social.']
    user_id?: string;                 // residents and the Steward are per universe
    scope?: { kind: string; id?: string };
    predicate?: string;               // small expression over payload, e.g. "payload.kind == 'branch_request'"
  };
  mode: 'fifo' | 'coalesce';          // §6
  debounce_ms?: number;               // for coalesce: wait this long for more before waking
  watchdog_secs?: number;             // if set, synthesize an idle wake after this much silence
  run: 'inline' | 'job';
  max_pending: number;                // fifo cap; then backpressure
};
```

Residents subscribe with `scope: {kind:'room', id}` plus predicates like "payload.thread_id in my_threads or payload.addressed_to == me". The Steward subscribes to a short list of event *classes* (`06-…` and `10-…` list them), not to `obs.*` in general. The Composer does not subscribe to anything; it reads state on request.

## 6. Two wake semantics

This is the part borrowed from Headlong's thinker dispatch, because it solves a real problem: a busy agent must neither miss a direct message nor replay a thousand "state changed" pings.

```mermaid
flowchart LR
  E["event matches subscription"] --> M{"mode"}
  M -->|fifo| Q["append to pending queue<br/>max_pending, else backpressure"]
  M -->|coalesce| C["replace pending wake<br/>last wins"]
  Q --> B{"subscriber busy?"}
  C --> DB["debounce timer"]
  DB --> B
  B -->|no| W["wake now"]
  B -->|yes| P["wake when current run ends"]
  IDLE["watchdog: quiet > watchdog_secs"] --> W
```

- **FIFO** for things that deserve individual handling: a person's branch request, a message addressed to a resident, a job result, a receipt for a proposal.
- **Coalesce** for "you should look again": account updates, chart changes, substrate changes, readiness changes. The wake payload is not the event; it is "there is news", and the module reads state.
- **Debounce** exists so that a person swiping ten times in a minute produces one Steward wake, not ten. The Steward's coalesce debounce is 90 seconds; a resident's is 5 minutes; the Cartographer's is 10 minutes.
- **Watchdog** is the only source of unprompted activity. It fires for the Steward (backing off, `03-ARCHITECTURE.md` §3) and for each Room's Keeper (weekly, to decide whether the room goes dormant). Residents do not have watchdogs; they wake on events or on the night allocation.

## 7. What is a "session"

Client sessions matter for the Composer and for episodes:

- `obs.session.start` is emitted when the client foregrounds after ≥ 30 minutes away; `obs.session.end` after 5 minutes of no observation.
- **Session state** (`05-DATA-STATE-MODEL.md` §4) is a small row updated inline: branch stack, the last 20 concepts seen with timestamps, fatigue counters per place and per form, the branch horizon (predicted probabilities of each branch kind on the current item), the current scope (universe, a place, a room, a blend).
- An **episode** is the unit of evidence: all events within one session that share a root encounter or a branch chain, closed when the person moves vertically twice or 30 minutes pass. Ten actions around one reel are one episode; the Accounts module caps what one episode can contribute (`06-USER-WORLD-MODEL.md` §3).

## 8. The privacy epoch in the log

A reset does not delete the log. It:

1. appends `epoch.incremented` for the user;
2. tombstones the payloads of the user's `obs.*`, `hypothesis.*`, `steward.*`, `room.*` (private rooms) events older than the new epoch, leaving envelopes for audit where policy permits;
3. deletes derived state (accounts, chart, hypotheses, Steward memory, private room state) through a dependency index;
4. calls the SDK's `invalidate({scope:'epoch:<old>'})`;
5. lets every consumer drop pending work whose `epoch` is old at its next step.

Shared substrate events (claims, sources) are not personal and survive. A room the person shared with a friend follows the room's ownership rule, not the resetting person's epoch.

## 9. Why not derive everything from the log at read time

Because serving needs sub-100 ms answers and the log is long. The stores in `05-DATA-STATE-MODEL.md` are **materialized views of the log**, and any of them can be rebuilt by replaying from `seq = 0` with the same reducer version. That property is the test: a nightly job replays the last 7 days into a scratch database and diffs it against live state. A diff is a bug in a reducer, and it is caught before it becomes a mystery in the universe.
