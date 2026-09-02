---
status: current
authority: reference
---

# SYSTEM — what this system currently is

**Reference only.** What *is*, not what should be (plans live in `steering/features/`) and not
why (that is `steering/DECISIONS.md`). Lines that describe code carry an anchor `@./path#Symbol`,
and `pnpm drift` fails when the symbol no longer exists there. If this file is wrong, `pnpm drift`
is the thing that will tell you.

**As of 2026-09-03 this system does almost nothing.** That is accurate, not modest: Phase 0 built
the steering system and one endpoint. Everything below describes what exists and runs today.

## Containers

| Container | Process | Port | Owns | Exists |
|---|---|---|---|---|
| `apps/api` | Node 22 + Hono via tsx | 8787 | commands, queries, `/__system`, later `/ops` and `/media` | **yes** — two routes |
| `apps/worker` | Node 22 via tsx | — | the job loop; **all provider calls live here and only here** | package only, no code |
| `apps/web` | React 19 + Vite PWA | 5173 | the two registers, the stages, the survey sheet | package only, no code |

## Packages and their dependency direction

```
contracts ← providers ← pipeline
    ↑           ↑           ↑
    ├─ domain ──┴───────────┤
    ├─ ui                   │
    │                       │
  web(→ui)  api(→domain)  worker(→domain,pipeline,providers)
```

`contracts` depends on nothing internal. Everything else may depend on it.

## Forbidden edges — enforced, not documented

These are checked by `pnpm drift` (a fast source scan that runs without `node_modules`) and by
`.dependency-cruiser.cjs` (the full import graph, once installed). Each one is a product
invariant that would be invisible in review and obvious only in production.

| Forbidden | Because |
|---|---|
| `apps/web → packages/providers` | a provider secret must never reach the client (README §15) |
| `apps/web → packages/domain` | the client talks to the API over HTTP so every mutation passes the command boundary (ARCHITECTURE §8.1) |
| `apps/api → packages/providers` | a slow provider must degrade a job, not a request (ARCHITECTURE §3 invariant 11; D-005) |
| `packages/providers → packages/domain` | adapters return typed results; they never write durable state (ARCHITECTURE §3 invariant 1) |
| `packages/pipeline → apps/*` | pipeline stages are pure functions, runnable in a test without a server |
| `packages/contracts → anything internal` | contracts is the shared leaf |

## Runtime views, one per golden journey

### system-truth

```
Owner → `pnpm truth`
      → reads repo: git SHA, db/migrations/, route registrations, job-kind registry
      → GET /__system  @./apps/api/src/app.ts#createApp
      → buildSystemReport(routes)  @./apps/api/src/system.ts#buildSystemReport
      → SystemReport contract  @./packages/contracts/src/system.ts#SystemReport
      → diff  @./scripts/truth.mjs
      → "repo and runtime agree", or each disagreement named
```

Routes are collected as they are registered inside `createApp`, so the reported list cannot
drift from the served list. `buildSystemReport` reads the filesystem on every call rather than
caching at boot — a migration applied while the server runs would otherwise be invisible exactly
where invisibility is undetectable.

## Data

- **SQLite** at `data/knowscroll.sqlite` (gitignored), WAL, via `better-sqlite3` + Drizzle (D-001).
  **No schema exists yet.** `db/migrations/` is empty and `/__system` correctly reports
  `migrationHead: "(none)"`.
- **Media** at `/Volumes/Mrigesh SSD/knowscroll-media/` — outside the repo, always. The repo is
  public.
- The job vocabulary is declared at `@./packages/contracts/src/jobs.ts#JOB_KINDS` — ten kinds,
  the reel pipeline's stages. **No handler is registered for any of them yet**, and `/__system`
  reports the declaration rather than pretending to a capability.

## Secrets

Read from the macOS Keychain by `scripts/env.sh` into the process environment. There is no
`.env` in this repo and no code path that writes one. `/__system` reports whether a provider is
configured as a **boolean** and never the value — a journey asserts this, because the repo is
public and that response gets pasted into issues.

Present: `minimax_api_key`, `fal_api_key`, `serpdive_api_key`, `exa_api_key`.
Absent: `minimax_paygo_api_key` (only needed if T2A is not plan-covered — Q3),
`firecrawl_api_key` (only needed for JavaScript-heavy pages).

## Known environment facts that will bite a future session

- **`ls` hangs on `/Volumes/Mrigesh SSD`.** Use shell globs (`printf '%s\n' */`) or `find`.
  Every script here avoids `ls` for that reason.
- **Xcode Command Line Tools are not registered** (`pkgutil --pkg-info=com.apple.pkg.CLTools_Executables`
  returns "No receipt"), so `node-gyp` cannot compile. `better-sqlite3` works only because
  `prebuild-install` fetched a prebuilt binary. If a future install leaves
  `better_sqlite3.node` missing, the fix is:
  ```
  cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3 && npx prebuild-install
  ```
  `node:sqlite` is available unflagged on this Node (22.23.0) as a fallback, but Drizzle 0.44
  has no driver for it — the alternative would be `drizzle-orm/sqlite-proxy`.
- **Native builds need an allowlist.** pnpm 10 blocks build scripts unless named in
  `pnpm-workspace.yaml` → `onlyBuiltDependencies`. `better-sqlite3` and `esbuild` are listed.
- The SSD is **APFS**, so the SQLite file may live in the repo (D-001). Unmounting the SSD stops
  the worker; that is expected.
