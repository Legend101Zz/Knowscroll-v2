---
status: current
authority: plan
---

# system-runtime-abi — `/__system` reports the two facts that actually decide whether a native addon loads

Status: blocked-on-human
Decisions: D-017
Gates: product pending · architecture pending · program-design pending · slices pending

> **Stub, not a plan.** Queued by the `system-runtime-facts` child session (2026-09-03) under
> D-017 — "anything that must wait goes in a feature file and QUESTIONS.md with the reason and
> the phase it is queued for." This file is the feature-file half; **Q14** is the QUESTIONS half.
> Nobody has written its gates. Do not implement from this stub.

**The problem.** `system-runtime-facts` added `nodeVersion` and `platform` to `/__system`.
Neither is the fact that predicts the failure the owner actually hit. A prebuilt native binary
is selected by `{platform}-{arch}-{runtime}-{abi}`. `process.arch` and `process.versions.modules`
are the other two components, and `process.versions.modules` — the ABI number — is what decides
whether a compiled addon loads at all.

**The finding this stub exists to carry forward, so nobody rediscovers it.** `v22.23.0` +
`darwin` does not name a build. `darwin-arm64` and `darwin-x64` are different binaries, and an
x64 prebuild loading into an arm64 process is the canonical native-module failure — on this
owner's M4 specifically. So the two fields shipped by `system-runtime-facts` identify a runtime
only approximately, and that was a conservative choice rather than a principled one: see Q14.

**What this bears on.** SYSTEM.md records that Xcode CLT is not registered on this machine, so
`node-gyp` cannot compile and `better-sqlite3` works only because `prebuild-install` fetched a
prebuilt binary. That makes the prebuild key the load-bearing thing on this machine, not a
detail.

**Phase.** Validation gate (Phase 0), alongside or after `truth-node-engine`.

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
> does not wait on an answer to Q14.

- [ ] Q14 — confirm two more fields on `SystemReport` are wanted. A child session declined to
      widen a shared contract past the owner's question while the owner was away; the
      adversarial reviewer declined to order it in, on the grounds that its approval is not the
      owner's consent.

## Session notes

- 2026-09-03 — created as a D-017 queue stub by the `system-runtime-facts` child session. No
  gates, no code, deliberately blocked on Q14.
