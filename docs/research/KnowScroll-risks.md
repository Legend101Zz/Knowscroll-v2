# KnowScroll: Implementation Risks, Problems, and Roadblocks

> Status: pre-implementation risk register, September 2026
>
> Companion to `goScroll.md` (product definition). This file lists what will go wrong, why, and what to decide before building. It is organised by subsystem and ends with a ranked top five and a list of decisions that must be made before Phase 1.

---

## 0. Summary

KnowScroll's product definition is coherent, but several of its laws pull against each other and against the practical behaviour of the components it depends on (LLMs, video generation, web retrieval, graph layout, mobile gesture handling). The five largest risks are:

1. **Reels are generated video.** Generated video is expensive, slow, and factually unreliable. The product's entry hook is its weakest component.
2. **The ranking objective is not observable.** "Useful expansion" has no ground-truth label. The ranker will be hand-tuned heuristics for a long time, and the product laws ban the easy shortcuts (engagement objective, raw embedding user vectors).
3. **Cold start plus the exposure-causality rule.** The engine knows nothing on day one, and its own Law 5 says early evidence is tainted by what it chose to show. The universe will be noise for weeks and self-confirming after.
4. **Truth state is assigned by an LLM with no human review.** The product's epistemic promise rests on its least reliable component.
5. **Scope.** Phase 1 as written is most of the system. It needs cutting.

---

## 1. Cold start and the emergence contradiction

### 1.1 Nothing to emerge from

Law 1 forbids an interest profile, onboarding configuration, and curriculum choice. On first open the engine knows zero about the person, yet the validation gate requires people to begin in under five seconds with something interesting.

The doc mentions "three seed world archetypes" but never says who chooses them. Two options, both of which break something:

- Hardcode them: the developer authors the first planets, which is what the product says it never does.
- Ask the person: an onboarding form, which Law 1 forbids.

**Realistic resolution:** a short onboarding that looks and feels like scrolling but is actually elicitation (a handful of deliberately diverse encounters, with skip/watch/branch as the only input). Design this honestly and document it as elicitation. Otherwise it becomes a hidden profile form, which is worse than an explicit one.

### 1.2 Emergence needs volume the product will not have

Planets, stars, black holes, and moons require "sustained coherent domain emergence." A solo owner scrolling fifteen minutes a day produces perhaps thirty to sixty events. Hypotheses with confidence and decay on that signal will flap. Expected outcomes:

- The universe looks empty for weeks, or
- Thresholds get lowered and the universe materialises from noise.

Failure condition "one dominant interest consumes the map" arrives quickly because the dominant interest is the only thing with enough evidence to pass any threshold.

### 1.3 Law 5 makes early evidence nearly worthless by design

Every observation must be discounted by the exposure that preceded it. On day one the engine caused every exposure. By the product's own rule, first-week evidence is almost entirely treatment effect.

**Consequence:** an explicit exploration policy is required (bandit-style random frontier probes with logged propensities), and slow convergence must be accepted. Without propensity logging there is no way to later separate preference from exposure.

---

## 2. Ranking: an objective that cannot be computed

### 2.1 No ground truth for "useful expansion"

Engagement is observable per item. "Connected surprise," "perspective diversity," "uncertainty reduction," and "long-horizon return" are not. They will be hand-written heuristic scores. That means the developer authors the universe through weights. Law 2 permits this, but the doc should say plainly that the ranker will be a pile of tuned constants for a long time.

### 2.2 Multi-action prediction has no training data

Section 5.4 wants a model that predicts multiple actions rather than one engagement probability. For one user with tens of events a day, no model trains. Phase 1 ranking must be rules plus embeddings plus a diversity rerank. Learned components arrive, if ever, in Phase 2 or later.

### 2.3 Diversity versus interest is a permanent tension

Push frontier too hard and the person bounces back to Instagram (substitution fails). Push too little and the map collapses to one planet. This will be tuned by feel. Worse, the substitution metric requires knowing when the person _would have_ opened another app, which requires cross-app observation, which Section 5.1 forbids. The north-star metric is therefore self-report.

### 2.4 Law 11 bans the easiest ML shortcut

A raw embedding of a person's history encodes political leaning, religiosity, and other protected traits whether or not anyone intends it. Honouring Law 11 by architecture (not by intent) means:

- typed hypothesis schema with an allowlist of hypothesis types;
- no free-text "what we think about this person" LLM notes;
- no raw user embedding vectors fed into ranking.

This removes the most obvious way to build a recommender.

---

## 3. Content supply: the real cost centre

### 3.1 Sourced Reels do not exist in the wild

The doc wants short, source-backed audiovisual encounters. Nobody publishes those. Options:

- Clip existing video (YouTube etc.): rights problems, no legal clipping pipeline, embeds break the gesture grammar. Effectively dead.
- Generate video: the most expensive, slowest, least controllable component in the entire stack.

Reels therefore equal generated video.

### 3.2 Video generation cost and latency

Rough working numbers (verify against the chosen provider):

| Item                                | Estimate                   |
| ----------------------------------- | -------------------------- |
| Cost per 10-second clip             | $0.10 to $0.50             |
| Latency, best case                  | 5 to 20 seconds            |
| Latency, typical                    | tens of seconds to minutes |
| Reels per session                   | 10 to 20                   |
| Cost per session before speculation | $1 to $10                  |

Speculative branch preparation multiplies this. The doc forbids filler to hide latency and forbids implying generation is instant. The result is a Cable that stalls, and a stalling doomscroll replacement loses to the doomscroll every time.

**Consequence:** a large pre-generated, non-personal cold pool is unavoidable. That is close to the "AI-generated content firehose" the doc says the product is not. The doc needs a stance on this.

### 3.3 Generated video is factually unreliable

Text-to-video cannot spell, cannot draw accurate diagrams, invents historical costume, and hallucinates maps. A "documented" truth state on a generated Reel is nearly impossible to justify. Expected outcomes:

- Most Reels land at "synthesis" or "interpretation," not "documented."
- The Visual Witness / Encounter Reconciler gate rejects a large fraction. An early rejection rate of 30 to 60 percent is plausible. Effective cost doubles.

### 3.4 Scrolls are the cheaper and better product

LLMs are good at prose, code, explorable diagrams, and small interactive components. They are bad at video. Phase 1 should be Scroll-heavy and Reel-light. Reels in Phase 1 should be image sequences with narration and motion (Ken Burns style), not full video generation. Full video belongs in Phase 2 where the doc already places H3.

### 3.5 The Scroll quality bar is very high

"Beautiful prose plus interactive diagrams plus small games plus causal simulations" on demand is asking for explorable-explanation essays of the quality of Bartosz Ciechanowski, generated in seconds. The default output will be a mediocre article with a slider bolted on. Failure condition "Scrolls become ordinary articles with animated garnish" is the default outcome, not an edge case.

Mitigation: a constrained block library with strong templates, and a quality gate that rejects Scrolls whose interactive blocks do not change the reader's understanding of the claim.

---

## 4. Research harness and truth state

### 4.1 Retrieval quality

"Search primary sources" in practice means: web search API, scraping, PDF parsing, and paywalls. Most credible academic material is paywalled. The realistic corpus is Wikipedia, arXiv, open-access journals, government sites, and blogs. Claim extraction from these is noisy.

"Disputed" detection requires finding two credible sources that materially disagree, which requires already knowing the disagreement exists. An LLM will confidently miss most real controversies.

### 4.2 Truth-state classification is itself an LLM judgment

Who decides "documented" versus "synthesis" versus "interpretation"? An LLM. It can be wrong. Law 9 says presentation cannot upgrade a weak claim, but the classifier can. At solo scale there is no human review.

This is the highest-risk epistemic hole in the design and there is no cheap fix. Mitigations:

- classifier must cite retrieved text spans, never a bare verdict;
- default to the weaker state on any uncertainty;
- expose the classification reasoning under "Why this appeared?";
- track later corrections as a calibration metric for the classifier.

### 4.3 Provenance rot

Sources move, get deleted, or get edited. The claim store needs source snapshots, retrieval timestamps, and a re-verification job. This is real infrastructure. Snapshotting copyrighted pages also has legal weight.

### 4.4 Correction propagation across generated media

A Reel makes a claim visually. The source is corrected later. Video cannot be edited. A corrected Reel means overlay label plus regeneration, and the lineage graph must support supersession. Design this schema before generating any asset or assets will be orphaned.

---

## 5. Personal model and the no-dossier rule

### 5.1 Latent leakage

See 2.4. Sensitive inference cannot be prevented by policy; only by restricting what representations exist and what the ranker may read.

### 5.2 Hypothesis bookkeeping

Each hypothesis needs: evidence links, confidence, counterevidence, exposure lineage, decay rule, expiry. This is an event-sourced system with projections. The ledger must exist before the engine, or "Why this appeared?" cannot be reconstructed.

### 5.3 Explanations must be causal, not post-hoc

Law 13 requires an explanation path without percentages. Learned scorers and diversity rerankers do not emit causal paths. If the explanation is generated after the fact, it will lie. The causal path (which candidate family in 5.4, which branch, which friend, which frontier probe) must be a first-class input to ranking and stored with the impression.

---

## 6. Universe rendering

### 6.1 Layout stability

An infinite semantic zoom canvas with meaningful levels requires that a planet never jumps across the sky because a layout algorithm re-ran. Force-directed layouts are unstable. Embedding-to-2D projections (UMAP and similar) break when points are added.

Required approach: persisted positions, incremental placement of new objects relative to anchors, never a global re-layout. "Reason it belongs here rather than elsewhere" (4.1) implies distance encodes relatedness, which must be enforced by placement rules, not by a projection.

### 6.2 Web versus native is undecided

The doc never chooses. Trade-offs:

- Native: better gesture control, better canvas performance, slower to build, two codebases or a cross-platform framework.
- Web: faster to build, single codebase, but nested scroll containers, `touch-action`, and iOS Safari rubber-banding make the vertical/horizontal/embedded gesture grammar painful.

Decide before the validation gate, because the gate is largely a test of gesture feel.

### 6.3 Law 6 forces a shared delta schema

Every visual change maps to a typed semantic change with lineage. The UI must be driven from a world-delta event stream, not from a "render the graph" call. Engine and client share a schema from day one. This is contract work that must precede visible progress.

### 6.4 Polish cost

Semantic zoom plus stream plus transitions that "feel like one product" is months of polish. The validation gate is correct to isolate this. Note the gate uses hardcoded content and therefore proves nothing about whether generated content fits the grammar.

---

## 7. Transition and gesture grammar

### 7.1 Gesture conflicts

- Horizontal swipe = branch. Horizontal drag inside an embedded map, slider, or game = local interaction.
- Vertical scroll = read the Scroll. Vertical at the end = next discovery.
- Embedded code editor owns keyboard and pointer.

Every one of these has a conflict edge. The doc's "visible branch rail" is the escape hatch. Plan for the rail and keyboard controls to be primary and the gesture to be secondary, not the reverse.

### 7.2 Exact return requires full state serialisation

Return from a Scroll with a live simulation, a code editor, or a half-committed prediction must restore that state. Every block type needs a serialise/hydrate contract from the beginning. The block registry is a platform, not a widget list.

### 7.3 Two form factors, one state machine

Mobile and desktop must not feel like different products, but the doc gives them different chrome and different navigation affordances. Same state machine, two layout systems. UI surface area roughly doubles.

---

## 8. Autonomy: world ticks while away

### 8.1 Agents debating produce plausible garbage cheaply

"Agents create motion without intellectual value" is the default behaviour of LLM multi-agent loops. Required controls:

- strict output schema per agent role;
- a verifier that actually retrieves and cites text spans;
- budgets low enough that most ticks produce nothing.

Consequence: worlds mostly do not change while the person is away. Journey E becomes rare. Accept rare, high-quality change over frequent noise.

### 8.2 LLM verifying LLM

Correlated errors. No full solution exists. Mitigation: the verifier must ground every judgment in retrieved evidence, and its own accuracy must be tracked against later corrections.

### 8.3 Cost drift

Recursive per-world engines multiply tick cost by world count. Even for a few users this compounds. A hard daily budget must be part of the physics, with graceful degradation (fewer ticks, not worse ticks).

### 8.4 Rollback taints downstream evidence

If a materialised moon influenced ranking for a week and is then rolled back, all exposures it caused are tainted. Event sourcing handles this in principle. In practice true rollback will be rare; supersession with a tainted-exposure flag is the realistic path.

---

## 9. Continuity Capsule and speculative preparation

### 9.1 Capsule scope creep

"Smallest sufficient state" grows every time a branch feels incoherent. Without discipline the capsule becomes the ever-growing prompt the doc forbids. Version it, cap its size, and test branch coherence at the cap.

### 9.2 Visual continuity across generated Reels

Terminal-frame continuity, consistent characters, and consistent camera grammar are barely solved even by frontier video models. Image-to-video from a last frame drifts. Character consistency across episodes needs reference images, which needs a character asset store, which needs rights checks for anything human-looking. Series will look like cousins, not episodes. Set expectations accordingly.

### 9.3 Speculation is a bet on prediction accuracy

Pre-generating the "deeper" branch when the person picks "opposing" wastes money and still stalls. Tier 0 (retrieve) and Tier 1 (plan text) are cheap and safe. Tier 2 (generate media) on speculation is only justified when the hit rate is high, which cannot be measured reliably for a single user. Default Tier 2 off; enable per branch type only with evidence.

### 9.4 Prepared-but-unseen must not count as exposure

Easy to state, easy to violate. Any log line that mentions a prepared item can leak into "user saw this" projections. Prepared items and impressions must live in separate tables with separate write paths.

---

## 10. Social (Phase 3)

### 10.1 Projection is a data-minimisation compiler

Every world object needs a visibility class, and every derived object must know whether any private input contributed. This is taint tracking through the engine. If a Blend Relic derives from a private hypothesis, that is a leak.

**Consequence:** provenance records must carry a privacy class from Phase 1. Retrofitting this in Phase 3 is a rewrite.

### 10.2 Shared substrate requires canonical concept identity

"Both refer to compilers" requires entity resolution across two users' emergent concepts. Concept IDs must be canonical (Wikidata-style or an internal registry) from the start. Free-text concept labels in Phase 1 make world translation in Phase 3 impossible.

### 10.3 Revocation versus saved Relics

Revoking a Blend removes future access but the other person keeps their Relic. Defensible, but the Relic may contain the revoking person's content. Define what a Relic snapshot may contain when created in a shared space.

### 10.4 Abuse controls at small scale

Even five friends need reporting, blocking, and content rules. Small, but not zero.

---

## 11. Stack and vendor risk

### 11.1 Named providers

MiniMax M3 and H3 are named. Unknowns: API stability, region availability, rights terms for generated media, content policy, seed and duration semantics. Provider ports are the right idea, but "benchmarked equivalent" work never gets done unless forced. Write the port contract against two providers from day one or the port is fiction.

### 11.2 Research latency versus stream latency

A research job (search, fetch, extract, synthesise, gate) takes thirty seconds to several minutes. Nothing user-facing in the stream may depend on it synchronously. The engine is a producer; the stream is a consumer of a pre-materialised pool. If the system is built request/response, it will be rewritten.

### 11.3 Sandboxes

Executable code in Scrolls plus agent-generated code is a sandbox escape surface.

- Browser side: iframe with strict CSP, WebAssembly runtimes (Pyodide, QuickJS), no network.
- Server side: containers with no network, time and memory limits.

"Small games" and "causal simulations" need an authoring format the LLM can target reliably. Raw JavaScript is too open. A constrained simulation DSL is required, and designing that DSL is a project in itself.

---

## 12. Evaluation: it will not be possible to prove it works

- N equals one owner plus a few friends. No A/B tests. No statistical power.
- Every metric in Section 16.2 is either self-reported or a proxy.
- "Self-discovery residue" is unmeasurable except by asking.
- Golden journey receipts catch regressions, not whether the universe is true.

The doc's own failure list (16.4) contains twelve conditions, and most are default LLM-system behaviour. Realistic expectation: the first build hits eight or more of them, and progress is grinding them down one by one. The doc should state that evaluation is qualitative.

---

## 13. Scope and sequencing

### 13.1 The system is large

Personal-scale framing versus the actual specification:

- event-sourced observation and exposure ledger;
- hypothesis engine with decay and counterevidence;
- research harness with claim provenance;
- video generation pipeline with queue and receipts;
- blind visual verification and reconciliation;
- sandboxed interactive document renderer with a block registry;
- semantic zoom canvas with stable layout;
- recursive per-world agents with typed deltas and risk tiers;
- social projection with taint tracking;
- two form-factor UIs sharing one state machine.

This is a three to five person-year system at minimum. Solo with AI assistance, Phase 1 done well is roughly a year.

### 13.2 Phase 1 as written is most of the system

Phase 1 already includes Continuity Capsules, hypothesis decay, exposure ledger, and a World Engine that materialises moons and frontiers. That is not "a universe that learns"; it is the core of everything.

Proposed Phase 1 cut:

- Scroll-first stream; Reels as image sequence plus narration, no video generation;
- hand-curated plus LLM-synthesised sourced content with truth labels;
- simple explained universe (planets and frontiers only; stars, black holes, moons deferred);
- observation and exposure ledger;
- Why this appeared?;
- Relics, traces, predictions, pause, reset, export, delete.

Defer to Phase 2: Continuity Capsules beyond a minimal struct, speculative preparation, hypothesis decay beyond simple time-based, recursive world engines, autonomous ticks.

---

## 14. Legal and content

- **Copyright:** snapshotted sources, generated media trained on unknown data, source excerpts inside Reels. Personal use reduces exposure; sharing with friends reduces it less.
- **Depictions:** generated voices and character-led arguments featuring historical figures. Living-person rules are covered; dead-person depictions still misinform. Truth-state labels help, but a visible "dramatisation" marker is still needed.
- **Deletion semantics:** an event-sourced ledger with derived world state means "delete history" must cascade to hypotheses, materialised objects, and Relics shared with friends. Define this before the first shared object exists.

---

## 15. Decisions to make before Phase 1

| Decision                                          | Why it cannot wait                                                                      |
| ------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Web or native client                              | Gesture grammar and canvas performance depend on it; validation gate tests exactly this |
| Canonical concept ID scheme                       | Social translation and shared substrate are impossible without it                       |
| Privacy class on every provenance record          | Retrofitting for Phase 3 is a rewrite                                                   |
| World-delta schema shared by engine and client    | Law 6 requires UI driven by typed deltas                                                |
| Block serialise/hydrate contract                  | Exact return (Law 14) depends on it                                                     |
| Producer/consumer split between engine and stream | Research latency forbids synchronous dependency                                         |
| Hypothesis type allowlist                         | Only architectural way to honour Law 11                                                 |
| Propensity logging for exploration                | Only way to separate preference from exposure under Law 5                               |
| Simulation DSL scope                              | Determines what Scrolls can contain and what the sandbox must support                   |
| Phase 1 Reel format (image sequence versus video) | Sets cost and latency ceiling for the entire first phase                                |
| Cold-start elicitation design                     | Must be honest about being elicitation or it becomes a hidden profile form              |
| Daily cost budget as part of the physics          | Autonomy and speculation both scale cost without it                                     |

---

## 16. Contradictions in the product definition worth resolving

- **Law 1 versus first session.** No configuration, but something interesting in five seconds. Needs the elicitation onboarding described in 1.1.
- **Law 7 versus doomscroll replacement.** No filler to hide latency, but a stalling stream loses to Instagram. Needs a non-personal cold pool, which the doc currently rules out by spirit.
- **Law 3 versus substitution metric.** Engagement is not the objective, but the north-star metric (substitution) is only achievable if engagement is high enough to compete with feeds optimised purely for engagement.
- **Law 9 versus generated Reels.** Truth state must be honest, but the entry-hook format cannot reliably reach "documented."
- **Journey E versus 8.1.** Worlds change while away, but quality gates strict enough to avoid garbage will make such changes rare.
- **"Personal scale" versus Section 17.** The architecture specified is not personal scale.

---

## 17. What is not a problem

For balance, things the doc gets right that reduce risk:

- The validation gate before the engine. Correct order.
- Two consumption objects only. Prevents renderer sprawl.
- Video generation behind a job boundary, not in the critical path.
- Typed deltas with risk tiers for autonomy. Correct shape.
- Explicit anti-metrics. Prevents the usual drift.
- Named deprecated vocabulary. Prevents concept drift across docs.
- Explicit list of hypotheses to validate rather than reopen. Good discipline.
