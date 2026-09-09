---
status: proposed
date: 2026-09-09
project: Cutroom (working name) — an agentic harness for video
scope: Research and design only. Nothing here authorizes implementation or paid generation.
---

# Cutroom: an agentic harness for video

**What it is.** A persistent runtime that lets a language model, a deterministic workflow, or a person at a terminal inspect, plan, generate, edit, evaluate and re-render a video project through typed operations, over any video model with a queue API. Claude Code's shape, with a diffable video document in place of the file system, jobs in place of fast tools, and gates in place of a compiler.

**Why it exists.** KnowScroll needs an infinite, branching, gated reel feed. That workload is large enough to be its own project with its own document model, scheduler, providers, tests and release cycle. KnowScroll consumes it through an SDK; anyone else can use it without KnowScroll.

**Status.** Design package for discussion. The earlier `../2026-09-08-VIDEO-ORCHESTRATION.md` is input to this folder, not superseded by it; most of its mechanisms survive here generalized (see `01-WHAT-IT-IS.md` §8).

## Read in this order

| # | Document | What it answers |
|---|---|---|
| 0 | `00-TALK.md` | **Start here.** Where I agree, where I push back, my own ideas, and numbered questions for you |
| 1 | `01-WHAT-IT-IS.md` | The product definition; what a harness is from first principles; what transfers from coding harnesses and what breaks; what it is not |
| 2 | `02-THE-CUT.md` | The document the agent edits: schema, time model, ops, diff, render invalidation, takes, continuity anchors, lineage |
| 3 | `03-HOW-IT-WORKS.md` | What runs, what calls what; job, receipt and session models; the agent loop; context assembly; the tool table; what the agent sees; gates; retry policy; workflow mode; a complete run |
| 4 | `04-FAST.md` | Latency numbers; response tiers; the scheduler; progressive playback; `warm()` prefetch; reuse; parallelism; cancellation; choices evaluated against the continuous-reel workload |
| 5 | `05-PROVIDERS-AND-ENGINES.md` | Ports and capability snapshots; the plan compiler; adapters; the ffmpeg engine; why not Remotion or Diffusion Studio as the engine; provider policy |
| 6 | `06-SDK-CLI-KNOWSCROLL.md` | Packages; the SDK with code; the event union; server mode; the CLI; exactly how KnowScroll consumes it (brief mapping, gates, result mapping, the feed loop, job kinds, privacy) |
| 7 | `07-BUILD.md` | The hard problems with falsifiers; 22 open questions with leanings; a proposed order of work; sequencing against KnowScroll |

## Research (evidence; cite from the numbered docs)

| Document | Contents |
|---|---|
| `research/01-agent-harnesses.md` | Codex, OpenCode, prime-agent, pi, Claude Agent SDK, and the harness-engineering literature: loops, state, context, tools, permissions, SDK surfaces; what transfers to video |
| `research/02-video-representations-and-editors.md` | Diffusion Studio (engine and the 2026 agent editor), agentic-video-editor, OpenTimelineIO, Remotion/Revideo, ffmpeg as an engine, MLT, NLE formats, JSON render APIs, Timeline Studio and other 2025–26 agent editors; the document an agent should edit; engine ranking |
| `research/03-agentic-video-generation-continuity-eval.md` | Multi-agent video generation systems, continuity techniques, real-time and streaming models, evaluation and judges, provider API lifecycles, open-source repos; the latency reality |
| `research/00-synthesis.md` | What the three research passes changed in the design, and the decisions each piece of evidence supports |

## Where each topic you asked for lives

| Topic | Document |
|---|---|
| core idea and product definition | 01 |
| first-principles analysis | 01 §2, §7; research/01 §B |
| research findings; existing systems and lessons | research/01–03; 00-TALK §C.7, §E; 02 §8.1 |
| architecture and major components | 03 §1 |
| SDK/API design | 06 §1–§3 |
| how KnowScroll consumes the SDK | 06 §5 |
| model/provider abstraction | 05 |
| LLM orchestration | 03 §4, §9 |
| video representation / editing layer | 02 |
| state and persistence | 02 §1, §8; 03 §2–§3 |
| tools/interfaces available to the agent | 03 §4.2, §5 |
| generation/editing loop | 03 §4, §8, §10 |
| evaluation and self-review | 03 §6 |
| retry/revision model | 02 §6–§7; 03 §7 |
| project/history model | 02 §8; 03 §3.3 |
| latency and performance architecture | 04 |
| concurrency / prefetch / cancellation | 04 §4–§9 |
| extensibility | 05 §1, §3; 06 §1 |
| CLI / developer interaction model | 06 §4; 03 §10 |
| important technical challenges | 07 §1 |
| open architectural questions | 07 §2; 00-TALK §F |
| implementation phases | 07 §3 (proposal) |

## Vocabulary

| Word | Meaning |
|---|---|
| **Cut** | the immutable, content-addressed JSON document describing a video project at one version |
| **op** | a typed change to a Cut; applied in batches that create versions |
| **shot** | a unit of generation: brief, references, anchors, takes |
| **take** | one generated candidate for a shot, with its job, receipt and verdict |
| **anchor** | explicit continuity state handed from one shot to the next (chosen frame, identity refs, camera, audio boundary) |
| **job** | an async unit of work with priority, deadline, budget, lease, fence and receipt |
| **gate** | an evaluation that returns a verdict with evidence and coverage |
| **session** | one agent run against a project; resumable; forkable |
| **workflow** | a deterministic job DAG with structured model calls at fixed points |
| **tier** | what the runtime can promise: T0 cache, T1 edit-only, T2 fast generation, T3 quality |
| **warm** | speculative preparation under a budget pool |
