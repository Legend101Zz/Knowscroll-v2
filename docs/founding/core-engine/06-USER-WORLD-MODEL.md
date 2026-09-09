---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Every number is a bench value to calibrate against replayed histories before it becomes a rule.
---

# The user and world model: what is measured, what is inferred, what is never concluded

The existing documents were right that a person must not be reduced to an "interest score", and right that hypotheses must carry evidence, counterevidence, and decay. What they lacked was the layer beneath: the arithmetic that turns a stream of events into numbers the Composer and Cartographer can use without a model call. This document defines that layer (the **Attention Accounts**), the session layer above it, the personal concept graph, and the hypothesis layer on top, and it states plainly what each layer may conclude.

## 1. The stack

```mermaid
flowchart BT
  E["Ledger: obs.* events with exposure, origin, cause"] --> EP["Episodes<br/>cluster of events around one root encounter"]
  EP --> M["Marks<br/>voluntary acts inside episodes"]
  EP --> AA["Attention Accounts<br/>per concept: tallies, mass, viability, state"]
  M --> AA
  E --> R["Routes<br/>actual navigation edges between concepts"]
  AA --> G["Personal concept graph<br/>accounts as nodes · routes and substrate relations as edges"]
  R --> G
  G --> CH["Chart<br/>places derived by the Cartographer"]
  AA --> H["Hypotheses<br/>typed, evidence-linked, decaying, permitted uses"]
  E --> S["Session state<br/>short-term: branch stack, recent, fatigue, horizon"]
```

| Layer | Deterministic? | Decays? | May conclude | May not conclude |
|---|---|---|---|---|
| Episodes and marks | yes | no (they are facts) | "this happened, in this context, caused by that" | anything |
| Attention Accounts | yes | mass decays; counts do not | "this concept has this much recent, voluntary, independent attention" | why, or what it means |
| Routes | yes | no | "the person went from here to there this many times" | that the concepts are related in reality |
| Personal concept graph | yes | inherits | "these accounts and routes form this structure" | that the structure is understood |
| Session state | yes | discarded at session end (kept for 7 days for replay) | "right now they keep choosing mechanisms" | that this is durable |
| Hypotheses | rules propose; the Steward proposes; the reducer validates | yes, by policy | "probably; here is the evidence and the alternative explanation" | identity, diagnosis, mastery, belief |

## 2. Exposure: what counts as "seen"

An `obs.played` event carries the visible interval in milliseconds and whether audio was on. The Accounts module turns it into exposure only when:

- the item was **visible** for ≥ 3 s (reel) or the reader scrolled past ≥ 20% of a Scroll's height; and
- the client was foregrounded; and
- the item was not prefetched-but-offscreen (the client never emits `obs.played` for those; the server rejects `played` without a preceding `visible`).

Exposure per episode is capped at the item's duration (replays add a `replay` count, not exposure seconds). A `skip` is recorded with the visible interval; a skip after < 3 s is a `fast_skip` and is a weak negative; a skip after ≥ 50% of the item is not a negative at all, it is a "done".

The **selection receipt** that put the item on screen is joined to the exposure. `exposure_share` on the account is the fraction of the concept's episodes that began with a system-offered item rather than a person-navigated one. It is stored for humility and shown in "Why this appeared"; it is not used as a causal discount (the Sept 8 review was right that a guessed discount does not recover a clean preference).

## 3. Episodes: the unit of evidence

Ten actions around one reel must not count as ten discoveries. An **episode** is:

- opened by the first exposure to a root encounter in a session;
- extended by every event on that encounter, its branches, and its "enter world" destination;
- closed by two vertical moves to unrelated items, a scope change to another place, session end, or 30 minutes.

Episode weight, per concept it touches (credit is proportional to `encounter_concept.weight`):

| Component | Value | Condition |
|---|---|---|
| base | 0.5 | exposure threshold met |
| voluntary | +1.5 per distinct mark kind, max 3 kinds | branch, keep, ask, enter, thought, prediction, useful, share |
| return | +2.0 | this episode began ≥ 4 h after the previous episode on this concept **and** contains a voluntary mark |
| social | ×0.0 to the attention account, +1 to the social account | `origin ∈ {visit, shared_item, blend}` — see `13-…` |
| negative | separate tally | fast_skip, correction, mute; never subtracted from mass, always visible to gates |

Maximum weight per episode is therefore 7.0. Watching alone, however long, contributes 0.5. This ratio is the single most important number in the engine: it is what makes "what the person did" outweigh "what the system showed them".

## 4. The account and its mass

For each (user, concept) the account holds the counts from `05-…` §4 and one derived scalar:

```
mass(t) = Σ_episodes  weight_e · 2^( −(t − closed_at_e) / H )        with H = 21 days
```

Mass is stored with `mass_at` and rescaled lazily on read (`mass · 2^(−Δ/H)`), so the hourly sweep only needs to touch accounts near a state line. Counts (`episodes`, `days_active`, `marks`, `returns`, `source_families`) never decay: history is kept; salience fades.

**Viability** is the tuple the Cartographer uses instead of mass:

```
viability(concept) = {
  episodes,                       // distinct evidence episodes
  days_active,                    // distinct calendar days with a voluntary mark
  span_days,                      // last_mark_day − first_mark_day
  voluntary,                      // count of marks
  returns,                        // separated voluntary returns
  source_families,                // distinct evidence families across marked encounters
  social_share,                   // social_marks / (marks + social_marks)
  exposure_share,                 // system-offered fraction (for humility only)
  negatives                       // { fast_skips, corrections, mutes }
}
```

Nothing in viability can be raised by the system showing more of the concept: `episodes` rises with exposure, but every structural gate in `07-…` requires `voluntary`, `days_active`, `returns`, and `source_families`, which require the person to act, on different days, on different sources.

## 5. State lines

An account's `state` is derived from viability and mass by thresholds with hysteresis. These are the lines the Cartographer watches. Bench values:

| State | Enter when | Leave when |
|---|---|---|
| `seen` | any exposure | — |
| `sighted` | the concept is a 1–2 hop substrate neighbour of an `anchored` concept **or** a room or friend proposed it, and it has 0 voluntary marks | it gains a voluntary mark → `seen`+ evaluation |
| `anchored` (planet-viable) | `episodes ≥ 3`, `days_active ≥ 2`, `voluntary ≥ 2`, `source_families ≥ 2`, `social_share < 0.5`, `mass ≥ 4.0` | `mass < 1.0` for 30 days → `dormant` |
| `dormant` | as above | a voluntary mark → `anchored` again (rediscovery event); or 120 more days → `archived` |
| `archived` | dormant 120 days | a voluntary mark → `anchored` with `rediscovered` flag; archived places leave the default chart view but keep their identity and history |

The asymmetry is deliberate: it takes at least two days and two independent sources to anchor, and a single voluntary act to come back. Entry is slow; return is instant.

**Burst versus long-term.** A concept with `days_active ≥ 3` and `span_days ≥ 14` is `long_term`. A concept with high mass but `span_days ≤ 2` is a `burst`. The Composer treats bursts as current direction (continuations) and long-term as calibration targets (revisits). The Cartographer requires `span_days ≥ 2` for a planet and `≥ 7` for a system.

## 6. Routes: the personal graph's edges

Every navigation writes a route:

| Route kind | When |
|---|---|
| `branch` | a horizontal request from an encounter about A to a branch whose primary concept is B |
| `vertical` | two consecutive items about A then B (weak; counted, never used alone) |
| `enter` | Enter World from an item about A into a place anchored on B |
| `bridge_used` | the person took an offered bridge candidate from A to B and marked it |
| `blend_bridge` | a route taken inside a Blend (origin recorded) |

Routes plus substrate relations form the **personal concept graph**: nodes are accounts, edges are routes (behavioural, weighted by count and recency) and substrate relations (semantic, typed). The Cartographer keeps the two edge layers separate (Mucha's multilayer idea) so that "they navigated between these" never becomes "these are related".

## 7. Concept credit: how an event finds its concepts

- **Encounter events** credit `encounter_concept` rows by weight (primary 1.0, secondary 0.5, mentioned 0.2).
- **Branch requests** credit the branch's primary concept when the branch is served, not when requested; a request whose branch is never served credits nothing but is kept as a `mark` of kind `branch` with `served: false` (it still shows intent, and the Quartermaster treats it as unmet demand).
- **Enter world / select place** credits the place's primary anchor.
- **Ask** is matched to concepts by embedding nearest-neighbour over the substrate with a confidence threshold; above it, the mark credits the concept; below it, the ask creates a `question` node in the personal graph with no concept, which the Steward may later resolve into a research request.
- **Thoughts in a room** credit the room's anchor concept.
- **Social-origin events** credit the social account only.

## 8. Session state: the short-term model

Rewritten inline on every event, discarded at session end (retained 7 days for replay):

```ts
type SessionState = {
  scope: { kind: 'universe'|'place'|'room'|'blend'; id?: string };
  branch_stack: { encounter_id: string; kind: BranchKind }[];      // where "back" goes
  recent: { concept_id: string; at: string; weight: number }[];     // last 20 credits
  fatigue: { place: Record<string, number>; form: Record<'reel'|'scroll', number>; act: Record<IntentAct, number> };
  horizon: Record<BranchKind, number>;                              // p(next request is this kind), §9
  window_no: number;
  marks_this_session: number;
};
```

`fatigue.act` counts the *kind of thinking* recently served (`expose, connect, compare, predict, manipulate, reflect, revise` — the existing `encounter_intent.primary_act` vocabulary) so the Composer can calibrate across kinds, not only topics.

## 9. The branch horizon

The horizon is the probability that the person's next horizontal request on the current item will be each branch kind. It is what the Quartermaster hands to the SDK's `warm()` as `probability`. It is computed deterministically:

```
p(kind) ∝ prior(kind | encounter.kind, truth_state)          // editorial table
        × (1 + 0.5 · session_rate(kind))                       // this session's requests of that kind
        × (1 + 0.3 · account_rate(kind, primary_concept))      // this person's history on this concept
        × availability(kind)                                   // 0 if the branch kind is impossible for this item
```

normalized over kinds, with a floor of 0.05 for any available kind. Availability is known from the capsule (a fictional branch cannot "oppose" with sources; a Scroll with an embedded model can "manipulate"). The horizon is also the client's branch rail order.

## 10. Hypotheses: the interpretive layer

The D-004 contract stands: kind, statement, confidence, sensitivity, evidence, counterevidence, causal discount, decay policy, policy version; restricted kinds never rank; prohibited kinds are never written. Two refinements:

1. **Rules propose from accounts, not from raw events.** The Phase 1 rules in D-004 ("a place is born when three encounters anchor to one concept cluster") become viability lines in §5. Hypotheses of kind `direction`, `affinity`, `familiarity`, `open_question`, `disconnection` are proposed by rules that read viability, with the evidence ids being the episodes and marks.
2. **The Steward proposes hypotheses that rules cannot see**, for example "the kept question in Room Q and the returns to P share a premise". It must cite episode and artifact ids as evidence and state an alternative explanation; the reducer rejects a proposal without both. Its `permitted_uses` default to `['steward.context', 'chronicle.wording']`; only a rule-proposed hypothesis may carry `composer.family_prior`, and only for the `direction` kind.

Hypotheses decay by their policy (a `direction` hypothesis has a 7-day half-life; `open_question` does not decay while the question is kept). "Why this appeared" shows the immediate cause chain from the Ledger, never a hypothesis's confidence as a percentage.

## 11. What the model never sees

The Steward and the residents receive **digests** computed from accounts and episodes, never the raw event stream, and never the following: device or app-usage data, anything a friend did in their own universe, a person's private room thoughts if the resident belongs to a shared room, or any hypothesis marked `restricted` unless its `permitted_uses` includes the reader. The digest generator is code, and its output schema is the whole surface a model can see of a person.

## 12. Worked example: one week

Day 1: the person watches a seed reel on robotic perception (exposure, 0.5), branches to "deeper mechanism" (mark: branch, +1.5), keeps it (mark: keep, +1.5). One episode, weight 3.5, concept `tech.robotics.perception` primary (1.0) and `tech.ml.vision` secondary (0.5). Accounts: perception mass 3.5, vision 1.75. State: both `seen`; perception has `episodes 1, days 1, voluntary 2, families 1`. Not anchored.

Day 3: returns via the Cable to a different reel about vision (a different source), watches, enters the Technology place, and asks "how do robots know where they are?" — an ask matched to `tech.robotics.localization` (a new concept, `seen`) and credited to perception as secondary. Episode weight 0.5 + 1.5 (enter) + 1.5 (ask) + 2.0 (return) = 5.5. Perception now: episodes 2, days 2, voluntary 4, returns 1, families 2. Mass ≈ 3.5·2^(−2/21) + 5.5·0.5 ≈ 3.3 + 2.75 = 6.05. Still needs `episodes ≥ 3`.

Day 4: a room artifact on localization passes gates and is served as a Scroll; the person reads 60% and leaves a thought. Episode weight 0.5 + 1.5 = 2.0 on localization; perception gets 0.5 as secondary. Perception: episodes 3, days 3, voluntary 5, returns 1, families 3, mass ≈ 8. **Anchored.** The Cartographer will now evaluate whether `tech.robotics.perception` deserves to be a region inside the Technology planet or, with `tech.ml.vision` also approaching viability, whether Technology is about to have two viable children (`07-…`).

At no point did anything conclude that the person "likes robotics". The chart will show a place because the person came back on three days, chose four times, and read from three independent sources.
