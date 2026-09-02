---
status: current
authority: plan
---

# system-runtime-facts — the owner can see which Node and platform the runtime is on

Status: planned
Decisions: D-017
Gates: product pending · architecture pending · program-design pending · slices pending

> **This is the C.6 child-session test.** A small, real change owned by a child session that
> inherits nothing except its handoff. Its purpose is to prove the loop closes: the child
> recites the state, makes one verified change, and the stop-gate holds it to the ritual.

## Gate 1 — Product (no technical language)

**The problem, in the owner's words.** "The database driver broke once because the Node version
changed under it. When I ask the running system what it is, it does not tell me which Node it is
running on, so I cannot tell whether that is the problem again."

**The visible outcome.** `/__system` also reports the Node version and the platform it is
running on, so `pnpm truth` and a future `/ops` page can show it.

**Surfaces.** None. `/__system` JSON only.

**The one measure allowed.** Whether the reported version matches the process that is actually
serving. Nothing about the owner.

**What must NOT happen.** No new secret, no new personal data, no new dependency.

## Gate 2 — Architecture

**Modules touched.** `packages/contracts` (two fields on `SystemReport`), `apps/api` (populate
them). No tables, no jobs, no provider calls, no env keys.

**Expected runtime path.** Unchanged from `system-truth`; two additional fields on the same
response.

## Gate 3 — Program design

Add `nodeVersion: z.string()` and `platform: z.string()` to `SystemReport` in
`packages/contracts/src/system.ts`. Populate from `process.version` and `process.platform` in
`buildSystemReport` in `apps/api/src/system.ts`.

Extend `journeys/system-truth.spec.ts` with one test: the reported `nodeVersion` equals the
`process.version` of the test runner's own Node **only if** the API was started by the same
runner — assert instead that it is a non-empty string matching `/^v\d+\./`, and that `platform`
is non-empty. Do not weaken any existing assertion.

## Gate 4 — Slices

- [ ] Slice 1 — add both fields to the contract and populate them; extend the journey; `pnpm journey system-truth` green

## Outcome

- [ ] `/__system` reports `nodeVersion` matching `/^v\d+\./` and a non-empty `platform`
- [ ] The existing four assertions still pass, unweakened

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

_None._

## Session notes
