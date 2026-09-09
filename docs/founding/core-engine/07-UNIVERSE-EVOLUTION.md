---
status: proposed
authority: architecture-proposal
date: 2026-09-09
project: KnowScroll Core Engine v2
scope: Design only. All thresholds are bench values for replay calibration (see 18-IMPLEMENTATION-PHASES.md). Nothing here changes the founding cosmic grammar; it gives it an operational meaning.
---

# Universe evolution: the algorithm behind planets, systems, galaxies, moons, holes, and frontiers

The universe must not be a UI animation over a watch counter. This document defines what each celestial object *is* as data, what causes it to appear, change scale, split, merge, sleep, and return, and what the language model is and is not allowed to decide about it. The module that runs it is the **Cartographer**.

## 1. The user's ladder, kept, with one correction

The proposed ladder was `Planet → richer planet / continents → Star → Solar System → Galaxy → larger structures`, driven by attention. This design keeps the ladder as a **scale** ladder and keeps attention as the **fuel**, with one correction: attention is never the **trigger**. The trigger is always a structural fact about the person's own graph that attention alone cannot fake:

| Scale change | Trigger (structural) | Fuel (attention) |
|---|---|---|
| nothing → sighting | a substrate neighbour, a room artifact, a friend, or a probe made a concept *available* | none needed |
| sighting → planet (or region) | the concept became **viable** on its own (`06-…` §5: episodes, days, voluntary marks, independent sources) | mass ≥ 4 |
| planet → richer planet | one child concept became viable | — |
| planet → system (ignition) | **two** children are *independently* viable and there is a real route between them | parent mass, span ≥ 7 days |
| systems → galaxy | ≥ 3 systems joined by *used* bridges under an organizing relation | — |
| anything → dormant → archived | fuel ran out (mass below the retention line) | — |
| dormant → live (rediscovery) | one voluntary act | — |

"Star" is not a stage. When a planet ignites, its parent concept becomes the **hub** of the new system and is drawn as that system's star. That is the vocabulary the owner uses and it is kept. The founding grammar's other meaning of star — a foundational idea that illuminates many regions — becomes a **property** (`load_bearing`) that any place can earn and that the renderer shows as brightness and pull lines, not a separate object. The distinction costs nothing and removes a real ambiguity the Sept 8 review found.

## 2. What a place is, as data

A place is a row in `place` (`05-…` §5) with an anchor concept, a kind, a parent, a state, and relations. Its geometry is derived; its identity is not.

```
place P
  anchor         concept c (a stable substrate concept id and code, e.g. tech.robotics.perception)
  kind           sighting | planet | region | system | galaxy | moon | hole | ruin | station | relic_moon
  parent         the place that contains it (a region's planet, a planet's system, a system's galaxy) or null (free)
  members        concepts credited to P: c and any of c's substrate descendants that are not themselves places
  viability      viability(c) from the Accounts, plus aggregated viability of members
  relations      contains · orbits · bridge · moon_of · pulls · rests_on
  flags          load_bearing · rediscovered · via_friend · burst
  lineage        the world_delta that created it and every delta that changed it
```

A concept can be the anchor of at most one live place per user. Members belong to exactly one place (the nearest anchored ancestor). Everything the Composer needs about a place (which concepts, which ready encounters) is answered by these two rules without a graph search.

## 3. The evolution cycle

```mermaid
flowchart TB
  T["Trigger:<br/>account.line_crossed · nightly · room bridge artifact · steward endorsement · correction"] --> B["1. Build the scoped graph<br/>accounts + routes + substrate relations for the affected subtree"]
  B --> C["2. Generate candidate refinements<br/>substrate children · Leiden over routes · overlapping anchors"]
  C --> N["3. Numeric gates<br/>viability per child · routes · span · persistence"]
  N -->|fail| X0["record structure.evaluated: no change"]
  N -->|pass| NT["4. Navigation tests<br/>lexicographic: no broken returns · a new distinction addressable · fewer displaced"]
  NT -->|fail| X0
  NT -->|pass| LLM["5. One model call<br/>name · 3-word sub-label · one-sentence reason · endorse or veto"]
  LLM -->|veto| V["record veto, cool down 7 days"]
  LLM -->|endorse| ID["6. Identity matching<br/>keep ids when anchor overlap ≥ 0.6"]
  ID --> H["7. Hysteresis and rate limits<br/>≤ 1 major change per region per day<br/>proposal must survive N separated evaluations"]
  H -->|not yet| P["structure.proposal stays pending"]
  H -->|commit| D["8. world_delta committed<br/>causal class · evidence · before/after"]
  D --> R["9. Render at a boundary<br/>chronicle line · invitation only if visible"]
```

Steps 1–4 and 6–9 are code. Step 5 is the only model call, and it can only veto or name; it cannot create a place the numbers did not justify. The Steward can *endorse* a pending proposal (which counts as one separated evaluation) and can *ask* the Cartographer to evaluate a subtree, but it cannot commit.

## 4. Each transition, precisely

### 4.1 A sighting appears (the frontier)

A `sighting` is a place with no attention of its own. Sources, each recorded as the sighting's `reason`:

- **Substrate neighbourhood:** when a concept becomes anchored, its 1–2 hop substrate neighbours with a typed relation (`narrower_than`, `analogous_in`, `prerequisite_for`, `applies_to`) and 0 personal exposure become sightings, ranked by substrate degree, capped at 5 visible per place.
- **Room artifact:** a gated `bridge_proposal` or `probe_request` names a concept.
- **Friend:** a concept the person met during a visit and marked (keep or ask) becomes a sighting flagged `via_friend` (`13-…`).
- **Steward probe:** the Steward proposes a probe; a research episode gives the concept ≥ 1 ready encounter; then it is a sighting with `reason: probe`.
- **The sky:** the Composer's frontier family may also sample substrate concepts with no relation to anything anchored ("something unfamiliar"); they become sightings only if marked.

A sighting with no exposure for 30 days is removed (it was an offer, not history). A sighting that gains a voluntary mark is re-evaluated as a planet or region candidate.

### 4.2 A planet or a region appears

When a concept `c` crosses the `anchored` line (`06-…` §5), the Cartographer decides **where it lives**:

1. Find the nearest live place `Q` whose anchor is a substrate ancestor of `c` within 2 hops of `narrower_than`/`part_of`.
2. If such `Q` exists, `c` becomes a **region** of `Q` (`parent = Q`, `kind = region`). Q is now "richer".
3. Otherwise `c` becomes a **free planet**.

The Cosmos prototype's rule "free planets for minor interests" falls out of step 3: an interest with no anchored ancestor is free, whatever its size.

Birth conditions (bench): `episodes ≥ 3, days_active ≥ 2, voluntary ≥ 2, source_families ≥ 2, social_share < 0.5, mass ≥ 4.0`. A birth is committed immediately (no persistence gate) because it is reversible by dormancy and because the person has already acted on three separate occasions. Its `causal_class` is `personal_exploration`. The chronicle line is quiet ("A place formed around robotic perception"), not a card.

### 4.3 Sub-regions and the recursive rule

A region can have regions. The same birth rule applies with the region as `Q`. This is the founding "every world runs the same loop at a smaller scale", with one guard: a region needs at least **two** encounters marked in it that are not marked in its parent, so that a single deep reel does not spawn a region under a region under a region.

When the person's marks credit a concept that the substrate does not yet have as a child of the planet's anchor (an Ask that matched nothing, a room thread), the Steward may propose a **concept creation** in the substrate with evidence (a research episode that finds sources). Only then can a region form there. The substrate grows by research, not by inference about the person.

### 4.4 Ignition: planet → system

The proposal `ignite(P)` is generated when P has ≥ 2 regions. It passes the numeric gate when:

- at least two regions `R1, R2` are **independently** viable: each satisfies the planet birth conditions on its own concept, not counting marks inherited from P;
- there is at least one **route** between them, or from each of them to P's hub, of kind `branch`, `enter`, or `bridge_used` (vertical adjacency does not count);
- `span_days(P) ≥ 7` and `days_active(P) ≥ 4`;
- P was born ≥ 3 days ago (no promotion on the day of birth);
- the proposal has passed two evaluations at least 24 hours apart (the second may be the Steward's endorsement or the nightly pass).

Navigation test: the proposal must make a previously unaddressable distinction addressable ("perception mechanism" vs "its use in a robot"), and must not displace any return anchor (every encounter that pointed at P still resolves to P-the-hub or to one of the new planets).

On commit, P's `kind` becomes `system`, its regions become `planet` with `parent = P`, and P's concept remains P's anchor. IDs are unchanged. The delta is major, so it is the day's one allowed change for that subtree, and it earns a card ("Technology now has two places you keep returning to"). Ignition is the only transition that produces a visible animation by default.

**Why two and not three.** The prototype question ("threshold 2 vs 3") is answered by the independence requirement: two *independently viable* children are already rarer than three attention-counted ones. Three would delay the first system for most people by weeks without adding safety.

### 4.5 Staying together, splitting, merging

- **One viable child:** the planet becomes richer; no split. A person who follows one narrow idea deeply gets a detailed planet, never a system. That is the intended outcome, not a failure.
- **Two viable children with no route between them and no shared ancestor within 1 hop:** they are not a system. If the parent itself is not viable (people often pass through a broad seed to reach a specific thing), the two become **free planets** and the parent reverts to a sighting. The delta's reason says so.
- **Split (region → free planet):** proposed when a region's viability exceeds its parent's and ≥ 60% of its routes leave the parent's subtree. On commit it becomes a free planet with a `bridge` relation to its old parent. Persistence: two evaluations ≥ 48 h apart.
- **Merge into a system (siblings):** two free planets whose anchors share a substrate parent within 1 hop, with ≥ 3 routes between them in 14 days, both viable, propose a system with that parent as hub. Naming is the parent concept's name; the model call may veto ("these are the same idea at two granularities").
- **Merge by containment:** if a free planet's anchor turns out to be a substrate ancestor of another live place's anchor (usually after a substrate correction), the descendant becomes a region. `causal_class: shared_evidence_change`.

### 4.6 Moons

A concept credited from **two** places (a `bridge`-role anchor: routes into it from both, marks in both contexts) becomes a `moon` with `moon_of` relations to both when it is itself viable. It orbits the pair. The Cosmos prototype's "Keep moon" is a different kind, `relic_moon`: a per-place landmark for kept things, created automatically when a place has ≥ 3 relics. The two never share a type.

### 4.7 The load-bearing property

Any live place whose anchor concept has ≥ 3 incoming `explains` or `prerequisite_for` substrate relations from concepts anchored in ≥ 2 *other* places gets `load_bearing = true`. This is the founding "star" meaning: an idea many regions rest on. It is recomputed nightly, purely from substrate relations and the person's chart; attention cannot buy it. The renderer brightens the place and draws pull lines.

### 4.8 Galaxies

A `galaxy` is proposed when there are ≥ 3 systems and:

- ≥ 2 `bridge_used` routes between distinct pairs of those systems in the last 30 days;
- an **organizing relation**: a shared substrate ancestor within 2 hops of every system's anchor, **or** a room's settled dependency (`rests_on`) linking their questions.

Numeric eligibility is a floor; the model call must name the organizing idea in one sentence and may veto ("the shared word is 'intelligence', which is not an organizing relation"). Persistence: two evaluations ≥ 72 h apart. Galaxies will be rare; a person may use the product for a year and have one. That is correct: a galaxy is a claim that three worlds have become one landscape.

### 4.9 Black holes: questions with gravity

A `hole` is born from a **kept question** (a `keep` on a question, or an unresolved `ask` the person returned to) that stays unresolved ≥ 7 days with ≥ 2 returns. It is placed:

- inside its place, if all its routes are within one system;
- in **open space** with `pulls` relations to every system it draws from, once it has routes from ≥ 2 systems. (The owner decided this in the Cosmos v4 pass: a question open long enough stops belonging to one concept.)

A hole's state follows the room ladder if a room holds it (`11-…`), or the Steward's research if not. Resolution is only by the evidence contract: a verifier-accepted `settled_answer` artifact or a source correction. On resolution the hole becomes a small `planet` flagged `answered` (the prototype's "AN IDEA NOW") and its question stays in the chronicle. A hole that nobody returns to for 60 days fades (`dormant`) without resolving.

### 4.10 Ruins

A `ruin` appears when a **prediction** the person made is revised against evidence they were shown, or when a room's settled answer is overturned by a later verified claim. A ruin keeps its `rests_on` dependencies so that places built on it show "rests on a ruin". Ruins are never created from the system guessing that the person changed their mind: the evidence is a `prediction` row with an explicit revision, or a `claim.corrected` event.

### 4.11 Dormancy, forgetting, rediscovery

- **Dormant:** mass < 1.0 for 30 days. The place dims; nothing is deleted; it is still navigable. The Composer's revisit family may sample it at spaced intervals (7, 30, 90 days into dormancy).
- **Archived:** dormant 120 more days. The place leaves the default chart view and is drawn as a faint mark in the sky; identity, lineage, relics, and rooms are kept. A room in an archived place goes dormant with it.
- **Rediscovery:** one voluntary mark on a dormant or archived concept reanimates the place immediately, with the `rediscovered` flag and a `reawaken` delta ("You came back to compilers after four months"). Entry is slow; return is one act.

Because counts never decay, a rediscovered place keeps its regions and its history. What it lost was salience.

## 5. Hysteresis and rate limits

| Rule | Value |
|---|---|
| entry line vs retention line for `anchored` | mass ≥ 4.0 to enter, < 1.0 for 30 days to leave |
| major changes per subtree per day | 1 (birth of a sighting or region is minor; ignition, split, merge, galaxy are major) |
| visible chronicle entries per day | 3 |
| minimum age before promotion | 3 days |
| separated evaluations before ignition / split / galaxy | 2 / 2 / 2 at ≥ 24 h / 48 h / 72 h |
| model veto cool-down | 7 days before the same proposal is re-evaluated |
| identity retention | a proposed group keeps an existing place's id if anchor-concept overlap (Jaccard over members) ≥ 0.6 |

Corrections and privacy resets are exempt: a `claim.corrected` that removes a place's only source, or an `epoch.incremented`, is applied at once.

## 6. Where Leiden and embeddings fit

The substrate's typed children are the first candidate generator and cover most cases. Two more generators run only when the personal graph inside a place has ≥ 40 concepts with routes:

- **Leiden over the route layer** of the subtree proposes groupings that the substrate hierarchy does not express (a person who navigates between "compilers" and "type theory" more than between "compilers" and "linkers"). A Leiden group becomes a proposal only if it can be named by a substrate concept that is a common ancestor or a typed neighbour of ≥ 60% of its members; otherwise it is logged as a shadow grouping and shown to nobody.
- **Embedding neighbours** propose *sightings*, never places.

Groupings are matched to existing places by member overlap before any id is assigned, so re-running the optimizer never renames a place (the GraphRAG identity-churn problem, avoided by design).

## 7. The model call

Input (schema): the proposal kind, the anchor concepts with codes and descriptions, the member concepts, up to 6 titles of encounters marked in each child, the routes, the viability tuples, the navigation tests and their results. Output (schema):

```ts
{ verdict: 'endorse' | 'veto',
  name: string,                 // display name, ≤ 4 words
  sublabel: string,             // ≤ 3 words, as on the survey sheet
  reason: string,               // one sentence, shown in "why did this change"
  veto_code?: 'same_idea_two_granularities' | 'label_misleads' | 'no_real_distinction' | 'organizing_relation_absent' }
```

The call is made with the mid-tier text model (D-006 routing). Its receipt is attached to the delta. A veto is final for 7 days. It cannot change thresholds, add members, or invent a concept.

## 8. The state machine of a place

```mermaid
stateDiagram-v2
  [*] --> sighting: neighbour · artifact · friend · probe
  sighting --> [*]: 30 days without exposure
  sighting --> planet: viable and no anchored ancestor
  sighting --> region: viable and anchored ancestor within 2 hops
  planet --> planet: a child becomes viable (richer)
  planet --> system: ignition (2 independently viable children + route + persistence)
  region --> planet: split (viability > parent, 60% routes outward, persistence)
  planet --> region: containment merge after a substrate change
  system --> galaxy: 3 systems + used bridges + organizing relation + persistence
  planet --> dormant: mass < 1.0 for 30 days
  region --> dormant
  system --> dormant
  dormant --> archived: 120 days
  dormant --> planet: one voluntary mark (rediscovery)
  archived --> planet: one voluntary mark (rediscovery)
```

Moons, holes, ruins, and stations have their own smaller machines (`hole: open → pulled → settled | faded`; `ruin` is terminal; `station` follows its room).

## 9. Worked example: the Cosmos prototype's Technology system, with honest triggers

The prototype igniting Technology at "≥ 8 stops across ≥ 2 sub-concepts" would ignite from autoplay alone. Under this design the same story takes twelve days and cannot be produced by the feed on its own:

- Days 1–4: Technology is a seed door. Perception (under robotics) becomes anchored on day 4 (`06-…` §12) and becomes a **region of Technology** because Technology is its anchored ancestor within 2 hops. Chronicle: quiet line.
- Days 5–9: the person returns to vision through two different sources and branches twice; `tech.ml.vision` becomes anchored on day 9 — a second region. Technology now has two regions. An `ignite(Technology)` proposal is generated and fails the gate: no route between the regions (the person reached each from the Cable, never from the other), and `span_days(Technology) = 8` but the second region is 0 days old.
- Day 10: the person, inside the perception region, asks "is this the same as what the vision reel called a feature?" — an Ask matched to vision, credited as a `branch` route from perception to vision. The route condition is met. First evaluation passes; proposal pending.
- Day 11: the night pass re-evaluates (≥ 24 h): still passes. The Steward, in its night turn, endorses with a reason. Navigation tests pass (both regions have ready encounters and return anchors).
- Day 12: model call names the system "Technology", sub-labels "machines · seeing · learning", endorses. Commit: Technology is a system with hub Technology and planets Perception and Vision. Card: "Technology has two places you keep returning to: perception, and how machines learn to see."

If on day 10 the person had instead kept watching vision reels the feed offered, the route would never have formed, and Technology would have stayed a richer planet with two regions. That is the intended difference between a universe grown by living in it and one grown by being shown things.
