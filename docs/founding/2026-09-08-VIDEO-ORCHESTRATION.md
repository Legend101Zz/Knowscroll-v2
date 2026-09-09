---
status: proposed
authority: architecture-proposal
date: 2026-09-08
scope: Design only; no implementation or paid generation authorized by this document
---

# KnowScroll video orchestration: from an idea to a trustworthy encounter

The video harness is a **durable production system with an editorial process**. It takes a bounded question, evidence, world context, and an intended experience; develops a treatment; produces and repairs audiovisual material; checks what the finished material actually communicates; and publishes a versioned Reel. MiniMax H3 supplies generation capabilities inside that system.

Its success is not “a video completed.” Success means a person can encounter something specific, coherent, visually purposeful, and honestly grounded, at a sustainable cost. A technically seamless shot can fail this standard. A well-chosen hard cut can meet it.

Read alongside the [research review](2026-09-08-RESEARCH.md), [core engine](2026-09-08-CORE-ENGINE.md), and [decision/experiment agenda](2026-09-08-DECISIONS-AND-EXPERIMENTS.md). All mechanisms below are proposals unless explicitly identified as existing decisions. Existing source authority and the `Reel | Scroll` consumption union remain intact.

## 1. The boundary: who asks for a Reel, and who decides it is ready?

The core engine decides which questions and experiences deserve production. It sends an `EncounterBrief`; it does not send an unconstrained instruction to “make something engaging about technology.” The harness returns a reviewed `EncounterArtifact` or a structured failure. It does not infer that a user learned something, change personal geography, or publish an agent's belief as a fact.

![Video production and publication boundaries](2026-09-08-diagrams/video-production.svg)

There are three interacting loops:

1. **Editorial loop:** question → evidence → treatments → storyboard → critique. Cheap changes happen here.
2. **Production loop:** approved plan → shots → inspection → bounded repair → assembly. Expensive calls have budgets and receipts.
3. **Publication loop:** finished encounter → independent witnessing → reconciliation → release or refusal. A provider success response cannot bypass it.

These are durable application stages. Some use a language model; others are deterministic. They do not require one autonomous agent per box.

### Shared contract with the core engine

| Field group | Meaning |
|---|---|
| Identity | `brief_id`, `world_scope_id`, `branch_id`, `causal_event_ids`, requester type: user, world process, or curator |
| Experience | Question, proposed cognitive opportunity, intended audience/context, desired relationship to the preceding encounter |
| Evidence | Admissible claim/source IDs, source snapshot and freshness, explicit unknowns, allowed illustration or fiction |
| Continuity | Immutable `capsule_id` and hash, accepted scene/character state, return anchor, typed carried Relics |
| Policy | Privacy epoch, policy version, source/rights restrictions, eligible content form, applicable model capabilities |
| Resources | Deadline class, all-in cost ceiling, priority, reservation owner, permitted speculative tier |

“Cognitive opportunity” is an editorial intention such as exposing a hidden assumption or contrasting two mechanisms. It is not a prediction of mental change. The core and video documents use this same contract; neither adds a hidden personal profile to the prompt.

The result contains artifact/version IDs, source and claim mappings, final transcript/captions, depiction labels, validation receipts, dependency references, actual/estimated cost fields, continuation anchors, and a machine-readable publication status. Sensitive provider URLs are never durable IDs; retain the existing D-022 receipt-boundary redaction rule.

## 2. Make the editorial system real

“Do not produce AI slop” is too vague to operate. Use a reviewable set of failure modes:

| Failure | What to inspect | First repair |
|---|---|---|
| Generic explanation | Could the narration accompany almost any topic? | Replace abstraction with a precise mechanism, case, or question |
| Decorative motion | Does the visual reveal anything the words do not? | Change the representation or choose a Scroll |
| Manufactured profundity | Does the payoff follow from the evidence? | Remove inflated conclusion and unsupported emotional framing |
| Repetitive structure | Are unrelated ideas receiving the same hook, montage, and reveal? | Compare distinct treatments against a diverse reference set |
| Incoherent scene | Can a viewer track entities, space, cause, and time? | Repair storyboard or scene state before sampling again |
| False specificity | Does a generated face, chart, quotation, event, or mechanism look factual without support? | Replace, label the depiction accurately, or reject |
| Empty continuation | Does the next shot add a necessary beat? | End the sequence or introduce a justified cut |

Taste requires a small, curated collection of strong and weak examples with reasons. An LLM rubric alone tends to reward familiar polish. Preserve room for quiet observation, an unfinished question, comedy, surprise, or an aesthetically distinctive scene when those serve the idea. Do not force every encounter into a lecture or a single “hook → three facts → takeaway” pattern.

### Editorial artifacts

**Idea card.** One question; why it belongs in this world now; what is actually surprising; what the source can support; what the viewer should be able to notice; why motion is useful. If motion adds little, return a recommendation for a Scroll through the core's existing content decision. Do not invent a third consumption type.

**Evidence packet.** Claims with source passages/locations, dates, scope, uncertainty, contradictions, and depiction permissions. A source saying a phenomenon exists does not authorize inventing a numerical graph of its behavior. A historical account does not turn a generated reconstruction into documentary footage.

**Treatments.** Usually two or three cheap, substantially different approaches, such as a concrete experiment, a causal journey through a mechanism, or a comparison of two predictions. Select for the idea and audience context. This count is a starting proposal, not a mandatory tax on every simple Reel.

**Beat plan.** Each beat has one meaningful change: establish the question, show the mechanism, introduce counterevidence, change scale, or expose a consequence. A beat references claims and indicates what remains unresolved. Episodes can share a longer question arc without manufacturing a cliffhanger to force another watch.

**Storyboard/animatic.** Lay out the entire sequence, narration timing, relevant reference images, approximate motion, and transitions before final generation. A low-cost draft is useful for structural review; it cannot certify final motion, text, faces, or high-resolution details. Do not render four to seven clips merely because a template expects that many.

**Scene and visual bible.** Named entity identities, permitted reference assets, spatial arrangement, scale, screen direction, light, style, and intended differences across scenes. The bible is a planning artifact, not an excuse to put every reference into every request. Each shot gets the minimum useful subset within that endpoint's capability and reference-cost limits.

Human review should establish taste and calibrate judges on the seed collection. Later automation can handle demonstrated classes of cases. The architecture must support review queues without assuming that fully unattended publication is already justified.

## 3. Evidence must survive the translation into pictures

Create a trace through the whole production:

`source passage → bounded claim → narrated sentence/visual beat → shot → assembled time interval → publication receipt`.

A claim may be conveyed through appearance alone. For example, showing a robot confidently recognizing an object while the narration discusses “uncertainty” can imply a capability the source never establishes. The trace therefore includes **depictions**, not only the script.

Keep three properties separate:

- Epistemic status of the underlying proposition: supported, disputed, hypothetical, and the other existing product states.
- Nature of the depiction: real capture, generated illustration, simulated output, or fiction.
- Lifecycle: current, corrected, withdrawn, or superseded.

This is a proposed clarification of the existing truth-card contract, not a silent schema change. An illustrative label does not excuse a materially false explanation. Important uncertainty must appear where the claim is made, not only behind a source button after playback.

Provider prompt expansion may improve rendering instructions. Store the returned expansion when available and compare it with constraints. It cannot acquire authority to add a factual claim, an actual person's speech, or a new historical event. If an endpoint expands prompts opaquely, validation must account for that reduced control.

## 4. H3 integration: one capability port, several execution strategies

Do not build the harness around a marketing model name. Resolve an exact provider, endpoint, account entitlement, schema revision, and price observation before production. A `ProviderCapabilities` snapshot should include accepted modalities, durations, resolutions, first/end-frame behavior, reference limits, native audio behavior, available continuation controls, cancellation/reconciliation support, and billing units.

| Execution strategy | Useful for | Required boundary |
|---|---|---|
| Queued T2V/I2V/reference clips | Reviewed explanatory Reels and branch segments | Per-shot requests and artifacts; verify the exact endpoint schema |
| Image/video handover between queued clips | Maintaining an entity or scene across a cut/continuation | Inherits only the conditioning actually provided, not latent state |
| Local H3 with continuation suite | Experiments requiring audiovisual latent carryover and explicit masks | Separate GPU operations, model/code rights, checkpoint versioning, and a local adapter |
| H3 Max Director streaming | Experiments in live, responsive, explicitly staged worlds | Session/chunk receipts, buffered publication, interruption semantics, and its own billing model |

The continuation suite demonstrates local audiovisual handover mechanisms. It does not make them available through a hosted image input. [Pinned implementation](https://github.com/HerrgottMargott/Herrgotts-H3-Infinite-Continuation-Suite/blob/4b1edd678de7356beebf3761b2532a35e07d0389/nodes.py#L235)

On September 8, the inspected fal H3 Max I2V schema accepts 5–15 seconds and 480P/768P/1080P, with endpoint-specific first/end-image behavior. Reference-to-video has its own modality and reference-token limits. These are documentary observations, not a capability promise for the older `fal-ai/minimax-h3-turbo/*` alias recorded in D-007. [I2V schema](https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=minimax/h3-max/image-to-video), [reference API](https://fal.ai/models/minimax/h3-max/reference-to-video/api)

The proposed default is queued, reviewed production. This is a governance choice, not a claim that queued clips have better visual quality. Compare the actual surfaces through experiments before selecting a continuity backend.

### Five different kinds of continuity

1. **Semantic:** the same question, facts, and accepted world state.
2. **Identity/spatial:** the same entities, geometry, scale, and viewpoint relationships.
3. **Motion:** compatible movement and transition timing.
4. **Audio:** coherent ambience, speech, rhythm, and boundary behavior.
5. **Transport:** playback without stalls, missing timestamps, or broken media.

A production can pass one and fail another. A media buffer repairs transport, not facts. A matching final image may preserve a silhouette while losing facial identity. Carrying latent motion may preserve a camera move while continuing an irrelevant scene.

### The continuation anchor

After an accepted shot, create an anchor containing the artifact hash, selected handover frame/window, accepted entity and scene state, audio boundary, claim/capsule versions, and any provider-specific latent checkpoint or Director chunk receipt. Keep provider-specific material behind the adapter; the core sees a stable anchor ID.

Do not always choose the last frame. It might contain occlusion, a closed eye, a frozen tail, an intermediate transition, or a misleading pose. Choose a handover that preserves the next shot's required information. If no safe anchor exists, use a motivated cut or repair the preceding shot.

Maintain a dependency graph. If shot B changes and C consumed B's anchor, C becomes suspect. A later independent cut may remain valid. Repair the smallest dependency closure that still satisfies continuity and the final evidence contract; do not regenerate every later shot automatically or retain all of them blindly.

## 5. Durable execution and state

The existing SQLite/job-table choice can support the initial private deployment. The crucial design is explicit state, not a distributed platform purchased early. Separate an overall production, stage runs, shot variants, and provider attempts.

| Stage/state | Durable result | Exit condition |
|---|---|---|
| `brief_received` | Validated brief and policy snapshot | Input is scoped, admissible, and within available production capacity |
| `evidence_locked` | Versioned evidence packet | Claims and depiction permissions are sufficient, or a research gap is returned |
| `editorial_accepted` | Treatment, beat plan, critique | There is a reason for every beat and for using motion |
| `production_planned` | Shot/dependency graph and estimate | Plan fits capabilities and a reservable budget |
| `rendering` | Attempt intents, provider IDs, quarantined outputs | Required shots have accepted variants or a terminal production failure |
| `assembled` | Timed audiovisual artifact and captions | Media is technically valid and meets the shot plan |
| `reconciling` | Witness observations and reconciliation result | Finished encounter is acceptable, needs a bounded repair, or is rejected |
| `publishable` | Immutable certification and dependency manifest | All publication preconditions hold at release time |
| `published` / `withdrawn` | Versioned release/withdrawal receipt | Delivery checks current eligibility on every later access |

Each stage records input hashes, source/privacy/policy epochs, selected model settings, costs, tool results, and a typed reason for transitions. A stage retry is not the same thing as a new paid provider attempt. The application owns termination and budgets; model reasoning does not grant itself more steps.

### External effects and ambiguous failure

Before a paid request, atomically reserve budget and persist an attempt intent. After submission, persist the provider request ID as soon as available. A network timeout may mean the provider accepted and billed the request. Mark that attempt `submission_unknown`; reconcile through provider lookup or a supported idempotency mechanism before considering another submission. If the provider supplies neither, stop for resolution under the budget policy. Do not promise exactly-once external effects.

A job lease provides recovery from a dead worker, but an old worker may still return. Use an incrementing fencing token and compare the production/version at commit. Late results can be recorded and accounted for without being allowed to publish. Authenticate and deduplicate callbacks; validate remote artifacts before promoting them from quarantine.

Cancellation means “stop future authorized work and publication,” plus best-effort provider cancellation where supported. It does not imply that a remote generation or charge was reversed. A deletion or privacy-epoch change must fence out late artifacts, even if a renderer finishes successfully.

Separate structured receipts from media storage. Use scoped object access, content hashes, dependency indexes, retention policies, and recoverable upload states. Do not copy unrestricted full source documents into logs simply because they appeared in model context.

## 6. Validation: observe the finished work, not the intended prompt

The founding **Visual Witness → Encounter Reconciler** remains central, but it needs an operational protocol.

1. Validate decode, geometry, timestamps, duration, frame progression, audio/caption alignment, and missing/black/frozen material. These checks have deterministic components.
2. Give a visual witness the finished imagery without the production prompt or expected factual answer. Ask what entities, actions, relationships, and visible text it actually observes. Preserve uncertainty.
3. Separately inspect speech, transcript, visible text, and audiovisual agreement. A muted visual pass cannot establish that the soundtrack is safe or correct.
4. Let the reconciler compare those observations against the evidence packet, script, intended beats, labels, and continuity contract. Use targeted probes for consequential claims or ambiguous regions.
5. Review the assembled cut, including transitions and narration. Passing each shot independently is insufficient: juxtaposition itself can imply causation, chronology, or scale.

Sampling frames can miss a brief wrong label or an unsafe transition. Record coverage and sampling strategy; increase inspection for high-risk regions and use full temporal review where supported. No multimodal judge provides an absolute truth certificate. “Publishable” means the defined review process passed, with its recorded limitations.

Use the existing outcomes: `accept`, `accept_with_label`, `regenerate`, `reject`. `accept_with_label` applies only when accurate contextual labeling resolves the problem; it cannot rescue an unsupported central claim. Add an operational `needs_human_review` queue status without adding a new consumption or truth type.

### Repair policy

| Diagnosis | Repair scope | Stopping condition |
|---|---|---|
| Unsupported source/claim | Evidence, script, affected shots and descendants | Cannot support the idea within scope → reject or return research gap |
| Wrong identity or geometry | Shot/reference/anchor and dependent continuity | Retry budget exhausted → change treatment or stop |
| Weak pacing or redundant beat | Edit/animatic; render only if necessary | Best accepted version wins; newest is not automatically better |
| Incidental native speech | Inspect isolated audio; replace/strip and rebuild where feasible | Cannot preserve acceptable result → regenerate/reject |
| Bad seam | Trim, bridge, cut, or regenerate affected handover | Technical patch must still preserve meaning |
| Stale source, rights, privacy | Invalidate release eligibility and relevant dependencies | Do not solve an authorization failure with a different prompt |

D-008's separate narration, native ambience, and deterministic caption assembly remain reasonable. However, “no speech” in a prompt does not guarantee speech-free native audio. Audio inspection and fallback behavior are necessary.

Keep D-014's maximum of two retries per shot as the current budget constraint: at most three paid attempts including the initial attempt, and fewer if the all-in production budget would be exceeded. A global repair ceiling prevents many individually compliant shots from overrunning a Reel. Do not automatically switch SDKs after two poor research answers; diagnose missing evidence, retrieval failure, model failure, or a bad task decomposition first.

## 7. Streaming and interaction need a separate publication policy

H3 Max Director's inspected September 7–8 surface exposes chunked output and pending/applied/rejected prompt updates over a live session. Replanning can affect future undispatched work, not frames already shown. Metadata reports a ten-second default and five-to-fifteen-second bounds, but the inspected client configuration schema exposes no chunk-duration field despite marketing language suggesting control. Treat that control as unresolved. Public sessions are limited to two minutes; longer sessions need provider entitlement, and reconnect/resume continuity is unverified. [Director API](https://fal.ai/models/minimax/h3-max/director/api), [inspected AsyncAPI](https://fal.ai/api/apps/fal-ai/minimax-h3-max-director/asyncapi.json)

This creates a fundamental tradeoff: **unbuffered new imagery cannot have passed a complete review before the user sees it**. There are two honest experimental modes:

- Delay playback enough to inspect and release completed chunks, accepting added interaction latency and the possibility that cross-chunk meaning still needs review.
- Use a separately scoped fictional/staged experience with an explicit policy for unreviewed live generation. Do not present it as a reviewed factual Reel or let it silently create source-backed claims.

Neither mode is approved here. For ordinary factual branching, freeze a capsule at a valid branch boundary, produce a reviewed child segment, and return to the stable anchor. Show an actual preparation state where needed; do not disguise wait time as simulated gravity or forced flight.

Director's published pricing on September 8 lists a 60-second minimum, a $0.02/second promotion through September 14, and $0.08/second afterward. That is a $1.20 promotional or $4.80 list minimum before other work; the latter already exceeds D-014's $3 Reel cap. Account entitlement and actual billing remain untested. [Director product/pricing](https://fal.ai/h3-max-director)

## 8. Speculation, caching, and delivery

Preserve the existing three speculative tiers:

- **Tier 0:** retrieve admissible sources and existing artifacts.
- **Tier 1:** prepare a small number of evidence packets, treatments, or storyboards.
- **Tier 2:** perform paid rendering only with a reservation and explicit policy support.

Prioritize speculation by plausible use probability, latency saved, editorial value, cost, and expiry risk. This is a proposed decision model, not a calibrated predictor. During cold start, favor cheap preparation and explicit user branch requests over speculative paid clips. Limit the number of live alternatives per branch.

Cache by content, evidence/capsule versions, provider capabilities, rights, and privacy scope. A public concept does not make a personally conditioned video public. Corrections and epoch changes must invalidate cached release eligibility; object existence is not permission to serve it.

Preparation is not exposure. Neither downloaded media, an accepted artifact, nor a preloaded player counts as the user encountering it. The player reports actual visibility/playback events with the selection receipt. The core decides what those observations support. A failed generation is supply evidence, not evidence of disinterest.

## 9. Cost, latency, and operational visibility

Budget the entire production:

`total = video attempts + reference inputs + keyframes + language/research + judges + narration + assembly/storage/egress + speculative waste`.

Keep reservations, provider estimates, metered usage, reconciled charges, and unattributed costs separate. Round or unknown costs cannot be treated as zero. A model endpoint returning useful timings does not measure the full experience: include queue delay, planning, generation, download, inspection, repair, assembly, and publication.

As an **illustrative scenario only**, 40 seconds at an assumed $0.04/second costs $1.60; four keyframes at an assumed $0.15 each add $0.60; an assumed $0.40 for other work gives $2.60. One eight-second retry adds $0.32, leaving only $0.08 under a $3 ceiling. These are arithmetic assumptions, not verified account prices. The point is that reference costs and repairs must be reserved before selecting the plan.

The current reference endpoint explicitly bills reference tokens beyond an included allowance, so input media can materially change costs even when output duration is identical. A “cheap per-second model” is not a complete estimate. [Reference endpoint pricing](https://fal.ai/models/minimax/h3-max/reference-to-video)

Expose operator metrics for stage latency, terminal reasons, source freshness, false accept/reject findings, repair yield, cost per accepted Reel, discarded speculation, ambiguous attempts, and withdrawal propagation. Keep technical production telemetry out of the normal product experience. No watch-time target is needed to govern the harness.

The inspected H3 Community License excludes the EU, UK, South Korea, and USA; requires commercial UI branding and separate authorization above $20 million in annual revenue; and restricts using outputs to improve other AI models. Hosted agreements may grant a different scope. Verify the intended arrangement before deployment or distribution. In particular, keeping assets for evaluation does not establish permission to train another model or evaluator on them. [H3 license](https://huggingface.co/MiniMaxAI/MiniMax-H3/resolve/main/LICENSE), [fal terms](https://fal.ai/legal/terms-of-service)

## 10. What transfers from agent harnesses

Borrow durable state, bounded tool access, explicit context transformation, model/tool receipts, cancellation, independent review, and the ability to resume from an accepted checkpoint. Pi's core loop and coding-agent session manager are different layers; using one does not automatically provide the other. Codex's SDK is also not a replacement for our application jobs, budgets, and media dependency graph. [Pi loop](https://github.com/earendil-works/pi/blob/96617628e85227dedc05095717fbb1b7e878a975/packages/agent/src/agent-loop.ts), [Pi sessions](https://github.com/earendil-works/pi/blob/96617628e85227dedc05095717fbb1b7e878a975/packages/coding-agent/src/core/session-manager.ts), [Codex turn loop](https://github.com/openai/codex/blob/31ccaf40c2298bb3286c8fe274e1e21c498bb70a/codex-rs/core/src/session/turn.rs)

Do not borrow unrestricted shell access for fictional inhabitants, indefinite self-improvement loops, whole chat histories as production context, or automatic agent proliferation. A researcher may use a bounded language-agent loop; a shot compiler may need only a structured generation call. Keep D-005's language SDK behind a port and the application state machine outside it.

Video-specific architecture is still required: audiovisual anchors, reference rights, claim-to-depiction mappings, artifact quarantine, assembly review, and external billing reconciliation. Calling these “agents” would not supply those mechanisms.

## 11. A complete example

The core requests a Reel about why a vision model can become confident for the wrong reason. Its capsule refers to the current Coding/ML branch, an admissible source example, and a kept question about shortcuts. It does not say the user now understands neural networks.

The editor chooses a comparison: two apparently similar classifications whose explanation changes when the background changes. The evidence packet distinguishes the documented result from a generated illustrative scene. The storyboard allocates motion only where the changing background helps the viewer see the mechanism.

The production planner chooses three shots with a deliberate cut before the final comparison. It reserves the all-in budget. Shot two accidentally changes both the object and background. The visual witness observes that difference; the reconciler rejects the intended causal comparison. The repair changes shot two's references, then rechecks its dependent transition. It does not merely add “illustrative” to excuse the confound.

After assembly, the final audiovisual pass finds the narration claims more generality than the source supports. The script is narrowed and narration/captions rebuilt without rerendering accepted imagery. The reviewed version is released with its sources and depiction status. Only actual playback generates exposure observations. A later source correction can withdraw or replace this exact version and invalidate affected descendants.

## 12. What must be demonstrated before implementation choices harden

Run the staged experiments in the [companion agenda](2026-09-08-DECISIONS-AND-EXPERIMENTS.md): endpoint capability/price checks; one-shot versus editorial planning; short continuity chains with identity and motion stress; blind witnessing with planted defects; middle-shot repair; source correction and late-result fencing; and Director only as a separately costed experiment.

No generation, benchmark reproduction, or taste validation was performed in this research phase. The architecture specifies where those results will change the design: provider strategy, review coverage, retry economics, production pacing, and the degree of automation. The durable contracts and authority boundaries should survive those choices.
