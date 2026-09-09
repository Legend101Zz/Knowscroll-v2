---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Nothing here authorizes implementation, spend, or a change to steering/DECISIONS.md. Thresholds are bench values to test, not laws.
---

# The Core Engine in one document

This is the shortest complete description of the engine. Every other file in this folder expands one part of it. If you read only one file, read this one.

## 1. What the engine has to do

A person opens KnowScroll because they wanted to scroll. The engine has to answer four questions, continuously, for that person:

| Question | Who answers it | How fast |
|---|---|---|
| **What should this person see next?** | the Composer (a deterministic candidate pipeline) | milliseconds, no model call |
| **What did what they just did mean?** | the Ledger and the Attention Accounts (deterministic bookkeeping), then the Steward (one language-model agent, when it is worth waking) | milliseconds for bookkeeping, minutes to hours for interpretation |
| **What should their universe become?** | the Cartographer (a structural algorithm over a personal concept graph) | hours to days, at evaluation boundaries |
| **What should exist that does not exist yet?** | the Quartermaster (a supply planner) driving the Video Harness SDK, the research runner, and the Idea Rooms | seconds for a branch the person is waiting for, overnight for everything else |

Two more processes give the world a life of its own: **Idea Rooms** (small communities of persistent agents working on one question each) and the **Projector** (friend visits and Blends). Neither is allowed to write personal evidence.

The engine is not one model. It is an event log with ten subscribers. Nine of them are ordinary programs. One of them is a language-model agent with a memory. The rest of this document is about which is which and why.

## 2. The one rule that shapes everything

> **Algorithms decide numbers. Language models decide meaning. Every language-model output is a typed proposal that code validates before it changes anything.**

Concretely:

- Ranking, budgets, decay, eligibility, thresholds, exposure logging, and "who wakes when" are code. They are fast, auditable, replayable, and cheap.
- Naming a new place, judging whether a split is meaningful, planning a research episode, arguing inside a room, judging whether a generated reel says what its sources say, and writing the sentence on an invitation card are model calls. They are slow, expensive, and fallible.
- No model call sits in the swipe path. No model call writes a table directly. A model returns a proposal object; a reducer checks it against schema, evidence, budget, and policy; then the reducer commits an event.

This rule is why the engine can be both "alive" and explainable. Anything you see in the universe can be traced to a committed event with a cause, and the model's part in that cause is a recorded proposal with its inputs.

## 3. The runtime, as processes

On the owner's machine this is two OS processes plus a scheduler, exactly as the repository already has them (`apps/api`, `apps/worker`, launchd). Inside the worker the parts below are modules that subscribe to the same event log. They are described as if they were separate services because that is how to think about them and how they would split if the product ever grew.

```mermaid
flowchart TB
  subgraph Client["Client (web or Android)"]
    UI["Universe · Cable · Scroll · Room · Friend views"]
  end

  subgraph API["api process — request/response, no model calls"]
    ING["Event ingest"]
    COMP["Composer<br/>feed pipeline"]
    PROJ["Projector<br/>visits and blends"]
    WHY["Why this appeared"]
    ASK["Ask<br/>fast model path"]
  end

  subgraph LOG["The Ledger — one append-only event table with consumer cursors"]
    EV[("event")]
  end

  subgraph WORKER["worker process — event-driven modules over the job table"]
    RED["Reducer<br/>folds events into state"]
    ACC["Attention Accounts<br/>decayed per-concept tallies"]
    CART["Cartographer<br/>universe evolution"]
    QM["Quartermaster<br/>demand forecast · inventory · briefs"]
    RES["Research runner<br/>bounded search-and-claim episodes"]
    ROOM["Room runtime<br/>residents · keeper · verifier"]
    STEW["Steward<br/>the one persistent agent"]
    GATE["Gates<br/>epistemic · quality · publication"]
    SCRIBE["Scribe<br/>chronicle"]
  end

  subgraph EXT["External capabilities behind ports"]
    CUT["Video Harness SDK<br/>in-process"]
    SEARCH["Search and fetch"]
    LLM["Language and vision models"]
  end

  subgraph STATE["Durable state (SQLite, one file)"]
    SUB[("Substrate<br/>concepts · claims · sources")]
    CHART[("Chart<br/>places · anchors · lineage")]
    INV[("Inventory<br/>encounters · branches · capsules · readiness")]
    ROOMS[("Rooms<br/>questions · residents · artifacts")]
    MEM[("Steward memory<br/>journal · memory blocks")]
    HYP[("Hypotheses")]
  end

  UI -->|observations| ING --> EV
  UI -->|window request| COMP
  COMP --> INV & ACC & CHART
  COMP -->|selection receipt| EV
  EV --> RED --> ACC & CHART & INV & ROOMS
  EV --> CART --> CHART
  EV --> QM --> CUT
  EV --> ROOM --> LLM & RES
  EV --> STEW --> LLM & MEM
  STEW -->|typed proposals| EV
  ROOM -->|typed artifacts| GATE --> INV
  CART -->|world deltas| EV
  RES --> SEARCH & SUB
  CUT -->|verdicts · playable| EV
  EV --> SCRIBE
  CLOCK["Clock<br/>heartbeat · night · decay"] --> EV
  PROJ --> CHART & INV
  ASK --> LLM
```

What is running at any moment:

- **Always:** the api process (serving), the worker's job loop (polling the job table every 500 ms as D-002 says), and a subscription dispatcher inside the worker that hands new events to the modules that asked for them.
- **Only when an event arrives:** the Reducer, the Attention Accounts update, the Quartermaster's fast path, the Room runtime's reflex path, the Steward's event wake (debounced).
- **Only on a clock:** the Steward heartbeat (backs off when nothing happens), the night session (03:00, D-011), the decay sweep (hourly, arithmetic only), the coverage planner (nightly).
- **Never continuously:** no agent self-triggers in a loop. There is no process that "keeps thinking" while nobody is there. Persistence lives in state, not in a running loop.

## 4. What is persistent

Everything below survives a restart, and nothing else does.

| Store | What it holds | Who writes it | Who reads it |
|---|---|---|---|
| **Ledger** (`event`) | every observation, selection receipt, delta, artifact, job outcome, proposal, and policy change, in order, with cause links | ingest, reducers, modules (through the reducer) | everyone, through cursors |
| **Substrate** | shared concepts, typed relations, claims, sources, corrections — the "sky" that is larger than any one universe | research runner, verifier | Composer, Cartographer, rooms, Steward |
| **Attention Accounts** | per user × concept: decayed tallies of exposure, marks, episodes, returns, social-seen; derived mass and gravity | the Reducer only | Composer, Cartographer, Quartermaster, Steward |
| **Chart** | per user: places (planet, region, system, galaxy, moon, hole, frontier), their concept anchors, lineage, layout hints, state | the Cartographer only (through deltas) | Composer, client, Projector |
| **Hypotheses** | per user: typed, evidence-linked, decaying interpretations (D-004 contract) | rules and the Steward (through proposals) | Composer's explanation path, Steward |
| **Inventory** | encounters, branches, capsules, readiness, briefs, verdicts, receipts | Quartermaster, gates, the SDK's events | Composer |
| **Rooms** | question ladder, threads, positions, artifacts, residents' journals and memories, budgets | Room runtime (through the reducer) | client, Steward, Composer (artifacts only) |
| **Steward memory** | one journal (append-only jsonl trajectory) and a handful of pinned memory blocks | the Steward | the Steward |
| **Social** | projections, blends, visits, social marks | Projector | Composer, client |

Model outputs are never persisted as truth. They are persisted as **proposals with receipts** in the Ledger, and the reducer's decision about each proposal is a separate event.

## 5. What the language model controls, and what it does not

| The model does | The model does not |
|---|---|
| propose research questions and plans; extract claims from fetched pages | rank the feed |
| name a new place, and say in one sentence why a split is meaningful; veto a split that is numerically valid but semantically empty | decide that a split happens (the Cartographer's gates do) |
| argue, revise a position, propose a test, write an artifact inside a room | settle a question (a verifier and an evidence contract do) |
| judge whether a generated reel shows what its sources say (witness and epistemic gates) | publish (a publication policy does) |
| write the invitation card and the chronicle sentence | decide which events are worth a card (a threshold does) |
| allocate the night budget across rooms, research, and production, within a cap | change the cap, the decay rate, or any ranking weight |
| answer "Ask" | write attention accounts from the answer |

## 6. The path of one watched reel

This is the trace the rest of the folder is built to make possible. Every arrow is a real event or a real call.

```mermaid
sequenceDiagram
  autonumber
  participant U as Person
  participant C as Client
  participant A as api · Composer
  participant L as Ledger
  participant R as worker · Reducer
  participant AA as Attention Accounts
  participant CG as Cartographer
  participant QM as Quartermaster
  participant V as Video Harness SDK
  participant RM as Room runtime
  participant S as Steward

  U->>C: watches reel R (18 s of 20), swipes right: "go deeper"
  C->>A: observation: played R 18s · branch_request deepen(R)
  A->>L: append events (with the selection receipt that put R on screen)
  A->>A: resolve deepen(R): ready branch in inventory? yes → serve · no → honest preparing state
  L-->>R: new events (cursor)
  R->>AA: fold: episode e17 gains a voluntary mark (branch) on concepts of R
  R->>L: append account.updated (deterministic)
  L-->>CG: account.updated crosses a watch threshold for place P
  CG->>CG: evaluate P: viable children? routes? persistence?
  CG->>L: structure.proposal (or nothing)
  L-->>QM: branch_request + horizon change
  QM->>V: warm({candidates: [deepen(R) T2, oppose(R) T2, example(R) T1], pool: session})
  V-->>L: render.playable(deepen) after ~25 s (if it was not ready)
  L-->>RM: room.subscribe match: R's question is Room Q's question → resident with that thread gets a coalesced wake (later, not now)
  L-->>S: debounced wake in ≥90 s: digest says "3 voluntary marks on P today, 1 pending structure proposal"
  S->>L: proposal: endorse structure proposal with a name and a reason · propose research on the deepen thread
  L-->>R: reducer validates, commits world_delta · Scribe writes the chronicle line
  U->>C: next session: sees "Technology now has two places you keep returning to" with a receipt
```

What did **not** happen: no model was called to serve the next reel; the Steward did not run when the swipe happened; the room did not start talking because a reel was watched; no attention was credited for the 18 seconds by themselves — it was the branch request (a voluntary act) that produced a mark. The 18 seconds are recorded as exposure and used only to say "this was actually seen".

## 7. The five layers, in one table

The user's framing of "immediate feed decision, short-term interest, long-term world modelling, exploration, world evolution, agent activity, content generation" is right. In this design they are five layers with different clocks and different authorities.

| Layer | Clock | State it owns | What it may conclude | What it may not conclude |
|---|---|---|---|---|
| **L0 Serving** | per request | the served window and its receipt | "these eight are eligible and were shown in this order with these probabilities" | anything about the person |
| **L1 Session** | per event | session state: branch stack, recent concepts, fatigue counters, branch horizon | "in this session they keep asking for mechanisms" | that this is durable |
| **L2 Attention Accounts** | per event, decayed hourly | per-concept tallies and mass | "this concept has 4 episodes over 3 days with 2 voluntary marks and no social origin" | why |
| **L3 Structure** | evaluation boundaries | the Chart | "these two regions are each independently viable and connected by used routes" | that the person understands either |
| **L4 Interpretation** | event-woken and nightly | hypotheses, the Steward's journal, research and probe proposals | "the kept question in Room Q and the returns to P share a premise worth researching" | a personality, a diagnosis, mastery |
| **L5 Supply and Life** | continuous under budget | inventory, briefs, rooms | "P will probably be visited tomorrow and has one ready encounter; make one more" | that supply means interest |

## 8. Reading order for the rest

1. `02-RESEARCH-FINDINGS.md` — what was studied and where this design departs from the existing documents.
2. `03-ARCHITECTURE.md` — the complete runtime: modules, wake rules, what calls what.
3. `04-EVENT-ARCHITECTURE.md` and `05-DATA-STATE-MODEL.md` — the log and the stores.
4. `06-USER-WORLD-MODEL.md` and `07-UNIVERSE-EVOLUTION.md` — the numbers and the structure.
5. `08-RECOMMENDATION.md` and `09-INTERDIMENSIONAL-CABLE.md` — what appears next.
6. `10-CORE-AGENT.md` — the Steward.
7. `11-IDEA-ROOMS.md` and `12-PERSISTENT-AGENTS.md` — the living part.
8. `13-SOCIAL-BLEND.md`, `14-QUALITY-ANTI-SLOP.md`, `15-VIDEO-SDK-INTEGRATION.md`.
9. `16-FEEDBACK-LOOPS.md`, `17-SCALING-COST.md`, `18-IMPLEMENTATION-PHASES.md`, `19-OPEN-QUESTIONS.md`, `20-WORKED-TRACES.md`.
