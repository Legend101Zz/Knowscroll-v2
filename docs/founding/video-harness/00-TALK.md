---
status: draft — for discussion, not a decision
date: 2026-09-09
project: Cutroom (working name)
shape: talk doc. My framing, where I'm with you, where I push back, my own ideas, questions for you. Evidence lives in research/ and the numbered docs.
---

# Talk: a harness for video

## A. My framing in one sentence

**A video harness is not an agent that makes videos; it is the runtime an agent needs: a diffable document (the Cut), slow expensive tools behind jobs, gates instead of a compiler, and a history, with an LLM loop as one client among three (the loop, a deterministic workflow, a person at a terminal).**

If we get that one sentence right, KnowScroll gets both things it needs from the same system: the schema-shaped pipeline it already decided on (D-005) for seed reels, and an open-ended editor for "fix shot three" later. If we get it wrong and build "an agent", we get a demo that cannot be driven by a job table.

## B. Where I'm with you, sharpened

**Separate project.** Yes, and more strongly than you put it: the separation is not only about size. KnowScroll's truth semantics (claims, truth states, capsules, exposure) must never leak into the thing that makes pictures, or every future consumer inherits KnowScroll's epistemology. The boundary I drew: Cutroom carries `meta` it cannot read, runs gates it did not write, and returns verdicts it does not publish. See `06-SDK-CLI-KNOWSCROLL.md` §5.

**"MiniMax H3 is one provider."** Yes. The sharper version: it is *several* providers with different capabilities under one name (the turbo endpoint returns no seed and follows the input image's aspect; the reference endpoint returns a seed and bills tokens; the official endpoint takes six minutes). A harness that is "not coupled to MiniMax" needs per-endpoint capability snapshots, not a per-vendor adapter. `05-PROVIDERS-AND-ENGINES.md` §1.1.

**"Users configure whichever LLM they want."** Yes, through the Vercel AI SDK like KnowScroll already does. The sharper version: it is not one LLM. The witness needs vision and must be blind; the planner needs structured output; the director needs tools. They are roles, each mapped to a model, and the cheap roles should not run on the expensive model. `03-HOW-IT-WORKS.md` §9.

**"Speed is first-class."** Yes, and the good news is better than I expected: on fal's turbo endpoint a 5-second clip took 7 seconds wall in our own test. Generation is faster than playback. That makes generate-ahead physically possible. What it does not make possible is generate-everything; see the pushback below.

**Your example instructions.** All nine of them are expressible as ops on the Cut plus jobs, and six of the nine are **edit-only** (no generation). That is the most important fact in `01-WHAT-IT-IS.md` §3, because edit-only work is seconds, not minutes.

## C. Where I push back

### 1. "Claude Code for video" carries less than it seems

*Your framing:* take a coding harness's structure and apply it to video.

*What's right:* the durable mechanisms transfer almost one-to-one: session/turn loop, tool registry, context compilation, persistence and resume, an instructions file, an event-stream SDK, headless mode, compaction, forking. `research/01-*` shows the coding harnesses agree on these.

*What breaks:* three load-bearing assumptions. Tools are fast (a video tool takes seconds to minutes). Tools are free (a take costs $0.20–$1.20). There is a compiler (nothing tells you the picture is wrong). Copying the loop without replacing those three gives an agent that stalls, overspends, and believes its own output.

*My proposal:* replace each explicitly. The **Cut** replaces the file system as the thing being edited (`02-THE-CUT.md`). **Jobs with a durable `jobs.wait`** replace synchronous tools (`03-HOW-IT-WORKS.md` §4.3). **Cost is the permission surface**: estimate before spend, approvals above a threshold, budgets per project, session and speculation pool. **Gates plus brief acceptance fields** replace the test suite (§6), with coverage recorded so nobody mistakes "passed" for "true".

### 2. "The harness would also have an LLM inside it" undersells the deterministic path

*Your framing:* an LLM understands intent and decides how to operate on video.

*What's right:* for open-ended instructions, yes; that is the session.

*The weakness:* KnowScroll's seed library and branch generation are not open-ended. They are a state machine with schema-shaped calls between the states, which is exactly what D-005 chose and what the Sept 8 doc designed. Routing that through a free-form tool loop adds tokens, latency and non-determinism for no benefit.

*My proposal:* the harness has **two front doors on one runtime**: sessions (the loop) and workflows (job DAGs with structured model calls at fixed points). `reel.standard` is a workflow. Both use the same ops, jobs, gates and store. A consumer runs a workflow, then opens a session on the result if something specific needs fixing. `03-HOW-IT-WORKS.md` §8.

### 3. "KnowScroll → SDK → Harness" is right, but the Witness and the Reconciler split

*Your framing:* KnowScroll depends on the SDK and nothing else.

*What's right:* the direction of dependency, and the idea that the harness never embeds in KnowScroll.

*The weakness:* the Sept 8 doc's Encounter Reconciler does two jobs: "does the picture match the brief" (generic) and "does the picture assert something the sources do not support" (KnowScroll's). If both live in the harness, the harness knows about claims. If both live in KnowScroll, the harness cannot reject a take by itself and every consumer rebuilds brief checking.

*My proposal:* the **Visual Witness is a built-in gate** (blind, structured, with coverage; it is literally ARCHITECTURE §17.3's shape). The **brief gate is built in** (mustShow, mustNotShow, text and audio policy, camera). The **epistemic half is a KnowScroll gate plugin** (`ks:epistemic`) that the harness runs at the right moment with the same evidence bundle. Publication stays in KnowScroll. `06-SDK-CLI-KNOWSCROLL.md` §5.4.

### 4. "Fast enough for continuous reels" needs honest tiers, not a promise

*Your framing:* generation ahead of the user, prefetch, parallel, partial results, cache, cancel.

*What's right:* every one of those mechanisms is in `04-FAST.md`, and they are the right list.

*The weakness:* none of them makes fresh generation instant, and a feed that generates three speculative branches per swipe spends $1.80 per swipe. The temptation will be to hide latency with filler, which README Law 7 forbids.

*My proposal:* the runtime **classifies work into tiers and commits to a tier or answers `cannotMeet` up front**: T0 cache (ms), T1 edit-only (1–5 s), T2 fast generation (~25 s to playable for a 3-shot reel, keyframe-first, parallel), T3 quality (minutes). KnowScroll passes `needBy` and a speculation pool; the scheduler spends the pool on probability-weighted branches and cancels the rest on a swipe. Most vertical swipes should land on existing supply (seeds, cache); generation is for horizontal branches and frontier. Playback starts at the first accepted segment, so the honest "preparing" state lasts one shot's generation, not a whole reel's. `04-FAST.md` §2–§6.

### 5. "A completely separate project" has a failure mode: generality before a first reel

*Your framing:* its own architecture, state model, tests, integrations, release lifecycle.

*What's right:* all of it, eventually.

*The weakness:* KnowScroll's D-015 needs twelve seed reels through a gated pipeline in Phase 1. A harness built for generality first delays the one workload that would prove it. And a harness with no consumer tends to grow features nobody asked for.

*My proposal:* **the seed library is the acceptance test.** Cutroom Phase 1 scope is exactly what the seed library needs; generality comes from the ports and the document model, not from features. KnowScroll stops implementing `reel.keyframes … reel.witness` in `packages/pipeline`; those become SDK calls. `07-BUILD.md` §3–§4.

### 6. Streaming and Director sessions are a v2 experiment, not a design center

*Your framing (implicit in the earlier doc):* real-time generation would make the feed feel alive.

*What's right:* a `stream` capability and a `generate.stream` job kind belong in the port design so the door stays open.

*The weakness:* unbuffered output cannot have passed a gate before a viewer sees it, and Director's published minimum billing already exceeds the $3 per-reel cap. Designing v1 around it would trade the Witness for a demo.

*My proposal:* v2 experiment with a delayed-publication buffer, exactly as the Sept 8 doc said; no v1 dependency.

### 7. The two repos you pointed at are not what their names suggest

*Diffusion Studio* is no longer "a browser video editor library". In 2026 it pivoted to "the professional video editor built for agents": a TSX file is the document, a `dapi` CLI gives agents `probe/grab/filmstrip/waveform/transcribe/listen/check/capture/export`, the runtime is an MPL-2.0 ECS that needs Chromium, and export is always a full re-render. It is the closest existing thing to Cutroom's agent surface and it is the wrong engine for our two hardest requirements: re-render one segment, and stream the rest. I borrow its inspection verbs and its asset discipline; I do not build on it. `research/02-*` §1.6–1.7.

*agentic-video-editor* is a pipeline, not an editor: Director → Trim Refiner → Editor (an LLM forced to call precomputed ffmpeg commands) → Reviewer, re-planning and re-rendering from scratch on every retry, with stream-copy cuts that snap to keyframes. Its useful lessons are small and I took them (stable shot ids, no raw ffmpeg for the model, ASS word captions). `research/02-*` §2.

### 8. "Why not just skills and MCP tools on Claude Code?"

You did not ask this, but the research forced it (`research/03-*` §6): the 2026 open-source ecosystem has converged on **coding-agent harness + skills + MCP tool servers**. VideoWeaver benchmarks Claude Code and Codex as the runtime; OpenMontage, kinocut, ComfyUI-Agent-Kit and the Remotion toolkits are all "tools for an existing harness". The cheapest possible version of this project is a `SKILL.md` and an MCP server.

*What's right:* for a developer at a terminal, that is probably how they will first meet the harness, and `cutroom mcp` should exist for exactly that reason.

*Why it is not the project:* KnowScroll's workload is headless, budgeted, durable across restarts, multi-viewer, deadline-driven, and cannot run inside someone else's interactive harness (policy, cost, latency, no durable jobs, no scheduler). Every one of those tools re-renders in full and none is latency-aware. The runtime below the tools (the Cut, the scheduler, incremental render, gates, continuity state) is the product; the tools are its surface, and which loop drives them (ours, Claude Code's, a workflow) is a configuration.

The system that surprised me is **Timeline Studio** (`MartinDelophy/ai-video-editor`, MIT, updated the day before this research). It ships almost exactly the agent contract I had drafted: `baseRevision`, idempotent op ids, `dryRun`, `project.diff` before `project.run`, whole-batch failure, one command registry shared by CLI, MCP and UI. I take that as validation of the shape and as a reason to make the command registry a day-one rule. What it lacks is everything below the document: a server-side incremental renderer, a scheduler, budgets, gates, and generation with continuity. That is where Cutroom lives.

## D. Ideas of my own, offered for your reaction

1. **Briefs are tests.** `mustShow`, `mustNotShow`, `textPolicy`, `audioPolicy`, `duration`, `camera` are written before generation and executed by gates after it. It is the honest transfer of TDD, and it keeps the witness blind because only the brief gate compares. `03-HOW-IT-WORKS.md` §6.1.
2. **Keyframe-first, cuts by default, chains by exception.** Generate all keyframes in parallel, gate them (cheap), then all clips in parallel from the keyframes. A 3-shot reel takes ~25 s instead of ~45 s, identity comes from the keyframes, and a bad shot is caught at $0.15 instead of $0.60. `02-THE-CUT.md` §7.4.
3. **Takes are first-class.** "A better version of this shot" is a new take on the same shot; the timeline references the shot, so switching takes is a one-field diff. Rejected takes are kept with their verdicts. Best accepted wins, not newest.
4. **The cache is visible.** Segments and their render keys are part of what the agent sees, so "this will re-render 2 of 5 segments, ~$0.40, ~30 s" is a fact, not a guess. No surveyed system implements render invalidation at all; every one re-renders in full.
5. **Junction segments.** A transition renders as a fraction-of-a-second segment between two untouched bodies. Changing a crossfade never re-encodes a clip.
6. **Playable before complete.** A render is a growing manifest; the first accepted segment is playable while the rest generate. The honest preparing state shrinks to one shot.
7. **`warm()` with a speculation pool.** The consumer sends candidates with probabilities, deadlines and caps; the scheduler spends the pool by expected value, dedupes, promotes a speculative job to interactive when the viewer picks it, cancels the rest, and keeps accepted leftovers as cache. KnowScroll's Tier 0/1/2, generalized.
8. **Warm anchors.** Compute the handover frame for every accepted take eagerly, scored (sharpness, motion residual, identity similarity), so a branch starts with zero prep and never from a closed eye.
9. **`cannotMeet`.** Admission with measured latency histograms. The harness says "T2 in ~30 s or T1 in 3 s" before spending, which is what lets KnowScroll choose a preparing state or a cached item honestly.
10. **`CUTROOM.md`.** The project's instructions file: style bible, house rules, what "cinematic" means here. The analogue of `CLAUDE.md`, and the place where taste lives so it survives compaction.
11. **One command registry.** SDK methods, agent tools, CLI subcommands, HTTP routes and MCP tools are generated from one registry with zod schemas. A future UI dispatches the same commands. Timeline Studio and Diffusion Studio both arrived at this rule independently.
12. **The fake provider is the test suite.** An ffmpeg-rendered synthetic provider (colored clips with the prompt's words drawn on them, optional injected defects) so every gate, anchor, seam and session path runs free and deterministic.
13. **An MCP surface.** Once the tools exist, `cutroom mcp` lets Claude Code or Codex drive the harness. The video harness becomes a tool for coding agents, which is probably how a developer will first meet it.
14. **One project per encounter lineage.** KnowScroll's branches are Cut refs inside one project, so they share assets, takes, anchors and style by construction.
15. **Edit-only classification with promised latency.** Every pending batch is classified from its diff; `generationRequired: []` means seconds. Six of your nine example instructions are in that class.
16. **Lanes.** A per-viewer **fast lane** (H3-Max class, 3–10 s per clip, deterministic gates before playback), a **shared quality pool** (Veo/Kling class, 60–320 s per clip, filled speculatively for the branches many viewers will take), and a **repair lane** (one shot from a keyframe pair). Prefetch depth is D ≥ ⌈T_gen / T_watch⌉ reels per viewer; on the quality lane that is 4–32, which only a shared pool can afford. Keyframes, which take seconds, are the unit of personalization. `04-FAST.md` §2.1.
17. **A cast bank in the Cut.** Characters and places with multi-view references and provider-side identity handles (Kling element ids, Luma generation ids, Omni interaction ids). The research is blunt: identity across non-adjacent shots holds only through references or LoRAs; text handover loses faces; last-frame handover holds only the join. `02-THE-CUT.md` §2.
18. **Best-of-2 for the playable shot.** Two takes in parallel for the first shot of a fast-lane reel: 2× cost, zero added latency on failure. Retry for everything else. ViMax's ablation says two is enough and four is waste.
19. **Hooks, including a Stop that can refuse.** `SessionStart`, `PreToolUse`, `PostToolUse`, `PreSpend`, `Stop`, `PreCompact`. Deterministic policy lives in code, not in the prompt; `finish` is refused while the cut gate has not run or a shot is suspect. `03-HOW-IT-WORKS.md` §4.7.
20. **Approvals as cases with a decision cache.** Spend above a threshold becomes an `approval.requested` event that pauses the turn; the answer can arrive whenever; "always up to $X" is remembered for the session. Claude Code's own data says people approve 93% of prompts, so the surface must be thresholds and irreversible actions, and the decision object must be the plan and its cost, not the model's argument.

## E. What the research changed in my thinking so far

- I expected to design the agent contract from scratch. Two independent projects converged on the same envelope in 2026; I now treat `baseVersion + idempotent ops + dryRun + diff` as settled and spend the novelty budget below the document (scheduler, incremental render, gates, continuity).
- I expected Diffusion Studio to be a candidate engine. It is a candidate *inspection vocabulary* and, later, a candidate *UI*; its render model (full re-export, Chromium) disqualifies it as our engine.
- I expected OTIO to be the storage format. It has no ids, no audio gain, no captions, no render state and no JS binding; it is the export target and the source of the time discipline.
- I expected latency to be the villain. Provider choice is: 7 s versus 361 s for the same model family. The scheduler's job is to never pay it twice and to start playback early.
- I expected multi-agent video papers to teach architecture. They teach one skeleton (`script → shot list → keyframes → clips → assembly`), one shot record (seven fields), two data structures worth keeping (the cast bank and the shot dependency DAG), and a set of negative results: LLM-synthesized pipelines succeed on 15% of creative tasks, LLM debate did not improve camera choices, and multimodal judges are near chance on fine artifacts. Cutroom uses fixed pipelines the model parameterizes, specialists for pixels, and closed questions for semantics.
- I expected the witness to be the quality mechanism. Selection is: best-of-2 with a selector works; retry-until-pass mostly burns money. The gate ladder stays; the policy of what to do after a verdict became a first-class knob.
- I expected one provider lane. The prefetch arithmetic (`04-FAST.md` §2.1) forces two: a per-viewer fast lane and a shared quality pool, with keyframes as the unit of personalization. It also rules a provider out: OpenAI removes its video API on 2026-09-24, and Google now steers to Gemini Omni Flash, whose conversation-as-state interface is the first hosted "edit this" primitive worth an adapter.
- I expected the coding harnesses to differ. At code level all four (Codex, OpenCode, prime-agent, pi) are one skeleton: an append-only typed event log with rollback as a marker, one active operation per session with steer queues drained at turn boundaries, context assembled as diffs with checkpointed compaction, tools that return errors as results and declare parallel-safety, a permission state machine with a decision cache, budgets as termination reasons, a Stop hook that can refuse completion, and a thread/turn/item protocol clients reconnect to. Cutroom adopts every one of those as written (`03-HOW-IT-WORKS.md` §3.3, §4.4, §4.7).
- The same pass names what **none** of them has and video needs first: suspending a turn around a multi-minute external job with wake-on-callback (only Meta's REA and Google's ADK describe it; pi's new runtime has a `waiting` outcome emerging), a dry-run cost estimate on tools, cost as the approval object with asynchronous approvals, and computational sensors ahead of an inferential grader. Those four were already the spine of this design; the research turned them from my opinion into the gap in the field. OpenAI's "corrections are cheap, waiting is expensive" inverts for video: waiting is expensive *and* corrections are expensive, which is why the cheap sensors come first.

## F. Questions for you

1. **Name.** "Cutroom" is a placeholder. Keep, or something else?
2. **Repo.** Separate repository from day one, consumed by KnowScroll as a pinned dependency? Or a package in the monorepo until the seed library runs, then extracted?
3. **Two front doors.** Are you comfortable with workflows (deterministic DAGs) being a first-class surface next to sessions, or do you want the loop to be the only way in?
4. **Where the Reconciler splits.** Witness and brief gate in the harness, epistemic gate as a KnowScroll plugin. Does that boundary feel right, or do you want the harness to know nothing about briefs either?
5. **Keyframe-first as the default strategy**, with true continuation chains only when a brief demands flow. Agree, or do you want chains as the default for the "series" feel?
6. **Tiers and `cannotMeet`.** Do you accept that the harness will sometimes answer "not in time" rather than degrade quality silently, and that KnowScroll's honest preparing state is the fallback?
7. **Speculation pool size.** Roughly what should a viewer's session be allowed to spend on branches nobody watches? This shapes prefetch depth more than any algorithm.
8. **Who plans shots for KnowScroll.** KnowScroll passes beats and the claim-referenced script; Cutroom plans shots from them. Or does KnowScroll want to author shots fully?
9. **Director loop on the Vercel AI SDK first**, pi core behind the same port if needed. Same call as D-005; still your call.
10. **Streaming / Director**: v2 experiment only. Agree?
11. **The "cinematic" question.** A style contract vocabulary plus the editorial reference set the Sept 8 doc asked for. Are you willing to curate ten good and ten bad reels with reasons before we let a model judge taste?
12. **Sequencing.** Cutroom Phase 1 = the seed library's needs and nothing else, with the twelve seeds as its acceptance test. Does that ordering work for you, or do you want the interactive CLI first?
13. **Node/TypeScript** for the whole harness, with Python-only tools (ComfyUI, research code) as subprocess adapters. Agree?
14. **The quality gap between lanes.** A fast-lane clip (H3 Max Turbo at 768P) next to a quality-lane clip (Veo/Kling class) will look different. Is that acceptable inside one feed if the fast lane is used only for misses and repairs, or must every reel come from one lane?
15. **A shared speculative pool across the five of you.** The quality lane is affordable only if likely branches are generated once and served to whoever takes them. That is a product question (README Law 15: social contact must not expose private inference) as much as a cost one: which branches are shareable?
