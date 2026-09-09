---
status: proposed
authority: architecture
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. API names are proposals; the KnowScroll mapping cites existing decisions by id.
---

# SDK, server, CLI, and how KnowScroll consumes it

Cutroom has one API and four surfaces. The **SDK** is the API as a TypeScript library. The **server** is the same API over HTTP with an event stream. The **CLI** is a human client of the SDK. The **MCP server** exposes the agent's tools to other agents. KnowScroll uses the SDK in-process inside its worker.

```
KnowScroll worker ──► @cutroom/sdk (in-process) ──► runtime ──► providers / engine
developer         ──► cutroom CLI ──► @cutroom/sdk ──► runtime
future UI         ──► HTTP + SSE  ──► cutroom serve ──► runtime
Claude Code       ──► MCP        ──► cutroom mcp   ──► runtime
```

## 1. Packages

| Package | Contents | License intent |
|---|---|---|
| `@cutroom/core` | Cut schema, ops, diff, validation, render keys; store; scheduler; workers; gates framework; agent runtime; workflows | Apache-2.0 |
| `@cutroom/sdk` | the public typed facade; `Cutroom.open()` (in-process) and `Cutroom.connect()` (remote, same interface) | Apache-2.0 |
| `@cutroom/cli` | `cutroom` binary: interactive sessions, log/diff/checkout, render, jobs, cost, serve, mcp | Apache-2.0 |
| `@cutroom/engine-ffmpeg` | RenderEngine adapter | Apache-2.0 |
| `@cutroom/provider-fal`, `@cutroom/provider-minimax`, … | provider adapters with endpoint descriptors and contract tests | Apache-2.0 |
| `@cutroom/gates` | built-in gates (technical, text, audio, witness, brief, continuity, cut) | Apache-2.0 |
| `@cutroom/mcp` | MCP server exposing the tool table | Apache-2.0 |

Node ≥ 22, TypeScript, zod for schemas, better-sqlite3 (KnowScroll's D-001 shape), Vercel AI SDK for language and vision calls, ffmpeg as a required binary.

## 2. The SDK

```ts
import { Cutroom, PRESETS, ops } from '@cutroom/sdk';

const cr = await Cutroom.open({ root: '/data/cutroom', config: { /* cutroom.json shape */ } });
// or: const cr = await Cutroom.connect({ url: 'http://127.0.0.1:4777', token });

const project = await cr.projects.create({
  id: 'reel_rome_risk',
  canvas: PRESETS.reel9x16,                    // 768×1344 @ 24
  budget: { maxUsd: 3.0, takesPerShot: 3 },
  meta: { knowscroll: { encounterId: '…', capsuleHash: '…' } },
});

// ── Document ──────────────────────────────────────────────────────────────
const head = await project.cuts.head();                                     // Cut
const batch = [
  ops.style.set({ text: 'quiet, precise, natural light' }),
  ops.shot.create({ id: 'sh_intro', brief: { text: '…', mustShow: ['a folded letter'], mustNotShow: ['faces'], textPolicy: 'none', duration: 5 } }),
  ops.clip.insert({ track: 'tr_v1', at: 0, clip: { id: 'cl_001', source: { kind: 'shot', shot: 'sh_intro' }, sourceRange: { start: 0, duration: 5 } } }),
];                                                                           // seconds in, rational stored (02-THE-CUT §2.2)
const dry  = await project.cuts.apply({ baseVersion: head.id, ops: batch, message: 'plan intro', dryRun: true });   // CutDiff, no write
const v2   = await project.cuts.apply({ baseVersion: head.id, ops: batch, message: 'plan intro' });                 // new version; idempotent by op ids
const issues = await project.cuts.check(v2.id);                              // structural lint, free
const diff = await project.cuts.diff(head.id, v2.id);                       // CutDiff incl. invalidatedSegments, generationRequired, estimate
await project.refs.create('alt-ending', v2.id);
for (const v of await project.cuts.log()) console.log(v.id, v.message);

// ── Assets ────────────────────────────────────────────────────────────────
const stock = await project.assets.import({ path: './b-roll/desk.mp4', scope: ['public'] });
const found = await project.assets.search({ text: 'wooden desk morning light', kind: 'video', scope: ['public'] });

// ── Generation ────────────────────────────────────────────────────────────
const jobs = await project.shots.generate('sh_intro', { strategy: 'i2v', takes: 1, priority: 'deadline', needBy: '+30s', maxUsd: 0.4 });
const done = await project.jobs.wait(jobs.map(j => j.id), { timeoutSeconds: 120 });
// done[0].result → { take: 'tk_1', asset: 'as_…', verdicts: Verdict[], receipt: 'rc_…' }

// ── Gates ─────────────────────────────────────────────────────────────────
cr.gates.register(myCustomGate);                                             // see §5.4
const verdicts = await project.gates.run({ take: 'tk_1' }, { gates: ['technical', 'witness', 'brief', 'ks:epistemic'] });

// ── Render ────────────────────────────────────────────────────────────────
const render = await project.render(v2.id, { profile: 'reel-9x16-h264', progressive: true });
render.on('segment', s => console.log('segment', s.index, s.range));
render.on('playable', p => player.load(p.manifestUrl));
const out = await render.result();                                           // { mp4: AssetId, manifest: ManifestId, segments, captions: 'as_srt', transcript }

// ── Workflows (no free-form loop) ─────────────────────────────────────────
const run = await project.run('reel.standard', { beats: [...], narration: {...}, style: {...} }, { budget: { maxUsd: 2.5 }, needBy: '+60s', priority: 'deadline' });
for await (const ev of run.events()) { /* job.*, gate.verdict, cut.version, render.segment, render.playable */ }
const result = await run.result();                                           // { headVersion, render, verdicts, anchors, receipts, costUsd }

// ── Sessions (the agent) ──────────────────────────────────────────────────
const session = await project.sessions.start({
  instruction: 'shot 2 should be a slow push-in; keep everything else',
  mode: 'headless',
  limits: { maxSteps: 40, maxWallSeconds: 300, maxSpendUsd: 1.0 },
});
for await (const ev of session.stream()) { /* session.step, tool.call, tool.result, cut.version, job.*, gate.verdict */ }
session.steer('do not touch the captions');
const r = await session.result();                                            // { headVersion, renders, message, spent }

// ── Prefetch and cancellation ─────────────────────────────────────────────
await project.warm({ candidates: [...], pool: 'ses_…', expiresAt: '+5m' });
await project.cancel({ tag: 'branch:*', except: ['branch:oppose:42'] });

// ── Events, budget, ledger ────────────────────────────────────────────────
for await (const ev of project.events({ since: cursor })) { /* every event, typed */ }
const b = await project.budget();                                            // { spent, reserved, remaining, byKind }
```

### 2.1 Event union

```ts
type Event =
  | { type: 'cut.version';    version: CutId; parents: CutId[]; message: string; by: Actor }
  | { type: 'job.queued' | 'job.leased' | 'job.submitted' | 'job.running' | 'job.succeeded' | 'job.failed' | 'job.cancelled' | 'job.expired' | 'job.quarantined'; job: JobSummary }
  | { type: 'take.added';     shot: ShotId; take: TakeId; asset: AssetId }
  | { type: 'gate.verdict';   verdict: Verdict }
  | { type: 'anchor.ready';   shot: ShotId; anchor: AnchorId; score: number }
  | { type: 'render.segment' | 'render.playable' | 'render.complete' | 'render.failed'; render: RenderId; segment?: SegmentInfo; manifestUrl?: string }
  | { type: 'warm.ready' | 'warm.dropped'; key: string; reason?: string }
  | { type: 'session.step' | 'session.state'; session: SessionId; step?: StepSummary; state?: SessionState }
  | { type: 'budget.reserved' | 'budget.metered' | 'budget.refused'; amountUsd: number; scope: string; reason?: string }
  | { type: 'approval.requested' | 'approval.resolved' | 'approval.expired'; approval: { id: string; session: SessionId; kind: 'spend' | 'publish' | 'delete' | 'overwrite'; estimateUsd?: number; plan: unknown; expiresAt: string; decision?: 'approve' | 'deny' | 'approve_always_up_to' } }
  | { type: 'provider.capabilities_changed'; provider: string; diff: unknown };
```

Every event has `id`, `at`, `projectId`, and a monotonically increasing `seq` per project, so consumers can resume from a cursor after a crash.

### 2.2 Design rules for the SDK

- **One interface, two transports.** `Cutroom.open` and `Cutroom.connect` return the same `Cutroom` type. Code written against in-process runs unchanged against a server.
- **One command registry.** The SDK methods, the agent's tools, the CLI subcommands, the HTTP routes and the MCP tools are generated from a single registry of commands with zod schemas. Nothing is implemented twice with slightly different semantics (the rule Timeline Studio and Diffusion Studio both arrived at, `research/02-*` §7.5).
- **Media by id, never by bytes.** Every method returns asset ids; `project.assets.open(id)` streams bytes or returns a path.
- **Everything cancellable.** Every long call takes an `AbortSignal`; every job has `cancel`.
- **Estimate is free.** `project.estimate(...)` never spends and never queues.
- **Typed ops.** `ops.*` builders produce validated op objects; hand-written JSON is accepted but validated identically.
- **No hidden state.** The SDK has no in-memory truth; restart the process and everything is where the store says it is.

## 3. Server mode

`cutroom serve --root /data/cutroom --port 4777 --token …`

| Endpoint | Purpose |
|---|---|
| `POST /projects`, `GET /projects/:id` | projects |
| `GET /projects/:id/cuts/:ref`, `POST /projects/:id/cuts/:base/apply`, `GET …/diff?from&to`, `GET …/log` | document |
| `POST /projects/:id/assets` (multipart or url), `GET …/assets/:id`, `GET …/assets/:id/bytes` | assets |
| `POST /projects/:id/shots/:shot/generate`, `POST …/jobs/wait`, `POST …/jobs/cancel` | generation and jobs |
| `POST /projects/:id/gates/run` | gates |
| `POST /projects/:id/renders`, `GET …/renders/:id`, `GET …/renders/:id/manifest.m3u8` | render and progressive playback |
| `POST /projects/:id/runs` (workflows), `POST /projects/:id/sessions`, `POST …/sessions/:id/steer`, `POST …/sessions/:id/abort` | workflows and sessions |
| `GET …/sessions/:id/approvals`, `POST …/approvals/:approvalId` | pending approvals (server-initiated requests that pause the turn) and their decisions |
| `POST /projects/:id/warm`, `POST /projects/:id/cancel` | prefetch |
| `GET /projects/:id/events?since=` (SSE), `GET /events` (SSE, all projects) | events |
| `GET /providers`, `POST /providers/refresh` | capability snapshots |
| `GET /openapi.json` | schema |

The remote client is generated from the OpenAPI schema and wrapped to satisfy the `Cutroom` interface. Sessions stream over SSE; steering is a POST. Authentication is a bearer token; the server binds to localhost by default.

The protocol shape is the one Codex's app server settled on after abandoning MCP for it: a durable **session** (thread), **turns** initiated by input, streamed **steps and items** with deltas, **approvals as server-initiated requests that pause the turn**, and an event history a client can reconnect to and catch up from (`research/01-*` §6.2 item 3, §B.8). A mobile feed client that loses its connection mid-render resumes from its last `seq`; nothing is re-rendered and nothing is lost.

## 4. CLI

```
cutroom init [--preset reel9x16]                 create cutroom.json, CUTROOM.md, .cutroom/
cutroom "make a 20-second vertical video about X" start an interactive session on the current project
cutroom edit "replace shot 3 with a closer take"  same; alias
cutroom run reel.standard brief.json              run a workflow without a free-form loop
cutroom log [--graph]                             versions with messages, authors, costs
cutroom diff v6 v7                                structured diff: clips, shots, invalidated segments, estimate
cutroom checkout v6 | alt-ending                  move head / switch ref
cutroom fork alt-ending                           new ref at head
cutroom view [v7]                                 the Cut view the agent sees
cutroom check [v7]                                structural issues with codes (free)
cutroom capture 4.2 9.8 --out frames/             frames as an export would render them, no export
cutroom media probe|grab|filmstrip|waveform|transcribe <asset>   inspection as JSON (dapi-style)
cutroom shots | shot sh_mech                      shots, takes, verdicts, frames (opens images)
cutroom render [--preview] [--range 10s-20s]      render; prints segments as they land
cutroom play                                      opens the latest playable manifest
cutroom jobs [--watch] | cancel <id|tag>          scheduler state
cutroom cost                                      ledger vs caps; refuses to lie about unknown charges
cutroom providers [refresh]                       capability snapshots, pricing observed at
cutroom stats                                     latency histograms per provider/model/duration
cutroom export otio out.otio                      interchange
cutroom serve | mcp                               surfaces
```

Interactive session UX: the CLI prints the plan, then each proposed op batch as a diff with an estimate; spend above `approveAboveUsd` prompts; job progress streams while the model waits; frames open in the terminal's image protocol or a viewer; `/steer`, `/abort`, `/fork`, `/cost`, `/view` slash commands. `CUTROOM.md` is created by `init` with a commented template (style bible, house rules, provider constraints).

## 5. How KnowScroll consumes it

### 5.1 Where it runs

Inside `apps/worker`, in-process, with the store under the media volume (`/Volumes/…/knowscroll-media/cutroom`). No new process, no network hop, one SQLite file for Cutroom next to KnowScroll's own. The existing drift rule (`apps/api → providers` forbidden) extends: `packages/pipeline → @cutroom/sdk` is allowed; **no video/image/speech provider SDK is imported anywhere in KnowScroll**; those live in Cutroom adapters.

### 5.2 One project per encounter lineage

A Cutroom project corresponds to a **root encounter and its branches**, not to one reel. Branches (`continue`, `deepen`, `oppose`, `counterfactual`…) are Cut refs inside the same project, so they share assets, takes, anchors and the style contract by construction. `meta.knowscroll.branchId` on each version ties it back to KnowScroll's branch graph. A Rift or a new root starts a new project.

### 5.3 The brief mapping

KnowScroll's `EncounterBrief` (Sept 8 doc §1) maps onto Cutroom inputs; nothing epistemic crosses into Cutroom as anything but opaque metadata.

| EncounterBrief field group | Cutroom input | Who owns the meaning |
|---|---|---|
| Identity (`brief_id`, `branch_id`, causal events, requester) | `meta.knowscroll.*`; job `tag = branch:<id>` | KnowScroll |
| Experience (question, cognitive opportunity, relation to the previous encounter) | `reel.standard` input: `beats[]` with intent text; or prewritten `shots[]` | KnowScroll writes, Cutroom plans |
| Evidence (claims, sources, unknowns, allowed illustration) | `narration.script` with `claimRefs` per sentence (KnowScroll authors the script: D-008's claim→sentence mapping stays auditable); `meta.claims`; brief `mustNotShow` derived from depiction permissions | KnowScroll |
| Continuity (capsule id/hash, accepted scene/character state, return anchor, carried Relics) | `style` (from `styleContractId`), `references` (character refs), `anchorIn` (from `terminalFrameAssetId` → an imported anchor), `meta.capsuleHash` | shared: KnowScroll seals the capsule, Cutroom executes continuity |
| Policy (privacy epoch, policy version, rights, eligible form, model capabilities) | `scope` labels on the project and assets (`user:…`, `epoch:n`); provider `allow` list; gate policy (`T2`/`T3` sets + `ks:epistemic`) | KnowScroll |
| Resources (deadline class, cost ceiling, priority, reservation owner, speculative tier) | `needBy`, `budget.maxUsd`, `priority`, `pool`, `tier` | KnowScroll |

### 5.4 Gates: who checks what

- Cutroom's built-in **witness** is KnowScroll's Visual Witness: blind, structured, with coverage. Its `WitnessObservation` is exactly ARCHITECTURE §17.3's shape.
- Cutroom's built-in **brief** gate checks depiction against the shot brief (`mustShow`, `mustNotShow`, text and audio policy, camera).
- KnowScroll registers **`ks:epistemic`** as a custom gate: it receives the witness observation, the transcript, the captions, `meta.claims`, the truth state and the capsule, and returns `accept | accept_with_label | regenerate | reject` with KnowScroll's labels. This is the Encounter Reconciler's epistemic half (§17.4), living in KnowScroll, executed by Cutroom at the right moment with the right evidence.
- Publication remains KnowScroll's: a Cutroom result is never "published"; it is `accepted` with verdicts. KnowScroll's visibility and risk gates decide what a person can see.

### 5.5 The result mapping

| Cutroom `RunResult` / `RenderResult` | KnowScroll |
|---|---|
| `headVersion` (Cut id) + `render.mp4` + `render.manifest` | `reel_asset` (video key, manifest key); the Cut id is the artifact version |
| `captions` (from the caption track, word-timed) | `reel_asset.caption_key` |
| `verdicts[]` incl. witness observations and `ks:epistemic` | `witness_observation`, `encounter_reconciliation` rows |
| `anchors[]` for every accepted shot | next Capsule's `visual.terminalFrameAssetId` (the chosen handover frame, not the last frame) |
| `receipts[]` with metered/estimated cost, seed, expanded prompt, provider ids | `generation_receipt`, `model_receipt`; `pnpm cost` totals them |
| `spent` | budget ledger checks (D-014 caps enforced by Cutroom's pre-flight, reported to KnowScroll) |

### 5.6 The feed loop

```mermaid
sequenceDiagram
  participant V as Viewer
  participant K as KnowScroll (api + worker)
  participant C as Cutroom (in-process)
  V->>K: playing reel R (branch b0)
  K->>K: branch horizon: oppose 0.45, deepen 0.30, example 0.15 (footage exists)
  K->>C: warm({ candidates: [oppose(T2), deepen(T2), example(T1)], pool: session, needBy: +20s })
  C-->>K: warm.ready(example) after 3 s (edit-only)
  C-->>K: render.playable(oppose) after ~25 s
  K->>K: ks gates + visibility → mark branch ready
  V->>K: horizontal swipe → oppose
  K->>C: cancel({ tag: 'branch:deepen' })
  K-->>V: serve oppose from the manifest (first segment) while the rest completes
  Note over K: exposure recorded only on actual playback; prepared ≠ seen
```

If the swipe comes before anything is ready, KnowScroll shows its honest preparing state, or serves a Tier 0 sourced branch, exactly as ARCHITECTURE §12.4 already says. Cutroom's `cannotMeet` answer at admission is what lets KnowScroll choose that path before spending.

### 5.7 Job kinds

KnowScroll's declared `reel.*` job kinds (`packages/contracts/src/jobs.ts`) map onto Cutroom as follows:

| KnowScroll kind | Cutroom | Note |
|---|---|---|
| `reel.brief` | `projects.create` + `meta` | KnowScroll |
| `reel.research` | — | stays in KnowScroll; evidence never enters Cutroom |
| `reel.script` | `narration.script` input (KnowScroll) or `planner` step (Cutroom) | KnowScroll authors claims→sentences; Cutroom plans shots from beats |
| `reel.keyframes` | `generate.image` jobs + keyframe gates | Cutroom |
| `reel.clips` | `generate.video` jobs + take gates | Cutroom |
| `reel.narration` | `generate.speech` | Cutroom (MiniMax T2A adapter) |
| `reel.assemble` | ops (`audio.add`, `caption.set`, `audio.duck`) + `render` | Cutroom |
| `reel.witness` | `witness` gate | Cutroom |
| `reel.reconcile` | `brief` gate + `ks:epistemic` custom gate | shared |
| `reel.publish` | — | KnowScroll |

The seed library (D-015) becomes `reel.standard` runs in `background` priority under the $40 cap, with `pnpm cost` reading Cutroom's ledger. This is the first real workload and the acceptance test for the harness.

### 5.8 Privacy, epochs, deletion

KnowScroll passes `scope` labels; a reset increments the epoch and calls `project.invalidate({ scope: 'epoch:<old>' })`, which fences every pending job and quarantines late results (ARCHITECTURE §12.6's token guard). Deletion calls `project.delete()` and Cutroom purges blobs by scanning the object store, then reports what provider-side retention it could not verify. Receipts are redacted at the adapter boundary (D-022); KnowScroll copies costs, never URLs.

### 5.9 What stays in KnowScroll

Research and claims; truth states and labels; capsules; the World Engine; branch selection and probabilities; exposure and observation; publication and visibility; the player. Cutroom produces media and verdicts. It never learns anything about a person, and it never decides what is true.
