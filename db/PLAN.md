---
status: current
authority: architecture
---

# The day-one schema plan

**Every table in ARCHITECTURE §7 appears here, with the phase whose migration applies it.**
Only phase-relevant migrations run at each phase, but the whole plan exists on day one so that
nothing is reshaped later (Part H.0.3, D-003).

This is what "order is not scope" means concretely: Phase 3's `friendship` table is designed
now, so that when Phase 3 arrives it *adds* a migration rather than rewriting the ownership
columns of tables Phase 1 already filled with the owner's real data.

## Rules that bind every table

1. **`user_id` on every user-owned row.** D-001 replaced PostgreSQL row-level security with
   application-level scoping, so the column that RLS would have keyed on must exist from the
   start and every domain query must filter on it.
2. **PostgreSQL-portable types only.** No SQLite-only types cross a contract boundary. Text
   for ids (UUIDv7 strings), integer epoch-millis for timestamps, `text` holding JSON for
   payloads — all of which survive the Phase 3 reassessment intact.
3. **Append-only where history matters.** `world_delta`, `observation_event`,
   `exposure_treatment`, `chronicle_entry`, `*_receipt` are never updated in place. Reversal is
   a compensating row, never an erasure (ARCHITECTURE §7.3).
4. **Closed enums are enforced by CHECK constraints, not convention.** `encounter.kind` is the
   load-bearing one: `CHECK (kind IN ('reel','scroll'))`. ARCHITECTURE §7.4 — "a migration that
   adds a third kind requires changing the canonical product definition first."
5. **Every generated artifact carries its receipt id.** If a row can be traced to a model call,
   it holds the foreign key that traces it (ARCHITECTURE §28).

## Migration order

| # | Migration | Phase | Contains |
|---|---|---|---|
| 0001 | `identity` | 1 | `user`, `invite_code`, `session` |
| 0002 | `substrate` | 1 | §7.1 in full |
| 0003 | `jobs` | 1 | `job`, `generation_receipt`, `model_receipt` |
| 0004 | `experiences` | 1 | §7.4 in full |
| 0005 | `universe` | 1 | §7.3 in full |
| 0006 | `personalization` | 1 | §7.2 in full |
| 0007 | `streams` | 1 | §7.5 in full |
| 0008 | `research_agents_sim` | 2 | §7.6 in full |
| 0009 | `social` | 3 | §7.7 in full |
| 0010 | `postgres_reassessment` | 3 | D-001's reassessment; may be a no-op |

Phase 1 applies 0001–0007. Phase 2 adds 0008. Phase 3 adds 0009 and possibly 0010.

---

## 0001 — identity (Phase 1, D-009)

Not in ARCHITECTURE §7, which assumes an auth provider. D-009 chose invite codes.

| Table | Fields |
|---|---|
| `user` | `id`, `handle`, `created_at`, `is_owner`, `paused_at`, `deleted_at` |
| `invite_code` | `id`, `code_hash`, `issued_to_user_id`, `issued_at`, `redeemed_at`, `revoked_at` |
| `session` | `id`, `user_id`, `token_hash`, `created_at`, `expires_at`, `revoked_at` |

Codes and tokens are stored **hashed**. `paused_at` is what Journey 12 (pause personalization)
reads; `deleted_at` is a tombstone so Journey 13 can prove derived state went with it.

## 0002 — substrate (Phase 1, ARCHITECTURE §7.1)

`source`, `source_snapshot`, `claim`, `claim_source`, `claim_relation`, `concept`,
`concept_relation`, `school`, `position`, `correction`.

**Shared, not user-owned** — the substrate has no `user_id`. It is the one group that does not,
and that is the point: two people's universes refer to the same claims (README §4.3).

`claim.truth_state` is a CHECK over the eight states of D-013. `source_snapshot` stores a
`content_hash` and a `storage_key` — **never a copyrighted body** (ARCHITECTURE §14.2).
`correction` is what makes Journey 9 possible: a correction targets a claim and every dependent
encounter, capsule and relic must be reachable from it.

## 0003 — jobs and receipts (Phase 1, D-002)

| Table | Fields |
|---|---|
| `job` | `id`, `kind`, `payload`, `state`, `attempts`, `run_at`, `locked_at`, `lease_until`, `error`, `parent_id`, `correlation_id`, `cost_cents`, `created_at` |
| `generation_receipt` | `id`, `job_id`, `provider`, `model`, `prompt_hash`, `input_hash`, `output_hash`, `seed`, `resolution`, `duration_seconds`, `usage`, `cost_cents`, `timings`, `moderation`, `expanded_prompt`, `created_at` |
| `model_receipt` | `id`, `job_id`, `provider`, `model`, `steps`, `messages_hash`, `usage`, `cost_cents`, `created_at` |

`job.state` CHECK: `queued | leased | done | failed | dead | cancelled`.
Claimed with `UPDATE … RETURNING` on `lease_until`, so a crashed worker's job is re-leased
rather than lost or duplicated.

`generation_receipt.seed` is **caller-generated and required** — D-019 proved fal's
text-to-video and image-to-video never return one, so a null here means an irreproducible
artifact. `expanded_prompt` is stored because it is how we learn H3's grammar (Part F.2).
`resolution` has a CHECK for `768P | 480P` — D-007 permits nothing else, and `pnpm cost`
audits it.

## 0004 — experiences (Phase 1, ARCHITECTURE §7.4)

`encounter`, `encounter_claim`, `branch`, `continuity_capsule`, `capsule_claim`,
`capsule_relic`, `reel_asset`, `scroll_document`, `scroll_block`, `witness_observation`,
`encounter_reconciliation`, `trace`, `relic`, `relic_execution`, `prediction`.

**`encounter.kind` CHECK is `('reel','scroll')` and closed** — invariant 15.

`continuity_capsule.content_hash` is what Journey S-3 asserts equality on, so it is indexed and
immutable; a correction produces a **new version**, never an edit (ARCHITECTURE §12.7).

`witness_observation` and `encounter_reconciliation` exist in Phase 1, not Phase 2, because
D-015 pulls the pipeline forward and the gates come with it. Every `reel_asset` must resolve to
one of each before `encounter.status` can become published.

`encounter_intent` (§7.2's table, but semantically an experience) carries `primary_act` with a
CHECK over `expose | connect | compare | predict | manipulate | reflect | revise` — invariant 19,
every encounter declares a cognitive intent beyond engagement.

## 0005 — universe (Phase 1, ARCHITECTURE §7.3)

`universe`, `cosmic_entity`, `entity_anchor`, `entity_relation`, `entity_layout`,
`entity_lineage`, `world_archetype`, `world_instance`, `world_region`, `region_anchor`,
`world_delta`, `world_tick`, `chronicle_entry`.

`cosmic_entity.type` CHECK covers the full README §4 grammar from day one —
`world | star | moon | constellation | black_hole | supernova | dark_frontier | rift | school |
idea_room | station | ruin | relic | trace` — even though Phase 1 materializes only a few.
Adding a type later would be a schema change on a table holding the owner's real universe.

`world_delta.status` CHECK: `draft | evaluated | shadowed | eligible | applied | superseded |
rejected` (ARCHITECTURE §9.4). Every delta carries `lineage_id` — invariant 5, no unexplained
cosmic object.

## 0006 — personalization (Phase 1, ARCHITECTURE §7.2)

`exposure_treatment`, `observation_event`, `encounter_intent`, `user_hypothesis`,
`hypothesis_evidence`, `hypothesis_relation`, `inference_run`, `personalization_suppression`,
`explanation_path`.

**`user_hypothesis` ships with every field on day one** (D-004): `kind`, `statement`,
`confidence`, `sensitivity`, `status`, `valid_from`, `valid_to`, `decay_policy`,
`causal_discount`, `policy_version`. `sensitivity` CHECK: `ordinary | restricted | prohibited` —
and a `prohibited` row is never written at all; it becomes an `evaluation_result` instead
(ARCHITECTURE §10.2).

`observation_event.exposure_id` is **NOT NULL wherever an exposure preceded it** — invariant 2.
This is the column that stops the Engine mistaking its own intervention for discovery of the
person (RESEARCH §2.3), and it is the reason `exposure_treatment` is written *before* the item
is served, not after it is watched.

`inference_run` exists in Phase 1 but stays empty until Phase 2 — Phase 1's proposer is the
rule set, and it writes through the same typed path so the table shape is already proven.

## 0007 — streams and ranking (Phase 1, ARCHITECTURE §7.5)

`stream_session`, `candidate_batch`, `candidate_score`, `rank_receipt`, `stream_item`,
`fatigue_state`, `branch_plan`, `branch_preparation`, `speculation_budget`.

`stream_item` is unique on `(session_id, window_number, position)` — invariant 8, served
positions never reshuffle.

`candidate_score.utility_terms` stores the components **separately**, not a single blended
number (ARCHITECTURE §11.3). A collapsed score cannot be replayed or re-weighted, and
"Why this appeared" is computed from these terms rather than generated (§10.5).

`branch_preparation.served_at` is what makes invariant 18 checkable: a row with `status='ready'`
and `served_at IS NULL` is a prepared-but-unserved branch, and **no `exposure_treatment` may
reference it**. A test asserts that join is always empty.

## 0008 — research, agents, generation, simulation (Phase 2, ARCHITECTURE §7.6)

`research_question`, `research_run`, `inhabitant`, `idea_room`, `agent_episode`,
`agent_message`, `simulation_model`, `simulation_run`, `evaluation_result`.

`research_run` records **which index answered** — D-019 found SERPdive at capacity on day one
and Exa answering instead, so a later session must be able to see which source actually
researched a seed reel.

`agent_episode` carries the full envelope of ARCHITECTURE §15.2 — `budget`, `deadline`,
`tool_policy`, `max_turns`, `max_tokens`, `max_cost`, `output_schema`, `risk_tier` — invariant 9.

`evaluation_result` is written in **Phase 1** despite living in this group, because the
Reconciler needs it for the seed library. Its migration is split: the table lands in 0003 and
0008 adds the agent-facing columns.

## 0009 — social (Phase 3, ARCHITECTURE §7.7, D-003)

`friendship`, `visibility_policy`, `visit_projection`, `share`, `blend`, `room_member`.

Designed now, applied in Phase 3. `visit_projection` holds a **snapshot version**, not a query
policy, so revocation is a single row update that cannot be raced by a cached read
(ARCHITECTURE §19.4). The projection contains display state only — invariant 10; a test walks
the projection builder and fails if it can reach `user_hypothesis`, `hypothesis_evidence` or
`observation_event`.

## 0010 — the D-001 reassessment (Phase 3)

Possibly a no-op. If the adversarial journeys (S-21) cannot prove application-level scoping,
this migration is where the move to PostgreSQL with real row-level security happens — which is
why every type above is Postgres-portable and no SQLite-only type crosses a contract boundary.

---

## What is deliberately absent

- **No table for a user profile, interest weights, or editable inferences.** README Law 1 and
  §15: there is no profile editor, so there is nothing to store for one.
- **No `watch_time` column anywhere.** README §16.3 lists it as an anti-metric.
  `observation_event` records typed acts; duration is a `value` on an event, never a
  first-class column that ranking could reach for.
- **No streak, score, XP or progress table.** Law 16.
- **No third consumption kind.** Invariant 15, enforced by CHECK.
