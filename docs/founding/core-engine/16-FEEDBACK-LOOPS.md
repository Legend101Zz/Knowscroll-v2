---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Every loop here has a named damper and a named monitor; a loop without both is a bug.
---

# Feedback loops: every way the engine can talk itself into something, and the damper on each

A system that observes the behaviour it causes, generates the supply it then serves, and runs agents whose output it then shows, has loops inside loops. The Sept 8 review named the central product risk correctly: selection, supply, and evolution feed each other. This document enumerates the loops, the damper that breaks each one, and the monitor that shows whether the damper works.

## 1. The map

```mermaid
flowchart LR
  SERVE["Composer serves"] --> BEH["person acts"]
  BEH --> ACC["Accounts"]
  ACC --> SERVE
  ACC --> CART["Cartographer: chart"]
  CART --> SERVE
  ACC --> QM["Quartermaster: forecast"]
  QM --> INV["Inventory"]
  INV --> SERVE
  BEH --> ROOMF["room credits"]
  ROOMF --> ROOM["Rooms work"]
  ROOM --> ART["artifacts"]
  ART --> INV
  ACC --> STEW["Steward digest"]
  STEW --> PROP["proposals: research · probes · priorities"]
  PROP --> INV
  PROP --> CART
  BEH --> SOC["social ledger"]
  FRIEND["friends' universes"] --> SERVE
  SOC -.->|two-context rule| ACC
  STEW --> RCPT["receipts"]
  RCPT --> STEW
```

## 2. The loops, one by one

### L1 · Exposure → behaviour → attention → exposure (the self-confirming universe)

The classic recommender loop: show more of X, observe more X, conclude X.

| Damper | Where |
|---|---|
| exposure alone is worth 0.5 per episode; marks are worth up to 6.5 | `06-…` §3 |
| structure gates need voluntary marks, distinct days, independent sources — none of which exposure can supply | `07-…` §4 |
| a 15% exploration floor and a 5% random swap that the posterior cannot shrink | `08-…` §6 |
| calibration over the person's mass, not over recent exposure | `08-…` §6 |
| every served item logs family and slot propensities for later off-policy checks | `08-…` §9 |

**Monitor:** `exposure_share` per anchored place; alarm when the mean over live places exceeds 0.8 (places are forming mostly from what the system offered).

### L2 · Supply → serving → attention → supply (inventory steers the person)

A place with cheap inventory gets served, gets marks, gets forecast demand, gets more inventory.

| Damper | Where |
|---|---|
| retrieve before generate; briefs need a gap | `14-…` §6, `15-…` §3 |
| the coverage reserve term `(1 − inventory_share)` | `15-…` §2 |
| shortages become `supply.gap`, never substitutions from surplus places | `15-…` §9 |
| the Composer's calibration ignores inventory counts | `08-…` §6 |

**Monitor:** supply-driven exposure > 40%; outcome-per-exposure of generated vs retrieved (`14-…` §8).

### L3 · Attention → room credits → artifacts → serving → attention (the room that pleases its patron)

A room the person likes makes artifacts the person is shown, which earn credits, which fund more artifacts.

| Damper | Where |
|---|---|
| agent activity never writes accounts; artifacts are exposure until marked | `11-…` §9 |
| artifacts pass the same gates as everything else; consensus is not a gate | `11-…` §6 |
| the disagreement floor and cycle detection stop a room from producing agreeable motion | `11-…` §5 |
| room family share is bounded by the Composer's quotas | `08-…` §6 |
| credits decay; a room with nothing new spends nothing | `11-…` §7 |

**Monitor:** per room, marks per served artifact; alarm when a room's artifacts are served > 3× the median with marks < 0.5× the median.

### L4 · Steward proposals → world → digest → Steward (an agent that believes its own plans)

The Steward proposes research on X; X gets an encounter; the person is shown X; the digest shows marks on X; the Steward concludes X matters.

| Damper | Where |
|---|---|
| proposals carry receipts; the calibration block is code-owned and shows hit rates | `10-…` §9 |
| 1 of 3 research proposals must be a challenge or frontier gap | `10-…` §10 |
| the digest aggregates marks by family, so the Steward sees that marks on X came through `frontier` (its own probe) | `10-…` §5 |
| the Steward cannot rank or publish | `10-…` §6 |

**Monitor:** share of marks in a universe whose cause chain includes a Steward proposal; alarm above 40%.

### L5 · Social → own model (the friend's universe becomes yours)

| Damper | Where |
|---|---|
| the two-context rule: social exposure writes the social ledger only; conversion requires an own-context voluntary act ≥ 4 h later | `13-…` §1 |
| a keep during a visit makes a sighting, not a place | `13-…` §1 |
| the social family has its own posterior and quota | `08-…` §3 |

**Monitor:** share of places born with `converted_from_social` lineage; not an alarm, a report (it is the social product working), but a check that no place was born without an own-context act.

### L6 · Generated content → sources → generated content (model collapse)

| Damper | Where |
|---|---|
| the research runner's fetch blocklist excludes the engine's own outputs; claims need external families | `14-…` §6 |
| room `settled_answer` needs ≥ 2 external families | `11-…` §3 |

**Monitor:** count of claims whose only sources are on the blocklist; must be zero (a test, not a threshold).

### L7 · Judge → editorial score → generation style → judge (aesthetic convergence)

| Damper | Where |
|---|---|
| pairwise, blinded judging against a human reference set; monthly human calibration; judge rotation and self-preference tracking | `14-…` §5 |
| template fingerprint diversity gate | `14-…` §4 |

**Monitor:** template diversity < 0.4; judge–human agreement < 0.7.

### L8 · Chart → navigation → routes → chart (the map shapes the paths that justify the map)

A place that exists gets entered; entering creates routes; routes justify systems.

| Damper | Where |
|---|---|
| routes that count for ignition are `branch`, `enter`, `bridge_used` — deliberate acts, not adjacency | `07-…` §4.4 |
| persistence gates and the model veto | `07-…` §5, §7 |
| `exposure_share` recorded per place for humility | `06-…` §2 |

**Monitor:** the replay test (`04-…` §9) plus a synthetic-user check: a scripted user who only follows what is offered must never ignite a system.

## 3. The delayed-outcome loop, deliberately kept

One loop is desired: **marks and returns update family posteriors** (`08-…` §6). It is the only place the engine learns from behaviour, it learns at the granularity of families rather than items, it uses marks and returns rather than watch time, and it is logged with propensities. Its damper is the exploration floor; its monitor is the family posterior drift report (a family whose posterior collapses toward zero for 30 days is investigated, not deleted).

## 4. The replay test

Every loop above is exercised by replaying scripted histories through the whole engine in a scratch database:

| Scripted user | Expected outcome |
|---|---|
| autoplays one topic for 30 days, never marks | no place forms; mass high; `voluntary = 0` |
| follows only what is offered, marks everything offered | places form; no system ignites (no deliberate routes between children) |
| narrow deep explorer | one richer planet; no split |
| broad shallow browser | many sightings, few places, no galaxy |
| two-subdomain explorer with deliberate routes | ignition after ≥ 12 days |
| user away for 60 days | dormancy; one mark reawakens |
| ten agents repeat one source | one evidence family; no settled answer |
| friend shows a continent; user never returns on their own | a sighting that expires; no place |
| friend shows a continent; user returns on their own | a place with `via_friend` lineage |
| provider outage for a week | gaps, no account changes |

These are the Stage 1 scenarios of the Sept 8 experiment agenda, made executable. They run before any threshold is changed.
