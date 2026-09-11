---
status: current
authority: research
note: read-only source research, 2026-09-03.
---

# Agent-harness SDKs for an embedded Node background worker (content/video pipeline)

Date: 2026-09-03. Scope: pick a library to embed in a TypeScript/Node worker (job-queue driven, never in a request path) that runs: research topic (LLM) -> shot list -> fal.ai MiniMax H3 video generation -> ffmpeg assembly -> LLM judge -> retry.

Owner constraints: Claude Max subscription (Claude Code), MiniMax coding-plan subscription (MiniMax-M3 via Anthropic-compatible `https://api.minimax.io/anthropic` and OpenAI-compatible `https://api.minimax.io/v1`), already uses pi.

Legend: **INFERRED** = my reading, not stated in a source. **UNVERIFIED** = could not confirm from a primary source.

---

## 0. Cross-cutting facts that decide the outcome

### 0.1 MiniMax coding plan works from any custom-base-URL client
- MiniMax "Token Plan > Other Tools" page: the plan works with "Tools that accept a custom Base URL + API Key", lists Claude Code, OpenCode, Cursor, LangChain (direct SDK usage), etc. No language restricting the plan to coding tools. Both protocols listed: OpenAI-compatible `https://api.minimax.io/v1`, Anthropic-compatible `https://api.minimax.io/anthropic`, model `MiniMax-M3`.
- Anthropic-compatible API doc: models MiniMax-M3 (1M ctx), M2.7, M2.7-highspeed, M2.5, M2.5-highspeed, M2.1, M2.1-highspeed, M2; tools/tool_result on all; **image + video input on M3 only** (JPEG/PNG/GIF/WEBP; MP4/AVI/MOV/MKV) - relevant for the judge step; thinking `adaptive`/`disabled` on M3; ignored params: `top_k`, `stop_sequences`, `mcp_servers`, `context_management`, `container`.
- Owner's own measurements (memory, 2026-07-31): `/v1/responses` returns a real Responses-API shape, vision via `input_image`, function calling works. Not yet verified: a multi-turn tool loop end-to-end through an SDK.
- Known issue (GitHub MiniMax-M2.7 #46): the `/anthropic` endpoint reports a 200K context to Claude Code instead of 1M (autocompact at ~167K).
- Quota endpoint used by the owner's `orc quota`: `https://api.minimax.io/v1/token_plan/remains`.

### 0.2 Claude Max subscription: what may use it (policy timeline, 2026)
- 2026-02-19/20 (The Register, WinBuzzer): Anthropic clarified that "Using OAuth tokens obtained through Claude Free, Pro, or Max accounts in any other product, tool, or service - including the Agent SDK - is not permitted." OAuth is for Claude Code and claude.ai only.
- 2026-04-04: server-side enforcement; third-party harnesses using a subscription OAuth token get a 400 (VentureBeat, claude-mem issue #1826).
- 2026-05-14: Anthropic announced a separate monthly programmatic-usage credit ($20 Pro / $100 Max 5x / $200 Max 20x, no rollover) for Agent SDK, `claude -p`, GitHub Actions and third-party apps built on the Agent SDK, effective June 15.
- 2026-06-15: **paused on the day**. support.claude.com "Use the Claude Agent SDK with your Claude plan": "For now, nothing has changed: Claude Agent SDK, `claude -p`, and third-party app usage still draw from your subscription's usage limits." No credit to claim.
- Agent SDK docs (overview + quickstart) still carry: "Unless previously approved, Anthropic does not allow third party developers to offer claude.ai login or rate limits for their products, including agents built on the Claude Agent SDK. Use the API key authentication methods."
- Net reading (INFERRED): as of today, running the official Agent SDK / `claude -p` under *your own* Max login for *your own* pipeline draws from the Max limits and is the documented behaviour; *shipping* that to other users is not allowed; and any non-Anthropic harness (pi, OpenCode, prime-agent) using the Max OAuth token is prohibited and actively blocked. Policy volatility is itself a risk: four changes in seven months.
- Mechanism (Claude Code env-vars doc): `ANTHROPIC_API_KEY` "When set, this key is used instead of your Claude Pro, Max ... subscription even if you are logged in. In non-interactive mode (-p), the key is always used when present." So the SDK subprocess uses the subscription only if no API key is in its env. First-time login on a headless Linux box is a browser flow - UNVERIFIED how it behaves without a display; on the owner's Mac it is a non-issue.

### 0.3 `ANTHROPIC_BASE_URL` trick for non-Anthropic models in Claude Code / Agent SDK
- Official env var: "Override the API endpoint to route requests through a proxy or gateway. When set to a non-first-party host, MCP tool search is disabled by default ... Remote Control is disabled when this points at a host other than api.anthropic.com". Docs only contemplate LLM gateways in front of Claude, not other vendors' models.
- The owner's `mm` zsh function already runs Claude Code against `https://api.minimax.io/anthropic` this way. The Agent SDK's `env` option replaces the subprocess env, so `env: { ...process.env, ANTHROPIC_BASE_URL: 'https://api.minimax.io/anthropic', ANTHROPIC_API_KEY: <minimax key> }` should give the same result (INFERRED from the two documented behaviours; not executed here).
- ToS caveat: the SDK is "governed by Anthropic's Commercial Terms of Service". Whether pointing the Claude Code harness at a non-Anthropic model breaches them is UNVERIFIED; nothing in the docs permits or forbids it explicitly. Practical caveats are verified: 200K reported context, no `web_search` tool on MiniMax's endpoint, tool search disabled, SDK version is welded to the bundled CLI version.

---

## 1. pi coding agent SDK (earendil-works/pi, formerly badlogic/pi-mono)

**Identity / maturity.** `github.com/badlogic/pi-mono` now 301-redirects to `github.com/earendil-works/pi`. 100,943 stars, 12,552 forks, 170 open issues, created 2025-08-09, pushed 2026-09-02, 5,846 commits, MIT (LICENSE: Mario Zechner). Releases v0.84.0 (08-06) ... v0.84.4 (08-28); commits daily. Top contributors: badlogic 3,540, mitsuhiko 556, then a long tail - still one-founder-led but no longer solo.

**npm packages (all MIT, all 0.84.4, published 2026-08-28).**
- `@earendil-works/pi-coding-agent` - CLI + SDK (`createAgentSession`, `SessionManager`, run modes). Node >= 22.19.
- `@earendil-works/pi-agent-core` - `Agent` class, tool loop, events, steering queues. Depends only on pi-ai + typebox.
- `@earendil-works/pi-ai` - unified multi-provider LLM API (`Models`, `stream`/`complete`, TypeBox tools, custom providers).
- Also `pi-tui`, `pi-telemetry`, `pi-client`, `pi-protocol`, `pi-session-backend-sqlite-node`.
- The old `@mariozechner/pi-*` scope is frozen at 0.73.1 (2026-05-07) - do not use it.

**Creating a session programmatically (packages/coding-agent/docs/sdk.md).**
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
`AgentSession` also has `steer()`, `followUp()`, `abort()`, `compact()`, `setModel()`, `agent.state` (messages/tools mutable), `agent.waitForIdle()`. `createAgentSessionRuntime()` adds `newSession()/switchSession()/fork()/importFromJsonl()`. Lower level: `new Agent({ initialState:{systemPrompt, model, tools}, streamFn: models.streamSimple })` from pi-agent-core, or raw `agentLoop()`.

**Custom tools.** `defineTool({ name, label, description, parameters: Type.Object(...), execute: async (toolCallId, params, signal, onUpdate) => ({ content: [{type:"text"|"image",...}], details, terminate? }) })`. Errors: throw -> reported to the LLM as `isError`. Streaming partial results via `onUpdate`. Per-tool `executionMode: "parallel"|"sequential"`; global `toolExecution`. `beforeToolCall`/`afterToolCall` hooks can block/override and set `terminate: true` to stop the follow-up LLM call. TypeBox schemas (not zod). Extensions can `pi.registerTool()` and subscribe to lifecycle events. Quality: excellent for a Node worker - in-process, typed, streaming, abortable.

**Model / provider config.** MiniMax is a **built-in provider** in pi-ai (`MINIMAX_API_KEY`, separate `MINIMAX_CN_API_KEY`), so `getModel("minimax","MiniMax-M3")` works with no config (owner already defaults to it in `~/.pi/agent/settings.json`). Custom endpoints via `models.json` (path overridable with `modelsPath`): provider `{ baseUrl, api: "openai-completions"|"openai-responses"|"anthropic-messages"|"google-generative-ai", apiKey: "$ENV" | "!cmd" | literal, headers, models:[...], compat:{...} }`. `anthropic-messages` compat flags (`supportsEagerToolInputStreaming`, `forceAdaptiveThinking`, `allowEmptySignature`, `supportsStrictTools`) exist precisely for Anthropic-compatible proxies like MiniMax's. Programmatic alternative: pi-ai `createProvider()` with `Model<'openai-completions'>` objects carrying `baseUrl`. `PI_OFFLINE` disables catalog network refresh (owner's gotcha: startup net check can hang - always set it in a worker).

**Session persistence / resume / audit.** JSONL **tree** sessions (`id`/`parentId`, format v3) at `~/.pi/agent/sessions/--<cwd>--/<ts>_<uuid>.jsonl` or wherever `SessionManager.create(cwd)`/`open(path)` points; `continueRecent`, `list`, `listAll`, `branch`, `fork`, `createBranchedSession`, `importFromJsonl`; SQLite backend package available. Every event above is available in-process; `pi --mode json` emits the same event stream as JSONL; RPC mode `agent_end` carries exact usage+cost (owner's orc tool stores it).

**Structured output.** Not a first-class SDK feature (sdk.md has no JSON-schema output option). pi-ai supports provider-side strict JSON-schema **tool** constrained sampling (`constrainedSampling: { type:'json_schema', strict:'prefer'|'require' }`; custom Anthropic-compatible models must set `compat.supportsStrictTools`). INFERRED pattern: a terminal `submit_result` tool with a strict schema and `terminate: true` gives structured output.

**Subagents / MCP / permissions.** By design none built in: "No MCP", "No sub-agents ... build your own with extensions", no permission system (runs as the launching user; containerize). For this pipeline that is fine - you are the orchestrator.

**License.** MIT throughout.

**Maintenance risk.** Low abandonment risk (100k stars, daily commits, company entity earendil-works). Medium API-churn risk: scope rename in May 2026, `ModelRegistry`->`ModelRuntime` refactor between the prime fork point and today, event names added/removed; pin versions.

**Subscription note.** pi-ai has OAuth providers and a `/login` flow; using a Claude Max OAuth token through pi is exactly what Anthropic banned in Feb 2026 (see the dev.to piece "Using Your Claude Subscription in Pi Agent - At Your Own Risk"). Do not.

---

## 2. Prime Intellect prime-agent

**Provenance - it is a full-history copy of pi-mono, not a GitHub fork.** Repo `PrimeIntellect-ai/prime-agent`: created 2026-05-08, `fork: false`, no parent; but its first commit is `a74c5da` 2025-08-09 by Mario Zechner "Initial monorepo setup with npm workspaces ..." - pi-mono's first commit. 4,624 commits; badlogic is still the top contributor (3,071 vs 3,540 in pi today, i.e. roughly 470 upstream pi commits not merged - INFERRED). LICENSE: "Copyright (c) 2025 Mario Zechner / Copyright (c) 2026 Prime Intellect", MIT. README: "Our agent and TUI is built on top of pi." Only 13 commits mention "upstream", almost all pre-fork; no evidence of ongoing upstream syncing. Package directories: `agent`, `ai`, `coding-agent`, `tui` only (pi has added `client`, `protocol`, `server`, `telemetry`, `session-backends`, `evals`).

**Stats.** 19,670 stars, 2,146 forks, 79 open issues, pushed 2026-09-02; releases v0.8.0 (08-21), v0.8.1 (08-26), v0.9.0 and v0.9.1 (09-01) - very active. Paper arXiv 2608.23552 "Prime Agent: A Self-Improving RLM Harness". Node >= 22.8 **plus a Python runtime** (`prime-agent-runtime`, `PRIME_AGENT_KERNEL_PYTHON`).

**Package names on npm: none.** In-tree the packages are still named `@earendil-works/pi-coding-agent`, `@earendil-works/pi-agent-core`, `@earendil-works/pi-ai` at version 0.9.1 (`piConfig.name: "prime-agent"`, `configDir: ".prime/agent"`), but those npm names resolve to pi 0.84.4. Quickstart: "The inherited npm workspace identifiers in the source tree are not the public install path." Distribution is `curl -fsSL https://app.primeintellect.ai/prime-agent/install.sh | sh` (binary). npm search for "prime-agent" returns only third-party extensions. Their own `docs/sdk.md` still says `npm install @earendil-works/pi-coding-agent`, which would install pi. To embed prime-agent as a library you would have to vendor/build from git (INFERRED).

**What it changes vs pi (diff of sdk.md + README + architecture/rlm docs).**
- Single built-in tool `ipython`: a persistent Python REPL kernel (separate process) replaces `read/bash/edit/write`; file ops, shell, subagents, context management all happen as Python code ("RLM": prompt-as-a-variable, programmatic tool calling).
- Built-in recursive subagents: `handle = await rlm("subtask", name=...)` returns at admission; children reply via `agent_message`; `rlm.list_subagents()`.
- Process architecture: daemon supervisor -> session workers (one `AgentSessionRuntime` each) -> Python kernels; sessions keep running after terminal detach (`prime-agent attach`, `agents`, `status`, `doctor`, `shutdown`). Architecture doc: the SDK "can run the same AgentSessionRuntime in process" without the daemon, but the `ipython` tool still needs a kernel process.
- Continual harness: `/refine`, goals, heartbeats, schedules, bounded `/autonomous` mode with budgets and quality gates; agent-to-agent messaging; ACP support (`@agentclientprotocol/sdk` dep); Mermaid rendering.
- SDK surface is an **older pi API**: `AuthStorage.create()` + `ModelRegistry.create(authStorage)` instead of pi's `ModelRuntime`; `tools: ["ipython"]`, `createIpythonToolDefinition(cwd)`; `agentDir ~/.prime/agent`; event `session_action_update` instead of `queue_update`. Custom tools via `defineTool`/`customTools` are retained. Models/providers: same models.json mechanism as pi (INFERRED from unchanged docs references). Session persistence: same JSONL + artifacts.
- Red flag for the owner's Max account: commit 2026-09-02 "fix(ai): bump impersonated Claude Code version to 2.1.257 for Fable 5.x" - it spoofs Claude Code to route subscription OAuth, precisely the behaviour Anthropic bans and enforces (0.2). Using it with a Max login risks the account.

**Fit.** Wrong shape for this job: Python kernel + daemon + research-oriented autonomy for a fixed video pipeline; no npm distribution; diverged fork on an older pi API. Skip.

---

## 3. OpenCode (`@opencode-ai/sdk`)

**Identity.** `anomalyco/opencode`, 203,242 stars, 26,490 forks, 5,604 open issues, MIT, pushed 2026-09-02 (default branch `dev`). npm: `@opencode-ai/sdk` 1.18.26 (2026-09-02; 11,421 published versions - near-continuous release), `opencode-ai` 1.18.26 (the CLI; `bin: opencode`, platform binaries as optionalDependencies), `@opencode-ai/plugin` 1.18.26. All MIT.

**Server mode.** `opencode serve [--port 4096] [--hostname 127.0.0.1] [--cors]`; `OPENCODE_SERVER_PASSWORD`/`USERNAME`; OpenAPI at `/doc`. Endpoints: `GET/POST /session`, `GET/DELETE /session/:id`, `POST /session/:id/message` (sync), `POST /session/:id/prompt_async`, `POST /session/:id/abort`, `GET /session/:id/message`, `GET /global/event` (SSE), `GET /agent`, `GET /provider`, `GET|PATCH /config`, `GET /experimental/tool`.

**Programmatic use.** `const { client } = await createOpencode({ hostname, port, timeout, signal, config })` - the SDK's `server.ts` spawns the **`opencode` binary from PATH** via cross-spawn with `["serve", "--hostname=..", "--port=.."]`, passes `config` as `OPENCODE_CONFIG_CONTENT`, and waits for the stdout line "opencode server listening". Or `createOpencodeClient({ baseUrl })` against a sidecar. Then `client.session.create({ body:{ title } })`, `client.session.prompt({ path:{id}, body:{ model:{providerID, modelID}, agent, parts:[{type:"text",text}], format:{ type:"json_schema", schema } } })` (structured output is first-class), `client.event.subscribe()` -> async iterable of typed events. Not embeddable in-process: it is an HTTP client to a Bun server.

**Custom tools / agents.** Tools are **files** (`.opencode/tools/*.ts` or `~/.config/opencode/tools/`) using `tool({ description, args:{ x: tool.schema.string() }, execute(args, { agent, sessionID, messageID, directory, worktree }) })`, or a plugin's `tool: {}` property (`.opencode/plugins/` or npm via `"plugin": [...]`). They execute inside OpenCode's Bun server process, not in your Node worker - no documented way to hand it in-process functions. Agents in `opencode.json` `agent` map: `mode` primary/subagent, `model`, `prompt`, `temperature`, `steps`, `permission` (allow/ask/deny incl. bash patterns), Task tool for subagents.

**Provider config.** `opencode.json` `provider.<id>`: `npm: "@ai-sdk/openai-compatible" | "@ai-sdk/openai" | "@ai-sdk/anthropic"`, `options.baseURL`, `apiKey: "{env:VAR}" | "{file:...}"`, `models` map with `limit.context/output`. **MiniMax is a built-in provider** (`/connect`). Claude Pro/Max: the docs say "There are plugins that allow you to use your Claude Pro/Max models with OpenCode. Anthropic explicitly prohibits this."

**Sessions/events.** Server-managed sessions with list/get/messages endpoints and SSE; on-disk storage location UNVERIFIED.

**Fit.** Best-in-class coding agent and server, but for this pipeline you would run a sidecar process, write your fal.ai/ffmpeg tools as files loaded by *its* runtime (losing access to your worker's DB/queue objects), and hold state in two places. Poor fit.

---

## 4. Claude Agent SDK (TypeScript)

**Identity.** `@anthropic-ai/claude-agent-sdk` 0.3.258 (2026-09-01, 285 versions). Repo `anthropics/claude-agent-sdk-typescript` 1,725 stars, 199 open issues. **License: not open source** - "Use of this SDK is governed by Anthropic's Commercial Terms of Service" (npm field: "SEE LICENSE IN README.md"). Node 18+.

**Architecture.** The SDK **spawns the Claude Code CLI as a subprocess**; it bundles a native binary per platform as optional deps (`@anthropic-ai/claude-agent-sdk-darwin-arm64`, ...), and the SDK version tracks the CLI version. `pathToClaudeCodeExecutable` if optional deps were skipped; `startup()` pre-warms a subprocess; `spawnClaudeCodeProcess` for remote/VM execution. Library API, but not in-process.

**`query()`.** `query({ prompt: string | AsyncIterable<SDKUserMessage>, options })` -> `AsyncGenerator<SDKMessage>` (+ control methods). Options: `model`, `systemPrompt` (string | `{type:'preset', preset:'claude_code'}`), `effort`, `thinking`, `tools` (availability: `[]` removes all built-ins), `allowedTools`/`disallowedTools`, `permissionMode` (`'default'|'plan'|'bypassPermissions'`; quickstart uses `'acceptEdits'`), `allowDangerouslySkipPermissions`, `canUseTool`, `mcpServers`, `strictMcpConfig`, `hooks` (HookEvent matchers) + `includeHookEvents`, `resume`/`continue`/`forkSession`/`resumeSessionAt`/`persistSession`/`sessionId`/`sessionStore`/`sessionStoreFlush`, `agents` (programmatic subagent definitions) + `agent`, `forwardSubagentText`, `maxTurns`, `maxBudgetUsd`, `outputFormat: { type:'json_schema', schema }` (structured result), `includePartialMessages`, `cwd`, `additionalDirectories`, `env` (replaces subprocess env), `settingSources` (`[]` isolates from `~/.claude` and project settings), `settings`, `plugins`, `skills`, `sandbox`, `abortController`, `debugFile`, `stderr`.

**Custom tools in-process.** `tool(name, description, zodShape, handler, { annotations, alwaysLoad })` + `createSdkMcpServer({ name, version, tools })` -> `mcpServers: { name: server }`; allow with `allowedTools: ['mcp__name__tool' | 'mcp__name__*']`. Handler returns `{ content: [text|image|audio|resource|resource_link], structuredContent?, isError? }`. Tool search defers schemas by default. Handler runs in your Node process (the CLI calls back over the SDK transport).

**Sessions.** Transcripts at `~/.claude/projects/<encoded-cwd>/<session-id>.jsonl` (`CLAUDE_CONFIG_DIR`); `session_id` on the init system message and every result; `resume`, `continue`, `forkSession`, `persistSession:false`; `listSessions()`, `getSessionMessages()`, `getSessionInfo()`, `renameSession()`, `tagSession()`; `sessionStore` adapter for cross-host resume. The docs' own advice for pipelines: "Don't rely on session resume. Capture the results you need ... as application state and pass them into a fresh session's prompt."

**Auth / cost.** `ANTHROPIC_API_KEY` (Console, pay-as-you-go) or Bedrock/Vertex/Foundry/Claude-on-AWS flags. Max subscription: see 0.2 - as of 2026-06-15 pause, SDK/`claude -p` usage under your own login "still draw[s] from your subscription's usage limits"; offering claude.ai login to third parties is not allowed; policy has changed four times this year.

**Non-Anthropic models.** Not supported natively. `ANTHROPIC_BASE_URL` (+ `ANTHROPIC_API_KEY`/`ANTHROPIC_AUTH_TOKEN`) via the `env` option is the only route (0.3): works in practice for MiniMax's `/anthropic` endpoint per the owner's CLI experience, with the caveats listed there; ToS status UNVERIFIED.

**Fit.** Solid harness with the best structured-output + hooks + budget controls of the bunch, and the only one that legitimately runs on the Max plan. Costs: subprocess per query, proprietary terms, policy volatility, and a coding-agent system prompt/tool-set you must strip (`tools: []`, `settingSources: []`, custom `systemPrompt`).

---

## 5. OpenAI Codex SDK (`@openai/codex-sdk`) / `codex exec`

**Identity.** `openai/codex` 120,954 stars, 14,917 open issues, Apache-2.0. npm `@openai/codex-sdk` 0.152.1 (2026-09-02, 865 versions), Apache-2.0, Node >= 18. "The TypeScript SDK wraps the `codex` CLI from `@openai/codex`. It spawns the CLI and exchanges JSONL events over stdin/stdout."

**API.** `new Codex({ apiKey?, baseUrl?, env?, config?, configOverrides? })`; `codex.startThread({ workingDirectory, skipGitRepoCheck })` / `codex.resumeThread(id)` (threads persisted in `~/.codex/sessions`); `thread.run(prompt, { outputSchema })` -> `{ finalResponse, items }`; `thread.runStreamed()` -> events `thread.started`, `turn.started`, `item.started/completed`, `turn.completed{usage}`, `turn.failed`; images via `{ type:'local_image', path }`. `baseUrl` becomes `--config openai_base_url=...`; `config` flattens to `--config k=v` TOML overrides. Requires a git repo unless `skipGitRepoCheck`. `codex exec` flags: `--json`, `--output-schema`, `-o`, `--sandbox read-only|workspace-write|danger-full-access`, `--ephemeral`, `--ignore-user-config`, `resume --last`; CI auth `CODEX_API_KEY`.

**Custom tools.** Only via MCP servers (`[mcp_servers.x]` stdio or HTTP, with `enabled_tools`/`disabled_tools`, approval modes). No in-process tool API - your fal.ai/ffmpeg tools would have to be a separate MCP server. Subagents: not exposed in the SDK (UNVERIFIED). Hooks: config mentions lifecycle hooks (UNVERIFIED detail).

**Providers.** `[model_providers.<id>]` with `base_url`, `env_key` or command-backed `auth`, `wire_api` - **"responses" is the only supported option and default** now; `model_provider = "<id>"` (user-level only), profiles via `--profile`. MiniMax: `base_url = "https://api.minimax.io/v1"`, `wire_api = "responses"` (owner verified `/v1/responses` works natively, 2026-07-31; the owner's old `[model_providers.minimax]` block was removed on 2026-07-31 and must be re-added).

**Subscription auth.** ChatGPT sign-in (browser) or `codex login --device-auth` for headless boxes; cached in `~/.codex/auth.json`; **"ChatGPT web login works exclusively with the built-in OpenAI provider"** - a custom provider (MiniMax) forces API-key auth. Sanctioned non-interactive path is Enterprise "Codex access tokens" (`--with-access-token`); running a Plus/Pro login headlessly is technically possible via device-auth/auth.json but its policy status for automation is UNVERIFIED. The task brief lists no ChatGPT plan for the owner (memory suggests one may exist).

**Fit.** Coding-repo oriented (git requirement, sandbox model), MCP-only tools, subscription locked to OpenAI models. Skip unless an OpenAI model on a ChatGPT plan becomes a requirement.

---

## 6. Vercel AI SDK (`ai`) - the "no harness" baseline

**Identity.** `ai` 7.0.90 (2026-09-02), Apache-2.0; `vercel/ai` 26,548 stars, pushed daily. Provider packages `@ai-sdk/openai-compatible`, `@ai-sdk/anthropic`, `@ai-sdk/openai`, etc.

**Loop control (docs/agents/loop-control, v7).** `generateText({ model, tools, stopWhen, prepareStep, onStepFinish, activeTools, toolChoice })`; loop continues until a non-tool finish, a tool without `execute`, a tool needing approval, or a stop condition; default safety limit 20 steps. Built-ins: `isStepCount(n)`, `hasToolCall(name)`, `isLoopFinished()`, custom `({steps}) => boolean` (older releases named this `stepCountIs`; use whatever your pinned version exports). `prepareStep` can swap model, settings, `activeTools`, `toolChoice`, and prune messages per step. `new ToolLoopAgent({ model, tools, stopWhen, prepareStep }).generate({ prompt })`. Forced-termination pattern: `toolChoice: 'required'` + an execute-less `done` tool.

**Structured output.** `Output.object({ schema })` on `generateText` (used throughout the workflows page) - shot lists and judge verdicts as typed objects.

**Workflow patterns (docs/agents/workflows).** Sequential chains with quality gates, routing, parallel (`Promise.all`), orchestrator-worker, **evaluator-optimizer** ("dedicated evaluation steps assess intermediate results using structured schemas, then trigger regeneration loops ... max iterations prevent infinite loops") - this is the judge/retry step verbatim. Guidance: "Agents are flexible and powerful, but non-deterministic. When you need reliable, repeatable outcomes with explicit control flow, use core functions with structured workflow patterns."

**Providers for MiniMax.** `createOpenAICompatible({ name:'minimax', baseURL:'https://api.minimax.io/v1', apiKey, includeUsage:true })('MiniMax-M3')` - tool calling supported. `createAnthropic({ baseURL, apiKey|authToken, headers })` for the Anthropic wire; default baseURL is `https://api.anthropic.com/v1` and the provider appends `/messages`, so for MiniMax it should be `https://api.minimax.io/anthropic/v1` (INFERRED from the URL structure and the owner's Hermes 404 lesson; verify with one curl). Anthropic provider supports tools, `generateObject`/`Output` modes (`outputFormat`, `jsonTool`, `auto`), adaptive thinking, image input.

**Persistence / audit.** None built in - keep `result.steps`, `result.response.messages`, `usage` yourself (which, in a job-queue worker, is the right place: one DB row per step). Durable-execution add-ons (Workflow DevKit) exist but were not evaluated.

**Fit.** Exactly the shape of this pipeline: deterministic steps in code, LLM calls with schemas in between, small tool loops where needed.

---

## 7. Comparison table

| Criterion | pi (`@earendil-works/*`) | prime-agent | OpenCode SDK | Claude Agent SDK | Codex SDK | Vercel AI SDK |
|---|---|---|---|---|---|---|
| (a) In-process library, no CLI spawn | **Yes** (pi-agent-core / coding-agent SDK) | Yes in principle, but needs a Python kernel process; **no npm package** | **No** - HTTP client; spawns `opencode serve` (Bun binary) | No - spawns bundled Claude Code binary per query (library API, in-process tool handlers) | No - spawns `codex` CLI | **Yes** |
| (b) Custom tool API | `defineTool` + TypeBox; streaming updates, abort signal, parallel/sequential, before/after hooks, `terminate` | same as pi (older surface); plus Python skills | File/plugin tools run inside OpenCode's process, zod via `tool.schema`; not injectable from your worker | `tool()` + zod + `createSdkMcpServer` in-process; images/structuredContent; must allowlist `mcp__x__y` | MCP servers only (separate process) | `tool()` + zod, `execute`, `needsApproval`, `activeTools` |
| (c) MiniMax M3 | **Built-in provider** + models.json for either wire, compat flags for Anthropic-compatible proxies | same mechanism (INFERRED) | Built-in provider; custom via `@ai-sdk/openai-compatible`/`@ai-sdk/anthropic` + baseURL | Only via `ANTHROPIC_BASE_URL` env hack; 200K ctx reported; ToS UNVERIFIED | Custom provider `wire_api="responses"` + API key (works per owner test); loses ChatGPT auth | `createOpenAICompatible` / `createAnthropic` with baseURL |
| (d) Sessions + audit log | JSONL tree sessions, fork/branch/import, full typed event stream, JSON/RPC modes with usage+cost | same + daemon-backed background sessions | Server-side sessions, list/messages API, SSE; storage location UNVERIFIED | `~/.claude/projects/*.jsonl`, resume/fork/continue, `sessionStore` adapter, hooks, `maxBudgetUsd` | `~/.codex/sessions`, `resumeThread`, JSONL events with usage, `--ephemeral` | None - persist `steps`/`messages` yourself (natural in a job queue) |
| (e) Cost with owner's plans | MiniMax coding plan (allowed: custom base URL + key). Claude Max **not** allowed via pi OAuth | MiniMax plan; Max via impersonation = **banned/ban risk** | MiniMax plan; Max prohibited (docs say so) | **Max plan covers it today** (Jun-15 pause) - volatile; MiniMax only via hack | ChatGPT plan usable only with OpenAI models; MiniMax works as a custom provider with the coding-plan key (no ChatGPT auth) | MiniMax coding plan; Claude only via API key (pay-per-token) |
| (f) License | MIT | MIT (dual copyright) | MIT | **Anthropic Commercial ToS** (proprietary) | Apache-2.0 | Apache-2.0 |
| (g) Maintenance risk | Low abandonment / medium churn (renames); 100.9k stars, daily commits, releases ~2/wk | Medium-high for embedding: diverged fork, no npm, older API; active (4 releases in 2 wks), 19.7k stars | Low (203k stars, company-backed, continuous releases); SDK shape follows the server API | Low abandonment (Anthropic); **high policy/terms volatility**; welded to CLI version | Low (OpenAI, Apache-2.0) | Low (Vercel, 26.5k stars); yearly major bumps with codemods |
| (h) Fit for deterministic pipeline + LLM judgment | Good for open-ended sub-steps; needs `noTools:"builtin"` + `systemPromptOverride`; structured output via strict tool (INFERRED) | Poor (Python kernel, autonomy features you don't need) | Poor (sidecar, out-of-process tools) | Good if you want Claude driving a step on Max; strip built-ins; `outputFormat` + `maxBudgetUsd` | Poor (git/sandbox model, MCP-only tools) | **Best** - explicit control flow, `Output.object`, evaluator-optimizer pattern |

---

## 8. Recommendation

> **SCOPE CORRECTION, 2026-09-11.** This recommendation is sound **for Phase 1** and its premise is
> **wrong for Phase 2**. Reasoning #1 below rests on *"an **interactive coding** context you do not
> have"* — but the owner's stated target is **Cutroom: an interactive video agent, "Claude Code for
> video"** (`video-harness/03-HOW-IT-WORKS` §4 already describes a director loop with an op
> vocabulary, an inspection ladder, a refusable `finish`, and interactive vs headless modes). The
> reel pipeline is **one consumer of that engine, not the engine**.
>
> What holds: Phase 1 is an **offline batch** (D-015) of schema-shaped calls, so the AI SDK is the
> right Phase 1 model layer and **D-005 stands**. What does not: the fallback framing below
> understates pi. In an interactive product **pi's strengths are the product** — steering,
> compaction, abort, session forking, tool registry, event log — and the "it re-implements things
> you do not need" argument inverts. See `reel-creation-engine/contentions.md` **C-11**.

### Primary: Vercel AI SDK v7 as the LLM layer; your job queue as the harness
Reasoning:
1. The pipeline is a state machine (research -> shot list -> generate N clips -> assemble -> judge -> retry). Durability, retries, resume and the audit log belong to the queue (BullMQ/pg-boss/whatever you already run), one job per stage, one DB row per LLM step. Every "agent harness" above re-implements exactly this (sessions, compaction, retries) for an *interactive coding* context you do not have.
2. Every LLM touchpoint is either one schema-shaped call (`generateText` + `Output.object`: shot list, judge verdict with per-shot scores and a regenerate list) or a tiny bounded tool loop (research: `ToolLoopAgent` with `fetch_page`/`search` tools and `isStepCount(8)`). The AI SDK's evaluator-optimizer pattern is the judge/retry loop.
3. Cost: MiniMax-M3 on the coding plan through `createOpenAICompatible` (or `createAnthropic` with the `/anthropic/v1` baseURL) - explicitly allowed by MiniMax's plan docs. M3 is the vision model, so the judge can look at ffmpeg-extracted frames; the Anthropic-compatible endpoint even accepts MP4 input on M3 (worth testing before extracting frames).
4. Apache-2.0, in-process, no subprocess, no Python, no sidecar; you already carry `ai` in the Vercel-heavy stack noted in your skills.

Sketch:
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
Persist `result.steps`, `result.response.messages`, `result.usage` per stage; that is your audit trail.

### Fallback: pi (`@earendil-works/pi-agent-core`, escalate to `pi-coding-agent` SDK)
Use when a step turns out to be genuinely open-ended (e.g. "figure out why this ffmpeg concat produced a black clip and fix the filtergraph", or research that needs a scratchpad and many tool calls). pi is MIT, in-process, has MiniMax built in, gives streaming tool updates + abort + before/after hooks, and writes JSONL session trees you can attach to the job record. Use `noTools: "builtin"`, `systemPromptOverride`, `SessionManager.create(jobDir)`, `PI_OFFLINE=1`, `SettingsManager.inMemory({ compaction:{enabled:false}, retry:{maxRetries:5} })`. Structured output = terminal strict-schema tool with `terminate: true`. Pin the version; expect renames between minors.

### Special case: Claude on the Max plan for one judgment step
If MiniMax's judgments prove weak, wrap a single `query()` from `@anthropic-ai/claude-agent-sdk` with `tools: []`, `settingSources: []`, your in-process `createSdkMcpServer` tools, `outputFormat` json_schema, `persistSession: false`, `maxTurns`, `maxBudgetUsd`, and **no `ANTHROPIC_API_KEY` in `env`** so it draws from Max. Treat it as a subprocess call with a proprietary license and a policy that has changed four times this year; keep the AI SDK + Claude API-key path as the switch-over.

### Rejected
- **OpenCode**: excellent product, wrong topology (sidecar + tools living in its process).
- **Codex SDK**: MCP-only tools, git/sandbox assumptions, ChatGPT auth locked to OpenAI models.
- **prime-agent**: no npm distribution, Python kernel + daemon, diverged from pi on an older API, and its Claude Code impersonation is a liability for your Max account.

### Verify before building (cheap, ~30 min)
1. `createAnthropic({ baseURL:'https://api.minimax.io/anthropic/v1' })` vs OpenAI-compatible: one curl each, then one `generateText` with a tool - closes the "multi-turn tool loop through an SDK" gap in your 2026-07-31 notes.
2. M3 MP4 input on the Anthropic wire (judge on the actual clip instead of frames).
3. Agent SDK subprocess on the worker host: confirm it picks up the Max login with `ANTHROPIC_API_KEY` unset, and that `settingSources: []` keeps your `~/.claude` hooks/MCP out of the worker.

---

## Sources
- pi: https://github.com/earendil-works/pi (raw: packages/coding-agent/docs/sdk.md, docs/models.md, docs/json.md, docs/session-format.md, packages/agent/README.md, packages/ai/README.md, README.md, package.json); npm registry for `@earendil-works/pi-coding-agent|pi-agent-core|pi-ai`, `@mariozechner/*`; GitHub API repo/commits/contributors/releases.
- prime-agent: https://github.com/PrimeIntellect-ai/prime-agent (raw: README.md, LICENSE, package.json, packages/coding-agent/{package.json,CHANGELOG.md,docs/sdk.md,docs/quickstart.md,docs/rlm.md,docs/architecture.md}); GitHub API (first commit page 4624, contributors, releases, commit search "upstream"); npm search.
- OpenCode: https://opencode.ai/docs/sdk/, /docs/server/, /docs/custom-tools/, /docs/plugins/, /docs/agents/, /docs/providers/; raw packages/sdk/js/src/server.ts; npm `@opencode-ai/sdk`, `opencode-ai`, `@opencode-ai/plugin`.
- Claude Agent SDK: https://code.claude.com/docs/en/agent-sdk/{overview,quickstart,typescript,sessions,custom-tools}, https://code.claude.com/docs/en/env-vars, repo README license section; https://support.claude.com/en/articles/15036540-use-the-claude-agent-sdk-with-your-claude-plan; The Register 2026-02-20; VentureBeat (reinstatement article); digitalapplied.com June-15 pause write-up; WebSearch results on the Feb/Apr/May/Jun 2026 policy.
- Codex: raw sdk/typescript/README.md + package.json; https://learn.chatgpt.com/docs/{auth,non-interactive-mode,config-file/config-reference} (redirected from developers.openai.com/codex/*); GitHub API; npm.
- AI SDK: https://ai-sdk.dev/docs/agents/{overview,loop-control,workflows}, https://ai-sdk.dev/providers/openai-compatible-providers, https://ai-sdk.dev/providers/ai-sdk-providers/anthropic; npm `ai`; GitHub API.
- MiniMax: https://platform.minimax.io/docs/token-plan/other-tools, https://platform.minimax.io/docs/api-reference/text-anthropic-api, GitHub MiniMax-AI/MiniMax-M2.7 issue #46; owner's memory notes (minimax-harness-setup, pi-orchestra-setup).
