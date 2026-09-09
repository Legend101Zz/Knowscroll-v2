---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Token counts are estimates from the context schemas in this folder; dollar caps cite D-011 and D-014; the MiniMax plan's daily quota must be read from the account before any of this is relied on.
---

# Scaling and cost: what an active day costs, what an idle day costs, and what grows

The product is for the owner and four friends. The engine is designed so that cost tracks **what people did**, not how many agents exist or how long the app was open. This document gives the envelope per module, the idle-day floor, the growth path if the product ever needs it, and the places where cost is the design.

## 1. Two currencies

- **Text and vision model tokens** go through the owner's MiniMax token plan (D-006, D-019: all three text models and T2A are covered; the plan has quotas, not per-call dollars). The binding constraint is the plan's daily and per-minute quota, which must be read from the account. Everything below is in tokens so it can be compared to that quota.
- **Video** goes through fal at pay-per-use rates (D-007, D-018: 768P Turbo; reference-to-video at 2×). The binding constraint is D-014's caps: $40 seed library, $10 per day, $3 per requested branch, $3 per reel.

## 2. Tokens per module, per active day, one person (bench)

| Module | Calls | Tokens in / out | Day total |
|---|---|---|---|
| Composer | 0 | — | 0 |
| Ask | ~5 | 3k / 0.5k | ~18k |
| Steward heartbeats | ~6 with news, ~10 empty | 6.5k / 0.6k; 0.3k / 0 | ~45k |
| Steward night | 5 turns | 8k / 0.6k each | ~43k |
| Cartographer | 1–2 | 4k / 0.2k | ~8k |
| Quartermaster brief drafting | ~3 | 3k / 0.8k | ~11k |
| Research runner | ~3 episodes | planner 4k + 3 pages × 8k extraction | ~85k |
| Rooms, night | 2 funded rooms | ~40k / 5k each | ~90k |
| Rooms, reflex and background | ~10 steps | 2k / 0.3k | ~23k |
| Gates (witness, epistemic) on generated reels | ~4 reels | ~20k vision-model tokens each | ~80k |
| Scribe | ~3 | 2k / 0.1k | ~6k |
| **Total, active day** | | | **~410k tokens** |
| **Idle day** (no session, nothing pending) | heartbeats back off; night short-circuits | | **< 5k tokens** |

Five people all active: ~2M tokens a day. Whether that fits the plan is a fact to read from the account, not to assume; if it does not, the first things to cut are research pages per episode (3 → 2) and the rooms' night pool (2 → 1 room), both policy values.

## 3. Dollars per day, one person (bench, under D-014)

| Item | Typical | Cap |
|---|---|---|
| interactive and speculative branches (fast lane) | 2 × $0.60 | session pool $0.80 per session, $3 per day |
| night quality-lane briefs | 2–3 × $0.60–1.20 | night pool $2 |
| room artifact animation | 0–1 × $0.60 | inside the night pool |
| repairs | rare | inside the night pool |
| **Typical active day** | **$2–4** | **$5** |
| idle day | $0 | $0 |

A heavy month is $60–90 in video for one person. That is the honest number, and it is why every brief needs a gap and why speculation is expected-value-ranked. The seed library's $40 (D-014) is separate and one-time; after it, the coverage reserve runs at $5 per week.

## 4. Where cost is the design

| Mechanism | Cost effect |
|---|---|
| no model in the swipe path | serving cost is zero regardless of session length |
| digest-threshold wakes and backoff | an inactive universe costs a heartbeat a day |
| deterministic pre-modules before any resident step | most resident wakes cost nothing |
| attention-funded rooms | rooms nobody returns to stop spending |
| retrieve before generate; gap-tied briefs | generation only for demand or forecast shortage |
| session pool per session | a fast swiper cannot spend the day's cap |
| shared quality lane where universes overlap | one production can fill two people's inventories when the encounter is not personally conditioned (`scope: public`) |
| empty-digest short circuit for the night | quiet nights are free |

## 5. Concurrency on one machine

- SQLite in WAL mode has one writer; the reducer is that writer, and it is fast (folding an event is a few row updates). Reads are concurrent.
- The dispatcher's concurrency cap is 4 running jobs; model and search ports have per-provider limits (D-019 found the primary search index at capacity on day one; the port falls through to the second index).
- The harness's scheduler is inside the same worker process, in-process (`06-SDK-…` §5.1), and its priority classes guarantee interactive branches outrank the night's background production.
- The Steward's night session and the rooms' episodes are jobs; four of them may run concurrently; a fifth waits. For five users the night takes minutes.

## 6. What grows and what does not

| Grows with | Store | Bound |
|---|---|---|
| events | Ledger | append-only; archive by `seq` range after 12 months |
| concepts met | Accounts | ~3k rows per heavy user per year |
| places | Chart | ~50 per user |
| encounters | Inventory | ~2k per user per year; media in the harness's asset store (the media volume) |
| rooms and residents | Rooms | ≤ 12 active rooms × 5 residents; journals a few MB each |
| journal | Steward | a few MB per year; projection keeps context bounded |

Nothing grows with wall-clock time alone.

## 7. The growth path, if it were ever needed

The design was chosen so that scaling is a deployment change, not a redesign:

1. **Split the worker by subscription.** Each module already runs off the Ledger with a cursor; run rooms in one process and the Steward in another by moving subscription rows.
2. **Partition by `user_id`.** The Ledger, Accounts, Chart, Rooms, and Steward memory are per user; only the Substrate and the shared quality lane are global. A per-user SQLite file, or a Postgres partition, is the natural shard (D-001 already plans the Postgres reassessment at Phase 3).
3. **Replace the dispatcher with a stream** (a log with consumer groups) when there are more processes than a `tail` can serve; the envelope and cursors do not change.
4. **Move the harness out of process** with `Cutroom.connect()`; the SDK interface is identical (`06-SDK-…` §2.2).
5. **Learn fit and viability** when logged windows number in the tens of thousands, evaluated off-policy on the propensities that were logged from day one.

None of this is planned. It is listed so that nobody adds a queue, a service, or a model "for scale" before five people have used the engine.
