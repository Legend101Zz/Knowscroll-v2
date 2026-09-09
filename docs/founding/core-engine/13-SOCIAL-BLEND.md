---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Phase 3 scope (D-003, D-017); the tables are designed on day one, the behaviour ships with Phase 3.
---

# Social and Blend: discovering through others without confusing their interest with yours

Friends are how a universe meets things its own engine would never propose. The engine must therefore treat social discovery as a **first-class context**, distinct from a person's own exploration, so that "I explored this because my friend showed me" is recorded as exactly that, and can become "I am interested in this" only through the person's own later acts.

## 1. The two-context rule

Every event carries `context.origin` (`04-…` §2). The Accounts module routes by it:

| Origin | Written to | Effect on the chart |
|---|---|---|
| `own` | Attention Accounts (`attention_account`, `episode`, `mark`) | normal |
| `visit`, `shared_item`, `blend` | the **social ledger** (`social_account`, with `via_user_id`) | none directly |
| `room` (a shared room) | Accounts only for the person's own marks; social ledger for exposure to a friend's thoughts | none directly |

**Conversion** from social to own happens in exactly two ways:

1. **Own-context return.** The person, in their own universe (not visiting, not in a blend), performs a voluntary act on the concept ≥ 4 hours after the social exposure. That act is an ordinary mark; the episode is flagged `converted_from_social: via <friend>`, which the chart's lineage keeps ("you first met this through Rina").
2. **Explicit keep or ask during the visit.** A keep or ask while visiting creates a **sighting** in the person's own chart flagged `via_friend`, and a social mark. It is not attention mass. The sighting behaves like any other sighting: it disappears after 30 days without exposure and becomes a place only through the person's own marks.

Nothing else converts. Watching a friend's Cable for an hour produces social exposure rows and no change to the visitor's chart. This is the causal-disentanglement literature's conclusion (social influence is a confounder to be modelled, not removed) turned into a routing rule.

## 2. A visit

A visit is a read of a **projection**: an immutable snapshot of the friend's chart and inventory restricted to what their visibility policy shares (places marked shareable, published encounters in them, public room artifacts, kept things marked shareable). The projection contains no accounts, hypotheses, events, private rooms, private thoughts, sightings, dormant or archived places, or the friend's Steward memory. It is computed by the Projector from tables marked shareable; the drift rule fails the build if it touches anything else (`03-…` §7).

Inside the visit the visitor can: pan the friend's universe; enter shared places; watch the friend's **selected** Cable (the Composer at the friend's universe scope, restricted to the projection, with the visitor's own gates for "seen" and "muted"); read public room artifacts; keep; ask; propose a co-voyage; propose a Blend.

What the friend's engine sees of the visit: a `social.visit.started` and `social.visit.ended` event with counts (items seen, kept) if the friend's policy allows visit receipts; nothing else. The friend's accounts are untouched by a visitor's watching. A friend's kept item during a visit is not a mark for the owner.

## 3. Friends as a candidate source in one's own Cable

The `social` family draws from: items a friend explicitly shared with the person; the friend's public discoveries (encounters the friend kept and marked shareable), and blend bridges. It has its own Thompson posterior like every family. Its exposures are logged with `origin: shared_item` so that marks on them are social marks until converted. In the person's Cable a social item's channel reads "through a friend".

## 4. Blend

A Blend is a **temporary third projection** computed from two (or up to five) immutable projections. It is deterministic, over shared substrate anchors:

```
overlap        concepts anchored (as places) in both projections
complement_A   concepts anchored in A, not in B, within 2 substrate hops of something in B (bridgeable for B)
complement_B   symmetric
bridges        substrate paths of length ≤ 2 between an A-only anchor and a B-only anchor, typed
disagreements  claims on which A's and B's kept positions or predictions differ
both_open      questions kept by both (or holes in both) on overlapping concepts
```

```mermaid
flowchart LR
  PA[("A's projection")] --> BL["Blend computation<br/>deterministic over substrate anchors"]
  PB[("B's projection")] --> BL
  BL --> O["overlap"]
  BL --> CA["complement for A"]
  BL --> CB["complement for B"]
  BL --> BR["bridges"]
  BL --> DG["disagreements"]
  BL --> BO["both open"]
  O & CA & CB & BR & DG & BO --> BC["Blend Cable<br/>Composer at scope = blend"]
  BC --> V["both people watch · request · keep"]
  V -->|origin: blend| SL[("each person's social ledger")]
  V -->|shared relics| BR2[("blend-owned artifacts")]
```

The Blend Cable adds families: `from_friend` (a complement item, served with the label "from Rina's Compilers planet"), `bridge_between_us` (an encounter on a bridge concept, or, if none exists, a sighting card), `both_open` (a both-sides artifact or a room invitation), `disagreement` (the two positions side by side). It balances fairness: alternate whose complement is drawn, as Spotify's Blend balances two tastes, but with bridges and disagreement added, which a playlist has no notion of.

## 5. Requests inside a Blend

A branch request or a probe inside a Blend produces content **owned by the Blend**: a `brief` with `scope: blend`, paid from a blend pool both people's budgets contribute to equally, producing an encounter whose `origin_place_kind = blend` and a shared relic if kept. Each person's social ledger records the exposure; each person's own model updates only by the two-context rule. When the Blend ends, the shared relics remain with whoever kept them, with lineage; the Blend Cable's projection is deleted; future access is revoked for both.

## 6. Co-voyage and shared rooms

A co-voyage is a live visit where both people move through one person's universe together; it is the visit model with a shared session cursor, and every observation is origin-tagged per person. A shared room (`11-…` §10) is the only social object with a life of its own; its residents see both members' thoughts and neither member's engine state.

## 7. Revocation

Revocation (unfriend, end blend, change policy) invalidates projection tokens immediately, removes the friend's items from the person's candidate sources, deletes blend state, and schedules derived-cache cleanup. Social ledger rows on the revoking side are retained (they are the person's own history of what they met); the other party's projection is gone. A kept item from a revoked source keeps its copy with lineage, as the README requires.

## 8. Privacy invariants, as tests

- A visitor's session can reach no row of `attention_account`, `episode`, `mark`, `user_hypothesis`, `event`, `steward_*`, or private `room*` belonging to the owner (extends journey S-21).
- No social-origin event ever appears in an `episode` that contributes to `mass`.
- A Blend's computed state contains only concept ids, place ids marked shareable, and public artifact ids.
- Resident context in a shared room never includes a `StewardDigest` or an account row.

## 9. What social discovery changes in the model, honestly

The two-context rule means social discovery is *slower* to change a person's chart than their own wandering: a friend can put a sighting in your sky, but only you can make it a place. That is the intended asymmetry. The chronicle keeps the lineage, so the story "Rina's universe exposed a continent I had never thought to search for, and three weeks later it was mine" is a true sentence assembled from a `via_friend` sighting, an own-context return, and a birth delta with a cause chain.
