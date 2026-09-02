---
status: current
authority: research
note: distilled from docs/research/steering-systems.md on 2026-09-03. Ends with the contradictions against PROMPT_SESSION_00.md and the list of facts that must be verified live.
---

# steering-systems.md — full operational extract

Path: `/Users/comreton/Documents/ChatGPT/Knowscroll/docs/research/steering-systems.md` (493 lines).
Title: "Steering-system research: catalog of prior art for failure modes A–D". Date: 2026-09-03.
Method stated: WebFetch of primary sources (READMEs via raw.githubusercontent.com, official docs, engineering posts) plus WebSearch for items without a known canonical URL.

**Provenance legend used throughout the doc** (applies to every claim below):
- **READ** — the primary page/README was fetched and summarised; claims are grounded in it.
- **SEARCH** — only search-result snippets were seen; treat details as approximate.
- **INFERRED** — the author's own inference/synthesis, not stated by any source.

---

## (a) The four failure modes, as the doc states them

Verbatim from the doc's header ("Failure modes (from the brief)"):

- **A** Owner loses the system (which migration is live, who owns what, what the last N sessions changed and why, which doc is current, what prod executes).
- **B** Every session reconstructs a different project (lossy per-session model; half-migrations compound).
- **C** No shared steering object (desired outcome / chosen architecture / expected runtime path / evidence / divergence point / pending human decisions).
- **D** Verification proves the wrong thing (unit/typecheck/build/endpoint-exists instead of the end-to-end product journey).

### Which existing tools solve which (§5.2, "What the field has and has not solved")

1. **C is unsolved as a first-class object.** "Nothing found holds *outcome + chosen architecture + expected runtime path + evidence + divergence point + pending human decisions* in one navigable file." Nearest pieces named: handoff CLI's `STATE.md` (evidence per step + `drift`), Vercel verification's "first broken boundary" report, Backlog.md's AC/plan/notes split, BRAIN.md's `compiled_truth`+`timeline`, MADR's Confirmation field. "The steering object must be assembled from these."
2. **A is best served by three orthogonal records, not one doc:** an append-only decision log (Chose/Why/Rejected), an archive step that removes superseded plans from the active set (OpenSpec), and a machine-generated "truth" snapshot (deployed SHA, migration head, flags). "Git supplies the *what*; these supply the *why*, *which is current*, and *what runs*."
3. **B is a determinism problem.** CLAUDE.md is advisory and gets pruned; the reliable anchor is a **SessionStart hook** (re-run after compaction) that prints the same small STATE + truth every time, plus **anchored docs** (`drift check`) so the model cannot read a stale description as current.
4. **D is a policy problem more than a tooling problem.** Every credible source converges on: *mark complete only after an end-to-end journey passes, and show evidence.* Three cost levels of tooling: Playwright spec (CI-grade), agent-browser (in-session, cheap on context), ProofShot (human-reviewable bundle). "OTel trace assertions are the only way to prove 'the worker used the new schema' from runtime rather than from code reading."
5. **Recurring anti-patterns named by the sources:** bloated CLAUDE.md (rules get ignored); spec folders that never archive; markdown memory that "decays" (beads); Ralph in brownfield; cross-machine pixel snapshots; parsing session jsonl; LLM judges anchored on code not pixels; a reviewer that is the author.

---

## (b) The coverage matrix (§5.1) — verbatim (● strong, ○ partial, – none)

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

Note: the matrix has 21 rows; the catalog itself contains 45 catalogued items across §1 (18 items), §2 (10), §3 (11), §4 (8). Per-item mode tags outside the matrix (from the entries): Taskmaster = B partial only; Agent OS = B, C weak; Anthropic context-engineering post = B; memory tool = A, B, D; ACE-FCA = B, C partial, A partial; 12-factor = B, A; AGENTS.md/Cursor rules = B; Manus = B, C partial; arc42 = A, C; agentic fitness functions/context store = A, B, C, D; Doc Detective = A/B, D; Diátaxis = A; Pact = D partial; LLM-as-judge = D (weak); trajectory recording = A only; Keep a Changelog = A partial.

---

## (c) The minimal-system proposal (§6) in full

Design constraints stated: "everything in git; **<10 files**; one deterministic entrypoint; every 'done' backed by a dated artifact; no framework adoption. Provenance per element is marked."

### §6.1 Files — verbatim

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

### §6.2 `steering/features/<slug>.md` template (the C object) — verbatim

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

Stated sources for the template: Outcome/Plan/Notes split (Backlog.md, READ); evidence-per-step (handoff CLI STATE.md, READ); first-broken-boundary (Vercel verification, READ); runtime path (C4 dynamic / arc42 §6, READ); Dev Agent Record (BMAD, READ); Confirmation link to decisions (MADR, READ). "The combination and the 'Pending human decisions' block are INFERRED."

### §6.3 Commands (Makefile targets)

- `make truth` — prints and writes to STATE.md: `git rev-parse HEAD`, deployed `/__version` SHA (curl), migration head from the DB, `flags.json` summary, `drift check --changed` result, `depcruise src --validate` result.
- `make journey SLUG=…` — runs `journeys/<slug>.spec.ts` (Playwright in CI; `agent-browser` in-session is acceptable), writes `proof/<date>-<slug>/manifest.json`, appends an Evidence line to the feature file, flips Status only if PASS.
- `make state` — regenerates STATE.md from: `features/*.md` front matter (status, divergence, pending decisions), last 5 DECISIONS, last 3 JOURNAL entries, `make truth` output, and a **Ready list** (features with no pending human decision and status ≠ verified — `bd ready` semantics).
- `make drift` — `drift check` + `depcruise --validate` + (optional, advisory) `driftcheck` LLM pass.
- `make archive SLUG=…` — moves feature to `steering/archive/` with reason; removes it from STATE.

### §6.4 Rituals (all seven, condensed but complete)

1. **Session start (automatic via hook):** STATE + truth + last journal entries injected; the session must then write, in its first message, a five-line "What I believe is live" recitation (HEAD, deployed SHA, migration head, feature in scope, its current divergence). If it disagrees with STATE, stop and reconcile before editing.
2. **One feature per session**, named after the slug (`claude -n orders-v2-3`).
3. **Before claiming done:** `make journey` → evidence appended → if PASS, Status=verified; if FAIL, fill `Divergence:` with the first broken boundary and stop. "Never edit or delete a journey to make it pass."
4. **Any choice between alternatives** → append to DECISIONS.md with Rejected + Confirmation (which journey/rule proves it).
5. **Session end (Stop hook enforces; SessionEnd hook helps):** append JOURNAL entry `date | session | intent | changed (files/migrations) | observed (journey result, truth deltas) | why | next`; run `make state`; commit.
6. **Weekly converge (10 min, human):** `/speckit.converge`-style audit — for each feature file compare Status vs code vs proof; archive abandoned ones; run the reviewer subagent with an evidence pack (feature file + diff + proof manifest), not the repo.
7. **Unattended runs:** `/goal "make journey SLUG=x passes and proof/<today>-x/manifest.json exists; stop after 20 turns"`.

### §6.6 Mapping back to A–D

- **A**: DECISIONS (why) + JOURNAL (what/observed/why per session) + `make truth` in STATE (what prod executes, which migration is live) + ARCHITECTURE anchors (which component owns what) + `archive/` (which doc is current).
- **B**: SessionStart hook re-injects the same STATE every session and after compaction; drift-checked ARCHITECTURE means stale descriptions fail CI; recitation catches a wrong model before it edits.
- **C**: `features/<slug>.md` is the navigable object; `Divergence:` is the exact boundary; `Pending human decisions` is the owner's queue and gates `verified`.
- **D**: `make journey` + proof manifest is the only path to `verified`; Stop hook and `/goal` refuse "done" without it; journeys are immutable by rule.

---

## (d) Mechanisms worth lifting, named by source

**Dex Horthy's four-gate software-factory workflow — ABSENT.** The doc never names Dex Horthy and never describes a four-gate workflow. Its two HumanLayer entries are:
- §1.14 **ACE-FCA** (`humanlayer/advanced-context-engineering-for-coding-agents`, READ): **three phases — Research → Plan → Implement**; "frequent intentional compaction" keeping context utilisation at **40–60%**; artifacts = research docs, plan docs, progress notes in `thoughts/shared/`; commands in `.claude/commands/`; human review at research and plan ("a bad line of a plan could lead to hundreds of bad lines of code"); context priorities **correct → complete → minimal noise → on-trajectory**. Borrow: "compact status back into the plan as phases verify"; human review at plan level. Results anecdotal ($12k/month Opus, 35k LOC in 7h).
- §1.15 **12-factor agents** (READ): factors 3 (own your context window), 5 (unify execution state and business state), 9 (compact errors into context), 10 (small focused agents), 12 (stateless reducer). Borrow: factor 5 — "the steering object *is* the execution state; do not keep a separate chat-only state."

**Append-only decision ledger format.** Doc's canonical entry: `date | id | Chose | Why | Rejected | Confirmation | Supersedes`. Component sources:
- engincanveske `decision-log.md` (READ): per-entry **Chose / Why / Rejected** with date; append-only; CLAUDE.md line quoted verbatim: *"Before starting any task related to a feature listed below, read the corresponding decision-log.md and treat every entry as a hard constraint."* Solves re-litigation and silent overwrite.
- BrainGrid ADRs-for-agents (READ): five fields (Title, Status, Context, Decision, Consequences incl. rejected alternatives) in `docs/decisions/`; CLAUDE.md/AGENTS.md instructs "read docs/decisions before architectural changes; write a record when making consequential decisions"; **never edit accepted records, supersede**; limitation: ADRs are backward-looking, pair with acceptance criteria.
- MADR 4.0.0 (2024-09-17, READ): sections Context and Problem Statement, Decision Drivers, Considered Options, Decision Outcome, Consequences, **Confirmation** ("how compliance will be validated… design reviews or architectural testing"), Pros/Cons, More Information; front matter `status | date | decision-makers | consulted | informed`. The **Confirmation** field is the borrowed bridge from decision to fitness function / journey test.
- adr-tools (READ): `adr init`, `adr new`, `adr new -s N` (supersedes and updates old status); `doc/adr/NNNN-title.md`. Borrow `-s` supersession. Avoid numbered ADRs in a multi-worktree repo (conflicts).
- log4brains (READ): `log4brains init|adr new|preview|build`; `docs/adr/YYYYMMDD-title.md` (no numbering conflicts); metadata from git history; MADR default. Borrow date-based file names.
- BRAIN.md (READ, Apache-2.0): `brain/` with six root pages (background, architecture, flow, mindmap, stack, roadmap) + `pages/` each holding `compiled_truth` + `timeline` (entry kinds: decision/evidence/reversal/note); `brain update-truth --id <page>` atomically rewrites truth *and* appends a timeline entry; `brain lint-links`; `brain install-hooks` (SessionStart for Claude Code). Borrow the **compiled_truth + timeline pairing**.
- Addy Osmani automated decision logs (READ): prompt *"keep a log of what, why and how you did what you did in fyi.md. Keep it updated"*; caution *"Don't trust, verify. Regularly review the log."* Avoid: unbounded free-form `fyi.md` with no supersession (INFERRED).

**Changelog-with-why.** §4.8 Keep a Changelog 1.1.0 (READ): `CHANGELOG.md`, `Unreleased` + dated versions, categories Added/Changed/Deprecated/Removed/Fixed/Security; "changelogs are for humans"; "don't dump git logs"; explicitly does **not** capture rationale. Borrow: the append-only, human-readable discipline; **add a "Why" and "Observed" column** to make it the changelog-with-why (marked INFERRED). Merged with §4.4 agent-handoff's four fields (decisions / technical details / open questions / next steps) as the minimum journal entry.

**Doc authority front-matter.** The doc has no `authority:` field anywhere. Related material:
- Kiro (READ): `.kiro/steering/{product.md, tech.md, structure.md}` with front-matter **inclusion modes `always | fileMatch | manual | auto`**; guidance quoted: *"Explain why decisions were made, not just what the standards are."*
- Cursor (READ): `.cursor/rules/*.mdc` with `alwaysApply | description | globs`; four rule types; <500 lines.
- Claude Code `.claude/rules/*.md` with `paths:` front matter = path-scoped context.
- MADR front matter `status | date | decision-makers | consulted | informed`.
- §2.9 Diátaxis (READ): tutorials / how-to / reference / explanation, kept separate. Borrow (INFERRED): "separate **reference (what is)** from **explanation (why)** from **plans (what should be)** by file, never in one document — the single most common cause of 'abandoned plan looks like current doc'."
- §2.10 living documentation (SEARCH): definition in the wild — "source of truth is text in a repository, changes go through review, and automation can verify that what's running matches what was committed." Borrow the three-part test for any steering file: **in git, reviewed, and machine-checked against reality.**

**Drift / anchor checking (§2.7).**
- **fiberplane/drift** (READ): inline anchors of the form `@./src/auth/provider.ts#AuthConfig` inside markdown; `drift.lock` stores path + optional symbol + AST fingerprint (tree-sitter; TS/Py/Rust/Go/Zig/Java; whitespace-insensitive); **`drift check` exits 1 if stale**; `--changed` for CI; no git history needed; brew/shell install; GitHub Action.
- **driftcheck** (deichrenner, READ): LLM generates ripgrep queries from the diff to find related docs, flags "clear, factual errors" only; pre-push hook via `driftcheck init`; `.driftcheck.toml`; any OpenAI-compatible endpoint.
- Borrow: anchors in steering docs + `drift check --changed` in the Stop hook / CI; driftcheck's conservative "factual errors only" stance. Avoid: LLM drift checks as the *only* gate; anchoring everything.
- **Fitness functions (§2.5)**: dependency-cruiser `.dependency-cruiser.js` rules `{name, severity, from:{path/pathNot}, to:{path/pathNot}}`, `depcruise --init`, `depcruise src --validate`, `--output-type dot|err|json`; eslint-plugin-boundaries `boundaries/elements` `{type, pattern}` with rules `boundaries/dependencies`, `element-types`, `no-unknown`, `entry-point`; ArchUnit (Java bytecode; .NET port). Borrow: encode the ownership map as **3–5 forbidden-edge rules** run in CI and in the Stop hook, using the same element names as the architecture doc.

**Session-start hook / session-start ritual.**
- §1.11 Anthropic "Effective harnesses for long-running agents" (READ) gives the ritual verbatim in outline: **initializer agent** creates `init.sh`, a baseline commit, `claude-progress.txt`; **`feature_list.json`** with 200+ granular features each `passes: false`, and it is "unacceptable to remove or edit tests"; **session-start ritual**: `pwd` → read git log + progress file → pick highest-priority incomplete feature → `init.sh` → run a basic e2e → **fix broken state *before* new work**; browser automation (Puppeteer MCP) with screenshots before marking complete; one feature per session.
- §1.13 Anthropic memory tool "Multisession software development pattern" (READ): quoted rule — *"Mark a feature complete only after end-to-end verification confirms it works, not when the code is written."* Auto-injected system text quoted — *"ASSUME INTERRUPTION: Your context window might be reset at any moment, so you risk losing any progress that is not recorded in your memory directory."*
- §1.8 beads `bd prime` (READ): injects workflow context + memories in ~**1–2k tokens** — "a small, deterministic session-start injection".
- §1.18 Manus (READ): **recitation** — agent rewrites `todo.md` step by step so goals stay in recent attention; keep errors in context; avoid few-shot rut.

**Stop hook.** See section (g) below.

**Handoff context packs (§4).**
- §4.1 softaworks `session-handoff` skill (READ): `.claude/handoffs/YYYY-MM-DD-HHMMSS-slug.md`; sections **Current State Summary, Important Context, Immediate Next Steps, Decisions Made (with reasoning), Critical Files, Key Patterns Discovered, Potential Gotchas**; CREATE flow `create_handoff.py` → fill `[TODO]` → `validate_handoff.py` → confirm; RESUME flow list → **staleness grading FRESH / SLIGHTLY_STALE / STALE / VERY_STALE** → read → checklist → start at Next Steps; chaining via `--continues-from`; validation rejects leftover placeholders and secrets and **scores ≥70**. Avoid one file per session with no compaction (INFERRED) — prefer append-only journal + regenerated STATE.
- §4.2 Matt Pocock (READ): handoff = "transferring agent context from one session to another… with no return path"; judge it by whether a **zero-context session can act on it**; must prevent **relitigation**; rules: **reference other artifacts (specs, plans, ADRs, issues, commits, diffs) by path instead of duplicating**; redact secrets. Avoid his temp-dir storage; keep handoffs in the repo.
- §4.3 `handoff` CLI (semiherdogan, READ) — the closest found to the C object: `.handoff/` with **FEATURE.md** (raw intent), **SPEC.md** (normalised requirements + AC), **DESIGN.md**, **DECISIONS.md** (durable choices with reasoning), **STATE.md** (execution plan, progress, *evidence per completed step*), **SESSION.md** (continuation-safe summary); commands `handoff run|spec|design|tasks|start|continue|status|next|drift --copy`; **`drift` audits implementation against saved intent/decisions before closing a feature**. Weakness (INFERRED): per-feature-at-a-time, needs an index across features.
- §4.4 agent-handoff (codes1gn, READ): `/handoff save`, `/handoff load`; Markdown + embedded JSON; persists **decisions / technical details / open questions / next steps**; keyword search and timeline.
- §4.6 claude-code-handbook ch.18 (READ, community): `SPEC.md` (session-sized tasks with completion criteria) + `WORK_IN_PROGRESS.md` (completed, code state, next steps, open questions, gotchas) + `CLAUDE.md`; start ritual = read both + `git log -5`; end ritual = commit, update WIP, tick SPEC.

**Proof bundles (§3.3–§3.4).**
- **ProofShot** (READ): `proofshot start --run "npm run dev" --port 3000` → agent drives via `proofshot exec` (click/fill/screenshot) → `proofshot stop` writes a **timestamped folder with a self-contained `viewer.html`** (video with scrub bar + action markers, synced console and server logs, error highlighting); `proofshot install` drops skills for Claude Code/Cursor/Windsurf. Borrow the **bundle shape**: video/screens + console + server log + action timeline in one offline folder, stored per feature under `proof/<date>-<slug>/`. Avoid committing videos to git (INFERRED) — ignored/LFS dir, commit only the manifest.
- **Anvil** (READ): every build/test/lint result is `INSERT`ed into SQLite; the end-of-task **Evidence Bundle is generated by `SELECT`, "not written by the model"**; baseline captured before change and compared after; multi-model adversarial review; automatic rollback command. Borrow: *"the report is a query over recorded results, not prose"* — write journey results to a JSONL/CSV ledger and render STATE from it.
- §3.9 runtime introspection (SEARCH): expose `{sha, shortSha, branch, buildTime}` at `/health` or `/__version`; flag registry as a versioned JSON file with `state`, `variants`, `defaultVariant` (flagd schema `https://flagd.dev/schema/v0/flags.json`). Borrow a `make truth` target printing local HEAD, deployed `/__version` SHA, DB migration head (`SELECT … FROM schema_migrations`), and the flag file.

**Golden journeys (§3.1, §3.2, §3.5, §3.10).**
- §3.10 (SEARCH): a smoke test "checks that the handful of journeys a product cannot ship without still complete end to end"; Google release engineering gates deploys on happy-path smoke tests. Borrow: **3–7 named journeys, each mapped to a feature file; nothing ships without them green.**
- §3.1 Playwright (READ): `expect(page).toHaveScreenshot()`; snapshots in `[testfile]-snapshots/` named `[name]-[browser]-[platform].png`; `--update-snapshots`; `maxDiffPixels`; `stylePath` to mask dynamic areas; **rendering varies by OS/hardware/battery — generate baselines where tests run.** One spec per golden journey; screenshot at the visible end state; keep trace/screenshot as the proof artifact.
- §3.2 agent-browser (vercel-labs, READ): Rust CLI + daemon over CDP; `open`, **`snapshot -i`** (accessibility tree with stable refs `@e1…`), `click @ref`, `fill @ref`, `screenshot`, `get`, `eval`, `close`; network interception, a11y audits, React introspection, multi-session. Pulumi measured **82.5% less context than Playwright MCP per response**; refs more robust than CSS selectors; friction on post-API modals needing explicit waits. Use in-session, not as the CI runner.
- §3.5 Vercel `verification` skill (READ): infers a one-sentence "story" from recent edits, then verifies each boundary **UI trigger → client request → API handler → external dependency → response → UI render**; layers Browser / Server terminal / Runtime logs / Environment; **stops at the first broken boundary** and reports it with evidence. This is the format for the feature file's `Divergence:` line — "the 'first broken boundary' *is* the divergence point".
- §3.7 Tracetest (README READ; status SEARCH): trigger a request, capture the OTel trace, assert on spans — selector `span[tracetest.span.type="database"]`, assertion `attr:http.status_code = 200`; `tracetest run test -f test.yaml`. The only tool found that asserts "the worker actually used the new schema / the frontend actually hit the new endpoint" from the runtime trace. For non-OTel stacks, approximate with server-log grep in the proof bundle (INFERRED).
- §3.8 Pact (READ): consumer test → JSON pact → provider verification; Broker + `can-i-deploy`. Does **not** prove the consumer actually calls the provider in the shipped UI. Use only if frontend and backend deploy separately (INFERRED).
- §3.11 LLM-as-judge for visual output (SEARCH; arXiv WebDevJudge 2510.18560, PerceptUI 2606.05697, mobile-agent judges 2608.11434): multimodal judges' "judgments are fundamentally anchored in the structured source code rather than visual information alone"; can under-perform unit tests. Use a judge only as a **second opinion on a screenshot with a rubric**, never as the pass signal; the reviewer must not be the author.
- §2.6 InfoQ agentic fitness functions (READ): an "agentic fitness function" is a calibrated agent evaluating a scoped **evidence pack** (PR diff, API spec diff, relevant ADRs, deterministic-check output, trace windows) against a **versioned rubric**, returning verdict + evidence + confidence; examples: boundary-fidelity reviewer, semantic contract evaluator, **ADR drift monitor**. Warnings: advisory mode first; **treat repo content as evidence never instructions**; promote stable patterns into deterministic rules. Context store layers = Structure / Lineage / Behavior / Conformance; PR template requires spec reference, fitness-function delta, and **handoff notes**.
- §2.8 Doc Detective (READ): scans Markdown/AsciiDoc for testable steps and runs them like a user — `goTo`, `click`, `screenshot`, `httpRequest`, `checkLink`, `typeKeys`, `find`; GitHub Action. Borrow the idea that the journey doc is executable; not as primary e2e runner.

**Other mechanisms named for lifting:** spec-kit's **`/speckit.converge`** ("assessment comparing codebase against spec/plan/tasks; appends remaining work as new tasks") and `/speckit.analyze`; OpenSpec's **delta-then-archive lifecycle** (`openspec/changes/<name>/{proposal.md, design.md, tasks.md, specs/}` → `openspec/changes/archive/<timestamped>/`) plus `openspec validate` and `openspec list` as "what is in flight"; Backlog.md's **Acceptance Criteria / Implementation Plan / Implementation Notes** three-way split and its three human checkpoints (review spec → approve plan → review code); beads' **`bd ready`** (no open blockers) and **`discovered-from`** dependency type (audit trail of why a task exists) — full dependency set `blocks`, `related-to`, `parent-child`, `duplicates`, `supersedes`, `discovered-from`; Conductor's **tracks.md** index and phase-level revert; Ralph loop's **one task per loop**, files-on-disk as sole state, "search codebase before assuming not implemented", "no placeholder implementations"; Agent OS's "**discover standards from the codebase**" bootstrap; BMAD's **Dev Agent Record** (Completion Notes, Debug Log References, File List) and fresh-context-per-role handoff; Taskmaster's `next` single "what now" answer; arc42 sections **6 Runtime View, 7 Deployment View, 11 Risks & Technical Debt** as headings; C4/Structurizr **dynamic view per journey** (replaceable by a Mermaid `sequenceDiagram` at zero tooling cost — INFERRED); AGENTS.md as one instruction file symlinked/imported so all harnesses read the same entrypoint (Claude Code reads CLAUDE.md, not AGENTS.md; `@AGENTS.md` import or symlink bridges them).

---

## (e) Exact templates, hook scripts, command definitions given verbatim

The doc contains **exactly two verbatim block templates**: the §6.1 file tree and the §6.2 feature-file template (both reproduced above in full, including the embedded `sequenceDiagram`). **No hook script source is given** — `session-start.sh` and `stop-gate.sh` are described only by their one-line behaviour in the file tree. **No `settings.json` fragment is given.** No Makefile source is given, only the five target descriptions in §6.3. Other verbatim command strings that appear in the doc: `while :; do cat PROMPT.md | claude-code; done` (Ralph); `proofshot start --run "npm run dev" --port 3000`; `depcruise src --validate`; `drift check --changed`; `tracetest run test -f test.yaml`; `claude -n orders-v2-3`; `/goal "make journey SLUG=x passes and proof/<today>-x/manifest.json exists; stop after 20 turns"`; `make journey SLUG=…`; `make archive SLUG=…`.

---

## (f) Why each framework was rejected (§6.5, verbatim points)

- **No spec-kit / BMAD / Agent OS framework:** "their value (phase gates, personas) is overhead for one owner; their reusable mechanisms (converge, archive, story record) are lifted directly."
- **No beads/Dolt, no Tracetest server, no Structurizr toolchain:** "replaced by `Ready list` in STATE, server-log assertions in the proof manifest, and a Mermaid sequence per feature. Upgrade paths exist if the project grows."
- **Nothing lives in auto memory or session jsonl:** "both are machine-local and format-unstable (READ)."
- **CLAUDE.md stays short and points at `steering/`; architecture never goes in it** ("`/doctor` would trim it anyway").

Per-item "Avoid" notes reinforcing these: spec-kit — the full phase-gate ceremony for a solo owner, and it is "spec-first" (spec launches work, then code becomes truth again — SEARCH, glukhov.org) unless converge is deliberately run. BMAD — "role theatre (PM/architect/SM personas) for a solo owner"; its documented layout is v4-era. beads — "adopting the Dolt dependency for a solo project; JSONL is no longer source of truth" (it is now Dolt-backed, JSONL is interchange only). Tracetest — "adopting Tracetest server for a solo project; vendor is gone" (Cloud/Enterprise discontinued, OSS continues). Kiro — IDE lock-in (AWS IDE). Taskmaster — "a JSON task DB as the *only* memory — it holds status, not rationale or evidence". Backlog.md — "kanban UI as a substitute for evidence — 'Done' is still a status flag, not a proof link". Ralph — the author says "no way in heck would I use Ralph in an existing code base"; expect `git reset --hard` mornings; greenfield only. Anvil — Copilot-CLI lock-in. adr-tools — apparent dormancy (Travis badge; INFERRED).

---

## (g) Stop-gate hook mechanics and Claude Code hook facts (§1.16, all READ)

Sources fetched: `https://code.claude.com/docs/en/best-practices`, `/memory`, `/hooks`, `/goal`, `/skills`, `/sessions`, `/context-window`.

- **Hook events named:** `SessionStart` (its **stdout becomes context**), `PreCompact`, `PostCompact`, `Stop`, `SessionEnd` (receives `transcript_path`), `TaskCompleted`, `InstructionsLoaded`.
- **How a Stop gate blocks:** "**`Stop` hook exit code 2 blocks the turn (harness overrides after 8 consecutive blocks)**." That 8-block override is the only stated limit on blocking.
- **Surviving compaction:** what survives `/compact` = project-root CLAUDE.md, unscoped rules, auto memory, the plan-mode plan (re-injected from disk), up to five recently touched files, and "**SessionStart hooks matching the `compact` source re-run and their output is added**". Hence the proposal's `.claude/hooks/session-start.sh` "Matches startup AND compact."
- **Why hooks, not CLAUDE.md:** "SessionStart hook as the *deterministic* session anchor (CLAUDE.md is advisory; hooks are not)."
- **The concrete stop-gate condition proposed:** `exit 2 unless: JOURNAL.md changed this session AND (no feature marked verified OR its proof manifest is from today).`
- **`/goal <condition>`:** "a separate small model re-evaluates after every turn"; "write the condition as something Claude's own output can demonstrate"; restored on resume; works with `claude -p`.
- **`/verify`, `/run`, `/run-skill-generator`:** verify against the running app "without falling back to tests or type checks"; records the launch recipe to `.claude/skills/run-<name>/` or `.claude/skills/verify/SKILL.md`.
- **CLAUDE.md rules:** keep under 200 lines; loaded every session; `/doctor` trims content derivable from code (directory layouts, architecture overviews) and keeps "pitfalls, rationale, conventions". The include table explicitly lists "Architectural decisions specific to your project" and excludes "Information that changes frequently" and "File-by-file descriptions".
- **Rules files:** `.claude/rules/*.md` with `paths:` front matter = path-scoped context. `@path` imports load at launch (do not save context).
- **Auto memory:** `~/.claude/projects/<project>/memory/MEMORY.md` (first 200 lines / 25 KB) — **machine-local, not in the repo**. Do not store steering truth there.
- **Sessions:** transcripts at `~/.claude/projects/<project>/<session-id>.jsonl`; format is "internal… changes between versions, so scripts that parse these files directly can break" — use `/export` or the `SessionEnd` `transcript_path` instead. Also `/rename`, `--resume <name>`, `/branch`.
- **Best-practices quotes:** "Have Claude show evidence rather than asserting success: the test output, the command it ran and what it returned, or a screenshot"; "If you can't verify it, don't ship it"; the adversarial reviewer subagent "sees only the diff and the criteria… not the reasoning that produced the change".
- **Proposed hook wiring elsewhere in the doc:** a `SessionEnd` hook that appends a JOURNAL entry (session name, branch, HEAD before/after, files touched, journey status) — "deterministic, not model-written" (INFERRED design, §4.5). BRAIN.md's `brain install-hooks` is cited as an existing SessionStart installer for Claude Code.


## Contradictions with PROMPT_SESSION_00.md

- The founding prompt (C.2) says the feature file's top half is 'the four-gate plan borrowed from Dex Horthy's software-factory workflow' (product / architecture / program design / vertical slices). steering-systems.md never mentions Dex Horthy and never describes any four-gate workflow. Its only HumanLayer entries are ACE-FCA (a THREE-phase Research -> Plan -> Implement loop with human review at research and plan, 40-60% context utilisation, artifacts in thoughts/shared/) and 12-factor-agents. The four gates are therefore unsourced by this research doc; the doc's own feature template (6.2) has no gate sections at all.
- File naming: the doc's proposal calls the architecture file steering/ARCHITECTURE.md; the prompt renames it steering/SYSTEM.md. The doc's runtime-truth endpoint is /__version (or /health); the prompt uses /__system.
- File count: the doc's stated design constraint is '<10 files'; the prompt's C.1 says 'Lift their mechanisms into fewer than fifteen files' and adds five files the doc's proposal does not have: AGENTS.md (symlink), steering/QUESTIONS.md, steering/BUDGET.md, steering/handoffs/<date>-<slug>.md, and package.json scripts in place of the Makefile.
- Decision ledger field name: the doc specifies 'date | id | Chose | Why | Rejected | Confirmation | Supersedes', with 'Confirmation' taken verbatim from MADR 4.0.0. The prompt renames it 'Confirmed-by (journey/rule)' and reorders to 'D-014 | date | ...'.
- Commands: the doc proposes five Makefile targets (truth, journey, drift, state, archive). The prompt proposes eight pnpm scripts (truth, state, journey, proof, drift, archive, handoff, cost). proof, handoff and cost have no counterpart in the doc's proposal; the doc's journey target invocation is 'make journey SLUG=...' not 'pnpm journey <slug>'.
- Feature Status enum: the doc's template is 'planned | in-progress | blocked-on-human | verified | abandoned'. The prompt adds a sixth value, 'gated'.
- Journey runner: the doc says 'Playwright in CI; agent-browser in-session is acceptable' and explicitly recommends agent-browser as the in-session runner (82.5% less context than Playwright MCP per Pulumi). The prompt fixes journeys as Playwright specs only.
- Proof manifest contents: the doc lists journey result, screenshot paths, server-log excerpt, /__version SHA. The prompt adds screenshot/video paths, receipt IDs and a /__system snapshot.
- Config file: the doc names .dependency-cruiser.js with '3-5 forbidden edges'; the prompt names .dependency-cruiser.cjs with '3-6 forbidden edges' and enumerates five specific edges.
- Run skill path: the doc records the recipe at .claude/skills/verify/SKILL.md (from /run-skill-generator); the prompt uses .claude/skills/run/SKILL.md.
- Doc-authority front matter: the prompt's C.5 mandates 'status: current | superseded | archived' plus 'authority:' and 'supersedes:' on every file under docs/ and steering/, and pnpm drift failing on two 'current' files claiming the same authority. steering-systems.md contains no such scheme; it only offers MADR's front matter (status | date | decision-makers | consulted | informed), Kiro inclusion modes (always | fileMatch | manual | auto), Cursor's (alwaysApply | description | globs), and the INFERRED Diataxis rule to split reference / explanation / plans by file.
- Reviewer evidence pack: the doc's weekly-converge reviewer receives 'feature file + diff + proof manifest, not the repo'. The prompt's gate reviewer receives 'the gate doc, the founding docs' relevant sections, DESIGN_CONTRACT.md, and the decisions cited' and answers 'Approve Gate N, or what should change?' - a different pack and a different question, both unsourced in the doc.
- The doc's ritual 3 sources 'never edit or delete a journey to make it pass' solely to the Anthropic long-running-harness post ('unacceptable to remove or edit tests'). The prompt's ritual 9 attributes it to 'the gist's rule and the harness post's, both' - the gist (BMAD story-file gist) carries no such rule in this doc.

## Must be verified live

- Provenance legend applies globally: any item tagged SEARCH was seen only as search-result snippets and the doc says to 'treat details as approximate'; any item tagged INFERRED is the author's synthesis, 'not stated by any source'. Both classes need live verification before being relied on.
- SEARCH-only entries (approximate, unverified): OpenSpec's ~52k stars as of June 2026 and its community 'archive' extensions; spec-kit's 'spec-first' critique (glukhov.org); Agent OS's directory layout; doc-drift-guard, ryanwaits/drift, clanker-lover/doc-drift and the 'Documentation Drift Detector' Claude skill; section 2.10 living documentation; section 3.9 /health-with-git-SHA, Spring Actuator info and flagd flags.json; section 3.10 golden-path/smoke-journey consensus; section 3.11 LLM-as-judge findings; Tracetest's current commercial status.
- The doc states Agent OS's slash-command names given in the brief (/plan-product etc.) 'were not confirmed on the page' - verify before using them.
- BMAD's documented layout and story-file sections come from a v4-era gist; the doc marks 'BMAD has since restructured (INFERRED)' - verify against the current repo before lifting the Dev Agent Record shape.
- adr-tools' maintenance status is INFERRED from a Travis badge ('maintenance appears dormant') - not confirmed.
- Claude Code session transcripts (~/.claude/projects/<project>/<session-id>.jsonl) are documented as an internal format that 'changes between versions, so scripts that parse these files directly can break' - never parse them; use /export or the SessionEnd transcript_path.
- Playwright screenshot baselines: 'rendering varies by OS/hardware/battery - generate baselines where tests run.' Cross-machine pixel snapshots are listed as a named anti-pattern.
- The third-party per-session memory behaviour (claudefa.st: session-memory/summary.md extracted after ~10k tokens then every ~5k tokens / 3 tool calls) is explicitly flagged 'READ but unofficial' and machine-local - do not rely on it as a record.
- No hook script source, no .claude/settings.json shape, and no hook registration syntax appear anywhere in the doc; only the Stop-hook exit-code-2 semantics, the 8-consecutive-block harness override, and 'SessionStart hooks matching the compact source re-run'. The actual settings.json wiring must be verified against live Claude Code docs.
- agent-browser's measured 82.5% context saving is Pulumi's number for their setup, not an independently verified benchmark; the doc also notes friction on post-API modals needing explicit waits.
- The entire minimal system in section 6 is a proposal, not something the doc reports as having been run: STATE.md's shape, the Makefile, the proof-manifest split (bundles gitignored / manifest committed), and the composition of `make truth` are all marked INFERRED.
