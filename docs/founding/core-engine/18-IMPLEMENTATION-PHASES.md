---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: A proposed sequencing inside the README's three phases (D-017: nothing cut, order is the only freedom). Not a plan of record until the shape is agreed (19-OPEN-QUESTIONS.md).
---

# Implementation sequencing: what to build in what order, and what proves each step

D-017 fixes the phases: validation gate → Phase 1 (a universe that learns) → Phase 2 (living worlds) → Phase 3 (worlds collide). This document places the engine's modules inside those phases as slices, each with the proof that it works. The order is chosen so that every slice can be exercised by **replay** before it is exercised by a person, and so that no paid generation is needed until the Quartermaster exists.

## 1. Before anything: the replay harness

The first thing to build is not a module. It is the ability to run scripted histories through the engine into a scratch database and assert outcomes (`16-…` §4). Every slice below adds scenarios to it. It needs the Ledger and the reducer, nothing else, so it comes with E0.

## 2. Slices

```mermaid
flowchart LR
  E0["E0 Ledger · Dispatcher · Reducer · Accounts · replay harness"] --> E1["E1 Composer · cold start · sightings and planets"]
  E1 --> E2["E2 Cartographer full · Chart · Chronicle"]
  E2 --> E3["E3 Steward"]
  E1 --> E4["E4 Quartermaster · Video Harness SDK"]
  E3 --> E5["E5 Rooms · Residents · Keeper · Verifier"]
  E4 --> E5
  E2 --> E6["E6 Projector · visits · Blend"]
  E5 --> E6
```

| Slice | Phase | Builds | Depends on | Proof |
|---|---|---|---|---|
| **E0** | 1 | `event`, cursors, subscriptions, the dispatcher with fifo/coalesce/watchdog, the reducer, Accounts with episodes, marks, routes, mass and state lines; `session_state`; the replay harness | nothing | replay: the ten scripted users of `16-…` §4 produce the expected account states; the nightly replay-diff is zero |
| **E1** | 1 | the Composer with all families that need no rooms or friends (continue, deepen, bridge, frontier, revisit, challenge, timely, seed), gates, utility, slate selection, family posteriors, receipts, "Why this appeared"; cold-start door grid; sightings and planet birth (the Cartographer's birth rule only) | E0, seed library | journeys A, B, G; replay: autoplay user forms no place; offered-only user forms places but never a system; receipts reconstruct every window |
| **E2** | 1 → 2 | the full Cartographer: regions, ignition, split, merge, moons, load-bearing, holes, ruins, dormancy, rediscovery, galaxies; persistence and rate limits; the model naming call; the Chronicle and Scribe | E1 | journey D, E (structure half); replay: the twelve-day Technology ignition; narrow-deep and broad-shallow users |
| **E3** | 2 | the Steward: journal, memory blocks, digest generator, wake rules, tools, night session, calibration block; Ask on the fast path | E2 | replay: a scripted month yields proposals with receipts; the calibration block reports hit rates; empty-digest nights call no model; the Steward cannot emit any event outside its schema (contract test) |
| **E4** | 2 | the Quartermaster: three horizons, briefs, pools, lanes, readiness, the SDK mirror, cancellation, epochs, cost reservation; the ks:epistemic gate registration | E1, the harness's `warm`/`run`/`estimate` | journey C; S-4/S-5 through the SDK; the session-start burst measured (time to first playable branch); a privacy reset during a render quarantines the late result |
| **E5** | 2 | rooms, residents, visitors, Keeper, Verifier, credits, night episodes, artifacts and escape, the invitation card | E3, E4 | journey E (room half); replay: ten agents repeating one source yield one family; the disagreement floor summons a visitor; a room with no marks goes dormant and costs nothing; an artifact reaches inventory only through gates |
| **E6** | 3 | the Projector: visibility policy, projections, visits, the social family, Blend computation and Blend Cable, shared rooms, revocation | E2, E5 | journey F; S-21 extended (`13-…` §8); replay: friend-shown continent expires without own return and becomes a place with lineage after one |

## 3. What each slice does not need

- E0–E2 need **no paid calls** except the Cartographer's naming call (a few hundred tokens a day) and no video.
- E3 needs the text plan only.
- E4 is the first slice that spends fal dollars, and it can be proven against the harness's `estimate` and a stub provider before any real generation.
- E5 needs the text plan and, for animated artifacts, E4.
- E6 needs nothing new from providers.

## 4. Policy tables from day one

Every threshold in `06-…`, `07-…`, `08-…`, `14-…`, `15-…` lives in a versioned `policy_version` row, not in code. The replay harness runs the scripted users against the current policy; changing a threshold is a policy change with a replay report attached. This is what makes the bench values in this folder safe to start with.

## 5. What is deliberately not in any slice

- A learned ranker (waits for tens of thousands of logged windows and an off-policy evaluation).
- Leiden over the route layer (waits for a place with ≥ 40 routed concepts; the substrate hierarchy does the work until then).
- A perpetual agent loop of any kind.
- A second recommendation system for the Cable, for rooms, or for blends.
- A queue, a broker, or a service split.

## 6. How this maps to the existing decisions

| Decision | Effect of this sequencing |
|---|---|
| D-001 SQLite | unchanged; the Ledger is a table |
| D-002 job table | unchanged; jobs gain a `step_journal` for durable steps |
| D-004 rules first | E1's birth rule and E2's gates are the rules; the Steward's hypotheses arrive in E3 through the same proposal gate |
| D-005 AI SDK, job table as harness | unchanged for research and gates; the Steward and residents are jobs with journaled steps, not an agent framework |
| D-006 model routing | unchanged; residents' `model_tier` maps to the family |
| D-011 night tick | the night session in E3 is the tick; the queued "Headlong-style resident" becomes E5's residents, which are event-woken |
| D-014 caps | pools are sub-caps; nothing here raises a cap |
| D-015 seed library first | E1 depends on it |
| D-017 whole README in order | slices sit inside the phases; nothing is cut |

Any of these that the owner wants changed becomes a new decision citing this folder; none is changed by this folder.
