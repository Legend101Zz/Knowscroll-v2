---
status: current
authority: plan
---

# validation-gate — prove the grammar before the cosmos

Status: planned
Decisions: D-012, D-013, D-017
Gates: product pending · architecture pending · program-design pending · slices pending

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

To be written. Read `docs/design/hybrid-set.standalone.html` for the real CSS first — the page
HTML is a JSON string inside `<script type="__bundler/template">`; `JSON.parse` it. All styles
are inline.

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

_None._ The seed content is fixture-only here, so Q8's titles do not block. Q9 (the fal rate)
blocks the *seed library*, not this gate.

## Session notes
