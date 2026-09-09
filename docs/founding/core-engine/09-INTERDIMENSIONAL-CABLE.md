---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. The Cable is a surface over the Composer; nothing here adds a second recommendation system.
---

# Interdimensional Cable: the global surface and how it touches the universe

The README says the Cable is the zero-effort replacement for opening a feed, and that the Interdimensional Scroll "is not a separate recommendation system". This document takes that literally: the Cable is the Composer (`08-…`) run at **universe scope** with both forms allowed, and every other stream is the same pipeline with a different scope or form filter. What makes the Cable *interdimensional* is a guaranteed share of items from outside the person's universe, each labelled with where it came from.

## 1. One pipeline, four scopes

| Stream | Scope | Forms | Family quotas that differ |
|---|---|---|---|
| **Interdimensional Cable** | universe | reel + scroll | frontier ≥ 1 per window; social allowed; sky sample on |
| **Interdimensional Scroll** | universe | scroll only | same, minus reels |
| **World Cable** | one place (and its subtree) | reel + scroll | deepen and room families dominate; frontier becomes "the edge of this place" (sightings of this place only); calibration is within the place |
| **Blend Cable** | a blend | reel + scroll | families `from_friend`, `bridge_between_us`, `both_open` added (`13-…`) |

The scope changes what the families draw from and how calibration is computed. Nothing else changes: the same gates, the same utility, the same receipt.

## 2. Channels: how origin is made visible

Every served item carries a **channel** derived from its family, so the person always sees where a thing came from (Law 13) without a percentage. Channels are the Cable's way of saying "this is from another dimension":

| Channel label (client may reword) | Family | What it tells the person |
|---|---|---|
| your worlds | continue, deepen | inside a place you have |
| next door | bridge | one step from something you did |
| another dimension | frontier (sightings, sky, probes) | outside your universe on purpose |
| the argument | challenge | credible opposition to something you marked |
| from the rooms | room | the world's own work |
| through a friend | social | a friend's discovery, visit, or blend |
| you left this | revisit | a dormant or newly relevant place |
| just in | timely | a fresh source on a place you have |
| a first door | seed | cold start, no history yet |

The channel is part of the receipt and of the card's origin line ("Technology ↳ Collective behaviour ↳ this encounter", as in the Living Observatory prototype).

## 3. Where candidates come from

```mermaid
flowchart LR
  subgraph EXIST["Existing inventory"]
    E1["seed library<br/>reviewed, offline-generated"]
    E2["previously generated reels and scrolls<br/>that passed gates"]
    E3["sourced Scrolls<br/>research-built, no video"]
    E4["room artifacts<br/>both-sides scrolls, findings"]
    E5["friends' shared items<br/>Phase 3"]
  end
  subgraph AHEAD["Made ahead of demand"]
    A1["night quality-lane production<br/>for forecast places"]
    A2["fast-lane warms<br/>for the current branch horizon"]
  end
  EXIST --> INV[("Inventory · readiness = eligible")]
  AHEAD --> INV
  INV --> COMP["Composer at universe scope"]
  SKY[("Substrate: the sky")] -->|frontier family, concept-level| COMP
  COMP --> WIN["window of 8"]
```

Two rules govern the mix of existing and generated content:

1. **The Cable serves only what is ready and eligible.** Generation never happens *because* the Cable needs an item. If a family has no eligible candidate the slot goes to another family and a `supply.gap` is recorded for the Quartermaster.
2. **Generated and retrieved items compete on the same terms.** `created_by_kind` is a hydration field for the receipt, not a ranking term. A generated reel is not preferred because it cost money, and a sourced Scroll is not penalized because it has no video. The quality vector (`14-…`) is what separates them.

The **sky** is the exception to "ready and eligible": the frontier family may surface a *concept* that has no encounter yet, as a sighting card ("something unfamiliar: a place with a name and a reason, nothing to watch yet"). Tapping it is a probe request (`obs.branch_request` of kind `probe`), which is a voluntary mark and a demand signal. This is how a person can reach beyond the inventory without the system pretending it has content it does not.

## 4. How watching changes the universe

The chain, for one vertical item watched and left:

```
obs.visible → obs.played(18 s)  →  episode e opens on the item's root
                                 →  exposure credited to encounter_concept rows (0.5 base weight)
                                 →  session_state.recent and fatigue updated
                                 →  family posterior: no mark yet (neutral)
obs.skip after 18 s (done)       →  episode continues; no negative
next item, unrelated             →  vertical route recorded (weak)
second unrelated item            →  episode e closes with weight 0.5 per credited concept
```

That is all. No place changes from watching. A concept that is watched ten times without a mark has ten episodes of weight 0.5, mass ≈ 5, and `voluntary = 0`: it never anchors. The chart may show it as a sighting if it is a neighbour of something anchored; otherwise it is invisible history. This is the README's Law 4 as arithmetic.

With a mark (branch, keep, ask, enter), the episode's weight rises to 2–7, the concept moves toward the `anchored` line, and the Cartographer's watch line may fire (`07-…`).

## 5. Requesting a continuation or an alternative

A horizontal request is the strongest thing a person can do in the Cable:

- It is a **mark** of kind `branch`, credited to the branch's primary concept when the branch is served.
- It updates the **branch horizon** immediately (`06-…` §9), which changes what the Quartermaster warms next.
- It creates a **route** from the current concept to the branch's concept.
- If unmet, it is `served: false` demand, which the Quartermaster ranks above all speculative work (`15-…` §3).
- It bypasses ranking: the resolver serves the exact branch, a labelled sourced substitute, or an honest preparing state (`08-…` §8).

"Continue this reel" and "give me an alternative" differ only in `kind` (`continue` vs `explain_differently | oppose | example | counterfactual`). A counterfactual branch carries the truth state `counterfactual` in its capsule and the Composer's risk term keeps the branch from being confused with a documented one in later windows.

## 6. Introducing the outside on purpose

The Cable's frontier share is the mechanism that keeps a universe from closing on itself. It is deliberately not "random":

| Source of outside items | Share of the frontier slot (bench) | Why |
|---|---|---|
| sightings adjacent to anchored places | 50% | bridgeable novelty |
| probes the Steward proposed and research fulfilled | 20% | the engine's own curiosity, accountable in the chronicle |
| room artifacts that opened a route | 10% | the world's work |
| sky sample: substrate concepts by degree, no relation to the chart | 15% | true outside |
| friends' discoveries (Phase 3) | 5% | other people's blind spots |

Plus the 5% uniformly random window swap from `08-…` §6. Every outside item's exposure is logged with `family = frontier` so that later marks on it can be attributed to deliberate introduction rather than to inference.

## 7. Rolling windows and prefetch

- The client asks for the next window when 2 items remain in the current one. Windows are immutable once served; a re-request returns the same window.
- The Composer returns descriptors (id, form, channel, origin line, truth shape, duration, manifest url if playable). Media is fetched around the active item only.
- **Prefetch depth** for generated items follows the video harness's rule (`04-FAST.md` §2.1): the fast lane keeps 1–2 items ahead per viewer for branches; vertical items come from ready inventory, which the Quartermaster keeps stocked so that the median window needs no generation at all.
- If the next window would contain a generated item that is `preparing`, the Composer substitutes a ready item and logs the substitution; it never shows a spinner in a vertical slot.

## 8. The rest card

Every 10 encounters (Q5's default) the Cable inserts a rest card ("That's a good place to stop.") as a non-blocking item with no media. It is recorded as `serve.rest`; skipping it is not a negative; staying on it and leaving is recorded as `obs.session.end` with `reason: rest`. It is the only item in the stream that is not a Reel or a Scroll, and it is rendered by the stream shell, not by a consumption renderer, so the `Reel | Scroll` law holds.

## 9. What the Cable is not allowed to do

- Show an item because it is likely to hold attention (viability is a floor, not a score).
- Fill a slot with generated filler because nothing else was ready.
- Reshuffle a served window.
- Serve a `preparing` branch as if it were an item.
- Hide the channel.
- Count a prefetched, offscreen, or muted-background play as exposure.
