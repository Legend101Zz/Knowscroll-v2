---
status: current
authority: product-vision
note: read-only. Evidence and rejections. Do not re-litigate section 19.
---

# KnowScroll: Research, Evidence, and Open Hypotheses

> Status: research synthesis supporting the emergent-universe definition, September 1, 2026
>
> Authority: this file owns evidence quality, source interpretation, uncertainty, rejected claims, and validation questions. `README.md` owns the selected product. `ARCHITECTURE.md` owns the intended implementation.

## 1. How to read this document

The product definition makes several deliberate bets. This document does not disguise those bets as settled science.

### Evidence labels

| Label | Meaning |
|---|---|
| **Verified capability** | current official documentation or directly inspectable system supports the claim |
| **Research evidence** | a cited study, paper, design account, or technical source supports a bounded conclusion |
| **Design inference** | a product consequence reasoned from evidence but not directly proven by it |
| **Owner decision** | a conscious product choice, including choices made despite contrary evidence |
| **Hypothesis** | an outcome that must be tested in the actual owner-and-friends product |
| **Unknown** | evidence is missing, current, provider-dependent, or too weak for a claim |

### Source policy

- Prefer primary papers, official documentation, source repositories, and first-party design talks.
- Treat vendor benchmark claims as vendor claims until reproduced on KnowScroll tasks.
- Treat blog prompt collections as inspiration, not psychological validation.
- Separate what a source demonstrates from what KnowScroll chooses to build.
- Time-sensitive provider capability must be rechecked before implementation.
- Product proof requires end-to-end owner journeys, not only citations.

### What research cannot prove here

No source can prove that this specific product will replace doomscrolling, make the owner's world larger, make an infinite feed healthy, or make an AI-generated universe feel organic. Those require longitudinal use by the owner and friends.

---

## 2. Executive conclusions

### 2.1 The new product center is coherent

**Design inference:** a universe that emerges from behavior is a stronger expression of the product than a manually maintained profile. It lets world changes be the experience rather than the settings surface.

**Boundary:** emergence does not remove authorship of system objectives. The developer still selects candidates, signals, ranking terms, exploration rate, sources, inference policy, and safety gates. “Even developers cannot control it” is technically and ethically inaccurate.

**Selected formulation:** developers govern the physics; neither developers nor users hand-author the exact universe.

### 2.2 X provides a useful pipeline, not the right objective

**Verified capability:** the current public [X recommendation repository](https://github.com/xai-org/x-algorithm) describes a composable candidate pipeline with in-network and out-of-network retrieval, hydration, filtering, multi-action prediction, scoring, top-K selection, post-selection visibility checks, blending, and side effects. It predicts many positive and negative actions rather than one click probability and applies diversity and repetition controls.

**Design inference:** KnowScroll should borrow stage separation, multi-action prediction, failure isolation, side-effect logging, diversity reranking, and ranking receipts.

**Rejection:** it should not inherit engagement as the governing objective. Interest is a viability constraint. Expected world expansion, epistemic quality, perspective diversity, fatigue, and long-horizon residue must remain first-class terms.

### 2.3 Personalization creates its own evidence

**Research evidence:** recommender feedback-loop research shows that recommendations affect subsequent behavior and the data later used as preference evidence. Work on [deconvolving feedback loops](https://papers.nips.cc/paper_files/paper/2016/hash/962e56a8a0b0420d87272a682bfd1e53-Abstract.html), [causal adjustment](https://arxiv.org/abs/2207.01616), [preference pollution](https://onlinelibrary.wiley.com/doi/full/10.1002/aaai.12055), and [popularity-bias amplification](https://arxiv.org/abs/2007.13019) all make versions of this problem visible.

**Design consequence:** KnowScroll must store exposures, not only reactions. It needs competing hypotheses, causal discounting, frontier probes, diversity, and evaluation holdouts. Otherwise the Engine will repeatedly show a subject, observe that the subject was watched, and mistake its own intervention for discovery of the person.

### 2.4 Self-discovery prompts are useful prompts, not a validated model of a person

The linked [MavGPT self-discovery guide](https://mavgpt.ai/resources/claude-self-discovery-prompts-guide) asks a model to infer masks, insecurities, attachment, hidden desires, boundaries, ambitions, and future selves from conversational patterns.

**Useful inspiration:** look for recurring topics, stated-versus-observed tension, communication response, contradictions, emerging questions, and possible unexplored futures.

**Rejected claim:** defensiveness is not evidence that a model's interpretation is accurate. The advice to avoid arguing with the analysis removes a necessary correction mechanism.

**Boundary:** KnowScroll must not infer clinical conditions, attachment type, trauma, secret fears, sexuality, protected characteristics, or similar intimate judgments and treat them as personalization truth.

### 2.5 LLM person inference is uncertain and privacy-sensitive

Recent work on personality inference from real conversations reports meaningful but limited signals, methodological difficulty, and privacy risk. A [real-world conversation benchmark](https://arxiv.org/abs/2507.14355) emphasizes that much earlier work relied on synthetic or social-media data without psychometric validity. Other recent studies report moderate or above-chance performance in some settings, not ground-truth access ([chat-history inference](https://arxiv.org/abs/2604.19785), [small convergent-validity study](https://arxiv.org/abs/2602.15848)).

**Design consequence:** use low-risk, task-relevant hypotheses; require repeated evidence; preserve uncertainty and counterevidence; apply decay; and keep this state private. Do not convert one model completion into a durable trait.

### 2.6 Infinite scrolling remains ethically risky

**Research evidence:** attention-economy analysis identifies the removal of natural stopping cues as a central issue with infinite scroll ([Bhargava and Velasquez](https://doi.org/10.1017/beq.2020.32)).

**Owner decision:** KnowScroll will nevertheless use infinite Cable and Scroll streams because the immediate purpose is substituting for the moment a person would otherwise open an infinite feed.

**Research position:** intellectual content does not neutralize compulsion. The decision must remain reversible. Evaluate substitution, regret, fatigue, diversity, and useful residue; forbid streaks, urgency, and notification pressure.

### 2.7 Two content objects are a strong constraint

**Design inference:** Reel and Scroll can cover the desired consumption spectrum while sharing one simple grammar. Reels serve immediate audiovisual entry. Scrolls can integrate prose, diagrams, code, games, simulation, prediction, and conversation without creating separate top-level applications.

**Hypothesis:** the distinction will feel simple if gesture arbitration is solved. It will fail if every embedded interaction fights horizontal branching or if Scroll becomes a generic article container.

### 2.8 Games and interaction can clarify ideas, but “game” is not a quality label

A meta-analysis of digital games and learning reports a positive average effect over nongame comparisons, while also finding that design, scaffolding, duration, and study context matter ([Clark, Tanner-Smith, and Killingsworth](https://doi.org/10.3102/0034654315582065)). PhET's research program emphasizes guided but open manipulation, observation, and sense-making rather than decorative interaction ([PhET research](https://phet.colorado.edu/en/research)).

**Design consequence:** a Scroll interaction earns its place only when doing changes understanding: manipulating an orbit, running code, choosing in a game, predicting before a reveal, or testing an assumption.

### 2.9 A living agent world is evocative, not self-validating

*Generative Agents* demonstrates believable emergent behavior using observation, reflection, planning, and memory ([paper](https://arxiv.org/abs/2304.03442)). A later review argues that validation remains a central unresolved problem for generative social simulation and highlights opacity, stochasticity, and bias ([Artificial Intelligence Review](https://doi.org/10.1007/s10462-025-11412-6)). Research also reports under-dispersed behavior in some LLM societies relative to humans ([heterogeneity boundary](https://arxiv.org/abs/2506.19806)).

**Design consequence:** worlds may live while the person is away, but agent episodes must be bounded, source-aware, typed, evaluated, and reversible. More agents do not automatically mean more truth or diversity.

### 2.10 M3 and H3 improve feasibility, not judgment

**Verified capability:** MiniMax's official [M3 model page](https://www.minimax.io/models/text/m3) and [release report](https://www.minimax.io/blog/minimax-m3) describe a long-context, multimodal, coding and agentic model with tool use and long-horizon workflows. fal's [H3 Max page](https://fal.ai/models/minimax/h3-max/text-to-video) and [API reference](https://fal.ai/models/minimax/h3-max/text-to-video/api) expose queued text-to-video generation with multiple aspect ratios and generation controls.

**Boundary:** vendor benchmarks do not prove source faithfulness, personal-inference safety, consistent structured output, world evolution quality, video continuity, or acceptable cost. Both providers stay behind ports and task-specific evaluation.

---

## 3. Recommendation systems: what to borrow from X

### 3.1 Current published architecture

As of September 1, 2026, the official X repository describes:

- in-network candidates from followed accounts;
- out-of-network candidates from a neural retrieval system and interest clusters;
- hydration with user and content data;
- pre-scoring filters;
- a transformer ranker using recent engagement history;
- probabilities for many positive and negative actions;
- a weighted score across predicted actions;
- repeated-author decay and other adjustments;
- diversity-aware reranking;
- post-selection visibility filtering;
- blending and side-effect recording.

The repository also describes a composable pipeline of candidate sources, hydrators, filters, scorers, selectors, and side effects. Independent stages can run concurrently and degrade gracefully.

### 3.2 Why this is relevant

KnowScroll needs the same engineering virtues:

- candidate families can fail independently;
- filtering is not mixed into one opaque model score;
- several behaviors are predicted;
- selection has a diversity pass;
- visibility and safety remain enforceable after ranking;
- served results are recorded for later analysis;
- every stage can expose reason codes and latency.

### 3.3 What must be different

Traditional feed question:

> What is this person most likely to engage with next?

KnowScroll question:

> Given what we currently and uncertainly understand, what encounter could meaningfully expand this person's world next while remaining interesting enough to continue?

The difference affects candidate generation, scoring, exploration, evaluation, and metrics.

#### Engagement-centered danger

If predicted watch time wins, generated series around the dominant interest will crowd out frontier exposure. The universe will visually expand while intellectually narrowing.

#### KnowScroll scoring direction

Store terms separately:

- predicted interestingness;
- predicted branch continuation;
- expected world expansion;
- semantic bridge strength;
- source and claim quality;
- perspective value;
- uncertainty reduction;
- long-horizon revisit/use;
- redundancy;
- fatigue;
- epistemic and manipulation risk.

The exact formula is a Phase 1 hypothesis, not a truth declared in this document.

### 3.4 Transparency lesson

Published code helps, but code alone is not product transparency. A user needs a comprehensible local explanation of why an encounter appeared. An operator needs a replayable ranking receipt. A researcher needs outcome and diversity evaluation. KnowScroll needs all three.

---

## 4. Feedback loops and the emergent universe

### 4.1 The core causal problem

Suppose KnowScroll shows distributed systems because the person watched a programming Reel. The person watches several more items. The Engine enlarges the region and supplies more of it. Six months later the map appears to prove deep intrinsic interest.

But the system selected the path, presentation, order, and frequency. It helped create the behavior it now interprets.

### 4.2 Research evidence

#### Deconvolving feedback loops

Chaney, Stewart, and Engelhardt model the way recommender exposure changes the observed feedback matrix and argue for distinguishing preference from recommendation-induced observation ([NeurIPS paper](https://papers.nips.cc/paper_files/paper/2016/hash/962e56a8a0b0420d87272a682bfd1e53-Abstract.html)).

#### Causal correction

Work on [breaking recommender feedback loops with causal inference](https://arxiv.org/abs/2207.01616) explicitly treats recommendations as causes of future training data and warns about homogenization.

#### Preference pollution

Research on [preference pollution](https://onlinelibrary.wiley.com/doi/full/10.1002/aaai.12055) argues that recommendations and predicted preferences can affect post-consumption preferences, altering the “ground truth” used by the system.

#### Popularity amplification

Simulation work finds feedback loops can amplify popularity bias and reduce aggregate diversity ([Mansoury et al.](https://arxiv.org/abs/2007.13019)).

### 4.3 Design consequences

1. Record `shown_by_system` as a treatment.
2. Do not treat repeated reactions to repeated exposure as independent signals.
3. Maintain alternate explanations for ambiguous behavior.
4. Reserve exploration capacity for non-dominant but credible frontiers.
5. Use randomization or policy alternation where safe.
6. Evaluate world diversity over time.
7. Let hypotheses decay when new evidence stops supporting them.
8. Distinguish “the person sought this” from “the system placed this in front of them.”
9. Preserve a path to suppress a wrong causal connection.
10. Test whether the universe narrows even when engagement rises.

### 4.4 Product tension

The product wants the universe to feel organic and not developer-authored. Causal exploration requires some deliberate system intervention. That is not a contradiction if the policy controls classes of exploration rather than hand-placing content for a person.

**Selected position:** the policy deliberately preserves frontier and diversity; the exact objects that emerge remain data- and research-dependent.

---

## 5. Self-discovery without pseudopsychology

### 5.1 What the linked guide proposes

The MavGPT guide uses prompts that ask Claude to infer topics such as:

- a person's public mask;
- deepest insecurities;
- communication style;
- attachment patterns;
- boundaries;
- inner critic;
- energy and motivation;
- ambitions and future trajectory.

It encourages using language patterns and prior conversations as evidence.

### 5.2 What KnowScroll can use

The prompt family suggests useful questions at a safer level:

- Which ideas recur across apparently separate conversations?
- Where do stated preferences and observed choices diverge?
- What kind of explanation repeatedly enables a next question?
- Which contradiction is becoming intellectually productive?
- What future paths are adjacent to expressed ambitions?
- Which voices or schools are absent?
- What has changed in the person's questions over time?

These are candidate hypotheses about interaction and intellectual exposure, not identity verdicts.

### 5.3 What KnowScroll rejects

- “The part that makes you defensive is probably true.”
- “Do not argue with the model.”
- confident secret-fear or hidden-desire inference;
- attachment or clinical labels from ordinary conversation;
- using persuasive language to make a speculative profile feel revelatory;
- converting a poetic narrative into ranking authority.

### 5.4 Required inference discipline

Every inference needs:

- a typed low-risk purpose;
- evidence and counterevidence;
- confidence;
- sensitivity classification;
- causal exposure discount;
- decay;
- repeated-run or deterministic checks where relevant;
- a reason it affects an encounter;
- suppression and deletion behavior.

### 5.5 Magic without deception

The user should not see a giant profile. That does not license hidden certainty. The universe can reveal a newly formed moon and explain:

> This connection emerged after three branches between compiler optimization and economics of coordination.

It should not claim:

> The system discovered your hidden need for control.

The first preserves magic and evidence. The second manufactures intimacy.

---

## 6. Exposure, curiosity, and diversity

### 6.1 Similarity is insufficient

A 2025 KDD paper on intent diversification argues that excessive focus on short-term engagement prevents diverse-interest exploration and reports a diversification framework evaluated in YouTube recommendations ([Wang et al.](https://doi.org/10.1145/3690624.3709429)).

**Design consequence:** the Engine should rank not only individual item novelty but distribution of intent across time.

### 6.2 Serendipity requires a bridge

Unexpectedness alone produces irrelevance. Serendipity research often combines relevance, novelty, and unexpectedness. A recent micro-moment study uses those dimensions in its tested recommendation context ([Decision Support Systems](https://doi.org/10.1016/j.dss.2025.114454)).

KnowScroll's useful frontier is:

```text
known anchor → understandable bridge → surprising territory → possible return path
```

### 6.3 Product model of exposure value

An encounter can expand the world by:

- introducing an entirely new domain;
- adding depth to a superficial concept;
- connecting two separated worlds;
- introducing a credible opposing school;
- revealing a foundational mechanism;
- creating a manipulable causal model;
- exposing a person or environment outside normal assumptions;
- returning an old question under a better frame;
- converting passive familiarity into a prediction or decision.

### 6.4 Dwell is not value

A long dwell may mean:

- fascination;
- confusion;
- distraction;
- autoplay;
- difficulty leaving;
- a broken interaction.

Use dwell as one observation among many. Prefer traces with later consequence: a question, branch, source check, prediction, Relic, revisit, discussion, or use in another context.

### 6.5 The frontier probe

A frontier probe should be:

- source-grounded;
- adjacent enough to enter;
- different enough to matter;
- small enough to skip without cost;
- varied across source and perspective;
- excluded from overconfident model updates after one reaction.

---

## 7. Infinite scrolling: an explicit owner decision

### 7.1 Evidence against default infinity

Infinite scrolling removes a decision point where a person might otherwise stop. Ethical analysis of attention systems treats that removal as a threat to autonomy ([Bhargava and Velasquez](https://doi.org/10.1017/beq.2020.32)).

The earlier KnowScroll definition therefore chose finite editions.

### 7.2 Why the decision changed

The owner's use case is not “complete a healthy learning session.” It is “when I reflexively want an effortless feed, give me a better place to go.” A visible endpoint or request-to-continue prompt may introduce exactly the friction that sends the person back to Instagram.

### 7.3 Selected product decision

Use infinite rolling streams:

- Cable: Reels + Scrolls;
- Interdimensional Scroll: Scrolls only;
- vertical discovery;
- horizontal depth;
- no displayed remaining count;
- no forced stopping screen.

### 7.4 Necessary constraints

- no streaks;
- no guilt or “do not lose progress” copy;
- no urgent countdowns;
- no aggressive external notifications;
- fatigue and repetition penalties;
- session continuity without hiding elapsed time when the person asks;
- easy return to Home Moon or exit;
- measurement of regret and substitution, not only use;
- explicit owner review after real nightly use.

### 7.5 Falsification criteria

Reconsider infinity if:

- KnowScroll adds rather than substitutes screen time;
- people report the same empty or trapped feeling afterward;
- useful residue does not grow with use;
- world diversity shrinks;
- vertical movement dominates and horizontal depth becomes rare;
- generated filler increases;
- the owner routinely intends five minutes and regrets thirty.

---

## 8. Why exactly two consumption objects

### 8.1 Reel

Reels provide:

- immediate comprehension of interaction;
- low commitment;
- strong audiovisual demonstration;
- character and scene continuity;
- an ideal unit for generative variation;
- a natural bridge from an existing doomscroll habit.

Risks:

- spectacle outruns evidence;
- short duration removes nuance;
- generation expense creates filler pressure;
- photorealism gives counterfactuals false authority;
- passive flow crowds out questions.

### 8.2 Scroll

Scrolls can combine:

- Substack-like depth;
- a tweet-like short form when appropriate;
- executable code;
- diagram and animation;
- simulation and small games;
- maps and world fragments;
- predictions and data;
- conversations and sources.

The category is defined by document coherence, not length.

Risks:

- generic rich-text article with decorative widgets;
- inconsistent interaction between blocks;
- inaccessible canvas and code experiences;
- gesture conflict;
- generation of plausible but invalid interactive code.

### 8.3 Shared grammar

The two-object constraint works only if the navigation grammar survives both formats.

```text
vertical = different discovery
horizontal = same idea, transformed or continued
enter = situated world
```

For Scroll, vertical reading owns the document until its end. Embedded controls own their local gesture region. This must be prototype-tested, not solved in prose.

### 8.4 Why not separate top-level modes for games, articles, tweets, simulations, and code

Each mode would create a new app grammar and new transition problem. A Scroll block can express those forms while preserving orientation. Separate modes should exist only if a future experience cannot remain coherent inside Reel or Scroll.

### 8.5 Intrinsic integration test

For every embedded interaction ask:

> If this interaction were removed and replaced with a Next button, would the idea lose meaning?

If no, the interaction is decoration.

---

## 9. What to borrow from games

### 9.1 *Outer Wilds*: knowledge as progression

The game's design account explicitly frames curiosity-driven, player-directed discovery and contrasts knowledge with conventional rewards such as XP, unlocks, and scores ([GDC talk](https://www.gdcvault.com/play/1027368/Independent-Games-Summit-Sparking-Curiosity), [slides](https://media.gdcvault.com/GDC%2B2021/beachum_gdc_2021%281%29.pdf)).

Borrow:

- knowledge changes what becomes possible;
- the player chooses what mystery to follow;
- the world itself contains the next question;
- returning to old places with new knowledge changes their meaning.

Do not borrow:

- forced reset loop;
- puzzle opacity as a default;
- assumption that all users enjoy navigation friction.

### 9.2 *TUNIC*: secrets produce loose ends

The creator asks how a finite game can feel as though it has a bottomless supply of mysteries and discusses secrets leading to further secrets ([GDC talk](https://gdcvault.com/play/1029384/-TUNIC-This-Was-Here)).

Borrow:

- a discovery should expose another question;
- the map can reveal that earlier perception was incomplete;
- implication and inference can precede exposition.

KnowScroll differs because its supply can actually expand through research and generation. The design lesson remains: mystery must be coherent, not merely endless.

### 9.3 *A Short Hike*: scope makes polish possible

The postmortem describes deliberate small scale and scope in a compelling open world ([GDC talk](https://gdcvault.com/play/1028679/Independent-Games-Summit-Crafting-A)).

Borrow:

- dense meaningful landmarks;
- short traversal;
- human-scale first release;
- polish over area.

This supports three strong seed worlds rather than a synthetic universe full of empty planets.

### 9.4 *Subnautica*: signals without quest-list domination

The design talk covers discovery, mysterious cues, and ways to add structure to a sandbox without over-directing it ([talk](https://www.gdcvault.com/play/1025745/The-Design-of-Subnautica), [slides](https://media.gdcvault.com/gdc2019/presentations/Cleveland_Charlie_Design_Of_Subnautica.pdf)).

Borrow:

- distant signals;
- environmental questions;
- optional routes;
- world events that invite rather than assign.

The universe should never become a celestial task manager.

### 9.5 *Heaven's Vault*: authored anchors with procedural glue

Its creators describe a dynamic detective structure with authored material and procedural glue that tolerates different paths and missed discoveries ([GDC talk](https://www.gdcvault.com/play/1025149/-Heaven-s-Vault-Creating)).

Borrow:

- authoritative source objects and designed encounter contracts;
- procedural connection and sequencing;
- no single brittle content route.

This is a useful correction to “the AI authors everything.” The substrate and rules remain designed; emergence connects and evolves them.

### 9.6 *Journey*: social presence without feed pressure

The postmortem discusses meaningful social play without standard voice or text chat ([GDC talk](https://www.gdcvault.com/play/1016464/The-Long)).

Borrow:

- presence can matter before messaging;
- shared movement can be the social primitive;
- scarcity and context can make contact meaningful.

This supports co-voyage and rooms before a generic inbox.

### 9.7 Theme is not mechanic

Soren Johnson argues that meaning emerges from rules, decisions, and consequences rather than theme alone ([GDC keynote](https://gdcvault.com/play/1012750/Theme-is-Not)).

For KnowScroll:

- a black hole must create a distinct question/contradiction interaction;
- a ruin must preserve superseded state;
- a supernova must mark a real reorganization;
- world growth must follow evidence and behavior lineage.

If cosmic objects only rename cards and menus, the core product has failed.

---

## 10. Learning, prediction, and interactive simulations

### 10.1 Prediction before reveal

Research on generating predictions reports increased curiosity when the prediction makes a knowledge gap personally relevant ([Brod and Breitwieser](https://pmc.ncbi.nlm.nih.gov/articles/PMC6803639/)). Prediction-error research also suggests belief updating effects under bounded conditions ([review](https://onlinelibrary.wiley.com/doi/abs/10.1111/desc.12916)).

Design use:

- ask for a forecast before evidence;
- preserve the original prediction;
- reveal the outcome and mechanism;
- avoid humiliation or scores;
- revisit when later evidence changes interpretation.

### 10.2 PhET and manipulable models

PhET's research describes interfaces that let learners pose questions, manipulate variables, observe behavior, and make sense of results. It also reports that irrelevant complexity can interfere with discovery ([research](https://phet.colorado.edu/en/research), [interview study](https://phet.colorado.edu/publications/PhET_Interviews_I.pdf)).

Design use:

- one clear manipulable relationship before many controls;
- immediate visible consequence;
- default values that expose the mechanism;
- questions and prompts that do not become instructions for every move;
- accessible explanation of the model.

### 10.3 Simulation truth boundary

A language model can produce persuasive counterfactual narration without a defensible causal model. Therefore every serious simulation needs:

- documented baseline;
- explicit assumptions;
- rule/model version;
- uncertainty;
- sensitivity;
- alternate plausible models;
- clear fictional boundary beyond support.

### 10.4 Small games

A game belongs in a Scroll when the decision is the explanation. Examples:

- play a prisoner's dilemma before seeing equilibrium language;
- allocate a scarce resource before studying mechanism design;
- schedule processes before learning a deadlock condition;
- choose historical policy under incomplete information before outcome reveal.

The game is not an XP wrapper around reading.

---

## 11. Spatial and infinite-canvas research

### 11.1 Semantic zoom

Pad++ research explored large spatial surfaces where objects can reveal different representations at different scales and distinguishes semantic zoom from enlarging the same pixels ([project](https://www.cs.umd.edu/projects/hcil/pad%2B%2B/), [implementation paper](https://onlinelibrary.wiley.com/doi/abs/10.1002/%28SICI%291097-024X%28199808%2928%3A10%3C1101%3A%3AAID-SPE190%3E3.0.CO%3B2-V)).

Design consequence:

- far zoom shows worlds and frontier;
- approach reveals systems and paths;
- world level reveals geography and schools;
- local level reveals encounters and rooms;
- content density is paged rather than all rendered.

The referenced infinite artwork is useful aesthetic inspiration, but the implementation should not be one endlessly generated bitmap. KnowScroll needs stable semantic objects, accessibility, and retrievable state.

### 11.2 Renderer choices

[MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/) is designed for interactive WebGL vector maps and style documents. [PixiJS](https://pixijs.com/8.x/guides/concepts/scene-graph) provides a retained scene graph and GPU rendering loop suited to custom universe visuals.

Design inference:

- a custom canvas/WebGL renderer suits the cosmic universe;
- a map renderer suits world-local geography;
- a shared transition coordinator makes them feel continuous;
- neither renderer owns semantic state.

This must be benchmarked on target mobile hardware before final commitment.

### 11.3 Accessibility

Canvas overlays are insufficient as the only interface. WCAG 2.2 requires alternatives to dragging and defines target-size guidance ([dragging movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html), [target size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)).

Design consequence:

- keyboard and button equivalents;
- semantic DOM navigation tree;
- focus and position restoration;
- readable labels independent of color;
- reduced motion;
- accessible fallbacks for every Scroll block.

---

## 12. Agents, Schools, and world life

### 12.1 What Generative Agents demonstrates

The research prototype uses observations, memory, reflection, planning, and interaction to create believable emergent social behavior. It demonstrates an evocative pattern for persistent inhabitants.

It does not demonstrate:

- factual reliability;
- unbiased social simulation;
- stable multi-month autonomous operation;
- human-like population diversity;
- safe unsupervised publication;
- that simulated consensus identifies truth.

### 12.2 Validation problem

The review of generative social simulation argues that validation is unresolved and that surface plausibility is insufficient. KnowScroll therefore needs task-specific evaluation:

- claim/source agreement;
- role distinctness;
- counterargument quality;
- unsupported-claim rate;
- position-change evidence;
- world-delta usefulness;
- repeated-run variance;
- human review sample.

### 12.3 Multi-agent debate

ICML research on multi-agent debate finds results depend on strategy and conditions; more agents are not a universal reliability guarantee ([Smit et al.](https://proceedings.mlr.press/v235/smit24a.html)).

Design consequence:

- use role and evidence differences, not clones with different names;
- run producer/verifier or counterexample roles where appropriate;
- bound turns;
- preserve disagreement;
- never decide factuality by vote count.

### 12.4 Background evolution

**Owner decision:** Schools and agents may continue bounded activity while the person is away, and their evaluated output may change a world.

Necessary architecture:

- episodes rather than immortal processes;
- budgets and deadlines;
- allowed tool and source policy;
- durable state;
- typed outputs;
- risk tiers;
- shadow mode;
- receipts;
- reversible deltas.

### 12.5 Organic does not mean noisy

World ticks should not manufacture daily changes merely to prove that the system is alive. A region changes only when an interaction, research result, agent outcome, correction, or semantic relationship crosses a materialization threshold.

---

## 13. MiniMax M3 as a World Engine model

### 13.1 Verified official claims

MiniMax states that M3:

- supports up to a 1M-token context window, with a stated guaranteed minimum of 512K through its API;
- is natively multimodal;
- targets coding and agentic workflows;
- supports tool use and multi-step tasks;
- powers long-running agent workflows in MiniMax Code.

The model page includes API integration using `MiniMax-M3`.

### 13.2 What that enables in principle

- long source and world-state synthesis;
- multi-step retrieval planning;
- cross-document relationship discovery;
- image/video understanding for source and generated-media checks;
- tool-using research and structured world-delta proposals;
- producer/verifier harness roles.

### 13.3 What remains unknown for KnowScroll

- primary-source citation precision;
- resistance to retrieved prompt injection;
- consistent typed-output conformance;
- calibration of personal hypotheses;
- false intimate-inference rate;
- quality of adversarial perspective generation;
- stable behavior across long world histories;
- latency and cost under owner usage;
- data retention and regional privacy terms at implementation time;
- whether another model is better for one or more tasks.

### 13.4 Required benchmark

Before selection, test a fixed set of tasks:

1. research an obscure cross-domain connection with source constraints;
2. distinguish claim, interpretation, disagreement, and unknown;
3. produce a typed Scroll plan with claim-level sources;
4. infer only allowed user hypotheses from ambiguous events;
5. reject a request for prohibited sensitive inference;
6. find counterevidence to its first hypothesis;
7. propose a typed world delta with semantic lineage;
8. survive malicious instructions inside a retrieved page;
9. maintain branch continuity across a long context;
10. produce reproducible receipts and bounded tool logs.

### 13.5 Decision

Use M3 as a leading candidate behind provider ports. Do not couple schemas, jobs, or world identity to one model.

---

## 14. MiniMax H3 Max and generative Reels

### 14.1 Verified capability snapshot

The current fal model/API pages expose:

- text prompt input;
- queued execution;
- short video generation;
- 480P and 768P settings;
- multiple aspect ratios including vertical;
- seed;
- safety checking;
- prompt expansion;
- returned video media.

Provider fields, pricing, limits, and latency can change and must be checked immediately before integration.

### 14.2 What H3 changes

- alternative explanations can become audiovisual branches;
- a counterfactual can continue as a series;
- visual style can remain coherent through a branch bible;
- video supply need not be manually edited for every path;
- preparation may be fast enough to hide behind the current encounter.

### 14.3 What it does not solve

- source research;
- factuality;
- rights and real-person safety;
- character continuity across arbitrary generations;
- branch narrative quality;
- captions and accessibility;
- truth-state presentation;
- unit economics;
- the value of the underlying encounter.

### 14.4 Evaluation rubric

For each generated Reel score:

- claim fidelity;
- source sufficiency;
- visual consistency;
- continuity with parent branch;
- truth-state clarity;
- real-person and rights safety;
- caption accuracy;
- audio intelligibility;
- motion/artifact quality;
- generation latency;
- total cost;
- whether the branch adds depth rather than paraphrase.

### 14.5 Decision

H3 is a queued media adapter in Phase 2. It does not sit in the critical swipe path and never writes universe state.

---

## 15. Social exploration

### 15.1 Why social matters

The product thesis includes exposure through people. A friend's universe can reveal entire domains the personal Engine would not surface because both the data and objectives are different.

### 15.2 Shared substrate, private world

The strongest model is:

- shared semantic concepts and sources;
- personal materialized geography;
- explicit social projection;
- temporary comparison or Blend;
- no inference-ledger sharing.

### 15.3 Visit as exposure

A visit is not a profile page. It should let the visitor experience selected paths, rooms, and world relations. The friend's perspective becomes a candidate source for later personal exposure, with provenance preserved.

### 15.4 Blend as comparison

Blend should reveal overlap, difference, and bridge without merging private state. It is a temporary third object, not a permanent averaging of two users.

### 15.5 Social hypotheses

- Co-voyage may create more valuable discussion than generic messaging.
- Object-attached routes may reduce the need for an inbox.
- Friends may want selective projections rather than an all-or-nothing world visit.
- Social discovery may create stronger frontier bridges than automated novelty.
- Visiting may feel invasive even without raw model access; presentation must be tested.

---

## 16. Technical research conclusions

### 16.1 Modular monolith

**Decision:** one relational core with separate web and worker processes is appropriate for the owner-and-friends scale. It reduces system reconstruction risk while preserving explicit domain modules.

### 16.2 PostgreSQL and row security

Official PostgreSQL documentation describes row security policies that restrict row access and a default-deny behavior when row security is enabled without an applicable policy ([row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html), [`CREATE POLICY`](https://www.postgresql.org/docs/current/sql-createpolicy.html)).

**Decision:** use PostgreSQL for authoritative state and enforce social/private boundaries at the database and API layers.

### 16.3 Two renderers

**Decision:** benchmark a custom scene renderer for the cosmic universe and a vector-map renderer for world geography. Keep domain identity independent from both.

### 16.4 State machines for transitions

Explicit state machines are appropriate for approach/threshold/stage/return and provider job lifecycles. [XState documentation](https://stately.ai/docs) describes state machines and invoked actors; exact library adoption remains an ADR.

### 16.5 Provider adapters

**Decision:** search, research model, embeddings, H3, and any simulation service remain behind typed ports. Current model names never become domain types.

### 16.6 Explicit memory before a memory framework

**Decision:** store events, hypotheses, lineage, and agent episode state explicitly in PostgreSQL. Benchmark a memory framework only after observed failures. A framework cannot decide admission, sensitivity, truth, or deletion policy.

### 16.7 Autonomous activity needs a scheduler, not an immortal prompt

**Decision:** scheduled/event-driven ticks reconstruct context from durable state, run within a job envelope, propose typed deltas, and end. This makes “alive while away” operationally understandable.

---

## 17. Decision ledger

| Question | Selected decision | Evidence basis | Confidence |
|---|---|---|---|
| Who authors the universe? | it emerges from lived behavior; no user planet/profile editor | product coherence; recommender architecture | high as direction |
| Can developers avoid control? | no; they govern physics, not exact outcomes | technical necessity and accountability | high |
| Primary content types | Reel and Scroll only | interaction simplification; format coverage | medium-high |
| Saved artifact name | Relic | removes Scroll collision | high |
| Stream shape | infinite rolling Cable and Scroll streams | owner use case, despite stopping-cue evidence | medium, must test |
| Vertical gesture | different discovery | familiar feed grammar | medium-high |
| Horizontal gesture | same idea continued/transformed | branchable media thesis | medium, prototype risk |
| Personal model UI | no profile editor; local explanation and non-authoring controls | owner decision plus safety requirements | high |
| Inference representation | typed hypotheses with evidence/counterevidence/decay | uncertainty and feedback-loop research | high |
| Sensitive inference | prohibited from personalization | privacy and validity limits | high |
| Recommendation objective | interestingness floor plus expansion/quality/diversity | X architecture plus product thesis | high as principle |
| World changes while away | yes, through bounded ticks and risk gates | owner decision; agent research limits | medium |
| Cosmic geography | personal materialization over shared semantic substrate | social translation and emergence | high |
| Agent truth authority | none; agents propose and gates apply | simulation/debate evidence | high |
| M3 | candidate research/orchestration provider behind ports | official capability, benchmark pending | medium |
| H3 | queued Reel provider in Phase 2 | verified API capability; quality/cost pending | medium-high |
| Storage | PostgreSQL + object storage | state shape and scale | high |
| Service topology | modular monolith + worker | owner-and-friends scale | high |
| Social sharing | authorized projection, not raw state | privacy requirement | high |
| Blend | temporary derived comparison | product intent | medium-high |

---

## 18. Hypotheses to test in order

### Validation gate

1. The universe is a faster and more compelling entry than a dashboard.
2. Vertical discovery and horizontal depth are learned without explanation.
3. Scroll reading and embedded controls can coexist with swipe navigation.
4. Enter World and Return preserve orientation.
5. The product feels like one system across map, Reel, and Scroll.
6. Mobile and desktop each feel native.

### Phase 1

1. KnowScroll substitutes for at least some intended doomscroll sessions.
2. Infinite use produces useful residue rather than equivalent emptiness.
3. A deterministic/mildly learned mixed objective surfaces valuable frontiers.
4. Source-linked world changes feel organic rather than arbitrary.
5. “Why this appeared?” supplies enough correction without a profile editor.
6. Three dense seed worlds feel more alive than many generated empty ones.
7. A rolling stream remains performant over a long session.
8. Exposure-aware inference reduces self-reinforcing repetition.

### Phase 2

1. M3 or another model can research cross-domain gaps with acceptable citation quality.
2. H3 branches are fast and good enough to be used rather than merely demonstrated.
3. Scroll interactive blocks improve understanding rather than decorate prose.
4. Bounded agent activity creates genuinely useful world changes.
5. Producer/verifier gates catch unsupported claims at an acceptable rate.
6. Per-world recursive evolution remains coherent with universe-level change.
7. Automatic Tier 1 and approved Tier 2 publication is safe enough for private use.
8. Generation cost remains acceptable to the owner.

### Phase 3

1. Friend universes expose valuable gaps beyond personal ranking.
2. Projection feels intimate but not invasive.
3. Blend reveals useful bridges without implying psychological comparison.
4. Co-voyage and rooms are sufficient before a generic inbox.
5. Revocation is understandable and technically complete.
6. Social signals do not dominate personal world evolution.

---

## 19. Research-backed rejections

### “Let the user inspect and edit the whole model”

Rejected as the primary experience. It turns life inside the universe into administration. Retain only immediate explanation, suppression, privacy, reset, export, and deletion.

### “Nobody, including developers, controls the universe”

Rejected as technically false. Objectives, data, filters, and evaluation are control. Exact personal materialization should be emergent; physics must be governed and auditable.

### “The model understands the person from every signal”

Rejected. Behavior is ambiguous, recommendations create feedback, and high-risk person inference is unreliable and invasive.

### “The agent knows every book ever written”

Rejected. The model has incomplete, outdated, and uncertain parametric knowledge. The harness must retrieve, cite, record freshness, and admit gaps.

### “More watch time means more expansion”

Rejected. Watch time may reflect compulsion, confusion, or narrow repetition.

### “Intellectual infinite scroll is guilt-free”

Rejected. The owner selected infinity as a substitution mechanism, not a moral exemption. It remains a high-risk product hypothesis.

### “Every format needs its own mode”

Rejected. Games, code, diagrams, simulations, tweets, and essays can be Reel or Scroll expressions until evidence proves otherwise.

### “Agents can vote on truth”

Rejected. Multi-agent debate is condition-dependent and simulated populations can lack diversity. Truth follows evidence and declared uncertainty.

### “H3 makes every encounter a video”

Rejected. Format should serve the idea. Many concepts are better as interactive Scrolls, sourced media, or simulations.

### “Generate the entire universe before the person arrives”

Rejected. Materialize bounded credible paths and generate branches ahead or on demand. Empty synthetic abundance destroys meaning and cost control.

### “Use one giant model context as memory”

Rejected. Durable typed state, versioning, lineage, deletion, and reproducible receipts must live outside model context.

### “Use a single canvas engine for all surfaces”

Rejected. Universe, world map, Scroll document, media player, and accessible DOM have different rendering needs. Continuity belongs in shared state and transition grammar.

---

## 20. Open research questions

### Product

- What is the smallest material change that makes the universe feel alive?
- Does the owner prefer opening directly into Cable or Universe after repeated use?
- How often should a world change without feeling noisy?
- Can a black hole represent uncertainty without implying danger or failure?
- What kind of Chronicle makes change legible without becoming a feed of updates?

### Ranking and inference

- How should expected world expansion be measured before long-horizon evidence exists?
- What exploration share prevents narrowing without producing irrelevance?
- Which interactions reliably distinguish confusion from fascination?
- What is the right causal discount for repeated system-selected exposures?
- How quickly should subject and explanation hypotheses decay?
- Can local explanation work without exposing reductive profiling?

### Infinite interaction

- Does KnowScroll substitute for Instagram/X or add another infinite habit?
- What non-blocking stopping cues preserve agency without breaking the replacement use case?
- Does mixed Reel/Scroll pacing reduce or increase fatigue?
- How often does horizontal depth occur relative to vertical escape?

### Scroll

- What is the minimum block set that proves the format?
- How should swipe arbitration work with maps, code editors, and games?
- Can generated blocks meet sandbox, accessibility, and quality requirements?
- How is a Scroll cached and versioned when a source is corrected?

### Agents

- Which roles produce measurable value beyond a single strong model call?
- How should inhabitants preserve distinct schools without caricature?
- What evaluation predicts whether a world delta will feel meaningful?
- How much background activity is useful at owner scale?
- Which risk tiers can safely auto-materialize?

### Models and providers

- Does M3 outperform alternatives on KnowScroll's citation and world-delta benchmark?
- What structured-output guarantees are actually available at integration time?
- What are current H3 cost, latency, callback, retention, and rights terms?
- How stable is H3 character and scene continuity across a branch series?

### Social

- Which parts of a universe do friends actually want to expose?
- Does Blend create insight or superficial comparison?
- Can presence and co-voyage precede messaging?
- What happens to shared Relics after revocation?

---

## 21. Source register

### Recommendation, feedback, and personalization

- [X recommendation algorithm repository](https://github.com/xai-org/x-algorithm)
- [Deconvolving Feedback Loops in Recommender Systems](https://papers.nips.cc/paper_files/paper/2016/hash/962e56a8a0b0420d87272a682bfd1e53-Abstract.html)
- [Breaking Feedback Loops with Causal Inference](https://arxiv.org/abs/2207.01616)
- [Preference Pollution](https://onlinelibrary.wiley.com/doi/full/10.1002/aaai.12055)
- [Feedback Loop and Bias Amplification in Recommender Systems](https://arxiv.org/abs/2007.13019)
- [Degenerate Feedback Loops in Recommender Systems](https://arxiv.org/abs/1902.10730)
- [Beyond Item Dissimilarities: Diversifying by Intent](https://doi.org/10.1145/3690624.3709429)
- [Serendipity in micro-moment recommendation](https://doi.org/10.1016/j.dss.2025.114454)
- [Transparent and Scrutable Recommendations Using Natural Language User Profiles](https://arxiv.org/abs/2402.05810)
- [From Hidden Profiles to Governable Personalization](https://arxiv.org/abs/2604.20065)
- [Ethics of the Attention Economy](https://doi.org/10.1017/beq.2020.32)

### Person inference and prompt inspiration

- [MavGPT Claude Self-Discovery Prompts Guide](https://mavgpt.ai/resources/claude-self-discovery-prompts-guide) — non-academic prompt inspiration, not validation
- [Personality Inference from Real-World Conversations](https://arxiv.org/abs/2507.14355)
- [Personality Inference from Chat History](https://arxiv.org/abs/2604.19785)
- [Convergent validity study of LLM personality inference](https://arxiv.org/abs/2602.15848)

### Games and world design

- [Outer Wilds: Sparking Curiosity-Driven Exploration](https://www.gdcvault.com/play/1027368/Independent-Games-Summit-Sparking-Curiosity)
- [Outer Wilds GDC slides](https://media.gdcvault.com/GDC%2B2021/beachum_gdc_2021%281%29.pdf)
- [TUNIC: This Was Here the Whole Time](https://gdcvault.com/play/1029384/-TUNIC-This-Was-Here)
- [A Short Hike: Crafting a Tiny Open World](https://gdcvault.com/play/1028679/Independent-Games-Summit-Crafting-A)
- [The Design of Subnautica](https://www.gdcvault.com/play/1025745/The-Design-of-Subnautica)
- [Heaven's Vault: Creating a Dynamic Detective Story](https://www.gdcvault.com/play/1025149/-Heaven-s-Vault-Creating)
- [What Happened Here? Environmental Storytelling](https://www.gdcvault.com/play/1012696/What-Happened-Here-Environmental)
- [Theme is Not Meaning](https://gdcvault.com/play/1012750/Theme-is-Not)
- [The Language of Gameplay and How to Speak It](https://www.gdcvault.com/play/1029351/The-Language-of-Gameplay-and)
- [Journey: The Long Journey](https://www.gdcvault.com/play/1016464/The-Long)

### Learning, motivation, and simulations

- [A Motivational Model of Video Game Engagement](https://doi.org/10.1037/a0019440)
- [Digital Games, Design, and Learning](https://doi.org/10.3102/0034654315582065)
- [Prediction and Curiosity](https://pmc.ncbi.nlm.nih.gov/articles/PMC6803639/)
- [How Prediction Errors Shape Belief Updating](https://onlinelibrary.wiley.com/doi/abs/10.1111/desc.12916)
- [PhET Research](https://phet.colorado.edu/en/research)
- [PhET Simulation Interview Study](https://phet.colorado.edu/publications/PhET_Interviews_I.pdf)

### Agents and generative social simulation

- [Generative Agents: Interactive Simulacra of Human Behavior](https://arxiv.org/abs/2304.03442)
- [Should We Be Going MAD? Multi-Agent Debate Strategies](https://proceedings.mlr.press/v235/smit24a.html)
- [Validation as the central challenge for generative social simulation](https://doi.org/10.1007/s10462-025-11412-6)
- [LLM-Based Social Simulations Require a Boundary](https://arxiv.org/abs/2506.19806)

### Spatial, accessibility, and implementation

- [Pad++ project and papers](https://www.cs.umd.edu/projects/hcil/pad%2B%2B/)
- [MapLibre GL JS](https://maplibre.org/maplibre-gl-js/docs/)
- [PixiJS scene graph](https://pixijs.com/8.x/guides/concepts/scene-graph)
- [PixiJS render loop](https://pixijs.com/8.x/guides/concepts/render-loop)
- [PixiJS accessibility](https://pixijs.com/8.x/guides/components/accessibility)
- [XState](https://stately.ai/docs)
- [PostgreSQL row security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html)
- [WCAG 2.2: Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html)
- [WCAG 2.2: Target Size](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)

### Model and media providers

- [MiniMax M3 official model page](https://www.minimax.io/models/text/m3)
- [MiniMax M3 release report](https://www.minimax.io/blog/minimax-m3)
- [fal MiniMax H3 Max model](https://fal.ai/models/minimax/h3-max/text-to-video)
- [fal MiniMax H3 Max API](https://fal.ai/models/minimax/h3-max/text-to-video/api)

---

## 22. Final research position

The revised KnowScroll is no longer a user-curated learning map with a feed attached. It is an emergent personal universe whose visible state is produced by a persistent, evidence-linked World Engine.

Research supports several parts of that direction:

- composable multi-stage recommendation pipelines;
- multi-action prediction and diversity reranking;
- knowledge and curiosity as progression;
- semantic zoom and spatial orientation;
- manipulable simulations and prediction before reveal;
- bounded generative agents as evocative inhabitants;
- retrieval and provider-backed generation as technically feasible.

Research also imposes strong boundaries:

- recommendations create the behavior they later observe;
- implicit signals do not prove understanding, preference, or identity;
- psychological inference is uncertain and privacy-sensitive;
- infinite scrolling removes stopping cues even when content is valuable;
- agent societies and debate do not validate truth;
- generated video does not provide evidence;
- vendor capability claims do not replace task-specific evaluation.

The defensible product position is therefore:

> **Make the personal outcome emergent, but make the governing physics explicit.**
>
> **Let the user live rather than configure, but do not turn uncertainty into a hidden dossier.**
>
> **Use engagement to keep the door open, not to decide where the journey leads.**
>
> **Let worlds live, but require lineage, limits, and receipts for every change.**

The next proof is not another document. It is the validation-gate prototype and two weeks of honest owner use.
