---
status: proposed
authority: project-definition
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. No implementation, no paid generation authorized by this document.
---

# What it is: an agentic harness for video

> Working name: **Cutroom** — the room where a film is cut. The name is a placeholder; see the talk doc, question 1.

## 1. One sentence

Cutroom is a persistent runtime that lets a language model (or a plain program) **inspect, plan, generate, edit, evaluate and re-render a video project through typed operations**, the way Claude Code lets a model inspect, edit, run and test a codebase.

The video models underneath (MiniMax H3 today; anything with a queue API tomorrow) are to Cutroom what the LLM API is to a coding harness: a raw, slow, expensive, non-deterministic capability that only becomes useful once something durable is wrapped around it.

## 2. What a harness is, from first principles

A model call is stateless. It sees a prompt and returns tokens. Everything a coding harness adds is machinery that makes a sequence of stateless calls behave like a colleague working on a project:

| Mechanism | What it does in Claude Code / Codex / OpenCode | What it must do in Cutroom |
|---|---|---|
| **A world to act on** | the file system and the git repo | a typed, versioned video document (the **Cut**) plus a content-addressed asset store |
| **A way to see the world** | `ls`, `cat`, `grep`, LSP diagnostics | a compact text view of the Cut, frame extraction, probe metadata, transcripts, blind visual descriptions |
| **A way to change the world precisely** | `edit`, `write`, `bash` | typed edit **ops** (insert, replace, trim, split, retime, caption, mix) that produce a new Cut version; never "regenerate everything" |
| **Slow, expensive effects behind a boundary** | subprocesses with timeouts, sandboxes | **jobs**: generation, analysis and render calls with budgets, priorities, deadlines, cancellation and receipts |
| **Ground truth** | the compiler, the test suite, the type checker | there is none. Cutroom substitutes **gates**: deterministic media checks, a blind witness, brief-compliance reconciliation, continuity checks. Weaker than a compiler; still the only honest "test suite" for pictures |
| **Context assembly** | system prompt + instructions file + tool results + compaction | system prompt + project instructions (`CUTROOM.md`) + the current Cut view + budget + verdicts + selected frames; the Cut view is re-rendered from state each turn, never remembered from history |
| **Persistence and resume** | JSONL transcripts, rollouts, session trees | an event log per project and per session; sessions resume after a crash mid-generation; Cut versions form a lineage like git commits |
| **Permissions** | "may I run this command?" | "may I spend this?" Cost is the permission surface. Every generate call carries an estimate before it runs |
| **An SDK boundary** | app-server, `codex exec --json`, `opencode serve`, Agent SDK `query()` | an in-process TypeScript SDK, a server mode with an event stream, a CLI, and an MCP surface so other agents can drive it |

A harness, then, is not "an agent". It is the runtime an agent needs: a document, tools, jobs, gates, history and a boundary. The agent loop is one client of that runtime. A deterministic pipeline is another. A human at a terminal is a third.

This distinction is the most important design decision in the whole project, and it is why KnowScroll can use Cutroom both as a schema-shaped pipeline (its existing D-005 shape) **and** as an open-ended editor for "fix shot three".

## 3. What Cutroom does

A user or a program can say:

| Instruction | What Cutroom actually does |
|---|---|
| "create a 20-second video about X" | plans shots from the brief, generates keyframes and clips through the configured provider, narrates, captions, gates every take, assembles, renders progressively |
| "take this existing video and extend it" | imports the footage as an asset, chooses a continuation anchor (not blindly the last frame), generates the next shot conditioned on it, appends, renders only the new segment |
| "replace this section" | identifies the clips in the range, creates a shot with a brief derived from the instruction, generates takes, gates them, swaps the clip, re-renders only the affected segment and its transitions |
| "generate a better version of this shot" | adds takes to the existing shot with the same brief and anchors, compares takes against the brief, selects the best accepted take, keeps the rejected ones in history |
| "insert a new clip here" | inserts an existing asset or a new shot at a timeline position, retimes neighbours if asked, updates captions, re-renders the touched segments |
| "change the pacing" | an edit-only operation: trims, retimes, reorders, adjusts transition durations, no generation at all, seconds not minutes |
| "edit this sequence" | opens an interactive session with the Cut view in context; the model proposes ops, shows a diff and a cost estimate, applies on approval |
| "regenerate only this part" | the shot-level regenerate with dependency tracking: any later shot that consumed this shot's continuity anchor is flagged suspect and repaired only if a gate fails |
| "make the entire video more cinematic" | changes the project's style contract, then decides shot by shot whether the change is an edit (grade, pacing, transitions, music) or a regeneration, estimates, and asks before spending |

Every one of these is expressed as **ops on the Cut** plus **jobs** with receipts. Nothing changes a video outside that path.

## 4. What Cutroom is not

- **Not a video model.** It calls them. It has no opinion about diffusion.
- **Not a prompt wrapper.** A single "prompt → mp4" call is one job kind inside it, not the product.
- **Not a non-linear editor UI.** It may later feed one (a browser timeline is a natural client of the SDK), but the first surfaces are a CLI and an SDK.
- **Not KnowScroll.** It knows nothing about truth states, worlds, Relics, or a person. KnowScroll attaches those meanings through gate plugins, labels and the brief; Cutroom carries them as opaque metadata.
- **Not a "society of director agents."** The research (see `research/03-*`) shows role-named agents mostly rename pipeline stages. Cutroom has stages and artifacts; a language model is used where judgment is needed, and code is used where it is not.
- **Not an offline batch renderer.** Latency is a first-class concern (see `04-FAST.md`). The runtime can promise time-to-playable for edit-only and cached paths and must report honestly when fresh generation cannot meet a deadline.

## 5. Who uses it

| Consumer | Mode | What they touch |
|---|---|---|
| **KnowScroll worker** | headless SDK, in-process | briefs → projects; `warm()` speculative generation; `cancel()` on swipe; `playable` events; custom gates; receipts into its own ledger |
| **A developer at a terminal** | CLI, interactive session | natural-language instructions, diffs, cost prompts, `log`/`diff`/`checkout`, preview renders |
| **Another agent (Claude Code, Codex)** | MCP server | the same tools the internal agent has, exposed as MCP tools |
| **A future UI** | server mode, event stream | timeline view driven by Cut versions and events |

## 6. The defining constraints

1. **Everything is a version.** A Cut is immutable. Ops create new versions. History is complete and diffable.
2. **Every effect has a receipt.** Provider calls, renders, model calls: inputs hash, outputs hash, cost, timing, ids. Redacted at the boundary (KnowScroll D-022 applies here too).
3. **Estimate before spend.** No generate job runs without a cost estimate checked against a budget policy.
4. **Targeted, not total.** A change re-renders the smallest segment set that can produce a correct output. Regeneration is scoped to a shot and its dependency closure.
5. **Gates, not vibes.** A take is accepted by a verdict with evidence, never by the provider returning 200.
6. **Playable before complete.** Renders emit segments as they finish. A consumer can start playback at the first accepted segment.
7. **Provider-agnostic, capability-aware.** Every provider declares what it can do (durations, conditioning, references, extension, streaming, cancel, seed) and the plan compiler adapts to it.
8. **Cancellable and fenced.** Abandoned work stops as early as the provider allows; late results are quarantined and accounted for but never attach to newer state.

## 7. The analogy, and where it breaks

Where the coding-harness analogy transfers directly: session/turn loop, tool registry, context compilation, persistence and resume, an instructions file, event-stream SDK, headless mode, compaction, forking.

Where it breaks, and what Cutroom does instead:

| Coding harness assumption | Reality in video | Cutroom answer |
|---|---|---|
| tools return in milliseconds | a generate call takes 3 s to 6 min | tools submit **jobs**; a turn can durably suspend on `jobs.wait` and resume in a new process |
| tools are free | a take costs $0.20–$1.20 | budget reservation, estimate-first tools, spend approval as the permission model |
| the compiler and tests decide correctness | no oracle exists for "is this the right picture" | brief acceptance checks + gate ladder; verdicts carry evidence and known coverage limits |
| state is text, diffs are lines | state is binary media | the **Cut** is text (JSON) and diffable; media is content-addressed and referenced by hash |
| one working tree | many candidate takes per shot, several alternative cuts | takes are first-class; Cut lineage branches like git |
| edits are cheap to re-run | re-rendering a whole video is slow | segment render cache keyed by content; concat without re-encode when parameters match |
| latency is a UX nicety | KnowScroll needs the next reel before the viewer arrives | deadline-aware scheduler, prefetch API, speculative budget, progressive manifests |

## 8. Relationship to the earlier KnowScroll video doc

`../2026-09-08-VIDEO-ORCHESTRATION.md` designed a *production system with an editorial process* for KnowScroll. Most of it survives here, generalized:

| Sept 8 concept | Cutroom concept |
|---|---|
| EncounterBrief → EncounterArtifact | ProjectBrief → RenderResult; KnowScroll wraps them (see `06-SDK-CLI-KNOWSCROLL.md`) |
| editorial / production / publication loops | plan → produce → gate; publication stays in KnowScroll |
| beat plan, storyboard, scene bible | shots with briefs, keyframes, the project style contract and `CUTROOM.md` |
| continuation anchor + dependency graph | anchors on shots + dependency closure repair |
| attempt intent, submission_unknown, fencing | job lifecycle in the scheduler |
| Visual Witness | a built-in gate (`witness`) |
| Encounter Reconciler | split: brief-compliance reconciler is built-in; epistemic reconciler is a KnowScroll gate plugin |
| speculative tiers 0/1/2 | `warm()` with a speculation budget and expiry |
| $3 per reel, 2 retries per shot | budget policy objects, configurable per project and per job |

What is new: the Cut as the central editable document; ops and diffs; takes; segment-level render invalidation; progressive playability; the agent/workflow split; the SDK, server, CLI and MCP surfaces; the scheduler as a first-class component.

## 9. Read next

- `02-THE-CUT.md` — the document the agent edits.
- `03-HOW-IT-WORKS.md` — what runs, what calls what, what the agent sees.
- `04-FAST.md` — the latency architecture for continuous reels.
- `05-PROVIDERS-AND-ENGINES.md` — how models and editing engines plug in.
- `06-SDK-CLI-KNOWSCROLL.md` — the SDK and how KnowScroll consumes it.
- `07-BUILD.md` — challenges, open questions, phases.
- `00-TALK.md` — the discussion: pushbacks, new ideas, reaction questions.
