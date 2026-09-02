---
status: current
authority: research
note: read-only source research, 2026-09-03.
---

# Steering-system research: catalog of prior art for failure modes A–D

Date: 2026-09-03. Method: WebFetch of primary sources (READMEs via raw.githubusercontent.com, official docs, engineering posts) plus WebSearch for items without a known canonical URL.

Provenance legend used throughout:
- **READ** — the primary page/README was fetched and summarised; claims are grounded in it.
- **SEARCH** — only search-result snippets were seen; treat details as approximate.
- **INFERRED** — my own inference/synthesis, not stated by any source.

Failure modes (from the brief):
- **A** Owner loses the system (which migration is live, who owns what, what the last N sessions changed and why, which doc is current, what prod executes).
- **B** Every session reconstructs a different project (lossy per-session model; half-migrations compound).
- **C** No shared steering object (desired outcome / chosen architecture / expected runtime path / evidence / divergence point / pending human decisions).
- **D** Verification proves the wrong thing (unit/typecheck/build/endpoint-exists instead of the end-to-end product journey).

---

## 1. Spec-driven agent workflows

### 1.1 github/spec-kit — READ
- URL: https://github.com/github/spec-kit
- What: GitHub's spec-driven-development toolkit; `specify init` scaffolds `.specify/` (templates, presets, extensions) and `specs/`; slash commands `/speckit.constitution`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement`, `/speckit.clarify`, `/speckit.analyze`, `/speckit.checklist`, and notably **`/speckit.converge`** ("assessment comparing codebase against spec/plan/tasks; appends remaining work as new tasks").
- Modes: B (constitution + persisted spec/plan/tasks give every session the same anchor), C partial (spec/plan/tasks per feature, but no runtime-path/evidence/divergence fields), A weak.
- Borrow: the **converge** ritual (periodic code-vs-spec reconciliation that emits tasks rather than silently drifting); the constitution file as a tiny invariant set; `/speckit.analyze` cross-artifact consistency check.
- Avoid: the full phase-gate ceremony for a solo owner; it is "spec-first" (spec launches work, then code becomes truth again — SEARCH, glukhov.org) unless you deliberately run converge.
- Maturity: v1.0.0 one year after first commit; 30+ agents supported; GitHub-backed.

### 1.2 OpenSpec (Fission-AI/OpenSpec) — READ
- URL: https://github.com/Fission-AI/OpenSpec
- What: lighter SDD. Layout `openspec/specs/` (baseline requirements), `openspec/changes/<name>/{proposal.md, design.md, tasks.md, specs/ (deltas)}`, `openspec/changes/archive/<timestamped>/`. Commands `openspec init|update|validate|list`; `/opsx:explore`, `/opsx:propose`, `/opsx:apply`, `/opsx:archive`.
- Modes: **A + B** strongly via the *delta + archive* mechanism: a change only carries its delta; `archive` folds the delta into baseline specs and moves the change folder out of the active set, so "which doc is current vs abandoned plan" is answered structurally. C partial.
- Borrow: **delta-then-archive lifecycle**; `openspec validate`; the explicit "active changes" list (`openspec list`) as the answer to "what is in flight".
- Avoid: letting `changes/` accumulate without archiving (search results note community "archive" extensions exist precisely because of accumulation — SEARCH).
- Maturity: MIT, 30+ tools; ~52k stars as of June 2026 (SEARCH, braingrid); Node 20.19+.

### 1.3 Kiro specs + steering — READ
- URLs: https://kiro.dev/docs/specs/ , https://kiro.dev/docs/steering/
- What: `.kiro/specs/<feature>/{requirements.md (EARS), design.md, tasks.md}`; `.kiro/steering/{product.md, tech.md, structure.md}` with front-matter inclusion modes `always | fileMatch | manual | auto`. Steering guidance: "Explain why decisions were made, not just what the standards are."
- Modes: B (steering files = stable per-session anchor), C partial.
- Borrow: the **three-file steering split** (product/tech/structure) and **path-scoped inclusion** (same idea as Claude Code `.claude/rules/` with `paths:`); the "why, not just what" rule.
- Avoid: IDE lock-in (Kiro is an AWS IDE).
- Maturity: AWS product; docs mature.

### 1.4 BMAD-METHOD — README READ (thin); story-file details from gist READ
- URLs: https://github.com/bmad-code-org/BMAD-METHOD ; https://gist.github.com/k9ert/fae9ca47568bf8f64310565db0e4f579
- What: multi-agent agile method. Docs `docs/prd.md`, `docs/architecture.md`, sharded `docs/epics/`, `docs/stories/*.md`. Story file sections: Story, Acceptance Criteria, Tasks (checkboxes), **Dev Notes**, Testing, **Dev Agent Record** (Completion Notes, Debug Log References, File List), QA Results, Change Log, Status (Draft→Approved→InProgress→Done). Cycle: SM agent writes story → Dev agent (fresh context) implements → QA agent reviews. "Fresh context windows prevent pollution, documents provide persistence."
- Modes: B (each session loads only its story + standards), C partial (story = per-feature object with evidence-ish fields), A weak.
- Borrow: the **Dev Agent Record** idea — a per-feature slot where the executing session writes what it did, which files, and debug references; the fresh-context-per-role handoff.
- Avoid: role theatre (PM/architect/SM personas) for a solo owner; note layout above is from the v4-era gist and BMAD has since restructured (INFERRED).
- Maturity: large community; README currently marketing-heavy.

### 1.5 Agent OS (buildermethods) — site READ (thin), layout SEARCH
- URL: https://github.com/buildermethods/agent-os
- What (v3): `agent-os/product/{mission.md, roadmap.md, tech-stack.md}`; `agent-os/specs/{YYYY-MM-DD-HHMM-slug}/{plan.md, shape.md, standards.md, references.md, visuals/}`; `standards/` discovered from the codebase; commands under `commands/agent-os/` (e.g. `shape-spec.md`). Note: the exact slash-command names in the brief (`/plan-product` etc.) were not confirmed on the page.
- Modes: B (standards injected on demand), C weak.
- Borrow: **"discover standards from the codebase"** as a one-time bootstrap so the steering docs describe what exists rather than what was intended.
- Avoid: dated spec folders with no archive step (INFERRED: same accumulation risk as spec-kit).
- Maturity: v3; single-maintainer product with community.

### 1.6 Taskmaster (eyaltoledano/claude-task-master) — READ
- URL: https://github.com/eyaltoledano/claude-task-master
- What: `.taskmaster/tasks/tasks.json` (+ per-task md), `.taskmaster/docs/prd.txt`; commands `parse-prd`, `next`, `expand`, `set-status`, `update`, `research`; MCP server with 36 tools (selective loading).
- Modes: B partial (task state persists), nothing for A/C/D.
- Borrow: `next` (single "what now" answer) and tool-set tiering to save context.
- Avoid: a JSON task DB as the *only* memory — it holds status, not rationale or evidence (INFERRED).
- Maturity: npm, Discord, MIT + Commons Clause.

### 1.7 Backlog.md (MrLesk) — READ
- URL: https://github.com/MrLesk/Backlog.md
- What: `backlog/tasks/task-N - title.md`, `backlog/docs/`, `backlog/decisions/`, `backlog/config.yml`; task schema separates **Acceptance Criteria** (what done looks like), **Implementation Plan** (reviewed before code), **Implementation Notes** (progress), Definition of Done; CLI `backlog task create|edit|list`, `backlog board`, `backlog browser`, `backlog decision create`, `backlog search`. Three human checkpoints: review spec → approve plan → review code. Dogfooded.
- Modes: C partial (best-in-class separation of outcome vs plan vs notes), A partial (decisions folder), B.
- Borrow: the **AC / plan / notes three-way split** and the *plan-approved-before-code* checkpoint; markdown-in-git, zero server.
- Avoid: kanban UI as a substitute for evidence — "Done" is still a status flag, not a proof link (INFERRED).
- Maturity: MIT; npm/brew/nix; MCP for Claude Code, Codex, Gemini CLI, Kiro.

### 1.8 beads (steveyegge/beads) — READ
- URL: https://github.com/steveyegge/beads
- What: dependency-aware issue graph for agents. Now Dolt-backed (`.beads/`, JSONL export is interchange only). Dependency types `blocks`, `related-to`, `parent-child`, `duplicates`, `supersedes`, **`discovered-from`** (audit trail). Commands `bd init`, `bd create`, **`bd ready`** (no open blockers), `bd update --claim`, `bd show`, **`bd prime`** (inject workflow context + memories, ~1–2k tokens), `bd remember`, `bd close`, `bd setup claude` (installs hooks, updates AGENTS.md). Explicit critique: markdown MEMORY.md "decays"; old closed tasks are compacted.
- Modes: A (discovered-from lineage; supersedes), B (`bd prime` = same tiny context every session), C weak, D none.
- Borrow: **`ready` semantics** (unblocked work list), **`discovered-from`** links (why a task exists), the `prime` pattern (small, deterministic session-start injection).
- Avoid: adopting the Dolt dependency for a solo project; JSONL is no longer source of truth.
- Maturity: brew/npm/PyPI; schema version guards; ecosystem of UIs.

### 1.9 Conductor (Google Labs, gemini-cli-extensions/conductor) — READ
- URL: https://github.com/gemini-cli-extensions/conductor
- What: "context-driven development": `conductor/{product.md, product-guidelines.md, tech-stack.md, workflow.md, tracks.md, code_styleguides/}` and `conductor/tracks/<id>/{spec.md, plan.md, metadata.json}`; commands `/conductor:conductor-setup|new-track|implement|status|review|revert` (revert is git-aware by *phase*, not commit). Supports Claude Code.
- Modes: B (context as managed artifact), C partial (track = spec+plan+metadata), A partial (status/review).
- Borrow: **tracks.md** as the single index of in-flight work; **review** (audit completed work vs spec) and **phase-level revert**.
- Avoid: nothing specific; still young.
- Maturity: Google Labs extension; early.

### 1.10 Ralph Wiggum loop (ghuntley) — READ
- URL: https://ghuntley.com/ralph/
- What: `while :; do cat PROMPT.md | claude-code; done`. State lives on disk: `PROMPT.md`, `fix_plan.md` (prioritised list incl. learnings), `specs/*`, `AGENT.md` (how to build/test), git tags. "Only one thing" per iteration; backpressure = tests/compile/static analysis; "search codebase before assuming not implemented"; "no placeholder implementations".
- Modes: B (files-on-disk are the only state), D partial (backpressure), A/C none.
- Borrow: **one task per loop**, **files-on-disk as sole state**, the "search before assuming" rule (directly targets half-migration duplication).
- Avoid: author says "no way in heck would I use Ralph in an existing code base"; expect `git reset --hard` mornings.
- Maturity: technique, widely copied; greenfield only.

### 1.11 Anthropic — Effective harnesses for long-running agents — READ
- URL: https://www.anthropic.com/engineering/effective-harnesses-for-long-running-agents
- What: names exactly the failure modes: context loss between sessions, premature "done", half-implemented features left undocumented, unit tests instead of user-simulation. Mechanisms: **initializer agent** creates `init.sh`, baseline commit, `claude-progress.txt`; **`feature_list.json`** (200+ granular features with `passes: false`, "unacceptable to remove or edit tests"); **session-start ritual**: `pwd` → read git log + progress file → pick highest-priority incomplete feature → `init.sh` → run a basic e2e → fix broken state *before* new work; browser automation (Puppeteer MCP) with screenshots before marking complete; one feature per session.
- Modes: **A, B, D** directly; C partial (feature list is outcome-level, no architecture/divergence).
- Borrow: the whole session-start ritual; `passes:false` feature ledger; "fix broken state before new features"; e2e-before-done.
- Avoid: none; note no quantitative results reported.
- Maturity: engineering post; the same pattern is now codified in the Claude platform memory-tool docs (1.13).

### 1.12 Anthropic — Effective context engineering for AI agents — READ
- URL: https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents
- What: context rot; just-in-time retrieval via lightweight identifiers (paths/URLs); compaction; **structured note-taking** (NOTES.md / to-do lists persisting outside context); sub-agents returning 1–2k-token summaries.
- Modes: B.
- Borrow: keep the steering entrypoint *small* and *pointer-based*; sub-agent research returns summaries, not file dumps.
- Maturity: engineering post.

### 1.13 Anthropic memory tool — "Multisession software development pattern" — READ
- URL: https://platform.claude.com/docs/en/agents-and-tools/tool-use/memory-tool
- What: initializer session sets up progress log + feature checklist + startup-script reference; each session opens by reading them; end-of-session updates the progress log. Key principle quoted: "Mark a feature complete only after end-to-end verification confirms it works, not when the code is written." Auto-injected system text: "ASSUME INTERRUPTION: Your context window might be reset at any moment, so you risk losing any progress that is not recorded in your memory directory."
- Modes: A, B, D.
- Borrow: the "assume interruption" stance and the completion rule verbatim.

### 1.14 HumanLayer — Advanced Context Engineering for Coding Agents (ACE-FCA) — READ
- URL: https://github.com/humanlayer/advanced-context-engineering-for-coding-agents
- What: Research → Plan → Implement; "frequent intentional compaction" (keep utilisation 40–60%); artifacts: research docs, plan docs, progress notes in `thoughts/shared/`; commands in `.claude/commands/`; human review at research/plan ("a bad line of a plan could lead to hundreds of bad lines of code"); context priorities: correct → complete → minimal noise → on-trajectory.
- Modes: B, C partial (plan doc is reviewed steering), A partial.
- Borrow: **compact status back into the plan** as phases verify; human review at plan level.
- Avoid: nothing; note results are anecdotal ($12k/month Opus, 35k LOC in 7h).

### 1.15 HumanLayer — 12-factor agents — READ
- URL: https://github.com/humanlayer/12-factor-agents
- What: factors 3 (own your context window), 5 (unify execution state and business state), 9 (compact errors into context), 10 (small focused agents), 12 (stateless reducer).
- Modes: B (own context), A (unified state).
- Borrow: factor 5 — the steering object *is* the execution state; do not keep a separate chat-only state.

### 1.16 Claude Code native primitives (best practices, memory, hooks, /goal, /verify, sessions, context window) — all READ
- URLs: https://code.claude.com/docs/en/best-practices , /memory , /hooks , /goal , /skills , /sessions , /context-window
- Facts that matter for steering:
  - CLAUDE.md: keep under 200 lines; loaded every session; `/doctor` trims content derivable from code (directory layouts, architecture overviews) and keeps "pitfalls, rationale, conventions". Include table explicitly lists "Architectural decisions specific to your project" and excludes "Information that changes frequently" and "File-by-file descriptions".
  - `.claude/rules/*.md` with `paths:` front matter = path-scoped context. `@path` imports load at launch (do not save context).
  - Auto memory: `~/.claude/projects/<project>/memory/MEMORY.md` (first 200 lines/25KB) — **machine-local, not in the repo**.
  - What survives `/compact`: project-root CLAUDE.md, unscoped rules, auto memory, the plan-mode plan (re-injected from disk), up to five recently touched files, **SessionStart hooks matching the `compact` source** re-run and their output is added.
  - Hooks: `SessionStart` stdout becomes context; `PreCompact`/`PostCompact`; `Stop` hook exit code 2 blocks the turn (harness overrides after 8 consecutive blocks); `SessionEnd` receives `transcript_path`; `TaskCompleted`; `InstructionsLoaded`.
  - `/goal <condition>`: a separate small model re-evaluates after every turn; "write the condition as something Claude's own output can demonstrate"; restored on resume; works with `claude -p`.
  - `/verify`, `/run`, `/run-skill-generator`: verify against the running app "without falling back to tests or type checks"; records the launch recipe to `.claude/skills/run-<name>/` or `.claude/skills/verify/SKILL.md`.
  - Best-practices quotes: "Have Claude show evidence rather than asserting success: the test output, the command it ran and what it returned, or a screenshot"; "If you can't verify it, don't ship it"; adversarial reviewer subagent "sees only the diff and the criteria… not the reasoning that produced the change".
  - Sessions: transcripts at `~/.claude/projects/<project>/<session-id>.jsonl` — format "internal… changes between versions, so scripts that parse these files directly can break"; use `/export` or `SessionEnd` `transcript_path` instead. `/rename`, `--resume <name>`, `/branch`.
- Modes: B (hooks + rules), D (`/goal`, Stop hook, `/verify`, evidence rule), A partial (session naming/export).
- Borrow: SessionStart hook as the *deterministic* session anchor (CLAUDE.md is advisory; hooks are not); Stop-hook gate; `/goal` with a journey command as condition; `/verify` recipe file.
- Avoid: storing steering truth in auto memory; parsing `.jsonl`; bloated CLAUDE.md.

### 1.17 AGENTS.md / Cursor rules — READ
- URLs: https://agents.md/ , https://cursor.com/docs/context/rules
- What: AGENTS.md — open format, 60k+ projects, nested files where "closest one takes precedence" (OpenAI monorepo has 88). Cursor: `.cursor/rules/*.mdc` with `alwaysApply | description | globs`; four rule types; <500 lines; supports nested AGENTS.md. Claude Code reads CLAUDE.md, not AGENTS.md; `@AGENTS.md` import or symlink bridges them.
- Modes: B.
- Borrow: one instruction file, symlinked/imported for every harness, so *all* harnesses read the same steering entrypoint.

### 1.18 Manus — Context engineering lessons — READ
- URL: https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus
- What: filesystem as unlimited external memory; **recitation** — agent rewrites `todo.md` step by step so goals stay in recent attention; keep errors in context; avoid few-shot rut.
- Modes: B, C partial.
- Borrow: recitation — have the session restate the steering object's "current divergence / next step" before each major action (INFERRED application).

---

## 2. Architecture-truth-as-code

### 2.1 ADR tooling: adr-tools, log4brains, MADR — READ
- URLs: https://github.com/npryce/adr-tools , https://github.com/thomvaill/log4brains , https://adr.github.io/madr/
- adr-tools: `adr init`, `adr new`, `adr new -s N` (supersedes and updates old status); `doc/adr/NNNN-title.md`. README shows a Travis badge — maintenance appears dormant (INFERRED).
- log4brains: `log4brains init|adr new|preview|build`; `docs/adr/YYYYMMDD-title.md` (no numbering conflicts); metadata from git history; MADR default; static site.
- MADR 4.0.0 (2024-09-17): sections Context and Problem Statement, Decision Drivers, Considered Options, Decision Outcome, Consequences, **Confirmation** ("how compliance will be validated… design reviews or architectural testing"), Pros/Cons, More Information; front matter `status | date | decision-makers | consulted | informed`.
- Modes: A (rationale history; supersession), C partial (Confirmation = link decision → verifiable check).
- Borrow: MADR's **Confirmation** field (the bridge from decision to fitness function / journey test); `-s` supersession; date-based file names.
- Avoid: numbered ADRs in a multi-worktree repo (conflicts); adr-tools' dormancy.

### 2.2 ADRs / decision logs written *for* agents — all READ
- BrainGrid, "ADRs for AI coding agents": https://www.braingrid.ai/blog/architecture-decision-records-for-ai-coding-agents — five fields (Title, Status, Context, Decision, Consequences incl. rejected alternatives); `docs/decisions/`; CLAUDE.md/AGENTS.md instructs "read docs/decisions before architectural changes; write a record when making consequential decisions"; never edit accepted records, supersede; limitation: ADRs are backward-looking, pair with acceptance criteria.
- engincanveske, "decision-log.md": https://engincanveske.substack.com/p/decision-log-md-gives-your-ai-sessions-memory — per-entry **Chose / Why / Rejected** with date; append-only; CLAUDE.md line: "Before starting any task related to a feature listed below, read the corresponding decision-log.md and treat every entry as a hard constraint." Solves re-litigation and silent overwrite.
- Addy Osmani, "Automated decision logs": https://addyosmani.com/blog/automated-decision-logs/ — prompt "keep a log of what, why and how you did what you did in fyi.md. Keep it updated"; caution "Don't trust, verify. Regularly review the log."
- BRAIN.md: https://projectbrain.md/ — `brain/` with six root pages (background, architecture, flow, mindmap, stack, roadmap) + `pages/` each holding `compiled_truth` + `timeline` (decision/evidence/reversal/note); `brain update-truth --id <page>` atomically rewrites truth *and* appends a timeline entry; `brain lint-links`; `brain install-hooks` (SessionStart for Claude Code); Apache-2.0; skills for Claude Code/Codex/Cursor/Pi/OpenCode.
- Modes: **A** (all), B (constraints re-read each session), C partial (BRAIN's compiled_truth + timeline is the closest thing found to "current truth + evidence chain" per topic).
- Borrow: **Chose/Why/Rejected** as the minimal entry shape; the "treat entries as hard constraints" instruction; BRAIN's **compiled_truth + timeline** pairing (current state and history in one page, atomically updated).
- Avoid: free-form "fyi.md" that grows unbounded with no supersession (INFERRED); BRAIN's own CLI unless you want its whole protocol.

### 2.3 C4 / Structurizr DSL — READ
- URLs: https://docs.structurizr.com/dsl , https://c4model.com/diagrams/dynamic
- What: `workspace.dsl` → model (softwareSystem/container/component/relationships) → views (context/container/component/**dynamic**/deployment). Dynamic diagram = "how elements… collaborate at runtime to implement a user story… numbered interactions"; use sparingly. Java "component finder" can discover components from code. Structurizr Lite is EOL; CLI remains.
- Modes: A (ownership map), **C** (dynamic view = "expected runtime path" for a feature).
- Borrow: the *container list with ownership* and a **dynamic/sequence view per journey**; text DSL in git so agents can diff it.
- Avoid: full Structurizr toolchain for a solo project — a Mermaid `sequenceDiagram` in the feature file gives the same C-value at zero tooling cost (INFERRED).

### 2.4 arc42 — READ
- URL: https://arc42.org/overview
- What: 12 sections; the relevant ones: 5 Building Block View, **6 Runtime View**, **7 Deployment View**, 9 Architecture Decisions, **11 Risks & Technical Debt**; "document what matters… rather than filling every section".
- Modes: A, C (runtime view).
- Borrow: section names 6/7/11 as headings in the architecture file — "Runtime view" and "Deployment view" are exactly what an owner loses in A.
- Avoid: the other nine sections.

### 2.5 Fitness functions: dependency-cruiser, eslint-plugin-boundaries, ArchUnit — READ
- URLs: https://github.com/sverweij/dependency-cruiser , https://github.com/javierbrea/eslint-plugin-boundaries , https://www.archunit.org/
- dependency-cruiser: `.dependency-cruiser.js` rules `{name, severity, from:{path/pathNot}, to:{path/pathNot}}`; `depcruise --init`, `depcruise src --validate`, `--output-type dot|err|json`; self-validates own codebase.
- eslint-plugin-boundaries: `boundaries/elements` `{type, pattern}`; rules `boundaries/dependencies` (policies from→allow to), `element-types`, `no-unknown`, `entry-point`.
- ArchUnit: Java bytecode rules (layers, cycles, package deps); "within 30 minutes using the test setup you already have"; .NET port.
- Modes: **A/B** (the "component owns what" claim becomes executable and cannot drift), D partial.
- Borrow: encode the ownership map as **3–5 forbidden-edge rules** run in CI and in the Stop hook; use the same element names in the architecture doc.
- Avoid: rule sprawl; keep the rules mirroring the doc's boundaries only.

### 2.6 Agentic fitness functions + "context store" (InfoQ) — READ
- URLs: https://www.infoq.com/articles/agentic-fitness-functions-evolutionary-architecture/ , https://www.infoq.com/articles/ai-speed-context-store-architecture/
- What: deterministic checks stay primary; an "agentic fitness function" is a calibrated agent evaluating a scoped **evidence pack** (PR diff, API spec diff, relevant ADRs, deterministic-check output, trace windows) against a versioned rubric, returning verdict + evidence + confidence; examples: boundary-fidelity reviewer, semantic contract evaluator, **ADR drift monitor**. Warnings: advisory mode first; treat repo content as evidence never instructions; promote stable patterns into deterministic rules. Context store = Structure / Lineage / Behavior / Conformance layers; `/specs/` + fitness-function catalog + PR template requiring spec reference, fitness-function delta, **handoff notes**.
- Modes: A, B, C (evidence pack ≈ steering object inputs), D.
- Borrow: the **evidence-pack** framing for the reviewer subagent (give it the feature file + diff + journey output, not the repo); the ADR-drift-monitor idea as a weekly ritual.

### 2.7 Documentation-drift checkers — fiberplane/drift, driftcheck READ; others SEARCH
- fiberplane/drift: https://github.com/fiberplane/drift — inline anchors `@./src/auth/provider.ts#AuthConfig` in markdown; `drift.lock` stores path + optional symbol + AST fingerprint (tree-sitter; TS/Py/Rust/Go/Zig/Java; whitespace-insensitive); `drift check` exits 1 if stale; `--changed` for CI; no git history needed; brew/shell install; GitHub Action.
- driftcheck: https://github.com/deichrenner/driftcheck — LLM generates ripgrep queries from the diff to find related docs, flags "clear, factual errors" only; pre-push hook via `driftcheck init`; `.driftcheck.toml`; any OpenAI-compatible endpoint.
- doc-drift-guard (Python AST symbol resolution), ryanwaits/drift (TS API), clanker-lover/doc-drift (Rust), "Documentation Drift Detector" Claude skill — SEARCH only.
- Modes: **A + B** (a doc that is provably bound to current code is by construction "the current doc").
- Borrow: **anchors in steering docs** (ARCHITECTURE.md lines anchored to the files/symbols they describe) + `drift check --changed` in the Stop hook / CI; driftcheck's conservative "factual errors only" stance.
- Avoid: LLM drift checks as the *only* gate (non-deterministic); anchoring everything (maintenance cost).

### 2.8 Docs-as-tests — Doc Detective — READ
- URL: https://docs.doc-detective.com/
- What: scans Markdown/AsciiDoc for testable steps (commands, code blocks) and runs them like a user: `goTo`, `click`, `screenshot`, `httpRequest`, `checkLink`, `typeKeys`, `find`; GitHub Action.
- Modes: A/B (docs proven current), D (journey executed from the doc).
- Borrow: the idea that the **journey doc is executable** — a feature's "expected runtime path" can carry runnable steps.
- Avoid: as primary e2e runner; Playwright/agent-browser are stronger.

### 2.9 Diátaxis — READ
- URL: https://diataxis.fr/
- What: tutorials / how-to / reference / explanation; keep types separate; iterate.
- Modes: A (prevents the "which doc is current" confusion caused by mixing plan, reference and explanation in one file).
- Borrow: separate **reference (what is)** from **explanation (why)** from **plans (what should be)** by file, never in one document — the single most common cause of "abandoned plan looks like current doc" (INFERRED).

### 2.10 Living documentation / architecture-as-code (concept) — SEARCH
- Sources: catio.tech "Architecture as Code 2026 primer", lukasniessen fitness-functions guide.
- Definition in the wild: "source of truth is text in a repository, changes go through review, and automation can verify that what's running matches what was committed."
- Borrow: the three-part test for any steering file: in git, reviewed, and *machine-checked against reality*.

---

## 3. Runtime-truth and product proof

### 3.1 Playwright e2e + visual snapshots — READ
- URL: https://playwright.dev/docs/test-snapshots
- What: `expect(page).toHaveScreenshot()`; snapshots in `[testfile]-snapshots/` named `[name]-[browser]-[platform].png`; `--update-snapshots`; `maxDiffPixels`, `stylePath` to mask dynamic areas; **rendering varies by OS/hardware/battery** — generate baselines where tests run.
- Modes: **D**.
- Borrow: one Playwright spec per golden journey; screenshot at the visible end state; keep the trace/screenshot as the proof artifact.
- Avoid: pixel snapshots across machines; using snapshot tests as the only assertion (assert the data path too — INFERRED).

### 3.2 agent-browser (vercel-labs) + "self-verifying agents in the Ralph loop" (Pulumi) — READ
- URLs: https://github.com/vercel-labs/agent-browser , https://www.pulumi.com/blog/self-verifying-ai-agents-vercels-agent-browser-in-the-ralph-wiggum-loop/
- What: Rust CLI + daemon over CDP; `open`, **`snapshot -i`** (accessibility tree with stable refs `@e1…`), `click @ref`, `fill @ref`, `screenshot`, `get`, `eval`, `close`; network interception, a11y audits, React introspection, multi-session. Pulumi measured 82.5% less context than Playwright MCP per response; refs more robust than CSS selectors; friction on post-API modals needing explicit waits.
- Modes: **D**, B (small context footprint).
- Borrow: as the agent-driven journey runner inside sessions (cheap on context); the six-scenario "expected element appears" pass/fail style.
- Avoid: as CI runner (Playwright is better for deterministic CI).

### 3.3 ProofShot — READ
- URL: https://github.com/AmElmo/proofshot
- What: `proofshot start --run "npm run dev" --port 3000` → agent drives via `proofshot exec` (click/fill/screenshot) → `proofshot stop` writes a timestamped folder with a self-contained `viewer.html` (video with scrub bar + action markers, synced console and server logs, error highlighting). `proofshot install` drops skills for Claude Code/Cursor/Windsurf.
- Modes: **D** (the "proof bundle" as an artifact the human reviews instead of re-running), A partial (bundles are dated evidence).
- Borrow: the **bundle shape**: video/screens + console + server log + action timeline in one offline folder; store per feature under `proof/<date>-<slug>/`.
- Avoid: committing videos to git (INFERRED — keep bundles in an ignored/LFS dir, commit only the manifest).

### 3.4 Anvil (evidence-first mode for Copilot CLI) — READ
- URL: https://burkeholland.github.io/anvil/
- What: every build/test/lint result is `INSERT`ed into SQLite; the end-of-task **Evidence Bundle** is generated by `SELECT`, "not written by the model"; baseline captured before change, compared after; multi-model adversarial review; automatic rollback command.
- Modes: **D** (verification counts only if the row exists), A partial.
- Borrow: **"the report is a query over recorded results, not prose"** — write journey results to a JSONL/CSV ledger and render STATE from it.
- Avoid: Copilot-CLI lock-in.

### 3.5 Vercel `verification` skill — READ
- URL: https://github.com/vercel/vercel-plugin (skills/verification/SKILL.md)
- What: infers a one-sentence "story" from recent edits, then verifies each boundary UI trigger → client request → API handler → external dependency → response → UI render; layers Browser / Server terminal / Runtime logs / Environment; **stops at the first broken boundary** and reports it with evidence.
- Modes: **D + C** (the "first broken boundary" *is* the divergence point).
- Borrow: the boundary checklist and the **stop-at-first-broken-boundary report** as the format for the feature file's `Divergence:` line.

### 3.6 Claude Code `/verify`, `/run-skill-generator`, `/goal`, Stop hook — READ (see 1.16)
- Borrow: `/goal "make journey passes and proof/<slug>/ exists"`; Stop hook that exits 2 unless today's proof manifest exists; `/run-skill-generator` once per project so every session launches the app identically.

### 3.7 Tracetest (OpenTelemetry trace assertions) — README READ; status SEARCH
- URLs: https://github.com/kubeshop/tracetest , https://tracetest.io/blog/end-of-life-announcement-for-tracetest-cloud
- What: trigger a request, capture the OTel trace, assert on spans: selector `span[tracetest.span.type="database"]`, assertion `attr:http.status_code = 200`; `tracetest run test -f test.yaml`. Commercial Cloud/Enterprise discontinued; OSS continues.
- Modes: **D** — the only tool found that asserts "the worker actually used the new schema / the frontend actually hit the new endpoint" *from the runtime trace*.
- Borrow: the idea more than the tool: if the stack emits OTel, one trace assertion per journey ("span `POST /v2/orders` present; span `db.statement` mentions `orders_v2`") is the strongest anti-D proof. For non-OTel stacks, approximate with server-log grep in the proof bundle (INFERRED).
- Avoid: adopting Tracetest server for a solo project; vendor is gone.

### 3.8 Pact contract tests — READ
- URL: https://docs.pact.io/
- What: consumer test → JSON pact of concrete request/response pairs → provider verification; Broker + `can-i-deploy`. Catches integration breaks without deploying; does not prove the consumer actually *calls* the provider in the shipped UI.
- Modes: D partial.
- Borrow: only if frontend and backend deploy separately; otherwise the journey test subsumes it (INFERRED).

### 3.9 Runtime introspection: `/health` with git SHA, Spring Actuator `info`, flagd `flags.json` — SEARCH
- Sources: apexphere/ai-inspection issue #284, reflectoring.io actuator info, joshuatz "Git SHA badges for deploys", flagd schema `https://flagd.dev/schema/v0/flags.json`.
- Pattern: expose `{sha, shortSha, branch, buildTime}` at `/health` or `/__version`; flag registry as a versioned JSON file with `state`, `variants`, `defaultVariant`.
- Modes: **A** ("what production actually executes"), D.
- Borrow: a `make truth` target that prints local HEAD, deployed `/__version` SHA, DB migration head (`SELECT … FROM schema_migrations`), and the flag file — and writes them into STATE.md.

### 3.10 Golden path / smoke journeys — SEARCH
- Sources: Microsoft Engineering Playbook smoke testing; drizz.dev happy-path; semaphore.
- Consensus: a smoke test "checks that the handful of journeys a product cannot ship without still complete end to end"; Google release engineering gates deploys on happy-path smoke tests.
- Borrow: 3–7 named journeys, each mapped to a feature file; nothing ships without them green.

### 3.11 LLM-as-judge for visual output — SEARCH (arXiv WebDevJudge 2510.18560, PerceptUI 2606.05697, mobile-agent judges 2608.11434)
- Finding: multimodal judges' "judgments are fundamentally anchored in the structured source code rather than visual information alone"; can under-perform unit tests; mitigations: explicit rubrics, side-swap pairwise judging.
- Modes: D (weak).
- Borrow: use a judge only as a *second opinion on a screenshot with a rubric*, never as the pass signal.
- Avoid: "looks right" verdicts from the same session that wrote the code (Claude Code best-practices: reviewer must not be the author).

---

## 4. Session handoff patterns

### 4.1 softaworks `session-handoff` skill — READ
- URL: https://github.com/softaworks/agent-toolkit/tree/main/skills/session-handoff
- What: `.claude/handoffs/YYYY-MM-DD-HHMMSS-slug.md`; sections Current State Summary, Important Context, Immediate Next Steps, **Decisions Made (with reasoning)**, Critical Files, Key Patterns Discovered, Potential Gotchas; CREATE (`create_handoff.py` → fill `[TODO]` → `validate_handoff.py` → confirm) and RESUME (list → staleness FRESH/SLIGHTLY_STALE/STALE/VERY_STALE → read → checklist → start at Next Steps); chaining via `--continues-from`; validation rejects leftover placeholders and secrets, scores ≥70.
- Modes: B, A partial.
- Borrow: **staleness grading** and **validation before accepting a handoff**; `continues-from` lineage.
- Avoid: one file per session with no compaction → same accumulation problem (INFERRED); prefer append-only journal + regenerated STATE.

### 4.2 Matt Pocock — handoff skill + "Handoff" definition — READ
- URLs: https://github.com/mattpocock/skills/blob/main/skills/productivity/handoff/SKILL.md , https://github.com/mattpocock/dictionary-of-ai-coding/blob/main/dictionary/Handoff.md
- What: "transferring agent context from one session to another… with no return path"; judge a handoff by whether a zero-context session can act on it; must prevent **relitigation**; rules: reference other artifacts (specs, plans, ADRs, issues, commits, diffs) by path instead of duplicating; redact secrets; writes to OS temp dir (not repo).
- Borrow: the **"no return path" test** and the **reference-don't-duplicate** rule.
- Avoid: temp-dir storage (lost); keep handoffs in the repo.

### 4.3 `handoff` CLI (semiherdogan) — READ
- URL: https://semiherdogan.net/posts/handoff-keeping-ai-coding-sessions-on-track/
- What: `.handoff/` with **FEATURE.md** (raw intent), **SPEC.md** (normalised requirements + AC), **DESIGN.md**, **DECISIONS.md** (durable choices with reasoning), **STATE.md** (execution plan, progress, *evidence per completed step*), **SESSION.md** (continuation-safe summary); commands `handoff run|spec|design|tasks|start|continue|status|next|drift --copy` — `drift` audits implementation against saved intent/decisions before closing a feature.
- Modes: **C** (closest found to the brief's steering object: outcome + design + decisions + evidence + drift), B, A.
- Borrow: the six-file split and especially **STATE.md carrying evidence per step** and the **`drift` audit before closing**.
- Avoid: it is per-feature-at-a-time; needs an index across features (INFERRED).

### 4.4 agent-handoff (codes1gn) — READ
- URL: https://codes1gn.github.io/agent-handoff/
- What: `/handoff save` / `/handoff load`; Markdown + embedded JSON; persists decisions, technical details, open questions, next steps; keyword search and timeline across handoffs; Copilot/Cursor; Python, zero deps.
- Borrow: the four fields (decisions / technical details / open questions / next steps) as the minimum journal entry.

### 4.5 Claude Code session memory internals — docs READ; third-party READ
- Official: transcripts `~/.claude/projects/<project>/<session-id>.jsonl` (unstable format); `/export` for text; `SessionEnd` hook gets `transcript_path` ("archive the transcript when a session ends"); auto memory `MEMORY.md` machine-local; plan-mode plan survives compaction; `/rename` sessions as branches.
- Third-party (claudefa.st, READ but unofficial): per-session `session-memory/summary.md` extracted after ~10k tokens then every ~5k tokens/3 tool calls, containing title, status, key results, work log; injected into new sessions as "from PAST sessions that might not be related".
- Modes: A (what changed and when), B.
- Borrow: a `SessionEnd` hook that appends a JOURNAL entry (session name, branch, HEAD before/after, files touched, journey status) — deterministic, not model-written (INFERRED design).
- Avoid: relying on session-memory summaries as the record (unofficial, machine-local, "might not be related").

### 4.6 claude-code-handbook ch.18 "Multi-session workflows" — READ (community)
- URL: https://joeyyu23.github.io/claude-code-handbook/en/book2-advanced/18-multi-session
- What: `SPEC.md` (session-sized tasks with completion criteria), `WORK_IN_PROGRESS.md` (what was completed, code state, next steps, open questions, gotchas), `CLAUDE.md`; start ritual = read both + `git log -5`; end ritual = commit, update WIP, tick SPEC; pitfalls: re-explaining, mixing workstreams, stale context after a week off.
- Borrow: the two-file minimum and the start/end rituals.

### 4.7 Trajectory recording — SWE-agent READ; OpenHands SEARCH + issue READ
- URLs: https://swe-agent.com/latest/usage/trajectories/ , https://github.com/OpenHands/OpenHands/issues/6049
- What: SWE-agent `.traj` JSON per instance (thought/action/observation per step; config saved for exact replay; inspector tool). OpenHands: append-only event log (id, timestamp, source, cause) — "replaying it reconstructs the entire conversation"; trajectory export button; replay roadmap.
- Modes: A (forensics of what a session did), not B/C/D.
- Borrow: the *concept* of an append-only, cause-linked event log; in Claude Code the jsonl already is that — but keep your own tiny journal because the jsonl is unstable and machine-local.

### 4.8 Keep a Changelog — READ
- URL: https://keepachangelog.com/en/1.1.0/
- What: `CHANGELOG.md`, `Unreleased` + dated versions, Added/Changed/Deprecated/Removed/Fixed/Security; "changelogs are for humans"; "don't dump git logs". Explicitly does **not** capture rationale.
- Modes: A partial.
- Borrow: the append-only, human-readable discipline; add a **Why** and **Observed** column to make it the "changelog with why" the brief asks for (INFERRED).

---

## 5. Cross-cutting findings

### 5.1 Coverage matrix (● strong, ○ partial, – none)

| Item | A | B | C | D |
|---|---|---|---|---|
| spec-kit (converge) | ○ | ● | ○ | – |
| OpenSpec (delta+archive) | ● | ● | ○ | – |
| Kiro steering | – | ● | ○ | – |
| BMAD story file | – | ● | ○ | – |
| Backlog.md | ○ | ● | ○ | – |
| beads | ● | ● | – | – |
| Conductor | ○ | ● | ○ | – |
| Ralph loop | – | ● | – | ○ |
| Anthropic long-running harness | ● | ● | ○ | ● |
| Claude Code hooks//goal//verify | ○ | ● | – | ● |
| ADR / decision-log / BRAIN.md | ● | ● | ○ | – |
| C4 dynamic / arc42 runtime view | ● | – | ● | – |
| dependency-cruiser / boundaries / ArchUnit | ● | ● | – | ○ |
| fiberplane drift / driftcheck | ● | ● | – | – |
| Playwright / agent-browser | – | – | – | ● |
| ProofShot / Anvil | ○ | – | – | ● |
| Vercel verification skill | – | – | ● | ● |
| Tracetest (OTel assertions) | – | – | – | ● |
| /__version + flags.json | ● | – | – | ○ |
| handoff CLI (.handoff/) | ● | ● | ● | ○ |
| session-handoff skill | ○ | ● | – | – |

### 5.2 What the field has and has not solved
1. **C is unsolved as a first-class object.** Nothing found holds *outcome + chosen architecture + expected runtime path + evidence + divergence point + pending human decisions* in one navigable file. The nearest pieces: handoff CLI's STATE.md (evidence per step + `drift`), Vercel verification's "first broken boundary" report, Backlog.md's AC/plan/notes split, BRAIN.md's compiled_truth+timeline, MADR's Confirmation field. The steering object must be assembled from these.
2. **A is best served by three orthogonal records, not one doc:** an append-only decision log (Chose/Why/Rejected), an archive step that removes superseded plans from the active set (OpenSpec), and a machine-generated "truth" snapshot (deployed SHA, migration head, flags). Git supplies the *what*; these supply the *why*, *which is current*, and *what runs*.
3. **B is a determinism problem.** CLAUDE.md is advisory and gets pruned; the reliable anchor is a **SessionStart hook** (re-run after compaction) that prints the same small STATE + truth every time, plus **anchored docs** (`drift check`) so the model cannot read a stale description as current.
4. **D is a policy problem more than a tooling problem.** Every credible source converges on the same rule: *mark complete only after an end-to-end journey passes, and show evidence.* Tooling exists at three cost levels: Playwright spec (CI-grade), agent-browser (in-session, cheap on context), ProofShot (human-reviewable bundle). OTel trace assertions are the only way to prove "the worker used the new schema" from runtime rather than from code reading.
5. **Recurring anti-patterns named by the sources:** bloated CLAUDE.md (rules get ignored); spec folders that never archive; markdown memory that "decays" (beads); Ralph in brownfield; cross-machine pixel snapshots; parsing session jsonl; LLM judges anchored on code not pixels; a reviewer that is the author.

---

## 6. Minimal steering system (proposal for a solo owner steering Claude Code)

Design constraints: everything in git; <10 files; one deterministic entrypoint; every "done" backed by a dated artifact; no framework adoption. Provenance per element is marked.

### 6.1 Files

```
CLAUDE.md                          # <60 lines. Conventions + "read steering/STATE.md first; obey DECISIONS.md as hard constraints"
                                   #   (READ: Claude Code memory docs; decision-log.md instruction)
steering/
  STATE.md                         # REGENERATED, never hand-edited. <150 lines. The one entrypoint. (INFERRED shape; READ: harness post progress file, bd prime)
  DECISIONS.md                     # APPEND-ONLY. Entry = date | id | Chose | Why | Rejected | Confirmation | Supersedes (READ: decision-log.md, MADR Confirmation, adr -s)
  JOURNAL.md                       # APPEND-ONLY "changelog with why". One entry per session. (READ: Keep a Changelog + agent-handoff fields; INFERRED merge)
  ARCHITECTURE.md                  # Current truth only. Containers + owner + anchors (@./path#Symbol) + arc42 §6 Runtime view, §7 Deployment view, §11 Debt. (READ: arc42, fiberplane drift, C4)
  features/<slug>.md               # THE STEERING OBJECT, one per feature (template 6.2). (INFERRED, assembled from handoff CLI, Backlog.md, Vercel verification, BMAD Dev Agent Record)
  archive/<date>-<slug>.md         # Abandoned/superseded features, with a one-line reason at top. (READ: OpenSpec archive)
journeys/<slug>.spec.ts            # Golden-path e2e, one per feature that touches product behaviour. (READ: Playwright; harness post)
proof/<date>-<slug>/manifest.json  # Proof bundle manifest (journey result, screenshot paths, server-log excerpt, /__version SHA). Bundles gitignored, manifest committed. (READ: ProofShot, Anvil; INFERRED split)
.claude/hooks/session-start.sh     # Prints STATE.md + last 3 JOURNAL entries + `git log -5 --oneline` + `make truth`. Matches startup AND compact. (READ: hooks docs)
.claude/hooks/stop-gate.sh         # exit 2 unless: JOURNAL.md changed this session AND (no feature marked verified OR its proof manifest is from today). (READ: Stop hook semantics)
.claude/skills/verify/SKILL.md     # Recorded launch+verify recipe from /run-skill-generator. (READ: skills docs)
.dependency-cruiser.js             # 3–5 forbidden edges mirroring ARCHITECTURE.md boundaries. (READ)
Makefile                           # truth | journey | drift | state  (INFERRED)
```

### 6.2 `steering/features/<slug>.md` template (the C object)

```
# <slug> — <one-line desired user-visible outcome>
Status: planned | in-progress | blocked-on-human | verified | abandoned
Owner decision refs: DECISIONS#014, #019

## Outcome (acceptance, user-visible)
- [ ] <observable statement a journey can assert>

## Chosen architecture
<2–5 lines; which containers change; link ADR ids>

## Expected runtime path
```mermaid
sequenceDiagram
  UI->>API: POST /v2/orders
  API->>Worker: enqueue order.created
  Worker->>DB: INSERT orders_v2
  UI-->>User: shows "Order #… confirmed"
```

## Evidence so far  (newest first; machine-appended from proof/ manifests)
- 2026-09-03 journey=FAIL at boundary Worker->DB (orders_v2 missing; migration 0042 not applied) proof/2026-09-03-orders-v2/
- 2026-09-01 journey=PASS (local) proof/2026-09-01-orders-v2/

## Divergence (exact first broken boundary, or "none")
Worker->DB: worker still writes `orders` (src/worker/consume.ts#handleOrderCreated); expected `orders_v2`.

## Pending human decisions
- [ ] Backfill orders→orders_v2 or dual-write for a week? (blocks Status=verified)

## Session notes (Dev-Agent-Record style; short)
- 2026-09-03 s:orders-v2-3 — added migration 0042; did not run against staging.
```

Sources: Outcome/Plan/Notes split (Backlog.md, READ); evidence-per-step (handoff CLI STATE.md, READ); first-broken-boundary (Vercel verification, READ); runtime path (C4 dynamic / arc42 §6, READ); Dev Agent Record (BMAD, READ); Confirmation link to decisions (MADR, READ). The combination and the "Pending human decisions" block are INFERRED.

### 6.3 Commands (Makefile targets)

- `make truth` — prints and writes to STATE.md: `git rev-parse HEAD`, deployed `/__version` SHA (curl), migration head from the DB, `flags.json` summary, `drift check --changed` result, `depcruise src --validate` result. (READ: /__version pattern SEARCH; drift, depcruise READ; composition INFERRED)
- `make journey SLUG=…` — runs `journeys/<slug>.spec.ts` (Playwright in CI; `agent-browser` in-session is acceptable), writes `proof/<date>-<slug>/manifest.json`, appends an Evidence line to the feature file, flips Status only if PASS. (READ: Playwright, agent-browser, ProofShot; INFERRED wiring)
- `make state` — regenerates STATE.md from: `features/*.md` front matter (status, divergence, pending decisions), last 5 DECISIONS, last 3 JOURNAL entries, `make truth` output, and a **Ready list** (features with no pending human decision and status ≠ verified — `bd ready` semantics, READ).
- `make drift` — `drift check` + `depcruise --validate` + (optional, advisory) `driftcheck` LLM pass. (READ)
- `make archive SLUG=…` — moves feature to `steering/archive/` with reason; removes it from STATE. (READ: OpenSpec)

### 6.4 Rituals

1. **Session start (automatic via hook):** STATE + truth + last journal entries are injected; the session must then write, in its first message, a five-line "What I believe is live" recitation (HEAD, deployed SHA, migration head, feature in scope, its current divergence). If it disagrees with STATE, stop and reconcile before editing. (READ: harness post ritual; Manus recitation; INFERRED wording)
2. **One feature per session**, named after the slug (`claude -n orders-v2-3`). (READ: harness post; sessions docs)
3. **Before claiming done:** `make journey` → evidence appended → if PASS, Status=verified; if FAIL, fill `Divergence:` with the first broken boundary and stop. Never edit or delete a journey to make it pass. (READ: harness post "unacceptable to remove or edit tests"; Vercel verification stop rule)
4. **Any choice between alternatives** → append to DECISIONS.md with Rejected + Confirmation (which journey/rule proves it). (READ: decision-log.md; MADR)
5. **Session end (Stop hook enforces; SessionEnd hook helps):** append JOURNAL entry `date | session | intent | changed (files/migrations) | observed (journey result, truth deltas) | why | next`; run `make state`; commit. (READ: hooks; agent-handoff fields; INFERRED)
6. **Weekly converge (10 min, human):** `/speckit.converge`-style audit — for each feature file compare Status vs code vs proof; archive abandoned ones; run the reviewer subagent with an evidence pack (feature file + diff + proof manifest), not the repo. (READ: spec-kit converge; InfoQ evidence pack; best-practices adversarial review)
7. **Unattended runs:** `/goal "make journey SLUG=x passes and proof/<today>-x/manifest.json exists; stop after 20 turns"`. (READ: /goal docs)

### 6.5 What this deliberately does *not* adopt, and why
- No spec-kit/BMAD/Agent OS framework: their value (phase gates, personas) is overhead for one owner; their reusable mechanisms (converge, archive, story record) are lifted directly.
- No beads/Dolt, no Tracetest server, no Structurizr toolchain: replaced by `Ready list` in STATE, server-log assertions in the proof manifest, and a Mermaid sequence per feature. Upgrade paths exist if the project grows.
- Nothing lives in auto memory or session jsonl: both are machine-local and format-unstable (READ).
- CLAUDE.md stays short and points at `steering/`; architecture never goes in it (`/doctor` would trim it anyway — READ).

### 6.6 Mapping back to A–D
- **A**: DECISIONS (why) + JOURNAL (what/observed/why per session) + `make truth` in STATE (what prod executes, which migration is live) + ARCHITECTURE anchors (which component owns what) + `archive/` (which doc is current).
- **B**: SessionStart hook re-injects the same STATE every session and after compaction; drift-checked ARCHITECTURE means stale descriptions fail CI; recitation catches a wrong model before it edits.
- **C**: `features/<slug>.md` is the navigable object; `Divergence:` is the exact boundary; `Pending human decisions` is the owner's queue and gates `verified`.
- **D**: `make journey` + proof manifest is the only path to `verified`; Stop hook and `/goal` refuse "done" without it; journeys are immutable by rule.
