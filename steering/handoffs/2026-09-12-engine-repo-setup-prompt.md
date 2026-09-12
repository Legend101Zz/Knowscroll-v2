---
status: current
authority: plan
note: the prompt that bootstraps the engine repository. Paste into a fresh session there.
---

# Set up the KnowScroll reel engine repository

You are bootstrapping a **new, empty repository** for the KnowScroll **reel creation engine**. The
design work is finished and lives in another repository. Your job is the room, not the furniture:
structure, toolchain, and the Claude Code setup — **no feature code at all**. Read this whole prompt
before touching anything.

---

## 1. What this project is

KnowScroll is a personal anti-doomscroll app for its owner and about four friends. Short vertical
videos ("reels") are researched from cited sources and generated. The **reel engine** is the machine
that turns a brief into a plan, then into approved still pictures, then into a finished video.

It is split into two pieces of work:

- **`reel-engine`** — brief → plan → approved still pictures. No video.
- **`reel-render`** — approved pictures → clips → narration → one finished video file.

**This repository will hold both, plus everything they need.** Their planning documents are still
being reviewed in the other repository and are **not** part of this setup. Do not write them, copy
them, or invent them.

**Later, this becomes part of Cutroom** — an interactive video agent, "Claude Code for video". The
reel engine is one consumer of Cutroom's core, not the whole of it. You are not building Cutroom now.
You are making sure nothing you build today has to be torn out when it arrives. See §6.

---

## 2. The steering repository, and the rules that follow you here

The other repository — path given at the end of this prompt — holds `steering/DECISIONS.md`, an
**append-only** file of 89 ratified decisions. It is the **single authority for both repositories**
and **it does not move**. This repository gets **no copy of it**. A second copy that can drift is
precisely what the whole mechanism exists to prevent.

**Read these decisions before you write any config**, because several of them constrain the setup
itself:

- **D-001** — SQLite (better-sqlite3 + Drizzle, WAL) is the database.
- **D-002** — the job queue is a table, not Redis. Jobs are rows.
- **D-005** — the Vercel AI SDK v7 is the language-model layer; the job table is the harness. Every
  model call persists a `model_receipt` row.
- **D-006** — **all** text and vision goes through **one** `LanguageModelPort`; the model id is
  recorded in every receipt.
- **D-081** — a reel is a **chain** of job rows sharing one `correlation_id`; the per-reel cap is the
  **sum** over that group.
- **D-084** — `StructuredCall` is a **call shape on** `LanguageModelPort`, never a second port.
- **D-085** — the planning code gets a **narrowed view** of the script with the truth fields absent,
  so touching them is a compile error. This is a type, not a lint rule.
- **D-086** — **one configured path** for every generated file, defaulting to a folder inside this
  repository that git ignores. Never a hardcoded absolute path.
- **D-087** — stand-in providers write **real files**, generated at run time, **never committed**.
- **D-088** — the engine is built here; steering stays there.
- **D-089** — the engine's feature files move here and the other repository stops tracking them.

**Three rules carry over and are not negotiable:**

1. **Gates before code.** A feature's four planning gates — product, architecture, program design,
   slices — must be approved by an adversarial reviewer before any implementation file for it exists.
   `reel-engine`'s gates are **revised and awaiting re-review right now**. So: **you write no
   contracts, no schemas, no pipeline code, no provider code.** Not even "just the types". The last
   review changed the port shape, the planning function's return type, the job names and two tables —
   anything written today would be rewritten.
2. **Any choice between real alternatives becomes a written decision**, with what was rejected and
   how it will be caught if violated. Not in chat, not in your head. If a setup choice here is
   genuinely forked — test runner, lint rules, module layout — **write it down in this repository's
   own `DECISIONS.md`**, which covers setup only and never contradicts the other one.
3. **Never commit** media, the SQLite file, generated artifacts, proof bundles, or secrets.

---

## 3. Use the other repository's Claude Code setup as a **reference skeleton**

Go and read how it does this, then build the equivalent **for this repository's needs**. Do **not**
copy its contents — its rules are about a design repository and most do not apply to a code
repository.

What to look at, all in the other repo:

| Path | What it is |
|---|---|
| `CLAUDE.md` | 54 lines. The rules a session must follow. Note how short it is and that it deliberately keeps architecture *out*, because long files get pruned. |
| `AGENTS.md` | **Empty — 0 bytes.** A gap, not a model. Do this one properly. |
| `.claude/settings.json` | Permissions, env, hook wiring. |
| `.claude/hooks/session-start.sh` | Runs at session start; prints the current state so a session cannot begin uninformed. |
| `.claude/hooks/stop-gate.sh` | **Refuses to end a session that did not write a journal entry.** Study this one — the pattern of a hook enforcing a ritual is the valuable part. |
| `.claude/skills/run/SKILL.md` | A recorded recipe so sessions stop inventing launch commands. |
| `scripts/*.mjs` | Nine small Node scripts: `state`, `drift`, `journey`, `proof`, `truth`, `cost`, `handoff`, `archive`, plus a shared `_lib.mjs`. |
| `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.dependency-cruiser.cjs`, `.editorconfig`, `.npmrc` | The toolchain shape. |

**Also check for anything I have not listed** — look for `.mcp.json`, `.claude/agents/`,
`.claude/commands/`, `.github/`, `.vscode/`, `.gitattributes`, and any other dotfile. Report what you
find and whether this repository wants an equivalent.

**Judgement required, not transcription.** Of those nine scripts, this repository plausibly wants
`drift` (module boundaries can only be checked where the code is) and possibly `cost`. It does **not**
want `state`, `journey`, `proof`, `handoff` or `archive` in their current form — those read a
`steering/` tree that is not here. **Decide, justify in a written decision, and do not copy a script
whose job you cannot state in one sentence.**

---

## 4. What to actually build

**The backbone, and nothing that belongs to a feature.**

- Git repository, sensible initial commit, a `.gitignore` that covers the generated-artifact folder
  (D-086), the SQLite file, `node_modules`, and build output.
- `pnpm` workspace. Node 22. TypeScript, ESM, `strict`. Internal packages export `src/index.ts`
  directly with no build step between them — match that pattern.
- **Empty package folders with a `package.json` and `tsconfig.json` each, and no source files.**
  Proposed layout, which you should challenge rather than accept:
  - `packages/contracts` — shared types. The leaf; imports nothing internal.
  - `packages/pipeline` — pure functions: stages and gates. Imports no database and no provider.
  - `packages/providers` — adapters, including the stand-ins. Writes no durable state.
  - `packages/domain` — tables, migrations, the job queue, the budget ledger.
  - `apps/worker` — the runner. The only place that knows both a stage and a table.
  - `apps/api` — submitting work and reading records. Never calls a provider.
- **Enforce the boundaries mechanically from day one.** `dependency-cruiser`, or the equivalent, with
  these forbidden edges at minimum: `pipeline → domain`, `pipeline → providers`, `pipeline → apps/*`,
  `api → providers`, `providers → domain`. In the other repository two of these were claimed in prose
  for weeks and never existed. **Assert them in a test that fails.**
- Test runner wired and proven with one trivial passing test, so the harness is known to work before
  anything real depends on it.
- Lint and format config.
- A `README.md` saying what this is, what it is not, and where the decisions live.
- A `CLAUDE.md` for this repository: the rules, the layout, the boundaries, the environment traps,
  and an explicit statement that gates precede code.
- An `AGENTS.md` that is actually written.

**Schema files:** you may create the **migration tooling and its folder structure** (drizzle config,
an empty migrations directory, the npm scripts). You may **not** author the tables — those are the
feature's slice 1 and are awaiting review.

---

## 5. Modularity is a hard requirement, not a preference

Each part must be independently workable, tweakable and testable:

- **Every package tests on its own**, with no database, no network and no sibling package running.
  The pure-function rule exists for this: a stage takes inputs and returns a record; something else
  decides what is written.
- **Dependencies point one way only**, and the check in §4 is what keeps it true.
- **Anything that touches the outside world sits behind one named port**, with a stand-in
  implementation beside it. One port per concern — one for the language model (D-006, D-084), one for
  images, one for the filesystem.
- **No package reaches into another's internals.** Only through `src/index.ts`.
- A new contributor should be able to delete `packages/providers`, run the pipeline's tests, and have
  them pass.

---

## 6. Cutroom is coming; do not paint it into a corner

Cutroom is an interactive video agent. The reel engine will become **one consumer of its core**,
not the engine itself. Whether it is built on an existing agent framework (`pi` is the live candidate)
or written from scratch is **an open question, deliberately unanswered** — it is not due yet.

What that means for you today:

- **Keep the batch runner separate from the pipeline.** A step that makes a plan should not know
  whether it was called by a queued job or by a person typing.
- **Keep every model call behind the one port.** This is the single thing that keeps the framework
  question cheap to answer later, and it is expensive to retrofit.
- **Do not install an agent framework** and do not shape the repository around one.
- Leave room for a future `apps/cli` or `packages/core` without implying they exist.

---

## 7. Files to move from the other repository

**Move these three.** They are the engine's finished design and its invariants, and the engine
repository should be self-contained in them:

- `docs/founding/reel-creation-engine/VideoGenerationFlow.md` — the full pipeline, L0 to L6.
- `docs/founding/reel-creation-engine/multi-reel-pipeline.md` — how many reels, at what cost.
- `docs/founding/reel-creation-engine/contentions.md` — **invariants I-1 to I-20** and the open
  measurements. Most load-bearing of the three.

Preserve their front matter (`status:`, `authority:`). Put them somewhere sensible, such as
`docs/design/`.

**Do NOT move, and do not copy:**

- `steering/DECISIONS.md` — stays there, authority for both (D-088).
- `steering/features/reel-engine.md` and `reel-render.md` — **under review, not finalised.** They
  come later, once their gates are approved.
- `steering/QUESTIONS.md`, `JOURNAL.md`, `STATE.md`, `SYSTEM.md`, `BUDGET.md` — the steering system
  stays there.
- `docs/founding/reel-creation-engine/handoff.md` — a session record about work done in *that*
  repository.
- `docs/founding/video-harness/**` — Cutroom material, all still marked `proposed`. Reference only.
- `docs/founding/core-engine/**` — a different subject entirely.
- `docs/design/**` — interface design, not the engine.

---

## 8. Environment traps, learned the hard way

- **`pnpm` is not on this machine's PATH.** Run scripts directly: `node scripts/whatever.mjs`.
- **Windows, CRLF working tree.** `sed`, `awk` and `grep` in Git Bash **strip `\r` on read**, so they
  lie about line endings. Check with byte counts: `tr -cd '\r' | wc -c` against `tr -cd '\n' | wc -c`.
  A whole afternoon was lost to a regex that could not match a line ending in `\r`, because `\r` is a
  JavaScript line terminator and `.` does not match it.
- **Paths must not be absolute or platform-specific.** The other repository hardcoded a macOS media
  path that cannot exist on Windows, and a ratified test depended on it. D-086 exists because of it.

---

## 9. What "done" looks like

1. The repository exists, installs, type-checks, lints, and runs one trivial passing test.
2. The boundary rules are enforced by a check that **fails when violated** — demonstrate it failing.
3. Claude Code is set up: `CLAUDE.md`, `AGENTS.md`, `.claude/` with whatever hooks and skills you
   justified, and a clear statement of how this repository reads the decisions in the other one.
4. The three design documents are moved, with their front matter intact.
5. A short `DECISIONS.md` here, covering the setup choices you made and what you rejected.
6. **No feature code exists.** No contracts, no tables, no stages, no providers.
7. A written note of anything you found in the other repository's Claude Code setup that I did not
   list, and whether this repository should have it.

**Ask before you assume.** If a choice is genuinely forked and the answer changes the work, ask me
rather than picking and reporting afterwards. That failure has already cost this project a session.

---

## 10. Paths

- **Steering repository (read-only for you, the authority):** `C:\Users\XZNON\Knowscroll-v2`
- **This new engine repository / Cutroom project folder:** _[owner fills in]_
