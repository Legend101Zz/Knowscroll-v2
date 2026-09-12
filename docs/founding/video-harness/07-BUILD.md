---
status: proposed
authority: build-plan-proposal
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. Phases are a proposal for discussion, not a locked plan (see 00-TALK.md).
---

# Build: hard problems, open questions, and a proposed order

## 1. The hard problems

Each one says why it is hard, what the design does about it, and what would prove the design wrong.

### 1.1 A turn that lasts minutes and survives a restart

**Why hard.** Coding harnesses assume a tool returns before the model's next token. A video tool returns in 7 seconds on a good day and 6 minutes on a bad one, and the worker process may be redeployed in between.

**Design.** Tools submit jobs; `jobs.wait` persists the session as `waiting_jobs` and returns control to the scheduler; the session resumes in whichever process is alive when the awaited jobs end. Every step is appended before the next begins. Provider request ids are written before anything else.

**Falsifier.** A killed process during `jobs.wait` that loses a take, double-submits a job, or resumes with a stale Cut view.

### 1.2 There is no compiler

**Why hard.** Nothing can tell the agent "this shot is wrong" with the certainty of a failing test. Multimodal judges reward polish, leak the prompt, and miss brief details; sampling frames misses a one-second defect.

**Design.** Briefs carry acceptance fields written before generation; gates run cheapest-first; the witness is blind; verdicts carry evidence and coverage; `accept_with_label` cannot rescue a failed `mustShow`; a planted-defect set measures what gates miss. The consumer chooses the gate set per tier and sees the cost.

**Falsifier.** Gate precision/recall against human labels on the defect set that is no better than chance on any consequential class (wrong object in a causal comparison, unintended speech, false on-screen text).

### 1.3 Continuity across shots and providers

**Why hard.** Hosted models expose an image, sometimes a last image, sometimes references; none expose latent state. The last frame is often the worst handover. Chains are slow.

**Design.** Explicit anchors with scored handover frames; keyframe-first parallel plans by default; chains only where the brief demands flow; a dependency closure that flags and repairs the minimum; provider tokens kept opaque behind the adapter for the day a provider offers real continuation.

**Falsifier.** Short chains (4, 8, 12 shots) where identity or geometry drift is not caught by the continuity gate, or where keyframe-first produces joins the cut gate reads as incoherent more often than chains do.

### 1.4 Speculation without a runaway bill

**Why hard.** Prefetching makes the feed feel instant and multiplies cost by the number of branches. Late results from cancelled jobs are still billed.

**Design.** Reservations before submit; per-project, per-session and speculation-pool budgets; admission with `cannotMeet`; expected-value ordering of speculative jobs; dedupe and promotion; unused accepted takes enter the cache; cancellation records provider acknowledgement and never claims a refund.

**Falsifier.** A day in which speculative spend exceeds the pool, or a cancelled job whose cost never appears in the ledger.

### 1.5 Seamless assembly from independently encoded segments

**Why hard.** Concat without re-encode needs identical codec parameters and keyframe-aligned segment starts; AAC priming and encoder delay can click at joins; transitions need both clips in one encode.

**Design.** Fixed encoder profiles; segments start on keyframes by construction; transitions merge their clips into one segment; a technical gate listens for clicks at joins; an optional single-pass audio remux for the final MP4 when a join fails; HLS/fMP4 as the streaming form because it is built for exactly this.

**Falsifier.** Audible or visible seams in the final MP4 that the gate does not flag, or a case where stream-copy concat silently produces a broken timestamp sequence.

### 1.6 The agent's context budget

**Why hard.** A project has megabytes of media and dozens of receipts; the model has a context window and a per-turn cost.

**Design.** The Cut view is a compact deterministic text rendering; frames are attached only on request and only the selected ones; the history compacts to a summary; the view is never compacted because it is regenerated from state.

**Falsifier.** A session whose model acts on a stale belief about the Cut, or whose context cost per turn grows with project size instead of staying roughly constant.

### 1.7 Providers drift

**Why hard.** fal's H3 pages showed two different promotion end dates in one week; `image-to-video` has no `aspect_ratio`; two endpoints return a seed and two do not; prices change; endpoints are renamed.

**Design.** Per-endpoint capability snapshots with `endpointRevision` and `pricingObservedAt`; contract tests against recorded fixtures; a `providers refresh` command that diffs capabilities and emits an event; budgeting on regular rates only.

**Falsifier.** A silent schema change that reaches a paid call before a test fails.

### 1.8 Testing a system whose main effect is paid and slow

**Why hard.** End-to-end tests cannot spend $1 and wait a minute per run.

**Design.** A **fake provider** that renders synthetic clips with ffmpeg (a colored background, the prompt's key words drawn as text, a moving shape, optional injected defects: black frames, freeze, speech-like tone) so every gate, anchor, render and session path runs free and deterministic. Recorded fixtures for real adapters. Live smoke tests behind an explicit spend flag and a cap.

**Falsifier.** A bug class that only appears with real media and never with the fake provider (then the fake grows a knob for it).

### 1.9 Rights and licenses

**Why hard.** The inspected MiniMax H3 community license excludes several regions and restricts using outputs to improve other models; fal's terms differ from the model license; Remotion has a company license; Diffusion Studio's license needs checking.

**Design.** Adapter capability snapshots carry license notes; the project config records the operating agreement; the shot library and evaluator training paths are gated by scope labels; nothing in the runtime trains on outputs.

**Falsifier.** A reuse or evaluation path that consumes outputs in a way the agreement forbids.

### 1.10 Many sessions, one SQLite

**Why hard.** KnowScroll runs many viewers' work through one worker; SQLite has one writer.

**Design.** WAL mode; short transactions; the job table's leases and fencing were designed for multiple workers; the event log is append-only. Five users do not need more. The ports allow a Postgres store later without changing the API.

**Falsifier.** Lock contention that delays a `render.playable` event by more than the render itself.

## 2. Open architectural questions

Numbered so they can be answered by number. My leaning is stated; none is decided.

| # | Question | Leaning |
|---|---|---|
| 1 | Name | "Cutroom" as a working codename; decide before the repo exists |
| 2 | Separate repository from day one, or a package inside the KnowScroll monorepo first? | separate repo; KnowScroll consumes a pinned git or npm dependency; the discipline is the point |
| 3 | TypeScript/Node, or Python? | TypeScript: KnowScroll is TS, the AI SDK is TS, ffmpeg is language-neutral; Python-only tools (ComfyUI, research code) run as subprocess adapters |
| 4 | Director loop on the Vercel AI SDK, or pi's agent core? | AI SDK first (Apache-2.0, in-process, matches D-005); pi core behind the same port if open-ended sessions need it. **REWEIGHTED 2026-09-11:** the owner's stated target is an interactive video agent, so the director loop *is* the product rather than a later convenience — pi moves from fallback to genuine candidate for the Phase 2 shell, while the Cut/scheduler/gates/continuity core stays ours either way. Settled by a source-reading spike, not argument. See `reel-creation-engine/contentions.md` **C-11** |
| 5 | In-process first, or server-first? | in-process; the server is the same API over HTTP and comes when a UI or a second process needs it |
| 6 | One project per encounter lineage, or per reel? | per lineage; branches share assets, takes and anchors |
| 7 | Who plans shots for KnowScroll: Cutroom's planner from beats, or KnowScroll passing finished shots? | KnowScroll passes beats and the claim-referenced script; Cutroom plans shots; both inputs accepted |
| 8 | Keyframe-first as the default strategy? | yes; identity and aspect control are cheap at the keyframe stage and parallelism follows |
| 9 | Witness on sampled frames, or on video input where the model supports it? | experiment on M3's video input; keep frames as the portable baseline |
| 10 | Gate set per tier, including a lighter set for explicitly fictional speculative content? | policy object per project; the harness records what ran |
| 11 | Image handover only in v1, or a local latent-continuation adapter? | image handover only; ComfyUI adapter as an experiment behind `latentHandover` |
| 12 | Streaming/Director sessions? | v2 experiment as a `generate.stream` job kind; not a v1 dependency |
| 13 | How much CLI in Phase 1? | thin: `init`, `run`, `log`, `diff`, `render`, `cost`; the interactive session comes with the agent in Phase 2 |
| 14 | MCP surface? | cheap once tools exist; Phase 3 |
| 15 | Shot library reuse across projects and users? | across projects yes; across users only with explicit scope labels; KnowScroll Phase 1 keeps everything per user |
| 16 | What does "cinematic" mean? | a style contract vocabulary plus the editorial reference set the Sept 8 doc asks for; without the reference set the word is a prompt, not a control |
| 17 | Two job tables (KnowScroll's and Cutroom's)? | yes; a KnowScroll job is "run this workflow / session"; Cutroom's table holds the media jobs; one id links them |
| 18 | Merge of Cut branches? | not in v1; re-apply op batches when needed |
| 19 | Fake provider fidelity? | enough to exercise every gate and seam; grow knobs as bugs appear |
| 20 | License | Apache-2.0 for the harness; adapters carry their providers' notes |
| 21 | Should the harness ever fetch sources or hold claims? | no; evidence stays in the consumer; the harness carries opaque metadata |
| 22 | Progressive MP4 or HLS as the primary playable form for KnowScroll's player? | HLS/fMP4 manifest plus a final MP4; the Android/Media3 client plays HLS natively — **premise corrected 2026-09-12: there is no ratified Android client.** The Media3 recommendation is `docs/design/2026-09-06-zoom-ladder-talk.md`, which calls itself *"a discussion document, not a decision"* and asks for a `DECISIONS.md` entry that was never appended; `apps/web` is a React + Vite PWA. **KnowScroll Phase 1 answers this separately as D-056: one progressive MP4, no HLS** — offline generation (D-015) leaves nothing to play progressively and a single 768P (D-014) is no ladder. This row stands as Cutroom's answer for the interactive case, where progressive playback is the point; it is no longer evidence for KnowScroll's |
| 23 | Turn semantics with slow jobs: keep the turn open with progress streaming, or suspend and resume on callback? | both, by mode: interactive sessions keep the turn open and stream progress; headless sessions suspend on `jobs.wait` and wake on completion (`research/01-*` §D.1) |
| 24 | Programmatic tool calling (a REPL where the model composes jobs and waits on handles, prime-agent style) as an opt-in for batch work? | not in v1; it removes per-call cost gating unless the host path enforces budgets; revisit when workflows prove insufficient |

## 3. A proposed order of work

Measured in sessions of work, not weeks; each phase ends with something runnable and a measurement that can change the design.

### Phase 0 — prove the four mechanisms nobody has run yet

- The Cut schema, ops, validation, diff, render keys, with tests.
- Durable `jobs.wait`: a session suspends on a fal job, the process is killed, a new process resumes and attaches the take.
- Segment render + stream-copy concat + HLS manifest with the ffmpeg engine; seams checked by the technical gate.
- The fake provider; one `reel.standard` run end-to-end with it, then one real run on `minimax/h3-max-turbo` inside a small cap, recording latency histograms and metered cost.

**Exit evidence.** Time-to-playable and cost for one real 15-second reel; a killed-and-resumed session; a seamless concat; the fake provider exercising every gate.

### Phase 1 — everything the KnowScroll seed library needs, nothing else

- Store, scheduler (classes, dedupe, cancel, fencing, `submission_unknown`), budget ledger, receipts with redaction.
- Adapters: fal queue + MiniMax H3 descriptors, MiniMax T2A, Vercel AI SDK roles.
- Gates: technical, text, audio, witness, brief; the custom-gate plugin API; `ks:epistemic` registered from KnowScroll.
- `reel.standard` with beats + script input; anchors computed for every accepted shot.
- In-process SDK; thin CLI; KnowScroll integration in `apps/worker`; `pnpm cost` reading the ledger.

**Exit evidence.** The twelve seed reels produced through Cutroom under the $40 cap with receipts, verdicts and anchors; cost per accepted reel; gate results against the planted-defect set; the KnowScroll journeys S-4 and S-5 green.

**Reliability metrics tracked from day one** (`research/01-*` §D.12; Rabanser et al. on why a single success rate hides operational flaws): `pass^k` per workflow, run-to-run consistency of the same brief, cost per accepted second of video, gate agreement with human labels, cancel latency and provider acknowledgement rate, prefetch hit rate, time-to-playable p50/p90 per lane.

### Phase 2 — the agent and the fast path

- Sessions: context assembly, the tool table, compaction, steer/abort, fork, limits; interactive CLI with diffs and spend prompts.
- Continuity gate, dependency closure repair, take comparison, `shot.markSuspect`.
- `warm()` with speculation pools, expected-value ordering, promotion; `cannotMeet` admission; progressive manifests with `playable` events; tag-scoped cancellation.
- KnowScroll branch prefetch loop as a journey.

**Exit evidence.** The nine instructions in `01-WHAT-IT-IS.md` §3 succeed on a real project; a branch requested during playback is playable before the current reel ends in the median case; speculative spend stays inside the pool over a day of use.

### Phase 3 — breadth and surfaces

- More adapters (Replicate, Runway, Luma, Kling, Veo, OpenAI video); ComfyUI experiment; Director streaming experiment with delayed publication.
- Server mode, MCP server, OTIO export, shot library search, Remotion overlay engine.
- A harness benchmark: the twelve-brief set, ablations (direct prompt vs planned vs planned + continuity vs planned + continuity + gates), cost per accepted artifact, human pairwise review.
- Documentation and a first public release.

**Exit evidence.** A second consumer (a developer at a terminal with a different provider) produces and edits a video with no KnowScroll code involved.

## 4. Sequencing against KnowScroll

KnowScroll's D-015 pulls the H3 pipeline into its Phase 1 for the seed library. A separate harness could delay that. The mitigation is in the scope: **Cutroom Phase 1 is exactly the seed library's needs.** Generality comes from the ports and the document model, not from features. If Phase 1 slips, the seed library slips with it, so the seed library is the acceptance test, not a later beneficiary.

What KnowScroll should not do while this is built: implement `reel.keyframes`, `reel.clips`, `reel.narration`, `reel.assemble`, `reel.witness` in `packages/pipeline`. Those become calls into the SDK. `reel.research`, `reel.script` (claims to sentences), `reel.reconcile`'s epistemic half, and `reel.publish` stay where they are.
