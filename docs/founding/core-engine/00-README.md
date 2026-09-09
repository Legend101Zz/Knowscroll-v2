---
status: proposed
authority: index
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: The index for this folder. This folder is a new design of the Core Engine from first principles. It does not modify the existing founding documents or steering/DECISIONS.md; it proposes. The earlier 2026-09-08-CORE-ENGINE.md and 2026-09-08-RESEARCH.md remain as prior thinking and are cited where this design departs from them.
---

# KnowScroll Core Engine v2

**The engine in one paragraph.** One append-only event log (the Ledger) with ten subscribers. Nine are ordinary programs: the Composer serves eight items in under 60 ms with no model call; the Accounts turn events into decayed per-concept tallies where acting is worth thirteen times watching; the Cartographer turns those tallies into planets, systems, moons, holes, and galaxies by structural rules that attention alone cannot satisfy; the Quartermaster forecasts demand and asks the video harness to make only what fills a gap; the Gates, Scribe, Projector, Keeper, and Verifier do what their names say. The tenth is the Steward: one persistent language-model agent per universe with a journal and a few pinned memory blocks, woken by events and a backing-off heartbeat, that reads a digest and emits typed proposals it can never apply itself. Idea Rooms are small worlds with three to five persistent residents who wake on events, think alone before they talk, are funded by the person's attention, and change the universe only through typed artifacts that pass the same gates as everything else. Friends' universes reach yours through a separate ledger and become yours only through your own later acts.

**The one rule.** Algorithms decide numbers. Language models decide meaning. Every model output is a typed proposal that code validates before anything changes.

## Files

| # | File | What it answers |
|---|---|---|
| 01 | `01-OVERVIEW.md` | the whole engine in one document; the path of one watched reel; the five layers |
| 02 | `02-RESEARCH-FINDINGS.md` | what was studied, what transferred, what was rejected, and twelve pushbacks on current thinking |
| 03 | `03-ARCHITECTURE.md` | processes, the dispatcher, the module table, clocks, the call graph, failure and recovery, drift boundaries |
| 04 | `04-EVENT-ARCHITECTURE.md` | the Ledger envelope, topics, ordering, subscriptions, FIFO vs coalesce vs watchdog, sessions, privacy epochs |
| 05 | `05-DATA-STATE-MODEL.md` | the nine stores, every table, the relationship diagram, sizes |
| 06 | `06-USER-WORLD-MODEL.md` | exposure, episodes, marks, Attention Accounts, mass and viability, state lines, routes, session state, the branch horizon, hypotheses |
| 07 | `07-UNIVERSE-EVOLUTION.md` | the Cartographer: sightings, planets, regions, ignition, split, merge, moons, load-bearing, galaxies, holes, ruins, dormancy, rediscovery; the state machine; a worked twelve days |
| 08 | `08-RECOMMENDATION.md` | the Composer: objective, pipeline, families, gates, utility, slate selection, exploration, cold start, the branch resolver, receipts |
| 09 | `09-INTERDIMENSIONAL-CABLE.md` | scopes, channels, where candidates come from, how watching changes state, introducing the outside, windows, the rest card |
| 10 | `10-CORE-AGENT.md` | the Steward: why one, memory tiers, wake rules, compiled context, tools, the night session, Ask, calibration, cost |
| 11 | `11-IDEA-ROOMS.md` | rooms: the ladder, three modes of life, the night episode, artifacts and escape, attention-funded cognition, the person in the room |
| 12 | `12-PERSISTENT-AGENTS.md` | residents, visitors, keepers, verifiers; journals and memory; the step; fast and slow cognition; curiosity; lifecycle; anti-collapse |
| 13 | `13-SOCIAL-BLEND.md` | the two-context rule, visits, friends as a source, Blend computation and Cable, requests in a Blend, revocation |
| 14 | `14-QUALITY-ANTI-SLOP.md` | the quality vector, gates, fingerprints, judges, three structural rules, calibration over kinds, monitors |
| 15 | `15-VIDEO-SDK-INTEGRATION.md` | the Quartermaster: three horizons, briefs, lanes and pools, continue/vary/edit, events back, cancellation, the session-start burst, cost |
| 16 | `16-FEEDBACK-LOOPS.md` | eight loops, each with a damper and a monitor; the replay test |
| 17 | `17-SCALING-COST.md` | tokens and dollars per active and idle day; concurrency; what grows; the growth path |
| 18 | `18-IMPLEMENTATION-PHASES.md` | slices E0–E6 inside the README's phases, each with its proof |
| 19 | `19-OPEN-QUESTIONS.md` | thirty-two numbered questions for the owner |
| 20 | `20-WORKED-TRACES.md` | nine event-by-event traces: watch and branch; unmet continuation; a night; a friend's continent; a Blend request; a correction; a reset; dormancy; a first session |

## Reading paths

- *What actually runs, and when?* → 03, 04.
- *What is stored?* → 05.
- *How does a planet form, and what stops it forming from autoplay?* → 06 §3–5, 07 §4, 20 T1.
- *What decides the next reel?* → 08, 09.
- *What does the language model do?* → 01 §5, 10, 07 §7, 12 §5.
- *How do rooms live without the person?* → 11 §4–7, 12 §8, 20 T3.
- *How is video made ahead of time?* → 15, 04-FAST.md in `../video-harness/`.
- *How does it avoid becoming a slop machine?* → 14, 16.
- *What will it cost?* → 17.
- *Where do I disagree?* → 02 §F, then 19.

## Names

| Name | Is |
|---|---|
| Ledger | the append-only event table and its cursors |
| Substrate, the sky | the shared concept, claim, and source graph, larger than any universe |
| Chart | one person's universe as places anchored to substrate concepts |
| Attention Accounts | per-person, per-concept decayed tallies; mass and viability |
| Episode, mark, route | the evidence unit; a voluntary act; a navigation edge |
| Composer | the feed pipeline |
| Cartographer | the universe evolution algorithm |
| Quartermaster | the supply planner over the video harness SDK |
| Steward | the one persistent agent per universe |
| Room, resident, visitor, Keeper, Verifier | an Idea Room and its inhabitants and physics |
| Gates, Scribe, Projector, Clock | publication checks; the chronicle writer; social projections; the scheduler |
| Sighting, planet, region, system, galaxy, moon, hole, ruin, station, relic moon | the place kinds |
| Channel | the visible origin of an item in the Cable |

## Diagrams

System architecture (01 §3) · runtime processes and the dispatcher (03 §1) · clocks (03 §3) · the Steward's interface (03 §5) · wake semantics (04 §6) · store relationships (05 §1) · the model stack (06 §1) · the evolution cycle (07 §3) · the place state machine (07 §8) · the recommendation pipeline (08 §2) · the branch resolver (08 §8) · Cable candidate sources (09 §3) · Steward memory tiers (10 §3) · the night session (10 §7) · the room ladder (11 §3) · a night episode (11 §5) · the resident step (12 §5) · the resident lifecycle (12 §9) · Blend computation (13 §4) · the three demand horizons (15 §2) · one session with the SDK (15 §11) · the feedback map (16 §1) · the slice graph (18 §2).

## Relationship to the existing documents

- `../README.md` (product law) is obeyed throughout; where a law is turned into a mechanism the law is cited.
- `../ARCHITECTURE.md` §7 tables are kept where they fit (05) and become materialized views of the Ledger (04 §9).
- `../2026-09-08-CORE-ENGINE.md`'s five authorities survive as the stores; its evolution cycle and inhabitant cycle are refined into 07, 11, 12; its hypotheses contract is kept and given a numeric layer beneath it (06).
- `../2026-09-08-DECISIONS-AND-EXPERIMENTS.md`'s five decisions are answered here as proposals: growth semantics (07 §1), whose inhabitants (11 §10, 12), star vs hub (07 §1), live generation (15, deferring to the harness), who defines interesting (14 §5).
- `../video-harness/` is consumed as the SDK it describes (15); nothing in this folder redesigns it.
- `../../steering/DECISIONS.md` is not modified; 18 §6 lists what each slice assumes.
