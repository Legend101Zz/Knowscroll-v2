---
status: current
authority: plan
---

# system-truth — the owner can ask the running system what it actually is

Status: verified
Decisions: D-002, D-017
Gates: product APPROVED 2026-09-03 adversarial-reviewer · architecture APPROVED 2026-09-03 adversarial-reviewer · program-design APPROVED 2026-09-03 adversarial-reviewer · slices APPROVED 2026-09-03 adversarial-reviewer

> **This is the throwaway slice of PROMPT_SESSION_00 §C.6.** Its product value is small on
> purpose. It exists to run the entire ritual once — feature file, gates, journey, proof
> manifest, decision, journal entry, handoff, stop-gate — and prove the steering system works
> before any product code depends on it. If the loop does not close cleanly, the system gets
> fixed, not the slice.

## Gate 1 — Product (no technical language)

**The problem, in the owner's words.** "After twenty sessions I cannot tell what the thing
running on my Mac actually is. The repo says one thing. The app might be older. I have no way
to check without reading code and guessing."

**The visible outcome.** The owner can ask the running system a single question and get its own
account of itself: which commit it is, which database shape it has, which routes it serves,
which jobs it knows how to do, which providers are configured. And a command that compares that
answer against the repository and names every disagreement.

**Surfaces.** None yet. This is `/__system` (JSON) plus `pnpm truth` (terminal). The `/ops`
console of ARCHITECTURE §21.4 will render it later; it is listed in QUESTIONS.md as a
designed-in-theme surface awaiting the owner's confirm-or-redraw.

**The one measure allowed for this feature.** Whether `pnpm truth` catches a real disagreement
between repo and runtime. Never watch time, never anything about the owner.

**What must NOT happen.** This endpoint must never expose a secret, a key, or anything personal
about the owner — it reports whether a provider is *configured*, never the value. The repo is
public and this response will end up pasted into issues and handoffs.

## Gate 2 — Architecture

**Modules touched.** `apps/api` (the route), `packages/contracts` (the `SystemReport` schema and
the `JOB_KINDS` vocabulary), `scripts/truth.mjs` (the comparison).

**Routes.** `GET /__system` → `SystemReport`. `GET /health` → `{ok:true}` (liveness only).

**Job kinds.** None created. The endpoint *reports* the declared vocabulary of D-002.

**Tables.** None. This slice deliberately predates the schema so that the steering system is
proven before the database exists.

**Provider calls.** None. It reports whether each provider's key is present in the environment,
by boolean, never by value.

**Env keys.** Reads the presence of `MINIMAX_API_KEY`, `FAL_KEY`, `SERPDIVE_API_KEY`,
`EXA_API_KEY`. Presence only.

**Expected runtime path.**

```mermaid
sequenceDiagram
  Owner->>CLI: pnpm truth
  CLI->>Repo: read git SHA, db/migrations/, route registrations, job-kind registry
  CLI->>API: GET /__system
  API->>API: buildSystemReport(routes collected at registration)
  API-->>CLI: SystemReport JSON
  CLI->>CLI: diff repo claims vs runtime claims
  CLI-->>Owner: "repo and runtime agree" or a list of disagreements
```

## Gate 3 — Program design

**File locations and why.**

- `packages/contracts/src/system.ts` — `SystemReport` lives in contracts because both the API
  (which produces it) and any future `/ops` client (which renders it) must agree on its shape,
  and contracts is the only package both may import.
- `packages/contracts/src/jobs.ts` — `JOB_KINDS` is the closed vocabulary. It lives beside the
  report because the report's honesty depends on it.
- `apps/api/src/system.ts` — `buildSystemReport`. Reads the filesystem on every call rather than
  caching at boot: a migration applied while the server runs would otherwise be invisible here,
  and `pnpm truth` would report agreement between a repo and a runtime that had quietly diverged.
- `apps/api/src/app.ts` — `createApp` collects route strings as it registers them, so the
  reported route list cannot drift from the served one.
- `scripts/truth.mjs` — the comparison. Node builtins only, so it runs before `pnpm install`.

**Signatures.**

```ts
// packages/contracts/src/system.ts
export const SystemReport: z.ZodObject</* … */>;
export type SystemReport = z.infer<typeof SystemReport>;

// apps/api/src/system.ts
export function buildSystemReport(routes: string[]): SystemReport;

// apps/api/src/app.ts
export function createApp(): Hono;
```

**Journey test names and assertions, written before the code.**

1. `/__system responds with a schema-valid SystemReport` — the response parses against the
   contract, not merely "returns 200".
2. `reports every route it actually serves` — every route in the report resolves when requested.
3. `never leaks a secret` — no value from the environment appears anywhere in the response body.
4. `pnpm truth agrees with the running system` — the comparison exits zero against a runtime
   started from this commit.

**The three least confident decisions.**

1. Reading the filesystem per request rather than caching. Chosen for correctness over speed;
   this endpoint is called by a human and a script, never in a hot path.
2. Collecting routes at registration rather than walking Hono's router. Registration-time
   collection is explicit and cannot silently miss a route added through a different helper —
   but it *can* be bypassed by calling `app.get` directly. The journey's assertion 2 is what
   catches that.
3. `jobKinds` currently reports the declared vocabulary, not registered handlers. That is a
   promise the worker has not yet made. Recorded honestly in the code comment; `pnpm truth`
   compares the API's list against handlers once the worker exists.

## Gate 4 — Slices

- [x] Slice 1 — tracer bullet: `GET /__system` returns a hard-coded shape; `pnpm truth` reaches it
- [x] Slice 2 — real values: git SHA, branch, migration head, collected routes, job kinds, provider presence
- [x] Slice 3 — `pnpm truth` compares repo against runtime and names each disagreement
- [x] Slice 4 — the journey asserts schema validity, route honesty, and secret non-leakage

## Outcome

- [x] `GET /__system` returns a report that validates against the `SystemReport` contract
- [x] Every route named in the report actually resolves
- [x] No environment value appears in the response — configuration is reported as a boolean
- [x] `pnpm truth` prints a disagreement when the runtime and the repo differ, and says so plainly when they do not

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)
- 2026-09-03 journey=PASS proof/2026-09-03-system-truth/
- 2026-09-03 journey=PASS proof/2026-09-03-system-truth/

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

_None._ The `/ops` console that will render this endpoint is a separate, later feature; its
confirm-or-redraw sits in `QUESTIONS.md` under the designed-in-theme list. It is not a pending
decision *for this feature*, and recording it here would have blocked `verified` under the rule
that every pending decision does exactly that.

## Session notes

- 2026-09-03 — Built as the C.6 throwaway slice during the founding session. `gitSha` correctly
  reported `unknown` before the first commit existed, which was the first useful thing this
  endpoint told us: it does not pretend to know what it cannot read.
