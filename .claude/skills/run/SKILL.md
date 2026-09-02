---
name: run
description: Launch KnowScroll (web + api + worker) exactly the way every session launches it. Use when asked to run, start, restart, or screenshot the app, or to confirm a change works in the real app rather than only in tests.
---

# Running KnowScroll

**Do not invent a launch command.** This is the recorded recipe so that every session starts the
app identically and a journey never passes against a server left running from an older commit.

## Before anything

```bash
cd "/Volumes/Mrigesh SSD/Knowscroll-v2"
source scripts/env.sh          # Keychain -> environment. Nothing runs without this.
```

`scripts/env.sh --check` lists which keys are present without printing any value.

The Mac must stay awake or the worker stops mid-job:

```bash
caffeinate -dims &
```

## Start

```bash
pnpm --filter @knowscroll/api start        # http://127.0.0.1:8787
pnpm --filter @knowscroll/worker start     # no port; polls the job table every 500ms
pnpm --filter @knowscroll/web dev          # http://127.0.0.1:5173
```

Ports: **api 8787**, **web 5173**. The worker has no port.

For a journey, do **not** start the API by hand — `playwright.config.ts` starts it with
`reuseExistingServer: false` on purpose, so a stale server cannot make a journey lie.

## Verify it is actually up

```bash
curl -s http://127.0.0.1:8787/health          # {"ok":true}
curl -s http://127.0.0.1:8787/__system | jq   # the runtime's own account of itself
pnpm truth                                     # compares that account against this repo
```

`pnpm truth` is the real check. A green `/health` only proves a process is listening.

## Seed and migrate

```bash
pnpm db:migrate
pnpm db:seed
```

## On a phone

The owner reviews on an iPhone; a reel that looks right in a desktop browser proves nothing
about the decoder limits that actually matter (three mounted `<video>` elements, media-pool
blessing on first tap).

```bash
tailscale serve --bg 5173      # owner, over the tailnet
```

Friends use Tailscale Funnel, or Cloudflare Tunnel + Access if the owner has a domain — see
QUESTIONS.md Q4, still open.

## When it will not start

- **`Cannot find module 'better_sqlite3.node'`** — Xcode CLT is not registered on this machine,
  so `node-gyp` cannot compile and pnpm's install step falls through silently. Fetch the
  prebuilt binary:
  ```bash
  cd node_modules/.pnpm/better-sqlite3@*/node_modules/better-sqlite3 && npx prebuild-install
  ```
- **`Ignored build scripts`** — a native package is not allowlisted. Add it to
  `pnpm-workspace.yaml` → `onlyBuiltDependencies`, then `pnpm install`. Putting it in
  `package.json`'s `pnpm` key does nothing on pnpm 10.
- **`ls` hangs** on `/Volumes/Mrigesh SSD`. Use `find` or a shell glob. This is the volume, not
  the repo.
- **The worker died silently** — the SSD probably unmounted. That stops the worker by design.
