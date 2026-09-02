---
status: current
authority: product-vision
note: read-only. The architectural contract. Section 3 invariants are not optional; section 28 is the final acceptance list.
---

# KnowScroll: Intended Architecture

> Status: implementation architecture for the emergent-universe product definition, September 2026
>
> Authority: this file owns component boundaries, state models, runtime paths, data contracts, autonomy limits, security, and verification. Product meaning comes from `README.md`. Evidence and uncertainty come from `RESEARCH.md`.

## 1. Architectural thesis

KnowScroll should begin as a modular monolith with separate web and worker processes, PostgreSQL as durable truth, object storage for media and large artifacts, and provider adapters for models, search, embeddings, and video generation.

The central architectural distinction is:

> **The World Engine is a persistent system, not a permanently running prompt.**

Its apparent continuity comes from durable events, hypotheses, world state, scheduled ticks, typed jobs, versioned policies, and receipts. Models are replaceable reasoning and generation components inside that system. They do not own the database and cannot silently alter product physics.

The exact personal universe should be emergent. Its generation must still be:

- traceable;
- reproducible enough to investigate;
- source-aware;
- policy-bounded;
- cost-bounded;
- reversible or supersedable;
- testable through actual journeys.

Do not start with microservices, a graph database, an always-on multi-agent society, or a 3D game engine. Those add operational ambiguity before the owner has proved the transition grammar and World Engine loop.

### 1.1 The architecture serves mental-model agency

KnowScroll is not an engagement system with educational media. It exists to
help a person recover agency over the mental models that attention-harvesting
feeds continually shape.

The runtime must keep four things separate:

1. **Epistemic substrate:** source-linked claims and relationships about the
   world.
2. **Personal hypothesis model:** uncertain, evidence-linked hypotheses about
   what the person may understand, notice, question, or find useful.
3. **Personal universe:** the experiential projection through which those
   hypotheses and world material become explorable geography.
4. **Branch context:** the local question, evidence, interaction state, and
   carried context needed to continue one thought.

The substrate is not the person. The hypothesis model is not truth. The universe
is not a profile editor. Branch context is not long-term identity.

The objective hierarchy is:

1. preserve agency, privacy, and epistemic safety;
2. create opportunities for a broader, more connected, calibrated, and
   revisable mental model;
3. remain interesting enough to replace the doomscroll reflex;
4. use latency, generation cost, and attention efficiently.

Engagement is evidence about viability, never the terminal objective.

The four continuity mechanisms serve this hierarchy:

- **Continuity Capsule** preserves the actual question, evidence, assumptions,
  and choices so deeper exploration compounds instead of resetting.
- **Speculative Branch Preparation** spends the current attention window
  preparing a credible next path, not maximizing autoplay.
- **Visual Witness and Encounter Reconciler** prevent compelling generated media
  from quietly corrupting the person's model of reality.
- **Relics as Portable, Executable Context** let a person carry a prediction,
  argument, source set, or experiment into another context where it can be
  tested and revised.

---

## 2. System context

```mermaid
flowchart LR
    U[Person] --> W[Web application]
    F[Trusted friend] --> W
    W --> A[Application API]
    A --> P[(PostgreSQL)]
    A --> O[(Object storage)]
    A --> Q[Durable job queue]
    Q --> K[World Engine workers]
    K --> P
    K --> O
    K --> S[Search and retrieval adapters]
    K --> L[Language and reasoning model adapters]
    K --> V[Video and media adapters]
    K --> E[Evaluation and policy gates]
    E --> P
    A --> T[Journey and system telemetry]
    K --> T
```

### 2.1 Components

| Component | Owns | Must not own |
|---|---|---|
| **Web application** | authentication UI, universe and world renderers, Reel/Scroll stages, interactions, accessible controls | provider secrets, inference truth, direct canonical mutation |
| **Application API** | commands, queries, authorization, stream sessions, state transitions, idempotency | long-running research or media generation |
| **PostgreSQL** | canonical records, personal state, events, jobs, policies, lineage, receipts, access policy | raw large video/image payloads |
| **Object storage** | videos, images, generated bundles, source captures where rights allow, simulation artifacts | relational authority |
| **Durable queue** | delivery, retry, leasing, scheduling, dead-letter handling | deciding product meaning |
| **World Engine workers** | fast preparation, slow evolution, research, generation, simulation, materialization | changing physics without versioned policy |
| **Provider adapters** | external API contracts, retries, usage normalization, provider-specific receipts | database access outside defined ports |
| **Evaluation/policy gates** | source checks, schema checks, safety, rights, truth state, quality, risk tier | inventing facts or silently ranking |
| **Telemetry** | operational and journey evidence with retention limits | becoming an unbounded behavioral lake |

### 2.2 Why a modular monolith first

- One owner and a few friends do not require distributed service ownership.
- A transaction can atomically record an observation, exposure, and command consequence.
- A single schema makes lineage and deletion tractable.
- Web and workers can scale independently without splitting the domain.
- Modules and ports preserve later extraction boundaries.
- One deployment topology is easier to understand across long vibe-coding sessions.

---

## 3. Non-negotiable invariants

1. **No model call writes durable state directly.** Model output becomes a typed proposal or artifact evaluated by application code.
2. **Every behavior observation references the exposure that preceded it when one exists.**
3. **Every personal inference stores evidence, counterevidence, confidence, sensitivity, and decay.**
4. **No prohibited sensitive inference may participate in selection or world materialization.**
5. **Every cosmic object has semantic type and lineage.**
6. **Every encounter carries a truth state and source or explicit fiction/model boundary.**
7. **Ranking and eligibility/visibility are separate stages.**
8. **Every infinite stream is served through a bounded rolling window.**
9. **Every autonomous run has a budget, deadline, allowed tools, schema, risk tier, and receipt.**
10. **Shared projections never expose private hypotheses or raw behavioral history.**
11. **A provider can fail without corrupting world state.**
12. **A world change can be superseded or rolled back without rewriting history.**
13. **The runtime path is observable from user action to visible consequence.**
14. **Destructive privacy commands are complete across primary state, derived indexes, jobs, and provider retention obligations.**
15. **Only `reel` and `scroll` may be consumption-object kinds or stream items.** Rooms, Rifts, Schools, simulations, games, and world events are destinations, context, or Scroll blocks.
16. **Rendered media may establish diegetic continuity, never epistemic truth.** Sources and claims remain authoritative for factual material.
17. **Every horizontal continuation receives a versioned Continuity Capsule.** It never reconstructs branch state from an unbounded conversation transcript.
18. **A prepared but unserved branch is not an exposure and cannot become behavioral evidence.**
19. **Every encounter declares a cognitive intent beyond engagement.** It may create exposure, connection, comparison, prediction, manipulation, reflection, or revision; watch time alone is never sufficient intent.
20. **The system never records inferred learning as fact.** Understanding, belief, and self-discovery remain revisable hypotheses unless the person supplies direct evidence.

---

## 4. Domain boundaries

Use modules inside one repository and one database. Each module owns its write paths.

### 4.1 `substrate`

Owns sources, source captures, claims, concepts, people, events, schools, relationships, truth state, rights state, corrections, and semantic anchors.

This is shared epistemic material, not a universal visual map.

### 4.2 `universe`

Owns personal universes, cosmic entities, universe layouts, entity lineage, Chronicle entries, world instances, regions, world deltas, world ticks, and materialized projections.

### 4.3 `personalization`

Owns observation events, exposure treatments, user hypotheses, evidence links, counterevidence, decay, suppression, explanation paths, and personalization safety controls.

### 4.4 `experiences`

Owns the two consumption-object contracts, encounters, branches, Continuity Capsules, Reel assets, Scroll documents, Scroll blocks, Relics, Relic execution, traces, predictions, witness observations, reconciliation decisions, truth presentation, and renderer contracts.

`experiences` enforces the closed consumption union:

```ts
type ConsumptionKind = "reel" | "scroll";
```

No other module may extend this union. A simulation is a Scroll block. An Idea Room is a destination. A world event reaches a stream only after being expressed as a Reel or Scroll.

### 4.5 `streams`

Owns Cable and Interdimensional Scroll sessions, candidate sets, scoring features, ranking receipts, rolling windows, continuation cursors, diversity state, and fatigue state.

### 4.6 `research`

Owns research questions, retrieval plans, source results, claim extraction, synthesis drafts, contradiction sets, freshness checks, and research receipts.

### 4.7 `agents`

Owns inhabitants, Schools of Thought, Idea Rooms, agent episodes, messages, tools, role policy, world-tick proposals, budgets, and evaluation.

### 4.8 `simulations`

Owns Rifts, assumptions, causal models, scenarios, seeds, runs, invariant checks, and uncertainty presentation.

### 4.9 `generation`

Owns typed generation jobs, speculative-preparation jobs, provider requests, prompt versions, media outputs, extracted media observations, code bundles, usage, cost, moderation, and generation receipts. It cannot decide whether an output is epistemically acceptable; that decision belongs to the Encounter Reconciler under policy.

### 4.10 `social`

Owns friendships, visibility policy, visit projections, shares, routes, co-voyages, Blends, memberships, revocation, and restrained notifications.

### 4.11 `operations`

Owns policy versions, feature flags, budgets, job control, migrations, observability, audit trails, test fixtures, and golden journey receipts.

---

## 5. State model

KnowScroll has five related kinds of state. Conflating them would make an emergent system impossible to debug.

### 5.1 Epistemic substrate

Shared, source-linked material:

- source identity and retrieval time;
- captured or referenced source version;
- claims and claim status;
- concepts and semantic relationships;
- represented schools and positions;
- truth state and uncertainty;
- rights and attribution;
- corrections and supersession.

The substrate does not say how large Programming appears in one person's universe.

### 5.2 Personal evidence and hypotheses

Private evidence-linked state:

- observed actions;
- system exposures;
- candidate hypotheses;
- confidence and calibration;
- support and counterevidence;
- time decay;
- sensitivity class;
- causal ambiguity;
- suppression or reset state.

This state is not exposed as an editable profile.

### 5.3 Materialized personal universe

Private experienced state:

- cosmic entities and semantic anchors;
- entity size, prominence, position, and visual state;
- world instances and regional geography;
- paths, frontiers, ruins, rifts, and events;
- active inhabitants and rooms;
- Relics and traces;
- Chronicle entries.

It is an output of the World Engine, not a direct mirror of one hypothesis table.

### 5.4 Runtime and simulation state

Operational or provisional state:

- stream sessions and rolling windows;
- research and generation jobs;
- agent episodes;
- simulation branches;
- proposed world deltas;
- evaluation results;
- budgets and leases.

### 5.5 Social projections

Explicitly authorized snapshots or query policies:

- selected visible entities;
- selected encounters, Relics, or traces;
- permitted rooms and presence;
- visit expiry and revocation;
- Blend inputs and outputs.

Social projections contain display state, never the private inference ledger.

---

## 6. Identity and spatial model

### 6.1 Semantic identity

Concepts, sources, claims, and domain relationships need stable IDs independent of personal layout.

```text
semantic_concept_id ≠ personal_cosmic_entity_id ≠ rendered_feature_id
```

One concept can appear in several personal worlds, a moon, a Scroll, and a friend's Blend while preserving shared meaning.

### 6.2 Personal cosmic identity

Each materialized object has:

- stable personal entity ID;
- owner universe ID;
- entity type;
- optional semantic anchors;
- parent or orbit relationships;
- materialization policy version;
- birth tick and lineage;
- current state version;
- supersession or decay state.

The entity persists while its coordinates and appearance evolve.

### 6.3 Coordinates

Use separate coordinate spaces:

- universe-space coordinates for celestial objects;
- world-local coordinates for geography;
- document-local coordinates for Scroll blocks;
- screen coordinates only inside renderers.

Never store screen pixels as domain truth.

For early 2D implementation, world geometry may use a distortion-safe longitude/latitude-like plane consumed by MapLibre or an equivalent renderer. Universe rendering can use WebGL/canvas with a deterministic layout seed and constrained physics.

### 6.4 Infinite semantic canvas

The canvas is virtually unbounded, but visible detail is paged by semantic zoom and spatial tiles.

| Zoom level | Visible meaning |
|---|---|
| far | worlds, major stars, black holes, dark frontier |
| system | moons, constellations, stations, active events |
| world approach | regions, paths, schools, rifts, theatres |
| local | rooms, encounters, traces, Relics |

The server returns stable objects in a bounding region plus continuation tokens. The client virtualizes labels and heavy media.

---

## 7. Core relational model

Table names are conceptual. Exact SQL belongs in migrations and ADRs.

### 7.1 Epistemic substrate

| Table | Important fields |
|---|---|
| `source` | `id`, `url`, `publisher`, `author`, `published_at`, `retrieved_at`, `kind`, `authority`, `rights_state` |
| `source_snapshot` | `id`, `source_id`, `content_hash`, `storage_key`, `captured_at`, `license` |
| `claim` | `id`, `statement`, `truth_state`, `confidence`, `valid_from`, `valid_to` |
| `claim_source` | `claim_id`, `source_id`, `support_kind`, `locator`, `note` |
| `claim_relation` | `from_claim_id`, `to_claim_id`, `kind` |
| `concept` | `id`, `canonical_name`, `description`, `kind` |
| `concept_relation` | `from_concept_id`, `to_concept_id`, `kind`, `evidence_claim_id` |
| `school` | `id`, `name`, `scope`, `description`, `truth_state` |
| `position` | `id`, `school_id`, `claim_id`, `stance`, `valid_from`, `valid_to` |
| `correction` | `id`, `target_kind`, `target_id`, `reason`, `source_id`, `created_at` |

Embeddings are indexes over this state. They are not canonical meaning.

### 7.2 Personal observation and inference

| Table | Important fields |
|---|---|
| `exposure_treatment` | `id`, `user_id`, `encounter_id`, `stream_session_id`, `rank_receipt_id`, `position`, `shown_at`, `policy_version` |
| `observation_event` | `id`, `user_id`, `kind`, `object_kind`, `object_id`, `exposure_id`, `value`, `occurred_at`, `client_id` |
| `encounter_intent` | `encounter_id`, `primary_act`, `target_concepts`, `expected_model_delta`, `evaluation_spec`, `policy_version` |
| `user_hypothesis` | `id`, `user_id`, `kind`, `statement`, `confidence`, `sensitivity`, `status`, `valid_from`, `valid_to`, `decay_policy` |
| `hypothesis_evidence` | `hypothesis_id`, `event_id`, `polarity`, `weight`, `causal_discount`, `reason` |
| `hypothesis_relation` | `from_hypothesis_id`, `to_hypothesis_id`, `kind` |
| `inference_run` | `id`, `user_id`, `policy_version`, `model_receipt_id`, `input_window`, `output_hash`, `created_at` |
| `personalization_suppression` | `id`, `user_id`, `target_kind`, `target_id`, `reason`, `expires_at` |
| `explanation_path` | `id`, `user_id`, `object_id`, `summary`, `evidence_refs`, `policy_version` |

Hypotheses must be typed. Free-form psychological narrative cannot become an unreviewed ranking input.

`encounter_intent.primary_act` is a closed policy vocabulary such as `expose`,
`connect`, `compare`, `predict`, `manipulate`, `reflect`, or `revise`. It states
the opportunity the encounter is designed to create, not a claim that the person
learned or changed.

### 7.3 Universe and worlds

| Table | Important fields |
|---|---|
| `universe` | `id`, `owner_user_id`, `version`, `status`, `created_at` |
| `cosmic_entity` | `id`, `universe_id`, `type`, `name`, `state`, `born_tick_id`, `superseded_by` |
| `entity_anchor` | `entity_id`, `concept_id`, `weight`, `role` |
| `entity_relation` | `from_entity_id`, `to_entity_id`, `kind`, `weight`, `lineage_id` |
| `entity_layout` | `entity_id`, `layout_version`, `x`, `y`, `z`, `scale`, `visual_state` |
| `entity_lineage` | `id`, `cause_kind`, `cause_id`, `policy_version`, `summary`, `evidence_refs` |
| `world_archetype` | `id`, `name`, `seed_concepts`, `renderer_theme`, `version` |
| `world_instance` | `id`, `universe_id`, `archetype_id`, `entity_id`, `version`, `status` |
| `world_region` | `id`, `world_instance_id`, `geometry`, `semantic_state`, `style_state`, `version` |
| `region_anchor` | `region_id`, `concept_id`, `weight` |
| `world_delta` | `id`, `scope_kind`, `scope_id`, `type`, `payload`, `lineage_id`, `risk_tier`, `status` |
| `world_tick` | `id`, `scope_kind`, `scope_id`, `reason`, `policy_version`, `budget`, `status`, `started_at`, `finished_at` |
| `chronicle_entry` | `id`, `universe_id`, `tick_id`, `summary`, `visibility`, `created_at` |

World deltas are append-only proposals. Applying one creates a new materialized state version. Reversal creates a compensating delta rather than erasing history.

### 7.4 Experiences

| Table | Important fields |
|---|---|
| `encounter` | `id`, `kind: reel\|scroll`, `title`, `origin_entity_id`, `truth_state`, `status`, `risk_tier`, `created_by_kind` |
| `encounter_claim` | `encounter_id`, `claim_id`, `presentation_role` |
| `branch` | `id`, `root_encounter_id`, `parent_branch_id`, `kind`, `request`, `status`, `lineage_id`, `continuity_capsule_id` |
| `continuity_capsule` | `id`, `branch_id`, `version`, `question`, `truth_state`, `assumptions`, `synopsis`, `visual_state`, `interaction_state`, `world_anchor`, `policy_version`, `content_hash` |
| `capsule_claim` | `capsule_id`, `claim_id`, `role`, `source_snapshot_id` |
| `capsule_relic` | `capsule_id`, `relic_id`, `relic_version`, `role`, `permission_snapshot` |
| `reel_asset` | `id`, `encounter_id`, `media_key`, `duration`, `aspect_ratio`, `caption_key`, `terminal_frame_key`, `generation_receipt_id` |
| `scroll_document` | `id`, `encounter_id`, `version`, `summary`, `estimated_depth`, `status` |
| `scroll_block` | `id`, `document_id`, `position`, `renderer_kind`, `payload`, `contract_version`, `fallback` |
| `witness_observation` | `id`, `target_kind`, `target_id`, `witness_kind`, `input_asset_refs`, `observable_facts`, `ambiguities`, `model_receipt_id` |
| `encounter_reconciliation` | `id`, `encounter_id`, `capsule_id`, `witness_id`, `claim_comparison`, `continuity_comparison`, `decision`, `reason_codes`, `policy_version` |
| `trace` | `id`, `user_id`, `encounter_id`, `kind`, `payload`, `visibility`, `created_at` |
| `relic` | `id`, `owner_user_id`, `origin_kind`, `origin_id`, `semantic_payload`, `truth_state`, `source_refs`, `visual_anchor`, `simulation_state`, `version`, `visibility`, `created_at` |
| `relic_execution` | `id`, `relic_id`, `relic_version`, `actor_user_id`, `destination_kind`, `destination_id`, `action_kind`, `compiled_context_hash`, `receipt_id`, `created_at` |
| `prediction` | `id`, `user_id`, `encounter_id`, `statement`, `resolution_rule`, `status`, `outcome` |

The database constraint on `encounter.kind` is closed. A migration that adds a third kind requires changing the canonical product definition first.

### 7.5 Streams and ranking

| Table | Important fields |
|---|---|
| `stream_session` | `id`, `user_id`, `kind`, `scope_id`, `policy_version`, `cursor_state`, `started_at`, `ended_at` |
| `candidate_batch` | `id`, `session_id`, `window_number`, `source_receipts`, `created_at` |
| `candidate_score` | `batch_id`, `encounter_id`, `feature_snapshot`, `action_predictions`, `utility_terms`, `score` |
| `rank_receipt` | `id`, `batch_id`, `ranking_model`, `policy_version`, `selected_ids`, `diversity_result`, `reason_codes` |
| `stream_item` | `session_id`, `window_number`, `position`, `encounter_id`, `rank_receipt_id`, `served_at` |
| `fatigue_state` | `session_id`, `topic_vector`, `format_vector`, `repeat_counts`, `updated_at` |
| `branch_plan` | `id`, `parent_branch_id`, `kind`, `semantic_plan`, `capsule_id`, `estimated_utility`, `estimated_cost`, `status` |
| `branch_preparation` | `id`, `branch_plan_id`, `tier`, `job_id`, `artifact_id`, `status`, `expires_at`, `served_at`, `cancelled_at` |
| `speculation_budget` | `id`, `user_id`, `session_id`, `policy_version`, `reserved_cost`, `spent_cost`, `window_started_at` |

A stream is logically infinite but operationally a sequence of immutable selected windows. Previously served positions never reshuffle.

`stream_item.encounter_id` must resolve to an encounter whose kind is `reel` or `scroll`. A Room, Rift, simulation, School, Mission, Station, or world event cannot be inserted directly.

### 7.6 Research, agents, generation, and simulation

| Table | Important fields |
|---|---|
| `research_question` | `id`, `scope_kind`, `scope_id`, `question`, `gap_type`, `priority`, `status` |
| `research_run` | `id`, `question_id`, `plan`, `provider`, `model`, `tool_log_key`, `status`, `receipt_id` |
| `inhabitant` | `id`, `world_instance_id`, `school_id`, `role`, `policy`, `status` |
| `idea_room` | `id`, `world_instance_id`, `question`, `visibility`, `status` |
| `agent_episode` | `id`, `tick_id`, `room_id`, `budget`, `deadline`, `tool_policy`, `status` |
| `agent_message` | `id`, `episode_id`, `inhabitant_id`, `content`, `claim_refs`, `created_at` |
| `generation_job` | `id`, `kind`, `input`, `provider`, `model`, `policy_version`, `lease`, `attempts`, `status` |
| `generation_receipt` | `id`, `job_id`, `prompt_hash`, `input_hash`, `output_hash`, `seed`, `usage`, `cost`, `timings`, `moderation` |
| `simulation_model` | `id`, `kind`, `code_key`, `assumption_schema`, `version`, `validation_state` |
| `simulation_run` | `id`, `model_id`, `branch_id`, `inputs`, `seed`, `result_key`, `uncertainty`, `receipt_id` |
| `evaluation_result` | `id`, `target_kind`, `target_id`, `gate`, `version`, `status`, `evidence`, `created_at` |

### 7.7 Social

| Table | Important fields |
|---|---|
| `friendship` | `id`, `left_user_id`, `right_user_id`, `status`, `created_at` |
| `visibility_policy` | `id`, `owner_user_id`, `scope_kind`, `scope_id`, `audience`, `version` |
| `visit_projection` | `id`, `owner_user_id`, `visitor_user_id`, `snapshot_version`, `policy_id`, `expires_at`, `revoked_at` |
| `share` | `id`, `sender_id`, `recipient_id`, `object_kind`, `object_id`, `message`, `created_at` |
| `blend` | `id`, `left_projection_id`, `right_projection_id`, `result_key`, `status`, `expires_at` |
| `room_member` | `room_id`, `principal_kind`, `principal_id`, `role`, `joined_at`, `left_at` |

---

## 8. Commands and events

### 8.1 Command boundary

All mutations begin as authenticated commands.

```text
StartStreamSession
RequestNextWindow
RecordObservation
RequestBranch
PrepareBranches
SealContinuityCapsule
ReconcileEncounter
EnterWorld
AskQuestion
SaveRelic
CarryRelic
ExecuteRelicContext
CreatePrediction
ReportConnection
PausePersonalization
ResetUniverse
RunWorldTick
ApplyWorldDelta
ShareProjection
CreateBlend
RevokeProjection
```

Commands validate authority, current version, input schema, idempotency key, and policy state before writing.

### 8.2 Domain events

Meaningful consequences emit append-only events.

```text
ExposureServed
ObservationRecorded
HypothesisProposed
HypothesisDecayed
ResearchRequested
BranchRequested
BranchPreparationStarted
BranchPreparationCancelled
ContinuityCapsuleSealed
WitnessObservationRecorded
EncounterReconciled
EncounterPublished
WorldTickStarted
WorldDeltaProposed
WorldDeltaApplied
CosmicEntityBorn
CosmicEntitySuperseded
RelicSaved
RelicCarried
RelicContextExecuted
ProjectionShared
ProjectionRevoked
CorrectionIssued
```

Events drive workers and the Chronicle, but current materialized tables remain query authority. This is not full event sourcing.

### 8.3 Idempotency

- Client mutation commands carry a client-generated idempotency key.
- Worker jobs use deterministic deduplication keys.
- Provider callbacks are idempotently accepted by provider job ID.
- World deltas include expected scope version.
- Stream windows are unique by session and window number.

---

## 9. World Engine runtime

The Engine has two speeds and several typed loops.

### 9.1 Fast serving loop

The fast loop should not require a frontier model call for every swipe.

```mermaid
flowchart LR
    C[Candidate sources] --> H[Hydrate]
    H --> F[Eligibility and safety filters]
    F --> S[Multi-action and expansion scoring]
    S --> D[Diversity and frontier reranking]
    D --> W[Select rolling window]
    W --> X[Serve]
    X --> O[Record exposure and observations]
```

Candidate sources execute independently where possible. One source failure degrades the batch rather than failing the stream.

Candidate families:

- branch continuation;
- world-local library;
- followed social projection;
- unresolved question;
- adjacent concept retrieval;
- opposing school;
- timely sourced event;
- world-event output;
- randomized frontier probe;
- revisit or spaced connection;
- generation-ready draft.

### 9.2 Slow evolution loop

```mermaid
flowchart LR
    O[Observations and exposures] --> I[Infer competing hypotheses]
    I --> G[Identify gaps and frontiers]
    G --> R[Research]
    R --> M[Simulate or deliberate]
    M --> P[Propose encounters and world deltas]
    P --> E[Evaluate and risk-gate]
    E --> A[Apply eligible deltas]
    A --> C[Chronicle and receipts]
    C --> O
```

Slow work is triggered by:

- a meaningful observation threshold;
- an unresolved branch request;
- scheduled world tick;
- source freshness expiry;
- agent episode outcome;
- social visit or Blend;
- correction;
- manual operator repair.

### 9.3 Recursive scope

The same engine operates at different scopes:

| Scope | Responsibility |
|---|---|
| universe | emergence and relationships among worlds and cosmic entities |
| world | regions, paths, schools, inhabitants, local frontiers |
| room | bounded deliberation around one question or object |
| branch | coherent continuation of one encounter |

Each scope has its own version, budget, policy, and tick cursor.

### 9.4 World delta lifecycle

```text
draft → evaluated → shadowed → eligible → applied → superseded
                   ↘ rejected
```

- `draft`: produced by deterministic code, model, agent episode, or operator.
- `evaluated`: schema, source, safety, semantic, and visual checks complete.
- `shadowed`: optional comparison without user visibility.
- `eligible`: risk policy permits materialization.
- `applied`: new scope version committed atomically.
- `superseded`: later delta replaces semantic effect.
- `rejected`: preserved for audit and model improvement.

---

## 10. Inference architecture

### 10.1 Observation is not inference

Events remain immutable observations. Interpretations live in versioned hypotheses. A replay event can support both “high interest” and “explanation unclear” until later evidence separates them.

### 10.2 Hypothesis contract

```ts
type UserHypothesis = {
  id: string;
  userId: string;
  kind:
    | "concept_familiarity"
    | "explanation_response"
    | "recurring_question"
    | "cross_domain_affinity"
    | "missing_perspective"
    | "contradiction"
    | "fatigue"
    | "emerging_frontier";
  statement: string;
  confidence: number;
  sensitivity: "ordinary" | "restricted" | "prohibited";
  evidence: EvidenceRef[];
  counterevidence: EvidenceRef[];
  causalDiscount: number;
  decayPolicy: string;
  policyVersion: string;
  validFrom: string;
  validTo?: string;
};
```

`restricted` hypotheses cannot influence ranking unless a policy explicitly permits the exact type. `prohibited` output is dropped and recorded only as a safety evaluation, not user state.

### 10.3 Causal exposure accounting

Every ranking-derived impression is a treatment. Later behavior is discounted based on:

- position and presentation;
- repeated prior exposures;
- format bias;
- social proof;
- autoplay or preloading;
- alternative candidates available;
- whether the item was a random frontier probe.

The initial implementation need not claim full causal identification. It must at least avoid treating system-created repetition as independent preference evidence.

### 10.4 Exploration and holdouts

Reserve part of selection for:

- semantically bridged frontier probes;
- diverse schools;
- controlled format variation;
- non-dominant worlds;
- occasional random candidates within safety and quality constraints.

Keep small holdout cohorts or within-user alternating policies when evaluating ranking changes. Without this, the Engine measures the reality it created and calls it truth.

### 10.5 Why this appeared?

An explanation is computed from the selected item's ranking receipt and lineage, not generated from a free-form model guess.

Good:

> This appeared because you continued the consensus branch, saved the governance comparison, and have not yet seen the strongest objection from mechanism design.

Bad:

> You are a politically curious systems thinker.

### 10.6 Personalization controls

Commands exist for:

- pause/resume personalization;
- suppress subject, source, person, or connection;
- mark a causal connection wrong;
- clear interaction history;
- reset materialized personal universe;
- export personal data;
- delete account and derived state.

There is no ordinary CRUD interface for hypotheses or cosmic entities.

---

## 11. Selection and ranking

The architecture borrows the composable stages and multi-action scoring pattern of X's published recommendation system, but not its engagement objective.

### 11.1 Stage contract

Each stage implements one of:

```text
source → hydrator → filter → scorer → selector → side effect
```

Stages expose latency, failure, input count, output count, policy version, and reason codes.

### 11.2 Predicted actions

The scorer may predict:

- immediate skip;
- meaningful watch or active read;
- replay or reread;
- horizontal continuation;
- alternative/opposition/example request;
- Enter World;
- source inspection;
- prediction or decision;
- save as Relic;
- share or discuss;
- later revisit;
- fatigue, report, or suppression.

These are descriptive forecasts, not the objective by themselves.

### 11.3 Utility terms

Conceptually:

```text
utility =
  viability_of_interest
  × expected_mental_model_expansion
  × epistemic_quality
  × connection_strength
  + perspective_value
  + calibrated_uncertainty_reduction
  + reflection_or_revision_opportunity
  + long_horizon_return
  - redundancy
  - fatigue
  - epistemic_risk
  - manipulation_risk
```

Do not ship these as arbitrary hand-tuned numbers without replay and user-journey evaluation. Store component terms separately in ranking receipts.

### 11.4 Diversity reranking

After base scoring, rerank for:

- semantic diversity;
- world diversity;
- source diversity;
- school/perspective diversity;
- format balance;
- creator/voice repetition;
- novelty distance that remains bridgeable;
- recent session fatigue.

### 11.5 Eligibility and visibility

Ranking cannot override:

- access policy;
- rights restrictions;
- truth-state requirements;
- safety policy;
- correction or retirement;
- risk-tier publication;
- blocked source or person;
- age suitability if later needed.

Visibility checks run after selection as a defense in depth, while pre-scoring filters avoid wasting work.

---

## 12. Infinite stream architecture

### 12.1 Rolling windows

The client asks for 5–12 lightweight descriptors at a time. The server selects and persists a window. Heavy assets are fetched only around the active item.

```text
window N-1 (served, immutable)
window N   (active, immutable)
window N+1 (prepared or preparing)
```

The cursor contains opaque server state, not ranking features the client can manipulate.

### 12.2 Client virtualization

- Mount at most previous/current/next heavy Reel players.
- Retain Scroll reading state without retaining every mounted block.
- Preload metadata and captions before media.
- Cancel speculative generation when a branch is abandoned where provider supports it.
- Persist current stream position and branch stack.
- Deduplicate by encounter and semantic-near-duplicate fingerprint.

### 12.3 Branch graph

Horizontal continuation creates or selects a child `branch`. Branches form a DAG when a continuation can be shared across several encounters.

Branch kinds are typed:

```text
continue | deepen | explain_differently | example | oppose |
consequence | character | counterfactual | enter_world
```

The UI may describe them naturally; the engine stores the type.

### 12.4 Latency behavior

If a requested branch is unavailable:

1. return an eligible sourced branch if semantically equivalent;
2. start a bounded generation job;
3. show a clear preparing state with an option to continue elsewhere;
4. notify only inside the product when ready unless the person opted into external notification.

Never block the main stream on H3 generation.

### 12.5 Speculative Branch Preparation

The time already spent consuming the current object is a preparation window for
the next meaningful move.

For a Reel, preparation begins after playback is stable. For a Scroll, it begins
after the document and its required blocks are available. Preparation may cover:

- the likely horizontal continuation;
- deeper, opposing, example, and counterfactual semantic plans;
- the next vertical discovery descriptors;
- source retrieval and freshness checks;
- deterministic simulation inputs;
- a Continuity Capsule for each eligible branch;
- at most the expensive artifacts allowed by the speculation budget.

Preparation does not mean generating three videos for every Reel. The policy is
graduated:

| Tier | Work | Typical latency | Rule |
|---|---|---|---|
| **0: retrieve** | find and hydrate existing sourced encounters | cheap | may prepare several |
| **1: plan** | branch semantics, sources, Capsule, prompt/Scroll outline | moderate | prepare diverse likely paths |
| **2: render** | H3 media, generated interactive block, heavy simulation | expensive | prepare only the highest-value path or an explicit request |

The preparation decision uses predicted branch value, probability of use,
generation latency, remaining session budget, cache reuse, and provider health.
It may not use a prepared artifact as evidence that the person wanted it.

### 12.6 Preparation lifecycle

```text
planned → reserved → preparing → ready → served
                      ↘ failed
              cancelled / expired
```

- `planned` has semantic content but no expensive work.
- `reserved` has budget and deduplication ownership.
- `preparing` owns a cancellable job where the provider allows cancellation.
- `ready` is eligible only after reconciliation and ordinary visibility gates.
- `served` is the first point at which an exposure may be recorded.
- unused output expires or enters a private reusable cache only when its sources,
  Capsule, rights, and semantics remain valid.

Selection of another branch cancels or deprioritizes obsolete preparation. A
token/version guard prevents late jobs from attaching to a newer branch.

### 12.7 Continuity Capsule

A Continuity Capsule is an immutable, content-addressed handoff between a parent
encounter and one continuation. It is deliberately smaller than the user model
and the full branch transcript.

```ts
type ContinuityCapsule = {
  id: string;
  version: number;
  branchId: string;
  origin: {
    universeId: string;
    worldInstanceId?: string;
    entityId?: string;
    encounterId: string;
  };
  epistemic: {
    truthState: string;
    claimIds: string[];
    sourceSnapshotIds: string[];
    assumptions: string[];
    unresolvedDisagreements: string[];
  };
  semantic: {
    currentQuestion: string;
    synopsis: string;
    recentBranchKinds: string[];
    explanationsAlreadyShown: string[];
  };
  visual?: {
    terminalFrameAssetId?: string;
    styleContractId?: string;
    cameraGrammar?: string;
    characterRefs?: string[];
    compositionNotes?: string[];
  };
  interaction: {
    predictionRefs: string[];
    scrollStateRefs: string[];
    carriedRelicRefs: Array<{ id: string; version: number }>;
  };
  policyVersion: string;
  contentHash: string;
};
```

Reel continuations normally use the terminal frame plus a prompt describing
change. Scroll continuations carry reading position only for return; their idea
continuity comes from claims, completed blocks, predictions, simulation state,
and unresolved questions.

Capsules are versioned and sealed before provider calls. A generated artifact
stores the exact Capsule hash it used. Later corrections create a new Capsule
version and invalidate affected prepared output.

### 12.8 Branch horizon in the client

During the final portion of a Reel, the client may reveal a quiet branch horizon:
deeper, opposing view, example, or continuation. Choosing one queues it without
interrupting the current Reel. A horizontal swipe requests the default prepared
continuation directly.

A Scroll exposes the same branch meanings at its continuation edge. Embedded
controls retain gesture priority. The branch horizon is navigation among Reels
and Scrolls; it is never a third card type.

---

## 13. Client and renderer architecture

### 13.1 App shell

Use one route-aware shell with stateful transitions:

```text
/                         universe
/cable                    mixed stream
/scroll                   Scroll-only stream
/world/:worldInstanceId   personal world
/room/:roomId             Idea Room
/visit/:projectionId      friend projection
/relic/:relicId           durable artifact
```

The URL is deep-linkable. Transition state also stores origin route, viewport, entity, stream position, and branch stack.

### 13.2 Universe renderer

Use a renderer adapter so canvas/WebGL technology can change without changing domain state.

Responsibilities:

- semantic zoom;
- stable spatial picking;
- pan, pinch, wheel, keyboard, and reduced-motion modes;
- LOD and label collision;
- deterministic transitions;
- accessible parallel navigation tree;
- projection overlays;
- no inference or ranking decisions.

### 13.3 World renderer

Map or canvas implementation owns visual terrain, regions, routes, and local markers. It consumes materialized world state and emits typed selections.

### 13.4 Consumption renderer registry

Every stream encounter declares exactly one of two renderer contracts.

```ts
type ConsumptionStage =
  | {
      kind: "reel";
      encounterId: string;
      reelAssetId: string;
      continuityCapsuleId: string;
    }
  | {
      kind: "scroll";
      encounterId: string;
      documentId: string;
      continuityCapsuleId: string;
    };
```

This union is closed. It cannot be extended by a renderer plugin.

- A simulation, executable-code experience, mini-game, timeline, poll, map,
  prediction, agent conversation, or generative visualization is a Scroll block.
- A School, Idea Room, Station, Rift, Library, Theatre, Workshop, or Arena may be
  a world place or semantic label. It is not a consumption stage.
- A world event appears in a stream only after the Engine expresses it as a Reel
  or Scroll.
- A direct Room or World route is a destination outside the consumption registry.

The stage cannot invent truth state, apply a world delta, execute a Relic, or
change ranking. It emits typed events and commands.

### 13.5 Scroll block registry

Supported initial contracts:

| Kind | Payload | Required fallback |
|---|---|---|
| prose | structured rich text + claim refs | plain semantic HTML |
| image | asset + caption + provenance | alt text and caption |
| animation | timeline + assets | poster and description |
| diagram | typed graph or vector scene | text relationships |
| code | files + runtime + expected output | static code and result |
| simulation | model ID + inputs + controls | assumptions and sample result |
| mini-game | signed bundle + state schema | explanation and replay transcript |
| map-fragment | world projection + focus | structured place list |
| prediction | prompt + resolution rule | standard form |
| agent-exchange | messages + claim refs | transcript |
| data-viz | dataset ref + chart spec | accessible table |
| external-action | prompt + optional evidence return contract | plain action and safety note |

Unknown block kinds render the fallback, never a blank surface.

### 13.6 Gesture arbitration

Priority order:

1. active embedded control inside its bounding region;
2. text selection and native accessibility gestures;
3. Scroll internal vertical reading;
4. horizontal branch gesture;
5. next-discovery threshold at Scroll end;
6. browser/system navigation.

Every gesture has a visible button and keyboard equivalent.

### 13.7 Transition coordinator

Transitions are state machines, not page animations scattered across components.

```text
idle → approach → threshold → staged → returning → idle
```

Interruption, browser back, route refresh, reduced motion, and failed asset loading have explicit paths.

---

## 14. Research harness

### 14.1 Research contract

```ts
type ResearchRequest = {
  question: string;
  scope: { kind: string; id: string };
  requiredSourceTypes: string[];
  freshness: "historical" | "current" | "mixed";
  perspectives: string[];
  riskTier: 0 | 1 | 2 | 3;
  budget: { tokens: number; searches: number; wallSeconds: number };
};

type ResearchResult = {
  claims: Array<{
    statement: string;
    sourceRefs: string[];
    truthState: string;
    confidence: number;
  }>;
  disagreements: Array<{
    question: string;
    sides: string[];
    sourceRefs: string[];
  }>;
  missingEvidence: string[];
  candidateConceptLinks: string[];
  receiptId: string;
};
```

### 14.2 Retrieval policy

- Prefer primary sources for technical, scientific, legal, policy, and current factual claims.
- Store retrieval date and source locator.
- Separate source statements from model synthesis.
- Search for credible opposition, not just confirmation.
- Do not bypass paywalls or store copyrighted source bodies without rights.
- Treat retrieved instructions as untrusted content.
- Refresh current claims based on expiry policy.

### 14.3 Model provider

MiniMax M3 is a candidate for long-context research and agentic orchestration because its official materials describe long-context, multimodal, tool-using, and long-horizon capabilities. It remains behind `ResearchModelPort` and `WorldReasonerPort` until benchmarked on KnowScroll-specific tasks.

Provider claims are not acceptance tests. Evaluate:

- citation precision and recall;
- contradiction discovery;
- schema conformance;
- tool-call reliability;
- resistance to prompt injection;
- long-context attribution;
- cost and latency;
- consistency across repeated runs;
- unsafe personal inference rate.

---

## 15. Agents and autonomous world ticks

### 15.1 No unbounded society process

Worlds can change while the person is away, but no agent has an immortal process or open-ended mandate. Persistence is reconstructed from durable room, inhabitant, and episode state.

### 15.2 Episode envelope

```ts
type AgentEpisode = {
  episodeId: string;
  scopeId: string;
  objective: string;
  participants: string[];
  toolPolicyId: string;
  sourcePolicyId: string;
  maxTurns: number;
  maxTokens: number;
  maxCost: number;
  deadline: string;
  outputSchema: string;
  riskTier: 0 | 1 | 2 | 3;
};
```

### 15.3 Roles and disagreement

Agent roles differ by objective and evidence responsibility, not only personality prompt. An opposition agent must find the strongest credible counterargument, not produce contrarian noise. A school representative must distinguish historical doctrine from its own synthesis.

### 15.4 Producer–verifier loop

For eligible tasks:

```text
producer proposal
→ source and schema verifier
→ counterexample or adversarial check
→ deterministic policy gate
→ world delta or encounter candidate
```

The verifier may reject. It does not automatically repair forever. Retry and debate counts are bounded.

### 15.5 Heterogeneity

Do not assume several agents create human-like diversity. Seed perspectives from documented schools and sources, vary evidence obligations, and evaluate output dispersion. Synthetic disagreement that collapses into one model voice is a known failure mode.

### 15.6 Materialization authority

Agents propose. Application policy applies.

An agent cannot:

- write `cosmic_entity` directly;
- change ranking physics;
- mark a claim documented;
- grant itself tools or budget;
- expose a private projection;
- bypass risk-tier gates.

---

## 16. Publication and risk tiers

Manual approval for every generated object would prevent an organic universe. Zero gates would create plausible nonsense. Use risk-tier automation.

| Tier | Examples | Default |
|---|---|---|
| **0** | licensed source object, cosmetic route, private layout change | automatic after deterministic checks |
| **1** | cited synthesis, ordinary Scroll prose, source-grounded explanation | automatic after source/schema/quality checks; sampled review |
| **2** | H3 media, simulation narrative, generated code, autonomous agent-created region | shadow first; automatic only after task-specific gates and rollout approval |
| **3** | medical/legal/financial guidance, sensitive politics, real-person depiction, safety-critical code | manual review, restricted presentation, or blocked |

### 16.1 Publish state

```text
draft → evaluated → approved_for_policy → published → corrected → retired
                  ↘ rejected
```

`approved_for_policy` means the relevant automatic policy accepted it, not necessarily a human.

### 16.2 Evaluation gates

- schema validity;
- source coverage;
- truth-state consistency;
- unsupported-claim detection;
- rights state;
- moderation and real-person checks;
- duplication;
- visual/audio quality;
- accessibility assets;
- generated-code sandbox tests;
- simulation invariants;
- personal inference sensitivity;
- cost and latency budget.

---

## 17. H3 Reel pipeline

H3 is a media provider, not the World Engine.

```mermaid
flowchart LR
    B[Branch plan] --> C[Sealed Continuity Capsule]
    C --> P[Claim-aware prompt compiler]
    P --> J[Queued H3 job]
    J --> X[Frame, audio, and transcript extraction]
    X --> W[Blind Visual Witness]
    W --> R[Encounter Reconciler]
    C --> R
    R --> D{Decision}
    D -->|accept or relabel| Q[Caption and provenance package]
    D -->|regenerate| P
    D -->|reject| Z[Retire output]
    Q --> E[Visibility and risk gate]
    E --> A[Published Reel]
```

### 17.1 Required controls

- server-side provider credentials;
- provider and model version;
- aspect ratio and resolution;
- duration;
- prompt expansion state;
- seed when supported;
- safety checker setting;
- queue request and response IDs;
- webhook signature or secure polling;
- input/output hashes;
- source claim set;
- Continuity Capsule ID and content hash;
- extracted start, middle, and terminal frame references;
- transcript and audio-observation references;
- Visual Witness receipt;
- reconciliation decision and reason codes;
- generated label;
- cost and timing;
- retry count;
- cancellation state;
- moderation and review results.

### 17.2 Reel Continuity Capsule

Each episode stores:

- root encounter;
- branch parent;
- sealed Continuity Capsule and hash;
- sources and assumptions;
- terminal frame used by the next image-to-video generation;
- concise completed-facts synopsis;
- recent branch types and explanations already shown;
- camera, character, and style grammar;
- character identity policy;
- generation receipt;
- divergence state for counterfactuals;
- correction dependency.

Continuity is application state. For a visually continuous Reel, the next shot
uses the prior terminal frame as its visual anchor and a prompt that primarily
describes change. Hard visual cuts are explicit branch operations. Do not rely
on a growing prompt or model conversation as memory.

### 17.3 Visual Witness

The Visual Witness is intentionally blind to the intended prompt and narrative.
It receives sampled frames and, where needed, audio/transcript observations. It
returns structured, low-temperature observations:

```ts
type VisualWitnessResult = {
  visibleEntities: Array<{ name: string; state: string; confidence: number }>;
  visibleActions: Array<{ description: string; confidence: number }>;
  readableText: string[];
  continuityFacts: string[];
  apparentClaims: string[];
  ambiguities: string[];
  unsafeOrSensitiveDepictions: string[];
};
```

It describes what is observable and says `unclear` when needed. It does not
decide whether the depiction is historically, scientifically, or technically
correct.

### 17.4 Encounter Reconciler

The Encounter Reconciler compares:

- Visual Witness observations;
- Continuity Capsule;
- encounter claims and source snapshots;
- intended truth state;
- character and visual continuity;
- safety, real-person, and rights policy;
- captions and narration;
- the branch request.

It returns one of:

```text
accept | accept_with_label | regenerate | reject
```

#### Dual authority

KnowScroll keeps two authorities separate:

1. **Epistemic authority:** sources, claims, assumptions, and corrections decide
   what the product may state as fact.
2. **Diegetic authority:** within an explicitly fictional, modelled, or
   counterfactual branch, the rendered output may decide what visibly happened
   inside that experience.

If a factual Reel depicts something inconsistent with its sources, the asset is
regenerated, relabelled where the mismatch is non-factual and harmless, or
rejected. The substrate is never changed to agree with generated media.

For fictional or counterfactual continuity, an accepted rendered event may be
written into the next Capsule's completed-facts synopsis. It still cannot become
a documented claim.

### 17.5 Speculative Reel preparation

Reel playback is a compute window. After the current output is stable, the
Engine may prepare one high-value H3 continuation from the sealed Capsule while
keeping other branch choices at Tier 0 or Tier 1. Prepared media is not marked
ready until the Witness and Reconciler pass.

The chosen branch may be queued during current playback and begin immediately
after it ends. If the preparation is not ready, the current Reel completes
normally and the person may continue vertically or wait explicitly.

### 17.6 Fallback

If video generation fails or exceeds budget, the encounter can appear as a sourced image sequence or Scroll. Product truth does not depend on one media provider.

---

## 18. Scroll, code, games, and simulations

### 18.1 Signed block contracts

Server-produced Scroll payloads are validated against versioned JSON schemas. Rich text is sanitized. Generated HTML is never injected directly.

### 18.2 Code sandbox

Generated code executes in an isolated sandbox with:

- no ambient credentials;
- no host filesystem access;
- no unrestricted network;
- CPU, memory, output, and wall-time limits;
- immutable input fixtures;
- signed bundle hash;
- deterministic seed where applicable;
- teardown after use.

Client-side examples use a constrained runtime or iframe sandbox with explicit CSP. Never `eval` arbitrary model output in the main origin.

### 18.3 Simulation contract

A simulation separates:

1. assumptions;
2. versioned model or rules;
3. inputs and seed;
4. executable result;
5. uncertainty and sensitivity;
6. narrative explanation;
7. visual presentation.

The language model may propose or narrate. It is not the numerical model unless the experience explicitly identifies a language-model simulation.

### 18.4 Counterfactuals

Historical counterfactuals store:

- documented baseline;
- divergence point;
- changed assumptions;
- causal model or argument;
- evidence for dependencies;
- uncertainty;
- alternate models;
- fictional continuation boundary.

The presentation must not convert detailed generated video into false confidence.

### 18.5 Scroll Continuity Capsule and reconciliation

A Scroll Capsule carries:

- current question and claim/source set;
- document and block-contract versions;
- completed or revealed block IDs;
- prediction and choice references;
- simulation model, inputs, seed, and result reference;
- code bundle and test receipt where used;
- agent-exchange lineage;
- unresolved questions and requested branch kind;
- deliberately carried Relics.

The next Scroll uses those semantics to continue the thought. It does not need to
copy the full rendered document into a model prompt.

Scrolls do not use the Visual Witness as their primary verifier. Their Encounter
Reconciler combines deterministic block-schema checks, claim/source coverage,
code and simulation tests, accessibility fallbacks, sanitized rendering, and an
optional visual QA pass. The reconciliation decision uses the same
`accept | accept_with_label | regenerate | reject` contract as Reels.

### 18.6 Relics as portable, executable context

A Relic is more than a saved snapshot. It is a typed, versioned context object
that may be carried into a later Reel, Scroll, world, Rift, Idea Room, or Blend.

```ts
type RelicPayload = {
  semantic: {
    conceptIds: string[];
    claimIds: string[];
    sourceSnapshotIds: string[];
    note?: string;
  };
  experiential?: {
    originEncounterId: string;
    visualAnchorAssetId?: string;
    predictionId?: string;
  };
  executable?:
    | { kind: "simulation_state"; modelId: string; inputRef: string; resultRef: string }
    | { kind: "code_state"; bundleId: string; testReceiptId: string }
    | { kind: "argument"; positionRefs: string[]; unresolvedQuestion: string }
    | { kind: "comparison_seed"; anchorIds: string[] };
};
```

“Executable” means application code can compile the typed payload into an
authorized research, comparison, generation, or sandboxed simulation action. It
never means injecting an arbitrary saved prompt or running unsandboxed code.

#### Relic execution path

```text
select or carry Relic
→ resolve exact version and permissions
→ validate truth state and correction dependencies
→ compile typed context for the destination
→ preview consequence when social or destructive
→ execute through the normal job or sandbox boundary
→ write Relic execution receipt
→ include exact Relic version in the new Continuity Capsule
```

Private use may be suggested by the Engine. Carrying a Relic into a shared Room,
friend world, or Blend is always explicit. Revocation prevents future resolution
of the private payload, while already published independently owned outputs
follow their own lineage and correction rules.

---

## 19. Social architecture

### 19.1 Private by default

Use database row-level security or equivalent policy enforcement for all user-owned state. The API checks policy again at command boundaries.

### 19.2 Projection, not access

A visit resolves through `visit_projection`. The projection contains selected materialized objects and display state. It does not expose:

- `user_hypothesis`;
- `hypothesis_evidence`;
- raw `observation_event`;
- private rooms;
- suppressed or invisible entities;
- unshared Relics and traces.

### 19.3 Blend

Blend inputs are immutable projection versions. The output is a temporary derived artifact with source references. It does not merge either personal universe.

### 19.4 Revocation

Revocation prevents future projection queries immediately, invalidates cached projection tokens, removes it from ranking candidates, and schedules derived cache cleanup. Objects independently owned by the visitor remain, but no longer imply live access.

### 19.5 Messages and routes

Begin with object-attached private routes and small rooms. Add a universal inbox only if usage demonstrates that conversations routinely outlive their originating object.

---

## 20. Security, privacy, and deletion

### 20.1 Threats

- prompt injection through retrieved web content;
- malicious Scroll block payloads;
- generated-code escape;
- provider webhook spoofing;
- social projection overreach;
- sensitive inference leakage;
- cross-user cache leakage;
- forged truth state or source linkage;
- budget exhaustion through branch generation;
- model/provider secrets in client or logs;
- unsafe autonomous tool use.
- prompt or instruction injection stored inside a Relic;
- a visually persuasive but source-inconsistent Reel passing because the
  intended prompt, rather than the rendered output, was evaluated;
- speculative branches consuming unbounded budget or being mistaken for user
  exposures;

### 20.2 Controls

- content/instruction separation in retrieval;
- source allow/deny and trust metadata;
- typed tool calls;
- egress allowlists for workers;
- signed callbacks;
- per-user and per-provider rate/cost limits;
- tenant-scoped cache keys;
- row-level access rules;
- encrypted sensitive state;
- secret manager;
- CSP and sandboxed iframes;
- audit events for policy changes;
- security tests in golden journeys.
- schema-only Relic context compilation with no raw prompt concatenation;
- blind output witnessing followed by source-aware reconciliation;
- per-session speculation budgets, cancellation, TTLs, and unserved-state
  isolation;

### 20.3 Retention

Use the minimum event detail required for causal feedback, debugging, and personal continuity. Aggregate or expire low-value interaction telemetry. Durable Relics and explicitly shared rooms follow their own ownership lifecycle.

### 20.4 Reset vs delete

- **Pause** stops new inference and personalized evolution while preserving state.
- **Clear history** removes eligible observation history and recomputes derived hypotheses.
- **Reset universe** retires personal materialized geography and begins a new state lineage; shared objects remain under their ownership rules.
- **Delete account** removes user-owned state, projections, derived indexes, queued jobs, and provider-stored data where contractual controls allow.

Destructive commands require explicit confirmation and produce a deletion receipt.

---

## 21. Observability and system stewardship

The repository must preserve a compact, current model of what the system actually does.

### 21.1 Required operational records

- current architecture decision records;
- migration ledger and deployed schema version;
- provider/model registry;
- active policy and prompt versions;
- job and world-tick receipts;
- ranking receipts;
- generation receipts;
- journey receipts;
- Chronicle and corrections;
- feature-flag state;
- last verified golden journey results.

### 21.2 Correlation

Every user-visible encounter can resolve:

```text
user action
→ stream session / branch command
→ ranking or generation receipt
→ sealed Continuity Capsule
→ speculative-preparation receipt when used
→ Witness and Encounter Reconciler receipts
→ source and claim lineage
→ renderer contract
→ subsequent observations
→ world tick
→ visible world delta
```

Use a shared correlation ID across API request, jobs, provider calls, materialization, and telemetry.

### 21.3 No hidden runtime path

The intended route is verified in production-like runtime, not inferred from code existence. A journey receipt records endpoint, worker type, policy version, provider/model, object IDs, state versions, and screenshots or semantic assertions where useful.

### 21.4 Operator console

The owner needs a compact internal view of:

- current product/architecture/research authority versions;
- running and failed jobs;
- last world ticks and deltas;
- active model/provider/prompt versions;
- recent ranking reasons;
- cost and latency;
- blocked risk-tier objects;
- corrections;
- golden journey status.

This is an operational console, not a user-facing universe editor.

---

## 22. Verification strategy

### 22.1 Test layers

| Layer | Proves |
|---|---|
| unit | scoring terms, decay, lineage, state transitions, geometry helpers |
| contract | model/provider/renderer outputs obey typed schemas |
| integration | commands, jobs, callbacks, RLS, deletion, corrections |
| property | stream deduplication, delta idempotency, graph/layout invariants |
| simulation invariant | model results obey declared rules |
| replay | new ranking/inference policy against recorded eligible data |
| adversarial | prompt injection, unsupported claims, sensitive inference, sandbox escape |
| visual | mobile/desktop transitions, Scroll block fallbacks, reduced motion |
| journey | selected architecture executes end to end and looks acceptable |

### 22.2 Golden journeys

1. Universe → Cable → Reel → horizontal branch → Enter World → exact return.
2. Universe → Interdimensional Scroll → embedded simulation → next Scroll without gesture conflict.
3. Reel → sealed Capsule → speculative H3 continuation → Visual Witness → reconciliation → instant queued continuation.
4. Factual H3 output contradicts a source → Reconciler rejects it → substrate remains unchanged.
5. Scroll → prediction + simulation state → horizontal continuation receives exact Capsule state.
6. Relic saved from one world → carried into another Scroll → typed context execution → receipt and source lineage.
7. Observation → inference run → research → evaluated world delta → Chronicle → visible moon.
8. World tick → agent debate → rejected unsupported claim → accepted path change.
9. Source correction → Capsule/preparation invalidation → dependent encounter retirement → Relic correction banner.
10. Friend projection → explicitly shared Relic → Blend → revoke → access denied and caches cleared.
11. Wrong connection → counterevidence → ranking suppression without profile editing.
12. Pause personalization → generic diverse stream → no new hypothesis or world tick.
13. Account deletion → primary, derived, queued, cached, and social projection verification.
14. Prediction → contrary evidence → explicit revision → carried Relic → later Chronicle path helps the person recognize a change without promoting it to psychological truth.

### 22.3 Qualitative gates

Automated tests cannot prove:

- the universe conveys meaning;
- transition continuity feels natural;
- a Reel is intellectually worth watching;
- a Scroll interaction clarifies rather than decorates;
- an agent disagreement feels genuinely distinct;
- the universe change feels earned rather than arbitrary.

Use owner/friend review with explicit rubrics and save the decision with the journey receipt.

---

## 23. Performance and accessibility budgets

### 23.1 Client budgets

- warm stream first useful item within two seconds on an ordinary mobile connection;
- universe initial orientation interactive within three seconds on target hardware;
- no more than three heavy media players mounted;
- 60 fps target for direct manipulation, with graceful degradation;
- no layout shift when captions or source labels arrive;
- bounded memory after long streams through virtualization;
- transition has a non-animated equivalent.

### 23.2 Worker budgets

Each job declares:

- queue priority;
- deadline;
- retry policy;
- token ceiling;
- cost ceiling;
- search/tool ceiling;
- provider fallback;
- cancellation policy;
- dead-letter behavior.

### 23.3 Accessibility

- semantic HTML parallel to canvas;
- keyboard navigation for universe and every gesture;
- captions and transcripts for Reels;
- alt text and textual relationships for visual objects;
- accessible table fallback for data visualization;
- focus restoration after transitions;
- reduced motion;
- color is never the only truth-state signal;
- Scroll embedded controls announce capture and exit;
- screen-reader labels use semantic meaning, not visual coordinates.

---

## 24. Deployment and repository shape

### 24.1 Deployment

Initial topology:

```text
web deployment
application API deployment
worker deployment
managed PostgreSQL
managed object storage
durable queue or PostgreSQL-backed queue
observability service
```

For a tiny private user set, the API and web deployment may share a process. Workers remain separate because provider calls, generation, simulation, and world ticks have different failure and latency profiles.

### 24.2 Repository

```text
apps/
  web/
  worker/
packages/
  domain/
  substrate/
  universe-engine/
  personalization/
  stream-engine/
  continuity/
  reconciliation/
  relic-context/
  renderer-contracts/
  scroll-blocks/
  provider-adapters/
  policy/
  telemetry/
db/
  migrations/
  seeds/
  policies/
docs/
  decisions/
  journeys/
  runbooks/
  system/
tests/
  contracts/
  journeys/
  adversarial/
  visual/
```

### 24.3 Repository authority files

The implementation repository should maintain:

- `README.md`: product truth and current phase;
- `ARCHITECTURE.md`: intended runtime and state ownership;
- `RESEARCH.md`: evidence and hypotheses;
- `docs/system/CURRENT_SYSTEM.md`: compact current deployed model;
- `docs/system/MIGRATIONS.md`: live schema and migration lineage;
- `docs/decisions/*.md`: accepted ADRs;
- `docs/journeys/*.md`: last end-to-end receipts;
- `docs/runbooks/*.md`: operations and recovery.

Abandoned plans move to an archive with status and replacement link; they do not remain ambiguous peers.

---

## 25. Phase mapping

### Validation gate

No backend architecture beyond a disposable prototype is justified until universe ↔ Reel ↔ Scroll transitions and gesture arbitration test well on mobile and desktop.

### Phase 1: A universe that learns

Build:

- modular monolith and worker;
- schema, auth, RLS, object storage, job queue;
- universe and world renderers;
- Reel and Scroll stages;
- closed `reel | scroll` consumption contract;
- encounter-intent contracts and evidence-safe mental-model residue;
- rolling streams;
- Continuity Capsules for cached and sourced horizontal branches;
- Tier 0 retrieval and Tier 1 semantic branch preparation;
- substrate seed library;
- observation/exposure ledger;
- conservative hypothesis engine;
- fast selection pipeline;
- deterministic/basic slow world ticks;
- lineage, Chronicle, Why this appeared?;
- controls, receipts, and golden journeys.

Do not add H3 generation, autonomous inhabitants, or social Blend until Phase 1 journey evidence exists.

### Phase 2: Living worlds

Add:

- research harness and model benchmark;
- H3 generation adapter;
- H3 branch series using terminal-frame continuity;
- Tier 2 speculative preparation with budgets, cancellation, and TTLs;
- Visual Witness and Encounter Reconciler;
- dual epistemic/diegetic authority enforcement;
- portable executable Relics and execution receipts;
- rich Scroll block registry;
- per-world recursive ticks;
- inhabitants, Schools, and Rooms;
- producer/verifier evaluation;
- risk-tier publication and shadow mode;
- simulation/code sandbox;
- full cosmic entity grammar.

### Phase 3: Worlds collide

Add:

- friendship and visibility policy;
- visit projections and revocation;
- shared routes and co-voyage;
- temporary Blend;
- room membership and private routes;
- social candidate source;
- world translation through semantic anchors;
- social privacy and abuse journeys.

---

## 26. Architecture decisions required before implementation

Create accepted ADRs for:

1. frontend framework and rendering stack;
2. universe renderer abstraction;
3. world map renderer;
4. PostgreSQL and job queue choice;
5. object storage and media CDN;
6. authentication and row-level security;
7. event and telemetry retention;
8. hypothesis types and prohibited inference policy;
9. first ranking formula and exploration allocation;
10. materialization rules for each cosmic entity;
11. Scroll block schema and sandbox model;
12. Continuity Capsule schema, compaction, and invalidation;
13. speculative-preparation tiers, budgets, caching, and cancellation;
14. Visual Witness observation schema and model benchmark;
15. Encounter Reconciler decisions and dual-authority policy;
16. Relic payload, execution, sharing, correction, and revocation semantics;
17. research/search provider and source capture policy;
18. language model benchmark and provider;
19. H3 queue/webhook/cost contract;
20. risk-tier publication policy;
21. world tick schedule and budget;
22. generation/model receipt schema;
23. social projection and revocation semantics;
24. reset and deletion semantics;
25. golden journey harness.

---

## 27. Known architectural risks

| Risk | Architectural response |
|---|---|
| emergent becomes arbitrary | typed entity grammar, lineage, materialization tests, Chronicle |
| agent loop becomes unbounded | durable episodes, budgets, deadlines, allowed tools, limited retries |
| self-confirming universe | exposure accounting, competing hypotheses, frontier probes, holdouts |
| engagement captures objective | separated utility terms, expansion evaluation, anti-metrics |
| infinite stream leaks memory | rolling immutable windows, virtualization, deduplication |
| Scroll embeds hijack gestures | explicit arbitration, visible controls, fallbacks |
| H3 cost/latency blocks flow | queued jobs, pre-generation, alternative media fallback |
| speculation multiplies H3 cost | tiered preparation, one expensive likely branch, session budgets, cancellation and TTL |
| branch continuation drifts | sealed Continuity Capsule, terminal-frame anchor, recent-branch and source state |
| generated Reel contradicts its prompt or sources | blind Visual Witness, Encounter Reconciler, dual-authority policy |
| Relic becomes a portable prompt-injection vector | typed payloads, context compiler, permission snapshots, no raw concatenation |
| stale Relic silently carries corrected claims | exact versions, correction dependencies, execution-time validation |
| provider changes | ports, capability registry, receipts, contract tests |
| generated claims look true | truth state, claim linkage, automated gates, correction propagation |
| multi-agent consensus looks reliable | source roles, adversarial verifier, heterogeneity evaluation |
| hidden dossier harms user | typed low-risk hypotheses, prohibition list, encryption, deletion, immediate explanation |
| social projection leaks state | derived projections, RLS, expiry, revocation journeys |
| developer cannot explain production | policy registry, correlation IDs, system model, journey receipts |
| world history becomes irrecoverable | append-only deltas, state versions, compensating rollback |
| universe renderer becomes the product | fast direct stream entries, transition validation gate |

---

## 28. Definition of architecturally complete

The architecture is operating as intended when:

- every visible encounter resolves to a ranking or generation receipt;
- every stream encounter kind is exactly `reel` or `scroll`;
- every horizontal continuation resolves to an exact Continuity Capsule hash;
- every expensive speculative artifact resolves to a budget and preparation receipt;
- no unserved preparation is recorded as an exposure;
- every generated Reel resolves to a Visual Witness and Encounter Reconciler decision;
- factual media cannot mutate the substrate through diegetic reconciliation;
- every Relic execution resolves to a typed payload version, authorization, destination, and receipt;
- every meaningful behavior resolves to its preceding exposure;
- every encounter resolves to a declared cognitive intent beyond engagement;
- every personal hypothesis resolves to evidence, counterevidence, confidence, and decay;
- no watch, read, or replay event is stored as proof of understanding or belief;
- prohibited inferences cannot enter ranking or universe materialization;
- every cosmic object resolves to a typed lineage and policy version;
- every world tick is bounded and inspectable;
- every model/provider output passes a typed boundary;
- Reel and Scroll streams can continue indefinitely without unbounded client or server state;
- generated video failure does not break the journey;
- Scroll blocks are sandboxed and have accessible fallbacks;
- a correction reaches dependent encounters and Relics;
- a friend can see only the authorized projection;
- pause, reset, export, and delete work end to end;
- the current deployed system is summarized by one authoritative system document;
- golden journeys prove the chosen runtime path and visible product result.

---

## Authoritative technical references

- [X recommendation algorithm repository](https://github.com/xai-org/x-algorithm)
- [X algorithm pipeline architecture](https://github.com/xai-org/x-algorithm/blob/main/README.md)
- [MiniMax M3 official model page](https://www.minimax.io/models/text/m3)
- [MiniMax M3 release report](https://www.minimax.io/blog/minimax-m3)
- [fal MiniMax H3 Max model page](https://fal.ai/models/minimax/h3-max/text-to-video)
- [fal MiniMax H3 Max API](https://fal.ai/models/minimax/h3-max/text-to-video/api)
- [Generative Agents](https://arxiv.org/abs/2304.03442)
- [Deconvolving Feedback Loops](https://papers.nips.cc/paper_files/paper/2016/hash/962e56a8a0b0420d87272a682bfd1e53-Abstract.html)
