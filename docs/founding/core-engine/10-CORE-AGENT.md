---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. The Steward's tool schemas are proposals. Budgets cite D-011 and D-014 and do not change them.
---

# The core agent: the Steward and its harness

Should KnowScroll have a central language-model agent? Yes: **one per universe, called the Steward**, persistent in identity and memory, never persistent in execution, with a small read surface and a typed write surface. This document is its full design: what it is for, what it remembers, what wakes it, what it sees when it wakes, what it can do, how it is kept honest, and what it costs.

## 1. Why an agent at all, and why only one

Everything in `06-…`, `07-…`, `08-…` runs without a model. What those layers cannot do:

- notice that three kept questions in different places share a premise;
- decide which of forty possible research episodes is worth $0.15 tonight;
- decide that a sighting deserves a probe before the person has ever touched it;
- write one honest sentence about why a place changed;
- judge that a numerically valid split is semantically empty (delegated to the Cartographer's model call, but the Steward can endorse or object);
- allocate a night's budget between rooms that are arguing, research that is pending, and reels that a forecast says will be wanted.

These are judgments about meaning and priority. They are exactly the jobs a language model does well and rules do badly. They are also rare (a handful a day), tolerant of latency (minutes), and cheap if the context is compiled well. That profile is an **ambient agent** (event-driven, background, surfaces to the person only through cards) with a **heartbeat** (periodic "anything need attention?", silent if not) and **sleep-time compute** (a nightly digest that prepares state before the person returns).

Why only one: a second agent would need to coordinate with the first through the same log the first already reads. Rooms have their own agents because rooms are separate worlds with separate questions; the universe has one steward because it is one world.

## 2. Persistent in what sense

| Property | Headlong's agent | The Steward |
|---|---|---|
| identity | one, continuous | one per universe, continuous |
| execution | a loop that never stops, backing off when idle | no loop; woken by events, a backing-off heartbeat, and the night clock |
| trajectory | append-only DAG of jsonl, fork and merge | the same shape, per universe, in the media volume |
| context | a projection of the whole trajectory at decaying resolution | a projection of the trajectory **plus** pinned memory blocks **plus** a code-generated digest of structured state |
| tools | Bash | a fixed read set over engine state and a fixed set of typed proposals |
| input | every message lands in one stream | only event classes it subscribed to, debounced, as a digest |
| output | anything a shell can do | typed proposals the reducer validates |
| cost | $1–2 per hour | cents per day, bounded by a cap |
| privacy | "assume anything you tell it is shared" | reads only the digest schema for its own universe |

The Steward "keeps thinking independently" in the only sense that matters for the product: it has a continuous memory of what it has noticed and planned, and it acts without being asked. It does not burn tokens in silence.

## 3. Memory: three tiers, each with a different owner

```mermaid
flowchart TB
  subgraph T1["Tier 1 · structured state (the engine's tables)"]
    s1["Accounts · Chart · Inventory · Rooms · Substrate · Chronicle"]
  end
  subgraph T2["Tier 2 · memory blocks (pinned, small, self-edited)"]
    b1["universe_summary ≤ 1200 chars"]
    b2["open_questions ≤ 800"]
    b3["recent_changes ≤ 800 · code-owned"]
    b4["my_open_plans ≤ 800"]
    b5["calibration ≤ 600 · code-owned"]
    b6["budget ≤ 200 · code-owned"]
  end
  subgraph T3["Tier 3 · journal (append-only trajectory)"]
    j1["wake · digest · tool calls · proposals · memory edits · sleep"]
    j2["tiered projection: last 40 steps verbatim, older summarized, index for retrieval"]
  end
  T1 -->|queried by tools, never memorized| TURN["one turn"]
  T2 -->|always in context| TURN
  T3 -->|projection in context| TURN
  TURN -->|edits| T2
  TURN -->|appends| T3
```

The division of labour:

- **What happened lives in Tier 1.** The Steward never "remembers" that a place formed; it asks. This is what stops its memory from drifting away from the truth: the database is always right and the Steward's notes are always notes.
- **What it thinks lives in Tier 2.** Six blocks, each with a max size. Three are **code-owned** (`recent_changes`, `calibration`, `budget`) and regenerated from Tier 1 before every turn; the model cannot edit them. Three are **model-owned** (`universe_summary`, `open_questions`, `my_open_plans`) and edited by the model through a `note_to_self` tool, with the edit logged. This is Letta's self-editing core memory with a hard boundary around the facts.
- **What it did lives in Tier 3.** The journal is never rewritten. Its projection for context is Headlong's tiered compaction: the last 40 steps verbatim, the previous 200 as one-line summaries, everything older as a dated index of proposals and outcomes the model can retrieve by id.

What is compressed: the journal's projection, by code, at wake time. What is never compressed: the journal file, the Ledger, the memory blocks (they are small by construction).

## 4. What wakes it

| Wake source | Mode | Debounce | Examples |
|---|---|---|---|
| `account.line_crossed` for `anchored`, `dormant`, `rediscovered` | coalesce | 90 s | a place is about to form; a place came back |
| `structure.proposal` pending a second evaluation | fifo | — | endorse or object |
| `room.artifact.created` that passed gates | coalesce | 5 min | consider an invitation; consider a research follow-up |
| `research.completed` for a request it made | fifo | — | read the result; decide next |
| `steward.receipt` (outcome of an earlier proposal) | coalesce | until next wake | calibration |
| `obs.ask` with world scope ("what is my universe becoming?") | fifo | — | interactive path, §8 |
| `obs.correction` (wrong connection, less like this) | fifo | — | record; adjust `open_questions`; propose suppression scope |
| `supply.gap` repeated ≥ 3 times for one place | coalesce | 1 h | propose research or production priority |
| heartbeat | watchdog | 30 min → ×2 → 24 h | "anything need attention?" |
| `clock.night` | fifo | — | the night session |

A wake is admitted only if the **digest delta** (a code-computed score of how much changed since the last wake: new marks, pending proposals, new artifacts, receipts) exceeds a threshold, or a FIFO item is present. A heartbeat with nothing new returns `STEWARD_OK` after reading a 300-token digest, costs almost nothing, and doubles the next interval.

## 5. What it sees: the compiled context

Every turn's context is assembled by code in this order, within a 12k-token budget:

1. **System prompt:** its role, the product laws it must not break, the list of proposal kinds and their schemas, and the sentence "you are not the person and you do not speak to them; cards are written for them by the Scribe from your drafts".
2. **Memory blocks:** all six.
3. **Digest since last wake** (code-generated, schema below).
4. **Receipts:** outcomes of its proposals resolved since last wake.
5. **Journal projection.**

```ts
type StewardDigest = {
  since: string; until: string;
  sessions: { count: number; total_min: number };
  marks: { kind: string; concept: string; place?: string; count: number }[];   // aggregated, never raw events
  line_crossings: { concept: string; line: string }[];
  pending_structure: { id: string; kind: string; target: string; viability: object; evaluations: number }[];
  committed_deltas: { id: string; type: string; place: string; causal_class: string }[];
  room_news: { room: string; ladder: string; artifacts: { id: string; kind: string; gate: string }[]; funded: number }[];
  research_done: { id: string; question: string; claims_added: number; families: number }[];
  supply: { gaps: { place: string; family: string; count: number }[]; ready_by_place: Record<string, number> };
  social: { visits: number; blends: number; via_friend_sightings: number };   // counts only
  budget: { day_cap: number; spent: number; night_cap: number };
  receipts: { proposal: string; outcome: string; detail: object }[];
};
```

The digest is the entire surface through which a model sees a person. It contains no raw text the person wrote (an Ask is summarized as a concept match), no device data, nothing from a friend's universe, and no hypothesis marked `restricted` unless `permitted_uses` includes `steward.context`.

## 6. What it can do: tools

**Read tools** (pure, over Tier 1, results truncated to schema):

`read_accounts(scope, window_days)`, `read_chart(scope)`, `read_substrate_neighbourhood(concept, hops ≤ 2)`, `read_room(room_id)`, `read_chronicle(since)`, `read_readiness(place)`, `read_budget()`, `search_substrate(text) → concepts`, `read_journal(id | query)`.

**Proposal tools** (each emits one typed `steward.proposal.<kind>` event):

| Tool | Payload | Reducer validation | Effect if accepted |
|---|---|---|---|
| `propose_research` | question, scope concept ids, gap kind, budget ≤ $0.15, why (one sentence) | concepts exist; budget within the night allocation; ≤ 3 per night | `research.requested` |
| `propose_probe` | sighting or concept, why | concept exists; place has < 5 sightings | research → a sighting with `reason: probe` |
| `endorse_structure` / `object_structure` | proposal id, reason | proposal pending; reason non-empty | counts as one separated evaluation; an objection forces the Cartographer's model call to see it |
| `propose_room_open` | question, place, evidence ids | ≥ 2 marks on the question; place has < 3 active rooms | `room.opened` |
| `set_room_priority` | room id, share | shares sum ≤ 1 over funded rooms | night allocation weight |
| `allocate_night` | shares for rooms / research / production | sums to ≤ night cap | the night session's budget split |
| `draft_invitation` | artifact or delta id, two sentences | the target passed gates; ≤ 1 per day | the Scribe polishes and the client shows one card |
| `propose_hypothesis` | D-004 fields with evidence and counter-evidence ids and an alternative explanation | ids exist; kind permitted; sensitivity ≠ prohibited | `hypothesis.proposed` with `permitted_uses ⊆ {steward.context, chronicle.wording}` |
| `note_to_self` | block name, new content | block is model-owned; size ≤ max | memory block version++ |

There is no tool that writes a place, ranks an item, publishes, spends outside the allocation, or messages the person. ≤ 6 tool steps per turn; ≤ 12 in the night session.

## 7. The night session, step by step

```mermaid
flowchart TB
  N0["clock.night 03:00"] --> N1["code: build the day digest<br/>recompute code-owned blocks"]
  N1 --> N2["turn 1: read digest and receipts<br/>edit universe_summary and open_questions"]
  N2 --> N3["turn 2: pending structure proposals<br/>endorse or object with reasons"]
  N3 --> N4["turn 3: allocate the night<br/>rooms · research · production shares within the cap"]
  N4 --> N5["turn 4: propose ≤ 3 research episodes and ≤ 1 probe<br/>with one-sentence reasons"]
  N5 --> N6["turn 5: draft ≤ 3 chronicle sentences and ≤ 1 invitation<br/>only for gated artifacts and committed deltas"]
  N6 --> N7["code: run the allocation<br/>rooms' night episodes · research runner · Quartermaster quality-lane briefs"]
  N7 --> N8["code: outcomes become receipts for tomorrow<br/>sleep; heartbeat resets to its backed-off interval"]
```

Turns 1–5 are one job with journaled steps; a crash resumes at the step. The whole night for one universe is bounded by D-011's $0.50 for the Steward's own calls, separate from the room and production pools it allocates (`17-…`). If the day's digest is empty (no sessions, no artifacts, nothing pending) the night session is a single code step that writes "quiet night" to the journal and calls no model.

## 8. The interactive path: Ask

"Ask" is a person typing a question. It must feel instant, so it does not run a Steward turn. It runs a **highspeed** model call with a compiled context of: the memory blocks, the current scope (place, item, room), kept things in scope, and the substrate neighbourhood of the matched concept. The answer is served with sources where it makes claims, labelled by truth shape, and written to the Steward's journal as an `ask` step so the next real turn knows it happened. The only proposal Ask may emit is `note_to_self`. If the question is about the universe itself ("why did Technology change?") the answer is read from the chronicle and the delta's reason, not composed.

## 9. Keeping it honest: the calibration loop

Every proposal gets an outcome, computed by code, written to `steward_proposal.outcome` and shown in the `calibration` block:

| Proposal | Outcome measured | Window |
|---|---|---|
| probe | did the resulting sighting get a voluntary mark? | 14 days |
| research | did a resulting encounter get served, and did it get a mark? | 14 days |
| endorse_structure | did the place stay live 30 days later? | 30 days |
| draft_invitation | was the card opened; did it lead to a mark? | 7 days |
| propose_room_open | did the person return to the room? | 14 days |
| propose_hypothesis | was it later contradicted by a correction? | 30 days |

The block reads like "probes: 3 of 7 marked; research: 5 of 6 served, 2 marked; invitations: 1 of 2 opened". The model sees its own hit rate every turn. A Steward whose probes are never marked is told so, and the reducer lowers its probe allowance (a policy rule, not the model's choice).

## 10. Failure modes and their guards

| Failure | Guard |
|---|---|
| it flatters the person's current direction (sycophancy toward the digest) | it cannot rank; its research proposals are capped and 1 of 3 must be a `challenge` or `frontier` gap kind |
| it invents evidence | every proposal cites ids the reducer checks exist; a bad id rejects the proposal and charges the budget |
| memory drift | code-owned blocks are regenerated; model-owned blocks have max sizes; the journal is append-only |
| runaway cost | per-turn step caps; per-day cap; backoff; empty-digest short circuit |
| privacy leakage | the digest schema is the only input; residents of shared rooms never see it |
| it becomes the orchestrator | it has no tool that calls a module; modules react to its events through the same subscriptions as everything else |
| it speaks for the person | it never addresses the person; the Scribe rewrites its drafts and the client shows them as cards with receipts |

## 11. Cost

A heartbeat with nothing new: ~300 input tokens, 5 output. A heartbeat with news: ~6k input, ~600 output, one or two tool steps. A night session: ~30–40k input across five turns, ~3k output. At the mid-tier text model's rates this is cents per active day and well under the $0.50 night cap; `17-…` gives the envelope. The Steward is the cheapest module in the engine per unit of judgment, because it is compiled context around a small number of decisions rather than a loop.

## 12. What would change this design

- If replay shows rules alone produce good research and probe choices, the Steward shrinks to naming and invitations.
- If the person's Ask usage shows they want a conversational universe, the interactive path grows and gets its own memory, still without proposal rights.
- If the calibration block shows the Steward's proposals are consistently worse than the Quartermaster's forecasts, its allocation rights move to code and it keeps only meaning tasks.
