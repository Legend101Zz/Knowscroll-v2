---
status: proposed
authority: architecture
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. Type names and tool names are proposals.
---

# How it works: what runs, what calls what, what the agent sees

This is the end-to-end mechanism. Read `02-THE-CUT.md` first for the document model.

## 1. The components

```mermaid
flowchart TB
  subgraph Clients
    CLI[cutroom CLI / TUI]
    SDK[TypeScript SDK<br/>in-process]
    SRV[cutroom serve<br/>HTTP + SSE]
    MCP[MCP server]
  end

  subgraph Runtime["Cutroom runtime (one Node process in v1)"]
    API[Project API<br/>cuts · ops · shots · assets · jobs · sessions · render]
    AG[Agent runtime<br/>context assembly · tool loop · limits · resume]
    WF[Workflows<br/>deterministic job-DAG builders]
    SCH[Scheduler<br/>priorities · deadlines · concurrency · cancel · leases]
    GT[Gates<br/>technical · witness · brief · continuity · audio · custom]
    ST[(Store<br/>SQLite: versions, refs, jobs, receipts, sessions, events, ledger<br/>blobs: content-addressed objects)]
    WK[Worker pool<br/>executes jobs]
  end

  subgraph Ports["Ports (interfaces) and adapters"]
    VP[VideoModelProvider<br/>fal · MiniMax · Replicate · Runway · Luma · Veo · local]
    IP[ImageModelProvider]
    SP[SpeechProvider / TranscriptionProvider]
    XP[VisionProvider<br/>witness, judge]
    LP[LanguageProvider<br/>Vercel AI SDK: MiniMax M3, Claude, GPT, local]
    RE[RenderEngine<br/>ffmpeg default; Remotion optional]
    OS[ObjectStore<br/>local disk; S3-compatible later]
  end

  CLI --> SDK
  SRV --> API
  MCP --> API
  SDK --> API
  API --> AG
  API --> WF
  AG --> API
  WF --> SCH
  AG --> SCH
  API --> SCH
  SCH --> WK
  WK --> VP & IP & SP & XP & RE
  AG --> LP
  GT --> XP & LP & RE
  WK --> GT
  API --> ST
  SCH --> ST
  AG --> ST
  ST --> OS
```

| Component | Responsibility | Never does |
|---|---|---|
| **Project API** | the one entry point: open/create projects, read/write Cut versions via ops, manage assets, submit jobs, start sessions, request renders, subscribe to events | call a provider directly |
| **Agent runtime** | runs an LLM turn loop against a project: assembles context, exposes tools, enforces step/time/spend limits, persists every step, suspends on long jobs, resumes | own project state (it only calls the Project API) |
| **Workflows** | deterministic pipelines expressed as job DAGs (e.g. `reel.standard`); schema-shaped LLM calls where needed | free-form tool loops |
| **Scheduler** | queues jobs by priority class and deadline; per-provider concurrency; dedupe by input hash; cancellation; leases and fencing; latency histograms | decide what to generate |
| **Gates** | evaluate assets/takes/joins/cuts and return verdicts with evidence | change the Cut (they return verdicts; the caller applies ops) |
| **Store** | append-only event log, versions, refs, jobs, receipts, sessions, ledger; content-addressed blobs | hold provider secrets (those come from config/keychain) |
| **Worker pool** | executes jobs: provider calls, ffmpeg, analysis; heartbeats leases; writes receipts | apply ops (workers return results; the workflow/agent applies ops) |
| **Ports** | typed interfaces with capability snapshots; adapters normalize provider lifecycles | leak provider-specific shapes above the port |

In v1 all of this runs in one Node process. The job table has leases and fencing tokens from day one so workers can move to separate processes or machines without changing the model (KnowScroll's D-002 shape).

## 2. On disk

```
my-video/
  cutroom.json          project config: providers, model roles, budgets, render profiles, gate policy
  CUTROOM.md            instructions for the agent: style bible, house rules, what "cinematic" means here
  assets/               optional human-managed inputs (imported by hash into the store)
  .cutroom/
    db.sqlite           versions, refs, jobs, receipts, sessions, events, ledger, latency stats
    objects/ab/cd/…     content-addressed blobs: media, frames, keyframes, segments
    cache/              rebuildable: proxies, thumbnails, waveforms
    exports/            rendered outputs and manifests
```

`CUTROOM.md` is the analogue of `AGENTS.md` / `CLAUDE.md`: read into every session's system prompt. A user config (`~/.cutroom/config.json`) supplies provider keys and defaults; the project config overrides.

## 3. The runtime state, precisely

### 3.1 Job

```ts
type Job = {
  id: JobId;
  kind: 'generate.video' | 'generate.image' | 'generate.speech'
      | 'analyze.probe' | 'analyze.frames' | 'analyze.transcribe' | 'analyze.witness'
      | 'gate.run' | 'anchor.compute'
      | 'render.segment' | 'render.assemble'
      | 'import';
  projectId: ProjectId;
  sessionId?: SessionId;                          // who asked, if an agent did
  scope: { shot?: ShotId; cutVersion?: CutId; segmentKey?: string; take?: TakeId };
  input: unknown;                                 // typed per kind
  inputHash: string;                              // dedupe and cache key
  priority: 'interactive' | 'deadline' | 'speculative' | 'background';
  needBy?: string;                                // ISO time; deadline scheduling
  dependsOn: JobId[];                             // DAG edges
  budget: { estimateUsd: number; reservedUsd: number; meteredUsd?: number; reconciledUsd?: number };
  state: 'queued' | 'leased' | 'submitted' | 'submission_unknown' | 'running'
       | 'succeeded' | 'failed' | 'cancelled' | 'expired' | 'quarantined';
  lease?: { worker: string; token: number; until: string };
  fence: number;                                  // incremented per lease; late results with a stale fence are quarantined
  provider?: { name: string; model: string; requestId?: string; statusUrl?: string; cancelUrl?: string };
  attempts: number; maxAttempts: number;
  result?: { assets: AssetId[]; receipt: ReceiptId; data?: unknown };
  error?: { code: string; message: string; retryable: boolean };
  timings: { queuedAt: string; leasedAt?: string; submittedAt?: string; startedAt?: string; finishedAt?: string };
  cancel?: { requestedAt: string; reason: string; providerAcknowledged?: boolean };
};
```

```mermaid
stateDiagram-v2
  [*] --> queued
  queued --> leased: worker takes lease
  leased --> submitted: provider accepted (requestId stored)
  leased --> running: local job (ffmpeg, analysis)
  leased --> submission_unknown: timeout before requestId known
  submission_unknown --> submitted: provider lookup finds it
  submission_unknown --> failed: cannot reconcile; budget policy decides
  submitted --> running: provider IN_PROGRESS
  running --> succeeded: result validated, receipt written
  running --> failed: provider error / validation failure
  failed --> queued: retryable and attempts < max
  queued --> cancelled: cancel before lease
  submitted --> cancelled: provider cancel acknowledged
  running --> cancelled: cooperative stop
  queued --> expired: needBy passed and policy says drop
  succeeded --> quarantined: result arrived with stale fence (late)
```

Rules that matter:

- **Reserve before submit.** A paid job cannot leave `queued` unless its `reservedUsd` fits the project and session budgets. The reservation is released or converted to metered cost when the job ends.
- **Persist the request id first.** The moment a provider returns a request id it is written to the row, before anything else happens. A crash after that is recoverable by lookup.
- **`submission_unknown` is a real state.** A network timeout after submit may mean the provider is billing us. The worker reconciles by lookup before any resubmission. If the provider offers neither lookup nor idempotency, the job stops for a human under the budget policy.
- **Fencing.** Each lease increments `fence`. A worker commits a result only if its fence matches; otherwise the result is stored as `quarantined` (kept, costed, never attached to the Cut).
- **Cancellation is cooperative and honest.** `cancel()` stops future work, asks the provider to cancel where supported, and records whether the provider acknowledged. It never claims a refund.

### 3.2 Receipt

Every external effect writes one:

```ts
type Receipt = {
  id: ReceiptId; jobId?: JobId; sessionId?: SessionId; step?: number;
  kind: 'model' | 'provider' | 'render' | 'analysis';
  provider: string; model: string; endpointRevision?: string;
  inputHash: string; outputHash?: string;
  request: unknown;                // redacted at the boundary (URLs lose credentials; key-shaped values masked)
  response: unknown;               // redacted; provider URLs are never durable references
  seed?: number;                   // caller-generated when the provider does not return one
  expandedPrompt?: string;         // when the provider reports it
  usage?: unknown; costUsd: { estimate: number; metered?: number; reconciled?: number };
  timings: { queueMs?: number; inferenceMs?: number; totalMs: number };
  createdAt: string;
};
```

### 3.3 Session

```ts
type Session = {
  id: SessionId; projectId: ProjectId;
  mode: 'interactive' | 'headless';
  instruction: string;                             // the user's or consumer's ask
  parent?: { session: SessionId; step: number };   // forked from
  startedAt: string; endedAt?: string;
  state: 'running' | 'waiting_jobs' | 'waiting_user' | 'done' | 'failed' | 'cancelled' | 'limit_reached';
  limits: { maxSteps: number; maxWallSeconds: number; maxSpendUsd: number; maxGenerations?: number };
  spent: { steps: number; wallSeconds: number; usd: number; generations: number };
  baseVersion: CutId; headVersion: CutId;          // where it started; the latest version it produced
  plan?: Plan;                                     // optional structured plan the model maintains
  summary?: string;                                // compaction summary of older steps
  result?: { headVersion: CutId; renders: RenderId[]; message: string };
};

type Step = {
  session: SessionId; n: number;
  kind: 'model' | 'tool' | 'wait' | 'user' | 'system';
  input: unknown; output: unknown;                  // model messages; tool args/results (large media by asset id)
  usage?: { inputTokens: number; outputTokens: number }; costUsd?: number;
  startedAt: string; endedAt: string;
  versionAfter?: CutId;                             // if the step produced a Cut version
};
```

A session is an append-only list of steps. Resume = load steps, rebuild the compacted history, re-render the Cut view from `headVersion`, and continue. Fork = new session with `parent` pointing at a step; it starts from that step's `versionAfter`. **Rollback is a marker, never a deletion**: rewinding to step 9 appends a `rolled_back_to: 9` step and moves `headVersion`; the log stays complete (Codex's `ThreadRolledBack`, pi's tree navigation, `research/01-*` §B.1).

Two rules every surveyed harness enforces and Cutroom keeps: **one active operation per session** with one cancellation token and one exit path; and **steering and follow-ups are queues drained at turn boundaries**, never injected mid-tool (`research/01-*` §B.2).

## 4. The agent loop

```mermaid
flowchart TD
  S([instruction]) --> A[Assemble context]
  A --> M[Model call with tools]
  M -->|finish| F([done: head version, renders, message])
  M -->|tool calls| T{tool kind?}
  T -->|fast| X[execute in-process<br/>view · diff · inspect · apply ops · estimate]
  T -->|job| J[submit job(s) → handle]
  T -->|jobs.wait| W[persist session = waiting_jobs<br/>suspend]
  W -->|jobs done or timeout| R[collect results, verdicts, frames]
  X --> L
  J --> L
  R --> L
  L[append step · check limits] -->|ok| A
  L -->|limit reached| F
  T -->|ask_user interactive only| U[persist waiting_user] --> A
```

### 4.1 Context assembly (every model call)

The prompt is compiled from state, not remembered:

1. **System prompt**: what Cutroom is, the op vocabulary, gate semantics, the cost rules ("estimate before spend"), the output contract.
2. **`CUTROOM.md`**: the project's instructions and style bible.
3. **Capabilities**: a short capability snapshot of the configured providers (durations, conditioning, references, extension, audio, price per second). The model plans against what exists.
4. **The Cut view** (see §5): re-rendered from `headVersion` every turn.
5. **Budget, time and jobs**: remaining spend, elapsed and remaining wall time, running and queued jobs with ETAs from the latency histograms, recent verdicts. Explicit temporal feedback measurably changes model behaviour under deadlines (`research/01-*` §6.2 item 13; Codex injects the same reminders).
   The Cut view (item 4) is sent in full when the version changed since the last model call and as a one-line "unchanged since step N" otherwise, the way Codex re-injects only configuration diffs.
6. **History**: the last N steps verbatim; older steps replaced by the compaction summary. Large tool outputs (frames, transcripts) are referenced by asset id and re-attached only when the model asks.
7. **The instruction** and any user follow-ups (steering messages injected at a turn boundary, pi-style).

Frames are sent as images only from `clip.inspect`, `take.compare` and gate evidence, and only the frames selected for that call. A turn never carries the whole project's media.

### 4.2 Tools

Tools are thin wrappers over the Project API. The same operations are available to the SDK and CLI without a model. Every tool declares whether it is parallel-safe (reads and job submissions are; `cut.apply` is exclusive), returns errors **as results** the model can act on, streams progress for jobs, and accepts an abort signal that cancels the provider job, not only the wait (`research/01-*` §B.4, §C).

| Tool | Kind | Returns |
|---|---|---|
| `cut.view { detail? }` | fast | the text Cut view (§5) |
| `cut.check { version? }` | fast | structural issues with codes and ranges; free; no render (`02-THE-CUT.md` §3.3) |
| `cut.diff { from?, to? , pending? }` | fast | structured diff + invalidated segments + estimate |
| `cut.apply { baseVersion, ops[], message, dryRun? }` | fast | new version id (or the dry-run diff), validation result, snapped times |
| `cut.capture { at: seconds[] | 'segments' }` | fast/job | frames rendered exactly as an export would, without exporting; the cheap visual check before any gate |
| `cut.checkout { version | ref }`, `cut.log`, `cut.fork { name }` | fast | lineage navigation |
| `assets.list { kind?, query? }`, `assets.search { text }` | fast | assets with probe metadata, provenance, thumbnails |
| `clip.inspect { clip, frames?: 'start|mid|end|n' }` | fast/job | probe, selected frames as images, witness observation if cached |
| `shot.inspect { shot }` | fast | brief, references, anchors, takes with verdicts, side-by-side frames |
| `take.compare { shot, takes[] }` | fast | frames from each take plus their verdicts, for choice |
| `estimate { ops? , shots? }` | fast | cost and latency estimate from provider capabilities and measured histograms |
| `shot.generate { shot, strategy?, takes?, provider?, priority?, needBy?, maxUsd }` | job | job handles; strategy ∈ `t2v · i2v · flf2v · ref2v · extend · edit` chosen by the plan compiler if omitted |
| `image.generate { prompt, refs?, forShot? }` | job | keyframe candidates as assets |
| `speech.synthesize { text, voice }` | job | audio asset with word timestamps |
| `asset.import { path | url }` | job | asset id after probe and hashing |
| `gate.run { target: take | join | cut, gates? }` | job | verdicts with evidence |
| `anchor.compute { shot, take? }` | job | anchor id with score and reasons |
| `render.preview { range? , segments? }`, `render.final { progressive? }` | job | render id; segments and playable events; frames on request |
| `jobs.status { ids? }`, `jobs.wait { ids, timeoutSeconds }`, `jobs.cancel { ids | scope }` | control | states, results; `wait` suspends the turn durably |
| `plan.set { steps[] }` | fast | records the model's plan in the session (visible to the user, not binding) |
| `ask_user { question, options? }` | interactive only | the user's answer (session waits) |
| `finish { message, version? }` | control | ends the session with a result |

Tool results are compact. A generate job's result is `{ take: 'tk_3', asset: 'as_…', verdicts: [...], frames: [3 images] }`, not a video file.

**The inspection ladder.** The system prompt teaches the order the surviving agent editors converged on (`research/02-*` §7.5): `cut.check` (free, structural) → `cut.capture` or `clip.inspect` frames (cheap, visual) → gates (model calls) → `render.preview` only when motion or audio must be judged. "Render to see if it worked" is the last resort, not the first.

### 4.3 Suspending on slow work

`jobs.wait` is the mechanism that lets one turn span minutes and process restarts. The session row goes to `waiting_jobs` with the awaited ids; the process may exit; when the scheduler marks the last awaited job terminal, the session is re-queued and resumes with the results as the tool output. In interactive mode the CLI shows progress from the event stream while the model is "asleep".

A model may also fire jobs and continue planning other shots while they run. That is normal: parallel generation is the default for independent shots (see `04-FAST.md`).

### 4.4 Limits and termination

The application owns termination. A session ends when the model calls `finish`, or when any limit is exceeded: steps, wall time, spend, generations. On a limit, the session ends `limit_reached` with the head version intact; nothing is rolled back, because every version is valid on its own. The consumer decides whether to resume with a larger budget.

Two refinements from the coding harnesses (`research/01-*` §B.6–B.7, §C):

- **`finish` can be refused.** A `Stop` hook (§4.7) sees the head version, the open issues from `cut.check` and the latest verdicts, and may send the model back into the loop with a reason ("the cut gate has not run on v9"; "shot 3 is suspect"). Budgets still win: a refused finish under an exhausted budget ends `limit_reached`.
- **Doom-loop detection.** Three regenerations of the same shot without a gate score improving, or three identical tool calls, trip a stop-and-ask in interactive mode and a `failed` shot in headless mode. OpenCode's three-identical-calls rule, with money at stake.

### 4.5 Interruption and steering

- `abort()` cancels running jobs in the session's scope (cooperative), ends the session, keeps versions.
- `steer(message)` injects a user message at the next turn boundary (pi's steering queue). "Actually keep the first shot" arrives before the next model call, not after the next generation.
- Provider retries are the scheduler's job; the model sees a retried job as one job.

### 4.6 Compaction

When the history exceeds a token threshold, older steps are summarized into `session.summary` (what was asked, what was tried, what verdicts said, which versions exist). The Cut view is never part of the summary; it is always regenerated. This avoids the classic failure where a compacted agent believes a stale state.

What must survive a summary is fixed, not left to the summarizer: asset and shot ids touched, continuity facts (cast, anchors), spend so far, and the user's explicit taste decisions ("no on-screen text", "keep shot 1"). The summary is written as a checkpoint step so a resume never recomputes it (Codex's `replacement_history`, pi's `firstKeptEntryId`). Old tool outputs (job logs, frame lists) are pruned first; ids and verdicts are kept.

### 4.7 Hooks and approvals

Deterministic policy does not belong in the prompt. The agent runtime exposes lifecycle hooks in the shape every surveyed harness converged on (`research/01-*` §6.2, §B.5, §B.7):

| Hook | When | Can |
|---|---|---|
| `SessionStart` | before the first model call | inject context (project rules, capability notes), refuse to start |
| `PreToolUse` | before a tool runs | block, rewrite arguments, require approval |
| `PostToolUse` | after a tool returns | append observations (e.g. run `cut.check` after every `cut.apply` and attach the issues) |
| `PreSpend` | before any paid job is submitted | approve, deny, or route to an approval request based on estimate, remaining budget and irreversibility |
| `Stop` | when the model calls `finish` | refuse with a reason |
| `PreCompact` | before compaction | pin facts that must survive |

**Approvals are asynchronous cases, not modal prompts.** A `PreSpend` decision above the auto-approve threshold creates an `approval.requested` event with the plan, the estimate and the affected shots; the turn pauses; the CLI shows a prompt, the SDK consumer answers over the API whenever it likes; the answer is recorded as a step. Decisions are cached per session (`once` / `always up to $X` / `deny`), so a user who approved a $0.40 take is not asked for the next one under the threshold. The decision object is the **plan and its cost**, never the model's justification (Anthropic's Auto Mode strips the reasoning for exactly this reason). KnowScroll's headless policy is "auto-approve within the reservation, deny above it"; a human never sees a prompt, and the ledger sees every decision.

## 5. What the agent sees: the Cut view

A compact text rendering of the head version. Example:

```
CUT v9 (main) "select sh_mech tk_2"   canvas 768x1344 @24   duration 21.4s (target 15–30)
BUDGET  spent $1.15 · reserved $0.40 · remaining $1.45 of $3.00   |   JOBS  1 running (gen sh_contrast, ~6s left)

VIDEO tr_v1
 #  clip    source            take     src range   dur   timeline    gate     notes
 1  cl_001  shot sh_intro     tk_2 ✓   0.0–5.0     5.0   0.0–5.0     accept   xfade 0.5s →
 2  cl_002  shot sh_mech      tk_2 ✓   0.0–6.4     6.4   4.5–10.9    accept
 3  cl_003  shot sh_contrast  —        —           5.0   10.9–15.9   —        generating (anchorIn an_mech_out_v2)
 4  cl_004  asset as_stock7   —        2.0–7.5     5.5   15.9–21.4   —        imported 16:9, fit cover

NARRATION tr_nar   1 clip 0.0–20.8s · 61 words · aligned to captions
AMBIENCE  tr_amb   2 clips (take audio) · ducked −12 dB under narration
CAPTIONS  tr_cap   9 lines 0.0–20.8s · style cap_default

SHOTS
 sh_intro     accepted   2 takes (tk_1 rejected: readable text; tk_2 accepted)   anchorOut an_intro_out (score .91)
 sh_mech      accepted   2 takes                                                  anchorOut an_mech_out_v2 (score .84)
 sh_contrast  generating 0 takes   anchorIn an_mech_out_v2                         brief: "two similar classifications, background changes"

ISSUES
 - cl_004 is 16:9 on a 9:16 canvas (fit: cover crops 43% of width)
 - captions end at 20.8s; timeline is 21.4s

STYLE  sty_2a "quiet, precise, natural light, no on-screen text"
```

Design rules for the view:

- **Stable short ids.** `sh_mech`, `cl_002`, `tk_2`: the model addresses things by id, never by description.
- **Everything actionable is visible.** Verdicts, suspects, missing takes, running jobs, issues, budget.
- **Nothing heavy.** No frames, no prompts, no receipts. Those are one tool call away.
- **Deterministic.** Same version → same view. It is safe to cache and diff.

## 6. Gates: the test suite for pictures

Gates run automatically after generate and render jobs (configurable) and on demand. They are ordered cheapest-first so a bad take fails early.

| Gate | Checks | Mechanism | Typical cost |
|---|---|---|---|
| **technical** | decodes; duration ±tolerance; resolution and aspect match request; fps; no black/frozen/blank stretches; audio present or absent as requested; loudness; no silence gaps in narration | ffprobe + ffmpeg filters (`blackdetect`, `freezedetect`, `silencedetect`, `ebur128`) | < 1 s, free |
| **text** | on-screen text present or absent per `textPolicy` | OCR on sampled frames | ~1 s, free or cheap |
| **audio** | unwanted speech or music in native audio; narration intelligibility | ASR on the track + simple music/speech classifier | 1–5 s |
| **witness** | what the frames actually show: entities, actions, visible text, continuity facts, apparent claims, ambiguities, unsafe depictions | vision model, **blind** to the prompt; sampled frames + optional full-clip input where the model supports video | 2–10 s, one model call |
| **brief** | witness observations vs. the shot brief: `mustShow` present, `mustNotShow` absent, camera and duration as asked, style adherence | LLM reconciliation over structured inputs | 1–3 s |
| **continuity** | identity/space/motion agreement across a join or an anchor | frame embeddings on both sides; optional vision check | 1–5 s |
| **cut** | the assembled sequence as a whole: beat order, juxtaposition implying something the shots do not, caption/narration alignment, pacing against target | witness on a frame strip + LLM over the Cut view and transcript | one model call |
| **custom** | consumer-defined (KnowScroll's epistemic reconciler: claims, truth state, depiction labels) | plugin; receives the same evidence bundle | consumer's |

Verdict:

```ts
type Verdict = {
  gate: string; target: { take?: TakeId; join?: [ShotId, ShotId]; cut?: CutId };
  outcome: 'accept' | 'accept_with_label' | 'regenerate' | 'reject';
  labels?: string[];                    // for accept_with_label
  reasons: string[]; scores?: Record<string, number>;
  evidence: { frames?: AssetId[]; observation?: WitnessObservation; transcript?: string; metrics?: Record<string, number> };
  coverage: { framesSampled: number; strategy: 'uniform' | 'scene' | 'full'; limitations: string[] };
  receipt?: ReceiptId;
};
```

Two rules:

- **`accept_with_label` cannot rescue a failed `mustShow`.** A label fixes framing, not substance.
- **Coverage is recorded.** A witness that sampled 8 frames says so. "Publishable" means the configured gate set passed with its stated limits, never more.

### 6.1 Briefs as tests

The brief's `mustShow`, `mustNotShow`, `textPolicy`, `audioPolicy`, `duration`, `camera` fields are the closest thing video has to a test suite. The agent writes them **before** generating (the planner tool requires them), and the gates execute them after. This is TDD's real transfer: state the acceptance criteria first, then generate against them, then check. It also keeps the witness blind: the witness never sees the brief; only the brief gate compares.

### 6.2 What judges can and cannot do

The evidence (`research/03-*` Part 4) is unambiguous about the division of labour:

- **Multimodal models are near chance at fine-grained artifact detection.** Artifact-Bench reports under 10% fine-grained accuracy and 47.5% for the best model against 87.7% for humans, with reasoning not helping. Pixels are checked by specialists: ffprobe and detection filters, face identity (ArcFace-class), DINO/CLIP frame similarity, optical-flow magnitude, OCR, ASR.
- **Multimodal models are good at closed questions about semantics.** "Is a folded letter visible? Is the background different from shot 2? Is there readable text?" with 8–16 sampled frames returns reliable booleans and a short defect list. That is what the witness and brief gates ask.
- **Sample coarse, then zoom.** A 2-second frame grid first; any interval an atom finds suspicious is re-sampled at 0.5 s and confirmed (VideoWeaver's recipe). Judge cost stays flat while coverage improves where it matters; the verdict records both passes.
- **Deterministic numbers never go through the model.** Duration, resolution, loudness, silence, black and frozen stretches come from ffprobe and filters, not from a description.
- **Feedback is negative-only and addressed.** A failed gate returns what was wrong and which upstream artifact should change (`feedbackTarget: brief | references | keyframe | prompt | take`), which is what the prompt compiler and the agent act on.
- **A small purpose-trained judge beats a large general one for a cheap gate** (VideoScore, VideoJudge-7B). A self-hosted specialist judge is a v2 option behind the VisionProvider port.

## 7. Retry and repair policy

| Situation | What happens | Stop condition |
|---|---|---|
| provider transient error | scheduler retries with backoff; same job, `attempts+1` | `maxAttempts` |
| take fails technical/text/audio gate | new take, same brief, new seed; optionally strategy change (e.g. keyframe → i2v) | per-shot take cap (default 3 paid takes) |
| take fails brief gate | new take; the brief gate's reasons are appended to the prompt compiler's negative constraints | per-shot cap; then `status: failed` and the agent decides (change brief, cut the shot, use footage) |
| join fails continuity | try a different handover frame first (free); then regenerate the downstream shot | dependency closure; global repair ceiling per session |
| whole-cut gate flags pacing/caption issue | edit-only repair (trim, retime, recaption) — no generation | — |
| brief cannot be satisfied within scope | `failed` with the last verdicts; workflow returns a structured failure; the agent reports | — |
| budget exhausted | job refused before submit; session ends `limit_reached` | — |

Automatic strategy switching is bounded: two failed takes on one strategy triggers at most one alternative strategy, and only if the provider capabilities support it. Nothing escalates cost without a visible reason.

### 7.1 Select or repair

The surveyed systems that work **select** more than they **repair**: best-of-k with a vision-model selector, with k = 2 sufficient and 3–4 adding nothing (ViMax's ablation); only two systems feed critique back into regeneration (`research/03-*` §1 synthesis). Cutroom exposes both as a per-tier policy:

| Policy | Cost | Latency | When |
|---|---|---|---|
| `retry` | 1× normally, 2× on failure | adds a full generation on failure | background and quality lanes; cost-optimal |
| `best-of-2` | 2× always | none on failure (parallel) | the first shot of a playable reel on the fast lane; latency-optimal |
| `best-of-2 keyframes, retry clips` | **~1.43×** | small | the default — but **not for the reason given here**; see the correction below |

> **Corrected 2026-09-11 (trap T-5).** The "~1.15×" above rested on "keyframes are cheap and clips
> are expensive". **At the rates in `steering/BUDGET.md` that premise is inverted**: a keyframe is
> $0.15 and a 5 s clip is $0.20, so a keyframe is **75% of a clip, not 15%**, and the real
> multiplier is ~1.43×.
>
> **The justification is not cost at all.** **D-030** settled it: latency is worth $0 in Phase 1
> (D-015 generates offline), and on cost best-of-2 loses outright to single-with-retry at any
> failure rate below 100%. What survives is that best-of-2 is the pipeline's **only selection
> point** — Gate 1 is pass/fail, so a retry yields the first *passing* image while best-of-2 yields
> a *choice between two passing ones*. **D-031** defines how that choice is made.
>
> Also narrowed by D-030: best-of-2 applies to the **canonical keyframe only**, not to every shot.

Whatever the policy, the rule is the one the research distilled from GEST and CineForge: **the model decides what should happen; the runtime decides what is allowed to happen.** Budgets, caps, schemas and gates are code.

## 8. Workflow mode: the same runtime without a free-form loop

For predictable work (KnowScroll's seed reels, batch jobs, tests) the free-form loop is the wrong tool. A **workflow** builds a job DAG with schema-shaped model calls at defined points. Built-in: `reel.standard`.

```mermaid
sequenceDiagram
  participant C as Consumer (SDK)
  participant P as Project API
  participant W as Workflow reel.standard
  participant L as LanguageProvider
  participant S as Scheduler / Workers
  participant G as Gates
  participant R as RenderEngine

  C->>P: projects.create + run('reel.standard', brief, budget, needBy)
  P->>W: build DAG
  W->>L: plan shots (structured output: shots with briefs, mustShow, durations, strategy)
  L-->>W: ShotPlan
  W->>P: cut.apply [settings.set, style.set, shot.create ×N, clips]
  par keyframes in parallel
    W->>S: generate.image ×N (priority: deadline, needBy)
    S-->>G: keyframe gate (technical, text, witness on the still, reconcile)
  end
  par clips in parallel (i2v from accepted keyframes)
    W->>S: generate.video ×N
    S-->>G: technical → text → audio → witness → brief
    G-->>W: verdicts; failed shots re-queued within caps
  end
  W->>P: shot.addTake / selectTake per accepted shot (versions v2…vk)
  W->>S: generate.speech (narration with word timestamps) ∥ anchor.compute per shot
  W->>P: cut.apply [audio.add narration, caption.set from words, audio.duck]
  W->>S: render.segment for each segment in timeline order
  S-->>C: event render.segment(1) … render.playable
  S->>R: assemble (stream-copy concat)
  W->>G: cut gate on the assembled result
  G-->>W: verdict
  W-->>C: result { headVersion, render, receipts, verdicts, anchors }
```

The workflow uses exactly the Project API and job kinds the agent uses. A consumer can run a workflow, then open an agent session on the resulting version to fix something specific. KnowScroll's `reel.brief … reel.publish` job kinds map onto this DAG one-to-one (see `06-SDK-CLI-KNOWSCROLL.md`).

## 9. Model roles

The "LLM inside the harness" is not one model. Roles are configured in `cutroom.json` and can point at different providers:

| Role | Needs | Default suggestion |
|---|---|---|
| `director` | tool use, long context, good planning | the user's choice: MiniMax M3, Claude, GPT, local |
| `planner` | structured output | same as director unless overridden |
| `witness` | vision (frames; ideally video input) | a vision model different from the director is fine |
| `reconciler` | text reasoning over structured inputs | cheap fast model |
| `anchor_scorer` | optional vision for the top candidates | small vision model or none |

The language port is Vercel AI SDK (Apache-2.0, in-process, every provider), matching KnowScroll's D-005. A pi-core adapter behind the same port is the pre-authorized fallback for genuinely open-ended loops.

## 10. A complete interactive run, step by step

`cutroom "make a 20-second vertical video about why Rome could not price political risk"` in a fresh directory:

1. **CLI** creates a project (canvas 768×1344@24 from the default profile), reads `~/.cutroom/config.json` for providers, writes `cutroom.json`, starts an interactive session with the instruction.
2. **Turn 1.** Context: system + empty Cut view + capabilities (fal `minimax/h3-max-turbo` t2v/i2v 5–15 s, $0.04/s; image model; TTS) + budget ($3 default). The model calls `plan.set` (four shots, each with a brief and acceptance fields) and `cut.apply` (settings, style, `shot.create ×4`, four `shot`-sourced clips laid end to end). Version v1. The CLI prints the plan and the diff.
3. **Turn 2.** The model calls `estimate` → "$1.28 video + $0.60 keyframes + narration; ~35 s to first playable". Interactive mode: the CLI asks the user to approve spend above the auto-approve threshold. Approved.
4. **Turn 3.** The model calls `image.generate ×4` (parallel), then `jobs.wait`. The session suspends; the CLI streams job progress. Keyframe gates run; one keyframe fails `textPolicy: none` (a legible sign); the model sees the verdict, regenerates that keyframe with a negative constraint.
5. **Turn 4.** `shot.generate ×4` with `strategy: i2v` from the accepted keyframes, `takes: 1`. `jobs.wait`. Technical, text, audio, witness and brief gates run per take. Shot 3's take is rejected: the witness saw "two identical objects" where the brief required different backgrounds. The scheduler re-queues one take with the reason appended. Accepted on the second take.
6. **Turn 5.** `speech.synthesize` for the narration; `anchor.compute` for all shots (parallel). Then `cut.apply` with `shot.selectTake ×4`, `audio.add`, `caption.set` from word timestamps, `audio.duck`. Version v7.
7. **Turn 6.** `render.preview`. Segment renders run in timeline order; the CLI shows "playable" after segment 1 (~1 s), then the full preview. The model runs `gate.run { target: cut }`: pacing flag — shot 2 runs 2 s past its narration. The model applies `clip.trim` on `cl_002` (edit-only; one segment re-renders). Version v8.
8. **Turn 7.** `render.final`; `finish` with a message. The CLI prints the output path, the version, the cost ledger ($1.96 metered), and the receipts summary.

`cutroom log` shows v1…v8 with messages. `cutroom diff v7 v8` shows one trim and one re-rendered segment. `cutroom "make shot 2 a slow push-in instead"` opens a new session on v8 and touches only `sh_mech` and its dependents.

Every step above is also available headlessly through the SDK, and the same run can be expressed as `reel.standard` without a free-form loop.
