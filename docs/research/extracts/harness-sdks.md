---
status: current
authority: research
note: distilled from docs/research/harness-sdks.md on 2026-09-03. Ends with the contradictions against PROMPT_SESSION_00.md and the list of facts that must be verified live.
---

# harness-sdks.md — orchestration-layer decision, extracted

Source: `/Users/comreton/Documents/ChatGPT/Knowscroll/docs/research/harness-sdks.md`, 237 lines, dated **2026-09-03**.
Title: "Agent-harness SDKs for an embedded Node background worker (content/video pipeline)".
Scope as stated: "pick a library to embed in a TypeScript/Node worker (job-queue driven, never in a request path) that runs: research topic (LLM) -> shot list -> fal.ai MiniMax H3 video generation -> ffmpeg assembly -> LLM judge -> retry."
Legend used throughout the doc: **INFERRED** = "my reading, not stated in a source". **UNVERIFIED** = "could not confirm from a primary source".

---

## 1. Section 7 — the comparison table, in full

Criteria are lettered (a)–(h). Columns: pi (`@earendil-works/*`), prime-agent, OpenCode SDK, Claude Agent SDK, Codex SDK, Vercel AI SDK. There are **no numeric scores** — the doc uses prose cells with bolded winners.

**(a) In-process library, no CLI spawn**
- pi: **Yes** (pi-agent-core / coding-agent SDK)
- prime-agent: Yes in principle, but needs a Python kernel process; **no npm package**
- OpenCode: **No** — HTTP client; spawns `opencode serve` (Bun binary)
- Claude Agent SDK: No — spawns bundled Claude Code binary per query (library API, in-process tool handlers)
- Codex SDK: No — spawns `codex` CLI
- Vercel AI SDK: **Yes**

**(b) Custom tool API**
- pi: `defineTool` + TypeBox; streaming updates, abort signal, parallel/sequential, before/after hooks, `terminate`
- prime-agent: same as pi (older surface); plus Python skills
- OpenCode: File/plugin tools run inside OpenCode's process, zod via `tool.schema`; not injectable from your worker
- Claude Agent SDK: `tool()` + zod + `createSdkMcpServer` in-process; images/structuredContent; must allowlist `mcp__x__y`
- Codex SDK: MCP servers only (separate process)
- Vercel AI SDK: `tool()` + zod, `execute`, `needsApproval`, `activeTools`

**(c) MiniMax M3**
- pi: **Built-in provider** + models.json for either wire, compat flags for Anthropic-compatible proxies
- prime-agent: same mechanism (INFERRED)
- OpenCode: Built-in provider; custom via `@ai-sdk/openai-compatible`/`@ai-sdk/anthropic` + baseURL
- Claude Agent SDK: Only via `ANTHROPIC_BASE_URL` env hack; 200K ctx reported; ToS UNVERIFIED
- Codex SDK: Custom provider `wire_api="responses"` + API key (works per owner test); loses ChatGPT auth
- Vercel AI SDK: `createOpenAICompatible` / `createAnthropic` with baseURL

**(d) Sessions + audit log**
- pi: JSONL tree sessions, fork/branch/import, full typed event stream, JSON/RPC modes with usage+cost
- prime-agent: same + daemon-backed background sessions
- OpenCode: Server-side sessions, list/messages API, SSE; storage location UNVERIFIED
- Claude Agent SDK: `~/.claude/projects/*.jsonl`, resume/fork/continue, `sessionStore` adapter, hooks, `maxBudgetUsd`
- Codex SDK: `~/.codex/sessions`, `resumeThread`, JSONL events with usage, `--ephemeral`
- Vercel AI SDK: None — persist `steps`/`messages` yourself (natural in a job queue)

**(e) Cost with owner's plans**
- pi: MiniMax coding plan (allowed: custom base URL + key). Claude Max **not** allowed via pi OAuth
- prime-agent: MiniMax plan; Max via impersonation = **banned/ban risk**
- OpenCode: MiniMax plan; Max prohibited (docs say so)
- Claude Agent SDK: **Max plan covers it today** (Jun-15 pause) — volatile; MiniMax only via hack
- Codex SDK: ChatGPT plan usable only with OpenAI models; MiniMax works as a custom provider with the coding-plan key (no ChatGPT auth)
- Vercel AI SDK: MiniMax coding plan; Claude only via API key (pay-per-token)

**(f) License**
- pi: MIT · prime-agent: MIT (dual copyright) · OpenCode: MIT · Claude Agent SDK: **Anthropic Commercial ToS** (proprietary) · Codex SDK: Apache-2.0 · Vercel AI SDK: Apache-2.0

**(g) Maintenance risk**
- pi: Low abandonment / medium churn (renames); 100.9k stars, daily commits, releases ~2/wk
- prime-agent: Medium-high for embedding: diverged fork, no npm, older API; active (4 releases in 2 wks), 19.7k stars
- OpenCode: Low (203k stars, company-backed, continuous releases); SDK shape follows the server API
- Claude Agent SDK: Low abandonment (Anthropic); **high policy/terms volatility**; welded to CLI version
- Codex SDK: Low (OpenAI, Apache-2.0)
- Vercel AI SDK: Low (Vercel, 26.5k stars); yearly major bumps with codemods

**(h) Fit for deterministic pipeline + LLM judgment**
- pi: Good for open-ended sub-steps; needs `noTools:"builtin"` + `systemPromptOverride`; structured output via strict tool (INFERRED)
- prime-agent: Poor (Python kernel, autonomy features you don't need)
- OpenCode: Poor (sidecar, out-of-process tools)
- Claude Agent SDK: Good if you want Claude driving a step on Max; strip built-ins; `outputFormat` + `maxBudgetUsd`
- Codex SDK: Poor (git/sandbox model, MCP-only tools)
- Vercel AI SDK: **Best** — explicit control flow, `Output.object`, evaluator-optimizer pattern

---

## 2. Section 8 — the recommendation, in full

### Primary: "Vercel AI SDK v7 as the LLM layer; your job queue as the harness"

Four numbered reasons, reproduced in substance:

1. "The pipeline is a state machine (research -> shot list -> generate N clips -> assemble -> judge -> retry). Durability, retries, resume and the audit log belong to the queue (BullMQ/pg-boss/whatever you already run), one job per stage, one DB row per LLM step. Every 'agent harness' above re-implements exactly this (sessions, compaction, retries) for an *interactive coding* context you do not have."
2. "Every LLM touchpoint is either one schema-shaped call (`generateText` + `Output.object`: shot list, judge verdict with per-shot scores and a regenerate list) or a tiny bounded tool loop (research: `ToolLoopAgent` with `fetch_page`/`search` tools and `isStepCount(8)`). The AI SDK's evaluator-optimizer pattern is the judge/retry loop."
3. "Cost: MiniMax-M3 on the coding plan through `createOpenAICompatible` (or `createAnthropic` with the `/anthropic/v1` baseURL) — explicitly allowed by MiniMax's plan docs. M3 is the vision model, so the judge can look at ffmpeg-extracted frames; the Anthropic-compatible endpoint even accepts MP4 input on M3 (worth testing before extracting frames)."
4. "Apache-2.0, in-process, no subprocess, no Python, no sidecar; you already carry `ai` in the Vercel-heavy stack noted in your skills."

**The sketch, verbatim:**

```ts
const minimax = createOpenAICompatible({ name:'minimax', baseURL:'https://api.minimax.io/v1', apiKey: MINIMAX_KEY, includeUsage:true });
const m3 = minimax('MiniMax-M3');
// stage: shot list
const { output: shots } = await generateText({ model: m3, output: Output.object({ schema: ShotListSchema }), prompt: research.summary });
// stage: judge (evaluator)
const { output: verdict } = await generateText({ model: m3, output: Output.object({ schema: VerdictSchema }),
  messages: [{ role:'user', content:[{ type:'text', text: rubric }, ...frames.map(f => ({ type:'image', image: f }))] }] });
if (!verdict.pass && attempt < 3) enqueue('generate', { shots: verdict.regenerate, attempt: attempt+1 });
```

Followed verbatim by: "Persist `result.steps`, `result.response.messages`, `result.usage` per stage; that is your audit trail."

### Fallback: pi

Verbatim heading: "**Fallback: pi (`@earendil-works/pi-agent-core`, escalate to `pi-coding-agent` SDK)**".

The exact switch condition: "Use when a step turns out to be genuinely open-ended (e.g. 'figure out why this ffmpeg concat produced a black clip and fix the filtergraph', or research that needs a scratchpad and many tool calls)." Rationale: "pi is MIT, in-process, has MiniMax built in, gives streaming tool updates + abort + before/after hooks, and writes JSONL session trees you can attach to the job record."

Required config when adopting it: "Use `noTools: "builtin"`, `systemPromptOverride`, `SessionManager.create(jobDir)`, `PI_OFFLINE=1`, `SettingsManager.inMemory({ compaction:{enabled:false}, retry:{maxRetries:5} })`. Structured output = terminal strict-schema tool with `terminate: true`. Pin the version; expect renames between minors."

### Special case: Claude on the Max plan for one judgment step

Verbatim condition and config: "If MiniMax's judgments prove weak, wrap a single `query()` from `@anthropic-ai/claude-agent-sdk` with `tools: []`, `settingSources: []`, your in-process `createSdkMcpServer` tools, `outputFormat` json_schema, `persistSession: false`, `maxTurns`, `maxBudgetUsd`, and **no `ANTHROPIC_API_KEY` in `env`** so it draws from Max. Treat it as a subprocess call with a proprietary license and a policy that has changed four times this year; keep the AI SDK + Claude API-key path as the switch-over."

### Rejected (verbatim, three bullets)

- "**OpenCode**: excellent product, wrong topology (sidecar + tools living in its process)."
- "**Codex SDK**: MCP-only tools, git/sandbox assumptions, ChatGPT auth locked to OpenAI models."
- "**prime-agent**: no npm distribution, Python kernel + daemon, diverged from pi on an older API, and its Claude Code impersonation is a liability for your Max account."

Note: the Claude Agent SDK is **not** in the Rejected list. It is the "Special case" above.

### Verify before building (cheap, ~30 min) — verbatim list

1. "`createAnthropic({ baseURL:'https://api.minimax.io/anthropic/v1' })` vs OpenAI-compatible: one curl each, then one `generateText` with a tool - closes the 'multi-turn tool loop through an SDK' gap in your 2026-07-31 notes."
2. "M3 MP4 input on the Anthropic wire (judge on the actual clip instead of frames)."
3. "Agent SDK subprocess on the worker host: confirm it picks up the Max login with `ANTHROPIC_API_KEY` unset, and that `settingSources: []` keeps your `~/.claude` hooks/MCP out of the worker."

---

## 3. Vercel AI SDK v7 specifics (doc §6)

**Identity.** Package `ai` at **7.0.90 (2026-09-02)**, **Apache-2.0**. Repo `vercel/ai`, 26,548 stars, pushed daily. Provider packages named: `@ai-sdk/openai-compatible`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, "etc."

**Loop control** (source: docs/agents/loop-control, v7):
- Signature surface: `generateText({ model, tools, stopWhen, prepareStep, onStepFinish, activeTools, toolChoice })`.
- "loop continues until a non-tool finish, a tool without `execute`, a tool needing approval, or a stop condition; **default safety limit 20 steps**."
- Built-in stop conditions: `isStepCount(n)`, `hasToolCall(name)`, `isLoopFinished()`, custom `({steps}) => boolean`.
- Naming caveat verbatim: "(older releases named this `stepCountIs`; use whatever your pinned version exports)."
- `prepareStep` "can swap model, settings, `activeTools`, `toolChoice`, and prune messages per step."
- Agent class: `new ToolLoopAgent({ model, tools, stopWhen, prepareStep }).generate({ prompt })`.
- Forced-termination pattern: "`toolChoice: 'required'` + an execute-less `done` tool."

**Structured output.** "`Output.object({ schema })` on `generateText` (used throughout the workflows page) - shot lists and judge verdicts as typed objects." In the sketch it is passed as the `output:` option and read back as `result.output`.

**Workflow patterns** (docs/agents/workflows): "Sequential chains with quality gates, routing, parallel (`Promise.all`), orchestrator-worker, **evaluator-optimizer**". The evaluator-optimizer is quoted from the docs as: "dedicated evaluation steps assess intermediate results using structured schemas, then trigger regeneration loops ... max iterations prevent infinite loops" — the doc adds "this is the judge/retry step verbatim". Also quoted guidance: "Agents are flexible and powerful, but non-deterministic. When you need reliable, repeatable outcomes with explicit control flow, use core functions with structured workflow patterns."

**Note on `maxIterations`:** the doc contains no AI SDK parameter named `maxIterations`. The only mention of max iterations is inside the quoted docs sentence about the evaluator-optimizer pattern. The concrete bounding mechanisms the doc names are `stopWhen` + `isStepCount(n)` for the tool loop, and application-level `attempt < 3` re-enqueue in the sketch.

**Persistence / audit.** Verbatim: "None built in - keep `result.steps`, `result.response.messages`, `usage` yourself (which, in a job-queue worker, is the right place: one DB row per step). Durable-execution add-ons (Workflow DevKit) exist but were not evaluated." The doc does not enumerate the fields inside `steps` / `response.messages` / `usage` beyond this; `includeUsage:true` on the provider is what surfaces usage.

**Tool API** (from the comparison row (b)): `tool()` + zod, with `execute`, `needsApproval`, `activeTools`.

**Fit verdict.** "Exactly the shape of this pipeline: deterministic steps in code, LLM calls with schemas in between, small tool loops where needed."

---

## 4. `createOpenAICompatible` / `createAnthropic` for MiniMax

Verbatim from §6 "Providers for MiniMax":

> `createOpenAICompatible({ name:'minimax', baseURL:'https://api.minimax.io/v1', apiKey, includeUsage:true })('MiniMax-M3')` - tool calling supported. `createAnthropic({ baseURL, apiKey|authToken, headers })` for the Anthropic wire; default baseURL is `https://api.anthropic.com/v1` and the provider appends `/messages`, so for MiniMax it should be `https://api.minimax.io/anthropic/v1` (INFERRED from the URL structure and the owner's Hermes 404 lesson; verify with one curl). Anthropic provider supports tools, `generateObject`/`Output` modes (`outputFormat`, `jsonTool`, `auto`), adaptive thinking, image input.

**Base URL candidates (from §0.1, MiniMax's own docs):**
- OpenAI-compatible wire: `https://api.minimax.io/v1`
- Anthropic-compatible wire: `https://api.minimax.io/anthropic` (raw endpoint as MiniMax documents it) — but for the AI SDK's `createAnthropic`, `https://api.minimax.io/anthropic/v1` because the provider appends `/messages`.
- Quota endpoint used by the owner's `orc quota`: `https://api.minimax.io/v1/token_plan/remains`.

**Model ids named in the doc.** MiniMax's Anthropic-compatible API doc lists: `MiniMax-M3` (1M ctx), `M2.7`, `M2.7-highspeed`, `M2.5`, `M2.5-highspeed`, `M2.1`, `M2.1-highspeed`, `M2`. The doc writes the full model string only as `MiniMax-M3` (used in the sketch and in `getModel("minimax", "MiniMax-M3")`); the others appear in that shorthand list. The founding prompt uses `MiniMax-M2.7` and `MiniMax-M2.7-highspeed` as full ids.

**Capabilities / quirks on the MiniMax wire:**
- tools / tool_result on all models.
- **image + video input on M3 only** (JPEG/PNG/GIF/WEBP; MP4/AVI/MOV/MKV) — "relevant for the judge step".
- thinking `adaptive`/`disabled` on M3.
- Ignored params on the Anthropic-compatible endpoint: `top_k`, `stop_sequences`, `mcp_servers`, `context_management`, `container`.
- Known issue (GitHub MiniMax-M2.7 #46): "the `/anthropic` endpoint reports a 200K context to Claude Code instead of 1M (autocompact at ~167K)."
- Plan legality: MiniMax "Token Plan > Other Tools" page says the plan works with "Tools that accept a custom Base URL + API Key" and lists Claude Code, OpenCode, Cursor, LangChain (direct SDK usage). "No language restricting the plan to coding tools."
- Owner's own 2026-07-31 measurements: `/v1/responses` returns a real Responses-API shape, vision via `input_image`, function calling works. **Not yet verified: a multi-turn tool loop end-to-end through an SDK.**

**Auth header quirks.** The doc names no special MiniMax auth header. For the AI SDK Anthropic provider it names `apiKey|authToken|headers` as the config surface. For the Claude Code / Agent SDK route it names `ANTHROPIC_BASE_URL` plus `ANTHROPIC_API_KEY`/`ANTHROPIC_AUTH_TOKEN`, and the documented behavior that "`ANTHROPIC_API_KEY` ... When set, this key is used instead of your Claude Pro, Max ... subscription even if you are logged in. In non-interactive mode (-p), the key is always used when present." Separate env keys exist in pi-ai: `MINIMAX_API_KEY` and a separate `MINIMAX_CN_API_KEY`.

---

## 5. pi agent-core and the pi packages (doc §1)

**Repo/identity.** `github.com/badlogic/pi-mono` now 301-redirects to `github.com/earendil-works/pi`. 100,943 stars, 12,552 forks, 170 open issues, created 2025-08-09, pushed 2026-09-02, 5,846 commits, **MIT** (LICENSE: Mario Zechner). Releases v0.84.0 (08-06) … v0.84.4 (08-28); commits daily. Top contributors: badlogic 3,540, mitsuhiko 556.

**npm packages — "all MIT, all 0.84.4, published 2026-08-28":**
- `@earendil-works/pi-coding-agent` — CLI + SDK (`createAgentSession`, `SessionManager`, run modes). **Node >= 22.19.**
- `@earendil-works/pi-agent-core` — "`Agent` class, tool loop, events, steering queues. Depends only on pi-ai + typebox."
- `@earendil-works/pi-ai` — unified multi-provider LLM API (`Models`, `stream`/`complete`, TypeBox tools, custom providers).
- Also `pi-tui`, `pi-telemetry`, `pi-client`, `pi-protocol`, `pi-session-backend-sqlite-node`.
- "The old `@mariozechner/pi-*` scope is frozen at 0.73.1 (2026-05-07) - do not use it."

**Embedding in-process — verbatim sample from packages/coding-agent/docs/sdk.md:**

```ts
import { createAgentSession, ModelRuntime, SessionManager, DefaultResourceLoader, defineTool } from "@earendil-works/pi-coding-agent";
const modelRuntime = await ModelRuntime.create({ authPath, modelsPath });   // or { credentials: new InMemoryCredentialStore() }
await modelRuntime.setRuntimeApiKey("minimax", process.env.MINIMAX_API_KEY!);
const loader = new DefaultResourceLoader({ systemPromptOverride: () => "..." }); await loader.reload();
const { session } = await createAgentSession({
  model: modelRuntime.getModel("minimax", "MiniMax-M3"), thinkingLevel: "off",
  modelRuntime, resourceLoader: loader,
  noTools: "builtin", customTools: [myTool],            // drop read/bash/edit/write
  sessionManager: SessionManager.create("/var/app/jobs/123"),   // or .inMemory()
  settingsManager: SettingsManager.inMemory({ compaction: { enabled: false }, retry: { enabled: true, maxRetries: 5 } }),
});
session.subscribe(ev => { /* agent_start|turn_start|message_update|tool_execution_start|update|end|turn_end|agent_end|auto_retry_*|compaction_* */ });
await session.prompt("..."); // resolves after the full run incl. retries
```

Also: "`AgentSession` also has `steer()`, `followUp()`, `abort()`, `compact()`, `setModel()`, `agent.state` (messages/tools mutable), `agent.waitForIdle()`. `createAgentSessionRuntime()` adds `newSession()/switchSession()/fork()/importFromJsonl()`. Lower level: `new Agent({ initialState:{systemPrompt, model, tools}, streamFn: models.streamSimple })` from pi-agent-core, or raw `agentLoop()`."

**Custom tools.** `defineTool({ name, label, description, parameters: Type.Object(...), execute: async (toolCallId, params, signal, onUpdate) => ({ content: [{type:"text"|"image",...}], details, terminate? }) })`. "Errors: throw -> reported to the LLM as `isError`." Streaming partial results via `onUpdate`. Per-tool `executionMode: "parallel"|"sequential"`; global `toolExecution`. `beforeToolCall`/`afterToolCall` hooks can block/override and set `terminate: true` to stop the follow-up LLM call. **TypeBox schemas (not zod).** Extensions can `pi.registerTool()`.

**MiniMax provider.** "MiniMax is a **built-in provider** in pi-ai (`MINIMAX_API_KEY`, separate `MINIMAX_CN_API_KEY`), so `getModel("minimax","MiniMax-M3")` works with no config (owner already defaults to it in `~/.pi/agent/settings.json`)." Custom endpoints via `models.json` (path overridable with `modelsPath`): provider `{ baseUrl, api: "openai-completions"|"openai-responses"|"anthropic-messages"|"google-generative-ai", apiKey: "$ENV" | "!cmd" | literal, headers, models:[...], compat:{...} }`. `anthropic-messages` compat flags — `supportsEagerToolInputStreaming`, `forceAdaptiveThinking`, `allowEmptySignature`, `supportsStrictTools` — "exist precisely for Anthropic-compatible proxies like MiniMax's." Programmatic alternative: pi-ai `createProvider()` with `Model<'openai-completions'>` objects carrying `baseUrl`. **`PI_OFFLINE` disables catalog network refresh (owner's gotcha: startup net check can hang - always set it in a worker).**

**JSONL session tree format.** "JSONL **tree** sessions (`id`/`parentId`, **format v3**) at `~/.pi/agent/sessions/--<cwd>--/<ts>_<uuid>.jsonl` or wherever `SessionManager.create(cwd)`/`open(path)` points; `continueRecent`, `list`, `listAll`, `branch`, `fork`, `createBranchedSession`, `importFromJsonl`; SQLite backend package available. Every event above is available in-process; `pi --mode json` emits the same event stream as JSONL; RPC mode `agent_end` carries exact usage+cost (owner's orc tool stores it)."

**Structured output in pi.** "Not a first-class SDK feature (sdk.md has no JSON-schema output option). pi-ai supports provider-side strict JSON-schema **tool** constrained sampling (`constrainedSampling: { type:'json_schema', strict:'prefer'|'require' }`; custom Anthropic-compatible models must set `compat.supportsStrictTools`). INFERRED pattern: a terminal `submit_result` tool with a strict schema and `terminate: true` gives structured output."

**Deliberate omissions.** "By design none built in: 'No MCP', 'No sub-agents ... build your own with extensions', no permission system (runs as the launching user; containerize)."

**Risk.** "Low abandonment risk (100k stars, daily commits, company entity earendil-works). Medium API-churn risk: scope rename in May 2026, `ModelRegistry`->`ModelRuntime` refactor between the prime fork point and today, event names added/removed; pin versions."

**Subscription warning.** "pi-ai has OAuth providers and a `/login` flow; using a Claude Max OAuth token through pi is exactly what Anthropic banned in Feb 2026 ... Do not."

---

## 6. Rejected options — the doc's stated reasons

**prime-agent (Prime Intellect).** Repo `PrimeIntellect-ai/prime-agent`, created 2026-05-08, `fork: false`, no parent, but its first commit is pi-mono's first commit (`a74c5da`, 2025-08-09, Mario Zechner). 4,624 commits; badlogic top contributor at 3,071 vs 3,540 in pi (≈470 upstream commits unmerged, INFERRED). MIT dual copyright. 19,670 stars, 2,146 forks, 79 open issues; releases v0.8.0 (08-21), v0.8.1 (08-26), v0.9.0 and v0.9.1 (09-01). Node >= 22.8 **plus a Python runtime** (`prime-agent-runtime`, `PRIME_AGENT_KERNEL_PYTHON`). **"Package names on npm: none."** In-tree names are still `@earendil-works/pi-*` at 0.9.1 but those npm names resolve to pi 0.84.4; distribution is `curl -fsSL https://app.primeintellect.ai/prime-agent/install.sh | sh` (binary). "To embed prime-agent as a library you would have to vendor/build from git (INFERRED)." Single built-in tool `ipython` (persistent Python REPL kernel in a separate process) replacing read/bash/edit/write; daemon supervisor → session workers → Python kernels; older pi API (`AuthStorage.create()` + `ModelRegistry.create(authStorage)`, `tools: ["ipython"]`, `createIpythonToolDefinition(cwd)`, `agentDir ~/.prime/agent`, event `session_action_update` instead of `queue_update`). **Red flag quoted verbatim:** "commit 2026-09-02 'fix(ai): bump impersonated Claude Code version to 2.1.257 for Fable 5.x' - it spoofs Claude Code to route subscription OAuth, precisely the behaviour Anthropic bans and enforces (0.2). Using it with a Max login risks the account." Verdict: "Wrong shape for this job … Skip."

**OpenCode SDK.** `anomalyco/opencode`, 203,242 stars, 26,490 forks, 5,604 open issues, MIT, pushed 2026-09-02 (default branch `dev`). npm `@opencode-ai/sdk` 1.18.26 (2026-09-02; 11,421 published versions), `opencode-ai` 1.18.26 (CLI), `@opencode-ai/plugin` 1.18.26, all MIT. Server: `opencode serve [--port 4096] [--hostname 127.0.0.1] [--cors]`; `OPENCODE_SERVER_PASSWORD`/`USERNAME`; OpenAPI at `/doc`; endpoints `GET/POST /session`, `GET/DELETE /session/:id`, `POST /session/:id/message`, `POST /session/:id/prompt_async`, `POST /session/:id/abort`, `GET /session/:id/message`, `GET /global/event` (SSE), `GET /agent`, `GET /provider`, `GET|PATCH /config`, `GET /experimental/tool`. Programmatic: `createOpencode({ hostname, port, timeout, signal, config })` spawns the `opencode` binary from PATH via cross-spawn with `["serve", "--hostname=..", "--port=.."]`, passes `config` as `OPENCODE_CONFIG_CONTENT`, waits for stdout "opencode server listening"; or `createOpencodeClient({ baseUrl })`. Structured output **is** first-class: `client.session.prompt({ path:{id}, body:{ model:{providerID, modelID}, agent, parts:[{type:"text",text}], format:{ type:"json_schema", schema } } })`. MiniMax is a built-in provider. Docs quoted: "There are plugins that allow you to use your Claude Pro/Max models with OpenCode. Anthropic explicitly prohibits this." **Rejection reason:** "excellent product, wrong topology (sidecar + tools living in its process)" — expanded in §3: "you would run a sidecar process, write your fal.ai/ffmpeg tools as files loaded by *its* runtime (losing access to your worker's DB/queue objects), and hold state in two places."

**Codex SDK.** `openai/codex` 120,954 stars, 14,917 open issues, Apache-2.0. npm `@openai/codex-sdk` 0.152.1 (2026-09-02, 865 versions), Apache-2.0, Node >= 18. Quoted: "The TypeScript SDK wraps the `codex` CLI from `@openai/codex`. It spawns the CLI and exchanges JSONL events over stdin/stdout." API: `new Codex({ apiKey?, baseUrl?, env?, config?, configOverrides? })`; `codex.startThread({ workingDirectory, skipGitRepoCheck })` / `codex.resumeThread(id)` (threads in `~/.codex/sessions`); `thread.run(prompt, { outputSchema })` → `{ finalResponse, items }`; `thread.runStreamed()` → `thread.started`, `turn.started`, `item.started/completed`, `turn.completed{usage}`, `turn.failed`; images via `{ type:'local_image', path }`. `codex exec` flags: `--json`, `--output-schema`, `-o`, `--sandbox read-only|workspace-write|danger-full-access`, `--ephemeral`, `--ignore-user-config`, `resume --last`; CI auth `CODEX_API_KEY`. MiniMax provider block: `base_url = "https://api.minimax.io/v1"`, `wire_api = "responses"` ("responses" is now the only supported `wire_api`). Quoted: "ChatGPT web login works exclusively with the built-in OpenAI provider". **Rejection reason:** "MCP-only tools, git/sandbox assumptions, ChatGPT auth locked to OpenAI models"; §5 adds "Skip unless an OpenAI model on a ChatGPT plan becomes a requirement."

**Claude Agent SDK.** `@anthropic-ai/claude-agent-sdk` 0.3.258 (2026-09-01, 285 versions); repo 1,725 stars, 199 open issues; **"License: not open source"** — "Use of this SDK is governed by Anthropic's Commercial Terms of Service" (npm field: "SEE LICENSE IN README.md"); Node 18+. Spawns the Claude Code CLI as a subprocess with per-platform native binaries as optional deps; SDK version tracks CLI version. `query({ prompt, options })` → `AsyncGenerator<SDKMessage>` with the full option list including `outputFormat: { type:'json_schema', schema }`, `maxTurns`, `maxBudgetUsd`, `settingSources`, `env`, `persistSession`, `hooks`, `agents`. In-process tools via `tool(name, description, zodShape, handler, { annotations, alwaysLoad })` + `createSdkMcpServer({ name, version, tools })`, allowlisted as `mcp__name__tool` / `mcp__name__*`. Transcripts at `~/.claude/projects/<encoded-cwd>/<session-id>.jsonl`. Anthropic's own pipeline advice quoted: "Don't rely on session resume. Capture the results you need ... as application state and pass them into a fresh session's prompt." **It is not in the Rejected list** — §8 keeps it as the "Special case" for one judgment step. Its named costs: "subprocess per query, proprietary terms, policy volatility, and a coding-agent system prompt/tool-set you must strip (`tools: []`, `settingSources: []`, custom `systemPrompt`)."

---

## 7. Structured-output reliability, retries, step budgeting — everything the doc says

- **AI SDK:** `Output.object({ schema })` on `generateText` is the mechanism. No retry-on-schema-mismatch feature is described anywhere in the doc. The only retry mechanism named for the AI SDK path is application-level: the sketch's `if (!verdict.pass && attempt < 3) enqueue('generate', { shots: verdict.regenerate, attempt: attempt+1 })`, plus §8 reason 1's "Durability, retries, resume and the audit log belong to the queue".
- **Step budgeting (AI SDK):** default safety limit **20 steps**; explicit bounding via `stopWhen` with `isStepCount(n)`; the recommendation uses `isStepCount(8)` for the research loop. Loop exit conditions listed: "a non-tool finish, a tool without `execute`, a tool needing approval, or a stop condition". Forced termination: `toolChoice: 'required'` + an execute-less `done` tool. Per-step control via `prepareStep` (swap model, settings, `activeTools`, `toolChoice`, prune messages).
- **pi:** retries are a settings block — `SettingsManager.inMemory({ compaction: { enabled: false }, retry: { enabled: true, maxRetries: 5 } })`, with `auto_retry_*` events on the stream; `session.prompt()` "resolves after the full run incl. retries". Structured output is not first-class; the mechanisms are provider-side strict JSON-schema tool constrained sampling `constrainedSampling: { type:'json_schema', strict:'prefer'|'require' }` (requires `compat.supportsStrictTools` on custom Anthropic-compatible models) and the INFERRED terminal `submit_result` tool with `terminate: true`.
- **Claude Agent SDK:** `outputFormat: { type:'json_schema', schema }`, `maxTurns`, `maxBudgetUsd`.
- **Codex:** `thread.run(prompt, { outputSchema })`, `codex exec --output-schema`.
- **OpenCode:** `format: { type:"json_schema", schema }` on the prompt body; agent-level `steps` in `opencode.json`.
- The doc calls the AI SDK's structured output + evaluator-optimizer "the best structured-output + hooks + budget controls of the bunch" only for the Claude Agent SDK; for the AI SDK it says the fit is "**Best** - explicit control flow, `Output.object`, evaluator-optimizer pattern".

---

## 8. Policy facts that shape the decision (doc §0.2, §0.3)

Timeline of the Claude Max / OAuth policy, all in 2026: **02-19/20** Anthropic clarified "Using OAuth tokens obtained through Claude Free, Pro, or Max accounts in any other product, tool, or service - including the Agent SDK - is not permitted." **04-04** server-side enforcement; third-party harnesses using a subscription OAuth token get a 400. **05-14** separate monthly programmatic-usage credit announced ($20 Pro / $100 Max 5x / $200 Max 20x, no rollover), effective June 15. **06-15 paused on the day** — support.claude.com: "For now, nothing has changed: Claude Agent SDK, `claude -p`, and third-party app usage still draw from your subscription's usage limits." Agent SDK docs still carry: "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK. Use the API key authentication methods." The doc's net INFERRED reading: your own Max login for your own pipeline is the documented behavior; shipping it to others is not allowed; any non-Anthropic harness (pi, OpenCode, prime-agent) using the Max OAuth token is prohibited and actively blocked; "Policy volatility is itself a risk: four changes in seven months."

`ANTHROPIC_BASE_URL` route (§0.3): official docs say "Override the API endpoint to route requests through a proxy or gateway. When set to a non-first-party host, MCP tool search is disabled by default ... Remote Control is disabled when this points at a host other than api.anthropic.com". The owner's `mm` zsh function already does this against `https://api.minimax.io/anthropic`. Agent SDK equivalent, INFERRED: `env: { ...process.env, ANTHROPIC_BASE_URL: 'https://api.minimax.io/anthropic', ANTHROPIC_API_KEY: <minimax key> }`. Verified practical caveats: 200K reported context, no `web_search` tool on MiniMax's endpoint, tool search disabled, SDK version welded to the bundled CLI version.


## Contradictions with PROMPT_SESSION_00.md

- PROMPT_SESSION_00.md D.3 says the Claude Agent SDK 'is proprietary-licensed and policy-volatile; it is not part of the product runtime.' The doc does NOT reject it: §8 keeps it as an explicit 'Special case' — 'If MiniMax's judgments prove weak, wrap a single query() from @anthropic-ai/claude-agent-sdk' for one judgment step, on the Max plan, with tools: [], settingSources: [], outputFormat json_schema, persistSession: false, maxTurns, maxBudgetUsd and no ANTHROPIC_API_KEY in env. The prompt is stricter than the research.
- PROMPT_SESSION_00.md says to use 'the evaluator-optimizer pattern for judge → regenerate with `maxIterations`'. The doc names no AI SDK parameter called maxIterations. 'max iterations prevent infinite loops' is a quoted phrase from the AI SDK workflows docs describing the pattern, not an API field. The concrete bounding mechanisms the doc gives are stopWhen + isStepCount(n) for tool loops and an application-level attempt counter (`attempt < 3`) for the judge→regenerate loop.
- PROMPT_SESSION_00.md says the fallback is '@earendil-works/pi-agent-core ... It is in-process, has a built-in MiniMax provider, and writes JSONL session trees you can attach to the job.' The doc splits these across packages: pi-agent-core is only the Agent class/tool loop/events/steering queues and 'depends only on pi-ai + typebox'; the built-in MiniMax provider lives in @earendil-works/pi-ai; JSONL tree sessions come from SessionManager in @earendil-works/pi-coding-agent. The doc's own fallback heading is 'pi (@earendil-works/pi-agent-core, escalate to pi-coding-agent SDK)'.
- PROMPT_SESSION_00.md sets a numeric trigger for the pi fallback: 'Adopt it the moment the AI SDK loop fails a research brief twice.' The doc gives no numeric threshold; its condition is qualitative — 'Use when a step turns out to be genuinely open-ended (e.g. "figure out why this ffmpeg concat produced a black clip and fix the filtergraph", or research that needs a scratchpad and many tool calls).'
- PROMPT_SESSION_00.md writes `createOpenAICompatible({ baseURL: 'https://api.minimax.io/v1' })` without includeUsage. The doc's config is `createOpenAICompatible({ name:'minimax', baseURL:'https://api.minimax.io/v1', apiKey, includeUsage:true })` — includeUsage:true is what makes the usage the prompt wants persisted in model_receipt rows actually arrive.
- PROMPT_SESSION_00.md writes `Output.object(schema)`. The doc's exact form is `Output.object({ schema })` — an options object with a `schema` field, passed as the `output:` option of generateText and read back as `result.output`.
- PROMPT_SESSION_00.md pins `isStepCount(8)` unconditionally. The doc warns the name is version-dependent: 'older releases named this stepCountIs; use whatever your pinned version exports.'
- PROMPT_SESSION_00.md's model routing sends 'script + shot list' to MiniMax-M2.7 and reserves M3 for vision and >200k-token contexts. The doc's §8 sketch runs both the shot list and the judge on MiniMax-M3; the doc does no model routing at all and never names M2.7-highspeed as a full model id (it appears only in MiniMax's shorthand model list: M3, M2.7, M2.7-highspeed, M2.5, M2.5-highspeed, M2.1, M2.1-highspeed, M2).
- PROMPT_SESSION_00.md A.2 records `pi` 0.80.7 installed on the machine. The doc's npm facts are @earendil-works/pi-* all at 0.84.4 published 2026-08-28 — the installed CLI is behind the package versions the doc describes, and the doc explicitly warns of renames between minors (ModelRegistry → ModelRuntime).
- PROMPT_SESSION_00.md D-002 makes the queue a single SQLite `job` table polled every 500ms. The doc's §8 reason 1 assumed 'the queue (BullMQ/pg-boss/whatever you already run)'. Same architecture (queue-as-harness), different implementation — the doc does not endorse any specific queue.
- The doc adds a MiniMax context caveat the prompt does not carry: the /anthropic endpoint reports a 200K context instead of 1M (GitHub MiniMax-M2.7 issue #46), which bears on the prompt's 'anything with more than ~200k tokens of sources → MiniMax-M3 (1M context)' routing rule if the Anthropic wire is chosen.
- The doc records that the Anthropic-compatible MiniMax endpoint accepts MP4/AVI/MOV/MKV video input on M3, so the judge could grade the actual clip rather than ffmpeg-extracted frames. The prompt's pipeline assumes keyframe/frame judging.

## Must be verified live

- The Anthropic-wire base URL for the AI SDK, `https://api.minimax.io/anthropic/v1`, is INFERRED from the URL structure plus the owner's Hermes 404 lesson (createAnthropic defaults to https://api.anthropic.com/v1 and appends /messages). The doc says: verify with one curl. Verify item #1 also asks for one generateText with a tool on each wire.
- Whether a multi-turn tool loop works end-to-end through an SDK against MiniMax has never been verified — the owner's 2026-07-31 measurements confirmed only /v1/responses shape, input_image vision, and function calling.
- M3 MP4 input on the Anthropic wire (judging the actual clip instead of extracted frames) — listed as verify item #2, untested.
- Whether the Agent SDK subprocess on the worker host picks up the Max login with ANTHROPIC_API_KEY unset, and whether settingSources: [] keeps ~/.claude hooks/MCP out of the worker — verify item #3, untested.
- Whether pointing the Claude Code harness / Agent SDK at a non-Anthropic model (ANTHROPIC_BASE_URL to MiniMax) breaches Anthropic's Commercial Terms of Service: UNVERIFIED; 'nothing in the docs permits or forbids it explicitly.'
- The AI SDK stop-condition helper name: isStepCount(n) in v7 docs, but 'older releases named this stepCountIs; use whatever your pinned version exports.' Check the pinned `ai` version's exports.
- pi structured output: the terminal `submit_result` tool with a strict schema and terminate: true is an INFERRED pattern, not a documented SDK feature; sdk.md has no JSON-schema output option.
- OpenCode's on-disk session storage location: UNVERIFIED.
- Codex SDK subagents: 'not exposed in the SDK (UNVERIFIED)'. Codex lifecycle hooks: 'config mentions lifecycle hooks (UNVERIFIED detail)'.
- Policy status of running a ChatGPT Plus/Pro login headlessly via device-auth/auth.json for automation: UNVERIFIED. Also, the task brief lists no ChatGPT plan for the owner (memory suggests one may exist).
- prime-agent as an embeddable library: 'you would have to vendor/build from git (INFERRED)'; its models/providers mechanism being the same models.json as pi is INFERRED from unchanged docs references; the ~470 unmerged upstream pi commits count is INFERRED.
- How the Claude Code first-time login behaves on a headless Linux box with no display: UNVERIFIED (non-issue on the owner's Mac).
- The doc's whole reading of the Max-plan policy ('as of today, running the official Agent SDK / claude -p under your own Max login for your own pipeline draws from the Max limits') is marked INFERRED, and the doc flags policy volatility itself as a risk — four changes in seven months.
- Vercel's durable-execution add-ons (Workflow DevKit) 'exist but were not evaluated.'
