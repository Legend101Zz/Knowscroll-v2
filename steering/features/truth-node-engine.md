---
status: current
authority: plan
---

# truth-node-engine — `pnpm truth` says so when the runtime's Node is not the Node the repo asks for

Status: blocked-on-human
Decisions: D-017
Gates: product pending · architecture pending · program-design pending · slices pending

> **Stub, not a plan.** Queued by the `system-runtime-facts` child session (2026-09-03) under
> D-017 — "anything that must wait goes in a feature file and QUESTIONS.md with the reason and
> the phase it is queued for." This file is the feature-file half; **Q13** is the QUESTIONS half.
> Nobody has written its gates. Do not implement from this stub.

**The problem.** The owner's Node version changed under the app once and broke the database
driver. `system-runtime-facts` made `/__system` report `nodeVersion`, so the fact is now
*available* — but nothing compares it to anything, so the owner still has to look and know what
they are looking at. `scripts/truth.mjs` is the command whose entire job is comparing what the
repo claims against what the runtime is, and it does not make this comparison.

**The visible outcome, roughly.** `pnpm truth` adds a disagreement line when the running Node
does not satisfy the repo's declared `engines.node` — in the same voice as its existing lines
("runtime is on X, the repo is on Y — you are looking at code that is not running").

**What exists to build on.** `engines.node` is `">=22.0.0"` at `package.json:6`. There is no
`.nvmrc`. `/__system` reports `nodeVersion` as of `system-runtime-facts`. `truth.mjs` already
has the disagreement-list shape this would extend.

**Phase.** Validation gate (Phase 0), immediately after `system-runtime-facts`. Depends on
nothing else.

## Gate 1 — Product

_Not written._

## Gate 2 — Architecture

_Not written._

## Gate 3 — Program design

_Not written._

## Gate 4 — Slices

_Not written._

## Outcome

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

> **This is `blocked` in the queued sense, not the escalation sense.** `pnpm state` shows a
> feature with an unticked pending line under "Blocked on the owner", and that word will cover
> two different situations once features accumulate: *queued behind an owner answer* (this file),
> and *a gate hit a C.2 escalation trigger and cannot be self-approved* (the real
> `blocked-on-human` state). **No escalation occurred here.** Nothing about this stub contradicts
> a founding decision, spends beyond `BUDGET.md`, or touches a question that was already open. It
> is waiting because a child session queued it and the owner has not yet said whether they want
> it. The `Status:` line reads `blocked-on-human` because `pnpm state` cannot currently read this
> section at all — see Q15 — and status is the only signal that reaches STATE.
>
> **This is not a prerequisite for closing the validation gate.** D-017's confirm mechanism is
> that a phase starts once the *prior phase's deliverable* has a proof manifest — not once every
> feature filed under a phase is done. Filing this here must not hold Phase 0 open, and Phase 1
> does not wait on an answer to Q13.

- [ ] Q13 — confirm this is wanted, and whether it goes next or waits behind Phase 0.2's
      provider spikes. Queued by a child session, not requested by the owner.

## Session notes

- 2026-09-03 — created as a D-017 queue stub by the `system-runtime-facts` child session. No
  gates, no code, deliberately blocked on Q13 so it does not appear as Ready work nobody asked
  for.
