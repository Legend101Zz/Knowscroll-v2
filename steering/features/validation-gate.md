---
status: current
authority: plan
---

# validation-gate — prove the grammar before the cosmos

Status: blocked-on-human
Decisions: D-012, D-013, D-017
Gates: product pending · architecture pending · program-design WRITTEN 2026-09-12, pending approval · slices pending
Blocked by: Q16 — which client this gate builds. All seven slices are client code.

> README §17's gate, and ARCHITECTURE §25: "No backend architecture beyond a disposable
> prototype is justified until universe ↔ Reel ↔ Scroll transitions and gesture arbitration test
> well on mobile and desktop." **This shell is not disposable — it is the product's shell.**
> Phase 1's Engine does not start until this gate's evidence is in.

## Gate 1 — Product (no technical language)

**The outcome.** The owner and a friend open the app on their phones and, without being told
anything: begin in under five seconds, understand that up-and-down means *something else* and
sideways means *more of this*, enter a place without losing where they were, use an embedded
control without being thrown out of what they were reading, and come back out to exactly where
they left.

**Surfaces** (Hybrid set): 01 personal universe home · 02 semantic zoom · 03 world view ·
04 landmarks · 08 interdimensional cable · 09 interdimensional scroll · 10 reel player ·
11 branch horizon · 12 scroll reader · 13 interactive blocks. Plus Kiosk 01 first open and
Kiosk desktop 02 and 08.

**Gate evidence, recorded as the owner's own answers in the proof bundle** (README §17):
begin in under five seconds · vertical vs horizontal understood without instruction · enter a
world without disorientation · use an embedded block without accidental navigation · and say it
feels neither like homework nor a themed feed.

**What must NOT happen.** No score, no streak, no time-spent, no percentage, no profile editor.
The grid is the tell: when it is on screen you are navigating, when it goes you are consuming
(D-012). If that reads as decoration rather than orientation, the gate has failed even if every
transition is smooth.

## Gate 2 — Architecture

Fixture content only — no Engine, no ranking, no hypotheses. `packages/ui` owns the tokens and
the eight truth-state card shapes as components built from the design sources, not approximated
(D-013). `apps/web` owns the survey-sheet SVG renderer at four scales, the poster stage, the
transition coordinator state machine (ARCHITECTURE §13.7) and gesture arbitration (§13.6).

Three `<video>` elements mounted at most, media-pool blessing on first tap, native CSS
scroll-snap on the vertical axis, nested horizontal snap only for the current reel.

## Gate 3 — Program design

Written 2026-09-12. Sources: `docs/design/DESIGN_CONTRACT.md` (the extracted UI contract),
`docs/design/hybrid-set.standalone.html` for the real CSS — the page HTML is a JSON string inside
`<script type="__bundler/template">`, `JSON.parse` it — and ARCHITECTURE §13.1–13.7, §23.1, §23.3.

**Bound by Q16.** Every technology binding below assumes the founding prompt's client
(`PROMPT_SESSION_00.md:285` — React 19 + Vite PWA). **That is a default in effect, not a choice the
owner has made.** §3.7 isolates what survives the other answer. **No slice starts until Q16 is
answered.**

### 3.1 What this gate is allowed to contain

Fixture content only (Gate 2). So the program has **no** engine, no ranking, no hypotheses, no
provider, no job queue and no schema. It reads **static fixture modules** and nothing else. There is
no API call in any slice. The one thing it must model honestly is **state that survives a
transition**, because that is what the gate falsifies.

### 3.2 Module inventory, and which package owns each

`packages/ui` owns everything that is *look* and nothing that is *place*. `apps/web` owns everything
that knows where you are. The boundary is `pnpm drift`-checkable and it matters because the design
sets are the source of truth for the first and this gate is the source of truth for the second.

| Module | Package | What it is |
|---|---|---|
| `tokens` | ui | palette, type scale, the 3px outline, grid metrics — literal values lifted from the design sets, never approximated (D-013) |
| `TruthCard` ×8 | ui | the eight truth states as **card shapes** (D-013), each a distinct component, not one component with a colour prop |
| `TabBar` | ui | Atlas · Watch · Ask · Keep; active is blue fill |
| `SurveySheet` | web | the cream printed-grid renderer at four scales, with hatch, numbered references, key, scale bar and sheet number |
| `PosterStage` | web | the consumption surface; hosts exactly one of two renderers (§3.4) |
| `TransitionCoordinator` | web | one state machine (§3.5) |
| `GestureArbiter` | web | one priority resolver (§3.6) |
| `fixtures` | web | the 1940 content of the design sets, as typed modules |

**Why eight components and not one.** D-013 makes the truth states card *shapes*. A single component
taking a `state` prop makes the shape a style, and the first time someone needs a ninth state or a
tweak they will reach for a colour. §23.3's "colour is never the only truth-state signal" is then one
careless prop away from being false, with nothing to detect it. Eight components make the shape
structural and make a missing one a compile error.

### 3.3 The survey sheet: one document, four scales

The sheet is a **drawing described as data**, rendered to SVG. It is not an image and not a map
library — MapLibre and PixiJS were considered and are not used here, because the sheet is a printed
survey sheet with a fixed grid and a handful of regions, not a tiled map.

- coordinates are **normalised 0–1** on the sheet, never pixels;
- the four scales are the design's own — 1:1 000 000 → 1:250 000 → 1:50 000 → 1:10 000 — and
  **semantic zoom means more things, never bigger pixels** ("Zooming shows more things, never bigger
  pixels", Kiosk 03);
- each scale declares which entity kinds are visible and which labels may collide; label collision
  resolves by rank, deterministically, so two renders of one sheet agree;
- **a parallel DOM list** carries the same entities in reading order, focusable, with the same
  labels — this is §23.3's "semantic HTML parallel to canvas" and it is built in slice 2, not
  retrofitted;
- pan, pinch, wheel and keyboard all drive the same scale/centre state; **every gesture has a button
  and a key** (§13.6).

**The grid is the tell.** Its presence is bound to the register, not to a screen: the sheet register
draws it, the poster register does not. If the grid is ever drawn as decoration on a poster, Gate 1
has failed even with smooth transitions — the feature file says this and it is the one rule the
renderer must enforce structurally rather than by convention.

### 3.4 The poster stage and the closed union

`ConsumptionStage` is a **closed** union of `reel` and `scroll` (§13.4). The stage may not invent a
third kind, and in this gate it is fed by fixtures rather than encounters:

- **reel** — the blue ground, the 9:16 clip area, the truth-state pill and source count, the
  headline, the claim line, the branch chip row, and the two buttons. Video is a **fixture MP4 or a
  hatch placeholder**; no generation, no pipeline.
- **scroll** — the cream reader, lede, body, superscript source refs, the "a view" quote block, and
  **one embedded model block** with a live control (the slider: reporting delay → caught in time).

**The embedded block is the point of slice 5**, not a nicety. Gate 1's fourth outcome is "use an
embedded control without being thrown out of what they were reading", and that is a gesture-conflict
test that only exists if a real control is inside a real scrolling reader.

Every block kind declares a **required fallback** (§13.5) and an unknown kind renders the fallback,
never a blank surface. In this gate only `prose`, `image` and `simulation` are implemented; the
registry's default path is implemented too and is tested with a deliberately unknown kind.

### 3.5 The transition coordinator

One state machine, in `apps/web`, not animation scattered through components (§13.7):

```
idle → approach → threshold → staged → returning → idle
```

It owns, as one record: origin route, viewport, entity, stream position, branch stack (§13.1). The
explicit paths that must exist and are each a test, not a hope:

- **interruption** — a second gesture during `approach`;
- **browser back** during `staged`;
- **route refresh** at any state, since the URL is deep-linkable;
- **reduced motion** — every transition has a non-animated equivalent (§23.1), which is a *path*
  through the machine, not a CSS switch;
- **failed asset load** — the stage never blanks.

**Return is the assertion, not the animation.** Gate 1's outcome is *"come back out to exactly where
they left"* and Gate 4's slice 4 says "back to exact position". So the test is: enter a world from a
sheet at scale 3 centred at (x, y) with the grid on, come back, and assert **sheet, scale, centre,
focus and grid** are identical. Focus restoration is §23.3's and is asserted in the same test,
because a visually correct return that drops keyboard focus has failed for the person who needed it
most.

### 3.6 Gesture arbitration

§13.6's priority order is implemented as **one resolver that every surface consults**, never as
per-component `stopPropagation`:

1. active embedded control inside its bounding region;
2. text selection and native accessibility gestures;
3. Scroll internal vertical reading;
4. horizontal branch gesture;
5. next-discovery threshold at Scroll end;
6. browser/system navigation.

The vertical axis is **native CSS scroll-snap** (`scroll-snap-stop: always`), and the horizontal axis
is nested and **only inside the current reel**. **At most three `<video>` elements are mounted**, with
media-pool blessing on first tap (§23.1, Gate 2).

**The arbiter announces capture and exit** (§23.3). An embedded control that silently swallows the
thumb is indistinguishable from a broken scroll, which is precisely the failure Gate 1's fourth
outcome is looking for.

### 3.7 What survives the other answer to Q16

Separable, and written to be lifted: the surface inventory; the transition state machine and its five
explicit paths; the gesture priority ladder; the normalised 0–1 sheet document and its four scales;
the closed `ConsumptionStage` union; the block registry and its fallback rule; the eight truth-state
shapes as a **spec**; and every §23.3 requirement.

Not separable, and knowingly spent if Q16 answers Android: the SVG renderer, the React components,
CSS scroll-snap, the `<video>` pool, and the Vite/PWA shell.

### 3.8 What this gate must not build

No schema (D-001) and no job queue (D-002) — Gate 2 says fixture content only, and §6.5 of the
reel-engine handoff records the correction that this gate is the product *shell*, not
infrastructure. No engine, no ranking, no hypothesis. No score, no streak, no time-spent, no
percentage, no profile editor — product law, and the grid test in Gate 1 is how it is caught.

### 3.9 How each slice is proven

Slices 1–3 are componentry and are proven by rendering fixtures and asserting structure — the eight
shapes are eight shapes, the sheet's four scales change *what* is drawn and not its resolution, the
poster stage refuses a third kind. Slices 4–6 are behavioural and are proven by driving the machines:
the round-trip identity test above, the gesture ladder resolved against a real embedded control, and
every gesture reachable by button and key with reduced motion on. **Slice 7 is the only one that is
not a test** — it is two people on two phones, and its evidence is the owner's own answers recorded
in the proof bundle (README §17). No automated run can stand in for it, which is why it is last and
why this gate blocks the Engine.

## Gate 4 — Slices

- [ ] Slice 1 — tokens, the eight truth-state cards, the tab bar, in Storybook-less isolation
- [ ] Slice 2 — the survey sheet at four scales, pan/pinch/wheel/keyboard, parallel DOM list
- [ ] Slice 3 — the poster stage: reel player and scroll reader with fixture content
- [ ] Slice 4 — the transition coordinator: universe → world → reel → back to exact position
- [ ] Slice 5 — vertical and horizontal in both objects; one embedded model block
- [ ] Slice 6 — desktop variants; reduced motion; every gesture has a button and a key
- [ ] Slice 7 — on the owner's phone and a friend's; answers recorded in the proof bundle

## Outcome

- [ ] Begin in under five seconds from cold open on a real phone
- [ ] Vertical vs horizontal understood without instruction, by someone who was not told
- [ ] Enter a world and return to the exact sheet, scale and position, grid back
- [ ] An embedded block takes the gesture without throwing the reader out
- [ ] The owner says it feels neither like homework nor a themed feed

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**Q16 — which client this gate builds, web or Android.** Raised 2026-09-12 when Gate 3 was written.
All seven slices are client code, and `apps/web` and `packages/ui` currently hold a `package.json`
and a `tsconfig.json` each and **no source file at all** — so answering now costs nothing and
answering after slice 4 throws away four slices. The standing position is the founding prompt's
(`PROMPT_SESSION_00.md:285`, React 19 + Vite PWA), which is what Gates 2 and 3 are written against;
the Android/Compose recommendation in `docs/design/2026-09-06-zoom-ladder-talk.md` §K is real and
well-argued but **unratified — the document says of itself that it is not a decision, and the
`DECISIONS.md` entry it asks for was never appended.** Recommended default and full reasoning in
`steering/QUESTIONS.md` Q16. **Slice 1 does not start until this is answered.**

The seed content is fixture-only here, so Q8's titles do not block. Q9 (the fal rate) blocks the
*seed library*, not this gate.

## Session notes

**2026-09-12 — session 05.** Gate 3 written from `DESIGN_CONTRACT.md` and ARCHITECTURE §13.1–13.7,
§23.1 and §23.3; it replaces the "To be written" placeholder. Gates 1–4 remain **pending approval** —
writing a gate is not approving it, and the three approved features in this repo were each approved
by an adversarial reviewer, not by their author. Q16 raised. No source file was written: ritual 6
forbids an implementation file before Gates 1–4 are approved, and this feature's are not.
