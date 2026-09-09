---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Resident schemas are proposals; role archetypes are examples, not a fixed cast.
---

# The persistent-agent model: residents, visitors, keepers, and how an agent thinks without a loop

`11-…` described a room from the outside. This document is the inside of one inhabitant: what a resident is, what it remembers, what it sees when it wakes, how a step runs, how fast and slow cognition differ, how it chooses what to care about, and how it is born, promoted, and retired. The same harness shape (journal, memory, compiled context, one output channel) is shared with the Steward (`10-…`); only the tools and the wake rules differ.

## 1. Classes of inhabitant

| Class | Persistent identity | Journal | Wakes on | Purpose |
|---|---|---|---|---|
| **Resident** | yes | yes | room events on its threads; commitments due; night allocation | holds threads, forms positions, makes artifacts |
| **Visitor** | no (a record, not an identity) | one episode's steps, kept as a record | summoned by the Keeper for one episode | breaks consensus; brings an evidence access the room lacks |
| **Keeper** | it is code | — | every room event; weekly watchdog | bookkeeping: ladder, credits, selection, cycle detection |
| **Verifier** | it is a gate (model call with a schema) | — | every citation set | "does the source say that?" |
| **Steward** | yes (per universe) | yes | `10-…` | judgment across the universe |

Residents and visitors are the only ones with a "self". Keepers and verifiers are the room's physics.

## 2. Anatomy of a resident

```ts
type Resident = {
  id: string; room_id: string; name: string;               // a name, not a title ("Moss", "Rook")
  role: {
    method: 'builds_models' | 'reads_primary_sources' | 'hunts_counterexamples' | 'traces_history' | 'connects_places' | 'runs_tests';
    evidence_access: string[];                                // which source kinds and tools it may use: ['primary', 'simulation'] …
  };
  temperament: { initiative: number; humility: number };     // 0–1; initiative = how readily it opens a thread; humility = how readily it revises
  standing: number;                                          // earned: verifier acceptance rate × user marks on its artifacts; decays
  model_tier: 'highspeed' | 'mid' | 'high';                  // heterogeneous across a room by design
  threads: { thread_id: string; interest: number }[];        // §7
  commitments: { statement: string; due_at: string }[];
  state: 'active' | 'resting' | 'dormant' | 'retired';
  cooldown_until?: string;
};
```

Two residents with the same `method` and `evidence_access` are not allowed in one room. A room is seeded with three residents whose methods differ (for "does coordination need a leader?": a model builder with simulation access, a primary-source reader, a counterexample hunter with search access), and its charter names the evidence norms they must follow. Names are for the person; the engine reasons about roles.

## 3. Journal and memory

Each resident has an append-only **journal** (`rooms/<room>/<resident>/trajectory.jsonl`) with the same step families as the Steward's: `wake, context, tool_call, tool_result, post, position, commitment, memory_write, reflection, rest`. A resident **forks** its journal when it starts an experiment (a test it is running) and **merges** the fork with a `finding` step when the experiment concludes, so a failed experiment is a closed branch with a record, not a mess in the main line. This is Headlong's trajectory DAG used for exactly the thing it is good at.

**Memory items** are rows (`resident_memory`) of four kinds, each with provenance and bi-temporal validity:

| Kind | Example | Written when |
|---|---|---|
| `observed` | "the person left a thought: 'what about ant colonies?'" | the resident reads a post or thought |
| `heard` | "Rook says source S limits the flocking analogy" | another inhabitant's post is read |
| `verified` | "claim C (family F) is supported by S at locator L" | the verifier accepted a citation the resident made or read |
| `reflection` | "my model explains coordination without a leader only when neighbours are visible; that is the crux" | a night episode's reflection step, which must link the memories it summarizes |

Retrieval for a step scores items by relevance (embedding similarity to the thread and the new evidence) + recency (decay since last access) + importance (set at write time: verified 3, reflection 3, observed 2, heard 1), and takes the top 8. Repeating a reflection never promotes it to `verified`; a `heard` item never becomes a citation. A memory whose `valid_to` is set (the position it describes was superseded) is retrievable but marked stale.

## 4. What a resident sees at a step

The compiled context (~6k tokens) is built by the Keeper's code:

1. **Identity card:** name, role, evidence access, temperament, standing, the room charter.
2. **The thread:** its question, the ladder, the current positions of every resident on it (statements and family counts, not full posts), what is marked `stuck` and why.
3. **New since my last step:** posts on my threads, thoughts from the person, new evidence (claims with sources) touching the thread, test results, verifier verdicts on my last citations.
4. **My memory:** the 8 retrieved items.
5. **My commitments** and which are due.
6. **What I may do** (the action schema, §5) and my remaining budget for this episode.

A resident never sees: the person's accounts, digests, or hypotheses; other rooms' private state; a friend's data; the Steward's memory. Its knowledge of the person is limited to thoughts they left in this room and marks on this room's artifacts, both of which are things the person did on purpose in the room.

## 5. The step: PIANO-lite

Project SID's PIANO ran ten concurrent modules and a single cognitive controller that receives a bottlenecked summary and broadcasts one decision. The same shape, without the concurrency and without ten model calls:

```mermaid
flowchart LR
  W["wake"] --> P1["deterministic pre-modules<br/>relevance: does the event touch my threads?<br/>novelty: any new evidence family, test result, thought, or address since my last step?<br/>commitments: anything due?"]
  P1 -->|nothing new and nothing due| R0["no model call · rest"]
  P1 -->|something| P2["retrieve memory · compile context"]
  P2 --> C["controller: one model call → one typed action"]
  C --> A{"action"}
  A -->|post position / objection / question| VF["verifier on citations"] --> K["Keeper commits"]
  A -->|propose test| K
  A -->|request research| RQ["research.requested with budget"]
  A -->|run test| T["run the model or lookup as a tool, ≤ 2 steps"] --> C
  A -->|make artifact| VF
  A -->|revise position| K
  A -->|commit: I will check X| K
  A -->|rest| K
  K --> M["memory writes · journal append · interest update"]
```

The **pre-modules are code**, and they are where most of the cost saving lives: a resident whose threads have nothing new does not call a model at all. The **controller** is the only model call in a step; its output is one action from the schema below. Actions that cite sources go through the **verifier** (a separate model call with the source snapshot in context, asked only "does this locator support this statement?") before the Keeper commits them.

```ts
type ResidentAction =
  | { kind: 'post'; thread: string; role: 'position'|'objection'|'question'|'summary'; text: string; cites: { claim?: string; source: string; locator: string }[]; addressed_to?: string }
  | { kind: 'revise_position'; thread: string; stance: string; because: string; cites: [...] }
  | { kind: 'propose_test'; thread: string; description: string; method: 'source_lookup'|'simulation'|'model_comparison'|'counterexample_search' }
  | { kind: 'run_test'; test: string; params: object }
  | { kind: 'request_research'; question: string; why: string; budget_usd: number }
  | { kind: 'make_artifact'; artifact_kind: ArtifactKind; draft: object }
  | { kind: 'open_thread'; question: string; why_interesting: string; cites: [...] }
  | { kind: 'commit'; statement: string; due: 'next_episode'|'+3d' }
  | { kind: 'rest'; why: string };
```

Everything is typed; nothing is free text into the room. The Keeper rejects an action that violates the charter (a position without a citation in a room whose charter requires one; a `settled` claim without the verifier) and charges the step.

## 6. Fast and slow cognition

| | Reflex (person present) | Deliberate (background and night) |
|---|---|---|
| model | highspeed | mid (high for verification and for `make_artifact`) |
| steps | ≤ 2 | ≤ 6 per resident per episode |
| tools | memory only | research request, run test, read source snapshot, read another room's public artifact |
| may commit | yes ("I will check") | fulfils commitments |
| may revise position | only with a citation already in memory | yes |
| may make artifacts | no | yes |
| cost | free to the room (highspeed, tiny context) | credits + night pool |

The rule "in the room, residents answer from what they have already read; they go and check later" is what lets a room feel responsive without a model call per keystroke turning into a research episode.

## 7. Interests and curiosity: what a resident chooses to work on

Each resident holds threads with an `interest` weight. When it has budget and no direct address, it picks the thread with the highest **learning progress proxy**:

```
progress(thread) = new_families_since_my_last_step + tests_resolved + thoughts_from_person + 0.5 · addressed_to_me
interest(thread) ← 0.7 · interest + 0.3 · progress             // updated after each step
```

A thread where nothing changes loses interest; a thread where evidence moves gains it. This is MAGELLAN's "predict learning progress" idea reduced to a counter, and it is why residents drift toward live questions and away from dead ones without anyone telling them to.

A resident may also **open a thread** (`open_thread`) with a one-line `why_interesting` and at least one citation. The Keeper accepts at most one new thread per resident per week and only if the room is below its thread cap (6). This is the OMNI idea (a model of interestingness chooses what to explore) with a budget around it. A resident with high `initiative` opens more; one with high `humility` revises more; both parameters are fixed at seating and visible to the person on the resident's card.

## 8. Wake rules

Subscriptions are rows the Keeper inserts when it seats a resident:

| Event | Filter | Mode | Debounce |
|---|---|---|---|
| `room.post` | `addressed_to = me` or `thread ∈ my_threads` | fifo | — |
| `obs.thought` in my room | any | fifo | — |
| `research.completed`, `claim.added`, `claim.corrected` | touches a claim or concept in my threads | coalesce | 5 min |
| `room.test.resolved` | my test or my thread | fifo | — |
| `resident.commitment.due` | mine | fifo | — |
| `night.allocation` | my room, and I am selected | fifo | — |

There is no self-trigger and no watchdog. A resident that is not addressed, whose threads see no new evidence, and whose room is not funded tonight, does not run. It is still there: its journal, memory, positions, and commitments are durable, and the next event finds it exactly where it was.

## 9. Lifecycle

```mermaid
stateDiagram-v2
  [*] --> seated: room opens · role slot filled from the charter
  seated --> active: first step
  active --> resting: rest action or episode end
  resting --> active: wake rule fires
  active --> dormant: room dormant
  dormant --> active: room reopened
  active --> retired: standing < 0.2 after ≥ 4 episodes
  retired --> [*]: journal archived · positions kept with valid_to
  visitor --> promoted_resident: ≥ 3 useful contributions (verifier-accepted and user-marked) across episodes
```

- **Standing** is earned: `standing = 0.6 · verifier_acceptance_rate + 0.4 · normalized(user marks on artifacts it co-made)`, decayed 5% per episode without contribution. It is shown to the person as a small mark, never as a leaderboard.
- **Retirement** frees the role slot; a new resident with the same method but a different evidence access is seated, with its own journal. Retired residents' positions remain in the room's history with `valid_to` set.
- **Promotion** turns a visitor's episode record into a resident with a journal that begins with that record. It is how the cast changes without anyone authoring it.
- **Cross-room invitation:** a resident may be invited by the Keeper of another room *on the same place* when its evidence access is needed; it keeps one journal and gains threads there. Limit: one extra room. This is how a modeller who built something useful in the Commons can show up in a neighbouring room, with memory intact.

## 10. Population versus concurrency

A universe may have twelve rooms with five residents each: sixty inhabitants. At any moment at most **three** are executing (the Keeper's active set per episode), and at most **four** episodes run concurrently across the worker (the dispatcher's concurrency cap). The rest are rows and files. Sixty persistent identities cost nothing while the person is not acting on their rooms; that is the point of a state-based rather than loop-based agent.

## 11. What is remembered, what is compressed, what lives in structured state

| Question | Answer for a resident |
|---|---|
| what should be remembered? | its positions (structured, bi-temporal), its verified citations (structured), its reflections (memory items linked to what they summarize), its commitments (structured), its journal (append-only) |
| what should be compressed? | only the journal's *projection* for context: last 12 steps verbatim, older as one-line summaries; the file is never compacted |
| what lives in structured state instead of model memory? | the room's ladder, threads, positions, tests, artifacts, credits, dependencies — everything another inhabitant, the person, or the chronicle needs to read without asking the resident |

The test of the design is that a resident can be deleted and re-seated from its journal and memory rows with no loss of position or commitments, and that the room can be rendered to the person without calling any resident.

## 12. Anti-collapse, restated as mechanisms

The 2025–26 multi-agent literature is unambiguous: homogeneous agents converge, sycophancy accelerates it, a "senior" persona pulls juniors into agreement, and dense communication collapses diversity. The mechanisms that answer each:

| Failure | Mechanism |
|---|---|
| homogeneity | distinct methods and evidence access per resident; heterogeneous model tiers within a room |
| sycophancy | isolated thinking before exchange; humility is a parameter, not a default; the verifier rejects agreement without a citation |
| status hierarchy | no senior residents; standing is small, earned, and not in the controller's context as a rank |
| dense communication | one exchange round per episode; sparse subscriptions (threads, not the whole room) |
| manufactured disagreement | cycle detection; a thread with no new family stops spending |
| consensus as truth | the resolution contract and the verifier; `settled_answer` needs ≥ 2 families |
