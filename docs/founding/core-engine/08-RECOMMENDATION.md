---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Weights and quotas are a versioned policy table, not code constants; all bench values here are starting points for replay.
---

# Recommendation: what appears next, and why it is not an engagement feed

The Composer answers one question in under 60 ms with no model call: *given this person's state and this inventory, which eight items go in the next window, and with what probabilities?* It borrows the staged shape of X's candidate pipeline (source → hydrate → filter → score → select → record) and Instagram Explore's multi-stage ranking, and it rejects their objective. Its objective is a slate that maximizes expected **marks** (voluntary acts) under hard constraints of eligibility, diversity, exploration, quality, and repetition, with engagement as a floor.

## 1. The objective, stated so it can be computed

- **Immediate outcome (a mark):** within the episode the item starts, the person does any of: branch, keep, ask, enter world, leave a thought, make a prediction, tap "useful", share.
- **Delayed outcome (a return):** within 7 days the person voluntarily returns to the item's place, or uses a bridge the item opened.
- **Engagement floor (viability):** the estimated probability that the item is *not fast-skipped* must exceed 0.35 (0.20 for frontier items). Below the floor the item is not shown, however high its other terms. Above it, engagement contributes nothing further.

Watch time, swipe count, and session length appear nowhere in the objective. They are recorded for exposure accounting and for the anti-metrics dashboard.

## 2. The pipeline

```mermaid
flowchart LR
  subgraph S["1. Sources (candidate families)"]
    f1["continue"]
    f2["deepen"]
    f3["bridge"]
    f4["frontier"]
    f5["revisit"]
    f6["challenge"]
    f7["room"]
    f8["social"]
    f9["timely"]
    f10["seed"]
  end
  S --> H["2. Hydrate<br/>readiness · concepts · claims · quality · fingerprints · truth state · form · intent act"]
  H --> G["3. Gates<br/>eligibility · unseen or revisit-eligible · not muted · not near-duplicate · form · risk tier · quality floor · viability floor"]
  G --> SC["4. Score<br/>transparent utility with logged terms"]
  SC --> SEL["5. Select the slate<br/>quotas · calibration · exploration floor · MMR with fingerprint kernel"]
  SEL --> SV["6. Serve<br/>window of 8 descriptors + cursor"]
  SV --> RC["7. Record<br/>serve.window receipt: families, probabilities, exclusions, terms"]
  X["explicit branch request"] --> BR["branch resolver"] --> SV
```

Each family is a separate function that returns up to K candidates with a within-family sampling probability. Families run in parallel; one family failing degrades the window rather than the request.

## 3. Candidate families

| Family | Draws from | Purpose | Within-family probability |
|---|---|---|---|
| **continue** | the current branch chain and series; ready branches of the last 3 items | keep a thread going | by branch horizon `p(kind)` |
| **deepen** | ready encounters on `narrower_than` children of the current place's anchor | depth in the current region | proportional to child mass + 1 |
| **bridge** | ready encounters on 1–2 hop typed substrate neighbours of anchored concepts (`analogous_in`, `applies_to`, `prerequisite_for`) | the familiar to the adjacent | by neighbourhood distance and route count |
| **frontier** | sightings; substrate concepts with 0 exposure sampled by degree; editorial seeds beyond the current universe | intentional introduction of the outside | uniform over sightings, then 20% "sky" sample |
| **revisit** | dormant and long-term places on a spaced schedule; places with *new* evidence or artifacts since the last visit | rediscovery; newly relevant | by time since last visit matched to schedule |
| **challenge** | encounters presenting claims with a `contradicts` relation to claims the person marked or kept; opposing schools | credible opposition | by the strength of the contradicted mark |
| **room** | gated artifacts from rooms the person funded, whose question they kept, or in a place they anchor | the world's own work | by room funding and artifact freshness |
| **social** | friend-shared items; friends' public discoveries; blend bridges (Phase 3) | discovery through others | by friendship policy |
| **timely** | source-freshness events attached to an anchored place | a live world | by freshness |
| **seed** | the editorial door set | cold start and blank regions | uniform within the door grid |

**What "introduced from outside" means operationally:** the frontier family is the only one allowed to propose concepts with no route to the person's chart, and it has a guaranteed share (§6). Everything else is within two hops of something the person did.

## 4. Hydration and gates

Hydration attaches readiness, concept credits, claims and their evidence families, the quality vector (`14-…`), fingerprints, truth state, form (reel or scroll), intent act, and duration. Gates are hard and logged with reason codes:

- eligibility: `publication.state = published`, rights OK, epoch current, not withdrawn, risk tier permits automatic display;
- not seen by this person, unless the family is `revisit` and the revisit schedule allows it;
- not muted (person, source, concept);
- fingerprint distance to everything served in 30 days above the repetition line, on all three fingerprints (semantic, template, argument);
- form allowed in this stream (the Interdimensional Scroll admits Scrolls only);
- quality floor and viability floor.

A gated-out item records `excluded_by`, so "Why this appeared" can also answer "why not that".

## 5. Scoring: a transparent utility

```
u(item) = fit · expansion · quality · viability_ok
        + continuity
        − repetition − fatigue − risk
```

| Term | Range | Computed from | Meaning |
|---|---|---|---|
| **fit** | 0–1 | *target-conditioned retrieval*: the decayed weights of this person's episodes whose concepts are within 1 hop of the item's primary concept (the SIM idea: retrieve the relevant history for this candidate, do not average the whole person), plus a session-recency boost | "this connects to things they actually did" |
| **expansion** | 0.1–1.2 | substrate distance from the nearest anchored concept: 0 hops 0.3, 1 hop 1.0, 2 hops 0.8, further 0.1 (frontier family exempt); +0.2 if the item's intent act is under-served in `fatigue.act` | "this is new but bridgeable, and it is a different kind of thinking" |
| **quality** | 0.5–1 | the quality vector after the floor (`14-…` §4) | sources, verdicts, editorial calibration |
| **viability_ok** | 0/1 | the engagement floor | not fast-skipped, probably |
| **continuity** | 0–0.3 | continues the branch stack; answers a kept question; is the next in a series the person followed | |
| **repetition** | 0–0.6 | fingerprint similarity to the last 30 days served, with a steep curve near the line | "the same argument in a different coat" |
| **fatigue** | 0–0.4 | session counts per place and per form | |
| **risk** | 0–0.5 | disputed claim without a counterview available; modelled outcome with weak assumptions; truth-state mismatch with the stream's policy | |

Weights live in `policy_version`; every term is stored per candidate in the receipt (`candidate_score.utility_terms` exists already). No term is learned at first. When there is enough logged data (thousands of served windows with outcomes), a learned model may replace **fit** and **viability** only, and must be evaluated off-policy with the logged propensities before it serves.

## 6. Selecting the slate

A window is eight items. Selection is greedy maximal marginal relevance with the fingerprint kernel, subject to quotas and a calibration target:

| Constraint | Bench value |
|---|---|
| frontier | ≥ 1 per window |
| revisit or challenge | ≥ 1 per 2 windows |
| same place | ≤ 2 per window, never adjacent |
| form balance (Cable) | ≥ 1 Scroll per window; ≥ 3 Reels per window |
| intent acts | no act more than 3 times in a window |
| calibration | the place distribution over the last 5 windows tracks the person's mass distribution (Steck's calibration), with a **15% exploration floor** reserved for frontier, bridge, and revisit |
| exploration randomization | 5% of windows swap one slot for a uniformly random eligible frontier item (logged as such) |

**Family mixture** is chosen by Thompson sampling: each (scope, family) has a Beta posterior over "the served item produced a mark", decayed weekly. A family's share in a window is its sampled rate, clipped to the quotas. The delayed outcome (a return within 7 days) updates the posterior late; an early proxy (a keep or a branch within the episode) updates it immediately with a smaller weight, in the spirit of Spotify's impatient bandits. All of this is logged: the family probability, the within-family probability, and the slot's conditional probability given previous slots, so off-policy estimation is possible later (the Sept 8 review's requirement).

Explicit navigation (a branch request, entering a place, opening a room) bypasses the slate entirely and is logged under a different policy context.

## 7. Cold start: a person we know nothing about

Day one is not a planet. It is a set of doors.

- The **seed door grid** is editorial: 4 domains × 4 kinds of thinking (mechanism, history, model, argument) = 16 doors, each a reviewed encounter with a branch horizon. The owner's D-016 worlds are one instance; a new person gets the general grid.
- The first window is 8 doors chosen by Thompson sampling with all posteriors at the prior, plus the calibration target set to uniform.
- The first voluntary act (a branch, a keep, an ask) creates the first **trace** and the first sightings around its concept; the chart stays blank until the first place is viable (three episodes, two days). "Blank is honest."
- Language-model priors from text are used only if the person **writes** something (an Ask), and only as a calibration-gated prior on family weights, never as a place. The 2026 bandit literature is clear that uncalibrated LLM priors hurt as often as they help.
- No onboarding questionnaire, no topic picker (README Law 1).

## 8. Explicit requests: the branch resolver

```mermaid
sequenceDiagram
  participant P as Person
  participant C as Composer
  participant I as Inventory
  participant Q as Quartermaster
  P->>C: horizontal request: oppose(current)
  C->>I: exact ready branch for (capsule, kind)?
  alt ready (T0)
    I-->>C: encounter, manifest
    C-->>P: serve · record serve.branch {tier: T0}
  else semantically equivalent ready
    I-->>C: a sourced encounter on the same question with kind oppose
    C-->>P: serve with the label "a sourced alternative" · record {tier: T0, substituted: true}
  else nothing ready
    C->>Q: branch.unmet {capsule, kind, needBy: +20 s}
    Q-->>C: estimate: T2 in ~25 s | cannotMeet
    C-->>P: honest preparing state + one sourced alternative offered · record {tier: T2 or none}
    Q-->>C: sdk.render.playable → C notifies the client in-product
  end
```

An unmet request is a `mark` of kind `branch` with `served: false`. It is the strongest demand signal the Quartermaster has (`15-…` §3).

## 9. What the receipt records

For every window: policy version, session state hash, the candidate set per family with within-family probabilities, the family probabilities, the slot-conditional probabilities, every gate exclusion with a reason, every scored term for every candidate, the quotas that bound, and the exploration swap if any. For every explicit request: the tier, substitution, and the estimate. This is what "Why this appeared" reads (the immediate cause chain, never a percentage), what off-policy evaluation reads later, and what the replay check re-derives.

## 10. What the Composer feeds upward

- Every served item's exposure and marks go to the Accounts (through the Ledger).
- Family posteriors update from marks and returns.
- Unmet branch requests and quota shortfalls ("no frontier item was eligible in place P") go to the Quartermaster as `supply.gap`.
- Nothing goes to the Steward directly; it reads the digest.

## 11. What was rejected

- A learned engagement ranker on day one: no data, wrong objective.
- A generative recommender (semantic-ID sequence model): the *hierarchical code* idea is kept in `concept.code`; the trained decoder is not, for lack of data and because generation-from-ID would hide the reasons the receipt needs.
- Per-item bandits: too sparse. Bandits over families is the right granularity for five people.
- Predicting fifteen engagement heads (X's Phoenix): the heads we care about are marks and returns, and they are computed from logs, not predicted, until there is enough data to predict them honestly.
