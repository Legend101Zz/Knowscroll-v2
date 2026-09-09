---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: End-to-end traces through the design. Event names follow 04-EVENT-ARCHITECTURE.md; every step names the module, the event, and the state that changed. Ids are illustrative.
---

# Worked traces: nine journeys through the engine, event by event

Each trace is a table: what happened, which module did it, which event was appended, and what state changed. The point is that nothing in any row is a guess about a person; every row is a record.

## T1 · A reel is watched, then a branch is taken

| # | Actor / module | Event | State change |
|---|---|---|---|
| 1 | Composer | `serve.window` w=41 with receipt (families, p, exclusions) | window persisted |
| 2 | person | `obs.visible` R (item 3 of w41) | — |
| 3 | person | `obs.played` R 18 s of 20 s | episode e17 opened on R; exposure credited: perception 1.0, vision 0.5 (base 0.5 each × weight) |
| 4 | person | `obs.branch_request` deepen(R) | `mark` m88 (kind branch, served pending); horizon updated; route perception→(pending) |
| 5 | Composer | branch resolver: ready deepen branch B1 in inventory | `serve.branch` T0 |
| 6 | person | `obs.played` B1 | m88.served = true; credit to B1's primary concept `tech.robotics.localization` (new account, state `seen`); route perception→localization (kind branch) |
| 7 | Accounts (inline) | `account.updated` (coalesced) for perception, vision, localization | perception: episodes +1, voluntary +1, mass +2.0 |
| 8 | Quartermaster (inline) | `warm` to the SDK for B1's horizon (oppose .45, deepen .3) | speculation reserved from the session pool |
| 9 | Cartographer | no line crossed (perception has `days_active` 1) | `structure.evaluated: none` |
| 10 | Steward | debounced wake in 90 s: digest delta below threshold | no turn |
| 11 | Scribe | nothing committed | — |

No place changed. Two routes and one mark exist that did not before.

## T2 · "Continue this reel" when nothing is ready

| # | Module | Event | State |
|---|---|---|---|
| 1 | person | `obs.branch_request` continue(R2) | mark m91 (served: false) |
| 2 | Composer | resolver: no ready branch, no equivalent | — |
| 3 | Quartermaster | `estimate` to SDK: T2 ≈ 25 s, fits `needBy +20 s`? no → `cannotMeet` for 20 s, T2 for 30 s | — |
| 4 | Composer | `serve.branch {tier: T2, preparing: true}` + one sourced alternative offered | client shows the honest preparing state |
| 5 | Quartermaster | brief b12 `{gap_kind: continuation, cause: [m91], capsule: c7, lane: fast, pool: session, priority: interactive}`; `run('reel.standard')` | budget reserved $0.60 |
| 6 | SDK | `sdk.render.playable` at +26 s; `sdk.gate.verdict` witness ok; `ks:epistemic` accept | readiness `playable` |
| 7 | Gates | publication gates pass | readiness `eligible` |
| 8 | Composer | in-product notice "your continuation is ready" | — |
| 9 | person | `obs.played` continuation | m91.served = true (30 s later than requested); credit; exposure |
| 10 | Quartermaster | `sdk.budget.metered` $0.58 | ledger |

If the person had swiped vertically at step 4, the brief would be cancelled by tag and m91 would remain `served: false` — unmet demand the night forecast ranks first for that place.

## T3 · A night, from digest to morning card

| # | Module | Event | State |
|---|---|---|---|
| 1 | Clock | `clock.night` | — |
| 2 | Steward (code step) | digest built: 2 sessions, 9 marks, 1 pending ignition proposal on Technology (1 evaluation), room Commons has 8 credits and a due commitment, 1 research completed, 2 supply gaps in Compilers | code-owned blocks regenerated |
| 3 | Steward turn 1 | `steward.memory.edited` universe_summary, open_questions | blocks v+1; journal |
| 4 | Steward turn 2 | `steward.proposal.endorse_structure` (Technology ignition, reason) | proposal evaluations = 2 |
| 5 | Steward turn 3 | `steward.proposal.allocate_night {rooms: 0.4, research: 0.3, production: 0.3}` | night split |
| 6 | Steward turn 4 | `steward.proposal.propose_research` ×2 (one `challenge` gap on a kept claim); `propose_probe` ×1 | `research.requested` ×2; probe queued |
| 7 | Steward turn 5 | `draft_invitation` for Commons' last gated artifact | held for the Scribe |
| 8 | Cartographer | ignition gate: 2 evaluations ≥ 24 h, routes present, span 12 d, navigation tests pass → model call → endorse, name "Technology", sublabel "machines · seeing · learning" | `world_delta.committed` (major, causal_class personal_exploration) |
| 9 | Scribe | `chronicle.entry` visibility card: "Technology has two places you keep returning to…" | entry |
| 10 | Keeper (Commons) | `night.allocation` 6 credits → `room.episode.started`; selects residents Moss (commitment due) and Rook (new evidence) | credits 8 → 2 |
| 11 | Moss, Rook | isolated steps; Rook proposes a test; exchange round; verifier accepts 3 of 4 citations | positions v+1; posts; journals |
| 12 | Keeper | `room.ladder.moved` arguing → settling; `room.artifact.created` both_sides_scroll | artifact a9 |
| 13 | Gates | epistemic + quality pass | a9 → inventory as a Scroll (`disputed`), family `room` |
| 14 | Research runner | 2 episodes, 5 claims, 3 families; one `supply.gap` closed by a sourced Scroll | substrate + inventory |
| 15 | Quartermaster | horizon-2: top places, targets; 2 briefs on the quality lane in the night pool | $1.20 reserved |
| 16 | Steward (code step) | receipts scheduled: probe → 14 d; endorsement → 30 d | `steward_proposal` rows |
| 17 | Scribe | invitation card from step 7, polished, receipt attached to a9 | one card for the morning |

Morning: the chart shows Technology as a system; one card says what the Commons made; the receipt shows the episode cost 6 credits and $0.00 in video.

## T4 · A friend's continent

| # | Module | Event | State |
|---|---|---|---|
| 1 | Projector | `social.visit.started` (A visits B) | projection p3 (B's shareable subset) |
| 2 | A | `obs.played` on B's Compilers reel, origin `visit`, via B | social_account(A, compilers, via B): seen +1; **no** attention account change |
| 3 | A | `obs.keep` on it, origin `visit` | social mark; `place(A, kind sighting, via_friend B)` on compilers |
| 4 | Projector | `social.visit.ended` | B sees "someone visited" count if policy allows |
| 5 | (3 days later) A, own Cable | frontier family serves the `via_friend` sighting's encounter, origin `own` | exposure, episode |
| 6 | A | `obs.branch_request` deepen, origin `own`, > 4 h after step 3 | mark; episode flagged `converted_from_social: via B` |
| 7 | Accounts | compilers: episodes 1, voluntary 1 | still `seen`; sighting persists |
| 8 | (a week later) two more own episodes with marks on different days and sources | anchored | `world_delta` birth, lineage "first met through B" |

Had A never returned on their own, the sighting would have expired at 30 days and B's continent would have left no trace in A's chart.

## T5 · A request inside a Blend

| # | Module | Event | State |
|---|---|---|---|
| 1 | Projector | `blend.created` from p3 (B) and p5 (A) | blend_state: overlap, complements, bridges, disagreements |
| 2 | Composer (scope blend) | `serve.window` with families from_friend, bridge_between_us, both_open | — |
| 3 | A | `obs.branch_request` oppose on a bridge item, origin `blend` | social marks for A; brief b20 `{scope: blend, pool: blend}` |
| 4 | Quartermaster | `run` on the fast lane; cost split equally | both budgets reserve $0.30 |
| 5 | SDK, Gates | playable, eligible | encounter with `origin_place_kind: blend` |
| 6 | A and B | `obs.keep` each | shared relic r4, owned by the blend; social ledgers |
| 7 | B | `blend.ended` | projection deleted; r4 stays with each keeper with lineage; future access revoked |

Neither chart changed. Two social ledgers and two relics did.

## T6 · "Wrong connection"

| # | Module | Event | State |
|---|---|---|---|
| 1 | person | opens "Why this appeared" on a bridge item | cause chain read from the receipt: route perception→flocking via a `bridge` candidate with relation `analogous_in` |
| 2 | person | `obs.correction {kind: wrong_connection, target: relation perception↔flocking}` | `personalization_suppression` row scoped to that relation for this person; counterevidence on the `bridge` family's posterior for that pair |
| 3 | Accounts | negatives.corrections +1 on flocking | no mass change |
| 4 | Cartographer | if a bridge relation existed on the chart for this pair: `world_delta` (explicit_revision) removes it; lineage kept | chart |
| 5 | Steward | fifo wake: records the correction in `open_questions` as "the person rejected the flocking analogy"; no proposal | journal |
| 6 | Composer | future windows exclude that route; flocking itself is not muted | — |

The person corrected one edge. No planet was deleted; no profile editor appeared.

## T7 · Privacy reset during a render

| # | Module | Event | State |
|---|---|---|---|
| 1 | person | reset universe | `epoch.incremented` 3 → 4 |
| 2 | Reducer | tombstone private payloads with epoch ≤ 3; delete accounts, chart, hypotheses, Steward memory, private rooms via the dependency index | stores cleared |
| 3 | Quartermaster | `project.invalidate({scope: 'epoch:3'})` for every project | SDK fences pending jobs |
| 4 | SDK | a late `render.complete` with epoch 3 arrives | quarantined; cost recorded; nothing attached |
| 5 | Steward | next wake reads epoch 4; journal begins a new root with a `reset` step; blocks empty | — |
| 6 | Substrate | untouched (shared, non-personal) | — |

## T8 · Dormancy and rediscovery

| # | Module | Event | State |
|---|---|---|---|
| 1 | Decay sweep (day 31 without marks on Compilers) | `account.line_crossed dormant` | place Compilers `dormant`; salience dimmed |
| 2 | Composer | revisit family may sample Compilers at 7, 30, 90 days into dormancy | — |
| 3 | (day 70) person | `obs.played` on a served revisit item; skips | exposure only; still dormant |
| 4 | (day 110) person | enters Compilers from the chart and keeps a Scroll | marks: enter, keep; `account.line_crossed rediscovered` |
| 5 | Cartographer | `world_delta reawaken` (personal_exploration) | place live, `rediscovered` flag; regions intact |
| 6 | Scribe | quiet line: "You came back to Compilers after three months" | chronicle |

## T9 · A first session

| # | Module | Event | State |
|---|---|---|---|
| 1 | Composer | `serve.window` from the door grid: 8 doors across domains × kinds; all posteriors at prior | receipt |
| 2 | person | watches door 1 (a mechanism reel), skips 2, watches door 3 (a counterfactual scroll) to 40% | episodes e1, e2; exposure only |
| 3 | person | `obs.branch_request` example on door 3 | mark; first **trace**; sightings created around door 3's concept (2 substrate neighbours) |
| 4 | Cartographer | no place (episodes 1, days 1) | chart blank except two sightings and a first trace |
| 5 | Composer | next window: continue and bridge families now have a target; frontier still ≥ 1 | — |
| 6 | Steward | first heartbeat: digest shows one mark; `universe_summary` set to "one trace near counterfactual history; nothing anchored" | blocks |

"Blank is honest." The universe has one trace and two sightings, and it will have a place only after two more days of the person acting.
