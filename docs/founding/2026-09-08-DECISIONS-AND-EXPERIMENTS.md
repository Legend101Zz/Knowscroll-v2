---
status: proposed
authority: decision-agenda
date: 2026-09-08
scope: Discussion and experiment design only; no accepted-decision or implementation changes
---

# KnowScroll: decisions to debate and experiments that can change the architecture

The [research review](2026-09-08-RESEARCH.md), [video architecture](2026-09-08-VIDEO-ORCHESTRATION.md), and [core engine](2026-09-08-CORE-ENGINE.md) form a proposed design package. This document separates the decisions we can debate now from claims that need actual evidence. Existing founding files and the decision ledger remain unchanged.

## 1. The first conversation

### A. What does a larger universe say about its visitor?

**Recommendation:** growth means that a finer, persistent representation has become useful for exploration. It does not mean mastery, intelligence, or a more valuable person.

Technology can become a system when ML and Robotics deserve distinct navigable places, with meaningful routes between them. Someone who stays with one difficult question may gain rich detail without gaining a larger celestial object. Someone who browses widely may retain many frontiers rather than a galaxy.

**Tradeoff:** this makes growth slower and less predictable than a watch counter. It also avoids the system manufacturing a personal “growth” story from its own recommendations. If dramatic transformations are central to the experience, their triggers should still be honest structural events.

**Decision needed:** accept this interpretation, or define another operational meaning that can be distinguished from exposure and engagement. Do this before approving morphology thresholds.

### B. Whose inhabitants are they?

| Choice | What it gives us | What it costs |
|---|---|---|
| Private communities per person | Strong local continuity and personal context | Duplicated research, higher cost, risk of flattering echo chambers |
| Shared communities | Independent culture, reusable research, social continuity | Governance, consent, contamination, and separation of shared/private context |
| Mixed model — proposed | Shared evidence and optional shared rooms; private branches/projections | Explicit scope rules and more careful identity/context handling |

The architecture develops the mixed model as a proposal. It does not assume permission to share personal observations. Shared inhabitants may have public agendas; private branches can selectively incorporate shared artifacts. A person should understand when they are participating in a shared space.

**Decision needed:** choose the intended social experience, not only the cheapest backend. The number of inhabitants and their schedules follow this choice and the budget.

### C. Is a star a foundational idea or an expanded domain?

The corpus and WIP currently give different answers. **Recommendation:** retain the semantic role of a foundational star and treat the center of an expanded domain as a separate navigational hub, even if its appearance is stellar. Keep stable domain identity across scale changes. Likewise distinguish a kept collection landmark from an intersection moon.

**Tradeoff:** the type system becomes clearer, but the vocabulary and accessible UI descriptions need refinement. This is a design decision, not a renderer detail to postpone until after implementation.

### D. What kind of live generation belongs in KnowScroll?

**Recommendation:** reviewed queued artifacts for factual Reels; Director as a separate, explicitly costed experiment. Full prepublication inspection and instantaneous unbuffered generation are incompatible.

The possible experiments are delayed, reviewed chunks or a separately governed fictional/staged experience. Decide how either should relate to the existing Reel/Scroll contract before introducing it into the product. Do not add a third consumption object just because a provider exposes a new API.

**Tradeoff:** review adds latency and interrupts the fantasy of an instantly generated continuous world. Streaming also has different minimum billing. The current recorded $3-per-Reel ceiling does not fit the published post-promotion Director minimum before other costs.

### E. Who defines “interesting”?

**Recommendation:** establish a diverse editorial reference set with the founder, then calibrate automated critique against human preferences and factual error findings. Test multiple treatments without forcing a universal structure.

**Tradeoff:** this requires some real editorial judgment and cannot initially be delegated entirely to another model. Aesthetic similarity, smooth motion, and high judge scores are not enough.

**Decision needed:** choose representative good/bad examples and explain why they work or fail. Prefer a range that includes a quiet, precise explanation and an unusual exploratory piece, not only high-energy trailers.

## 2. Existing decisions: retain, clarify, or explicitly revisit

These are proposed dispositions, not modifications to [DECISIONS.md](../../steering/DECISIONS.md).

| Existing choice | Proposed disposition | Reason |
|---|---|---|
| D-001 SQLite for initial deployment | Retain | Logical authority boundaries do not require distributed services |
| D-002 leased job table | Clarify | Add ambiguous submission, reservation, fencing, and reconciliation contracts; a lease does not guarantee safe external effects |
| D-004 rules-based world proposer | Retain mechanism; revisit rules | Its encounter-count shortcuts need exposure grouping, semantic usefulness, persistence, and non-inference guarantees |
| D-005 AI SDK and Pi fallback | Retain port; revisit automatic fallback | Two research failures do not diagnose a framework failure; bounded research capability is separate from application durability |
| D-007 fal H3 alias / 768P | Verify exact current alias before use | H3 Max documentation is not proof of the alias's schema, price, or account entitlement |
| D-008 separate narration/native ambience/captions | Retain; clarify validation | Prompting for no speech cannot guarantee clean native audio |
| D-011 bounded nightly agent tick | Retain as recorded starting budget | Full communities require explicit scheduling and a costed extension, not hidden continuous execution |
| D-013 truth/correction cards | Revisit data semantics | Separate epistemic status, generated depiction, and correction lifecycle while preserving the user's visual language |
| D-014 budgets and retry caps | Retain | Experiments must fit them or obtain an explicit new budget; published Director minimum changes the options |
| D-015 reviewed H3 seed production | Retain | The research does not revert to the older founding phase order |
| D-016 four owner worlds | Retain for owner | Do not infer the same seeds for every new person |
| D-017 complete product scope | Retain | Staged validation is not a reduction to a feed-only MVP |
| D-022 URL redaction | Retain | Provider URLs are temporary capabilities, not durable public receipts |

## 3. Evidence ladder and experiment order

Separate documentary inspection, dry-run contract checks, paid model tests, and real-person validation. Passing one does not prove the next. No experiments below were executed in this phase.

### Stage 1: settle contracts and replay adversarial scenarios

Use small invented event histories with explicit expected outcomes. These can first be reviewed on paper; later implementation tests should verify the governing contracts rather than mirror the code.

| Scenario | Expected result | What would falsify the design |
|---|---|---|
| Autoplay the same topic repeatedly | One correlated exposure episode; no automatic mastery/growth claim | The system's own repetition satisfies independent exploration gates |
| Deep exploration of one narrow idea | Richer interior and questions; no forced split | Depth can only be represented by more planets |
| Broad shallow browsing | More available routes/frontiers; cautious hypotheses | Mere breadth produces a galaxy promotion |
| Two useful recurring subdomains | Stable candidate split with preserved anchors and an intelligible reason | Morphology depends only on dwell or counts |
| User away while agents work | New artifacts/evidence with agent provenance | Personal exploration or familiarity increases |
| Ten agents repeat one source | One evidence family, attributed discussion | Consensus changes truth status |
| Contradictory source arrives | Claims and dependent releases are rechecked | Existing cached Reel continues as authoritative |
| Private history reset during render | Late result cannot publish into the old scope | A stale worker restores private state |
| Provider timeout after acceptance | Ambiguous attempt reconciled before resubmission | A blind retry doubles the charge |
| Empty frontier video inventory | Supply gap recorded; eligible alternatives remain | The person is labeled uninterested in that frontier |

This stage can expose architectural contradictions without paid generation. It should precede selecting a storage schema or implementing the WIP's physics.

### Stage 2: verify the actual H3 execution surface

First inspect account-specific schemas, rights, quotas, and billing units without generating. If paid tests are later authorized, choose a tiny set that establishes real duration/resolution behavior, first/end-image and reference behavior, native audio, cancellation/status lookup, and actual charge reconciliation.

Record the exact endpoint and revision, request, seed, reference inputs, expanded prompt if available, timings, result hash, charge, and inspection outcome. Verify that temporary prices have not expired. Do not substitute the public H3 Max documentation for the previously selected alias.

The recorded $40 seed budget is a ceiling, not proof that a full experiment matrix fits. Quote a minimal test batch before spending; stop on uncertain charges or unexpected limits. A later paid phase needs its own concrete plan within existing authorization or an explicitly changed budget.

### Stage 3: test the video harness through ablation

Build a reusable set of approximately twelve **briefs**, not twelve mandatory paid productions: a mixture of mechanism explanation, historical reconstruction, conceptual contrast, and imaginative illustration. Include different pacing/style choices. A subset can be storyboard-only at first.

Compare the same selected briefs through:

1. A direct competent prompt with the same evidence constraints.
2. Editorial treatment and whole-sequence planning.
3. Planning plus explicit references/continuity state.
4. The preceding approach plus independent witnessing and bounded repair.

Stage these comparisons; do not run a full factorial paid study by default. Match output requirements and report both raw cost and cost per accepted artifact. Use blind pairwise human review for interest, specificity, coherence, visual necessity, and desire to explore the idea further. Score source/depiction errors separately so beautiful misinformation cannot win the aggregate.

Plant a small adversarial set of defects in candidate artifacts: wrong label, changed object during a causal comparison, false chronology, unintended speech, source contradiction, and a frozen but visually consistent sequence. Measure what the witness/reconciler misses and what it incorrectly rejects. Inspect full sequences, not only attractive thumbnails.

An initial release gate should reject every known consequential factual error in the reviewed test set. Zero observed misses in a small sample does not imply a zero real-world error rate. Report denominators and inspection coverage. Use failures to choose review requirements, not to claim a universal quality score.

### Stage 4: continuation, repairs, and streaming

Start with short chains before longer ones. Test identity after a face turns away, camera reversal, occlusion, entering a new room, moving subjects, audio changes, and freezing tails. Compare a motivated hard cut with actual continuation; continuity is not automatically preferable.

After inspecting a short chain, extend selected cases to four/eight/twelve segments only where the result will change the adapter decision and fits the budget. Replace a middle shot and check the dependency closure. Measure semantic, identity, motion, audio, and playback failures separately.

Director is a distinct experiment with a delayed-publication policy and minimum billing estimate. Measure prompt application delay, rejected/pending updates, stalls, buffer behavior, and review coverage. Do not call a streaming session “reviewed before playback” unless the actual buffer and validator prove that property.

### Stage 5: world morphology and community experiments

Replay identical histories through count-only rules, proposed typed gates, and any candidate graph-clustering alternative. Compare explanatory quality, stable identities, unnecessary splits, missed useful structure, return-route preservation, and response to exposure confounding. Use handcrafted counterexamples as well as synthetic variation.

For communities, compare one researcher with several inhabitants under the same total model/tool budget and source access. Give them a continuing project and inject a new source or contradiction. Inspect:

- Whether distinct agents contribute new useful reasoning or merely paraphrase.
- Whether projects persist coherently across sleep/resume cycles.
- Whether wrong claims propagate, are challenged, and remain attributed.
- Whether private observations leak into shared context.
- Whether activity stops when no useful step fits the evidence or budget.

Scale virtual population independently of active participants. Model-level conversation diversity is not evidence of valuable social emergence. A failed comparison may justify changing roles or scheduling while preserving the product's community ambition.

### Stage 6: the founder-and-friends experience

Use the small initial cohort for careful qualitative learning, not broad statistical claims. Over a few weeks, with consent, inspect whether people can return to places, understand why structure changed, find agent activity worth encountering, correct wrong connections, and leave without feeling manipulated.

Optional interviews can ask what surprised them, what the map misrepresented, or which connection they would revisit. Do not require daily reflections, quizzes, or retention rituals as product mechanics. Changes in time spent are not automatically improvements.

A crossover or limited randomization may help compare local treatments, but the world retains history and interventions have carryover. Shared inhabitants and artifacts also create interference between participants. Record those dependencies; isolate experimental branches or use an appropriate community-level assignment when feasible. If interference cannot be controlled, report descriptive findings rather than isolated per-user causal effects. Do not use a simple A/B formula to claim that a galaxy improved self-knowledge. State the outcomes that were actually observed.

## 4. What could make us change course?

- If editorial planning adds cost without improving human preference or error rates, simplify the treatment process for those classes of content.
- If a blind witness misses consequential errors, increase targeted/full review or narrow unattended publication; another model score is not sufficient evidence.
- If continuity regularly ruins pacing or identity, prefer cuts and shorter reviewed scenes, even if a demo can run for two hours.
- If morphology confuses navigation, retain meaningful structure internally while changing how and when scale is shown.
- If communities mostly amplify one source, redesign their evidence access and work allocation; increasing the population will likely amplify the defect.
- If private/shared boundaries cannot be made legible, choose a simpler social scope before shipping cross-user agent activity.
- If economics exceed the recorded caps, change the production mix, reuse, duration, or pricing decision explicitly. Do not quietly weaken factual review to make the model price fit.

## 5. Current conclusion and open evidence

The strongest durable design is an evidence-aware world with stable semantic places and continuing projects, coupled to a budgeted editorial/production harness. Selection is a module inside it; generation is an external capability inside a reviewed workflow.

Still unknown: account-specific H3 billing and throughput, local/hosted deployment rights for the intended arrangement, actual generated quality, judge reliability, best morphology thresholds, community value per unit cost, and long-term effects on real people. The evidence supports designing explicit boundaries and experiments; it does not justify claiming those unknowns are solved.

Start the discussion with growth semantics and community scope. Those choices shape the world contract. Then settle the star/hub vocabulary and publication policy. Paid provider comparisons come after those choices and a concrete test budget, before implementation assumptions harden.
