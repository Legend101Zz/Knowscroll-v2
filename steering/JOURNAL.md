---
status: current
authority: reference
---

# Journal

**APPEND-ONLY.** A changelog with the *why* attached. One entry per session. Git records what
changed; this records the decision, the product consequence, and the runtime observation that
made the change meaningful — the three things a diff cannot carry.

Format: `## date — session name` then `intent · changed · observed · why · next`.

---

## 2026-09-03 — session 00, founding

**Intent.** Build the steering system before any product code, prove it on a throwaway slice,
and record every day-one decision so that later sessions inherit constraints rather than
reconstructing a different project.

**What I believed at the start** (there was no STATE to recite, so this is the recitation):
KnowScroll is a personal anti-doomscroll app for the owner and about four friends — Reels and
Scrolls researched and generated from cited sources, and a universe that grows from what the
person actually did. Two things are equally the product: the reel pipeline (MiniMax H3 through
fal, with research, witness and reconciler gates) and the steering system that lets the project
survive dozens of sessions. The target is the whole of README.md in its own order; sequencing is
the only freedom. Machine: M4, 24 GB, Node 22.23, ffmpeg 8.1.2, SSD at `/Volumes/Mrigesh SSD`
with 649 GB free, APFS.

**Changed.**
- Cloned `Legend101Zz/Knowscroll-v2` to the SSD. Wrote `.gitignore` *first* — the repo is public
  and media, the SQLite file, proof bundles and observation exports must never enter it.
- pnpm monorepo: `apps/{web,api,worker}`, `packages/{contracts,domain,pipeline,providers,ui}`,
  `db/`, `journeys/`, `proof/`, `steering/`, `docs/`, `scripts/`. Internal packages export
  `src/index.ts` directly, so there is no build step between them.
- Steering system: `CLAUDE.md` (+ `AGENTS.md` symlink), `DECISIONS.md` (D-001…D-018),
  `QUESTIONS.md`, `BUDGET.md`, `SYSTEM.md`, this journal, and eight commands —
  `truth · state · journey · proof · drift · archive · handoff · cost`.
- Hooks: `session-start.sh` (registered for startup **and compact**, so state survives a context
  reset) and `stop-gate.sh` (exit 2 unless the journal was touched and every `verified` feature
  has a passing proof manifest dated today).
- Copied the founding docs into `docs/founding/` read-only with authority front matter, plus the
  design sets and the four research docs.
- Built the C.6 throwaway slice: `GET /__system`, the `SystemReport` contract, `pnpm truth`, a
  feature file with all four gates, and a journey with four assertions.

**Observed.**
- **All four provider keys are already in Keychain** — `fal_api_key`, `serpdive_api_key` and
  `exa_api_key` too, not just MiniMax. Part I expected three of these to be missing. Phase 0.2
  can run for real, and the credible-opposition pass (D-010) is live from day one.
- **`ls` hangs on the SSD volume.** Shell globs and `find` work. Every script avoids `ls`.
- **Xcode CLT is not registered**, so `node-gyp` cannot compile. `better-sqlite3` loads only
  because `prebuild-install` found a cached prebuilt binary; `pnpm install`'s own attempt
  silently fell through to a failing `node-gyp`. Recovery command recorded in `SYSTEM.md`.
  `node:sqlite` works unflagged on Node 22.23 but Drizzle 0.44 has no driver for it.
- **pnpm 10 blocks native build scripts** unless named in `pnpm-workspace.yaml` →
  `onlyBuiltDependencies`. Putting them in `package.json`'s `pnpm` key did nothing.
- `/__system` reported `gitSha: "unknown"` before the first commit existed. That was the first
  genuinely useful thing it said: it does not pretend to know what it cannot read.
- Research on the four docs surfaced three schema facts that would have broken the reel pipeline
  silently, all recorded in D-018: **`image-to-video` has no `aspect_ratio` field** (a missing or
  non-vertical keyframe yields a 16:9 clip, which for a vertical-reel product is the whole
  product wrong); **`text-to-video` and `image-to-video` never return a seed**, so seeds must be
  caller-generated to be reproducible; and **`minimax/h3-max-turbo/reference-to-video` does not
  exist (404)** — the only reference path bills at double the workhorse rate.

**Why.** The founding brief names four failure modes and asks for the system that prevents them
before any product code. Failure C (no shared steering object) is the one no existing tool
solves, so the feature file carries both a four-gate plan and live steering state, and every
`Divergence` line names the first broken boundary rather than a stack trace. The decisions were
written on day one specifically so that a later session inherits a constraint instead of
re-deriving a different answer — Failure B is the expensive one.

**Next.** Close the C.6 loop with a child session, then Phase 0.2's provider spikes against the
keys that are actually present, then the day-one schema plan.
