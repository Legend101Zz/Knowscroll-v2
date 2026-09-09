---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. Uses the SDK surface in video-harness/06-SDK-CLI-KNOWSCROLL.md and the lanes and tiers in video-harness/04-FAST.md as they stand today; API names are those documents' proposals.
---

# Video Harness SDK integration: the Quartermaster

The video harness (working name Cutroom) is a separate project that produces media and verdicts. KnowScroll decides **what should exist, why, for whom, in which world, whether to retrieve or generate, whether to continue, vary or edit, what to make ahead of time, at what priority, by when**. The module that makes those decisions is the **Quartermaster**. It is the only importer of the SDK. This document is its design, including how it predicts demand early enough that a person rarely waits.

## 1. The boundary

```
KnowScroll owns                                    Harness owns
──────────────────────────────────────────────     ────────────────────────────────────────────
why a piece of content should exist (gap kind)     how to plan shots from beats
which world and person it is for                   keyframes, clips, narration, captions, assembly
retrieve vs edit vs generate                        which provider, which endpoint, which strategy
continue vs vary vs edit                           anchors, continuity, dependency repair
claims, sources, truth state, capsule              the witness and brief gates; verdict evidence
priority, deadline class, budget, pool, lane       the scheduler, queues, cancellation, fencing
publication and exposure                           playable manifests, render events, receipts
```

Nothing epistemic enters the harness except as opaque metadata plus the `ks:epistemic` gate KnowScroll registers and the harness runs at the right moment.

## 2. The Quartermaster's three horizons

```mermaid
flowchart TB
  subgraph H1["Horizon 1 · the next 60 seconds (per viewer)"]
    h1a["branch horizon from session state<br/>p(kind) per branch"]
    h1b["expected value per candidate<br/>p(use) × latency saved / cost"]
    h1c["warm on the fast lane<br/>session pool"]
  end
  subgraph H2["Horizon 2 · the next session (per person)"]
    h2a["visit probability per place<br/>recency · return rate · open questions · new artifacts · weekday"]
    h2b["inventory targets per place × form × gap kind"]
    h2c["production queue for the night<br/>quality lane · night pool"]
  end
  subgraph H3["Horizon 3 · the week (per universe and shared)"]
    h3a["coverage reserve: frontiers, bridges, challenges with no sourced counterpart"]
    h3b["seed and shared speculative pool<br/>background class"]
  end
  H1 --> SDK["Video Harness SDK"]
  H2 --> SDK
  H3 --> SDK
```

### Horizon 1: while the person watches

On every `serve.window` and `obs.branch_request`, inline:

1. Read the branch horizon (`06-…` §9) for the current item: e.g. oppose 0.45, deepen 0.30, example 0.15, counterfactual 0.10.
2. For each kind, look up readiness: is there an eligible branch (T0)? an edit-only path from existing footage (T1)? or does it need generation (T2)?
3. Compute expected value `EV = p(kind) · latency_saved(tier) / cost(tier)` and call `project.warm({candidates, pool: 'session:<id>', expiresAt: '+5m'})` for candidates above the pool's EV line, with `needBy: '+20s'` and `maxUsd` from D-014.
4. On the next vertical move, `project.cancel({tag: 'branch:*'})` except the branch the person took; on a horizontal move, promote that branch (the harness dedupes and promotes a speculative job to interactive).

Prefetch depth follows `04-FAST.md` §2.1: `D ≥ ⌈T_gen / T_watch⌉`; on the fast lane that is one or two items ahead per viewer. The session pool caps this at a per-session dollar amount so that a fast swiper cannot spend the day's budget by lunchtime.

### Horizon 2: before the next session

Nightly (inside the Steward's allocation, but computed by code):

```
p_visit(place) = σ( a·recency(place) + b·return_rate_30d(place) + c·open_questions(place)
                   + d·new_artifacts_since_last_visit(place) + e·weekday_pattern + f·steward_priority )
```

with coefficients from the policy table, calibrated monthly against actual visits. For the top-M places by `p_visit` (M = 6 bench) the Quartermaster sets **inventory targets**:

| Target | Bench |
|---|---|
| eligible reels per top place | ≥ 3 |
| eligible scrolls per top place | ≥ 2 |
| continuation branches ready for the place's hot branch chains (last 7 days) | ≥ 1 per chain |
| challenge item per place with a kept claim | ≥ 1 |
| frontier item per sighting the Steward probed | ≥ 1 |

Shortfalls become briefs with `gap_kind`, ranked by `p_visit × shortfall × (1 − inventory_share)` and produced on the quality lane in the night pool as `run('reel.standard', …, {priority: 'background'})`. A place with lots of cheap inventory is *deprioritized* by the `(1 − inventory_share)` term: the coverage reserve.

### Horizon 3: the week

A weekly pass keeps a **coverage reserve**: at least one sourced item for every sighting with `reason ∈ {probe, room, friend}`, one challenge for every kept claim with a `contradicts` relation in the substrate, and the seed grid replenished. This runs at `background` priority under the seed cap (D-014's $40 for the library; a separate weekly cap thereafter).

## 3. What produces a brief

| Gap kind | Source | Priority class (harness) | Lane | Pool |
|---|---|---|---|---|
| `continuation` unmet | `obs.branch_request` with nothing ready | interactive | fast | session |
| `continuation` likely | branch horizon | speculative | fast | session |
| `depth`, `challenge`, `frontier`, `revisit` shortage | horizon-2 targets | background | quality | night |
| `room_artifact` | a gated `both_sides_scroll` that would benefit from motion (the Steward decides, ≤ 1 per night) | background | quality | room |
| `probe` | Steward or person | background | quality | night |
| `seed` | coverage reserve | background | quality | seed |
| `repair` | a correction invalidated one shot | deadline | repair | night |
| `edit` (shorter, recap, recaption after correction) | Composer or gates | deadline | T1 edit-only | session or night |

A brief is never opened without a gap. The Quartermaster's decision per gap is a fixed order: **T0 retrieve** (an eligible item satisfies the gap) → **T1 edit** (the harness can satisfy it from existing footage with no model calls) → **T2 fast generation** (interactive or speculative, fast lane) → **T3 quality generation** (night). `project.estimate()` is free and is called first; `cannotMeet` at admission is what lets the Composer show an honest preparing state instead of a stall.

## 4. The brief

The `EncounterBrief` of the Sept 8 video doc, with the fields this engine adds:

```ts
type Brief = {
  id: string; user_id: string; scope: Scope; epoch: number;
  gap_kind: GapKind; cause: string[];                     // event ids: the branch request, the forecast, the probe
  question: string; intent_act: IntentAct;               // what opportunity the encounter should create
  place_id: string; concept_ids: string[];               // which world it belongs to
  claims: { id: string; role: string }[]; sources: string[]; truth_state: TruthState;
  capsule_id?: string;                                    // for continuations: the sealed capsule
  relation_to_previous?: 'continue'|'deepen'|'explain_differently'|'example'|'oppose'|'consequence'|'character'|'counterfactual';
  form: 'reel'|'scroll';                                  // scroll briefs go to the research runner, not the harness
  deadline_class: 'interactive'|'deadline'|'speculative'|'background';
  lane: 'fast'|'quality'|'repair'; pool: string; tier: 'T1'|'T2'|'T3';
  budget_usd: number; priority: number;
  policy_version: string; rights: object;
};
```

The mapping to the SDK is the table in `06-SDK-CLI-KNOWSCROLL.md` §5.3; the Quartermaster writes `narration.script` with `claimRefs` per sentence from the brief's claims (D-008's auditable mapping), passes `meta.knowscroll.*`, sets `scope` labels (`user:`, `epoch:`), and registers `ks:epistemic`.

## 5. Continue, vary, edit: how each maps

| Person's or engine's intent | Harness operation | Tier | Notes |
|---|---|---|---|
| continue this reel | new Cut ref in the same project; `anchorIn` from the previous accepted take's anchor; `relation_to_previous: continue` | T2 | the capsule seals what the continuation must preserve |
| alternative explanation / oppose / example / counterfactual | new ref, same project, different beats; capsule carries the question and the claims; counterfactual carries its truth state | T2 | opposition must carry sourced counter-claims; otherwise it is not opened |
| series | project per root; each episode a ref with `anchorIn`; produced on the quality lane at night | T3 | reference-to-video only where a character must persist (D-018 cost) |
| shorter / recap / recaption / retime | ops on the Cut, no generation | T1 | seconds |
| correction hit one shot | `regenerate` that shot; dependency closure repaired; recaption | repair | the old render is withdrawn at once; the corrected one replaces it with a correction card |
| edit an existing reel (Steward or room asks for a clearer diagram shot) | `sessions.start` with an instruction and a spend cap | T2 | headless; the result still passes gates |

## 6. Events back, and publication

The Quartermaster mirrors every SDK event into the Ledger as `sdk.*` with the brief id in `cause`. The ones that change engine state:

| SDK event | Engine effect |
|---|---|
| `warm.ready` | readiness `playable`; the Composer may serve the branch on request |
| `render.playable` | readiness `playable`; in-product notification if the person is waiting |
| `gate.verdict` | verdict row; `ks:epistemic` outcome decides `accept`, `accept_with_label`, `regenerate`, `reject` |
| `render.complete` | KnowScroll's publication gates run (`14-…` §3); on pass, readiness `eligible` |
| `job.failed`, `job.expired`, `job.quarantined` | brief marked; a `supply.gap` if the gap remains; cost recorded |
| `budget.metered`, `budget.refused` | budget ledger; a refusal writes a `QUESTIONS.md` line under D-014 |

**Exposure is recorded only on actual playback**, never on `playable`. A prepared branch nobody watched is inventory, not evidence.

## 7. Cancellation, epochs, and late results

- A vertical swipe cancels the session pool's other branches by tag; queued jobs die, running jobs are cancelled where the provider allows, late results are quarantined by the harness unless reusable, in which case they enter the cache as speculative supply with their scope labels.
- A privacy reset calls `project.invalidate({scope: 'epoch:<old>'})` for every project of the person; late results cannot attach.
- The Quartermaster never retries a provider-ambiguous submission blindly; it reads the harness's reconciliation (`submission_unknown`) before opening another brief for the same gap.

## 8. The session-start burst

The single most effective latency trick, because sessions are predictable: on `obs.session.start`, the Quartermaster reads `p_visit` for the top 2 places and their hot branch chains and warms **one** continuation per chain on the fast lane from the session pool. Most sessions begin where the last one ended; the first horizontal swipe is then T0 or T1.

## 9. Supply must not steer the person

Three guards, all in code:

- the `(1 − inventory_share)` term in horizon-2 ranking (coverage reserve);
- the Composer's calibration is over the person's mass, not over inventory counts, and a shortage produces a `supply.gap`, never a substitution from a place with surplus;
- the corpus monitor "supply-driven exposure" (`14-…` §8) alarms when exposure follows inventory.

A provider outage produces `supply.gap` rows and an honest chart; it produces no change in accounts.

## 10. Cost accounting

The Quartermaster reserves before it spends: `budget.reserved` on brief creation against the pool, `budget.metered` on completion; `pnpm cost` totals the harness's ledger. Pools and caps (bench, under D-014):

| Pool | Cap | Who fills it |
|---|---|---|
| session | $0.80 per session, $3 per day | fast-lane warms and interactive branches |
| night | $2.00 per night | horizon-2 briefs, repairs, probes |
| room | inside the night pool, ≤ $0.50 | artifacts the Steward chose to animate |
| seed | $40 total (D-014), then $5 per week | coverage reserve |

A reservation that would breach a cap returns `budget.refused`, and the gap stays a gap. Quality is never silently lowered to fit a cap (D-014's rule).

## 11. Sequence: one session, end to end

```mermaid
sequenceDiagram
  participant P as Person
  participant CO as Composer
  participant Q as Quartermaster
  participant SDK as Video Harness SDK
  participant L as Ledger
  P->>CO: session start
  CO->>L: obs.session.start
  L-->>Q: wake (fifo)
  Q->>SDK: warm(top-2 places' hot continuations, pool: session)
  P->>CO: watches reel R · horizon oppose .45 deepen .30 example .15
  CO->>L: serve.window
  L-->>Q: wake
  Q->>SDK: estimate(oppose T2) → 25 s ok · warm([oppose T2, deepen T2, example T1])
  SDK-->>L: warm.ready(example) at +3 s (edit-only)
  SDK-->>L: render.playable(oppose) at +24 s
  P->>CO: horizontal: oppose
  CO->>CO: readiness playable → serve first segment
  CO->>L: serve.branch {tier: T2} · obs.played on actual playback
  Q->>SDK: cancel(tag: 'branch:deepen')
  Note over Q,SDK: night: p_visit ranks places · 3 briefs on the quality lane · receipts by morning
```
