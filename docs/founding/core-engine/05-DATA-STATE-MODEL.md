---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Table names are conceptual; migrations decide SQL. Where a table already exists in ARCHITECTURE.md §7 it is kept and the difference is noted.
---

# Data and state model: what is persistent, who owns it, how it relates

The engine's state is a set of materialized views over the Ledger (`04-EVENT-ARCHITECTURE.md`). This document lists the views, their owners, and the relationships an engineer needs to hold in their head. One SQLite file (D-001), with journals for agents stored as append-only jsonl files next to it, in the media volume.

## 1. The nine stores

```mermaid
erDiagram
  LEDGER ||--o{ EPISODE : "clusters into"
  LEDGER ||--o{ MARK : "voluntary acts become"
  EPISODE ||--o{ MARK : "contains"
  ATTENTION_ACCOUNT }o--|| CONCEPT : "is about"
  ATTENTION_ACCOUNT ||--o{ EPISODE : "summarizes"
  ROUTE }o--|| CONCEPT : "from"
  ROUTE }o--|| CONCEPT : "to"
  PLACE }o--o{ CONCEPT : "anchored to (weight, role)"
  PLACE ||--o{ PLACE : "contains / orbits / bridges"
  PLACE ||--o{ WORLD_DELTA : "changed by"
  WORLD_DELTA }o--o{ LEDGER : "caused by"
  ENCOUNTER }o--o{ CONCEPT : "about (weight, role)"
  ENCOUNTER ||--o{ BRANCH : "continues as"
  BRANCH ||--|| CAPSULE : "carries"
  ENCOUNTER ||--o| READINESS : "has"
  BRIEF ||--o| ENCOUNTER : "produces"
  ENCOUNTER }o--o{ CLAIM : "presents"
  CLAIM }o--o{ SOURCE : "supported by (family)"
  ROOM ||--|| CONCEPT : "question anchored to"
  ROOM ||--o{ RESIDENT : "houses"
  ROOM ||--o{ ARTIFACT : "makes"
  ARTIFACT ||--o| ENCOUNTER : "may become"
  ARTIFACT ||--o| WORLD_DELTA : "may propose"
  RESIDENT ||--|| JOURNAL : "writes"
  RESIDENT ||--o{ MEMORY_ITEM : "remembers"
  STEWARD ||--|| JOURNAL : "writes"
  STEWARD ||--o{ MEMORY_BLOCK : "pins"
  STEWARD ||--o{ PROPOSAL : "emits"
  HYPOTHESIS }o--o{ LEDGER : "evidence and counterevidence"
  PROJECTION }o--|| PLACE : "exposes a subset of"
  BLEND ||--|{ PROJECTION : "computed from"
  SOCIAL_MARK }o--|| CONCEPT : "seen via friend"
```

| # | Store | Owner (only writer, via the reducer) | Rebuildable from the Ledger? |
|---|---|---|---|
| 1 | Ledger | ingest and modules | it *is* the source |
| 2 | Substrate | research runner, verifier, operator | yes, from `research.*` and `policy.*` events plus source snapshots |
| 3 | Accounts | Accounts module | yes |
| 4 | Chart | Cartographer | yes |
| 5 | Hypotheses | rules, Steward proposals | yes |
| 6 | Inventory | Quartermaster, Gates, SDK mirror | yes, except media bytes, which live in the SDK's asset store |
| 7 | Rooms | Room runtime | yes, except journals, which are their own append-only files |
| 8 | Steward memory | Steward | journal is append-only; memory blocks are rebuilt by replaying `steward.memory.edited` |
| 9 | Social | Projector | yes |

Plus an **Ops** group (jobs, receipts, budgets, policy versions) that is operational rather than product state.

## 2. Store 1: Ledger

| Table | Fields | Notes |
|---|---|---|
| `event` | `seq, id, at, ingested_at, user_id, epoch, scope_kind, scope_id, type, actor_kind, actor_id, cause (json), origin, via, payload (json), receipt_id` | the envelope of `04-…` §2; payload validated per `type` by zod |
| `consumer_cursor` | `consumer, seq, updated_at` | one row per subscriber |
| `applied` | `event_id, consumer` | idempotency |
| `subscription` | `subscriber, filter (json), mode, debounce_ms, watchdog_secs, run, max_pending, enabled` | residents insert their own rows when created |
| `pending_wake` | `subscriber, kind, payload, created_at` | the FIFO / coalesced pending wakes |

## 3. Store 2: Substrate (shared)

Kept from `ARCHITECTURE.md` §7.1 with three additions.

| Table | Fields | Notes |
|---|---|---|
| `concept` | `id, canonical_name, description, kind, code, embedding_ref, created_by, created_at` | **`code`** is a hierarchical semantic address (`tech.ml.perception`), assigned when a concept is created under a parent; it is a stable path, not a cluster id. It is what a planet's "region" address resolves to |
| `concept_relation` | `from, to, kind, weight, evidence_claim_id, valid_from, valid_to` | kinds: `narrower_than, prerequisite_for, explains, contradicts, analogous_in, applies_to, part_of, co_explored` — `co_explored` is behavioural and never treated as semantic |
| `claim` | `id, statement, truth_state, confidence, valid_from, valid_to, epistemic_status` | |
| `claim_source` | `claim_id, source_id, support_kind, locator, family_id` | **`family_id`** groups sources that derive from one origin (a paper and three articles about it are one family) |
| `evidence_family` | `id, root_source_id, kind` | what "independent confirmation" counts |
| `source`, `source_snapshot`, `correction` | as existing | |
| `concept_neighbourhood` | `concept_id, neighbour_id, distance, path_kind` | a precomputed 2-hop index used by the Composer's frontier and bridge families so serving needs no graph search |

The substrate is deliberately larger than any universe. It is seeded once from an editorial concept map (a few hundred concepts, hand-checked) and grows only through research episodes and verifier-accepted claims. The **sky** the client shows as faint constellations is a projection of this store.

## 4. Store 3: Accounts (per user)

New. This is the numeric layer beneath hypotheses. `06-USER-WORLD-MODEL.md` defines the arithmetic.

| Table | Fields | Notes |
|---|---|---|
| `attention_account` | `user_id, concept_id, mass, mass_at, episodes, days_active, span_days, exposure_s, marks (json by kind), returns, first_at, last_at, last_return_at, social_seen, social_marks, negatives (json), source_families, exposure_share, lines (json), state` | one row per concept the person has ever met; `state ∈ {seen, sighted, anchored, dormant, archived}` |
| `episode` | `id, user_id, session_id, root_encounter_id, opened_at, closed_at, concepts (json weights), weight, has_voluntary, is_return, origin` | the evidence unit |
| `mark` | `id, user_id, episode_id, event_id, kind, concept_id, weight, origin` | one voluntary act; kinds: `branch, keep, ask, enter, thought, prediction, useful, return, share` |
| `route` | `user_id, from_concept, to_concept, kind, count, last_at, first_at` | actual navigation edges: `branch, vertical, enter, bridge_used, blend_bridge` |
| `session_state` | `user_id, session_id, scope (json), branch_stack (json), recent (json: concept, at), fatigue (json: place → count, form → count), horizon (json: branch kind → p), window_no, updated_at` | small; rewritten inline |
| `family_posterior` | `user_id, scope_kind, family, alpha, beta, updated_at` | Thompson sampling state for candidate families (`08-RECOMMENDATION.md` §6) |
| `social_account` | `user_id, concept_id, via_user_id, seen, marks, first_at, last_at, converted_at` | the social ledger: what was met through whom (`13-SOCIAL-BLEND.md`) |

## 5. Store 4: Chart (per user)

Replaces `cosmic_entity/entity_anchor/entity_relation/entity_lineage/entity_layout` with the same intent and clearer types.

| Table | Fields | Notes |
|---|---|---|
| `place` | `id, user_id, kind, name, anchor_concept_id, parent_place_id, state, born_at, born_delta_id, superseded_by, salience, version` | kinds: `sighting, planet, region, system, galaxy, moon, hole, ruin, station` (a room's landmark), `relic_moon` (kept things). `state ∈ {forming, live, dormant, archived}` |
| `place_anchor` | `place_id, concept_id, weight, role` | a place may anchor several concepts; `role ∈ {primary, member, bridge}` |
| `place_relation` | `from_place, to_place, kind, weight, lineage_id, valid_from, valid_to` | kinds: `contains, orbits, bridge, moon_of, pulls (hole), rests_on (settled question dependency)` |
| `structure_proposal` | `id, user_id, kind, target_place_id, proposal (json), viability (json), tests (json), status, evaluated_at, evaluations, model_receipt_id, reason` | the Cartographer's working object; `evaluations` counts separated passes |
| `world_delta` | as existing: `id, scope_kind, scope_id, type, payload, lineage, risk_tier, status, causal_class, evidence (json), before, after, reason` | `causal_class ∈ {personal_exploration, shared_evidence_change, room_artifact, explicit_revision, policy_correction, social}` |
| `layout_hint` | `place_id, layout_version, ring, angle, size, style` | advisory to the renderer; not canonical |
| `chronicle_entry` | `id, user_id, delta_id, artifact_id, sentence, visibility, created_at, seen_at` | |

## 6. Store 5: Hypotheses (per user)

Kept exactly as D-004 (`user_hypothesis`, `hypothesis_evidence`, `hypothesis_relation`, `inference_run`, `personalization_suppression`, `explanation_path`). One addition: `permitted_uses (json)` on `user_hypothesis` listing which decisions it may influence (`composer.family_prior`, `steward.context`, `chronicle.wording`, `none`). A hypothesis with `permitted_uses = ['steward.context']` can shape what the Steward reads and never shapes ranking.

## 7. Store 6: Inventory

Kept from `ARCHITECTURE.md` §7.4–7.5 with the supply-side additions.

| Table | Fields | Notes |
|---|---|---|
| `encounter` | as existing (`kind: reel|scroll`, truth_state, status, risk_tier, created_by_kind) plus `origin_place_kind, gap_kind, slop (json)` | `gap_kind` records *why it exists* (`continuation, depth, bridge, frontier, challenge, revisit, room_artifact, seed, social`) |
| `encounter_concept` | `encounter_id, concept_id, weight, role` | `role ∈ {primary, secondary, mentioned}`; the credit map from exposure to accounts |
| `encounter_claim`, `branch`, `continuity_capsule`, `capsule_claim`, `capsule_relic`, `reel_asset`, `scroll_document`, `scroll_block`, `witness_observation`, `encounter_reconciliation`, `trace`, `relic`, `prediction` | as existing | |
| `readiness` | `encounter_id, state, tier, playable_at, manifest_ref, expires_at, pool, verdict_summary` | `state ∈ {planned, preparing, playable, complete, eligible, withdrawn}`; **eligible** = passed KnowScroll gates and publication policy |
| `brief` | `id, user_id, scope, gap_kind, cause (json), question, intent_act, claims (json), capsule_id, deadline_class, budget_usd, priority, pool, lane, status, sdk_project_id, created_by` | the `EncounterBrief` of the Sept 8 doc, with `lane ∈ {fast, quality, repair}` and `pool` per `15-…` |
| `fingerprint` | `encounter_id, semantic (vector ref), template (hash of structure: beat pattern, pacing, shot grammar), argument (hash of claim set)` | for repetition detection (`14-QUALITY-ANTI-SLOP.md`) |
| `verdict` | `id, target_kind, target_id, gate, outcome, evidence (json), model_receipt_id, at` | mirrors SDK verdicts and holds KnowScroll's own |
| `publication` | `encounter_id, state, policy_version, at, reason` | `draft → evaluated → approved → published → corrected → retired` |

## 8. Store 7: Rooms

New in detail (`11-…`, `12-…`).

| Table | Fields | Notes |
|---|---|---|
| `room` | `id, user_id (owner) or null (shared), place_id, question, anchor_concept_id, ladder, charter (json), opened_at, opened_by (kind,id), visibility, budget_account_id, last_episode_at, state` | `ladder ∈ {opened, arguing, settling, made, quiet, dormant, reopened}` |
| `room_thread` | `id, room_id, question, opened_by, state, holder_resident_id` | sub-questions |
| `room_position` | `id, room_id, thread_id, resident_id, stance, statement, evidence_families (json), confidence, valid_from, valid_to, superseded_by` | bi-temporal; a revised position closes the old one |
| `room_post` | `id, room_id, thread_id, author (kind,id), kind, content, claim_refs, addressed_to, at, verifier_verdict_id` | `kind ∈ {position, objection, question, test_proposal, finding, thought (person), summary}` |
| `room_test` | `id, room_id, thread_id, proposed_by, description, method, status, result_artifact_id` | a runnable check: a simulation, a source lookup, a model comparison |
| `room_artifact` | `id, room_id, kind, payload, truth_state, made_by (json residents), evidence_families, gate_state, escaped_as (encounter_id or delta_id), at` | `kind ∈ {both_sides_scroll, bridge_proposal, ruin, probe_request, kept_thing, settled_answer, reframing}` |
| `room_budget` | `room_id, credits, funded_by (json), spent, last_funded_at` | attention-funded (`11-…` §7) |
| `room_dependency` | `room_id, rests_on_room_id, artifact_id, kind` | "what this place can now say" |
| `resident` | `id, room_id, name, role (json: method, evidence_access), temperament (json: initiative, humility), standing, model_tier, threads (json), state, created_at, promoted_from_visitor_id` | |
| `resident_memory` | `id, resident_id, kind, content, refs (json), importance, created_at, last_accessed_at, valid_from, valid_to` | `kind ∈ {observed, heard, verified, reflection}` |
| `resident_commitment` | `id, resident_id, statement, due_at, state, fulfilled_by_post_id` | |
| `visitor` | `id, room_id, episode_id, role, summoned_for, contributions, at` | ephemeral agents |
| journal files | `rooms/<room>/<resident>/trajectory.jsonl` | append-only, fork/merge for experiments, same shape as the Steward's |

## 9. Store 8: Steward memory (per user)

| Table or file | Fields | Notes |
|---|---|---|
| `steward/<user>/trajectory.jsonl` | append-only steps: `wake, digest, tool_call, tool_result, proposal, memory_edit, sleep` | the trajectory; tiered compaction is a *view*, the file is never rewritten |
| `steward_memory_block` | `user_id, name, content, version, updated_at, max_chars` | pinned blocks: `universe_summary, open_questions, recent_changes, my_open_plans, calibration, budget` |
| `steward_proposal` | `id, user_id, kind, payload, status, receipt_event_id, outcome (json), at` | every proposal and what became of it; the Steward reads outcomes at its next wake |

## 10. Store 9: Social

Kept from `ARCHITECTURE.md` §7.7 (`friendship, visibility_policy, visit_projection, share, blend, room_member`) with two additions: `social_mark` (in the Accounts store as `social_account`) and `blend_state` (`blend_id, overlap (json), complement (json), bridges (json), disagreements (json), computed_at, version`).

## 11. Ops

`job` (D-002 shape plus `step_journal (json)` for durable steps), `model_receipt`, `generation_receipt`, `budget_ledger (scope, kind, reserved, spent, cap, window)`, `policy_version`, `replay_check (date, diff_summary)`.

## 12. Sizes, for honesty

For one heavy user over a year: ~200k events, ~3k concepts touched, ~3k account rows, ~50 places, ~2k encounters, ~10 rooms with ~40 residents, one Steward journal of a few MB. SQLite is bored. The only thing that grows without bound is the Ledger, and it is append-only and cheap to archive by `seq` range.
