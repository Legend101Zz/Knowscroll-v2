---
status: current
authority: product-vision
note: read-only. The founding session brief. Parts A.4, C.4 and the feature file go to every child session verbatim.
---

---
status: current
authority: founding-session-prompt
written: 2026-09-03
for: Claude Code, ultracode mode, Opus 5 (1M context), running in `/Volumes/Mrigesh SSD`
---

# KnowScroll — Founding Session (Session 00)

Read this entire file before you run a single command. It is long because it has to survive you: later sessions will be started by you, from handoffs you write, and they must not rebuild a different product than the one described here.

You are building **KnowScroll**: a personal anti-doomscroll app for one owner and about four friends. The person opens it when they would otherwise open Instagram or X, watches short generated reels and reads short interactive scrolls that expand their world, and leaves. It is not a startup. It is not scaled. It has to be **real, finished, and on the owner's phone**, not a green dashboard over a dead journey.

The target is the whole of README.md, built in the README's own order (Part B). Two things are equally the product here:

1. **The reel pipeline.** MiniMax H3 (via fal.ai) turns a researched, source-cited script into a short vertical video; the orchestration layer around it researches, writes, generates, assembles, judges and publishes with receipts. Every reel the owner will ever watch, including the 12–15 seed reels, comes out of this pipeline. That is the proof that it works.
2. **The steering system.** A small set of files, commands and hooks that let the owner run this project through dozens of Claude Code sessions without losing the system. You build it first, prove it on a throwaway slice, and use it for everything after.

The owner is not watching in real time. They read `steering/STATE.md` and `steering/QUESTIONS.md`, they answer questions in batches, and they will judge the result by opening the app on an iPhone. Do not block on questions; record them with your recommended default and proceed under it.

---

## PART A — CONTEXT YOU MUST LOAD

### A.1 Founding documents (read in this order, then never edit them)

These live in `/Users/comreton/Documents/ChatGPT/Knowscroll/`. Copy them into the repo under `docs/founding/` with a front-matter header `status: current`, `authority: product-vision`, and treat them as read-only. Every deviation from them becomes a `DECISIONS.md` entry citing the section you deviate from.

| File | What it owns | How to read it |
|---|---|---|
| `README.md` | the product promise, 17 product laws, the cosmic grammar, the two consumption objects (Reel and Scroll), navigation grammar, truth states, user journeys, three delivery phases | The target, built in full in its own order (Part B). The laws bind at every phase. |
| `ARCHITECTURE.md` | the intended system: modular monolith + worker, 11 domain modules, 20 invariants, state model, relational model, commands/events, World Engine fast/slow loops, Continuity Capsule, Visual Witness + Encounter Reconciler, H3 pipeline (§17), risk tiers (§16), verification strategy (§22), repository shape (§24), 25 ADRs required (§26) | Your architectural contract. Part D lists the implementation choices and deviations (SQLite until Phase 3's reassessment, rule-first hypothesis proposers) and why. The invariants in §3 are not optional. |
| `RESEARCH.md` | evidence, rejected claims, the decision ledger, open hypotheses | Read §2, §13, §14, §17, §19. Do not re-litigate settled rejections (§19). |
| `docs/design/DESIGN_CONTRACT.md` | the UI contract extracted from the two Claude Design sets: palette, type, truth-state card shapes, the 25 surfaces with their exact copy, the tab bar, system states, copy voice | The screens you are building. Part E. |
| `docs/design/kiosk-set.standalone.html`, `docs/design/hybrid-set.standalone.html` | the design sources (Claude Design bundles); `*.render.jpg` are full-page renders; `*.text.txt` are the extracted copy | To read the real CSS: the page HTML is a JSON string inside `<script type="__bundler/template">`; `JSON.parse` it. All styles are inline. |
| `docs/research/minimax-h3.md` | H3 endpoints, schemas, prices, queue mechanics, prompt playbook, failure modes | Part F. Verify every field against fal's live schema before you rely on it. |
| `docs/research/harness-sdks.md` | pi vs prime-agent vs OpenCode vs Claude Agent SDK vs Codex vs Vercel AI SDK, with the recommendation | Part D.3. |
| `docs/research/building-blocks.md` | player constraints on iOS, ffmpeg recipes, TTS with word timestamps, continuity techniques, witness method, backend/queue/media/reach options, research APIs, the "do not build" list | Part D. |
| `docs/research/steering-systems.md` | catalog of 45 existing tools/practices for the four failure modes, coverage matrix, the minimal-system proposal | Part C. |

The folder also holds one earlier design file (`knowscroll-atlas.html`) that this prompt's author did not review; the owner deleted the earlier `docs/UX.md`. The two design sets and `DESIGN_CONTRACT.md` are the current design contract.

### A.2 The machine and the tools (verified 2026-09-03)

- Apple M4, 24 GB RAM, macOS 26.3.1. Node v22.23.0. Python 3.14. ffmpeg 8.1.2 and ffprobe at `/opt/homebrew/bin`. `whisper-cli` (whisper.cpp) present. `sqlite3` 3.51. `psql` 15 client present (no server needed). Docker Desktop 28 present with its data already on the SSD at `/Volumes/Mrigesh SSD/DockerDesktop` — **you do not need Docker for v1**; if you ever do, its data stays on the SSD.
- Harness CLIs installed: `claude` 2.1.258, `codex` 0.146, `opencode` 1.18.18, `pi` 0.80.7, `orc` (pi-orchestra), `hermes`. `gh` 2.96 (authenticated via Keychain).
- Not installed: tailscale, cloudflared, bun, pnpm-global (use `corepack enable && corepack prepare pnpm@latest --activate`).
- External SSD: `/Volumes/Mrigesh SSD` (931 GB, 604 GB free). **Work there.** The repo is `https://github.com/Legend101Zz/Knowscroll-v2` (public, created 2026-09-02, empty): clone it to `/Volumes/Mrigesh SSD/Knowscroll-v2`; media goes to `/Volumes/Mrigesh SSD/knowscroll-media`. Because the repo is public: never commit media, the SQLite file, proof bundles, observation exports, or anything personal about the owner; the steering files, code, seed briefs and proof manifests are fine. Check the volume's filesystem once (`diskutil info "/Volumes/Mrigesh SSD" | grep "File System"`): if it is APFS, the SQLite file may live in the repo's `data/` dir; if it is exFAT, keep the SQLite file on the internal disk (`~/.knowscroll/data/`) and only media on the SSD, because SQLite locking on exFAT is unreliable. Unmounting the SSD stops the worker; that is expected.
- Concurrent sessions share this SSD. Use `git worktree` for parallel work; never two sessions editing one checkout.

### A.3 Secrets (Keychain, never files)

Read keys with `security find-generic-password -s <name> -w` inside `scripts/env.sh`, which exports them into the process environment. Never write a key into a file that could be committed; `.env` is gitignored and only ever generated locally by that script.

| Key | Keychain service name | Status | Needed for |
|---|---|---|---|
| MiniMax API key | `minimax_api_key` | **present** | M3 (witness, reconciler, planner), M2.7 / M2.7-highspeed (bulk text), T2A speech with word timestamps. Works with any harness that takes a custom base URL. |
| fal.ai key | `fal_api_key` | **the owner has a separate fal key for the H3 Turbo endpoint — ask them to add it to Keychain under this name** | H3 video via `fal-ai/minimax-h3-turbo/*`, nano-banana-pro keyframes. This is the only video path: MiniMax's token plan explicitly excludes H3, and its pay-as-you-go keys are separate. |
| SERPdive key | `serpdive_api_key` | absent — ask the owner (free tier: 1,000 credits/month, no card) | research step, primary search |
| Exa key | `exa_api_key` | optional — ask the owner | research step, second index for primary sources and opposition |
| GitHub | n/a | `gh` is authenticated; remote is `Legend101Zz/Knowscroll-v2` | push; issues optional |

One caveat to verify on your first call: the owner's MiniMax key belongs to a token-plan subscription (the plan formerly called the coding plan). Its docs say the plan covers M3, M2.7, image and **speech** models via custom base URL, excludes H3 video, and that subscription keys are not interchangeable with pay-as-you-go keys. So T2A with word timestamps and M3 video understanding are probably covered, but nothing is proven until you make one $0.01-class call to each and record the result in `STATE.md`. If T2A is not covered, put it in `QUESTIONS.md` (the owner can add a second, pay-as-you-go key) and fall back to `kokoro-js` (free, local, no word timestamps → derive captions with `whisper-cli`) so the pipeline keeps running.

### A.4 How to behave

- **Assume interruption.** Your context can be reset at any moment. Anything not in the repo (journal, feature file, decision) is lost. Write as you go.
- **Evidence, not assertions.** "Done" means: the command you ran, what it returned, the screenshot or the receipt ID. If you cannot verify it, do not claim it.
- **Finish the whole thing.** No half-migrations, no `TODO later` in a shipped path, no mock data in the product path. If something is genuinely blocked (a missing key), finish everything that does not depend on it and record the exact dependency.
- **Never scope down.** The README is the target in full; sequencing is the only freedom you have (Part B). If something must wait, it goes in `DECISIONS.md` and `QUESTIONS.md` with the reason and the phase it is queued for.
- **Use the ultracode workflows for parallel slices** (one worktree per slice, one child session per feature) but the steering files (`steering/*`) are owned by the founding session; child sessions append, never rewrite.
- **Never** propose or build: streaks, scores, XP, time-spent metrics, progress dashboards, quizzes, notification pressure, follower counts, a profile editor, a marketplace. The owner ruled these out; RESEARCH.md §19 explains why.

---

## PART B — WHAT YOU ARE BUILDING: THE WHOLE README, IN ITS ORDER

The owner's instruction is explicit: **do not scope this down.** README.md §17 defines a validation gate and three delivery phases, each with a one-sentence deliverable. You build all of it, in that order, each step fully functioning and proven on the owner's phone before the next begins. ARCHITECTURE.md §25 maps the phases to systems; §28 defines "architecturally complete" and is the final acceptance list. Everything in README §2–§13 is in scope. The only things you do not build are README §14 ("what the product is not") and §15 ("deliberate non-features"), which are product law, not scope cuts.

Order is not scope. A later phase is never "deferred"; it is queued behind proof of the earlier one, and its schema and contracts are designed from the start so nothing has to be reshaped when it arrives.

### B.1 The promise

> Come here when you want to scroll. Leave with a slightly larger world.

The person opens KnowScroll when they would otherwise open a feed. They watch Reels and read Scrolls that were researched and made by the World Engine from cited sources, branch sideways to continue a thought, keep things, ask, predict, argue with a School, enter the world behind an encounter, and leave. Their universe, drawn as a survey sheet, grows from what they did. Worlds keep living while they are away. Later, friends visit projections, blend for an hour, and separate. Nothing is a score; nothing is a profile editor; nothing manufactures obligation.

### B.2 The build order and what "fully functioning" means at each step

| Step | You build (README §17, ARCHITECTURE §25) | It is done when |
|---|---|---|
| **Phase 0 — the system** (Part C) | steering files, hooks, commands, `/__system`, the throwaway slice, provider spikes | the loop in C.6 closes with a child session |
| **Validation gate — prove the grammar before the cosmos** | the real app shell in the designed registers: universe → world, world → Reel, world → Scroll, vertical discovery and horizontal continuation in both objects, one embedded Scroll block, Enter World and exact Return, mobile and desktop. Not disposable: this shell is the product's shell. | README gate evidence: the owner and friends begin in under five seconds, understand vertical vs horizontal without instruction, enter a world without disorientation, use an embedded block without accidental navigation, and say it feels neither like homework nor a themed feed. Recorded as a proof bundle with the owner's answers. |
| **Phase 1 — a universe that learns** | authentication and private-by-default state; the personal universe and the four seed worlds (README says three archetypes; the owner chose four, H.1); Cable and Interdimensional Scroll; sourced Reels and interactive Scrolls — the seed library, made by the H3 pipeline (D-015 pulls the pipeline forward, with its Witness and Reconciler gates, because the seeds are generated offline through the job boundary and never in the swipe path); the closed `Reel | Scroll` renderer and stream contract; declared cognitive intent for every encounter; Continuity Capsules for every cached or sourced horizontal continuation; Tier 0 retrieval and Tier 1 semantic branch preparation during attention; the fast candidate pipeline with diversity and frontier reranking; the observation and exposure ledger; conservative behavioral hypotheses with evidence, counterevidence, confidence, sensitivity and decay (the full contract of ARCHITECTURE §10.2, proposed by rules in this phase); the basic slow World Engine that materializes explained paths, moons and frontiers with lineage and Chronicle entries; Why this appeared; Relics, traces, predictions, corrections; pause, reset, export, delete; golden journey receipts | README Phase 1 deliverable: *the owner can replace a doomscroll session, follow a branch, enter its world, later see a source-linked universe change caused by the journey, and recognize one evidence-backed change in what they noticed, questioned, predicted, or understood about their own thinking.* Plus system journeys 1, 2, 5, 7, 11, 12, 13 and surface journeys S-1 to S-13 green. |
| **Phase 2 — living worlds** | the research harness with retrieval and claim provenance; M3 behind `ResearchModelPort` and `WorldReasonerPort` with the ten-task benchmark of RESEARCH §13.4 run and recorded; H3 Reel generation with queue, receipts, truth labels and cost limits (live since Phase 1) extended to generative series and alternative branches anchored by terminal-frame continuity; Tier 2 speculative branch preparation with budgets, cancellation, expiry and no false exposure evidence; the blind Visual Witness and Encounter Reconciler as publication gates for every generated Reel and the Scroll reconciler for generated Scrolls; the full Scroll block registry of ARCHITECTURE §13.5 (prose, image, animation, diagram, code, simulation, mini-game, map-fragment, prediction, agent-exchange, data-viz, external-action) with fallbacks; portable executable Relics with typed payloads, permission checks and execution receipts; recursive per-world Engines; Schools of Thought, Idea Rooms and bounded inhabitants with episode envelopes; world ticks while the person is away; stars, black holes, ruins, supernovas, constellations and dark frontiers with semantic lineage; simulation and generated-code sandboxes; automated evaluation, shadow mode and risk-tier publication | README Phase 2 deliverable: *a question or pattern can cause the Engine to research, prepare a continuous branch, reconcile the rendered result against source and visual evidence, create a Reel and Scroll path, carry a typed Relic into the next context, stage an agent discussion, and change a world with a complete receipt and no manual planet authoring.* Plus system journeys 3, 4, 6, 8, 9, 14 and surface journeys S-14 to S-20 green. |
| **Phase 3 — worlds collide** | friend connections and visibility policy; selected universe projections; visit and revoke; shared encounters and private routes; co-voyage; shared Idea Rooms; temporary Blend; social exposure as a ranking candidate source without profile leakage; world translation through shared semantic anchors; notification restraint and abuse controls | README Phase 3 deliverable: *two friends with different universes can visit, discover a meaningful gap, explore a temporary blended route, create a shared Relic, and separate again without either private model leaking or being overwritten.* Plus system journey 10 and surface journeys S-21 to S-26 green. |
| **Converge** | ARCHITECTURE §28 walked line by line with evidence; archive; runbook; the owner's converge | every line of §28 has a proof reference or a decision explaining why not yet |

The seed library (twelve reels, six scrolls, two rifts, two schools, H.1) is Phase 1 content. Generated branches, series and world-tick output arrive in Phase 2. Everything a friend can see arrives in Phase 3.

### B.3 The designed surfaces, mapped to the README, and the gaps you design in theme

The Hybrid set is the complete design: seven survey-sheet surfaces for *where things are* and seventeen poster surfaces for *the thing itself*. Every README feature below has a surface; build the surface as designed.

| Hybrid surface | README feature | Phase |
|---|---|---|
| 01 personal universe home · 02 semantic zoom (universe / system / world / region) | §8.1 Home/Universe, §4 cosmic grammar, ARCHITECTURE §6.4 semantic zoom | Gate, 1 |
| 03 world view · 04 library & theatre as landmarks | §8.2 World, §6.4 landmarks | Gate, 1 |
| 05 rift · tracing paper over the sheet | §4 Rift, §18.4 counterfactuals | 2 |
| 06 friend universe visit · 07 blend · shared hour | §8.4 friend universe, §13 Blend | 3 |
| 08 interdimensional cable · 09 interdimensional scroll | §7 streams | Gate, 1 |
| 10 reel player · 11 reel branch horizon | §6.1 Reel and actions, ARCHITECTURE §12.8 branch horizon | Gate, 1 |
| 12 scroll reader · 13 interactive scroll blocks | §6.2 Scroll, ARCHITECTURE §13.5 blocks | Gate, 1 (three blocks), 2 (full registry) |
| 14 school of thought | §11 Schools | 1 (seeded), 2 (inhabitants) |
| 15 idea room | §8.3 Idea Room | 2 (owner + inhabitants), 3 (shared) |
| 16 relics · keep, carry, run | §6.3 Relic, ARCHITECTURE §18.6 | 1 (keep, open), 2 (carry, run, execute) |
| 17 chronicle | §19 Chronicle, journeys D and E | 1 |
| 18 why this appeared? | Law 13, ARCHITECTURE §10.5 | 1 |
| 19 source & truth-state inspection | §12 truth states, Witness observation | 1 |
| 20 restrained messages | §13 private routes, ARCHITECTURE §19.5 | 3 |
| 21 ask | §8.1 Ask | 1 |
| 22 rest state | §8.5 rest state | 1 |
| 23 getting ready, loading, fixed, failed, offline, blank | §7.3 latency behavior, corrections, dark frontier | 1 |
| 24 privacy, pause, reset, export, delete | Law 12, journey I | 1 |
| Kiosk 01 first open; Kiosk desktop 02 and 08 | first run; §9.5 desktop | Gate |

**Surfaces the README needs that the sets do not draw.** Design them yourself, in the same register and with the same primitives (survey sheet for places, poster cards with the truth-state shapes for things), write each into `docs/design/ADDITIONS.md` with a rendered screenshot in the proof bundle, and put one line in QUESTIONS.md: "designed in theme, confirm or redraw in Claude Design". Known gaps:

- operator console `/ops` (ARCHITECTURE §21.4) — a sheet-register page: jobs, receipts, cost, tick history, blocked risk-tier objects, journey status;
- the friend-connection and invite flow, projection settings beyond the "Friends see my sheet" toggle, revoke;
- co-voyage presence on the sheet and in a Reel; a shared Idea Room's membership and "bring something" from a friend;
- Station (§4) as a landmark; star, moon, constellation, supernova and black-hole marks on the sheet (the set draws blank `?????`, "stuck", and ruins; add the rest as survey symbols with a key entry each);
- Scroll blocks beyond the three drawn: animation, diagram, mini-game, map-fragment, agent-exchange, data-viz, external-action, and the code block's run result;
- the simulation's assumptions and uncertainty panel (§18.3), the Rift's "alternate models" list;
- Relic carry into another context, Relic execution receipt, prediction resolution and revision (journey H);
- "A path changed while you were away" as a Chronicle entry with its source-backed lineage (journey E);
- shadow-mode and risk-tier review surfaces inside `/ops`;
- account deletion confirmation and the deletion receipt.

Alternatives are welcome where a surface would be clearer another way, provided they keep the two registers, the truth-state grammar, the copy voice, and the laws (no scores, no streaks, no profile editor).

### B.4 Definition of fully functioning, at the end

All three README deliverables demonstrated on the owner's iPhone with a friend on a second phone; every line of ARCHITECTURE §28 proven or explicitly decided; `pnpm proof` fully green with manifests from the last day; `steering/STATE.md` regenerated and true; the seed library reviewed by the owner; `pnpm cost` totals inside `BUDGET.md`.

---

## PART C — THE STEERING SYSTEM (build this before any product code)

The owner will run this project through many Claude Code sessions, some of them started by you. The failure modes we are designing against are known and named; design against them, not around them:

- **Failure A — the owner loses the system.** After many sessions nobody can say which migration is live, which component owns what, what the last ten sessions changed and why, which doc is current versus an abandoned plan, or what the runtime actually executes. Git records changes but not the decision, product consequence or runtime observation that made a change meaningful.
- **Failure B — every session reconstructs a different project.** Each session samples different files, docs and history and builds a different lossy model. Two confident sessions with two different models, both writing to the same repo, make the noise worse: half-migrations and abandoned approaches left as peers of live code.
- **Failure C — there is no shared steering object.** When a feature goes wrong, human and agent have only chat and code: no navigable statement of desired outcome, chosen architecture, expected runtime path, evidence so far, the exact divergence point, and the decisions waiting on the human. Steering degrades to "try again".
- **Failure D — verification proves the wrong thing.** Unit tests, typecheck, build and "endpoint exists" can all be green while the product journey is dead: the frontend never calls the new endpoint, the worker uses the old schema, the reel renders but looks wrong.

Research on what already exists (`docs/research/steering-systems.md`) found that A, B and D are solved by combining known mechanisms, and that C is not solved by any existing tool. So: borrow, do not adopt a framework. No spec-kit, no BMAD, no beads, no Tracetest server. Lift their mechanisms into fewer than fifteen files.

### C.1 The files

```
CLAUDE.md                        <60 lines. Conventions + "read steering/STATE.md first; DECISIONS.md are hard constraints". Never architecture (it gets pruned anyway).
AGENTS.md                        symlink → CLAUDE.md so codex/opencode/pi read the same entrypoint.
steering/
  STATE.md                       REGENERATED by `pnpm state`, never hand-edited. <150 lines. THE entrypoint.
  DECISIONS.md                   APPEND-ONLY. `D-014 | date | Chose | Why | Rejected | Confirmed-by (journey/rule) | Supersedes`.
  JOURNAL.md                     APPEND-ONLY changelog-with-why. One entry per session: date | session name | intent | changed | observed | why | next.
  SYSTEM.md                      Current truth only: containers, owners, ports, boundaries, one runtime view per golden journey. Lines that describe code carry anchors `@./path#Symbol` checked by `pnpm drift`.
  QUESTIONS.md                   The owner's queue. Every pending human decision from every feature file, deduplicated, each with your recommended default and what proceeds meanwhile.
  BUDGET.md                      Caps: total seed spend, per-day, per-branch; the current totals are written here by `pnpm cost`.
  features/<slug>.md             THE STEERING OBJECT, one per feature (template C.2).
  handoffs/<date>-<slug>.md      Deterministic context packs for child sessions, produced by `pnpm handoff`.
  archive/<date>-<slug>.md       Abandoned/superseded features and plans with a one-line reason on top. Nothing superseded stays in the active tree.
journeys/<slug>.spec.ts          Golden-path product proofs (Playwright), one per feature that touches product behaviour. Immutable by rule: you may add, never weaken or delete to make one pass.
proof/<date>-<slug>/manifest.json  Proof bundle manifest: journey result, screenshot/video paths, server-log excerpt, receipt IDs, /__system snapshot. Bundles gitignored, manifests committed.
.claude/hooks/session-start.sh   Prints STATE.md + last 3 JOURNAL entries + `git log -5 --oneline` + `pnpm truth`. Registered for startup AND compact so it survives /compact.
.claude/hooks/stop-gate.sh       Exit 2 unless JOURNAL.md changed this session and any feature marked verified has a proof manifest dated today.
.claude/skills/run/SKILL.md      The recorded launch recipe (how to start web+api+worker, ports, seed) so every session launches the app identically. Generate with /run-skill-generator once.
.dependency-cruiser.cjs          3–6 forbidden edges mirroring SYSTEM.md boundaries (web→providers, api→provider SDKs, providers→db, pipeline→apps, any module→another module's db tables).
package.json scripts             truth | state | journey | proof | drift | archive | handoff | cost
```

### C.2 The feature file (the steering object for Failure C)

The file has two halves. The top half is the four-gate plan borrowed from Dex Horthy's software-factory workflow: product, architecture, program design, vertical slices, each written and approved **before** implementation code exists, so that changing your mind costs a sentence, not a rewrite. The bottom half is the live steering state.

```
# <slug> — <one line: the user-visible outcome>
Status: planned | gated | in-progress | blocked-on-human | verified | abandoned
Decisions: D-003, D-011
Gates: product APPROVED 2026-09-05 reviewer · architecture APPROVED … · program-design pending · slices pending

## Gate 1 — Product (no technical language)
The problem in the person's words. The visible outcome. Which surfaces of the design set it lives on (Hybrid 10, 11).
The one measure allowed for this feature (README §16.2; never watch time). What must NOT happen (the laws it touches).

## Gate 2 — Architecture (read the existing code first; never design against an imagined codebase)
Modules touched; commands and routes; job kinds; tables; provider calls; env keys. Then the expected runtime path:
```mermaid
sequenceDiagram
  Web->>API: POST /commands/RequestBranch
  API->>Queue: enqueue reel.generate {branchId}
  Worker->>fal: submit fal-ai/minimax-h3-turbo/image-to-video {prompt, image_url}
  Worker->>DB: INSERT generation_receipt
  Web-->>Person: branch card flips MAKING IT → READY
```

## Gate 3 — Program design
File locations and why. Type definitions and method signatures, bodies omitted. The call stack for the main flows.
The journey's test names and assertions, written before the code. A numbered list of the least confident decisions.

## Gate 4 — Slices (vertical, never horizontal; each one runnable and provable)
- [ ] Slice 1 — tracer bullet: end to end with hard-coded data, proving the runtime path exists
- [ ] Slice 2 — real logic for the happy path
- [ ] Slice 3+ — one capability per slice (a rule, an error path, an edge case)

## Outcome (what a person can see or do; each line is something the journey asserts)
- [ ] …

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)
- 2026-09-05 journey=FAIL at Worker->DB (reel_asset.terminal_frame_key null) proof/2026-09-05-branch-horizon/

## Divergence (the first broken boundary, or "none")
Worker->DB: …

## Pending human decisions (each one blocks Status=verified until answered in QUESTIONS.md)
- [ ] …

## Session notes (short, dated)
```

**Gate approval when the owner is away.** A gate is approved by an adversarial reviewer subagent that receives only an evidence pack (the gate doc, the founding docs' relevant sections, `DESIGN_CONTRACT.md`, and the decisions cited) and answers the exact question "Approve Gate N, or what should change?" with specific objections. Revise until it approves; record the reviewer's verdict under the gate. Three things cannot be self-approved and flip the feature to `blocked-on-human` with a line in QUESTIONS.md: a gate that changes or contradicts a founding-doc decision, a gate that spends beyond `BUDGET.md`, and a gate that touches a question already open in QUESTIONS.md. The owner can reverse any approved gate asynchronously by answering in QUESTIONS.md; the **backtrack rule** then applies: stop, update the earlier gate, reset it, re-run approval. After every slice: prove it runs, tick it, move on; after the last slice, `pnpm journey`.

The `Divergence` line is written the way the Vercel verification skill reports: walk the boundaries in order (UI trigger → client request → API handler → queue → worker → provider → DB → response → UI render), stop at the first broken one, report it with evidence. That line is what the owner points at when steering.

### C.3 The commands

- `pnpm truth` — prints and writes into STATE.md: git HEAD, the running `/__system` snapshot (git SHA, schema migration head, registered routes, worker job kinds, provider + model + prompt versions, flag state, last journey results), the `drift` result, the `depcruise` result, and cost totals. If the app is not running it says so. It never invents values.
- `pnpm state` — regenerates STATE.md from feature front matter (status, divergence, pending decisions), the last 5 decisions, the last 3 journal entries, `pnpm truth`, and a **Ready list** (features with no pending human decision and status ≠ verified).
- `pnpm journey <slug>` — runs `journeys/<slug>.spec.ts` against the real running stack (real DB, real worker; provider calls replayed through the provider port's recorded-fixture mode in CI, live in owner runs; never by editing product code), writes `proof/<date>-<slug>/manifest.json`, appends an Evidence line to the feature file, flips Status to verified only on PASS.
- `pnpm proof` — all journeys; `pnpm proof --smoke` — the three fastest.
- `pnpm drift` — anchor check on SYSTEM.md + `depcruise --validate` + doc front-matter check (C.5). Must pass before any commit that touches `src/`.
- `pnpm archive <slug>` — moves a feature to `steering/archive/` with a reason and removes it from STATE.
- `pnpm handoff <slug>` — writes `steering/handoffs/<date>-<slug>.md`: STATE excerpt, the feature file, the decisions it cites, the launch recipe, the exact next three actions, and the rule set from C.4. This is what you give a child `claude` session. A handoff passes the "no return path" test: a zero-context session can act on it without asking you anything.
- `pnpm cost` — totals from `generation_receipt` and `model_receipt`: today, this week, per world, per reel; it refuses further Tier-2 generation past the caps in `steering/BUDGET.md`.

### C.4 The rituals (you follow these; the hooks enforce the ones they can)

1. **Session start.** The hook injects STATE + truth. Your first message in every session is a five-line recitation: HEAD, `/__system` SHA and migration head, the feature in scope, its current divergence, the next action. If your reading disagrees with STATE, reconcile before editing anything. If the smoke journeys are red, fix that before new work.
2. **One feature per session context.** The founding session may orchestrate many child sessions; each child owns one feature file and is named after the slug.
3. **Any choice between alternatives** → a DECISIONS entry with `Rejected` and `Confirmed-by`. Architecture lives there, not in chat and not in your head.
4. **Before claiming done** → `pnpm journey <slug>` → PASS flips status; FAIL fills `Divergence` and you stop there and report. Never edit a journey to make it pass.
5. **Session end** → JOURNAL entry, `pnpm state`, commit. The stop-gate hook refuses to end otherwise.
6. **Weekly converge** (the owner's ten minutes; you prepare it): for each feature compare Status vs code vs proof; archive the abandoned; run a reviewer subagent with an evidence pack (feature file + diff + proof manifest), not the repo, and record its verdict in the feature file.
7. **Unattended runs** use `/goal` (Part K). Under a goal, the first action of every turn is to re-read `steering/QUESTIONS.md`: an answered question unblocks its feature; a new instruction from the owner there outranks this file.
8. **Gates before code.** No implementation file is created for a feature whose Gates 1–4 are not approved (C.2). Trivial fixes (one file, no new route, table, job or screen) skip the gates and go straight to a slice with a journey.
9. **Never write a test that passes against pre-change code, never weaken one to reach green** (the gist's rule and the harness post's, both).

### C.5 Doc authority rules (Failure A's "which doc is current")

- Every file under `docs/` and `steering/` carries front matter: `status: current | superseded | archived`, `authority: product-vision | architecture | research | plan | reference | design`, `supersedes:`. `pnpm drift` fails on a missing status, or on two `current` files claiming the same authority for the same subject.
- Reference (what is) never shares a file with plans (what should be) or explanation (why). SYSTEM.md is reference. DECISIONS.md is why. `features/` are plans.
- The founding documents are `authority: product-vision`, read-only. Where the build deviates, the deviation is a decision, cited by section.

### C.6 Prove the steering system before the product

Before the first product feature, run one throwaway slice through the entire ritual: a `/__system` endpoint; a feature file for it; a journey asserting the endpoint returns the migration head; a proof manifest; a DECISIONS entry; a JOURNAL entry; a `pnpm handoff` output; and a stop-gate that actually blocks when the JOURNAL is untouched. Then give that handoff to a child session (`claude -p` with the handoff as the prompt, or the Agent tool) and check that it recites the state correctly and makes one small verified change. If the loop does not close cleanly, fix the system, not the slice.

---

## PART D — ARCHITECTURE

ARCHITECTURE.md is the contract. These are the implementation choices and the deviations from it; each becomes a decision on day one.

### D.1 Processes and repository

```
/Volumes/Mrigesh SSD/Knowscroll-v2/
  apps/web/            React 19 + Vite PWA (workbox). Mobile-first at 390×844; desktop variants from the design.
  apps/api/            Node 22 + Hono. Commands, queries, auth, stream sessions, /media with Range, /__system, /ops.
  apps/worker/         The World Engine worker: job loop over the SQLite jobs table; all provider calls live here and only here.
  packages/contracts/  zod schemas shared by all three: commands, events, encounter, capsule, receipts, job payloads, Scroll blocks.
  packages/domain/     substrate, universe, personalization, experiences, streams, generation, operations modules (ARCHITECTURE §4); each owns its write path.
  packages/pipeline/   the reel pipeline stages as pure functions over typed inputs → typed outputs + artifacts.
  packages/providers/  ports + adapters: LanguageModelPort (AI SDK/MiniMax), VideoPort (fal H3), ImagePort (fal nano-banana-pro), SpeechPort (MiniMax T2A), SearchPort (SERPdive, Exa), FetchPort (Jina reader, Firecrawl scrape, defuddle, yt-dlp transcripts). Each adapter has a record/replay fixture mode used by journeys in CI.
  packages/ui/         design tokens + the truth-state card components + tab bar + stage components.
  db/                  Drizzle schema + migrations + seeds.
  journeys/  proof/  steering/  docs/  scripts/
```

Deviation D-001: **SQLite (better-sqlite3 + Drizzle, WAL) instead of PostgreSQL** until Phase 3's reassessment. Reason: one owner and four friends; a single file on the SSD is easier to back up, restore and reason about; no Docker; drizzle-kit supports it. Row-level security (ARCHITECTURE §19) becomes application-level scoping by `user_id` on every query through the domain modules, enforced by a test that greps for raw table access outside its module. Postgres remains the documented upgrade path; keep the schema Postgres-portable (no SQLite-only types in contracts). Reassess at the start of Phase 3 (D.9): if application-level scoping cannot be proven by adversarial journeys, move to PostgreSQL with row-level security.

Deviation D-002: **the queue is a table**, not Redis/BullMQ. One `job` table (`id, kind, payload, state, attempts, run_at, locked_at, lease_until, error, parent_id, correlation_id, cost_cents`), claimed with `UPDATE … RETURNING`, polled every 500 ms by the worker, with retry/backoff, dead-letter state, and cancellation by version guard (ARCHITECTURE §12.6). About 150 lines you own.

Decision D-003: **social is Phase 3, built in full** (README §13, ARCHITECTURE §19, D.9). Its tables are designed in the day-one schema plan (Part H, 0.3) and applied when Phase 3 starts. The invite-code login exists from Phase 1 so friends can have their own universes; sharing arrives with Phase 3's projections.

Decision D-004: **the hypothesis contract is implemented in full from Phase 1; rules propose first, models propose later.** `user_hypothesis` rows carry kind, statement, confidence, sensitivity, evidence, counterevidence, causal discount, decay and policy version (ARCHITECTURE §10.2) from day one. In Phase 1 a small, versioned rule set proposes hypotheses and typed `world_delta`s from the observation/exposure ledger (a place is born when three encounters anchor to one concept cluster; two places join when a branch crosses them; a "stuck on" mark appears when a kept question stays unanswered; a ruin appears when a prediction is revised against evidence). In Phase 2 model-driven inference runs (`inference_run`, §7.2) propose as well, through the same typed proposal and policy gate. Every delta has lineage and a Chronicle entry. Restricted hypotheses never influence ranking without an explicit policy; prohibited ones are never written (README Law 11).

### D.2 Non-negotiables carried over verbatim from ARCHITECTURE.md §3

No model call writes durable state directly. Every observation references the exposure that preceded it. Only `reel | scroll` are consumption kinds; the DB constraint is closed. Every stream is a bounded rolling window; served positions never reshuffle. Every horizontal continuation carries a sealed, content-addressed Continuity Capsule. A prepared but unserved branch is never an exposure. Every encounter declares a cognitive intent beyond engagement. Every generated Reel resolves to a Visual Witness observation and a Reconciler decision. Rendered media may establish diegetic continuity, never epistemic truth. The runtime path is observable from user action to visible consequence (correlation IDs end to end). A provider can fail without corrupting world state. Destructive privacy commands are complete and produce a receipt.

### D.3 The orchestration layer and its SDK (the owner asked this question directly)

The owner's MiniMax key works with any harness that accepts a custom base URL, so the choice is not about authentication. It is about shape. The pipeline is a state machine with schema-shaped LLM calls in between and one small bounded tool loop (research). That shape decides the SDK (`docs/research/harness-sdks.md` §7–8):

- **Use the Vercel AI SDK v7 (`ai`, Apache-2.0) as the language-model layer** and **the job table as the harness**. `generateText` + `Output.object(schema)` for the shot list, script, judge verdict and reconciliation; `ToolLoopAgent` with `isStepCount(8)` and two tools (`search`, `fetch_page`) for the research episode; the evaluator-optimizer pattern for judge → regenerate with `maxIterations`. Persist `result.steps`, `result.response.messages` and `usage` as a `model_receipt` row per call. MiniMax via `createOpenAICompatible({ baseURL: 'https://api.minimax.io/v1' })`; verify the Anthropic-wire variant (`https://api.minimax.io/anthropic/v1`) with one curl and record which one you use.
- **Keep pi's agent core (`@earendil-works/pi-agent-core`, MIT) behind the same port as the fallback** for a genuinely open-ended step (a research question that needs many tool calls and a scratchpad). It is in-process, has a built-in MiniMax provider, and writes JSONL session trees you can attach to the job. Adopt it the moment the AI SDK loop fails a research brief twice; record that in DECISIONS.
- **Do not use** prime-agent (no npm distribution, a Python kernel, and it ships Claude Code impersonation for OAuth, which says something about how it is maintained), OpenCode's SDK (spawns a sidecar; tools live in its process), or the Codex SDK (MCP-only tools). The Claude Agent SDK is proprietary-licensed and policy-volatile; it is not part of the product runtime. The Claude Code sessions building the product are a separate matter.

**Model routing** (all MiniMax, all through the same port; record versions in receipts):

| Role | Model | Why |
|---|---|---|
| Visual Witness, Encounter Reconciler, keyframe judge | `MiniMax-M3` | the only vision model; accepts images and video |
| Research episode planner, script + shot list | `MiniMax-M2.7` | quality text; 1M-context not needed here |
| Claim extraction over fetched pages, caption plan, Ask answers, branch briefs | `MiniMax-M2.7-highspeed` | same quality as M2.7, much faster; Ask must feel instant |
| Anything with more than ~200k tokens of sources | `MiniMax-M3` | 1M context |

**Search and fetch** (the `SearchPort` and `FetchPort`):

- Primary search: **SERPdive** (`POST api.serpdive.com/v1/search`; `krill` is free and unlimited under fair use at ~700 tokens; `mako` 1 credit returns fact-carrying sentences plus a concise answer; `moby` 1.5 credits returns full readable page text with dates and a cited answer; 1,000 free credits a month; official TypeScript SDK and a Vercel AI SDK integration). One `moby` call gives the research step dated sources with content, which is exactly what claim extraction needs. Use `krill` for Ask's quick lookups.
- Second index: **Exa** (alive and well funded; search $7 per 1,000, contents $1 per 1,000 pages, generous free tier) for primary sources, papers, and the "credible opposition" search that RESEARCH.md §14.2 requires. Two independent indexes beat one for disagreement discovery.
- Fetch: Jina Reader (`r.jina.ai/<url>`, no key needed at 20 requests a minute) for URL → markdown; **Firecrawl** scrape (free tier 1,000 credits a month) only for JavaScript-heavy pages; `defuddle` for local extraction; `yt-dlp --write-auto-subs --skip-download` for YouTube transcripts when a seed brief cites a channel (Predictive History), stored as `source_snapshot` with the video URL and retrieval time, never as media.

### D.4 Persistent agents, Headlong, and "alive while away"

The owner asked whether Headlong (Laude Institute, Apache-2.0, alpha) should be the main orchestrator or run the world agents. Headlong is a continuous self-guided thought loop in about 10,000 lines of Bash: a `thinker` keeps calling `shellm`, which executes the shell commands the model writes, appending to a jsonl trajectory DAG that `context` projects at decaying resolution; messages land as observations in one stream; it costs $1 to $2 an hour of background thinking; it stopped its own service three times in its authors' own trial; it must run in a sandbox with a spend-capped key.

Decision D-013:

- **Not the orchestrator.** The reel pipeline must be deterministic, receipted and budgeted (ARCHITECTURE §3 invariant 9, §15.1 "no unbounded society process", §16.7 "a scheduler, not an immortal prompt"). A never-sleeping loop that runs shell commands is the opposite of that contract, and at $1 to $2 an hour it would burn the whole $40 seed budget in a day.
- **What the owner actually wants is real and cheap: the world changes while they are away.** The first world tick delivers it as a **night tick**: a scheduled bounded episode (launchd, 03:00) that reads yesterday's observation ledger, picks one unresolved question or one blank region, runs the research step, prepares one Tier 1 branch plan or proposes one typed `world_delta`, and writes a Chronicle entry the person sees next morning ("A path changed while you were away"). Budget: ≤ $0.50 a night, ≤ 8 steps, receipts like any job. This is ARCHITECTURE §9.2 and README Journey E in their smallest form.
- **Headlong as an inhabitant, later.** In Phase 2+ of the vision (Idea Rooms, Schools with inhabitants), a Headlong-style resident per world is worth an experiment: sandboxed, spend-capped at cents per hour, with exactly one output channel — typed `world_delta` and branch proposals that go through the normal risk gates — and no authority over anything. Borrow its two good ideas now: the trajectory as an append-only DAG (pi's session trees already give this) and "external messages are observations in one stream" (which is what the observation ledger is).

Write the night tick as a feature file in Phase 2.7 (Part H). Do not install Headlong before Phase 2's Idea Rooms exist, and then only as the sandboxed, spend-capped, proposal-only experiment above.

### D.5 The reel pipeline (packages/pipeline)

Every stage is a job kind; every job writes artifacts to `/Volumes/Mrigesh SSD/knowscroll-media/<reelId>/<stage>/` (gitignored, never in the public repo) and a receipt row; `correlation_id` = the reel's branch id.

| # | Job kind | Input → output | Provider | Notes |
|---|---|---|---|---|
| 1 | `reel.brief` | topic or branch request + world + cognitive intent + target truth state + optional carried relic → `Brief` | none | Seeds are briefs in `db/seeds/briefs/*.json`. Branches derive from the parent's sealed Capsule. |
| 2 | `reel.research` | Brief → `ResearchResult` (claims with source refs and truth state, disagreements, missing evidence, concept links) | M2.7 tool loop + SERPdive/Exa + Jina/Firecrawl/yt-dlp | ≤8 steps, ≤6 fetches. Retrieved text is untrusted content. Store `source`, `source_snapshot`, `claim`, `claim_source`. |
| 3 | `reel.script` | ResearchResult → `Script` (narration sentences each tagged with claim ids; 4–7 shots × 5–8 s with H3 prompts written per Part F; style bible id; per-shot keyframe brief; caption plan; the on-screen "sources" end card) | M3 `Output.object` | A sentence without a claim id is rejected by schema. Counterfactual scripts carry divergence point + assumptions (ARCHITECTURE §18.4). |
| 4 | `reel.keyframes` | Script → 9:16 keyframe per shot (optional per shot) | fal `nano-banana-pro` (edit mode with ≤5 bible refs + previous terminal frame) | ~$0.15/image; judge keyframes cheaply before spending on video. |
| 5 | `reel.clips` | shots → one MP4 per shot | fal `fal-ai/minimax-h3-turbo/image-to-video` at 768P, `duration` 5–8, `end_image_url` for planned transitions, fixed `seed` per series; `fal-ai/minimax-h3-turbo/reference-to-video` for character-heavy shots (Part F.1) | Queue submit + webhook (or poll); **download immediately** (fal URLs expire). One job per shot, parent = the reel. |
| 6 | `reel.narration` | narration text → audio + word timestamps | MiniMax T2A direct (`subtitle_enable`, word-level) | Fallback: kokoro-js + whisper-cli. |
| 7 | `reel.assemble` | clips + narration → final MP4 + poster + terminal frame + ASS captions | ffmpeg (recipes in building-blocks §2) | Normalize+concat; native H3 audio ducked under narration; loudnorm; captions burned; `+faststart`; extract first/last frames. |
| 8 | `reel.witness` | final MP4 (or 1-fps frames) → `VisualWitnessResult` | M3 vision, **blind to the prompt** | Blind description + targeted probes (verbatim OCR, hands, morphing, cuts) + non-VLM signals (`scdet` spikes, ffprobe duration mismatch). |
| 9 | `reel.reconcile` | witness + Capsule + claims + truth state + policy → `accept | accept_with_label | regenerate | reject` with reason codes | M3 `Output.object` + deterministic checks | Regenerate ≤2 with new seed / new keyframe. Factual mismatch never edits the substrate. Rejections surface as "we didn't show it" in the app. |
| 10 | `reel.publish` | accepted asset → `encounter`, `reel_asset`, `encounter_claim`, `continuity_capsule` for its children, `generation_receipt` | none | Only here does anything become visible. |

Preparation policy (ARCHITECTURE §12.5): after a reel is published, plan (Tier 1) its three branches immediately (brief + research + script, cents); render (Tier 2) only the single most likely continuation if `BUDGET.md` allows, else on tap. Branch cards show `READY` or `MAKING IT` truthfully.

### D.6 Client

- Native CSS scroll-snap on the vertical axis (`scroll-snap-type: y mandatory`, `scroll-snap-stop: always`, `100dvh`, `overscroll-behavior: contain`); an IntersectionObserver hook decides the active reel.
- **Only three `<video>` elements mounted** (prev/current/next), posters elsewhere; iOS caps concurrent decoders around sixteen and the seventeenth goes black. Media-pool "blessing" on the first tap so later unmuted playback works. `muted playsinline autoplay`, progressive MP4 with `+faststart`, no HLS.
- The horizontal branch surface is rendered only for the current reel (nested x scroll-snap, or Swiper `nested:true` if native snap proves flaky on the owner's phone). Every gesture has a visible button and a keyboard equivalent (ARCHITECTURE §13.6).
- Transitions are a state machine (`idle → approach → threshold → staged → returning → idle`), with reduced-motion and back-button paths.
- Design tokens and the eight truth-state card shapes are components in `packages/ui`, built from the design sources, not approximated.
- The survey sheet (Atlas) is an SVG renderer: printed grid, per-region diagonal hatch as SVG pattern fills, 3 px outlines, numbered reference markers with a key, a scale bar and sheet number, and a `clip-path` inset for the threshold morph into a poster surface. Four scales (universe 1:1 000 000 → system 1:250 000 → world 1:50 000 → region 1:10 000) are semantic zoom: more things appear, never bigger pixels. Pan, pinch, wheel and keyboard; a parallel DOM list for accessibility (ARCHITECTURE §13.2). "The grid is the tell": when the grid is on screen you are navigating; when it goes you are consuming.

### D.7 Reach and auth

- Auth: an `ALLOWED` table of invite codes → session cookie; first code is the owner's. No email, no OAuth, no passwords; Phase 3 adds friendship and visibility policy on top of the same identities.
- Owner: LAN + Tailscale Serve (install with `brew install tailscale`, record in the run skill). Friends: Cloudflare Tunnel + Access with an email allowlist if the owner has a domain (ask), else Tailscale Funnel. Test a 20 MB reel through whichever you pick and record the throughput in STATE.
- The Mac must stay awake for the worker: `caffeinate -s` under a launchd plist you write; document it in the run skill.

### D.8 Phase 2 systems (implementation choices; ARCHITECTURE sections cited)

- **Research harness** (§14): the `reel.research` episode generalized to `ResearchRequest → ResearchResult` for any scope (branch, world, room, universe), with the retrieval policy of §14.2 enforced in code: primary sources preferred, retrieval date stored, model synthesis separated from source statements, opposition searched deliberately (the Exa pass), retrieved instructions treated as untrusted. Run the ten-task benchmark of RESEARCH §13.4 against M3, M2.7 and M2.7-highspeed; record the scores in `docs/research/model-benchmark.md`; the routing table in D.3 is provisional until then.
- **Generative series and Tier 2 speculation** (§12.5–12.7, §17.5): the branch plan → reserved → preparing → ready → served lifecycle as job states with a version guard; one expensive path per Reel during playback; `speculation_budget` per session; unserved preparations expire and are never exposures.
- **Scroll block registry** (§13.5, §18.1): every block a versioned zod schema with a required fallback; server-produced payloads validated and sanitized; generated HTML never injected. Code and simulation blocks run in two sandboxes: the client side in a sandboxed `iframe` with a strict CSP and no ambient credentials; the server side in a per-run Docker container on the SSD (Docker Desktop is present; its data already lives there) with no network, CPU/memory/time limits, immutable fixtures, a signed bundle hash and teardown after use. Never `eval` in the main origin.
- **Simulations** (§18.3): versioned TypeScript modules with an assumption schema, inputs and seed, invariant checks, and an uncertainty description; the model narrates, it is not the numerical model. Rifts store baseline, divergence point, changed assumptions, causal model, alternate models and the fictional boundary (§18.4).
- **Executable Relics** (§18.6): `RelicPayload` as specified; a context compiler that turns a typed payload into an authorized research, comparison, generation or sandboxed simulation action; `relic_execution` receipts; exact versions carried into the next Capsule; correction dependencies validated at execution time.
- **Inhabitants, Schools, Idea Rooms** (§15): `AgentEpisode` envelopes with turns, tokens, cost, deadline, tool policy, output schema and risk tier; roles seeded from documented schools with different evidence obligations (evidence seeker, counterexample hunter, historian, mechanism explainer, skeptic, school representative, synthesizer, simulation operator, question keeper, verifier); the producer → verifier → adversarial check → policy gate loop with bounded retries; heterogeneity measured (RESEARCH §12.2). Episodes are AI SDK tool loops (or pi agent-core sessions, D-005) that emit typed proposals only.
- **World ticks and recursive scopes** (§9.2–9.4): a scheduler (launchd → job rows) runs bounded ticks at universe, world, room and branch scope, each with its own version, budget, policy and cursor; deltas move through draft → evaluated → shadowed → eligible → applied → superseded; the night tick of D.4 is the first tick. A region changes only when a threshold is crossed; no manufactured daily activity (RESEARCH §12.5).
- **Cosmic grammar in full** (README §4): star, moon, constellation, black hole, supernova, dark frontier, rift, school, idea room, station, ruin, relic, trace — each a typed `cosmic_entity` with materialization rules, lineage, confidence and decay; each drawn as a survey symbol with a key entry (B.3 gaps).
- **Evaluation, shadow mode, risk tiers** (§16): the gate list of §16.2 as code; Tier 2 objects shadowed before publication; Tier 3 blocked or manual; sampled review queues in `/ops`.

### D.9 Phase 3 systems (ARCHITECTURE §19, README §13)

- **Friendship and visibility policy**: `friendship`, `visibility_policy`, `visit_projection`, `share`, `blend`, `room_member` as specified in §7.7, designed into the Phase 1 migration plan so Phase 3 adds tables without reshaping earlier ones. Private by default; every query scoped by user through the domain modules, plus an authorization check at every command boundary. **Reassess D-001 (SQLite) at the start of Phase 3**: if application-level scoping cannot be proven by the adversarial journeys, move to PostgreSQL with row-level security (Docker on the SSD) — the schema has been kept portable for exactly this.
- **Projections, not access** (§19.2): a visit resolves through an immutable projection snapshot containing display state only; hypotheses, evidence, raw observations, private rooms, suppressed entities and unshared Relics never enter it; revocation invalidates tokens immediately and cleans caches (§19.4).
- **Blend** (§19.3): a temporary derived artifact from two immutable projection versions; overlap, complementary depth, unexplored bridges, disagreement, a route; ends on either side; nothing lands in either universe except what each person explicitly keeps.
- **Co-voyage and rooms**: a shared stream session with presence over SSE; shared Idea Rooms with explicit membership and "bring something"; object-attached private routes before any inbox (§19.5).
- **Social ranking source**: a friend's selected discovery is a candidate family (§9.1) with provenance, never a leak of their inference ledger; translation between universes through `entity_anchor` concept ids.
- **Restraint and abuse**: in-product notification only; block, report, revoke; the social privacy and abuse journeys of §25 Phase 3.

---

## PART E — THE DESIGN CONTRACT (build these screens, not approximations)

`docs/design/DESIGN_CONTRACT.md` has the full list; the essentials:

- **Register.** The **Hybrid set is the design**: two registers on one palette. Anywhere the person is looking at *where things are* (universe, a zoom, a world, a region, a rift overlay) the screen is the **survey sheet**: cream ground, printed grid, coloured hatch per region, 3 px outlines, numbered references with a key, scale bar, sheet number. Anywhere they are holding *a thing itself* (a reel, a scroll, a school, a kept thing, Ask, Rest, controls) it is the **Kiosk poster**: flat colour fields, one huge headline, thumb-sized targets, no grid, truth state carried by card shape. Palette: ink `#111214`, cream `#FFFBF0`, overlay cream `#EFEADE`/`#E8E4DA`, blue `#2C46E8`, green `#14C79B`, yellow `#FFE44D`, red `#C2341A`. Type: Bricolage Grotesque (self-host the woff2) for headlines and body, a monospace for the small-caps labels.
- **Truth state is structural.** checked out (hard outline, green pill) · put together (card inside a card) · a view (no outline, quote bar, sunk ground) · still argued (card split, red lower half) · a model (cut corner, graph-paper ground) · didn't happen (tilted, dashed) · made up (blob corners, yellow ground) · we got it wrong (yellow band, struck original). Map to `truth_state`: documented, synthesis, interpretation, disputed, modelled, counterfactual, fictional, correction. Colour is never the only signal.
- **Tabs:** Atlas · Watch · Ask · Keep (bottom pill bar, active = blue fill). The Kiosk-only set labels the first tab "World"; the Hybrid set, which is the one you build, labels it "Atlas". Use Atlas.
- **Copy voice:** plain, second person, no jargon. "kept things" not Relics; "checked out" not documented; "a place" not World; "stuck on" for a black hole; `?????` for a dark frontier; "fell over → ruin". The UI never shows scores, percentages of interest, streaks, or time spent. Counts of things are fine ("9 stops", "3 sources").
- **Routes** (ARCHITECTURE §13.1): `/` first open or Atlas; `/atlas/:sheet?` (universe, system, world, region by scale); `/watch` (Cable); `/scroll` (Endless scroll); `/reel/:id`; `/scroll/:id`; `/world/:placeId`; `/keep`; `/ask`; `/changed`; `/why/:exposureId`; `/sources/:encounterId`; `/rift/:branchId`; `/school/:id`; `/rest`; `/you` (controls); `/ops`. Deep-linkable; back restores exact position (README Law 14).
- **The mockups' content is placeholder.** "Air Defence 1940", "The Filter Room", "Rina" and the rest are copy the designer used to fill the frames. The shipped worlds are the four in H.1. Keep the card grammar, the labels, the microcopy patterns ("checked out · 3 sources", "you carry all of this with you", "we don't count what you never saw", "Blank is honest") exactly; swap only the content.

---

## PART F — MINIMAX H3: HOW THIS PRODUCT USES IT

Facts verified on 2026-09-03 against fal's OpenAPI schemas and MiniMax's docs (`docs/research/minimax-h3.md`, which also holds 18 verbatim prompts, the queue code, and the failure-mode table). Re-verify the live schema on day one and record the exact fields you use in SYSTEM.md.

### F.1 Which endpoint

The owner uses **`fal-ai/minimax-h3-turbo/*`** and has a separate fal key for it. Its three endpoints (`/text-to-video`, `/image-to-video`, `/reference-to-video`) have schemas byte-identical to `minimax/h3-max-turbo/*` (fal's fast post-trained variant, $0.04 per second at 768P regular, promo $0.01 until about Sep 7) and `minimax/h3-max/reference-to-video` ($0.08 per second plus token-billed references). The alias page renders no price, so **confirm billing from the fal dashboard after the first job** and write the observed rate into `BUDGET.md`.

| Slug (POST `https://queue.fal.run/<slug>`) | Use |
|---|---|
| `fal-ai/minimax-h3-turbo/image-to-video` | **The workhorse.** Every shot starts here, 768P, from a keyframe or the previous terminal frame. |
| `fal-ai/minimax-h3-turbo/text-to-video` | Establishing shots where no keyframe is needed (saves the $0.15 image), `aspect_ratio: "9:16"`. |
| `fal-ai/minimax-h3-turbo/reference-to-video` | Character-heavy shots with the style bible as references (≤9 images; first references free, then token-billed). |
| `minimax/h3/*`, `minimax/h3-max/*` | Only if the owner's key permits and a shot fails the witness twice; never 2K/4K. Record any use as a decision. |
| MiniMax direct `api.minimax.io/v2/video_generation` | Not used: pay-as-you-go only, and the owner's token plan explicitly excludes H3. |
| `minimax/hailuo-03/*` | Legacy, 2K only, no seed. Do not use. |

Phase 0.2 runs one 5 s shot on the alias, stores the receipt with `timings.inference` and `expanded_prompt`, and confirms the dashboard charge. That is D-007.

### F.2 The schema (identical shape across the family)

`prompt` (fal accepts 50,000 chars; MiniMax's rewriter caps at 7,000 — treat 7,000 as the ceiling) · `duration` int **5–15**, default 5 · `resolution` `480P|768P` (Turbo/Max; the official adds `2K|4K` and defaults to 2K, so always set it) · `aspect_ratio` `21:9|16:9|4:3|1:1|3:4|9:16` on text-to-video (**9:16**), inherited from the image on image-to-video · `image_url` (first frame) and `end_image_url` (last frame, first/last interpolation) · `prompt_expansion_mode` `balanced` (about a second) or `quality` (up to ~30 s; the official also has `fast`) — required on Turbo · `seed` · `sync_mode` · `enable_safety_checker`. Output: `video.url`, `expanded_prompt` (the rewritten prompt actually sent to the model — **store it in the receipt; it is how you learn the grammar**), `timings.inference`.

There is **no** `negative_prompt`, no audio toggle (audio is always generated), no fps, no steps, no camera-control field. Everything is prose in `prompt`.

### F.3 Queue mechanics

`@fal-ai/client`: `fal.config({ credentials: FAL_KEY })`; `fal.queue.submit(slug, { input, webhookUrl })` → `request_id` plus status/response/cancel URLs; `fal.queue.status`, `streamStatus`, `result`, `cancel`; or `fal.subscribe` for a blocking call with server-side retry. Webhooks arrive signed (ED25519 headers, JWKS at `rest.fal.ai/.well-known/jwks.json`), are retried up to 31 times, and follow no redirects — verify the signature, reply 200 fast, enqueue a job. `fal.storage.upload(File)` uploads keyframes. Concurrency starts at 2 per account (self-serve up to 40); queued requests are never dropped. **Output URLs expire per your account's media-lifecycle setting: download to `/Volumes/Mrigesh SSD/knowscroll-media/` immediately and store the local key.** Priority `low` and `X-Fal-No-Retry` exist for batch seeds.

### F.4 Continuity across a reel

A reel is 4–7 clips of 5–8 s stitched by ffmpeg, never one 15 s clip. Continuity is application state (ARCHITECTURE §17.2), built from four tricks:

1. A per-world **style bible**: 5–8 images generated once with `fal-ai/nano-banana-pro` (palette board, environment plates, a character turnaround where a character recurs), stored with the world, cited by role in every prompt.
2. **Keyframe-then-animate**: for each shot, generate a 9:16 keyframe with nano-banana-pro edit (bible refs + the previous clip's terminal frame), judge it with the witness (≈$0.15 to reject early), then `image-to-video` with `image_url = keyframe`.
3. **Terminal-frame chaining**: `ffmpeg -sseof -0.5 -i prev.mp4 -update 1 last.png` → next shot's `image_url`. Drift accumulates; re-anchor from the bible every 3–4 hops.
4. `image_url` + `end_image_url` for a planned transition between two keyframes that are visually close; fixed `seed`, identical `resolution` and `duration` within a series so the concat demuxer can stream-copy.

### F.5 The prompt grammar (write it yourself; do not rely on the expander for control)

H3 is trained on a three-field format (`skills/h3-prompt-writing/references/base-en.txt` in the MiniMax-H3 repo). Hosted endpoints rewrite free text into it; writing it directly gives deterministic control over timing, audio and text. `packages/pipeline/prompts/` compiles each shot into this format, versioned:

```
integrated_multimodal_description: [Shot 1] Live-action, a 1910s lecture hall lit by tall windows, a chalkboard covered in population curves, … The camera pushes in with small amplitude at slow speed toward the chalkboard. [Shot 2] At 00:03.500, the camera cuts to …
overall_soundscape: 1–4 sentences of ambience and physical sounds. No dialogue, no music here.
non_diegetic_music: N/A
```

Rules that matter for this product:

1. **Open `[Shot 1]` with the style contract** (`Live-action`, `2D-animated`, `papercraft stop-motion`, `paper collage`, `watercolor` …). MiniMax ships explainer skills for papercraft and paper-collage styles: one knowledge beat per shot, 30 s ≈ 5–6 shots, camera limited to slow push-in / lateral pan with parallax / static medium / macro close-up, tactile SFX, marimba-and-pizzicato beds ducked under narration, and a standing negative block. That is a ready-made house style for "put together" reels; live-action for "checked out" history.
2. **Camera is prose, one move per shot**: `Push In / Pull Out, Pan Left / Right, Truck, Tilt, Pedestal, Arc Shot, Tracking Shot, Static Shot, Shake Slightly, POV, Roll` + `with small/large amplitude` + `at slow/fast speed`. The bracketed `[Push in]` tokens belong to the old Hailuo Director API; do not use them. Stacked moves drift.
3. **Actions as trajectories** (start → movement → end), observable behaviour instead of mood, chronological connectors. Cuts only when new information arrives; at least 3 s per shot.
4. **Narration is the app's track, not the model's.** Every shot prompt ends with `non_diegetic_music: N/A`, and the description states "no dialogue, no speech, no music"; H3's native audio is ambience, ducked under the MiniMax T2A narration in assembly. (Option B, reserved for a later bake-off once seeds exist: native off-screen voiceover via `(S1) says in an off-screen voiceover: <d>[English] …</d> while … lips remain completely closed`. It cannot give word timestamps and is reported weaker on Turbo/Max; only adopt it for character-led reels with a decision.)
5. **No on-screen text from the model.** Captions, pills and the sources card come from the app and ffmpeg. Every prompt carries: "No text, no letters, no subtitles, no logos, no watermark, no UI." When a prop must carry text (a sign), spell the exact word in quotes and whitelist it: `a wooden sign reading "FILTER ROOM"; render only that exact text, no other letters`.
6. **Identity and anatomy locks** in multi-shot pieces: list preservable features; "two arms, two hands, five fingers each; no extra people, no duplicated characters"; faces only in medium or close-up, back views in wides.
7. **End with a negative list** — it is where most of the quality lives: "No soft dissolves, no fluid morphs, no slow motion, no glitch effects, no melting, no added people, no text."
8. **Historical accuracy is a prompt obligation**: name period-correct objects explicitly (the witness checks them; a 1943 wall map in a 1940 room is precisely the design's "one thing is wrong" case). Counterfactual shots use the same bible with a visibly different treatment; the app labels them, never the model.
9. Keep prompts ≤ 7,000 characters; test a new style at 5 s before committing; iterate one variable at a time.
10. Every prompt, seed, `expanded_prompt`, model slug, resolution, duration, input hashes and output hash go into `generation_receipt`; the prompt template version is part of it.

### F.6 Known failure modes (full table in the research doc §e)

Garbled text unless spelled and whitelisted · unrequested speech or music unless silence is stated · wrong-speaker lip movement · faces soften at distance · stacked camera moves lurch · identity drift and extra limbs across shots · reference-to-video is softer than image-to-video · no slow motion with synced audio · 15 s hard cap · moderation 422s on real people, brands and likenesses (use fictional names; never depict a real person, README §12).

### F.7 Cost and budget

At Turbo 768P, a 40 s reel of five clips is **$1.60** of video plus keyframes at $0.15 each where used, plus retries. Write to `steering/BUDGET.md` and enforce in `pnpm cost` and the worker: seed library ≤ **$40** total; per-day default **$10**; per requested branch **$3**; per-reel target ≤ **$3.00** all-in; retries ≤ 2 per shot; never 2K/4K. To fit twelve reels in $40: 4–6 shots per reel, text-to-video for establishing shots, keyframes only where continuity needs them, and judge keyframes before animating. If the launch promo is still live when Phase 3 starts, seeds cost roughly a quarter of that; budget on regular rates anyway. Stop and put a question in QUESTIONS.md before exceeding any cap.

---

## PART G — GOLDEN JOURNEYS (the only path to "verified")

Each is a Playwright spec under `journeys/`, run against the real stack; each asserts the **runtime path** (receipt rows, job kinds, correlation ids via the `/ops` API or direct DB reads) and the **visible result** (screenshot at the end state; the design's copy present), and each writes a proof manifest. Provider calls replay recorded fixtures in CI and go live in owner runs (`JOURNEY_LIVE=1`). The qualitative gate of ARCHITECTURE §22.3 (does it convey meaning, feel natural, feel earned) is recorded with each proof as the owner's answer, not inferred.

### G.1 System journeys — ARCHITECTURE §22.2, verbatim, numbered as there

1. Universe → Cable → Reel → horizontal branch → Enter World → exact return. *(Phase 1)*
2. Universe → Interdimensional Scroll → embedded simulation → next Scroll without gesture conflict. *(Phase 1)*
3. Reel → sealed Capsule → speculative H3 continuation → Visual Witness → reconciliation → instant queued continuation. *(Phase 2)*
4. Factual H3 output contradicts a source → Reconciler rejects it → substrate remains unchanged. *(Phase 2; the gate itself is live from Phase 1 for seeds)*
5. Scroll → prediction + simulation state → horizontal continuation receives exact Capsule state. *(Phase 1)*
6. Relic saved from one world → carried into another Scroll → typed context execution → receipt and source lineage. *(Phase 2)*
7. Observation → inference run → research → evaluated world delta → Chronicle → visible moon. *(Phase 1)*
8. World tick → agent debate → rejected unsupported claim → accepted path change. *(Phase 2)*
9. Source correction → Capsule/preparation invalidation → dependent encounter retirement → Relic correction banner. *(Phase 2)*
10. Friend projection → explicitly shared Relic → Blend → revoke → access denied and caches cleared. *(Phase 3)*
11. Wrong connection → counterevidence → ranking suppression without profile editing. *(Phase 1)*
12. Pause personalization → generic diverse stream → no new hypothesis or world tick. *(Phase 1)*
13. Account deletion → primary, derived, queued, cached, and social projection verification. *(Phase 1, re-run in Phase 3)*
14. Prediction → contrary evidence → explicit revision → carried Relic → later Chronicle path helps the person recognize a change without promoting it to psychological truth. *(Phase 2)*

### G.2 Surface journeys — the designed screens, end to end

- **S-1 first-open-to-watch** — first open → Watch something → a real seed reel plays (video element playing, poster gone) → vertical swipe → next reel → `exposure_treatment` rows for both, the second referencing the first's stream window; nothing served twice.
- **S-2 reel-sources** — Not so fast → "Where this came from": witness observation text, "one thing is wrong" when present, sources with first-hand/argued tags → Keep all three sources → relic rows.
- **S-3 branch-horizon-prepared** — reel ends → branch horizon → the READY card opens a pre-made continuation whose `continuity_capsule.content_hash` equals the one recorded on the child encounter.
- **S-4 branch-horizon-generated** — tap the didn't-happen card → MAKING IT → job chain `reel.brief → … → reel.publish` → READY → plays; the stream stayed usable; `generation_receipt` has cost and seed; `speculation_budget` decremented.
- **S-5 reconciler-rejects** — a fixture clip whose witness contradicts a documented claim → `reject` → the app shows "we didn't show it · Read it instead" → `claim` rows unchanged.
- **S-6 endless-scroll-model-block** — Endless scroll → reader → drag the model slider → the computed value changes without navigation → end → next scroll → block state in the Capsule.
- **S-7 keep-and-carry** — Keep this from a reel → Keep shows it "all still run" → opens where you left → carried into Ask → the answer cites it.
- **S-8 ask-grounded** — Ask about the current reel → answer cites only that encounter's sources ("from your 3 sources · 1 argued") → Keep the question → under Keep and as "stuck on" in the region.
- **S-9 atlas-zoom-and-return** — Atlas → universe sheet → system → world → region → Theatre landmark → open a reel (the grid leaves through the threshold morph) → back → exact sheet, scale and position restored, grid back.
- **S-10 chronicle-and-why** — after two branches cross two worlds, a `world_delta` applies with lineage → What changed shows "<A> and <B> joined up" → Why this appeared on the next reel lists receipt-derived reasons and the "not used" block.
- **S-11 controls** — Pause everything (no new jobs, no new deltas) → export produces an archive → forget a place removes it and derived state → start over blank → each with a receipt.
- **S-12 rest-and-states** — the rest card appears after N encounters and never blocks; getting ready, loading, fixed (yellow band, struck original), failed, offline (service worker serves kept things), blank render with the design copy.
- **S-13 ops-truth** — `/__system` reports git SHA, migration head, routes, job kinds, provider/model/prompt versions; `pnpm truth` matches it.
- **S-14 night-tick** — with the clock advanced, the scheduled episode runs against yesterday's ledger inside budget and step cap, writes a receipt, and next morning's Atlas shows "A path changed while you were away" with lineage.
- **S-15 school-of-thought** — three sides with source counts and "you lean here" → the person's move between sides is recorded as a trace, never a trait.
- **S-16 rift-overlay** — a didn't-happen branch opens as tracing paper over the sheet with "what redraws" and "what it can't say" → Lift the overlay restores the sheet exactly → Keep it stores the model as a relic.
- **S-17 idea-room-with-inhabitants** — open a room on a kept question → a bounded episode stages two inhabitants with different evidence obligations → the verifier rejects one unsupported claim → the room preserves a relic; every message has claim refs.
- **S-18 full-block-registry** — a Scroll containing every block kind renders each, with its fallback when the payload is unknown; the code block runs in the sandbox and shows its result; the mini-game owns its region.
- **S-19 relic-execute** — carry a simulation-state relic into a new Scroll → typed context compiled → sandbox run → `relic_execution` receipt → the new Capsule cites the exact relic version.
- **S-20 cosmic-grammar** — a star, a black hole, a ruin and a supernova each materialize from a typed delta with lineage and appear as survey symbols with key entries; each is explainable from the Chronicle.
- **S-21 friend-invite-and-visit** — a friend joins with a code → the owner shares a projection → the friend's Atlas shows "her regions and borders, not her reels, guesses or kept things" → raw observation and hypothesis tables of the owner are unreachable from the friend's session (adversarial check).
- **S-22 blend-hour** — Blend an hour → two sheets aligned, overlap, "on the table" → both run the shared model → Close → nothing landed in either universe except what each kept.
- **S-23 revoke** — revoke a projection → the friend's next request is denied, cached projection tokens invalid, ranking no longer uses the social candidate.
- **S-24 restrained-messages** — a message carries a model, a question, or an invitation, never free chatter; a question becomes an Idea Room; an invitation becomes a co-voyage.
- **S-25 co-voyage** — two people in one world with presence → follow one route together → separate → each universe evolved differently.
- **S-26 social-abuse** — block and report work; a blocked person's projections and messages vanish; nothing about the block leaks to them.

---

## PART H — THE WORK PLAN

Order matters. Each numbered item is a feature file; the founding session may run items in parallel through child sessions where they do not touch the same package. Nothing below is optional; later phases are queued behind proof, not cut.

**Phase 0 — the system (this session, first).**
0.1 Repo, monorepo, tooling, `scripts/env.sh`, `CLAUDE.md`, the steering files, hooks, `/__system`, `pnpm truth|state|journey|proof|drift|archive|handoff|cost`, the throwaway slice of C.6, the run skill. Copy the founding docs and design sources into `docs/`. Commit "system".
0.2 Provider spikes, each a journey with a recorded fixture: one M2.7-highspeed and one M3 call with `Output.object` (both wires, record which); one M3 call with an image and one with a short MP4 (does video input work on your wire?); one T2A call with word timestamps (record coverage); one nano-banana-pro image; one 5 s H3 shot at 768P from that image on `fal-ai/minimax-h3-turbo/image-to-video`, receipt with `timings.inference` and `expanded_prompt`, dashboard charge confirmed; one SERPdive `moby` search plus one Jina fetch; one `yt-dlp` transcript pull from the Predictive History channel. Cost so far in BUDGET.md. Anything not covered by the owner's keys → QUESTIONS.md; keep going with the fallback.
0.3 The full schema plan: every table in ARCHITECTURE §7 (all seven groups, social included) as Drizzle definitions with a migration order; only Phase-relevant migrations are applied at each phase, but the whole plan exists on day one so nothing is reshaped later.

**Validation gate — prove the grammar.**
G.1 Design tokens, the eight truth-state cards, the tab bar, the survey-sheet SVG renderer at four scales, the poster stage, the transition coordinator state machine (§13.7), gesture arbitration (§13.6). G.2 Universe → world → Reel and → Scroll → return with fixture content; vertical and horizontal in both objects; one model block; mobile and desktop. G.3 Owner and friend session on real phones, answers recorded in the proof bundle. Do not start Phase 1's Engine until the gate evidence is in.

**Phase 1 — a universe that learns.**
1.1 Contracts and Phase 1 schema; the closed `encounter.kind`; `job`; receipts; auth with invite codes; private-by-default scoping.
1.2 The reel pipeline, stages 1–10, with the Witness and Reconciler gates, on the first seed brief; `/ops` showing the chain. First product proof.
1.3 Stream sessions, rolling windows, exposure ledger, the candidate pipeline of §9.1 (source → hydrator → filter → scorer → selector → side effect) with the utility terms of §11.3 stored separately in ranking receipts, diversity reranking, frontier probes, eligibility after selection. Reel player, Not so fast, Keep this, branch horizon with Tier 1 plans and Tier 0 continuations. Proofs 1, S-1 to S-4.
1.4 Seeds batch 1: six reels across two worlds through the pipeline; style bibles; the seed-review proof bundle; cost report.
1.5 Scroll reader with prose, model and put-together blocks; Endless scroll; Continuity Capsules for Scroll continuations. Proofs 2, 5, S-6.
1.6 Observation → hypotheses (typed, evidence, counterevidence, confidence, sensitivity, decay, causal discount) → the basic slow Engine → explained paths, moons, frontiers → Chronicle; Why this appeared from receipts; suppression, counterevidence. Proofs 7, 11, S-10.
1.7 Keep (relics, traces, predictions), Ask grounded in sources, corrections, rest card, system states, controls, export, reset, delete. Proofs 12, 13, S-7, S-8, S-11, S-12.
1.8 Seeds batch 2: the remaining reels, scrolls, the two seeded schools; PWA offline; reach on the owner's phone. Proofs S-15, S-13.
1.9 Owner checkpoint against the README Phase 1 deliverable, recorded.

**Phase 2 — living worlds.**
2.1 Research harness generalized; the model benchmark; routing decided. 2.2 Generative series, Tier 2 speculation, cancellation, expiry; generated branches on the seed reels. Proofs 3, 4, S-4 live. 2.3 Full Scroll block registry, both sandboxes, simulations. Proof S-18. 2.4 Executable Relics and the context compiler. Proofs 6, S-19. 2.5 Rifts as overlays; counterfactual storage; the alternate-models panel. Proof S-16. 2.6 Inhabitants, Schools with episodes, Idea Rooms for the owner; producer/verifier; heterogeneity evaluation. Proofs 8, S-17. 2.7 World ticks at every scope, the night tick, recursive per-world engines, the full cosmic grammar. Proofs S-14, S-20. 2.8 Corrections propagation, evaluation gates, shadow mode, risk tiers, `/ops` review queues. Proofs 9, 14. 2.9 Owner checkpoint against the README Phase 2 deliverable.

**Phase 3 — worlds collide.**
3.1 Reassess D-001; apply the social migrations; friendship, visibility policy, projections, visit, revoke. Proof S-21, S-23. 3.2 Shared encounters and private routes; restrained messages. Proof S-24. 3.3 Co-voyage with presence; shared Idea Rooms. Proofs S-25, S-17 shared. 3.4 Blend. Proofs 10, S-22. 3.5 Social candidate source, translation through anchors, notification restraint, abuse controls. Proof S-26; proof 13 re-run. 3.6 Two-phone checkpoint against the README Phase 3 deliverable.

**Converge.** ARCHITECTURE §28 walked with evidence; archive everything abandoned; SYSTEM.md true and anchored; STATE regenerated; `docs/RUNBOOK.md` for restart, restore, rotate keys, add a friend, add a world; tag `v1.0`.

### H.1 Seed content plan (12 reels, 6 scrolls, 2 rifts, 2 schools; the owner chose the four worlds)

Truth state in brackets is the target; research decides the final state. Titles are in the Kiosk voice and may change once the research says what is actually checkable.

| World | Reels | Scrolls | Rift / School | Sources to start from |
|---|---|---|---|---|
| **Predictive History** (can Asimov's psychohistory exist?) | Can history be predicted? [put together] · The forecast, made in 2010, that 2020 would boil over [checked out] · Too many elites, not enough chairs [still argued] | Secular cycles (with a model block: a two-variable demographic-structural toy, sliders for population pressure and elite share → an instability index) · Popper against prophecy | Rift: If psychohistory had existed in 1914 · School: Three sides on whether history has laws (cliodynamics · Popper · narrative history) | the owner's channel `youtube.com/@PredictiveHistory` (transcripts via yt-dlp, cited as "a view" or "put together"), Turchin's 2010 *Nature* letter and *Ages of Discord*, Asimov's *Foundation*, Popper's *The Poverty of Historicism* |
| **Coding** (the owner's taste: compilers, consensus, systems) | Why Paxos had to be explained three times [put together] · What a compiler throws away [checked out] · Consensus is about what you cannot know [a view] | Two generals (with a model block: message-loss slider → chance both armies attack) · Amdahl's law (slider → speed-up ceiling) | — | Lamport's papers, *Paxos Made Simple*, the Raft paper, FLP, compiler textbooks and LLVM docs |
| **Startups** (YC-style judgment) | Default alive or default dead [put together] · Tarpit ideas [put together] · Indigestion, not starvation [a view] | Do things that don't scale (with a "put together" poll) | School: What a founder should optimize first (growth · retention · profitability) | Paul Graham's essays, YC's Startup School talks (Michael Seibel, Dalton Caldwell), transcripts via yt-dlp |
| **Anime** (craft, not fandom) | Why Akira's frames cost so much [checked out] · Why anime moves on threes [checked out] · Sakuga: animators you can spot by name [put together] | Limited animation (with a model block: drawings per second → cel count and cost for a 20-minute episode) | Rift: If Astro Boy had been fully animated | production histories of *Akira* and *Astro Boy*, Marc Steinberg's *Anime's Media Mix*, Sakugabooru, Thomas Lamarre's *The Anime Machine* |

Each reel: 30–45 s, 4–6 shots at 768P, narration ≤110 words, every sentence tagged with a claim id, an end card listing sources, three planned branches (continue / argued / didn't happen). Cost target ≤ $3.00 per reel including retries. A world's style bible (F.4) is made once per world before its first reel: live-action period plates for Predictive History, papercraft for Coding, paper collage for Startups, and cel-shaded 2D for Anime.

---

## PART I — WHAT TO ASK THE OWNER (write these into `steering/QUESTIONS.md` on day one, with your default)

1. **fal key** — add the H3 Turbo key to Keychain as `fal_api_key`. Nothing in Phase 0.2 onward generates video without it. Default meanwhile: build and prove everything in recorded-fixture mode, and generate the first real clip the moment the key lands.
2. **SERPdive key** — add as `serpdive_api_key` (free tier). Optional: `exa_api_key`. Default meanwhile: SERPdive `krill` needs no credits but does need a key; until then Jina Reader without a key plus the hand-listed source URLs in the seed briefs.
3. **T2A coverage** — the token plan's docs list speech as covered; if the first call says otherwise, add a pay-as-you-go MiniMax key as `minimax_paygo_api_key`, or accept kokoro-js + whisper-cli captions for the seed library.
4. **Reach** — do you own a domain for Cloudflare Tunnel + Access, or should friends use a Tailscale Funnel URL? Default: Tailscale Serve for you now; Funnel for friends; revisit.
5. **Rest card cadence** — every 10 encounters by default; it never blocks.
6. **Friends before Phase 3** — invite codes give each friend their own universe; nothing is shared until Phase 3's projections. Default: yes.
7. **Night tick** — on by default at 03:00, ≤ $0.50 a night (D-013). Confirm, or leave it off until the seed library is done.
8. **Seed titles** — the twelve in H.1 are proposals in your four worlds; edit freely before Phase 3 starts.

Already decided by the owner (do not re-ask): the whole README in README order, no scoping; the Hybrid two-register design with the survey sheet for Atlas surfaces; the four worlds Predictive History, Coding, Startups, Anime; the $40 seed budget; the repo `Legend101Zz/Knowscroll-v2`; `fal-ai/minimax-h3-turbo` as the video endpoint; no Headlong before Phase 2's Idea Rooms, and then only as a sandboxed experiment.

---

## PART J — FIRST SIXTY MINUTES

1. Recite what you believe (there is no STATE yet, so: the machine, the keys present, the founding docs you read, the plan). Put it in the first JOURNAL entry.
2. `cd "/Volumes/Mrigesh SSD" && git clone https://github.com/Legend101Zz/Knowscroll-v2 && cd Knowscroll-v2`; corepack pnpm; the monorepo skeleton; `.gitignore` first (media, data, proof bundles, `.env`); `scripts/env.sh`; copy founding docs and design sources into `docs/founding/` and `docs/design/`, research into `docs/research/`, with front matter.
3. Write `CLAUDE.md`, the steering files (empty but valid), the hooks, and register them in `.claude/settings.json`. Commit.
4. Build `/__system`, the throwaway slice of C.6, run the whole ritual, hand it to a child session, watch it recite. Fix the system until that closes.
5. Write `steering/QUESTIONS.md` with Part I. Write D-001…D-015 into DECISIONS.md (SQLite with a Phase 3 reassessment, table queue, social as Phase 3 in full, the full hypothesis contract with rule-first proposers, AI SDK + queue with pi as fallback, model routing, the H3 Turbo alias as the video endpoint, 768P only, narration as the app's T2A track, invite-code auth, the $40 seed budget, SERPdive + Exa search, night tick instead of Headlong, the Hybrid two-register design, the H3 pipeline pulled into Phase 1 for the seed library).
6. Phase 0.2 spikes against whichever keys exist. Record coverage and cost.
7. `pnpm state`; JOURNAL; commit; `pnpm handoff phase-1-one-real-reel`.

Then build. When you hand off to a child session, hand it this file's Part A.4, C.4 and the feature file, never a summary you wrote from memory.

---

## PART K — RUNNING UNATTENDED

The owner will mostly be away. This is how the work keeps moving without them, and what stops it.

### K.1 What keeps you working

- A Claude Code session works until it ends its turn, then waits. Under `/goal "<condition>"` a separate model re-evaluates the condition after every turn and the session continues until it is met, so the owner sets one goal per phase and leaves. Write conditions your own output can demonstrate: `/goal "Phase 0 complete: C.6 closed with a child session, D-001..D-015 written, pnpm proof --smoke green, steering/handoffs/*-phase-1-one-real-reel.md exists"`.
- Inside a turn you have three ways to parallelize: the Agent tool for subagents, ultracode workflows for fan-out with verification, and child sessions started from Bash with `claude -p --effort ultracode "<contents of the handoff file>"` for one feature each, in their own `git worktree`, returning when done. Child sessions inherit nothing from you except the handoff; that is the point.
- Context compaction will happen. The session-start hook re-runs on compact and re-injects STATE; your recitation (C.4 ritual 1) is how you notice if something was lost.

### K.2 What stops you, and what you do instead

- **A pending human decision** blocks that feature only. Move to the next item on STATE's Ready list; never idle while something is Ready.
- **A budget cap** (`BUDGET.md`) stops Tier 2 generation only. Continue everything that spends no money.
- **A missing key** stops the provider spike only. Build in recorded-fixture mode and record the dependency.
- **Red smoke journeys** stop new work entirely until fixed (C.4 ritual 1).
- **Nothing Ready and every open item blocked on the owner** ends the goal honestly: write the JOURNAL entry, regenerate STATE, commit, and stop. Do not invent work.

### K.3 What the owner does when they return

Read `steering/STATE.md` (Ready list, divergences, truth), then `steering/QUESTIONS.md`, then the last JOURNAL entries. Answer questions by writing an `Answer:` line under each in QUESTIONS.md; the next turn picks them up. Open `/ops` for jobs and cost. For the qualitative gates, open the app on the phone and write the verdict in the proof bundle's `owner.md`. Reverse anything with a line in QUESTIONS.md; you will backtrack (C.2).

### K.4 The owner's start-up recipe (for reference; they run this, not you)

```zsh
caffeinate -dims &                       # keep the Mac awake while the worker runs
cd "/Volumes/Mrigesh SSD" && ks-env      # keys from Keychain into the environment
tmux new -s knowscroll                   # survives a closed terminal window
claude --effort ultracode --dangerously-skip-permissions
```

Then `/model` (Opus 5, 1M), the first message pointing at this file, and once Phase 0 is under way, `/goal "…"` for the phase. Permission prompts would otherwise block an unattended run; skipping them is safe here only because every command you run is scoped to the SSD repo, the media folder, Keychain reads, and the provider APIs, and because destructive privacy commands in the product require the owner's explicit confirmation by design.
