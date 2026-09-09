---
status: proposed
authority: architecture-proposal
date: 2026-09-08
scope: Design only; rules and thresholds require review and validation before implementation
---

# KnowScroll core engine: an evolving world with an honest model of its visitor

KnowScroll's engine should maintain a world that has structure, history, open questions, and inhabitants with continuing activity. It should also maintain a **limited, revisable model of the person's relationship to that world**. These are connected systems, but they are not the same thing.

The universe means: these are places you have encountered, relationships available to explore, questions that remain open, and changes with an inspectable history. It cannot mean: this is your true identity, this is what you believe, or this is how much you have learned. “Knowing yourself” remains something the person does through experience and reflection; the engine creates conditions for that discovery.

This document proposes actual state, algorithms, update rules, and operating boundaries. It preserves the founding ambition rather than substituting a ranked feed. Read the [research review](2026-09-08-RESEARCH.md), [video architecture](2026-09-08-VIDEO-ORCHESTRATION.md), and [decision/experiment agenda](2026-09-08-DECISIONS-AND-EXPERIMENTS.md). No implementation or production experiment is authorized by this document.

## 1. Five authorities and three clocks

![The core engine and its authorities](2026-09-08-diagrams/core-engine.svg)

| State authority | Contains | Cannot establish |
|---|---|---|
| Evidence substrate | Sources, bounded claims, contradictions, conceptual relationships, provenance and rights | What a person believes or what fictional inhabitants have experienced |
| Observation history | What was offered, actually visible, selected, skipped, kept, revisited, corrected, or explicitly said | Learning, agreement, personality, or the reason for an ambiguous action |
| Personal hypotheses | Uncertain, scoped interpretations of exploration and presentation preferences | Facts about reality, sensitive identities, or a definitive psychological profile |
| World/inhabitant state | Committed events, projects, open questions, agent memories and beliefs, social relationships | Factual truth through consensus, or personal interest through agent activity |
| Encounter/release state | What was generated, reviewed, published, actually delivered, superseded, or withdrawn | Exposure before playback, or understanding after playback |

The visible universe is a materialized projection of these authorities. The rendering scene graph is not canonical product state. Concept IDs, personal place IDs, community IDs, and renderer object IDs remain separate.

There are three ordinary clocks:

- **Serving clock:** choose among eligible, ready encounters quickly; honor an explicit branch request; record the selection and actual exposure.
- **Personal evolution clock:** process new observations, update bounded hypotheses, and propose structural changes at meaningful boundaries.
- **World clock:** progress source-backed research, inhabitant projects, conversations, and public events while the user is away, under finite budgets.

Privacy changes, source corrections, and withdrawals preempt all three. They are not delayed until a nightly evolution job. Background work means scheduled, recorded activity, not a claim that agents thought continuously between executions.

The existing SQLite and job-table decisions can implement these logical modules initially. The design does not require five databases or a microservice per authority. What matters is which module may write which state, and what evidence a transition requires.

## 2. The substrate: a world larger than the current personal view

Maintain a typed, versioned concept-and-claim graph. It can include domains, mechanisms, examples, questions, arguments, sources, scenes, and community artifacts. Relationships have explicit meanings: narrower-than, prerequisite-for, explains, contradicts-this-claim, analogous-in-this-respect, or co-explored-by-this-person. A behavioral association must not become a factual prerequisite edge.

Allow polyhierarchy. Robotics can belong to Technology and connect to embodiment in philosophy; an artwork can connect to history without being reduced to either a single category or a nearest embedding. Use embeddings to propose matches and edges, followed by type-specific checks. Similarity alone cannot certify identity, causality, or truth.

Shared semantic anchors reduce duplicate research and production. Personal geography references them through scoped entities that record lineage, visibility, encounter history, and unresolved relationships. A private question or agent conversation can use a public concept without becoming public itself.

Each claim records the proposition, source passage or location, support/contradiction relations, date/freshness, epistemic status, and applicable depiction/usage rights. Agent statements remain attributed statements until the evidence process supports a claim. Multiple agents citing one source constitute one evidence family, not multiple independent confirmations.

Do not model the complete universe upfront. An unfamiliar region can be a frontier connected to a small verified seed. “Available to explore” and “personally explored” are distinct states; a generatively filled map must not pretend the person has already visited it.

## 3. Cold start: form a world without inventing a person

The founder's four prior seed worlds—Predictive History, Coding, Startups, and Anime—are recorded in D-016. Preserve those for that owner unless changed. They are not default facts about every new user. The Technology planet in the WIP is an example, not a universal diagnosis.

For a genuinely new person:

1. Start from a small, editorially diverse collection of reviewed encounters and connected entry places. Include different kinds of thinking and representation, not only different topic labels.
2. Show an immediately usable world with clear first actions. Seed places mean “doors available here,” not “we know these are your interests.” Retain the founding action-led introduction rather than a preference dashboard.
3. Log which opportunities were actually offered and visible. Update local hypotheses only after observations arrive.
4. Give explicit actions more specific interpretations: a branch selection identifies that branch choice; keeping a question identifies a kept question. Neither establishes a durable identity.
5. Keep room for other regions while a first path develops. Supply shortage in a region is a production problem, not user disinterest.

Begin with a diversity policy and cautious priors rather than a learned recommender trained on nonexistent behavior. Newly revealed geometry should feel like discovering a place, with a legible causal history. Avoid rapid cosmic promotions in the first few stops simply to create spectacle.

## 4. Observation and inference: what can behavior tell us?

### The event contract

An `ObservationEvent` records event and ingest times, actor, scope, encounter/version, selection receipt, visible interval where applicable, action, source/capsule versions, privacy epoch, and causal parent events. Preserve relevant missingness: muted playback, an interrupted session, and a clip that failed to load are not the same event.

The selection receipt records the policy version, eligible candidate set or reproducible snapshot, inventory state, selected item/slate, sampling method and probability where known, constraints/fallbacks, and why an explicit user request overrode ordinary selection. Store only the detail necessary under the retention/privacy policy.

Do not count prefetch, generation, download, or offscreen autoplay as meaningful exposure. An event chain distinguishes `offered → visible → played → interacted`, with an honest definition for each event. Repeated player pings are deduplicated rather than treated as repeated evidence.

### Personal hypotheses

Keep a set of scoped hypotheses rather than a single “interest score”:

| Hypothesis dimension | Supporting observations | Important ambiguity |
|---|---|---|
| Current exploration direction | Chosen branches, explicit questions, returns | Might be a temporary task or novelty |
| Recurring affinity | Separated voluntary returns, kept material, explicit endorsement | Repeated exposure was partly selected by us |
| Encounter familiarity | Verified exposure to particular material | Exposure is not understanding or memory |
| Presentation preference | Choices among available forms; direct feedback | Form, topic, device, and context are confounded |
| Open question | User-kept/asked question and later related actions | It may be resolved privately without telling us |
| Disconnection | “Wrong connection,” mute, or correction | Scope may be a specific edge or encounter, not a whole domain |

Every hypothesis stores evidence and counterevidence IDs, an explicit alternative explanation, support strength, uncertainty, last update, decay policy, and the decision purposes it is permitted to influence. Do not create hidden sensitive or clinical traits. Do not infer political or religious identity from exposure or build personality diagnoses from patterns.

An initial rules-based proposer can satisfy this contract. D-004 already selects that starting approach; a large learned latent profile is not needed to make the universe meaningful.

### A concrete, modest update mechanism

Group correlated observations into evidence episodes—for example, one continuous branch/session and all its replay/keep events—so ten actions around one encounter do not count as ten independent discoveries. Cap each episode's contribution and preserve the original event links. Separated voluntary returns and explicit corrections can change support more strongly than dwell time.

For a narrowly defined observable such as “selects an offered robotics branch in this context,” a decayed Beta-style tally can be a starting estimator. Maintain positive and negative counts around a prior; decay accumulated evidence toward that prior; add only actual eligible opportunities and their observed outcomes. Its output estimates that observed choice under the represented context. It does **not** estimate the probability that the person loves robotics or understands it.

Do not put every skip in the negative bucket: a loading failure, short visibility, already-seen content, or a user leaving the app is different evidence. Where the opportunity/outcome is ambiguous, retain an uncertain observation rather than manufacturing a negative label. Confidence should widen or support should diminish when old evidence loses relevance; previously encountered material need not disappear from history.

This probabilistic estimator is optional. A transparent rule system with explicit uncertainty is preferable to a numerical posterior whose assumptions are false. The production contract is the evidence structure, not this particular estimator.

## 5. Exposure, causal humility, and experimentation

The system helps cause the behavior it observes. An engagement prediction is not an exposure propensity. Dividing by a guessed “causal discount” does not recover unbiased interests.

For early controlled recommendation experiments, make the actual selection policy legible: select a candidate family with a logged probability, then sample among its eligible candidates with a known conditional probability. Conditional on a fixed eligible inventory, item probability is the family probability multiplied by the within-family probability, summed over routes if the same item can appear through multiple families. For a sequential slate, log each slot's conditional probability given previous choices and constraints. Deterministic exclusions give zero support, not evidence about excluded outcomes.

Log fallbacks and inventory changes. If retrieval itself is stochastic and unlogged, do not pretend the final ranker's probability describes the entire selection process. Explicit user navigation has a different policy context; forcing random recommendations into a direct branch request would violate agency.

Propensity-weighted or doubly robust estimators can help evaluate a new one-step policy where support, logging, and modeling assumptions hold. Inspect extreme weights and effective sample size, for example `(sum of weights)^2 / sum of squared weights`; abstain when overlap is inadequate. They cannot, by themselves, prove long-term identity change, understanding, or the benefit of a new galaxy. Those are sequential interventions with carryover. [Schnabel et al., ICML 2016](https://proceedings.mlr.press/v48/schnabel16.html), [Dudík et al., ICML 2011](https://icml.cc/2011/papers/554_icmlpaper.pdf), [Jiang and Li, ICML 2016](https://proceedings.mlr.press/v48/jiang16.html)

Shared communities introduce interference as well as carryover: one person's experimental treatment may change an inhabitant or artifact later encountered by another person. Record shared-world dependencies. Isolate experimental branches or randomize at an appropriate community scope where feasible; otherwise describe findings as observational/descriptive rather than interpreting per-user randomization as an isolated causal effect.

Keep these diagnostics internal. KnowScroll should not present inferred learning percentages, hidden-profile certainty, or causal-science language as a fact about the person.

## 6. Make planetary evolution an actual structural algorithm

The algorithm should refine a useful navigational model as distinct relationships become worth representing. It should not reward accumulated attention with larger celestial objects.

### Separate role, scale, and evidence

| Product object | Proposed operational meaning | Insufficient trigger |
|---|---|---|
| Planet/domain place | A coherent region with a stable identity and usable encounters/routes | A frequent keyword |
| System | An expanded representation of a parent with persistent, meaningfully distinct child places and relationships | A watch-count threshold |
| Galaxy | A navigable organization of several persistent systems with useful cross-system relationships | Merely reaching a fixed number of systems |
| Foundational star | An idea that explains or organizes other ideas through supported relationships | Popularity or visual centrality |
| Intersection moon | A typed, meaningful overlap/bridge | Coincidental co-viewing |
| Black hole | A persistent unresolved question with a resolution contract and inspectable history | Confusion inferred from a long pause |
| Ruin | Superseded argument/model/artifact; a personal belief only when its prior adoption and revision were explicit | The system guessing the user changed their mind |
| Supernova | A rare, documented reorganization caused by a substantial model/relationship revision | A milestone animation or attention spike |

A domain keeps its `concept_id` when its representation expands. Technology does not become a different concept. A system may have a stellar-looking navigational center, but that center must not silently acquire the semantic role of a foundational star. Personal collection landmarks similarly remain distinct from conceptual intersection moons. These vocabulary questions require a decision with the WIP designer.

### Step-by-step evolution cycle

1. **Build the active scoped graph.** Include admissible concepts, typed source relationships, encountered routes, open questions, and relevant community artifacts. Keep behavioral and factual edge layers distinguishable.
2. **Propose candidate refinements.** Start with existing semantic children and explicit relationships. Consider overlapping children and alternate placements. Embeddings or graph communities may propose candidates; they do not define the ontology.
3. **Test usefulness and evidence.** Check that each child has coherent meaning, useful encounters/routes, and that the refinement reduces a real navigation ambiguity or exposes a meaningful relationship. Distinguish independently recurring exploration from repeated system-selected exposure.
4. **Compare with the current representation.** Evaluate route coverage, semantic separation, navigation complexity, displacement, and churn. Prefer the least disruptive representation that makes the useful structure visible. No promotion is required if existing interior geography already works.
5. **Check persistence.** Require support across separated evolution windows, with stricter entry than retention conditions. Correlated agent conversations cannot satisfy personal-exploration gates.
6. **Resolve identity and commit.** Match retained groups to prior entities, preserve their IDs/return anchors, create new child IDs only where needed, and emit one typed, versioned `world_delta` with evidence, counterevidence, before/after state, and a reason.
7. **Render at a comprehensible boundary.** Preserve current navigation and reduced-motion/accessibility needs. Changes while away are summarized honestly when relevant, without forcing a tour.

The comparison can use a documented objective such as `navigation benefit + meaningful relationship coverage − complexity − churn`. This is a design objective requiring observable definitions and calibrated weights, not an already measurable scalar called “mental-model expansion.” For an initial implementation, explicit gates and reviewable reasons are easier to validate than a trained reward model.

### A concrete provisional rule set

The following is a **bench configuration to test**, not an accepted revision of D-004:

- A planet-to-system proposal needs at least two coherent child regions, each with a reviewed encounter and usable onward/return routes.
- For a change attributed to the person's exploration, require at least three distinct exploration episodes spanning at least two days, including separated voluntary interaction with both children. Repeated autoplay and agent-only events do not satisfy this condition.
- The finer structure must have a specific navigation or relationship benefit that the current representation lacks.
- The proposal must survive two evolution evaluations at least a day apart. Once expanded, temporary inactivity alone does not collapse it.
- Permit at most one major user-attributed structural change per local region per day as an initial stability guard. Immediate correction/withdrawal is exempt.
- A system-to-galaxy proposal must additionally identify persistent systems and useful cross-system routes that the system-level organization obscures. It needs an explicit grouping rationale; a larger counter alone cannot pass.

These rules intentionally make a demonstration slower than the WIP. If a person deeply follows one narrow idea, the region can gain detail without splitting. If they browse many shallow topics, it can remain a wide frontier. Neither outcome is failure. Test the thresholds and navigation benefit rather than treating the example numbers as product laws.

Use hysteresis for reversible display simplification: entry thresholds above retention thresholds, multiple failed evaluations before a voluntary collapse, and preserved lineage/anchors. Inactivity may reduce visual salience; it does not erase history or turn a well-supported source claim false. Source corrections can reorganize the substrate immediately, with a different reason from personal growth.

### Turning “useful structure” into a checkable proposal

Each refinement must supply a small navigation test set drawn from actual open questions and admissible candidate routes, not invented claims about what the user wants. A test names a start anchor, a destination/question, and the distinction a person needs to make—for example, choosing between a perception mechanism and its use in an embodied robot. Evaluate the existing and proposed representation against the same tests.

Use a lexicographic decision rule initially: reject any semantic, privacy, empty-destination, or broken-return-path failure; then require at least one previously obscured distinction or cross-region route to become explicitly addressable; then prefer fewer displaced places and fewer extra navigation steps. Record which test improved and which became worse. An editorial check must confirm that labels really express the distinction. Counting shorter paths alone would reward flattening the whole universe into a menu.

A provisional galaxy candidate needs at least three persistent systems, a connected graph of supported cross-system relationships, and at least two distinct cross-system routes tied to a common organizing question or mechanism. The count is only an eligibility floor. Every edge needs its own scoped semantic rationale; copied citations and co-viewing do not establish it. Compare the proposed grouping with leaving the systems separate using the navigation tests above, and apply the same persistence/identity checks. A single useful bridge can remain a bridge without producing a galaxy.

For example, Control, Perception, and Organizational Coordination might form a galaxy organized around feedback only if specific supported relationships make those routes useful. The label “intelligence” and three popular systems would fail. The grouping can be an overlapping navigational view; it must not claim that all of organizational life is a subtopic of control theory. These provisional floors and review steps need calibration, but an engineer can execute them without guessing a person's mental state.

Celestial mechanics should express these contracts. Orbit membership denotes an accepted relationship; visual proximity can encode a declared relation layer; a black hole can prioritize relevant unresolved research and offer return routes. Simulated attraction must not secretly modify watch-time optimization, imply stronger evidence than exists, or make navigation harder. An attractive force animation is optional; the underlying question and dependency behavior are not.

### Graph methods: where they help and where they stop

Leiden is a candidate grouping tool with connectivity guarantees under its algorithmic assumptions; it does not certify semantic meaning or produce a canonical nested topic hierarchy. Temporal/multilayer models can retain distinct relation types and discourage arbitrary churn. Nested block models offer another way to compare hierarchical structural explanations, but a statistical block is not automatically a meaningful place. [Traag et al., 2019](https://www.nature.com/articles/s41598-019-41695-z), [Mucha et al., 2010](https://arxiv.org/abs/0911.1824), [Peixoto, 2014](https://arxiv.org/html/1310.4377v4)

Start with typed rules, and run these alternatives in shadow comparisons when the graph is large enough to justify them. Match proposed groups to existing ones using semantic anchors plus weighted membership overlap; review splits/merges that would change meaning. Never give a fresh cluster ID to the same navigable place merely because an optimizer reran.

### Unresolved questions have their own lifecycle

A black hole records who opened/kept the question, its scope, competing answers, relevant evidence, and a resolution contract. An empirical question may require measurements or reliable sources; a mathematical one a valid argument; a personal or value question may remain open or be resolved only by the person. “A room agreed” cannot satisfy all these contracts.

Agents can move a question to `candidate_answer`, `reframed`, or `evidence_needed`. A verified process can establish a supported answer within scope. Preserve the question and its disagreement history even when its visual intensity changes. Do not automatically transform every answer into a star: an answer and a foundational mechanism are different objects.

## 7. Autonomous inhabitants: continuing projects, bounded execution

Inhabitants should have persistent agendas, commitments, relationships, and memories. They need not wait for a user command. Their independence comes from projects and state transitions, not unbounded model calls or pretending they have private consciousness.

Explore a mixed architecture: shared evidence-grounded places and optional shared communities, with private branches and personal projections. The founder's preference is not yet settled. Shared agents receive public world state and deliberately shared contributions; they do not automatically receive individual watch histories, private questions, or inferred interests. Private agents receive only the scoped observations their policy permits.

### Inhabitant state

Each inhabitant has an identity/version, role, ongoing projects, current commitments, permitted tools/actions, local memory, beliefs with provenance, relationships, budget/cooldown, and a lifecycle state. Store separately:

- Observed events: “A participant posted this argument.”
- Heard claims: “Another agent says this source supports it.”
- Verified source results: the bounded claim and evidence.
- Reflections/plans: the agent's fallible synthesis and intended next action.

Memory retrieval should consider relevance, recency, and commitments, but preserve provenance and disagreement. A compressed memory must link back to the events it summarizes. Repeating a reflection does not promote it into a fact.

### The activity cycle

1. A source change, project deadline, room event, open question, or eligible periodic tick wakes a bounded set of inhabitants.
2. Each builds a scoped context from its agenda, recent relevant events, selected memory, and permitted observations.
3. It proposes a typed action: research a source, test a model, ask a question, present an argument, respond to a peer, revise a belief, produce an artifact, join/leave a discussion, or rest.
4. Tool execution occurs under explicit permissions and resource limits. External communication outside the product is not implied by an agent wanting to send it.
5. The world reducer validates and commits admissible actions with source/version references; factual claims follow the evidence process.
6. The inhabitant updates commitments and memory from the committed result, then becomes dormant, waiting, eligible, or resting.

For example, an inhabitant studying perception can keep investigating a disputed explanation after the user leaves. A second, differently informed inhabitant may test a counterexample. Their resulting argument map exists because of recorded work. On return, the user may encounter it if it is relevant and passes content checks; the system need not push every conversation into the feed.

### Many inhabitants without an all-to-all token storm

Separate virtual population from concurrent model execution. Use dormant residents, warm resumable projects, and a small active set per room. An initial test might allow two to four active participants in a discussion while many other residents remain addressable. This bounds execution; it does not cut persistent communities from the product scope.

Schedule for commitments, new evidence, unresolved work, varied perspectives, and fair access to resources. Do not wake agents because an attention model predicts they can keep the person online. Use sparse room/topic connections and event subscriptions rather than broadcasting every message to every resident.

The current D-011 nightly $0.50/eight-step tick is an existing bounded starting decision. Larger or more frequent societies need an explicit replacement budget, not an invisible expansion. Store actual executions and costs. When no meaningful work fits the budget, the honest state is quiet or waiting.

### Concurrent action and consistency

Let agents reason concurrently on versioned snapshots, but commit through a governed reducer. A proposed action declares its read dependencies and write intent. Disjoint additive contributions can merge; conflicting edits must be revalidated, deferred, or retained as attributed disagreement. A stale answer cannot overwrite a newer correction.

Use scoped optimistic version checks rather than forcing every independent room through a single global lock. A privacy epoch or withdrawn source invalidates relevant work regardless of normal merge rules. Durable outbox events connect commits to downstream research, media, and notifications.

PIANO in Project SID suggests separating concurrent processes from deliberate action selection. SID's public repository does not provide a reusable society backend, and its reported experiments do not establish epistemic quality for KnowScroll. [Project SID paper](https://arxiv.org/html/2411.00114v1), [released repository](https://github.com/altera-al/project-sid/tree/757ea101c476a012085e5645393dc501ffed5ea4)

### Prevent a synthetic echo chamber

Require source diversity at the evidence-family level, not simply many agent names. Track repeated propositions and copied citations. When a discussion cycles without a new argument, source, or test, cool it down and mark what evidence is missing. Do not generate more disagreement just to simulate vitality.

Roles should represent real differences in methods, commitments, or available information. They should not be mandatory “skeptic” and “optimist” personalities that disagree regardless of evidence. Agent beliefs may be wrong inside the world; published explanatory content still needs the same evidence/reconciliation gates.

Compare communities with a single researcher using the same total budget. Measure distinct useful contributions, source grounding, persistence of projects, and error propagation. Generative Agents supports the plausibility of memory/reflection/planning for believable behavior; it does not prove that a simulated community improves a human's understanding. [Park et al., UIST 2023](https://arxiv.org/html/2304.03442v2)

## 8. How the world and person influence each other

![Two influence paths and the boundary between them](2026-09-08-diagrams/world-evolution.svg)

Personal actions can create or revisit questions, expose a region, contribute an argument, or invite an inhabitant into a private branch. They can affect local priorities within a resource policy. They do not make agents' only purpose obedience to the user.

Independent world activity can add evidence, create a new route, revise a public model, or progress a project. It can change what is available and how an already visited region is organized. It cannot create a false record of personal exploration or promote a personal-interest hypothesis merely by discussing that topic repeatedly.

Every structural delta therefore identifies its causal class: `personal_exploration`, `shared_evidence_change`, `inhabitant_project`, `explicit_user_revision`, or `policy_correction`, with specific supporting events. The interface can say “the room found a counterexample” or “you returned to these two questions.” It should not use one generic “your mind expanded” animation for both.

The world may evolve while away without reorganizing the entire personal map on every return. Stage non-urgent changes, preserve return anchors, and surface only useful differences. Participation does not require reading a backlog of synthetic chat. Summaries must describe work actually recorded, with access to provenance when wanted.

## 9. What appears next: a policy over a living world

The selector is one module inside this engine. It does not own the ontology, inhabitants, or personal hypotheses.

### Candidate production and serving

Candidate families can include direct continuation, depth in the current region, a meaningful bridge, a new frontier, a revisit with new evidence, a credible challenge to a current argument, and an inhabitant/community artifact. Friend/shared activity, where enabled, is a separately permissioned source. Most candidates should refer to ready artifacts; some become production proposals.

Borrow X's explicit retrieval, hydration, filtering, scoring, diversity selection, and post-selection checks. Reject its objectives or features when they conflict with this product. Predicting engagement or using demographic/sensitive features is not necessary to adopt a staged serving pipeline. [Current X candidate pipeline](https://github.com/xai-org/x-algorithm/blob/902a06fd616ed815f660e5546d16d492fa1ca825/candidate-pipeline/candidate_pipeline.rs), [current repository](https://github.com/xai-org/x-algorithm/tree/902a06fd616ed815f660e5546d16d492fa1ca825)

Before ranking, apply hard eligibility gates: rights, privacy, freshness, publication status, source/depiction policy, language/accessibility, branch compatibility, and explicit user restrictions. Recheck consequential gates at delivery. No high score overrides a withdrawal or a wrong privacy scope.

Then assess observable qualities: relevance to the current question, a supported new relationship, editorial quality, source diversity, manageable conceptual distance, redundancy, and continuity cost. “Expected expansion” must remain an intention decomposed into such proxies, not an unverifiable reward score.

Use diversity across credible sources, mechanisms, representations, and distances, not merely topic tags. Challenging an argument means offering relevant counterevidence or an alternative model; it does not require false balance with unsupported claims. Respect a person's ability to stay with one subject. Novelty should be an opportunity, not compulsory disruption.

### Initial policy versus later learning

Begin with a documented candidate-family mixture and simple quality checks. For unconstrained exploration, reserve opportunities for bridges/frontiers and revisits while retaining continuity. The mixture probabilities, exclusions, and sampling are logged as described above. Explicit branch navigation takes precedence. Start with a transparent baseline, then learn only components for which meaningful outcomes and adequate evidence exist.

A contextual bandit may later choose among eligible encounter treatments or families, with a constrained multi-objective outcome. It is not the world engine, and click/dwell reward should not become its default objective. Feedback-loop studies show why optimizing observed behavior can entrench the environment's own influence; exploration alone is not a universal cure. [Li et al., WWW 2010](https://www.schapire.net/papers/www10.pdf), [Chaney et al., 2018](https://arxiv.org/html/1710.11214v2), [Jiang et al., 2019](https://arxiv.org/html/1902.10730v3)

Useful internal outcomes include a voluntary return to a question, use of a newly available bridge, explicit correction, and optional descriptions of what was useful. They remain imperfect proxies. Do not turn them into quizzes, streaks, XP, mastery bars, or an obligation to narrate one's growth. A short, satisfying session can be a success.

## 10. Coupling to video production without making supply dictate the person

When a valuable encounter is missing, create an `EncounterBrief` with exactly the contract in the [video architecture](2026-09-08-VIDEO-ORCHESTRATION.md): scope/branch, causal events, question, intended cognitive opportunity, admissible claims and sources, immutable capsule, continuity, policy/privacy epochs, deadline, budget, and speculative tier.

The production planner decides whether that opportunity should become a Reel, reuse an existing reviewed artifact, or return a Scroll recommendation under the existing content rules. A production proposal does not guarantee spending. Demand is ranked across worlds under global and scoped budgets, source readiness, likely usefulness, and expiry risk.

Protect against supply feedback: a dominant region with many cheap clips should not keep receiving exposure merely because other regions have an empty inventory. Record availability as context, reserve production coverage for underrepresented eligible regions, and use valid existing Scrolls or reviewed seeds when a new video is not ready. Do not reinterpret a provider outage as loss of user interest.

Release eligibility governs delivery, but observation history must record every actual exposure—including accidental exposure to withdrawn, unreleased, or wrongly scoped material—with the applicable policy/release status. Flag such violations, trigger remediation, and exclude them from ordinary personalization updates where appropriate; do not erase evidence that they happened. The media pipeline cannot directly write personal hypotheses. Independent agent research can request production and enrich available routes; it does not generate evidence that the person wanted the resulting Reel.

## 11. Worked evolution: Technology, ML, robotics, and an absent visitor

On day one, Technology is an available entry place. The person watches one reviewed encounter about robotic perception, opens its uncertainty question, and keeps it. The engine records one evidence episode and a kept open question. It does not declare “robotics enthusiast,” understanding, or a system promotion.

On later days, the person voluntarily returns through an ML mechanism and a robotics example. The substrate already has coherent ML and Robotics children with sources, encounters, and return routes. An evolution candidate explains that exposing the two children would distinguish a mechanism from its embodied application. It passes the provisional persistence and usefulness gates. Technology keeps its identity while becoming navigable as a system. The receipt points to these episodes and semantic relationships; it does not award mastery.

While the person is away, a room investigates the kept question under its own ongoing perception project and permitted scope. One inhabitant introduces an argument, another finds a source that limits it, and a third proposes a test. Their agreement is not the answer. The source-backed limitation is added to the evidence substrate; the unresolved question gains a competing explanation. The room's actual work is recorded, including cost and unresolved tests.

On return, the selector may offer that explanation because it connects to the kept question and has passed publication checks. The core requests a reviewed Reel if motion helps reveal the mechanism. The video harness rejects a visually misleading comparison and repairs it before publication. The eventual encounter is attributed to the room's project, not to an inferred change in the user's mind.

If several persistent systems later develop meaningful links—such as control, perception, and organizational coordination—the engine can propose a galaxy-level organization with a specific navigation rationale. Shared words such as “intelligence” alone are insufficient. If no useful organization emerges, the existing systems remain valid.

If the person presses “wrong connection,” the affected relationship gains explicit counterevidence or is removed within scope. They do not have to edit the whole planet. If they delete their private history while a related video is rendering, the new privacy epoch prevents the late result from being published into that private world.

## 12. Corrections, privacy, and recovery are world mechanics

Keep an append-oriented transition history for recovery and explanation, but do not make private payloads immortal. Store sensitive payloads separately with retention/deletion controls; audit receipts can retain non-sensitive identifiers/tombstones where permitted. Deleting a private question must propagate to derived hypotheses, agent memories, embeddings, private artifacts, and queued work through a dependency index.

A reset increments the relevant privacy epoch, invalidates pending work, and removes or severs derived personal state. Shared public evidence can remain when it does not contain the private contribution. Provider-side retention/deletion behavior depends on the actual integration; record supported actions and unresolved limitations instead of promising deletion that was not verified.

For a source correction, compute the dependency closure over claims, scenes, published encounters, cached branches, world interpretations, and agent memories. Block affected releases promptly, then recompute or qualify downstream state. Preserve attribution: a claim now corrected was once published under an earlier receipt. Do not silently replace history or turn the correction into a negative judgment about the user.

Recovery replays committed events and resumes jobs from durable checkpoints. Compacted summaries are derived indexes, not replacements for accessible provenance. Late actions use version/epoch checks. World events and media attempts need idempotency, fencing, and reconciliation, not a promise that a job lease makes every effect safe.

## 13. Validation and decision boundaries

Test the engine at four levels:

- **Contract invariants:** an unseen clip cannot increase exposure; agent speech cannot become a source; a privacy reset fences pending work; a source withdrawal blocks cached delivery.
- **World behavior:** broad shallow browsing, narrow depth, repeated autoplay, conflicting evidence, inactive users, source reorganizations, and overlap-heavy domains produce stable and explainable structures.
- **Community behavior:** continuing projects, independently useful contributions, budget fairness, source copying, stale concurrent writes, and disagreement retention.
- **Human experience:** whether the geography helps people return, notice relationships, and exercise agency; whether independent activity feels meaningful; whether the system mischaracterizes them.

Use simulation and replay to discover failure modes and stress policies. RecSim NG is relevant for modeling feedback between supply, behavior, and policy; a simulated user is not a validated digital twin or proof of human benefit. [Mladenov et al., 2021](https://arxiv.org/html/2103.08057v1)

The founder-and-friends cohort can provide deep qualitative observations, but not broad causal or population claims. Optional interviews and consented, limited experiments should test meaningfulness without making reflection a required product chore. The [companion agenda](2026-09-08-DECISIONS-AND-EXPERIMENTS.md) defines what to compare and what remains unproven.

The largest unresolved choices are the semantics of growth, shared versus private communities, the relationship between visual and semantic stars, the evidence required for automatic morphology, and the added value of many inhabitants at a fixed cost. Resolve those before encoding the prototype's animations or the founding formulas as irreversible implementation assumptions.
