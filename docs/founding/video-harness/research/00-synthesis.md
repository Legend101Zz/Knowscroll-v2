---
status: research synthesis
date: 2026-09-09
project: Cutroom (working name)
scope: What the three research passes changed in the design, and which evidence each design decision rests on. Cites research/01–03 and the numbered design docs.
---

# Synthesis: evidence → decisions

Three research passes ran in parallel on 2026-09-09: coding-agent harnesses (`01`), video representations and editing engines (`02`), and agentic video generation, continuity, real-time models, evaluation and provider APIs (`03`). This file records what each pass changed in the design and which evidence each decision rests on. Where a decision rests on inference rather than a verified source, it says so.

## 1. Decisions and their evidence

| # | Decision (doc) | Evidence | Strength |
|---|---|---|---|
| D1 | The harness is a runtime; the LLM loop is one client; workflows are a second front door (`01` §2, `03-HOW-IT-WORKS` §8) | `01`: every mature harness separates a generic loop from a persistence/session layer and exposes a headless protocol; `03` §B.6 (GEST, CineForge): "the LLM decides what should happen; a programmatic backend decides what is allowed"; ComfyBench: LLM-synthesized pipelines succeed on 15% of creative tasks | strong |
| D2 | A native JSON Cut with ids, `baseVersion`, idempotent ops, `dryRun`, diff-before-apply (`02-THE-CUT` §3) | `02` §7.5: Timeline Studio ships exactly this envelope; Diffusion Studio's editor stamps ids and diffs checkpoints; OTIO's deterministic key order exists "to help with change tracking" | strong (two independent 2026 projects converged) |
| D3 | Rational time stored, seconds shown (`02-THE-CUT` §2.2) | `02` §3.2 (OTIO `RationalTime`), §8.7 (every agent surface presents seconds), §D.4 (drift at 29.97) | strong |
| D4 | Segment render cache, junction segments for transitions, stream-copy concat, HLS/fMP4 progressive output (`02-THE-CUT` §5, `04-FAST` §5) | `02` §5.2–5.3 (concat demuxer lossless when params match; `hls` event playlists), §8.4 (no surveyed open system implements invalidation; all re-render in full), §D.1/D.3 | strong on mechanism; **the junction-segment size vs keyframe alignment is untested** |
| D5 | Shots with takes; timeline clips reference shots (`02-THE-CUT` §2.3, §6) | `02` §1.6 (ds-editor's declarative `generate.*` assets with `generating/failed/done`), §3.1 (OTIO clips hold multiple media references with an active key), §D.5 (placeholders let the cut be planned before generation returns) | strong |
| D6 | Explicit anchors with scored handover frames; dependency closure repair (`02-THE-CUT` §7) | `03` §2.5, §2.7: last-frame handover holds only the join; frozen tails and occlusions are the reported failure; Herrgott's suite (Sept 8 doc) verifies handover geometry and detects frozen endings | moderate (mechanism verified; scoring thresholds are ours) |
| D7 | Keyframe-first, cuts by default, chains by exception (`02-THE-CUT` §7.4, `04-FAST` §2.1) | `03` §1.8/§6.1 (ViMax camera-tree DAG: keyframes first, parallel clips), §2.10 (identity ranking), §C (parallelism is the main lever because per-clip latency is not controllable) | strong |
| D8 | A cast bank with multi-view references and provider-side handles (`02-THE-CUT` §2) | `03` §1 synthesis (character/background bank recurs), §2.3 (elements/ingredients on H3, Kling, Veo, Runway), §5.9 (server-side handles on Luma, Veo, Sora, Kling, Omni) | strong |
| D9 | Gate ladder cheapest-first; specialists for pixels, closed-question MLLM for semantics; coarse-to-fine sampling; negative-only addressed feedback (`03-HOW-IT-WORKS` §6) | `03` §4.3 (Artifact-Bench: MLLMs <10% fine-grained, 47.5% best vs 87.7% human), §4.5 (layered gate), §6.6 (VideoWeaver's grid-then-zoom and "deterministic numbers via ffprobe"), §A.4 | strong |
| D10 | Selection policy per tier: best-of-2 for the playable shot, retry elsewhere (`03-HOW-IT-WORKS` §7.1) | `03` §1.8 (ViMax ablation: best-of-2 sufficient, 3–4 add nothing), §1 synthesis (most systems select rather than repair), §D.6 (unverified for video candidates) | moderate (measured on images, inferred for clips) |
| D11 | Tiers T0–T3 and `cannotMeet` admission on measured histograms (`04-FAST` §3–4) | `03` §3.7 (queued models deliver nothing before completion; TTFF 20 s–6 min), Add.2 (Kling O3 94 s / 318 s printed), KnowScroll's own 7 s measurement | strong on the shape; **histograms do not exist yet** |
| D12 | Lanes: per-viewer fast lane, shared quality pool, repair lane; prefetch depth D ≥ ⌈T_gen/T_watch⌉ (`04-FAST` §2.1) | `03` §C and Add.9 (D≈1–2 for H3-Max class; 10–32 for Kling class) | strong arithmetic; product acceptability of the quality gap is open (`00-TALK` Q14–15) |
| D13 | Speculation only where cancel exists; copy-out on success mandatory (`04-FAST` §9) | `03` §5.9 (cancel on fal/Runway/Replicate only; every output URL ephemeral) | strong |
| D14 | ffmpeg as the engine; Remotion only as an overlay producer; Diffusion Studio not the engine (`05` §4–5) | `02` §C ranking; §1.6 (ds-editor: full re-render, Chromium); §4.2/4.4 (Remotion re-renders everything; company license; MCP deprecated) | strong |
| D15 | Per-endpoint capability snapshots with pricing dates and license notes (`05` §1.1) | KnowScroll D-018/D-019 (aspect_ratio and seed differences per endpoint); `03` §5.9, Add.1–Add.7 (parameter and price divergence across endpoints); Sora removal 2026-09-24 | strong |
| D16 | Vercel AI SDK as the language port; pi core behind the same port as fallback (`05` §1.4) | KnowScroll `docs/research/harness-sdks.md` (2026-09-03) and D-005; `01` §4 (pi's generic loop is separable from its coding-agent layer; MIT; in-process) | strong for KnowScroll's constraints |
| D17 | Witness built in, brief gate built in, epistemic gate as a consumer plugin (`06` §5.4) | ARCHITECTURE §17.3–17.4 (the two halves of the Reconciler); `03` §4.5 (brief adherence is an MLLM job; truth is not) | design choice, argued in `00-TALK` C.3 |
| D18 | One command registry across SDK, tools, CLI, HTTP, MCP (`06` §2.2) | `02` §7.5 (Timeline Studio's rule verbatim; ds-editor's shared `dapi`); `03` §6.8 (ecosystem converged on skills + MCP over one tool surface) | strong |
| D19 | MCP surface so external harnesses can drive Cutroom (`06` §1, `00-TALK` C.8) | `03` §6.8 (VideoWeaver runs on Claude Code/Codex; OpenMontage, kinocut, ComfyUI kits are MCP/skills) | strong on demand; scope in Phase 3 |
| D20 | The seed library as Phase 1 acceptance test (`07` §4) | KnowScroll D-015; no external evidence — a sequencing judgment | judgment |
| D21 | Session = append-only steps; rollback as a marker; one active operation; steer queues at turn boundaries (`03-HOW-IT-WORKS` §3.3) | `01` §B.1–B.2 (Codex `RolloutItem` + `ThreadRolledBack`; OpenCode message/part rows; pi id/parentId tree) | strong |
| D22 | Durable `jobs.wait` suspend/resume around slow jobs (`03-HOW-IT-WORKS` §4.3) | `01` §6.3, §C (REA hibernate-and-wake; ADK `state_delta` resume; no coding harness does it; pi's `waiting` outcome emerging) | strong on need; **our implementation is unproven** (Phase 0) |
| D23 | Hooks incl. `PreSpend` and a `Stop` that can refuse; approvals as asynchronous cases with a decision cache; doom-loop detection (`03-HOW-IT-WORKS` §4.4, §4.7) | `01` §B.5–B.7 (Codex hooks → Guardian → user with session cache; OpenCode once/always/reject and three-identical-calls; Claude hook order; Auto Mode's 93% approval rate and reasoning-stripped classifier; HITL Protocol 202) | strong |
| D24 | Context as diffs with temporal and budget reminders; fixed survivors of compaction (`03-HOW-IT-WORKS` §4.1, §4.6) | `01` §B.3 (Codex `TurnContextItem` diffs, `time_reminder`, `replacement_history`; OpenCode prune thresholds), §6.2 item 13 (deadline feedback raises task success) | strong |

## 2. What each pass overturned

### From `02` (representations and engines)

- **Diffusion Studio is not an engine candidate.** It pivoted to an agent-first editor whose document is TSX and whose export is a full re-render in Chromium. We borrow its inspection verbs (`probe/grab/filmstrip/waveform/transcribe/check/capture`) and its asset discipline.
- **OTIO is the time discipline and the export target, not storage.** No ids, no audio gain, no captions, no render state, no JS binding.
- **The agent contract is settled.** Timeline Studio's envelope is adopted rather than invented.
- **Stream-copy cuts are a bug, not a feature.** They snap to source keyframes (agentic-video-editor). Dirty segments are always re-encoded; stream copy is only for untouched segments at assembly.
- **Caption burning per segment is a deliberate trade-off**, with a WebVTT sidecar in the manifest.

### From `03` (generation, continuity, latency, evaluation)

- **Role-named agents are not architecture.** Forty systems share one skeleton and one shot record; the reusable parts are the cast bank and the dependency DAG.
- **Judges select; they rarely repair.** Best-of-2 is the published cost bound. Multimodal judges are near chance on fine artifacts; specialists own pixels.
- **Provider choice dominates latency**, and queued models deliver nothing early. Per-viewer generation needs a turbo-class fast lane; quality-lane speculation must be pooled.
- **Cancel and URL lifetime shape speculation policy.** Only fal, Runway and Replicate cancel; every URL expires.
- **Two provider facts with dates:** OpenAI removes its video API on 2026-09-24; Google steers to Gemini Omni Flash, whose `previous_interaction_id` is the first hosted conversational-edit primitive.
- **Streaming sessions are a lane, not the default.** H3 Max Director: 5–15 s chunks, per-second billing, $1.20 minimum, no cuts or per-clip repair.

### From `01` (coding harnesses)

- **One skeleton, four code bases.** Append-only typed event log as the source of truth (rollback and fork are replays, never deletions); one active operation per session with a cancellation token; steer and follow-up queues drained at turn boundaries; context assembled from a stable prefix plus diffs plus reminders with checkpointed compaction; tools that return errors as results, stream progress, accept abort and declare parallel-safety; a permission state machine with a decision cache whose object is the action, not the model's reasoning; budgets as termination reasons; a `Stop` hook that can refuse completion; a thread/turn/item protocol with reconnect-and-catch-up (`01` §A–B). Cutroom's session model, tools, hooks and server protocol adopt these as written.
- **Termination is "no tool calls and no pending input"; everything else is a budget.** Codex has no step cap at all; OpenCode injects a last-step prompt rather than removing tools. Cutroom keeps steps, wall time, spend and generations as termination reasons and lets `Stop` refuse (`03-HOW-IT-WORKS` §4.4).
- **What none of them has and video needs first** (`01` §6.3, §C): suspending a turn around a multi-minute external job with wake-on-callback (REA, ADK; pi's `DriveOutcome.waiting` emerging; Codex only survives a process restart), a dry-run cost estimate on tools, cost as the approval object with asynchronous approvals (HITL 202-style), and computational sensors ahead of an inferential grader. These are `jobs.wait`, `estimate`/`dryRun`, `PreSpend` + `approval.requested`, and the gate ladder.
- **Doom-loop detection has money attached.** OpenCode's three-identical-calls rule becomes three regenerations without a gate improvement (`03-HOW-IT-WORKS` §4.4).
- **prime-agent is a pi fork with a persistent Python kernel**, single `ipython` tool, daemon-backed sessions and autonomous continuation gates; its programmatic tool calling is worth testing for batch work but removes per-call cost gating unless the host-request path enforces budgets (`01` §3, §C).
- **The harness-engineering literature's definition** (agent loop, tool interface, context management, control mechanisms) is the inclusion test; Cutroom passes it with the Cut as the world, jobs as the tool interface, the Cut view plus compaction as context management, and budgets, gates and hooks as control.

## 3. Claims in the design that are still inferred, and how to verify them

| Claim | Where | How to verify (cheap first) |
|---|---|---|
| ~25 s to playable for a 3-shot keyframe-first reel on H3 Max Turbo | `04-FAST` §2 | Phase 0 instrumented run with histograms |
| Junction segments can be kept keyframe-aligned and small | `02-THE-CUT` §5.1 | Phase 0 ffmpeg experiment: xfade junctions at 12 frames, concat, seam gate |
| Audio joins between independently encoded segments are clean | `02-THE-CUT` §5.3 | Phase 0: encode/concat, listen, `silencedetect`/click detector |
| Best-of-2 holds for video takes as it does for images | `03-HOW-IT-WORKS` §7.1 | Phase 1 on the seed library: compare policies on cost per accepted shot |
| A Flash-class judge catches brief errors at 1 fps vs 4 fps | `03-HOW-IT-WORKS` §6.2 | planted-defect set (`07-BUILD` §1.2) |
| Witness on video input (MiniMax M3) beats frames | `05` §1.3 | one paid comparison on the defect set |
| Handover-frame scoring beats last-frame | `02-THE-CUT` §7.2 | short chains (4/8/12) with the continuity gate |
| Fast-lane quality is acceptable next to quality-lane clips | `04-FAST` §2.1 | the owner's eyes on two reels (`00-TALK` Q14) |
| Omni Flash latency fits the repair lane | `05` §3 | one measured call when an adapter exists |

## 4. Sources of record

- `research/01-agent-harnesses.md` — Codex, OpenCode, prime-agent, pi, Claude Agent SDK, awesome-harness-engineering.
- `research/02-video-representations-and-editors.md` — 703 lines; 31 VERIFIED / 19 INFERRED markers; repos cloned: ds-core, ds-editor, ds-skills, agentic-video-editor, OTIO, Remotion, Revideo, editly, VideoDB Director, Timeline Studio, OpenStoryline, OpenCut.
- `research/03-agentic-video-generation-continuity-eval.md` — 722 lines; 135 VERIFIED / 76 INFERRED; repos cloned: ViMax, OpenMontage, kinocut, comfyui-mcp, agentic-video-editor, VideoWeaver, FireRed-OpenStoryline. Caveats: arXiv pages were read through a fetch-and-summarize pass; Kling fields are from a mirror; Runway's parameter page did not fetch.
- KnowScroll's own prior research: `docs/research/harness-sdks.md`, `docs/research/minimax-h3.md`, `docs/research/spike-results.json`, `steering/DECISIONS.md` (D-005, D-007, D-008, D-014, D-015, D-018, D-019, D-022), `steering/BUDGET.md`.
