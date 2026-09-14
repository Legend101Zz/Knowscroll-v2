---
status: current
authority: architecture
---

# Decisions

**APPEND-ONLY.** To reverse a decision, append a new one whose `Supersedes` names the old ID.
Never edit or delete a line above. `Confirmed-by` names the journey, rule or test that will
catch it if the decision is silently violated — a decision with no confirmation mechanism is
a wish, not a constraint.

Format: `ID | date | Chose | Why | Rejected | Confirmed-by | Supersedes`

---

## D-001 | 2026-09-03 | SQLite (better-sqlite3 + Drizzle, WAL) as durable truth until Phase 3

**Chose.** One SQLite file, WAL mode, at `data/knowscroll.sqlite` inside the repo (gitignored).
The SSD is APFS (verified `diskutil info "/Volumes/Mrigesh SSD"` → `File System Personality: APFS`),
so SQLite locking is reliable there and the file may live on the SSD with the repo.

**Why.** One owner and four friends. A single file is easier to back up, restore and reason
about than a server; no Docker in the loop; drizzle-kit supports SQLite. ARCHITECTURE §2.2's
reasons for a modular monolith apply with more force at this scale.

**Rejected.** PostgreSQL now (ARCHITECTURE §1, §16.2 assume it): operationally heavier than
this user count justifies, and Docker Desktop would become a dependency of `pnpm dev`.

**Consequence that is not optional.** ARCHITECTURE §19.1 row-level security becomes
*application-level scoping by `user_id` on every query through the domain modules*. The schema
stays PostgreSQL-portable: no SQLite-only types cross a contract boundary.

**Reassess at the start of Phase 3** (H.3.1). If application-level scoping cannot be proven by
the adversarial journeys (S-21), move to PostgreSQL with real row-level security.

**Confirmed-by.** `pnpm drift` boundary rule (no raw table access outside its owning module);
journey S-21 (friend cannot reach owner's `user_hypothesis` / `observation_event`); journey 13
(deletion completeness).

**Supersedes.** — (deviation from ARCHITECTURE.md §1, §7, §19.1; cited there.)

---

## D-002 | 2026-09-03 | The job queue is a table, not Redis/BullMQ

**Chose.** One `job` table — `id, kind, payload, state, attempts, run_at, locked_at,
lease_until, error, parent_id, correlation_id, cost_cents` — claimed with `UPDATE … RETURNING`,
polled every 500 ms by the worker, with retry/backoff, a dead-letter state, and cancellation by
version guard (ARCHITECTURE §12.6).

**Why.** ~150 lines we own and can inspect, versus a second daemon whose failure modes we do
not control. The queue must never "decide product meaning" (ARCHITECTURE §2.1); a table makes
that structurally true. Lease-based claiming gives us cancellation and crash recovery for free.

**Rejected.** Redis + BullMQ (a second process to keep alive, and job state invisible to the
same transaction that writes receipts); an in-memory queue (loses work when the SSD unmounts).

**Confirmed-by.** Journey S-4 (job chain `reel.brief → … → reel.publish` visible in `/ops`);
the `/__system` endpoint reports live job kinds; worker restart mid-job re-leases rather than
duplicating.

---

## D-003 | 2026-09-03 | Social is Phase 3, built in full; its tables are designed on day one

**Chose.** The Phase-3 tables of ARCHITECTURE §7.7 (`friendship`, `visibility_policy`,
`visit_projection`, `share`, `blend`, `room_member`) are written into the day-one schema plan
(H.0.3) and their migrations are applied when Phase 3 starts. Invite-code login exists from
Phase 1 so friends can hold their own universes; nothing is shared until Phase 3.

**Why.** "Order is not scope" (Part B). Designing the social tables now is what stops Phase 3
from reshaping the Phase 1 schema. Deferring the *design* is what creates half-migrations.

**Rejected.** Adding social tables only when Phase 3 begins (guarantees a reshape of
`universe`, `relic` and `encounter` ownership columns); building sharing early (nothing to
share until the seed library exists).

**Confirmed-by.** The day-one schema plan in `db/PLAN.md` lists every §7 table with its phase;
`pnpm drift` fails if a §7 table has no entry.

---

## D-004 | 2026-09-03 | The hypothesis contract ships in full from Phase 1; rules propose first, models later

**Chose.** `user_hypothesis` rows carry kind, statement, confidence, sensitivity, evidence,
counterevidence, causal discount, decay and policy version (ARCHITECTURE §10.2) from day one.
In Phase 1 a small **versioned rule set** proposes hypotheses and typed `world_delta`s from the
observation/exposure ledger:

- a place is born when three encounters anchor to one concept cluster;
- two places join when a branch crosses them;
- a "stuck on" mark appears when a kept question stays unanswered;
- a ruin appears when a prediction is revised against evidence.

In Phase 2, model-driven `inference_run`s propose through the **same** typed proposal and
policy gate. Restricted hypotheses never influence ranking without an explicit policy;
prohibited ones are never written (README Law 11, ARCHITECTURE §10.2).

**Why.** The contract is the safety property, not the proposer. Shipping a thin hypothesis row
in Phase 1 and widening it in Phase 2 would mean rewriting every consumer, and the widened
fields (counterevidence, causal discount, decay) are exactly the ones that prevent a
self-confirming universe (RESEARCH §2.3).

**Rejected.** Model-proposed hypotheses in Phase 1 (unbenchmarked, and RESEARCH §13.3 lists
calibration and false-intimate-inference rate as unknown); a simplified Phase 1 hypothesis row.

**Confirmed-by.** Journeys 7, 11, 12; a contract test asserting no `user_hypothesis` row can be
written without evidence refs and a decay policy; a test asserting `sensitivity: prohibited`
output is dropped to an evaluation row and never to user state.

---

## D-005 | 2026-09-03 | Vercel AI SDK v7 is the language-model layer; the job table is the harness

**Chose.** `ai` (Apache-2.0) for every model call: `generateText` + `Output.object(schema)` for
shot list, script, judge verdict and reconciliation; a tool loop with a step cap and two tools
(`search`, `fetch_page`) for the research episode; the evaluator–optimizer pattern for
judge → regenerate with a bounded iteration count. Persist `result.steps`,
`result.response.messages` and `usage` as a `model_receipt` row per call. Orchestration is the
job table (D-002), not an agent framework.

**Why.** The pipeline is a state machine with schema-shaped model calls between the states and
exactly one bounded tool loop. That shape wants a typed SDK and a durable queue, not a
long-lived agent process (`docs/research/harness-sdks.md` §7–8).

**Rejected.** prime-agent (no npm distribution, Python kernel, ships Claude Code impersonation
for OAuth); OpenCode's SDK (spawns a sidecar; tools live in its process); the Codex SDK
(MCP-only tools); the Claude Agent SDK (proprietary licence, policy-volatile — it is not part
of the product runtime; the Claude Code sessions *building* the product are a separate matter).

**Fallback, pre-authorised.** Keep pi's agent core (`@earendil-works/pi-agent-core`, MIT)
behind the same port for a genuinely open-ended research step. **Adopt it the moment the AI SDK
loop fails a research brief twice**, and record that as a new decision.

**Confirmed-by.** Every model call writes a `model_receipt`; a test asserts no provider SDK is
imported outside `packages/providers`; `pnpm drift` forbids `apps/api → providers`.

---

## D-006 | 2026-09-03 | Model routing across the MiniMax family

**Chose.** All text and vision through one `LanguageModelPort`; the model id is recorded in
every receipt.

| Role | Model |
|---|---|
| Visual Witness, Encounter Reconciler, keyframe judge | `MiniMax-M3` (the only vision model) |
| Research episode planner, script + shot list | `MiniMax-M2.7` |
| Claim extraction over fetched pages, caption plan, Ask answers, branch briefs | `MiniMax-M2.7-highspeed` |
| Anything over ~200k tokens of sources | `MiniMax-M3` (1M context) |

**Why.** M3 is the only model in the family that accepts images and video, so the two gates
that protect epistemic truth (Witness, Reconciler) must use it. Ask must feel instant, so it
takes the highspeed variant. Nothing else needs 1M context.

**Rejected.** M3 for everything (slower and dearer with no quality argument for short text);
a second vendor (the owner's key is MiniMax and the token plan covers this family).

**Provisional until benchmarked.** RESEARCH §13.4's ten-task benchmark runs in Phase 2.1 and
its results are recorded in `docs/research/model-benchmark.md`. This table may change then.

**Confirmed-by.** `generation_receipt.model` / `model_receipt.model` on every row; the Phase 2.1
benchmark.

---

## D-007 | 2026-09-03 | `fal-ai/minimax-h3-turbo/*` is the only video path, 768P only

**Chose.** Video comes from fal's H3 Turbo alias — `image-to-video` as the workhorse,
`text-to-video` for establishing shots, `reference-to-video` for character-heavy shots.
Always at **768P**. Never 2K or 4K. `resolution` is always set explicitly because the official
endpoint defaults to 2K.

**Why.** MiniMax's token plan explicitly excludes H3 video and its pay-as-you-go keys are not
interchangeable with subscription keys, so fal is the only path the owner's keys can reach.
768P is the cost floor that still fills a phone screen; 2K would blow the $40 seed budget.

**Rejected.** MiniMax direct `api.minimax.io/v2/video_generation` (pay-as-you-go only, excluded
by the owner's plan); `minimax/hailuo-03/*` (legacy, 2K only, no seed); one 15 s clip per reel
(no continuity control, and the cap is hard).

**Unverified until Phase 0.2.** The alias page renders no price. Confirm the observed rate from
the fal dashboard after the first job and write it into `BUDGET.md`.

**Confirmed-by.** `generation_receipt` carries model slug, resolution, duration, seed and cost;
`pnpm cost` fails if any receipt shows a resolution other than 768P.

---

## D-008 | 2026-09-03 | Narration is the app's T2A track; H3's native audio is ambience only

**Chose.** Every shot prompt ends `non_diegetic_music: N/A` and states "no dialogue, no speech,
no music". Narration is generated separately by MiniMax T2A with word-level timestamps, and
H3's native audio is ducked under it during ffmpeg assembly. Captions and the sources end card
are burned by ffmpeg from the app's own text, never asked of the model.

**Why.** Word timestamps are what make captions accurate and accessible (ARCHITECTURE §23.3),
and H3 cannot produce them. On-screen text from the model garbles (Part F.6). Keeping narration
outside the model also keeps the claim→sentence mapping auditable.

**Rejected.** H3 native off-screen voiceover (no word timestamps, reported weaker on
Turbo/Max). Reserved for a later bake-off on character-led reels only, and only with a decision.

**Fallback if T2A is not covered by the owner's plan.** `kokoro-js` (free, local) for audio +
`whisper-cli` to derive word timestamps. The pipeline keeps running either way.

**Confirmed-by.** Phase 0.2 spike records T2A coverage in STATE; every `reel_asset` has a
`caption_key`; a test asserts no shot prompt omits the negative audio block.

---

## D-009 | 2026-09-03 | Invite-code auth; no email, no OAuth, no passwords

**Chose.** An `invite_code` table mapping codes → users, exchanged for a session cookie. The
first code is the owner's. Friends get their own code and their own universe from Phase 1;
Phase 3 adds friendship and visibility policy on top of the same identities.

**Why.** Five people. Email/OAuth would add a provider, a secret and a failure mode to protect
an account that has no value to anyone else. Private-by-default scoping (D-001) is the real
access control, and it is independent of how someone logged in.

**Rejected.** OAuth (a third-party dependency in the login path for five users); passwords
(a hashing story and a reset story for no gain); no auth at all (Phase 3 needs stable
identities, and D-003 says do not reshape later).

**Confirmed-by.** Journey S-21 (a friend's session cannot reach the owner's private tables);
journey 13 (deleting an account removes its codes and derived state).

---

## D-010 | 2026-09-03 | SERPdive is primary search; Exa is the second index for opposition

**Chose.** SERPdive `POST api.serpdive.com/v1/search` as `SearchPort`'s primary — `krill` (free,
~700 tokens) for Ask's quick lookups, `moby` (1.5 credits, full readable page text with dates
and a cited answer) for the research step. Exa as the **second, independent index**, used
deliberately for primary sources and the credible-opposition pass. Fetch: Jina Reader
(`r.jina.ai/<url>`, no key, 20 rpm) for URL → markdown; Firecrawl only for JavaScript-heavy
pages; `defuddle` for local extraction; `yt-dlp --write-auto-subs --skip-download` for YouTube
transcripts, stored as a `source_snapshot` with the video URL and retrieval time, never as media.

**Why.** One `moby` call returns dated sources *with content*, which is exactly what claim
extraction needs, and 1,000 free credits a month covers the seed library. RESEARCH §14.2 and
ARCHITECTURE §14.2 require searching for credible opposition, not just confirmation — and two
independent indexes beat one at surfacing disagreement.

**Rejected.** A single index (confirmation-shaped results); scraping without a reader (rights
and quality); storing copyrighted source bodies (ARCHITECTURE §14.2 forbids it — store the
snapshot hash and locator).

**Confirmed-by.** `research_run` receipts record which index answered each claim; a test asserts
every `ResearchResult` with a `disagreements` entry cites at least two distinct sources;
retrieved text is marked untrusted at the port boundary.

---

## D-011 | 2026-09-03 | A nightly bounded tick, not Headlong, is how worlds change while away

**Chose.** The first world tick is a **night tick**: a scheduled bounded episode (launchd,
03:00) that reads yesterday's observation ledger, picks one unresolved question or one blank
region, runs the research step, prepares one Tier 1 branch plan or proposes one typed
`world_delta`, and writes a Chronicle entry the person sees next morning — "A path changed
while you were away". Budget ≤ $0.50 a night, ≤ 8 steps, receipts like any other job.

**Why.** This is what the owner actually wants (README Journey E) in its smallest honest form:
ARCHITECTURE §9.2 and §16.7 — "a scheduler, not an immortal prompt".

**Rejected.** Headlong as orchestrator or as the world agents. It is a never-sleeping loop that
executes the shell commands a model writes; at $1–2/hour of background thinking it would burn
the entire $40 seed budget in a day, and it stopped its own service three times in its authors'
own trial. That is the opposite of ARCHITECTURE §3 invariant 9 (every autonomous run has a
budget, deadline, allowed tools, schema, risk tier and receipt).

**Borrowed anyway.** Two of Headlong's ideas are good and already ours: the trajectory as an
append-only DAG (pi's session trees), and "external messages are observations in one stream"
(the observation ledger).

**Queued, not cut.** A Headlong-style resident per world is a Phase 2+ experiment *after* Idea
Rooms exist: sandboxed, spend-capped at cents/hour, with exactly one output channel — typed
`world_delta` and branch proposals through the normal risk gates — and authority over nothing.

**Confirmed-by.** Journey S-14 (night tick runs inside budget and step cap and writes a
receipt); `pnpm cost` caps nightly spend.

---

## D-012 | 2026-09-03 | The Hybrid two-register design is the design; the first tab is "Atlas"

**Chose.** Two registers on one palette. *Where things are* (universe, zoom, world, region,
rift overlay) is the **survey sheet**: cream ground, printed grid, coloured diagonal hatch per
region, 3 px outlines, numbered references with a key, scale bar, sheet number. *A thing itself*
(reel, scroll, school, kept thing, Ask, Rest, controls) is the **Kiosk poster**: flat colour
fields, one huge headline, thumb-sized targets, no grid, truth state carried by card shape.
Tabs: **Atlas · Watch · Ask · Keep**.

Palette: ink `#111214`, cream `#FFFBF0`, overlay cream `#EFEADE`/`#E8E4DA`, blue `#2C46E8`,
green `#14C79B`, yellow `#FFE44D`, red `#C2341A`. Type: Bricolage Grotesque (self-hosted
woff2) for headlines and body, a monospace for small-caps labels.

**Why.** "The grid is the tell. When it appears you are navigating; when it goes you are
consuming." That single rule solves ARCHITECTURE §13.7's transition problem visually, and
README Law 14 (orientation survives every transition) needs exactly this kind of persistent
signal.

**Rejected.** The Kiosk-only set (labels the first tab "World" and has no survey-sheet register
for navigation, so zoom has no visual grammar).

**Confirmed-by.** Journey S-9 (grid leaves through the threshold morph and returns on back);
`packages/ui` owns the tokens and the eight truth-state card shapes as components.

---

## D-013 | 2026-09-03 | The eight truth states are card *shapes*, not colours

**Chose.** `truth_state` maps to a structural card shape, and colour is never the only signal
(ARCHITECTURE §23.3):

| UI copy | `truth_state` | Shape |
|---|---|---|
| checked out | `documented` | hard outline, square corners, green pill |
| put together | `synthesis` | card inside a card (double outline) |
| a view | `interpretation` | no outline, quote bar, sunk ground |
| still argued | `disputed` | card split down the middle, red lower half |
| a model | `modelled` | cut corner, graph-paper ground |
| didn't happen | `counterfactual` | tilted, dashed outline, "off the record" |
| made up | `fictional` | blob corners, yellow ground |
| we got it wrong | `correction` | yellow band "fixed 12 aug", struck original |

**Why.** README Law 9 says a compelling presentation cannot upgrade a weak claim. If truth
state were a colour or a label, a redesign could quietly erase it. As a shape it is structural
— you cannot render a disputed claim as a documented one without building a different card.

**Rejected.** A coloured pill alone (fails colour-blind users and ARCHITECTURE §23.3);
a text label alone (invisible at a glance in a stream).

**Confirmed-by.** A visual journey renders all eight shapes; a contract test asserts every
`encounter.truth_state` resolves to exactly one registered card component.

---

## D-014 | 2026-09-03 | The $40 seed budget, enforced in code

**Chose.** Caps live in `steering/BUDGET.md` and are enforced by the worker before every paid
call, not only reported afterwards: seed library ≤ **$40** total; per-day ≤ **$10**; per
requested branch ≤ **$3**; per reel ≤ **$3.00** all-in; retries ≤ 2 per shot; never 2K/4K.
Exceeding any cap stops the job and writes a question to `QUESTIONS.md` — it never silently
degrades quality or silently overspends.

**Why.** At Turbo 768P a 40 s reel of five clips is $1.60 of video plus $0.15 per keyframe plus
retries. Twelve reels fit in $40 only with discipline: 4–6 shots per reel, text-to-video for
establishing shots, keyframes only where continuity needs them, and keyframes judged before
animating. A budget that is only a document is not a budget.

**Rejected.** Budgeting on the launch promo rate (~a quarter of regular); reporting-only cost
tracking (ARCHITECTURE §27 lists budget exhaustion through branch generation as a known risk).

**Confirmed-by.** `pnpm cost` totals every `generation_receipt` against the caps and exits
non-zero over any of them; the worker's pre-flight check refuses a job whose estimate breaches
a cap.

---

## D-015 | 2026-09-03 | The H3 pipeline is pulled forward into Phase 1 for the seed library

**Chose.** The full reel pipeline (stages 1–10) including the Visual Witness and Encounter
Reconciler gates runs in **Phase 1**, not Phase 2. Every seed reel the owner will ever watch
is produced by it.

**Why.** ARCHITECTURE §25 and README Phase 1 defer H3, but Phase 1's deliverable requires
"sourced Reels" and the owner ruled out hand-authored content. The invariant that H3 protects
is *"never in the swipe path"* — and seeds are generated offline through the job boundary, so
that invariant holds. Building the seed library any other way would mean building it twice.
The gates come with the pipeline, not after it: an ungated generated reel is exactly the
failure ARCHITECTURE §17.4 exists to prevent.

**Rejected.** Hand-authoring the seed library (proves nothing about the pipeline, and Part B
says the pipeline *is* the product); shipping seeds without Witness/Reconciler (README Law 9).

**What stays in Phase 2.** Generated branches on demand, series, Tier 2 speculation,
world-tick output. Phase 1 generates *offline*; Phase 2 generates *in response*.

**Confirmed-by.** Journeys S-4 and S-5; every `reel_asset` in the seed library resolves to a
`witness_observation` and an `encounter_reconciliation` row.

---

## D-016 | 2026-09-03 | The mockups' content is placeholder; the shipped worlds are the owner's four

**Chose.** The four seed worlds are **Predictive History, Coding, Startups, Anime** (H.1). The
1940 / Filter Room / "The side with more tanks lost" / "Rina" content in the design sets is
the designer's frame-filler. Keep the card grammar, the labels and the microcopy patterns
("checked out · 3 sources", "you carry all of this with you", "we don't count what you never
saw", "Blank is honest") exactly; swap only the content.

**Why.** `docs/design/DESIGN_CONTRACT.md` line 70 suggests reusing 1940 as seed world #1 "so
the shipped app matches the mockups pixel-for-word". `PROMPT_SESSION_00.md` Part E and H.1
override this: the owner chose the four worlds, and Part I lists them under "already decided,
do not re-ask". The later, more specific instruction wins.

**Rejected.** Shipping the 1940 world as seed content (the owner did not choose it, and a
world exists to be one the owner actually wants to fall into).

**Confirmed-by.** `db/seeds/briefs/*.json` contains only the four worlds; a test asserts no
seed brief references the placeholder content.

**Supersedes.** — (resolves a conflict in `docs/design/DESIGN_CONTRACT.md` §"Example content".)

---

## D-017 | 2026-09-03 | Three phases, one order, nothing cut — sequencing is the only freedom

**Chose.** The whole README is the target, built in the README's own order: validation gate →
Phase 1 → Phase 2 → Phase 3 → converge. A later phase is never "deferred"; it is queued behind
proof of the earlier one, and its schema and contracts are designed from the start so nothing
is reshaped when it arrives. Anything that must wait goes in a feature file and `QUESTIONS.md`
with the reason and the phase it is queued for.

**Why.** The owner's instruction is explicit and was reaffirmed under "already decided, do not
re-ask". The failure this prevents is Failure B: a later session sampling the repo, finding
Phase 2 absent, and concluding it was cut.

**Rejected.** Scoping down to a "v1" (the owner ruled it out); building phases in parallel
(each phase's gate evidence is what justifies the next).

**Confirmed-by.** `pnpm state` lists every phase with its status; a phase cannot be marked
started until the prior phase's deliverable has a proof manifest.

---

## D-018 | 2026-09-03 | The H3 endpoint is verified on day one, with `minimax/h3-max-turbo/*` as the named fallback

**Chose.** Keep `fal-ai/minimax-h3-turbo/*` as the production path (the owner chose it and holds
a key for it), but treat it as **unverified until the Phase 0.2 spike proves it**. If the alias
fails, is unpriced at the dashboard, or bills above the Turbo rate, fall back to
`minimax/h3-max-turbo/text-to-video` and `minimax/h3-max-turbo/image-to-video` and record the
switch as a new decision.

**Reference-to-video is a separate, dearer endpoint.** `minimax/h3-max-turbo/reference-to-video`
**does not exist** (404). The only reference path is `minimax/h3-max/reference-to-video` at
**$0.08/s — twice the workhorse rate — plus token-billed references**. Part F's table implies it
sits alongside the $0.04/s workhorse; it does not. Reference-to-video is therefore used only
where a character-heavy shot genuinely needs it, and its cost is estimated at 2× before the job
runs (D-014's pre-flight check).

**Why.** `docs/research/extracts/minimax-h3.md` found the alias renders no pricing block, is not
in fal's "Recently Added", and its page title is literally "Minimax H3 Turbo (Unknown) API on
fal", while its schemas are byte-identical to `minimax/h3-max-turbo`. That is consistent with an
alias, but "consistent with" is not "verified", and the difference is billed to the owner.

**Three schema facts that change the pipeline** (from the live fal OpenAPI schemas, correcting
Part F.2):

1. **`image-to-video` has no `aspect_ratio` field at all.** The output ratio follows `image_url`,
   and when `image_url` is omitted the request is handled as text-to-video at **16:9**. A
   vertical reel therefore requires either `text-to-video` with `aspect_ratio: "9:16"` or a
   genuinely 9:16 keyframe. A non-vertical or missing keyframe silently yields a 16:9 clip.
2. **`text-to-video` and `image-to-video` never return a `seed`.** Only `reference-to-video`
   does. Seed reproducibility depends on the caller generating the integer and persisting it in
   the receipt; it cannot be recovered from the response.
3. **`timings` is nullable** ("Null on routes that do not report backend timings"), so
   `timings.inference` is an optional receipt field, not a required one.

**Also corrected.** `prompt` maxLength is 50,000 on fal (MiniMax direct caps at 7,000 — keep
7,000 as our ceiling); `prompt_expansion_mode` is **required** with default `balanced`; webhook
retries are bounded by result expiry (~6 minutes for results ≥10 KB, not a flat 31 tries);
output URL lifetime is settable per request with the
`X-Fal-Object-Lifecycle-Preference` header rather than only by an account default.

**Confirmed-by.** Phase 0.2 spike `h3-image-to-video` records the resolved slug, the observed
dashboard charge, `expanded_prompt`, and whether `timings` and `seed` came back; a contract test
asserts every submitted `image-to-video` job carries a 9:16 `image_url` or is routed to
`text-to-video`; every `generation_receipt` carries a caller-generated seed.

---

## D-019 | 2026-09-03 | Phase 0.2 spike results — what is now verified rather than assumed

Every claim below was made by a real call on 2026-09-03, recorded in
`docs/research/spike-results.json`. Nothing here is from a doc.

### The fal H3 schemas are exactly as D-018 predicted — all six points confirmed

Read live from `fal.ai/api/openapi/queue/openapi.json` for each slug:

- **`fal-ai/minimax-h3-turbo/*` — all three endpoints exist**, including
  `reference-to-video`. The owner's chosen alias is complete; D-007 stands.
- **`minimax/h3-max-turbo/reference-to-video` → HTTP 404**, confirmed. The non-alias Turbo
  family genuinely has no reference endpoint.
- **`image-to-video` has no `aspect_ratio` field** on either
  `fal-ai/minimax-h3-turbo/image-to-video` or `minimax/h3-max-turbo/image-to-video`. Confirmed
  live. **This is the trap that would have shipped a 16:9 clip into a 9:16 product.**
- **`text-to-video` and `image-to-video` return `video, timings, expanded_prompt` — no `seed`.**
  `reference-to-video` returns `video, seed, timings, expanded_prompt`. Seeds must therefore be
  caller-generated and persisted to be reproducible.
- **`prompt_expansion_mode` is required** alongside `prompt` on every endpoint.
- `resolution` is `480P|768P` default `768P`; `duration` is 5–15 default 5; `prompt` maxLength
  is 50,000 (we keep MiniMax's 7,000 as the working ceiling).

**Still unverified: the price.** The alias renders no pricing block. One 5-second job plus a
dashboard read is the only way to settle it (Q9), and the seed library does not run until it is.

### T2A speech IS covered by the owner's token plan — Q3 answered, no fallback needed

`POST https://api.minimax.io/v1/t2a_v2` with `model: speech-2.8-hd` and `subtitle_enable: true`
returned **110 KB of audio and a `subtitle_file` URL**. Word-level timestamps are given to us.

**Consequence.** D-008's primary path is live: narration is real T2A with real word timings, and
the `kokoro-js` + `whisper-cli` fallback stays unbuilt until something breaks. No pay-as-you-go
key is needed. `minimax_paygo_api_key` can stay absent.

### All three MiniMax text models work on the OpenAI-compatible `/v1` wire

`MiniMax-M2.7-highspeed`, `MiniMax-M2.7` and `MiniMax-M3` all returned 200 with usage reported
(M3 additionally reports `reasoning_tokens` and `cached_tokens`). The token-plan key covers all
three. D-006's routing table is reachable.

**One finding that changes the pipeline: all three models emit `<think>…</think>` blocks.**
A 16-token cap was consumed entirely inside the reasoning block, so no answer survived. Every
structured-output call must therefore either disable thinking or strip the reasoning prefix
before parsing, and every `max_tokens` must budget for reasoning on top of the answer. A schema
call that "returns nothing" will be this, not a schema failure.

### SERPdive is at capacity; Exa and Jina work — which is why D-010 has two indexes

- **SERPdive: HTTP 502 then 503 `server_busy`** on `krill` and `mako`, three retries apart,
  with "failed requests are never billed". **The key is valid** — an intentionally bad key
  returns 401 `invalid_api_key`, ours returns 503 — so this is provider capacity, not our
  account. `POST /v1/search` is its only endpoint; there is no credits endpoint to check.
- **Exa: 200.** Three results for the Turchin query, the first two being the actual *Nature*
  letter and the author's PDF of it — primary sources, which is what it is there for.
  Cost reported inline: `$0.007` for a neural search.
- **Jina Reader: 200**, 45 KB of clean markdown for a Wikipedia article, no key required.

**Consequence for `SearchPort`.** The two-index design is load-bearing, not redundancy theatre:
on day one the primary index was down and the second one answered. The port must treat 502/503
as retryable with backoff and **fall through to Exa rather than failing the research step**, and
every `research_run` receipt records which index actually answered so a later session can see
that the seed library was researched through the fallback.

**Confirmed-by.** `docs/research/spike-results.json`; the search adapter's contract test asserts
a 503 from the primary produces an Exa-answered result rather than an exception.

---

## D-021 | 2026-09-03 | Two steering-system fixes found by the first child session

C.6 says: *"If the loop does not close cleanly, fix the system, not the slice."* The loop did
close, but the child session that closed it reported four rough edges in the machinery. It
correctly declined to fix them — changing the hooks or `journey.mjs` is its own change with its
own gates — so the founding session fixed the two that would compound.

### The stop-gate ratchet

**Was.** `stop-gate.sh` demanded a `<today>`-dated PASS bundle for **every** feature whose
Status is `verified`. Bundles are gitignored (D-014's proof rule), so every session had to
re-run every previously-verified journey to be allowed to end, and a fresh clone started fully
blocked with no way to satisfy the gate except re-running everything.

**Observed, not predicted.** The child session had to run `pnpm journey system-truth` for a
feature it never opened, purely to be allowed to stop. At two features that is a few seconds.
At thirty it is the whole session, and the pressure it creates is toward weakening the gate —
which is the one thing the gate exists to prevent.

**Now.** The stop-gate demands a today-dated passing proof only for features **touched this
session** (dirty in the working tree, or committed since 00:00 today). Untouched verified
features are still audited, by `pnpm proof`, which checks that their newest manifest is a PASS
and is not older than the feature's last change. Nothing stops being checked; the check simply
stops being a treadmill.

**Rejected.** Keeping the ratchet and committing the bundles (they hold screenshots of the
owner's runs; the repo is public). Dropping the check entirely (then `verified` means nothing).

### The ritual demanded a red the machinery could not record

**Was.** Ritual 7 says never write a test that passes against pre-change code. Ritual 4 says a
FAIL is where you stop and report. So demonstrating the red through `pnpm journey` wrote a FAIL
manifest, appended a FAIL evidence line and filled `Divergence` with a divergence that was not
one — **the ritual's most important rule was the single thing the evidence machinery could not
express.**

**Now.** `pnpm journey <slug> --red` runs the spec expecting failure. A genuine failure is
recorded as `journey=RED (expected, pre-change)` in the feature's Evidence and exits zero. An
**unexpected pass exits non-zero**, because a test that passes against unchanged code does not
discriminate and would have proven nothing — that is the real error, and it is now the one the
tool shouts about.

A bug found while testing this: the first implementation wrote the "RED (expected)" evidence
line even on an unexpected pass. Evidence is append-only, so a false line there is permanent —
exactly the fiction the mode exists to prevent. The line is now written only when the red
actually happened, and both directions were tested against a throwaway spec before this was
trusted.

**Still open, recorded by the child in QUESTIONS.md Q11:** two further findings about the proof
mechanism that need their own gates.

**Confirmed-by.** The ratchet fix was verified by simulating a later date, where a verified
untouched feature is no longer demanded; `--red` was verified in both directions — a genuinely
failing spec records RED and exits 0, a passing one reports UNEXPECTED PASS and exits 1 without
writing evidence.

---

## D-020 | 2026-09-03 | A feature is proven by a journey carrying that feature's own slug

**Chose.** A feature's proof is a journey whose slug equals the feature file's name. No feature is
ever proven by another feature's journey. A feature that has no journey of its own does not reach
`verified` — it stays at its prior status and the feature file says why.

**Why.** `scripts/journey.mjs` keys the proof directory, the Evidence line and the Status flip to
the *journey's* slug; `.claude/hooks/stop-gate.sh` keys its check to the *feature file's* name.
The two only meet when the slugs are identical. A gate that names a different feature's journey as
its proof produces a bundle filed under the wrong feature and a feature that can never legitimately
read `verified`. Found by the C.6 child-session test, whose own Gate 4 had exactly this defect: it
said "prove this with `pnpm journey system-truth`", which would have written
`proof/<date>-system-truth/` and flipped a different feature's status while leaving
`system-runtime-facts` permanently unverifiable.

**Rejected.** Extending an existing feature's journey with the new feature's assertions — it parks
one feature's measure inside another's proof and couples them permanently, so changing feature A
means editing feature B's evidence. Leaving a feature at a non-verified status when its journey
lives elsewhere — a null result, and for a C.6 test a failure of the thing being tested. Renaming a
feature file, or folding a feature into an existing feature's file, so that the slugs match — it
produces a green stop-gate by destroying one-feature-per-file, which is the rule this decision
exists to protect rather than to trade away.

**Consequence that is not optional.** A queue stub filed under D-017 has no journey and therefore
cannot reach `verified`. That is correct and intended: `steering/features/truth-node-engine.md` and
`steering/features/system-runtime-abi.md` are the first two features to live in that state.

**Confirmed-by.** Every feature file with `Status: verified` has a proof bundle whose slug equals
the feature file's name.

---

## D-022 | 2026-09-03 | A provider's response can carry a third party's secret — redact at the boundary

**What happened.** The T2A spike stored MiniMax's `subtitle_file` verbatim. That field is a
**presigned Alibaba OSS URL** whose query string carries `OSSAccessKeyId` and `Signature` — a
live credential belonging to MiniMax, written into a file committed to a **public** repo.
GitHub's push protection rejected the push and named the file and line.

**Why my own check missed it.** Before pushing I swept every tracked file for the owner's four
Keychain key values and for `sk-`/`sd_live_`-shaped strings, and it came back clean — correctly.
The credential was not the owner's and did not look like the owner's. **Scanning for your own
keys proves nothing about what a provider handed you.** Any response field that is a URL,
a download link, a callback, or an upload target is a candidate.

**Now.** Redaction lives at the recording boundary in `scripts/spikes/_spike.mjs`, not in each
spike author's judgement:

- a recorded URL loses any query parameter whose name matches
  key/token/secret/signature/sig/credential/password/auth, and **if any matched, the entire
  query string is dropped** — a presigned URL can still authorise on what remains, so removing
  the obvious parameters is not enough;
- key-shaped values (`sk-…`, `sd_live_…`, JWT-shaped) are masked;
- object keys with credential-shaped names are masked whatever their value looks like.

The T2A spike additionally stores only the host and a boolean, never the reference.

**History was rewritten** — `git filter-branch` over all nine commits, `refs/original` deleted,
reflog expired, `gc --prune=now`. Verified by sweeping **every blob in the object store**, not
just reachable commits: zero hits. Nothing had been pushed, so no credential ever reached
GitHub. MiniMax's key was exposed only in a local file and in this session's transcript; the URL
carried an `Expires` parameter, so it is short-lived, and no rotation is owed by the owner.

**The general rule for this repo.** The pre-push sweep checks three things and all three are
necessary: the owner's own key values, credential-shaped strings, and **anything a provider
returned that we chose to persist**. The third is the one that bites, because it does not look
like ours.

**Confirmed-by.** The guard was tested against the exact shape that leaked — a presigned OSS
URL, an `sk-` value, a nested JWT, and a harmless API URL — and redacted the first three while
leaving the fourth intact. GitHub push protection remains the backstop, and it is the only
check in this list that caught the real thing.

---

## D-023 | 2026-09-11 | The unit of generation is the shot, not the reel

**Chose.** A reel is generated as independent shots of 5–15 s (the provider's `duration` range
per D-019), never as one long clip and never as a small number of larger sections. Shots that
do not require visible flow are joined by cuts.

**Why.** Three gains, in weight order. **Failure is isolated** — one bad shot burns one shot, not
the whole generation. **Failure is caught cheap** — a shot that is wrong at the keyframe stage
dies at $0.15 instead of $0.32. **Independent shots generate in parallel**, which is the only
latency lever available, since per-call latency is not controllable. Splitting into ~3 larger
sections inherits every seam and identity-drift problem of per-shot splitting with none of these.

**Rejected.** One clip per reel (a single failure burns the entire generation, and D-014 already
assumes 4–6 shots). Splitting into ~3 sections. Best-of-N whole reels — selection is not
correction; against a wrong brief it picks the best of N wrongs, and ViMax's ablation puts k=2 as
sufficient with 3–4 adding nothing.

**Confirmed-by.** No `generation_receipt` for a video job carries a `duration` above the
endpoint's maximum; every reel resolves to at least four clip receipts, matching D-014's 4–6
shots. A journey in which one shot fails every gate and the reel's other shots remain accepted
assets — if a single shot failure discards passing shots, the unit is not the shot.

---

## D-024 | 2026-09-11 | Three paid clip takes per shot, counted in takes, on three separate counters

**Chose.** A shot may consume **3 paid clip takes** — one initial plus two retries — before it is
marked `failed`. Counted in **takes**, never in retries. Three counters that must not share:
clip takes (3 per shot), keyframes (fixed by policy, unconditional, not retries), and provider
transient errors (`maxAttempts` with backoff). Takes may span strategies: two failures on one
strategy trigger at most one alternative.

**Why.** This is D-014's "retries ≤ 2 per shot" restated in takes — **the same policy in
different units, and not a change to it.** It is written in takes because "3" read as three
*retries* yields four takes and breaches the $3.00 per-reel cap; the unit is where the bug lives.
Without a cap, one unachievable shot consumes the whole reel budget alone, and the surveyed
evidence is that retry-until-pass mostly burns money. The counters are separate because a
provider 500 is not a bad picture and is often unbilled — charging it to the take cap kills a
shot that was never generated.

**Note, not a change.** The per-reel $3.00 cap binds long before this one does: at $0.32 a take
a reel affords roughly two clip retries *in total across all shots*, where this cap would permit
ten. The pre-flight check is the control that matters; this is a backstop.

**Rejected.** A cap of 4 (breaches $3.00 in the worst case). A cap of 2 (considered and reverted;
would also have required amending `BUDGET.md`). Counting in retries (the off-by-one above).
Sharing one counter across takes and transient errors.

**Confirmed-by.** A test that a shot with three failed takes is marked `failed` and that no
fourth video job is submitted for it. A test that N consecutive provider transient errors leave
the take counter unchanged. `pnpm cost` exits non-zero on any reel whose receipts total over
$3.00 — which fires first if either counter is wired wrong.

---

## D-025 | 2026-09-11 | At the take cap: label, then hold the gated keyframe, then fail the reel

**Chose.** When a shot exhausts its take cap, workflow mode applies fixed policy in this order,
by failure class:

1. **soft failure** (style adherence, camera not exactly as asked) → `accept_with_label`, with
   the verdict recording why;
2. **picture right, motion broken** (freeze, morph, artifact) → hold the **gated keyframe** as a
   `still` for the shot's duration, with a slow push;
3. **keyframe never passed, or `mustShow` unmet** → **fail the reel**; publish nothing.

Every one of these is labelled on the shot, in the verdict and in the receipt, and is queryable
afterwards.

**Why.** The still-hold is the useful case and it is nearly free. The keyframe has already passed
its gate, so composition, identity and `mustShow` are witness-confirmed; what failed is motion.
Holding a verified image preserves the planned content, keeps narration in sync because the
duration is exact, and costs **$0** — the primitive already exists as `02-THE-CUT` §2.3's `still`
clip, implemented with ffmpeg `zoompan`. Workflow mode is headless with no agent to consult, so
this must be policy rather than a runtime judgment.

**Rejected.** *Cutting the shot* — narration is a separate T2A track under D-008, so removing
picture desynchronises every downstream beat from the audio; that is a broken reel, not graceful
degradation. *Degrading the brief and retrying* — dropping a failing `mustShow` is the pipeline
silently lowering its own standard, which is what gates exist to prevent and what `BUDGET.md`
forbids. *`accept_with_label` rescuing a failed `mustShow`* — a label fixes framing, not
substance.

**Confirmed-by.** A test that a reel containing a still-held shot carries the label on the shot,
the verdict and the receipt, and that a query for "reels containing a held shot" returns it — if
the degradation is not queryable it was silent, which is the failure this entry exists to
prevent. A test that `accept_with_label` over a failed `mustShow` is refused. A test that no
assembly op removes a shot from a reel whose narration track is already timed.

---

## D-026 | 2026-09-11 | Reference semantics live at the image layer; the image model must accept references

**Chose.** A clip's relationship to its keyframe is **first-frame**, not loose reference.
Identity work that needs "same subject, new composition" is done at the **image** stage: a
canonical reference is passed to the image model, which composes that shot's opening frame, and
that composition is what the video endpoint receives. `reference-to-video` is not used in Phase 1.
**The configured image model must accept reference images** — this is a requirement, not a
preference.

**Why.** MiniMax exposes three shapes and the one that treats an image as a free reference is
priced out: `reference-to-video` is h3-max only at **$0.08/s plus unquantified token-billed
refs**, putting a 40 s reel at **$3.20 before a single keyframe** — over D-014's $3.00 cap — and
it is off D-007's permitted path. Composing at the image stage buys the same semantics for a flat
$0.15 per shot instead of 2× on every second of video. The requirement on the image model follows
directly: without reference input there is no way to carry identity across shots at all, and the
subject-keyed keyframe design collapses.

**Consequence worth recording.** Because `image-to-video` starts at the keyframe, the keyframe is
on screen at t=0 — a bad keyframe is not merely a bad seed, the viewer sees it. That is the
concrete reason D-014's "keyframes judged before animating" earns its place.

**Rejected.** `reference-to-video` for Phase 1 — **parked, not dead**; if the per-reel cap rises
or h3-max pricing moves, this reopens and changes the design substantially. Recorded so a later
session knows it was priced out rather than overlooked.

**Unverified, deliberately not relied on.** FLF2V (first-and-last-frame conditioning) would give
control over where a clip ends as well as where it starts, on the cheap endpoint. D-019 records
only `text-to-video` and `image-to-video` for h3-turbo. Nothing in this entry depends on it.

**Confirmed-by.** A contract test that no `generation_receipt` names a `reference-to-video` or
h3-max endpoint while D-007 stands. A startup capability assertion that the configured image
model advertises reference-image input, refusing to start if it does not — a silent downgrade to
a model without references would produce plausible-looking reels with drifting identity, which no
downstream gate reliably catches.

---

## D-027 | 2026-09-11 | Phase 1 keyframes use Config A — one canonical, two derived, two bare shots

**Chose.** For Phase 1 seed generation, a reel's keyframe plan is **Config A**: one **canonical**
subject generated best-of-2 (2 image calls), **two derived** keyframes composed from it (2 calls)
— **four image calls planned, $0.60** — with the reel's remaining two shots generated
`text-to-video` with no keyframe. Two of the six permitted image calls are left unspent at plan
time and held as reserve: one for a canonical that fails best-of-2, one for a set-consistency
repair.

**Scoped to Phase 1.** Phase 2 on-demand branches are explicitly left open and this entry does
not bind them.

**Why.** Phase 1 seeds are generated offline (D-015), so latency has no value there — and latency
is Config B's entire case. A and B both complete in ~41 s, because extra keyframes sit inside an
existing wave rather than after it; B's extra $0.30 therefore buys a second independently pinned
subject at zero time cost. That trade only pays when someone is waiting, which is Phase 2.

Against it, B spends all six permitted image calls before anything has failed. A canonical that
fails its gate needs a seventh, pre-flight refuses it, and the reel dies with no repair path
(T-1). A plans four and holds two, which also closes **C-5** — whether a repair call comes out
of the six — without moving the cap.

Deciding per phase rather than globally: nothing forces one answer now, and Phase 2's answer
depends on latency histograms that do not exist. Every latency figure in this design descends
from a single 7 s / 2.5 s sample taken 2026-09-03 (T-6), and image-generation latency has never
been measured at all.

**Rejected.** **Config B** (2 canonicals, 6 calls, $0.90) — worst case needs 7 calls against a cap
of 6, leaving a failed reel with nothing to salvage; its only advantage is unpriced until Phase 2
exists. **Config C** (1 canonical + 1 state keyframe, 5 calls, $0.75) — costs $0.15 more than A to
retain a single reserve slot instead of two, and the within-shot state-change case it serves is
C-6, still open. **Config 0** (no keyframes, $1.60, 19 s) — cheapest and by far the fastest, and
buys no identity consistency, no cheap kill at the keyframe stage, and no blast-radius protection;
consistency is priced at +$0.60 and +22 s and is worth it. **Raising the image-call cap from 6 to
8** — the way to make B safe; not needed once A is chosen, and raising a cap to fit a config is
the wrong direction of fit. **One keyframe config for all phases** — see above.

**Confirmed-by.** No Phase 1 reel's receipts carry more than 6 image calls, and no Phase 1 reel
*plans* more than 4 — a plan of 5 or 6 means subject-keying or the config has drifted. A journey
in which the canonical fails best-of-2: the reel still completes having spent a 5th call, and a
6th remains available to a consistency repair within the same reel. `pnpm cost` exits non-zero on
any reel whose receipts total over $3.00, which fires if the reserve is spent as plan.

**Depends on.** Config A is stated in the vocabulary of S-2 (best-of-2 keyframes, retry clips) and
S-5 (keyframes keyed to subjects; canonical and derived tiers), **neither of which is yet a
decision.** This entry presumes both. If either is later ratified in a different shape, this one
must be revisited rather than silently reinterpreted.

---

## D-028 | 2026-09-11 | The image model is a registry with a configured default, not one hardcoded model

**Chose.** `ImagePort` resolves its model from a **closed registry of admitted entries** with one
configured default, overridable per call. No model slug is hardcoded at a call site. Each entry
declares, as data: the fal slug, its **rate and how the rate is computed** (flat per image, or
per-megapixel of input *and* output), maximum reference images, supported aspect ratios, and
resolution tiers with their multipliers.

**Admission has two hard gates**, both asserted before an entry may be configured, not assumed:

1. **Accepts reference images** (D-026) — without it the derive-from-canonical step of D-027 has
   no mechanism.
2. **Emits true 9:16.** `image-to-video` has no `aspect_ratio` field, and a non-vertical
   `image_url` yields a **16:9 video with no error** (D-019's schema notes). This requirement
   fails silently, so it is checked on the produced frame, not trusted from the entry.

Four entries are admitted at the verified rates in `BUDGET.md` (READ 2026-09-11):
`nano-banana-pro/edit` $0.15, `nano-banana-2/edit` $0.08, `seedream/v5/lite/edit` $0.035 (9:16
undocumented — must pass the frame assertion before use), `flux-2-pro/edit` ~$0.03–0.06.

**Scoped to the image layer.** **D-007 stands unchanged**: `fal-ai/minimax-h3-turbo/*` remains
the only video path, hard-locked. This entry does not make video pluggable and does not supersede
D-007.

**Why.** Three reasons, in weight order.

**The axis that separates these models has never been measured.** The verified spread is $0.14 to
$0.60 per reel at D-027's four calls — about 1.4 clip takes. flux beats nano-banana-2 by $0.11 a
reel, one third of a single clip take ($0.32). Price therefore does not separate three of the four
candidates; identity retention does, and that is M-1, the gate pass rate, which has never been
measured on any of them. **Hardcoding a model now would be committing on the one axis with no
evidence**, and a keyframe that fails costs a $0.32 clip downstream, not $0.08.

**Pre-flight has to price whatever is configured.** D-014's cap is enforced before spend (I-1).
If the rate is a constant in code, swapping the model silently makes every estimate wrong in the
direction that overspends. Carrying the rate in the entry is what keeps the cap honest.

**It turns the bake-off into a config switch.** Deciding O-4 / C-8 properly means running the
same reel under several models and comparing. With a registry that is changing one value; without
it, a throwaway script whose results describe code that was never shipped.

**This does not pick the default.** O-4 / C-8 stays open and is now narrowed to "which entry is
the default first", answerable by a bake-off costing about $1.06 across the three plausible
candidates — authorized as a provider spike by `PROMPT_SESSION_00` §0.2, and not blocked by Q9,
which blocks the seed library rather than spikes.

**Rejected.** **Hardcoding one model** — the shape every prior document assumed:
`PROMPT_SESSION_00` names nano-banana-pro in three places and `05-PROVIDERS-AND-ENGINES` defaults
`"image": {"default": "fal:nano-banana-pro"}`. It locks a 4× rate spread and an unmeasured quality
ordering at the moment of least information, and nano-banana-pro is the dearest of the four.
**An open plugin API taking arbitrary user-supplied models** — overbuild for a five-person app,
and it admits models that fail the silently-failing 9:16 requirement. The registry is closed on
purpose. **Per-model price constants in code** — breaks pre-flight the first time the default
moves. **Making the video model pluggable too** — D-007 is binding, the alternatives were priced
out in D-026, and one provider path is what keeps receipts comparable.

**Confirmed-by.** A contract test that no image call names a slug absent from the registry. Every
image `generation_receipt` carries the model slug **and the rate applied**, and `pnpm cost`
recomputes totals from receipts rather than any constant — it exits non-zero if a recomputed reel
breaches $3.00. A test that changing the configured default changes pre-flight's estimate: an
unchanged estimate means a rate is hardcoded somewhere. A startup assertion that the configured
entry advertises reference-image input, refusing to boot otherwise (this is D-026's `Confirmed-by`
made concrete). A dimension assertion on every produced keyframe — a frame that is not 9:16 fails
the keyframe gate instead of reaching `image-to-video`, where it would silently produce a
landscape reel that no downstream gate catches.

---

## D-029 | 2026-09-11 | Keyframes key to subjects, one collapsed tier, selected by rank under a cap

**Chose.** Three things, together, because each is unsafe without the others.

**1 · A keyframe belongs to a subject, not a shot.** Shots showing the same thing share one. The
pool is built at plan time (L1), **before** shots are allocated — otherwise shot 3 cannot know
shot 1 already made a usable image of the same subject, and reuse is impossible by construction.
Props are named in L1's manifest and deduped there, never created at shot time. Scope is **per
reel, not per world** (owner's ruling 2026-09-10: reels sharing a visual vocabulary go stale, and
freshness beats the ~3× amortization). Heroes may be an **empty** tier — a coding reel plausibly
has no character, and the schema must allow zero rather than assume a cast.

**2 · The two tiers collapse into one.** Every generated image is **frame 1 of a real shot**. A
canonical serves both roles at once: the opening frame of its own shot, *and* the reference that
derived keyframes are composed from. **No image is generated purely as a reference that the
viewer never sees.** Solid backgrounds — black, a flat colour, a simple gradient — are an ffmpeg
`color` source at $0, never a model call, and never occupy a slot.

**3 · Subjects are selected by rank under a cap (this answers O-11).** Deterministic, at plan
time:

1. Enumerate every subject in L1's manifest — heroes, settings, props **and the reel's topic**,
   all competing on equal terms.
2. **Eligibility floor:** a subject must appear in **≥2 shots**. A subject appearing once is
   never eligible.
3. Rank eligible subjects by shot count, descending. Ties break by earliest first appearance,
   then by manifest order — the rule must be reproducible or pre-flight cannot price it.
4. **Rank 1 becomes the canonical**, generated best-of-2, and is frame 1 of its first shot.
5. The remaining planned image calls (two, under D-027) buy **derived** keyframes for the
   next-ranked subjects, one each.
6. Every shot not covered is `text-to-video` **with an explicit `aspect_ratio: 9:16`**.
7. Plan budget is 4 calls; hard ceiling 6; two held in reserve (D-027).

**The topic competes like everything else.** It gets no guaranteed slot.

**Why.**

**The collapse resolves a live contradiction, it does not create one.** `VideoGenerationFlow.md`
§3's worked example and `contentions.md` §4.2's Config A were two different reels both labelled
S-5 — 6 calls at $2.50 against 4 calls at $2.20. D-027 ratified the 4-call one, and its
`Confirmed-by` forbids planning more than 4, which §3's example breaches on its face. Collapsing
makes the ratified number the true one. Independently: paying for an image the viewer never sees
is waste when that same image can be an opening frame, and §3 already identified this as ViMax's
own trick. It was filed as "an optimization to measure, not an assumption"; D-027 assumed it, so
this entry makes it structural and records the cost of doing so as a trap.

**A threshold cannot bound spend; only a rank plus a budget can.** "≥2 shots" is a *filter*. A
five-shot reel can hold three subjects each appearing twice — all three pass, and three canonicals
at best-of-2 is 6 image calls before a single derived frame: past the plan budget of 4 and sitting
on the hard ceiling with no reserve. Ranking always lands on 4 regardless of manifest shape, which
is what makes it enforceable at pre-flight (I-1). The owner's "≥2 shots" survives as the
eligibility floor inside the ranking rather than as the rule itself.

**A guaranteed topic slot would spend 25% of the image budget pinning something that cannot
drift.** Consistency is a property of recurrence. A subject appearing in one shot has nothing to
be consistent *with*, so a keyframe buys it only composition, which the prompt already supplies.

**Rejected.** **Two live tiers**, references never sent to the video model (§3's worked example:
6 calls, $0.90, reel $2.50) — contradicts D-027, and buys images no viewer ever sees. **"≥2
shots" as the selection rule** — a filter, not a cap; cannot bound spend; leaves the §3 ceiling
unenforceable. **A guaranteed keyframe for the reel's topic** — 25% of the image budget on a
non-recurring subject. **Keyframes keyed to shots** — the original error, $3.10 against D-014's
$3.00 before any retry. **Per-world reference scoping** — cheaper by ~3× and rejected on
staleness (owner's ruling). **Letting the planner decide by taste** — not reproducible, so not
priceable at pre-flight.

**Confirmed-by.** A plan test that the rule is deterministic: the same manifest yields the same
keyframe plan and the same call count every time — non-determinism means pre-flight cannot price
the reel. No plan contains a keyframe for a subject appearing in fewer than two shots. No Phase 1
plan exceeds four image calls (D-027). **A test that no generated image is an orphan** — every
image is frame 1 of some shot; an image that reaches no shot means the tiers did not collapse.
Every keyframeless shot's `text-to-video` call carries an explicit `aspect_ratio: 9:16`; omitting
it yields a 16:9 clip silently (D-019, D-028). A shot on a solid background produces an ffmpeg
receipt and no `generation_receipt`.

**Risk accepted, recorded as T-8.** The canonical now serves two masters: it must be a good
opening frame for its own shot *and* a good reference for the frames derived from it. A
composition that is strong as a shot opening — tight, off-centre, subject partly occluded — can
be a poor reference. §3 flagged this as something to measure; collapsing the tiers makes it
structural, and nothing has measured it.

---

## D-030 | 2026-09-11 | Best-of-2 on the canonical only; single on derived; none on text-to-video shots

**Chose.** The selection policy across the whole keyframe pool:

| | Policy | Calls |
|---|---|---|
| **canonical** (rank 1, D-029) | **best-of-2** — two candidates generated, one selected | 2 |
| **derived** | single call each; regenerated only on gate failure | 2 |
| shots with no keyframe | `text-to-video`; no candidates, no selection | 0 |
| clips | generated once; retried only on gate failure, under D-024's three-take cap | — |

Four planned image calls, matching D-027 exactly. This ratifies **S-2 as amended** and answers
**O-12**.

**Why — not latency, and not blast radius alone.**

The justification S-2 inherited from `03-HOW-IT-WORKS` §7.1 does not survive the rates.
**Latency** buys nothing: D-015 generates Phase 1 offline, so wall-clock has no value in the seed
library and the free-parallel-candidates argument is worth $0 here. **Cost** argues the other way
outright: best-of-2 is always two calls, while single-with-retry is one call plus p(fail) calls,
which is cheaper for every failure rate below 100%. **On cost alone, best-of-2 loses
unconditionally.**

What it actually buys is **selection**. Gate 1 is pass/fail, so retry yields the *first passing*
image whatever its quality above the bar. Best-of-2 yields a *choice between two passing images* —
the **only point in the pipeline where something is chosen rather than merely accepted**, and the
last such point before money is committed to clips.

That is worth paying for on the canonical and nowhere else, because of **T-8**. D-029 collapsed
the tiers, so the canonical must now be both a good opening frame *and* a good reference, and **no
gate tests reference quality**: Gate 1 covers technical, text and witness-lite, none of which asks
whether derived frames will compose well from this image. Selection is the only lever that exists
at that point.

**Blast radius, restated correctly under D-029.** A bad canonical takes its own shot plus both
derived frames and their shots — **three of five**. A bad derived frame takes one. That 3:1
asymmetry is why the spend concentrates on the canonical instead of spreading evenly.

**Limits, recorded rather than glossed.** *Selection is not correction.* D-023 rejected best-of-N
whole reels because "against a wrong brief it picks the best of N wrongs", and the same holds
here: best-of-2 addresses stochastic variance and never systematic error in the brief or the
manifest. ViMax's ablation puts k=2 as sufficient with 3–4 adding nothing, so 2 is the ceiling as
well as the choice.

**Rejected.** **Single everywhere with retry-on-failure** (3 planned calls, 3 held in reserve) —
cheaper in expectation and the strongest rival; rejected because it surrenders the pipeline's only
selection point at exactly the place T-8 says a choice is needed, to buy a third reserve slot that
D-027's two already cover. **Best-of-2 on derived frames as well** (6 calls) — exceeds D-027's
plan budget of 4, sits on the hard ceiling, leaves no reserve: T-1's failure mode with extra steps.
**Best-of-2 on every shot's keyframe** — S-2's original shape, $3.10 against D-014's $3.00 before
any retry; the error D-029 exists to correct. **Best-of-3 or more** — ViMax ablation. **Retrying
clips speculatively rather than on gate failure** — D-024 binds takes to failures.

**Left open as O-16 — what "better" means.** Nothing in the design defines the selection
criterion. §3 says "the better is selected" and names no judge. **Best-of-2 without a criterion is
paying twice for a random draw**, so this is the load-bearing half of the policy and it is *not*
settled here. Candidates: the witness model; an embedding comparison against the manifest's
declared subject; a deterministic technical score. It must be answered before any keyframe stage
is implemented.

**Confirmed-by.** A plan test that exactly one subject per reel is generated best-of-2, and that
it is always rank 1 (D-029) — two best-of-2 subjects means the policy or the ranking drifted. A
test that a derived keyframe issues exactly one call unless its gate fails. No image receipt
precedes a `text-to-video` shot. Every reel's planned image calls total 4 (D-027). **A test that
the discarded best-of-2 candidate is recorded** — the losing candidate is real spend and must
appear in receipts and count against the cap, or `pnpm cost` under-reports every reel by one image
call.

---

## D-031 | 2026-09-11 | Best-of-2 selects by a weighted score with vetoes, and reference quality outranks composition

**Chose.** The criterion D-030 left undefined (O-16). Candidates are ranked by a **score** — one
number per candidate, **higher wins**:

```
score(c) = veto(c) × Σ wᵢ · normalise(paramᵢ(c))        higher wins
veto(c)  = 0 if the subject is clipped by the frame edge
         = 0 if the number of subjects present is wrong
         = 1 otherwise
```

**It is a score, not a cost, and the word matters.** A cost function is conventionally minimised.
This one is maximised. **T-3 exists in this repo because "3" meant takes in one document and
retries in another**; a sign convention left implicit is the same bug with a different unit, and
an `argmin` would silently keep the worse candidate on every reel with nothing failing.

**Terms come from both sides of the existing gate split.** Deterministic sensors own pixels —
sharpness, exposure, subject bounding-box completeness, frame-edge clipping. The model is asked
**only closed yes/no questions** — "is the face fully visible", "is the subject occluded", "how
many subjects are present". **No open "which is better" call exists anywhere in the pipeline.**

**Five rules that make it behave:**

1. **Every term normalises to 0–1 before weighting.** Sharpness is a large unbounded number and
   "face visible" is a bit; summed raw, sharpness *is* the score.
2. **The score ranks; it never admits.** Gate 1 stays binary and runs first. Scoring orders
   survivors only. A score that could admit lets a very sharp picture of the wrong subject win.
3. **Weights live in config, not code.** Nobody has data for them (see the residual below).
4. **Ties break deterministically — first-generated wins**, matching D-029's tiebreak precedent.
5. **Model terms run at temperature 0, and every term's value is recorded in the receipt**, so a
   score can be replayed and audited rather than trusted.

**Reference quality is weighted above shot composition.** Where the two conflict — a tight,
dramatic crop being the better opening frame and the worse reference — the reference wins.

**Why.**

**Open aesthetic comparison is the one question the repo has already measured judges failing.**
`VideoGenerationFlow.md` §1 cites Artifact-Bench: multimodal judges score **under 10% on
fine-grained artifact detection, 47.5% for the best model against 87.7% for humans**. "Which of
these two is better" is that task. The design's existing rule — *deterministic sensors own the
pixels, the model is asked only closed semantic questions* — is applied at every gate and was
missing at the only selection point. This applies it there.

**Reference-first is T-8 resolved by the same arithmetic that produced D-030.** The canonical's
composition affects **one** shot. Its reference quality affects **three of five** — its own, plus
both derived frames and their shots. That is the identical 3:1 asymmetry that put best-of-2 on the
canonical in the first place, and it points the same way here.

**Vetoes exist because some defects are not compensable.** In a pure weighted sum, enough
sharpness outvotes a subject clipped by the frame edge. A clipped or miscounted subject is not a
worse picture of the right thing — it is a picture of the wrong thing, and a reference derived
from it propagates the error into every frame composed from it.

**Rejected.** **An open "which is better" model call** — Artifact-Bench, above; a 47.5% judge on
the pipeline's only selection point. **Code-only deterministic scoring** — measures whether a
picture is *sharp*, never whether it is the *right* picture. **Embedding comparison against the
manifest's declared subject**, one of O-16's original three candidates — **circular for the
canonical**, which is by construction the first image of that subject that exists, with nothing to
compare against and a manifest holding words rather than pixels. Retained downstream, where it
does work: policing drift of derived frames against the canonical. **A pure weighted sum with no
vetoes** — makes a clipped subject compensable. **Composition-first weighting** — optimises one
shot at the expense of three. **A minimised cost function** — the sign hazard above. **Random or
first-passing tiebreak** — breaks plan replay, against D-029.

**Confirmed-by.** A test that a candidate triggering either veto scores exactly 0 and never wins,
whatever its other terms. A test that no candidate failing Gate 1 is ever scored. **A replay
test**: the term values recorded in a receipt reproduce the recorded score exactly — a mismatch
means a term went unrecorded or the function changed without a decision. A determinism test: the
same two candidates under the same weights pick the same winner twice. A test that changing a
weight in config changes the winner on a fixture where terms differ — if it does not, the weights
are hardcoded. **Every keyframe receipt carries both candidates' full term vectors and scores, not
only the winner's** — D-030 already requires the losing candidate's *spend* to be recorded; without
its terms, the reason it lost is not.

**Residual, still open.** This decides the **shape** of the criterion, not its **values**. The
parameter list and the weights are unmeasured, and tuning them needs the same gate-pass-rate data
as M-1. They are provisional until measured, which is exactly why rule 3 puts them in config. The
one thing that is not provisional is the ordering: reference quality above composition.

---

## D-032 | 2026-09-11 | Both best-of-2 prompts render one manifest entry and differ only on a declared axis

**Chose.** The two candidate prompts D-030 generates for the canonical are **two renderings of a
single L1 manifest entry**, not two independently written prompts.

- The **manifest is JSON, schema-validated**, and is the source of truth. Prompts are strings
  rendered from it; receipts reference the manifest entry, not the prose.
- **Everything the manifest constrains is identical across both prompts. Variation is permitted
  only where the manifest is silent** — and only along **one axis, declared in the manifest
  entry** (a `varyOn` field; framing is the expected default).
- A canonical manifest entry **without** a declared axis fails schema validation.
- **Both prompts and the declared axis are recorded in the keyframe receipt**, alongside D-031's
  per-candidate term vectors.

**Why.**

**It turns C-7's boundary from a matter of discipline into something checkable.** C-7 asked how
much the two prompts should differ and answered "small variation is probably right", noting in its
own text that *probably* was doing real work. Rendering both from one manifest entry replaces the
judgement with a structural guarantee: drifting into *two ideas* is precisely a prompt violating
the manifest, and that is detectable by comparing constrained fields. The failure mode stops being
a thing we must remember and becomes a thing a test catches.

**The declared axis closes the correlated-failure hole that killed the alternatives.** Seed-only
variation cannot rescue a *prompt-induced* failure — if the prompt is what is wrong, both draws
are wrong the same way, which is the exact failure best-of-2 exists to cover. Variation left to
the model's discretion is no better: it may emit two near-identical prompts (seed-only by
accident, paying twice for one draw) or vary along an axis **D-031's score cannot see**, in which
case the score sorts noise rather than choosing. Declaring the axis guarantees the variation
exists *and* lands where the score measures — which is what makes D-030 and D-031 worth their
money rather than merely defensible.

**The mechanism already exists in this design.** T-2 requires the manifest to declare intended
differences so the set-consistency gate does not flag them as defects. This is the same field
doing the same job a second time: the manifest states what is *supposed* to differ, and everything
else is held.

**It costs nothing.** `contentions.md` §4.1 prices the plan call at ~$0; a second rendering of the
same entry is tokens, not an image call. The four-call budget of D-027 is untouched.

**Rejected.** **Seed-only variation, identical prompts** — safest against idea-drift and unable to
rescue the one failure best-of-2 is for; also leaves D-031's score nothing on-axis to rank.
**Variation left to the model, undeclared** — may not vary at all, or may vary where the score is
blind. **Two independently authored prompts** — the canonical defines the look for every frame
derived from it, so idea-drift here propagates to three of five shots. **A free-text brief instead
of schema'd JSON** — "identical wherever constrained" is only checkable if the constraints are
fields; prose makes the rule unenforceable and the receipt unauditable. **Varying on more than one
axis** — with two candidates and a multi-axis difference, the score cannot attribute the win, so
nothing is learned for tuning the weights D-031 left provisional.

**Confirmed-by.** A schema test that a canonical manifest entry lacking a declared axis is
rejected before any paid call. A test that both rendered prompts are identical on every field the
manifest constrains. A test that they differ on the declared axis and on nothing else. The
keyframe receipt carries both prompts, the declared axis, and both candidates' term vectors — so
the record shows not only which candidate lost but what differed and how it scored. Manifest
validates against its schema before pre-flight prices the reel.

**Residual, still open.** Which axis is the right default is unmeasured (framing is the expectation,
not a finding). **Who renders the two prompts** — the planner model or KnowScroll — is O-2/O-3,
both open; this entry constrains the output regardless of who produces it.

---

## D-033 | 2026-09-11 | The clip prompt is composed at L3 from the manifest and Gate 1's observations

**Chose.** A shot's video prompt is composed **at L3, after its keyframe is gated** — not at L1 —
from exactly two inputs:

1. the **L1 manifest entry** — shot brief, `camera`, `duration`, `mustShow` / `mustNotShow`;
2. **Gate 1's recorded observations of the gated keyframe** — the witness-lite output already in
   the verdict. **No second vision call is made.**

**Acceptance criteria stay at L1.** The criteria are the test; the prompt is an instruction.
Criteria early, instructions late.

**Three riders, part of this decision:**

- **`camera` is a closed enum, not prose.** MiniMax publishes the vocabulary and it is the only
  one the model honours: *Zoom In / Zoom Out, Push In / Pull Out, Pan Left / Pan Right, Truck Left
  / Truck Right, Tilt Up / Tilt Down, Pedestal Up / Pedestal Down, Arc Shot, Tracking Shot, Static
  Shot, Shake Slightly / Shake Strongly, POV, Roll Clockwise / Roll Counterclockwise.* Free-text
  camera direction fails schema validation.
- **`expanded_prompt` is recorded in every video receipt.** fal rewrites the prompt before
  generating (`prompt_expansion_mode`, `balanced` per `05-PROVIDERS`) and returns the rewrite.
- **A retry prompt additionally consumes the failed take's verdict.** D-024 allows three takes and
  states that takes may span strategies; a retry that cannot see why the previous take failed is a
  re-roll, not a retry.

Shots with no keyframe are `text-to-video` and carry an explicit `aspect_ratio: 9:16` (D-029);
this is the stage that applies it.

**Why.**

**Gate 1 admits; it does not guarantee fidelity to the plan.** D-025 established
`accept_with_label` for soft misses — its own worked example is "camera not exactly as asked". So
the keyframe on disk can legitimately differ from what L1 imagined. A prompt authored at L1
therefore describes a frame that may not exist: plan "the hero turns left to face the door", get
back a gated, labelled keyframe with the hero already facing left, and the instruction is now
incoherent from frame 1. **That mismatch surfaces at the $0.32 clip instead of the $0.15 image** —
the exact inversion of the cheap-kill principle D-023 and D-014 are built on.

**Reuse beats re-look, and not mainly on cost.** A fresh vision pass over the same keyframe can
**disagree with Gate 1's**, leaving two records of what one frame contains and no rule for which
wins. Reusing the verdict means a single description of that frame exists and everything
downstream cites it — which is also what makes the receipt chain auditable rather than merely
voluminous.

**Late authoring does not violate "briefs are tests: written before generation."** That principle
governs acceptance criteria, which stay at L1 and are still written before anything generates.
Pre-flight still prices a complete plan, because a plan is priced in calls, not in prose.

**Camera as an enum removes a documented failure generator.** The vocabulary is published and
closed; off-vocabulary direction is precisely the soft failure D-025 uses as its example, and a
soft failure consumes a take.

**Without `expanded_prompt` there is no record of what the model was actually asked** — only what
was asked of fal. For a design whose entire gate philosophy is auditability, that is a hole in the
chain at the most expensive step.

**Rejected.** **Authoring the clip prompt at L1 from the storyboard alone** — describes an
imagined frame, and pays for the mismatch at clip prices. **A fresh vision call on the gated
keyframe** — costs a call and, worse, manufactures a second possibly-conflicting description of
one frame. **Moving acceptance criteria to L3** — briefs are tests and must precede generation.
**Free-text camera direction** — off-vocabulary terms burn takes. **Recording only the submitted
prompt** — leaves the provider's rewrite unrecorded. **Retrying with an unchanged prompt and a new
seed** — a re-roll dressed as a retry, against D-024's "takes may span strategies".

**Confirmed-by.** A test that no video job is submitted for a keyframed shot whose keyframe has no
recorded Gate 1 observations. A test that the clip-prompt stage issues **no** vision call — the
frame is read from the verdict, never re-examined. Every video `generation_receipt` carries
`expanded_prompt`; one without it fails. A schema test that `camera` is the closed enum and free
text is rejected before any paid call. Every `text-to-video` call carries `aspect_ratio: 9:16`. **A
test that take 2's prompt differs from take 1's whenever take 1 failed a gate** — an identical
prompt proves the verdict was never consumed.

**Note, not a constraint.** fal's schema permits a 50,000-character prompt but the practical
ceiling through the expander is recorded as ~7,000 (INFERRED, `extracts/minimax-h3.md`). Nothing
here approaches it; it is written down so a later composer that concatenates verdicts does not
discover it the expensive way.

**Residual, still open.** **Who** composes the prompt — the planner model or KnowScroll — is
O-2/O-3, both open. This entry constrains the inputs, the timing and the record regardless of who
does it.

---

## D-034 | 2026-09-11 | Epistemic and cinematic are separate layers of one engine, enforced by drift

**Chose.** The manifest is authored by **two layers of the same pipeline**, with a boundary
between them that `pnpm drift` enforces. This answers **O-2** and **O-3** together.

**The epistemic layer authors, before planning runs:**

- the script with its per-sentence `claimRefs` (D-008's claim→sentence mapping);
- `mustNotShow`, derived from depiction permissions;
- the beats and the encounter's intent.

**The claim-derived `mustShow` entries are computed from the script by code**, not hand-authored
a second time. One source; the criteria cannot drift from the sentences they check.

**The planning layer authors the cinematic fields:** shot count and order, `camera` (D-033's
closed enum), `duration`, framing, and which subject appears in which shot.

**Additive only.** The planning layer may **add** cinematic acceptance criteria. It may **never
weaken or remove** an epistemic one.

**Ranking and `varyOn` are computed by code from the manifest, never chosen by a model.** D-029
specifies an exact algorithm — rank by shot count, ties by earliest first appearance then manifest
order — and its `Confirmed-by` requires the same manifest to yield the same plan every time. A
model asked to rank does not do that twice running. The model *names* subjects and which shots
reference them; **code ranks**.

**This is a module boundary, not a product boundary.** **C-11 — whether Cutroom is adopted, forked
or built — stays parked and this entry does not depend on it.**

**Why.**

**The separation argument is already in the repo and does not rest on there being two products.**
`00-TALK` §18: *"KnowScroll's truth semantics must never leak into the thing that makes pictures,
or every future consumer inherits KnowScroll's epistemology."* That holds between two layers of
one engine for the same reason it holds between two packages: mixing them makes the generation
path unauditable, and an epistemic rule spread through cinematic code cannot be reviewed, tested
or replaced.

**Deciding it as a product split would have been building on something that does not exist.**
`06-SDK-CLI-KNOWSCROLL.md` §5.3 proposes "KnowScroll writes, Cutroom plans", and that document is
`status: proposed` while C-11 is parked. Framed as a layer boundary, the decision is enforceable
today in one repo and one process — and if Cutroom is ever extracted, the seam is already cut in
the right place. If it never is, the rule still earns its keep.

**Drift is the right enforcement because the repo already uses it for exactly this shape.**
`CLAUDE.md` binds "the API never calls a provider SDK; the web app never imports
`@knowscroll/domain`", enforced by `pnpm drift`. A layer boundary that is only a convention is a
boundary that erodes in the first hurried session.

**Additive-only exists because otherwise the planner grades its own homework.** If the layer that
writes a shot also writes the criteria that shot is judged against, weak criteria pass forever and
nothing detects it — the gate is doing precisely what it was told. Gate 4's blind witness protects
the *observation*, never the *standard*. `CLAUDE.md` ritual 7 already states the rule for the
analogous case — *"never weaken or delete a journey to reach green. Add, never subtract."* This is
that rule applied to acceptance criteria.

**Rejected.** **The planning layer authoring acceptance criteria** — self-grading, above.
**Authoring shots fully in the epistemic layer** — it would need a cinematic vocabulary and
D-033's camera enum for no reason, and it puts picture-making decisions in the layer that must
stay portable. **Hand-authoring the claim-derived `mustShow` separately from the script** — two
sources for one fact, which drift apart silently and leave a gate checking the wrong sentence.
**A model-chosen subject ranking or `varyOn`** — breaks D-029's determinism and makes the plan
unpriceable at pre-flight. **Deciding this as a KnowScroll/Cutroom product boundary** — C-11 is
parked; this holds either way. **Leaving the boundary as convention** — it erodes.

**Confirmed-by.** A `pnpm drift` rule that the planning layer's module cannot import or write the
epistemic fields — it receives them as given. A test that the claim-derived `mustShow` entries
regenerate identically from the script, so the two cannot disagree. A test that a plan whose
`mustNotShow` differs from the brief's is rejected before any paid call. A test that the planning
layer's output preserves every epistemic criterion it was given — a plan with one removed or
loosened fails. A determinism test that the same manifest yields the same ranking and the same
`varyOn` twice, with no model call in that path.

**Residual, still open.** Which model runs the planning layer, and whether it is one structured
call or several, is unaddressed here — this entry constrains what each layer may author, not how
it does it.

---

## D-035 | 2026-09-11 | The manifest comes from one structured model call

**Chose.** The planning layer (D-034) produces the entire manifest in **one structured model
call**. Not one call per shot, not a staged structure-then-detail pair.

**Why.** **D-029's ranking needs a view across all shots at once** — it ranks subjects by how many
shots reference them, so a per-shot call cannot produce it by construction. Staging into two calls
buys a checkpoint that **schema validation already provides**, at the cost of a second schema to
keep in sync: two places a field can drift instead of one. And plan calls cost ~$0
(`contentions.md` §4.1), so splitting saves nothing in money.

One call also means **one place pre-flight reads** to price the reel, which is what I-1 needs.

**Risk accepted.** Every cinematic judgement lands in a single output with no mid-flight review.
Two things blunt it: the manifest is schema-validated before any paid call, and D-034 already
moves ranking, `varyOn` and the claim-derived `mustShow` **out of the model** and into code — so
the call's output is narrower than "the plan".

**Rejected.** **Two staged calls** — doubles the schema surface to buy a checkpoint validation
already gives. **One call per shot** — cannot produce D-029's cross-shot subject ranking, and
multiplies the drift surface by the shot count.

**Confirmed-by.** A test that exactly one model call occurs between L0 and L2 in a reel's
`model_receipt` rows. The manifest validates against its schema before pre-flight prices the reel.
A test that ranking, `varyOn` and claim-derived `mustShow` are computed **after** the call and
never read from its output — if they come back from the model, D-034's boundary leaked.

---

## D-036 | 2026-09-11 | Join mode is declared per reel; cuts default; Phase 1 chains are sequential

**Chose.** The manifest declares a **join mode** — `cut` or `chain` — per reel, and per adjacent
pair where only part of a reel must flow.

- **Default is `cut`.**
- **Phase 1 chains are sequential last-frame**: the next shot's `image_url` is the previous clip's
  terminal frame, extracted with ffmpeg. **Zero image calls.**
- **Re-anchor with a fresh keyframe after 3 hops.**
- **FLF2V is available and parked for Phase 2** (see the finding below).

**A reel is never one continuous clip.** D-019 caps `duration` at 5–15 s and D-014 binds 4–6
shots, so "continuous for 40 s" always means *chained shots*. The question was only how they join.

**Finding, 2026-09-11 — this answers O-15.** `fal-ai/minimax-h3-turbo/image-to-video` **does**
expose `end_image_url`. Schema read directly: `prompt`, `duration`, `resolution`, `seed`,
`enable_safety_checker`, `sync_mode`, `prompt_expansion_mode`, `image_url`, `end_image_url`.
**D-019 recorded only `text-to-video` and `image-to-video` for this path and was incomplete.**
Three riders from the same read: `end_image_url` may be given **alone** (end-only conditioning,
"the output canvas follows this image"); **both omitted yields text-to-video**, which is the
silent-16:9 path D-029 guards, now confirmed from the schema rather than inferred; and the
resolution enum is `480P, 768P, 1080P` — not the 2K/4K recorded for the non-turbo path — with
1080P being latent refinement from a native 768P source. D-014 binds 768P regardless.

**Why sequential rather than parallel FLF2V in Phase 1.**

| For a continuous reel | Image calls | Cost | Clip wall | Reserve |
|---|---|---|---|---|
| **Sequential, last-frame** | 2 (canonical best-of-2 only) | **$1.90** | ~45 s | **4 spare** |
| Parallel FLF2V | 6, no best-of-2 | $2.50 | ~9 s | **0** |
| Parallel FLF2V + best-of-2 | 7 | — | — | **breaches the ceiling** |

A parallel FLF2V chain needs a keyframe at every junction — six images for five clips, which sits
**exactly on the hard ceiling with no reserve**: Config B's failure mode (T-1) in a new costume.
Adding D-030's best-of-2 on the opening frame makes it seven and breaches outright.

Sequential chaining costs **nothing in images** and pays only in wall-clock, which **D-015 makes
worthless for Phase 1** — the same argument that removed latency from D-030's justification. So a
chained Phase 1 reel is **cheaper than a cut one**, $1.90 against $2.20, because the chain supplies
continuity for free where a cut reel buys derived keyframes.

**Why `cut` is still the default.** A chain makes every shot depend on its predecessor, so one bad
shot poisons everything downstream — which is exactly the failure isolation **D-023** was chosen
to get. Most explainer reels are distinct scenes and lose nothing to cuts. Flow is the exception
and should be declared, not assumed.

**Why re-anchor at 3 hops.** `building-blocks.md` records drift and quality decay "after 3–4 hops".
A five-shot chain is **four hops — the documented edge**. Re-anchoring at three stays inside it for
one image call.

**Scope note, not a change.** D-029's subject ranking is **scoped to cut-based reels** and does not
say so. A chained reel's continuity comes from time position rather than subject recurrence, so
there is nothing for the ranking to rank: it uses one canonical plus re-anchors.

**Rejected.** **Cuts as a global rule** — cannot express a reel that must flow, which was the
owner's objection and is correct. **Chains as the default** — surrenders D-023's failure isolation
on every reel to buy flow most reels do not need. **Parallel FLF2V chains in Phase 1** — six calls
at the ceiling with zero reserve, seven with best-of-2. **Re-anchoring at 4 hops** — that is the
documented decay edge, not a margin inside it.

**Confirmed-by.** The manifest carries a join mode and fails schema validation without one. A
chained reel's receipts contain **no image call per junction** — only ffmpeg frame extraction; an
image receipt at a junction means the chain silently became FLF2V. A test that any chain longer
than three hops contains a re-anchor keyframe. A test that a `cut` reel's shots carry no
`anchorIn`. A test that no Phase 1 video call sets `end_image_url` except where D-037 permits it.

---

## D-037 | 2026-09-11 | A declared within-shot state change is pinned at both ends with FLF2V

**Chose.** Where a shot's brief requires a **visible discrete change** — a vase intact then
broken, a door shut then open — the shot pins **both ends**: `image_url` and `end_image_url`, at
**one extra image call** charged to that reel's plan. This answers **C-6**.

Prompt-driven change remains the path for **continuous or ambient** movement, where there is no
discrete before and after to pin.

**Why.** FLF2V is confirmed available on D-007's permitted endpoint (the schema read recorded in
D-036), so the cheaper question — whether it exists at all — is settled.

The deciding argument is **verifiability, not cost**. With a prompt-driven change the witness sees
the end state and **cannot confirm the start state was ever shown**; a clip that simply opens on a
broken vase passes a gate looking for a broken vase. Pinning both ends makes the change checkable
by construction: the two frames are gated individually before any video is generated, and the
clip's job is only the transition between two already-verified images.

**It also does T-2's job at the same time.** T-2 warns that the set-consistency gate will flag
*intended* differences as defects — "the vase differs between keyframe 2 and keyframe 4" is exactly
what that gate is built to catch, and exactly wrong when the storyboard asked for it. **A declared
FLF2V pair is that declaration**, so the gate excludes the pair from its drift check rather than
needing a separate schema field for the same fact.

This is `contentions.md` §4.2's Config C — "1 canonical + 1 state" — now confirmed rather than
hypothesised.

**Rejected.** **Prompt-driven discrete change** — unverifiable, above. **Dropping the state change
when the budget is tight** — D-025 forbids dropping a `mustShow`, and a state change that the brief
requires is one. **A separate manifest field declaring intended differences** — the FLF2V pair
already carries the fact, and two records of one intention drift apart.

**Confirmed-by.** A test that any shot with a declared state change carries both `image_url` and
`end_image_url`. A test that the set-consistency gate excludes declared FLF2V pairs from its drift
check — without it, every state-changing reel fails its own gate. A test that the extra image call
is counted against the plan budget at pre-flight, not discovered after. A test that a shot with no
declared state change never sets `end_image_url`.

---

## D-038 | 2026-09-11 | The keyframe tree has max depth 1 in Phase 1

**Chose.** A Phase 1 keyframe tree is **at most one hop deep**: canonical at depth 0, derived at
depth 1, **no derived-from-derived**. Scoped to Phase 1; Phase 2 is left open. This answers
**C-4**, which had been proposed and never confirmed.

**Why.** It is what Config A already is, so binding it costs nothing and closes the question
rather than leaving an unbounded tree implied.

**Cost scales with count; latency scales with depth** (`contentions.md` §4.5). An extra keyframe
is **+$0.15 and +0 s** because siblings generate side by side. An extra *level* is **+$0 and
+~9 s**, because a child cannot start until its parent has been generated and gated. They are
orthogonal levers and only one of them is expensive here. D-027's four-call budget has no room for
a third level in any case.

**Depth also compounds T-8.** The canonical must be both a good opening frame and a good reference,
and **no gate tests reference quality**. A frame two hops from the canonical inherits that untested
property twice, through an intermediate that was itself never checked for it. One hop is one
unmeasured inheritance; two is a chain of them.

**Rejected.** **Max depth 2** — adds a wave for latency that Phase 1 does not spend, buys nothing
under the current budget, and compounds T-8. **No cap, planner decides** — makes reel latency
unpredictable and the plan unpriceable before generation, against D-029's determinism requirement
and I-1's pre-flight pricing.

**Confirmed-by.** A test that no keyframe's reference chain exceeds one hop to the canonical. A
test that a Phase 1 reel has exactly two image waves — a third wave means the depth cap leaked. A
plan-time assertion that rejects a manifest implying a deeper tree, before any paid call.

---

## D-039 | 2026-09-11 | "Reel type" is dropped, not defined

**Chose.** The phrase **"reel type" is dropped.** It is not defined, not used, and no decision
depends on it. This closes **C-9**.

**Why.** It entered the repo once, in conversation on 2026-09-10, while scoping keyframes — "per
reel type or per reel, not per world". **D-029 then scoped keyframes per reel**, which was the only
job the phrase ever had. Inventing a meaning after the fact for a word used once, so that the
sentence containing it stays true, is exactly how an undefined concept becomes load-bearing without
anyone deciding it should be.

**If a format-preset concept is wanted later**, it is a new design and needs its own entry —
D-036's join mode is precisely the kind of field such a preset would carry, and D-033's camera enum
another. That is a reason to design it deliberately, not a reason to retrofit it onto a stray
phrase.

**Rejected.** **Defining it as a format preset** (explainer, story, counterfactual…) — real value,
and genuinely suggested by D-036, but nothing currently depends on it and a concept introduced to
rescue a phrase starts in the wrong place.

**Confirmed-by.** The string "reel type" appears nowhere in `steering/`, in any schema, or in any
field name. A grep-level check that fails if it returns.

---

## D-040 | 2026-09-11 | The reel that generates a shared reference pays for it; reuse is free

**Chose.** When a reference image is reused by later reels in the same **branch lineage**, the
**reel whose job generated it is charged the full cost**. Later reels reuse it at **$0** and record
no image receipt for it. This answers **C-10 / O-14**.

**Why.** It matches how pre-flight already works. **I-1 enforces the $3.00 cap per reel, before
spend, on a per-job basis.** Amortising a cost across a lineage would require pre-flight to price a
reel against reels that **do not exist yet** — it cannot see the future, so any split it computed
would be a guess that later reels then invalidate.

Charging the generating job overstates the first reel and understates its successors, and that is
acceptable because **every reel still passes its own $3.00 check**, which is the invariant that
matters. The accounting is uneven; the constraint is not violated.

**Consequence, accepted deliberately.** The **first reel in a lineage is the most expensive one**,
and if it breaches $3.00 it is refused even where the lineage average would fit comfortably. Under
a per-reel cap that is correct behaviour, not a bug — D-014 caps reels, not lineages.

**This does not conflict with D-029's per-reel scoping.** That scope exists because *unrelated*
reels sharing a visual vocabulary go stale — the owner's freshness ruling. A **branch lineage is
derived from its parent by construction**, so continuity down it is the point rather than a
staleness risk. Reuse within a lineage and freshness between lineages are the same policy seen from
two sides.

**Rejected.** **Amortising across the lineage** — more truthful accounting that pre-flight
structurally cannot compute. **Forbidding cross-reel reuse entirely** — perfectly clean accounting
and the strongest freshness guarantee, but it pays repeatedly for identical images down a branch
where continuity is explicitly wanted, and it would make a branch look *less* like its parent than
the design intends.

**Confirmed-by.** A test that each reference asset's `generation_receipt` is attached to exactly
one reel. A test that a reel reusing a lineage reference carries **no** image receipt for it — a
duplicate receipt means reuse silently became regeneration. Every reel's own receipts total under
$3.00 (`pnpm cost`), which holds regardless of how the lineage's total is distributed.

---

## D-041 | 2026-09-11 | A witness observation is a structured object, not prose

**Chose.** `WitnessObservation` — named in `03-HOW-IT-WORKS` §6's `Verdict` type and consumed by
**D-033** as "Gate 1's recorded observations" — is a **schema-validated structured object**. One
type serves both the still (Gate 1) and the clip (Gate 4); the **temporal block is absent on a
still**, and that absence is the entire meaning of "witness-lite".

```ts
type WitnessObservation = {
  entities: Array<{
    label: string;              // the witness's own words, never the manifest's
    count: number;
    position: 'left' | 'centre' | 'right';
    prominence: 'foreground' | 'midground' | 'background';
    faceVisible: 'yes' | 'partial' | 'no' | 'noFace';
    occluded: boolean;
  }>;
  framing: 'closeUp' | 'medium' | 'wide' | 'extremeWide';
  setting: string;
  lighting: 'bright' | 'dim' | 'mixed' | 'silhouette';
  readableTextPresent: boolean;      // the boolean only — OCR owns the strings
  ambiguities: string[];
  unsafeDepictions: string[];

  actions?: Array<{ entity: string; verb: string; completes: boolean }>;  // clip only
  eventOrder?: string[];                                                  // clip only
};
```

**Two riders, part of this decision:**

- **`label` is the witness's own vocabulary.** It has never seen the manifest (**I-8**), so it
  cannot say "the hero"; it says "a woman in a blue coat", and the reconcile step does the
  matching. A witness emitting manifest vocabulary has, by definition, seen the brief.
- **Gate 1's verdict carries its observation on `accept`, not only on failure.** A gate that
  discards detail when it passes leaves **D-033** with nothing to compose from and **D-031** with
  nothing to rank.

**Why.**

**A score cannot do arithmetic on a paragraph.** D-031 rule 1 requires every term to **normalise
to 0–1 before weighting**; rule 5 requires **every term's value recorded in the receipt so a score
can be replayed**. Extracting "her face is turned three-quarters away" into a number needs a second
model call to read the first model's prose.

**Prose recreates the exact problem D-033 rejected.** D-033 reuses Gate 1 rather than re-looking
because a fresh pass "can disagree with Gate 1's, leaving two records of one frame and no rule for
which wins". A prose observation moves the disagreement one step later: the prompt composer now
*interprets* the essay, and its reading can drift from what the witness meant. A structured object
has no interpretation step.

**Reconciliation becomes comparison rather than reading.** `mustShow: ["a bicycle"]` against a
paragraph is a model call; against `entities[].label` it is a lookup with one fuzzy match — and the
receipt then shows **which entity satisfied which criterion**, which prose cannot.

**The code/model split is D-031's, unchanged.** Sharpness, exposure and OCR strings stay with
deterministic sensors (**I-7**); the model answers only the closed questions — is the face fully
visible, is the subject occluded, how many subjects are present.

**Rejected.** **Free prose** — the three reasons above; it is also what every reference
implementation reaches for first, which is why it is named here rather than left to be discovered.
**A separate narrow schema per gate** — Gate 1 and Gate 4 would drift apart, and D-033 composes
clip prompts from Gate 1 while Gate 5 reconciles Gate 4, so a divergence between them is a
divergence nothing compares. **A prose field alongside the structure** — an unparsed field that
consumers will read is a prose observation with extra steps.

**Left open deliberately.** D-031's first veto — "the subject is clipped by the frame edge" — is
assigned to deterministic code, but the repo's specialist-sensor list (`03-HOW-IT-WORKS` §6.2:
ffprobe, ffmpeg filters, ArcFace-class identity, DINO/CLIP, optical flow, OCR, ASR) contains **no
object detector**, so the sensor that veto needs does not exist in the design. Whether to add one or
move that veto to the witness as a closed question is **not decided here**, and the schema above
takes neither side.

**Confirmed-by.** The type is schema-validated at the gate boundary and a malformed observation
fails the gate rather than reaching a consumer. Every Gate 1 verdict with `outcome: 'accept'`
carries a non-empty `evidence.observation` — an accepted verdict without one is the failure this
decision exists to prevent. No consumer of a verdict performs free-text parsing (`pnpm drift`).

---

## D-042 | 2026-09-11 | Gate 1 is four steps, not three — the keyframe is reconciled against its brief

**Chose.** Gate 1 becomes **technical → text → blind witness → reconcile**, the same four-step
ladder as Gates 2→5, run on one still instead of many frames. The flow diagram's
`technical + text + witness-lite` is amended: it had no step comparing the observation to the
manifest entry.

Ordering is unchanged and binding: **the gate filters, then the score ranks the survivors**
(D-031 rule 2). Both best-of-2 candidates are gated; only survivors are scored.

**Why.**

**Without it, a keyframe of the wrong subject passes.** Technical passes, text passes, the blind
witness truthfully observes "a red car" — and nothing holds that against a manifest entry reading
"a blue bicycle". The mismatch then surfaces at **the $0.32 clip instead of the $0.15 image**,
which is the precise inversion of the cheap-kill principle **D-023**, **D-014** and **D-033** are
all built on. D-014 already mandates "keyframes judged before animating"; judged against what was
never stated.

**The cost objection is dead.** Reconciliation is an LLM call over structured inputs, 1–3 s, and
**D-006 routes it to `MiniMax-M3`, which the token plan covers** (`minimax-h3.md:880` — the plan
covers M3/M2.7/image/speech; only H3 video is excluded). Gate model calls carry **no marginal
cost** in Phase 1, so gating both candidates instead of one saves nothing by being skipped.

**Filter-then-rank, never rank-then-filter.** Checking only the winner after selection is the
tempting order and it is wrong: a sharp, well-composed picture of the **motorcycle** outranks a
softer picture of the correct **bicycle**, wins, then fails the check — and the valid candidate has
already been discarded. Selection among invalid options is meaningless. This is D-031 rule 2's
rationale ("a score that could admit lets a very sharp picture of the wrong subject win") applied
to the checklist rather than to the score.

**Rejected.** **Three steps, reconciling only at Gate 5 on the clip** — the status quo; it pays
$0.32 to learn something a free structured comparison knew at $0.15. **Reconciling only the
best-of-2 winner** — the owner's proposed order; rejected on filter-then-rank above, and the cost
argument that would have justified it does not hold under a plan-covered model. **Folding
reconciliation into the witness call** — it would hand the witness the brief and break **I-8**,
which is the one thing the blind witness exists to protect.

**Confirmed-by.** A Gate 1 verdict records four step outcomes, not three. A keyframe whose witness
observation contains no entity matching a `presence` criterion (D-043) fails Gate 1 and never
reaches a clip call — a fixture with a deliberately wrong subject must fail at the image stage, and
a green clip receipt for it is the regression. The witness call's inputs contain no manifest field
(**I-8**, enforced at the port).

---

## D-043 | 2026-09-11 | Acceptance criteria are typed `presence` or `event`, and the type decides where they are checked

**Chose.** Every acceptance criterion carries one of two structural types, and the type — not an
author — decides which gates run it:

| Type | Asserts | Checked at |
|---|---|---|
| `presence` | a thing is, or is not, in frame ("a bicycle", "no readable text") | **keyframe and clip** |
| `event` | something happens over time ("the hero turns to face the door") | **clip only** |

`mustNotShow` is always `presence`. Gate 5 still runs **every** criterion on the clip regardless of
type, so the keyframe check is pure addition (`CLAUDE.md` ritual 7) and no criterion can become
unchecked.

**Why.**

**A still cannot satisfy a motion criterion, ever.** Without the partition, D-042's reconcile step
runs the full checklist against one frame, and every shot whose brief contains a verb fails a test
it was structurally incapable of passing — the pipeline then regenerates keyframes forever chasing
an impossible check. The partition is what makes D-042 implementable rather than a doom-loop
generator.

**The type is structural, so nothing computes and nothing judges.** It falls out of the criterion's
own shape at authoring time, which is why it is neither a model call nor a heuristic.

**Rejected.** **A freely declared `checkAt` field** — anything a layer writes, a layer can weaken;
tagging every epistemic criterion "clip only" would gut the early check while technically violating
no rule, which is weakening by routing and is what **D-034** forbids. This is the same reasoning
that made claim-derived `mustShow` **computed from the script by code** rather than hand-authored.
**Inferring the type from the criterion's wording** — "the hero turns to face the door" and "the
hero faces the door" differ by one verb and need opposite answers; far too fragile for something
that gates spend. **No partition at all, keyframe checks everything** — the doom loop above.
**No partition, keyframe checks nothing** — the status quo D-042 exists to fix.

**Confirmed-by.** Every criterion in a validated manifest carries a type; an untyped criterion fails
schema validation. No `event` criterion appears in any Gate 1 verdict's checked set, and every
`presence` criterion appears in both a Gate 1 and a Gate 5 verdict — a `presence` criterion absent
from Gate 5 means the partition became a subtraction rather than an addition, which is the failure
this decision guards.

---

## D-044 | 2026-09-11 | The frame-edge clipping veto is a closed question to the witness, not a deterministic sensor

**Chose.** D-031's first veto — *the subject is clipped by the frame edge* — is answered by the
**witness**, as a closed yes/no, and not by deterministic code. `WitnessObservation.entities[]`
gains one field, **amending D-041's schema**:

```ts
clippedByEdge: boolean;   // "is any part of this subject cut off by the edge of the frame?"
```

The veto itself is unchanged: `veto(c) = 0` if any subject the manifest requires has
`clippedByEdge: true`. Only its producer moves.

**Why.**

**As written, the veto had no mechanism and was silently off.** D-031 assigns it to deterministic
code. Detecting it in code requires knowing **where the subject is** — a bounding box — and the
repo's specialist-sensor list (`03-HOW-IT-WORKS` §6.2: ffprobe, ffmpeg filters, ArcFace-class
identity, DINO/CLIP similarity, optical flow, OCR, ASR) contains nothing that locates an arbitrary
subject. A veto that cannot run is worse than one that was never written, because the design reads
as though the hazard is covered.

**The hazard it covers has a 3:1 blast radius.** Under D-029 the canonical is both its own opening
frame and the reference every derived keyframe composes from. A clipped canonical propagates the
clipping into **three of five shots** — the same asymmetry that put best-of-2 on the canonical
(D-030) and that ordered D-031's weights (T-8).

**D-031 split two identical questions across the line.** *Occluded* is the subject cut off by
another object, and D-031 gives it to the model. *Clipped* is the subject cut off by the frame edge.
Same question, different occluder; there is no principle that separates them.

**A detector would not buy determinism, only a second model.** I-7's rule is that **pixel
measurements** belong to sensors — sharpness, exposure, loudness, black frames, frozen stretches.
"Where does this subject end" is semantics wearing a measurement costume: it cannot be answered
without knowing what the subject *is*. Option A replaces one model call with two.

**It is free.** The witness call already happens on every candidate, and D-006 routes it to
`MiniMax-M3`, which the token plan covers. One more closed field costs nothing.

**Rejected — for now, explicitly not forever.** **An object detector producing a bounding box**
(Grounding DINO / OWLv2 class). It is the better signal in one real respect: box completeness is a
**continuous 0–1 term** that feeds D-031's weighted sum directly, where a boolean can only veto. It
is rejected on dependency cost — a second vision model in the hot path, against D-006's single
vision port, for one term — not on quality. **Parked as C-12 and decided by M-1**: if witness
edge-clipping disagrees with human judgement often enough to matter, the detector earns its
dependency. The field name is deliberately **mechanism-neutral**, so swapping the producer changes
no consumer.

**Also rejected.** **Leaving the veto assigned to code and building the detector now** — it makes a
measurement question into an architecture commitment before anything is measured. **Dropping the
veto** — D-031 established that a clipped subject is not a worse picture of the right thing but a
picture of the wrong thing, and that reasoning is untouched by who detects it.

**Confirmed-by.** Every `entities[]` entry in a Gate 1 verdict carries `clippedByEdge`. A fixture
keyframe with a deliberately half-out-of-frame subject scores **0** and never wins best-of-2 — a
non-zero score for it is the regression this decision exists to prevent. No second vision provider
appears in the provider registry (`pnpm drift`); if one ever does, C-12 was reopened deliberately
and says so.

---

## D-045 | 2026-09-11 | The score makes no vision call of its own; it reads Gate 1's verdict

**Chose.** D-031's model terms — *is the face fully visible*, *is the subject occluded*, *how many
subjects are present*, and now `clippedByEdge` (D-044) — are read from **Gate 1's recorded
observation** (D-041). The scorer issues **no vision call**. Combined with D-033, which composes
clip prompts from the same verdict, this makes **one witness call per image the only vision call
anywhere in the pipeline**.

**Consequence, and it lands on the gate rather than the scorer:** D-031 rule 5 requires model terms
to run at **temperature 0**. Since those terms are now produced by Gate 1's witness, **Gate 1's
witness call runs at temperature 0**. A verdict produced at any other temperature is not replayable,
and D-031 rule 5 requires the score to be replayable.

**Why.**

**A second pass over one image can disagree with the first, and this is settled law in the repo.**
D-033 refused a fresh vision call at L3 for exactly this reason: it "can disagree with Gate 1's,
leaving two records of one frame and no rule for which wins". A scorer's own call is the same
pattern one stage earlier — Gate 1 admits a candidate whose witness saw two subjects, the scorer's
call sees three, and a veto fires on an image the gate just passed.

**At temperature 0 a duplicate call returns a duplicate answer.** Same model, same image, same
question. Where the two calls *would* differ, they differ because the questions differ — which is
two standards for one frame, not a second opinion.

**Call count.** Best-of-2 with a separate scorer call is four vision passes on the canonical instead
of two. Not a money argument — D-006 routes vision to `MiniMax-M3` and the token plan covers it
(`minimax-h3.md:880`) — but it is two more chances to produce a conflicting record.

**Rejected.** **A dedicated scoring call per candidate** — the disagreement problem above; its one
genuine merit is that scoring questions could be asked more precisely than a blind witness's, and
that merit is better taken by improving the witness schema, which every consumer then shares.
**Both calls holding a veto, conservative on disagreement** (any no means no) — the owner's
proposal, and the reading of "veto" is correct; it fails on mechanism, because temperature 0 makes
the second call redundant, and because AND-ing two calls with false-reject rate `r` gives
`1 − (1 − r)²` — roughly doubling false rejects on the canonical. That rate **is M-1**, the number
that decides whether twelve seeds fit the $40 budget, so the guard would be paid for out of the seed
library. **The concern behind it is real and is answered by D-046 instead**, which puts the vetoes
in the one place that can already reject.

**Confirmed-by.** Exactly one vision call appears in the receipts per generated image — a second
receipt against the same asset means a scorer or composer started re-looking. Gate 1's witness call
records `temperature: 0`. Replaying a recorded score from its verdict reproduces the recorded
winner.

---

## D-046 | 2026-09-11 | The vetoes move into Gate 1; the score contains no rejecting term

**Supersedes** the placement of the vetoes in **D-031**, and only their placement. The veto
*conditions* are unchanged, the reasoning for them is unchanged, and the rest of D-031 stands.

**Chose.** D-031's two veto conditions — **a required subject clipped by the frame edge** (D-044),
and **the wrong number of subjects present** — become **failure conditions of Gate 1's reconcile
step** (D-042). They are removed from the score. The formula loses its veto factor:

```
was:   score(c) = veto(c) × Σ wᵢ · normalise(paramᵢ(c))
now:   score(c) =            Σ wᵢ · normalise(paramᵢ(c))      over survivors only
```

A candidate meeting a veto condition **fails Gate 1** and is never scored.

**Why.**

**As ratified, a vetoed candidate could win.** If both best-of-2 candidates are vetoed, both score
**0**, and 0 versus 0 is a **tie** — which D-031 rule 4 resolves as *first-generated wins*. So a
clipped or miscounted image becomes the canonical, and under D-029 the canonical is the reference
every derived frame composes from: **the error propagates into three of five shots**, which is the
exact harm D-031 wrote the vetoes to prevent. Nothing in D-031 says a zero score is disqualifying —
it says the score never *admits*, which forbids rescuing a Gate 1 failure and says nothing about a
zero winning a tie. That gap is the **T-3 failure mode**: a rule whose intent everyone agrees on,
left implicit, behaving differently from how it reads.

**A veto is a rejection wearing a score's costume.** Zeroing a score is not ranking. Gates admit and
reject; scores order survivors. Putting the only rejecting term inside the ranker is what made the
tie reachable, and moving it makes **D-031 rule 2 — "the score ranks; it never admits" — literally
true** rather than nearly true, because the score then contains no term that can reject anything.

**One place says no, and it is the place that already says no.** Gate 1 is binary, runs first, and
under D-042 already reconciles the observation against the brief. The veto conditions are checks of
exactly that kind. This is the owner's "if any says no, it is no" made structural instead of
procedural.

**No new work, no new call.** Both conditions read fields D-041 and D-044 already put in the
observation, and D-045 has the scorer reading that same verdict. Nothing is generated or measured
that was not already.

**Consequence, deliberately surfaced rather than hidden.** Zero survivors is now **reachable**:
both candidates vetoed means both fail Gate 1, where previously one silently won on a tiebreak. That
is correct behaviour and it exposes a policy that has never been written — what happens when
best-of-2 yields no survivor. D-027 holds two image calls in reserve, enough for exactly one more
pair; beyond that nothing is specified. **This decision does not answer it**, and records it as the
open question it has been since D-030.

**Rejected.** **Keeping the vetoes in the score and adding "a zero score can never win"** — the
minimal patch; it works, and it leaves the ranker holding a rejecting term, so the next rule written
about ties or thresholds has to remember the exception. Fixing the symptom where the design is wrong
about which component owns a decision. **Keeping the vetoes in the score and forbidding ties at
zero** — same objection, plus it makes rule 4's tiebreak conditional on a value, which is a second
implicit rule of the kind that produced this bug. **Leaving it** — a vetoed canonical reaching three
of five shots is not a tolerable failure.

**Confirmed-by.** The score function contains no multiplicative or conditional zeroing term
(readable in one place, checked by review of the scorer). A fixture pair where **both** candidates
have a clipped subject produces **zero Gate 1 survivors** and no canonical — the regression is any
run in which such a pair yields a winner. Every recorded score is strictly greater than zero, since
a candidate that would have scored zero never reaches the scorer.

---

## D-047 | 2026-09-11 | When best-of-2 yields no survivor: one informed repair call, then fail the reel

**Chose.** The policy for the case **D-046** made reachable — both canonical candidates fail Gate 1,
so nothing reaches the scorer.

1. **One informed repair call.** A single image call, not another best-of-2 pair. Its prompt
   consumes **both** failure verdicts.
2. **If it passes, it is the canonical outright** — a sole survivor, nothing to rank.
3. **If it also fails, the reel fails.** No canonical is generated, no derived keyframes are
   attempted, no clip is submitted.

**Why.**

**The slot was already budgeted; only the call was never specified.** C-5, resolved by D-027,
allocates the two reserve calls in its own words: *"one for a both-failed canonical, one for a
consistency repair."* This decision writes down what that call is.

**Single, because repair is correction and best-of-2 is selection.** D-030 bought two candidates to
create the pipeline's **only selection point**. A third and fourth candidate would not select
better; they would re-roll. Spending both reserve slots here also strands the consistency repair
C-5 allocated the other one to.

**Informed, because D-033 already settled the principle** for clip retries: *a retry that cannot see
why the previous take failed is a re-roll, not a retry.* The same applies one layer up, and the
verdicts are already recorded (D-041).

**Failing is right because three failures is a signal, not bad luck.** Three Gate 1 failures on one
manifest entry points at the entry — a subject the image model will not render as described —
rather than at variance. Further calls are money spent against a broken brief.

**Failing is cheap, and that is the cheap-kill design working.** The reel dies at roughly **$0.45 of
images with $0 of video**, against $2.20 for a completed reel. D-023 and D-014 exist to make
failures land here.

**Shipping the reel anyway is not degradation, it is a different product.** Derived keyframes
compose *from* the canonical, so no canonical means no derived frames either: the reel collapses to
all-`text-to-video` with no identity consistency in the subject that, by D-029's ranking, appears in
more shots than any other. That is the outcome the entire keyframe spend exists to prevent, and
shipping it silently violates **I-4** — degradation is recorded or it does not happen.

**Rejected.** **A second best-of-2 pair** — spends both reserve slots, strands the consistency
repair, and buys selection where the problem is correction. **Retry until it passes** — the surveyed
evidence is that retry-until-pass mostly burns money (D-024's reasoning, same shape). **Falling back
to an all-t2v reel** — above; it is a different product wearing the same name. **Promoting the
next-ranked subject to canonical** — the ranking is by shot count (D-029), so the substitute is by
construction the *less* load-bearing subject, and the shots that most needed consistency are exactly
the ones that lose it. **Holding the failed keyframe as a still** — D-025's fallback and it does not
transfer: that one holds a keyframe that **passed** Gate 1, and here nothing has.

**Confirmed-by.** A fixture manifest entry that cannot pass Gate 1 produces exactly **three** image
receipts and **zero** video receipts, and the reel is marked failed with all three verdicts
attached. No run produces four image calls against one canonical entry. No reel ships with a failed
canonical recorded in its receipts.

---

## D-048 | 2026-09-11 | A declared state change spends a reserve slot, and the canonical repair has first claim

**Chose.** Two things, both about the reserve D-027 holds.

1. **D-037's `end_image_url` pin is a planned call, not a reserve call.** A reel declaring one
   discrete state change plans **5**, leaving **one** reserve slot rather than two.
2. **The canonical repair (D-047) has first claim on the reserve.** Where one slot must cover both a
   both-failed canonical and a consistency repair, the canonical takes it.

**Why.**

**C-5's resolution is already broken in Phase 1, and the note on it says the wrong phase.** C-5
recorded that its resolution *"reopens if Phase 2 takes a config that plans 5 or 6."* **D-037 was
ratified after D-027** and adds +1 image call to any reel declaring a state change, so the config
plans 5 **in Phase 1**. That is precisely the option C-5 rejected, with precisely the problem C-5
stated against it: *"The same single reserve slot has to cover both a consistency repair and a
both-failed canonical. It can only cover one."* Nothing was wrong with either decision alone; their
interaction was never priced.

**The priority is not close.** A both-failed canonical **fails the reel** (D-047) — it is the
reference for three of five shots. A consistency repair that cannot be funded degrades **one**
derived frame. Same 3:1 asymmetry that produced D-030, D-031's weighting and D-044.

**Pre-flight can see this before spending, so it should say so.** I-1 requires the cap enforced
before spend, never reported after; the reserve size is a function of the declared plan, so a reel
that declares a state change **knows at plan time** that it has one repair, not two. That is a
number pre-flight reports, not a surprise discovered mid-run.

**Rejected.** **Raising the ceiling 6 → 7 for state-change reels** — the repo already closed this
shape: *"raising a cap to fit a config is the wrong direction"* (Config B, image-call cap 6 → 8).
**Taking D-037's pin out of the reserve instead of the plan** — it makes the pin invisible to
pre-flight, so a reel's real call count is only knowable after it runs, which is I-1 inverted.
**Forbidding a declared state change while any reserve is held** — D-037 exists because a
state-changing reel cannot be expressed otherwise; this would delete the capability to protect the
budget for it. **Giving the consistency repair first claim** — it protects one frame at the cost of
the whole reel.

**The remainder, recorded rather than invented.** What happens when a consistency repair is needed
and the reserve is already spent on the canonical is **not decided here**. The options are a failed
derived keyframe falling back to `text-to-video` for that shot, or the reel failing as in D-047;
both have consequences that deserve their own entry rather than a clause in this one.

**Confirmed-by.** Pre-flight's reported plan for a reel declaring a state change shows **5 planned,
1 reserve** — a reel reporting 4 planned with a declared state change has lost the pin from its
estimate. No reel's image receipts exceed **6**. A fixture reel that declares a state change **and**
suffers a both-failed canonical spends its one reserve slot on the canonical repair, and any
consistency repair in that run is refused rather than silently funded.

---

## D-049 | 2026-09-11 | The set-consistency gate is specified, named Gate 1S, and runs across the pool at L2

**Chose.** The gate that four ratified decisions already depend on is written down.

**Where.** At **L2**, after every keyframe has passed Gate 1 individually, before any clip is
submitted. Gate 1 judges one image; **Gate 1S is the first check across the set**.

**Named `1S`, deliberately not renumbered.** D-031, D-033 and D-037 cite gates by number.
Inserting an integer would shift the meaning of numbers inside already-ratified entries, which
append-only forbids in substance even where it permits it in form.

**What it compares.** Each **derived** keyframe against the **canonical**, for identity of the
subject they share. Under D-029 the canonical is the reference every derived frame was composed
from, so it is the reference drift is measured against — there is no separate ideal to compare to.

**Mechanism, two stages.**

1. **Embeddings rank suspicion.** DINO/CLIP cosine between each derived frame and the canonical,
   over the shared subject. Already in the specialist-sensor list (`03-HOW-IT-WORKS` §6.2).
2. **One grid model call adjudicates.** A contact sheet of the pool, closed questions only — *"is
   the subject in image 2 the same individual as in image 1?"* Its answer is what passes or fails.

**The embeddings never reject on their own, and that is the point.** Two legitimate shots of one
subject differ in pose, framing and lighting, so cosine is **honestly lower** between them without
anything being wrong. A bare threshold would fail correct frames at a rate nobody has measured.
Embeddings route attention; the model decides. This is the coarse-then-zoom recipe of
`03-HOW-IT-WORKS` §6.2, and it keeps **I-16** intact — the thing that ranks is not the thing that
rejects.

**Excludes declared FLF2V pairs** (D-037) — without that exclusion every state-changing reel fails
its own gate, which is T-2.

**The suspicion threshold lives in config, provisional and unmeasured**, exactly as D-031's weights
do, and for the same reason: tuning it needs M-1's data. It sets how many pairs reach the model
call, never what passes.

**Why.**

**It was load-bearing and absent.** D-027/C-5 hold a reserve image call for its repair; D-037
requires it to exclude FLF2V pairs and carries a `Confirmed-by` test asserting it does; T-2 warns
about its behaviour; §4.1's cost table prices it at `~$0, ~4 s, local embeddings + one grid model
call`. It appeared in **no** part of the L0→L6 flow. A gate with a budget line, a test and a trap,
and no specification, is the shape of something that gets implemented four different ways.

**Cost is not a reason to skip it.** Embeddings are local; the grid call runs on `MiniMax-M3`, which
the token plan covers (`minimax-h3.md:880`). **~$0** — and it protects up to three image calls and
five clips.

**Rejected.** **Threshold-only, no model call** — fails correct frames whenever a subject
legitimately changes pose between shots, and the threshold that would not is one nobody has
measured. **Model-only over every pair, no embeddings** — quadratic in pool size for a pool that
D-038 caps at depth 1 anyway, and it discards a free signal. **Per-image, folded into Gate 1** —
Gate 1 runs before the pool exists; a set check cannot be a per-image check by construction.
**Giving it an integer gate number** — renumbering references inside ratified decisions.

**Confirmed-by.** A fixture pool whose derived frame shows a visibly different individual fails
Gate 1S and no clip is submitted from it. A fixture pool containing a **declared** FLF2V pair
(D-037) passes — the pair is excluded from the drift comparison, and a failure there is T-2
reappearing. Gate 1S appears in the receipts of every reel with at least one derived keyframe, and
in none with zero. No embedding score alone produces a fail verdict without an accompanying model
adjudication (**I-16**).

---

## D-050 | 2026-09-11 | A derived keyframe that fails Gate 1S and cannot be repaired falls back to text-to-video

**Chose.** When a derived keyframe fails **D-049**'s Gate 1S:

1. **Repair it, if a reserve slot is free** — one informed image call, consuming the verdict.
2. **If no slot is free** — because the reel plans 5 (D-048) or the canonical repair already took
   it (D-047/D-048) — **discard the frame.** Its shot falls back to `text-to-video` with an
   explicit `aspect_ratio: 9:16`, and the reel **records the degradation**.
3. **The reel does not fail**, and the shot is never cut.

**Why.**

**The blast radius is one shot.** A derived frame is frame 1 of a single shot (D-029). Failing a
whole reel over it is the disproportion D-025's ladder exists to prevent, and **I-12** forbids
cutting the shot outright.

**It trades down from nothing.** The discarded frame failed *because its identity was wrong*. A t2v
shot has no identity anchor; the failed frame had an **incorrect** one. There is no consistency
being surrendered that the frame actually possessed.

**It is free.** `t2v` and `i2v` cost the same $0.32 in §4.1's unit table, so the fallback spends
nothing and the budget is unaffected.

**It is not unguarded, and this is the load-bearing part.** **Gate 5 still runs on the clip.** If
the t2v shot fails to show what the brief requires, `mustShow` catches it there and D-024's take
ladder applies as normal. The check is not dropped — it moves downstream to a gate that already
exists and already runs on every shot.

**Recording it is mandatory, not a nicety.** **I-4**: degradation is recorded or it does not happen.
A reel that quietly ships a shot with no identity anchor, where the plan bought one, is exactly the
silent lowering of standard the gate system exists to make impossible.

**Rejected.** **Failing the reel** — D-047's answer for the canonical, and it does not transfer:
the canonical is the reference for three of five shots, a derived frame is one. **Accepting the
inconsistent frame with a label** — `accept_with_label` fixes framing, not substance (**I-5**), and
a subject that reads as a different individual is substance. **Cutting the shot** — I-12; narration
is a separate T2A track (D-008) and removing picture desynchronises every beat after it.
**Promoting an unrelated spare subject into the slot** — the shot's content is the epistemic
layer's, not a resource-allocation outcome.

**Confirmed-by.** A fixture reel with no free reserve and one Gate 1S failure produces a shot with
**no image receipt**, a `text-to-video` video receipt carrying an explicit `aspect_ratio: 9:16`, and
a recorded degradation naming the shot and the gate. The reel completes rather than failing. No run
produces a clip generated **from** a keyframe that failed Gate 1S — a fallback that silently used
the bad frame is the regression this decision exists to prevent.

---

## D-051 | 2026-09-11 | Gate 4's witness sees the whole clip, not sampled frames

**Chose.** The witness at **Gate 4** receives the **full clip as video input**. Sampled frames
remain implemented and are the recorded fallback. The mode is recorded in every verdict's
`coverage.strategy` — `'full'` for video, `'uniform'` or `'scene'` for frames — which the `Verdict`
type already admits.

**Scope: Gate 4 only.** Gate 1 takes a still because its subject is a still. **Gate 7** (the cut
gate) keeps its specified frame strip over the assembled sequence; nothing here requires changing
it and it has not been analysed.

**Answers the remaining half of O-6.** The other half was never open: **D-006 (2026-09-03) already
routes "Visual Witness, Encounter Reconciler, keyframe judge" to `MiniMax-M3`**, and this design
did not notice for eight days.

**Why.**

**D-043 made this decisive, and it is an argument that did not exist before today.** D-043 splits
acceptance criteria into `presence` (checkable on a still) and `event` (only checkable on the clip),
and defers `event` criteria to Gate 4 **precisely because motion is required**. A witness given only
sampled frames checks those criteria on stills again — more of them, but stills. Eight uniform
frames across an 8-second clip is one per second, and a half-second action can fall entirely between
samples. **D-041's schema carries `actions[].completes`**, which is a temporal property by
construction and cannot be observed from independent frames at all.

**The capability is READ, not assumed, and the old leaning predates the read.** `07-BUILD` Q9 leans
"frames as the portable baseline; experiment on M3's video input". `building-blocks.md:165` and
`harness-sdks.md:21` then recorded the spec: M3 accepts `video_url`, inline ≤50 MB, MP4/AVI/MOV/MKV,
with a Files API path (`mm_file://`) to 512 MB beyond that — and building-blocks' own note reads
*"send the whole clip as a blind witness — no frame sampling needed."* An 8-second 768P clip is far
under the inline limit.

**Both arguments for frames are gone.** *Portability* — D-006 locks vision to one model, so there is
no second vendor to stay portable for in Phase 1. *Cost* — the token plan covers M3
(`minimax-h3.md:880`), so neither mode has a marginal cost.

**The accuracy counterweight is narrower than it looks.** Every figure the design cites —
Artifact-Bench, VideoWeaver's coarse-then-zoom — measured **frames**, so video input is the less
evidenced path. But **I-7 already gives motion artifacts to ffmpeg** (`freezedetect`, `blackdetect`,
optical flow). Video input is not being asked to detect artifacts, which is the task judges are
documented as poor at. It is being asked closed semantic questions about events over time, which is
the task they are documented as good at.

**The fallback costs almost nothing to keep.** The image-input path is not a second implementation
built for this decision — **Gate 1 needs it for stills and Gate 7 needs it for frame strips**, so it
exists regardless. Keeping it wired for Gate 4 is configuration, not new work, and it is the path
taken when a clip exceeds the inline limit or the provider refuses the format.

**One honesty constraint, from I-6.** `coverage.strategy: 'full'` means **the whole clip was
supplied**, never that the model attended to every frame — M3's internal sampling is undocumented.
That limitation is recorded in `coverage.limitations` rather than implied away. A coverage field
that overclaims is worse than a smaller one that does not.

**Rejected.** **Sampled frames as the default** — the pre-read leaning; it cannot check the `event`
criteria D-043 exists to defer to this gate, which makes the partition pointless. **Video with the
frames path dropped** — leaves no route for a clip over the inline limit and removes the
comparison M-1 needs. **Deciding it by measurement first** — the measurement is M-1, which does not
run until a seed batch runs, and the pipeline cannot be built with the input mode undefined; the
mode is config and recorded per verdict, so M-1 measures it as a variable rather than being blocked
by it. **Both modes on every clip, reconciled** — two records of one clip with no rule for which
wins, which is **I-15**.

**Confirmed-by.** Every Gate 4 verdict records `coverage.strategy`, and a run with the default
config records `'full'`. A clip exceeding the inline limit produces a verdict recording a frames
strategy and a stated limitation, not a failed gate. `coverage.limitations` on a `'full'` verdict
names the undocumented internal sampling — a `'full'` verdict claiming complete attention is the I-6
violation this guards. No verdict carries two observations of one clip (**I-15**).

---

## D-052 | 2026-09-11 | Phase 1 runs one gate profile, in full; the tiered set is parked with the horizontal case

**Chose.** Phase 1 has **one lane and one gate profile**, and every gate in it runs: Gate 1, Gate 1S,
Gates 2–5 per take, Gate 6 per join, Gates 7–8 on the cut. The **profile is a config object** and
**what ran is recorded on every verdict** (I-6), per `07-BUILD` Q10's leaning. **No lighter set is
defined**, and the question of one is parked with the horizontal branch case. This answers the
remaining half of **O-5**.

**Why.**

**The question's motivation does not survive contact with the billing.** `07-BUILD` Q10 asks for
"a lighter set for explicitly fictional speculative content" — a cost-saving question. **D-006**
routes all vision and reconciliation to `MiniMax-M3`, and the token plan covers it
(`minimax-h3.md:880` — the plan covers M3/M2.7/image/speech; only H3 video is excluded). §4.1's own
table prices every gate at **~$0** and ends "Gates are effectively free in money. **Only images and
video cost.**" Running fewer gates in Phase 1 saves nothing.

**The other thing a lighter set buys is latency, and Phase 1 has no use for it.** **D-015** generates
the seed library **offline**, which makes wall-clock worth $0 — the error this design has now made
twice and named as such. Gate latency matters at the **horizontal branch**, where a person is
waiting and the 5–10 s target still applies. That is where the question belongs.

**I-7 is untouched and must not be read as supporting a lighter set.** Cheapest-first gate ordering
is a **correctness** rule — deterministic sensors own pixels because judges score under 10% on
fine-grained artifact detection — not an economy. Ordering gates cheapest-first and *omitting* gates
are unrelated.

**Defining a tier for a lane that has no design is inventing policy for imaginary traffic.** The
horizontal case is the largest genuinely open design area in this work and has never been specified.
A gate profile written for it now would be written against assumptions nothing has tested.

**Rejected.** **Defining a witness-lite tier for speculative content now** — above; and the name it
would have used is removed by D-053. **Making the profile a hardcoded constant rather than config** —
the profile is the thing that must differ by lane once a second lane exists, and I-6 requires
recording what ran, which presumes it can vary. **Dropping Gate 8 (`ks:epistemic`) in Phase 1** — it
is the only gate that checks the thing KnowScroll exists to get right.

**Confirmed-by.** Every reel's receipts name the profile that ran and list each gate's verdict; a
reel with a missing gate verdict and no recorded profile change is the failure. Exactly one profile
is defined in Phase 1 config. `pnpm cost` attributes $0 to gates and non-zero only to image and
video receipts — a gate with a marginal cost means something is no longer on the token plan and the
reasoning above needs re-reading.

---

## D-053 | 2026-09-11 | "Witness-lite" is dropped; there is one witness, and the input differs

**Chose.** The term **"witness-lite" is removed** from the design. There is **one witness** — one
contract, one model (D-006), one blindness rule (I-8), one temperature (D-045). What differs between
Gate 1 and Gate 4 is **the input**: a still, or the whole clip (D-051). D-041's single
`WitnessObservation` type already expresses the difference — the temporal block is populated for a
clip and absent for a still.

Where the term appears, it is replaced by naming the input: *"the witness, on the keyframe"*.
Affected: `VideoGenerationFlow.md` §1, `03-HOW-IT-WORKS.md` §7.1, `04-FAST.md` §2.

**Why.**

**The name is an affordance for a violation the design has already forbidden.** "Lite" describes a
*weaker gate*. What is actually smaller is the **input**, not the standard. A term implying two
witnesses with two standards invites someone later to make it genuinely lighter — a cheaper model,
fewer questions, a laxer threshold — which is **D-034**'s weakening-by-routing with a different
mechanism, and **I-9**'s "add, never subtract" inverted. Names that make the wrong change feel
natural are how a forbidden thing gets done by someone acting in good faith.

**It was never defined, and by the time it was, it had no work left to do.** The word appeared in
`03-HOW-IT-WORKS` §7.1's diagram and `04-FAST` §2's timeline and nowhere else — never in a
definition. **D-041 and D-042** then specified what Gate 1's witness is, and once "same contract,
same model, same blindness, one still, temporal block absent" is written down, the adjective adds
nothing a reader could not get from "on the keyframe".

**Precedent, with its limit stated.** **D-039** dropped "reel type" rather than defining it, because
inventing a meaning after the fact to keep an old sentence true is how an undefined concept becomes
load-bearing. This is *not* that case — "witness-lite" now **has** a definition, so it is dropped for
a different reason: the definition it received makes the name inaccurate.

**Rejected.** **Keeping the term with D-041's definition attached** — the cheapest option, and it
leaves a name that contradicts its own definition on every reading; a reader who meets the word
before the definition learns the wrong thing first. **Renaming it — "witness-still", "keyframe
witness"** — a new noun for a thing that is not a separate thing; the fix is removing the need for a
term, not choosing a better one. **Leaving the harness docs and changing only this design** — the
divergence is the drift the term itself would cause, now split across two repositories' worth of
documents.

**Confirmed-by.** The string `witness-lite` appears in no **live design document** — nothing under
`docs/founding/reel-creation-engine/` or `docs/founding/video-harness/`, and in no schema or field
name. A grep-level check that fails if it returns, the same mechanism D-039 uses. **The append-only
records are deliberately exempt**: `steering/DECISIONS.md` and `steering/JOURNAL.md` keep every
earlier use, including D-030's and D-033's, because editing them to satisfy a later decision is the
history-rewriting the append-only rule exists to prevent. One witness role is configured, not two
(`05-PROVIDERS` `"witness"`), and no gate configures a different model or temperature for a still
than for a clip.

## D-054 | 2026-09-12 | Phase 1 assembles a reel in one ffmpeg pass; there is no segment cache and no concat

**Chose.** L5 renders the whole timeline in **one ffmpeg invocation** — every accepted clip, the
still-holds (D-025), the burned captions, the mixed audio and the sources end card in a single
filtergraph producing a single output file. **Phase 1 builds no segment cache, uses no concat
demuxer, and stream-copies nothing.**

The `02-THE-CUT` §5 machinery — segmentation at clip boundaries, render keys, per-segment cache,
stream-copy assembly — is **Cutroom's, and it stays there**. Phase 1 does not adopt it.

**Why.**

**Stream-copy concat cannot save an encode that Phase 1 never avoids.** D-008 burns captions with
ffmpeg over the app's own text, and narration runs the length of the reel, so **every** shot carries
burned text. Under segment render each shot is encoded once to burn its captions and the concat that
follows copies bytes; under one pass the same pixels are encoded once. **The total encode work is
identical.** What segmentation actually buys is a *cache* on re-render — and its price is paid in
wall-clock, which **D-015 makes worth $0 in Phase 1**. This is the error named twice in
`handoff.md` §5, and it would have been made a third time here.

**It deletes `07-BUILD` §1.5 rather than solving it.** That section names "seamless assembly from
independently encoded segments" as a hard problem: identical codec parameters, keyframe-aligned
segment starts, AAC priming clicks at joins, transitions needing both clips in one encode. **Every
one of those is a consequence of having chosen to concatenate.** A 40-second reel with 4–6 shots has
no reason to choose it. In one pass there is no timestamp discontinuity to get wrong, no priming
sample to drop, and no GOP alignment requirement — the joins are frame boundaries in a continuous
encode. **D-036's chained reels benefit most**, because a chain is exactly where the join must be
frame-accurate.

**It makes captions cheaper to change, not dearer.** `02-THE-CUT` §5.2 records a deliberate
trade-off: captions burn per segment, so a caption *style* change invalidates every segment that has
captions. One pass burns the ASS track once over the concatenated video in reel time, so a style
change costs one re-render of a thing that was always one re-render.

**The cache is a second account of what the reel is.** A render key that disagrees with the manifest
is a divergence with no gate on it, and D-059 makes the render manifest the single record.

**What Phase 2 inherits.** Nothing is foreclosed. Segment render earns its place when a human is
waiting on an edit or when progressive playback is required — the interactive Cutroom case (C-11)
and the horizontal branch case, which is the only place the 5–10 s target still lives. Both are
Phase 2. Adding segmentation later is additive; unwinding a cache that half the pipeline trusts is
not.

**Rejected.** **Segment render + stream-copy concat** — imports `07-BUILD` §1.5's hard problem in
full to buy a cache priced in wall-clock, which D-015 values at zero, while saving no encode because
captions are burned regardless. **Segment render + re-encode at concat** — the worst of both: the
seams *and* two encodes of every pixel. **Stream-copying the provider's clips directly** — not
available at any price: captions must be burned over them, the output profile is ours and not fal's
(D-055), and the audio must be mixed against a separate narration track (D-008).

**Confirmed-by.** A reel's receipts contain **exactly one video encode per assembled version**; two
encodes for one version fails the test. No live source file under `apps/worker` invokes `-f concat`,
the `concat` demuxer, or `-c:v copy` — a grep-level check, scoped to live source and exempting
`docs/`. A test that the assembled file's frame count equals the sum of the manifest's shot spans
plus the end card, exactly, since a single continuous encode admits no discontinuity. A test that a
caption-text change re-runs assembly and produces a file whose shot boundaries fall on the same
frame indices as before.

---

## D-055 | 2026-09-12 | One declared output profile; every input is conformed to it, never assumed to match

**Chose.** The assembler holds **one output profile**, identical for every Phase 1 reel and recorded
in the render manifest and in every receipt: MP4 container, H.264 video, AAC audio, 9:16 at D-014's
768P, a fixed frame rate, a fixed sample rate and channel layout, and `-movflags +faststart`.

**Every input is measured with ffprobe and conformed to that profile** — scaled, padded, frame-rate
conformed, resampled — including the provider's own clips. **Nothing is taken on trust from the
request that produced it.** Where conforming changes anything beyond resampling — a letterbox, a
crop, a frame-rate conversion — it is recorded on the shot as a conform note.

**The profile's literal values are config and unmeasured.** `768P` at 9:16 does not divide evenly,
and **fal documents neither the output geometry nor the output frame rate of any H3 endpoint**. The
values are pinned in config with the same discipline D-031's weights and D-049's threshold use, and
settled by **M-7** — one ffprobe of one real clip.

**Why.**

**`fps` does not exist on any fal H3 endpoint.** Verified by schema absence in
`docs/research/extracts/minimax-h3.md` §(b): `negative_prompt`, `prompt_optimizer`, **`fps`**, the
audio toggle, `camera_control`, `num_frames`, `guidance_scale`, `steps` and `watermark` are absent.
We cannot request a frame rate, so we cannot assume one, and the output rate is documented nowhere.
A pipeline that assumes it breaks **silently** the day fal changes encoder settings — the bad kind of
break, because the output still plays.

**D-019 already caught this family of bug once.** `image-to-video` has **no `aspect_ratio` field**,
which D-019 records as *"the trap that would have shipped a 16:9 clip into a 9:16 product"*. That
trap was an assumption about output geometry drawn from an input parameter. Conforming from ffprobe
is the general form of the fix.

**H3's audio cannot be switched off.** The same schema read: audio "is always generated". Every clip
arrives with an ambience bed whose sample rate and channel layout we did not choose and which D-008
requires us to duck under narration. Audio is conformed for the same reason video is.

**One profile, not one per reel.** Two reels in one feed must be the same kind of object. A profile
that adapts to its inputs makes the library heterogeneous and makes any future packaging step —
including the HLS one D-056 defers — a per-reel question instead of a build-once one.

**Rejected.** **Trusting the provider's parameters** — `fps` is unrequestable and undocumented,
geometry burned D-019 once already. **Deriving the profile from the first clip of each reel** — the
library stops being uniform and the assumption merely moves. **Inventing the exact geometry and
frame rate in this entry** — they are unmeasured; guessing them here would make a decision document
the source of a number no one checked, which is how T-6's single latency sample became four
derived figures.

**Confirmed-by.** Every `generation_receipt` and every render manifest carries the profile, and a
test asserts every Phase 1 reel in the library reports byte-identical profile fields. A test that
feeds the assembler a clip at a deliberately wrong geometry, frame rate and sample rate and asserts
the output still matches the profile and that the conform is recorded on the shot. A grep-level
check, scoped to live source, that no assembler code path reads geometry, frame rate, sample rate or
channel layout from a request record rather than from ffprobe of the file. A test that the output's
`moov` atom precedes its `mdat`.

---

## D-056 | 2026-09-12 | Phase 1's playable form is one progressive MP4; HLS is not built

**Chose. This answers O-8.** A Phase 1 reel is published as **a single progressive MP4** with
`faststart`, served over HTTP Range from the API's `/media` route. **No HLS manifest, no fMP4
segments, no `.m3u8` is produced in Phase 1.**

`04-FAST.md` §2's dual output — `manifest.m3u8` plus `progressive.mp4` — and `07-BUILD` Q22's
leaning stay **Cutroom's answer for Phase 2**, and this entry does not contradict them. It declines
to build the streaming half now.

**Why.**

**Both of HLS's two benefits are absent in Phase 1.** HLS buys (1) playback that begins before the
last segment exists and (2) adaptive bitrate across a ladder. **D-015 generates offline**: a reel is
complete, gated and in the library before any viewer reaches it, so there is nothing to play
progressively — `multi-reel-pipeline.md` §4.2's conclusion, that the feed is a library and not a
generator, is the same fact from the cost side. And **D-014 binds one resolution**, 768P, so there
is no ladder to adapt across. Building HLS now buys a manifest with one variant listing segments of
a file that already exists in full.

**Q22's stated premise is not ratified and is not true of this repo today.** `07-BUILD` Q22 leans
HLS "because the Android/Media3 client plays HLS natively". That client comes from
`docs/design/2026-09-06-zoom-ladder-talk.md`, whose front matter reads *"a discussion document, not
a decision"* and whose closing line **asks for a D-entry that was never appended** — it proposes the
id `D-023`, which `DECISIONS.md` gave to the unit of generation. **`apps/web` is a React + Vite
PWA**, which is also `building-blocks.md`'s own recommended stack, and a browser `<video>` element
plays progressive MP4 natively and HLS only via `hls.js`. **A decision resting on an unratified
premise is not a decision.**

**MP4 is the form that is safe under either client.** Media3 plays progressive MP4 natively; a
browser plays progressive MP4 natively; HLS is native to only one of them. **The choice that does
not depend on the open question is the one to take while it is open** — so this entry does not
require the client question to be answered, and does not answer it.

**`faststart` and Range are what the seek behaviour actually needs.** `moov` before `mdat` means
playback and seeking start on the first range request, which is the property people attribute to
HLS in a single-bitrate setting.

**Rejected.** **HLS/fMP4 as the primary form** — a segmenting step, a playlist server, and `hls.js`
in a client whose platform is undecided, for a file that is finished before it is asked for.
**Both forms, as `04-FAST` §2 describes** — two artifacts to keep in sync and two paths for any
future gate to check, where the second has no Phase 1 consumer. **Waiting for the client decision** —
the answer is the same under both candidates, so waiting buys nothing and leaves L5 open.

**Confirmed-by.** No `.m3u8` and no fMP4 segment is produced anywhere in Phase 1 — a test over the
output directory of a full run, and a grep-level check over live source for `hls`, `m3u8` and
`-hls_segment_type`, scoped to `apps/` and `packages/` and exempting `docs/`. Every published Phase 1
reel is a single `.mp4` whose `moov` precedes its `mdat`. `apps/web`'s `package.json` declares no
HLS or MSE dependency. A test that `/media` answers a `Range` request with `206` and the correct
byte window.

---

## D-057 | 2026-09-12 | The shot is the sync unit: one narration unit per shot, never spanning a boundary

**Chose.** Narration is generated **per shot** — one MiniMax T2A call per shot, one narration unit,
with `subtitle_enable` word-level timings (D-008). **A narration unit never spans a shot boundary**,
and L1's manifest fails schema validation if one does. The cinematic layer, which owns shot
boundaries under D-034, must therefore cut shots at narration-unit boundaries.

A shot's span on the output timeline is **`max(its narration duration, its picture duration)`**, and:

- the planner requests a clip `duration` **at or above** the shot's measured narration duration,
  inside D-019's 5–15 s range;
- picture longer than narration is **trimmed at the tail** — the ordinary case, not a degradation;
- picture shorter than narration **holds its final frame**, recorded on the shot as a degradation
  under I-4, with its seconds;
- captions are burned from the narration unit's own word timings, offset by the shot's start.

**Why.**

**It removes the failure the question was asking about.** "What keeps narration and captions in sync
when a shot's duration shifts" has an answer only if something spans the shift. Under one reel-length
narration track, a shot that returns 7.4 s where 8 s was requested moves **every** downstream word
against its picture, and the only repairs are re-timing audio (artifacts) or re-generating narration
(money, and it changes what was said to fit a video — the epistemic layer's text bent by the
cinematic layer's accident, which D-034 exists to prevent). Per shot, the shift is **contained in the
shot it happened in**. Shots after it start later; none of them desynchronises.

**It is the same unit D-023 already chose.** The shot is the unit of generation, of failure
isolation, of the take cap, of the gate verdict. Making it the unit of synchronisation too means
one boundary to reason about rather than two crossing ones.

**It costs nothing.** T2A bills per character — `speech-2.8-hd` at $100/1M — so five calls of a fifth
of the script cost what one call of the whole script costs. A ~40 s reel's narration is on the order
of $0.01. There is no per-call floor documented.

**It strengthens D-025's still-hold.** D-025 holds a gated keyframe for "the shot's duration" and
notes this "keeps narration in sync because the duration is exact". Under this entry the held shot's
duration is its narration's duration by construction, and the hold cannot reach any other shot.

**The cost is prosody across a boundary, and it is bought deliberately.** Two T2A calls do not
inflect across the gap between them, so a sentence split over two shots would read as two sentences.
That is exactly why the boundary rule is a schema constraint rather than advice: the planner may not
create the case.

**A premise of D-025 shifts and is named rather than left to be discovered.** D-025's `Confirmed-by`
says *"no assembly op removes a shot from a reel whose narration track is already timed"*, which
reads as one global track. The test still passes unchanged — nothing removes a shot — but the reason
I-12 gives for the prohibition, that removal "desynchronises every downstream beat", is now true only
of the *ordering*, not of the audio. **I-12 stands**; its mechanism is narrower than its text.

**Rejected.** **One reel-length narration track with offsets** — the design the question exposed:
every duration shift becomes a global re-time, and D-019's `duration` is a *request*, so shifts are
expected rather than exceptional. **Picture authoritative, narration re-generated to fit** — spends
money to make the script serve the footage, inverting D-034's layering. **Time-stretching audio to
fit picture** — audible at any ratio that matters, and it moves the word timings captions are burned
from. **Per-shot narration with sentences allowed to span shots** — keeps the cost without the
benefit, since the spanning unit is the thing that desynchronises.

**Confirmed-by.** Schema: every shot carries exactly one narration unit id, and a manifest whose
narration unit is referenced by two shots fails validation before any paid call. A test that every
shot's requested clip `duration` is at or above its narration unit's measured duration. A test that
a clip returned shorter than its narration produces a recorded hold, with seconds, queryable the way
D-025's label is — an unrecorded hold is silent degradation, which I-4 forbids. A test that no
narration asset in the library has a duration exceeding its own shot's span. A test that shifting one
shot's measured duration changes that shot's span and no other shot's caption offsets relative to its
own picture.

---

## D-058 | 2026-09-12 | Gates 7 and 8 run on the assembled file and cannot spend; their repairs are edit-only

**Chose.** **Gate 7** (the cut — beat order, pacing, juxtaposition, caption and narration alignment)
and **Gate 8** (`ks:epistemic`) run **on the assembled output file**, after L5's single pass and
before the reel is published. They are the last gates and the reel is not in the library until they
pass.

**Their repair vocabulary is a closed enum of edit ops that spend no money**: `reorder`, `retime`,
`recaption`, `reselect-take` (choosing a different already-accepted take of the same shot). Applying
any of them re-runs L5 and re-runs Gates 7 and 8. **No provider call may follow the reel's first
assembly.** If no edit op fixes the failure, the reel **fails and is labelled** — it does not
re-enter L3.

**Why.**

**Assembly is where the budget is already spent.** By L5 a reel has spent about $2.20 of D-014's
$3.00 cap. I-1 enforces the cap **before** spend, which requires knowing what the reel will cost at
pre-flight; a gate that can send the pipeline back to L3 makes the reel's cost a function of a
judgment that happens after the money is gone. One extra clip take is affordable once and unbounded
twice, and nothing in the gate's shape says which.

**Gate 7 judges the sequence, so "regenerate a shot" is rarely even the right repair.** What it
detects — a beat landing in the wrong order, two adjacent shots that read badly together, a caption
that misses its line — is a property of the arrangement. The ops that fix an arrangement are
arrangement ops. Offering a video call as a repair invites spending $0.32 on a problem that a
reorder solves for $0.
**`reselect-take` is why rejected takes are kept**: they cost money, they carry evidence, and this is
the gate that can make one useful.

**It keeps the assembler a pure function.** With no spend behind it, Gate 7's loop is bounded by the
finite set of arrangements of a fixed set of assets, and a failure has one honest terminal state
(D-025's third rung: label, publish nothing).

**Gate 7 checks caption and narration alignment; D-057 establishes it.** The two are not
duplicative. D-057 makes alignment structural — per-shot narration, captions burned from that unit's
own timings. Gate 7 is the check that the structure actually held in the encoded file, which is the
only place a conform (D-055) or a hold could have moved it.

**Rejected.** **Gate 7 able to order a new take** — unbounded spend after the cap was enforced, and
it makes the pre-flight estimate a fiction. **Gate 7 before assembly, on the shot list** — it would
judge a sequence that has not been rendered, and it could not see the burned captions, the mix or
the conform, which are three of the things it exists to check. **Gate 7 advisory, recorded but never
blocking** — a gate that cannot reject is a score, which I-16 forbids. **An open op vocabulary** —
the boundary between edit and spend is exactly what the closed enum encodes.

**Confirmed-by.** A test that no `generation_receipt` for a reel carries a timestamp after that
reel's first assembly record. The op vocabulary is a closed enum in the schema and an op outside it
fails validation. A test that a Gate 7 failure unfixable by the four ops marks the reel failed,
writes the label on the reel and publishes nothing, rather than re-entering L3. A test that no reel
reaches the library with a `pending` or absent Gate 7 or Gate 8 verdict, each carrying `coverage`
(I-6).

---

## D-059 | 2026-09-12 | The render manifest is the assembler's only input and the reel's only record

**Chose.** L5 and L6 are joined by one document, the **render manifest**. The assembler reads it and
**nothing else** — no database lookup, no config read, no provider call at render time. It is also
what L6 publishes as the reel's record.

It carries:

- reel id, version, and the D-055 output profile in full;
- per shot, in timeline order: shot id; the selected take id with its provider `request_id` and
  `expanded_prompt`; **the local path of every input asset on the media volume, never a fal CDN
  URL**; the source in/out and the shot's span on the output timeline; the shot's keyframe id, or
  `text-to-video`, or `still-hold`, **with the degradation reason where there is one** (I-4);
  D-036's join mode; any D-055 conform note; any D-057 hold, with seconds;
- the narration unit per shot with its T2A `subtitle_file`, and the burned caption style id;
- **the sources end card** — its text, its source list and its duration;
- every gate verdict from Gates 1 through 8, each with its `coverage` (I-6);
- the cost ledger for the reel.

**Naming, because it collides.** L1 produces the **keyframe manifest**; L5 produces the **render
manifest**. Both were called "the manifest" in `VideoGenerationFlow.md`. Every live design document
now qualifies which.

**Why.**

**A single pass (D-054) is only reproducible if its input is a single document.** With no segment
cache there is no second place the reel's shape is written down, which is the property D-054 wanted;
that property is only real if the assembler cannot read anything the manifest does not contain. An
assembler that reaches into config or the database at render time makes replaying an archived reel a
guess about what those held at the time.

**fal's CDN expires and the design never said where that is handled.** Media retention is
configurable *per request* and the schema doc's own instruction is "download outputs you need to
keep". An assembler holding provider URLs works until it does not, and then fails on the reels that
matter most — the old ones. Local paths on the media volume, which `CLAUDE.md` already places at
`/Volumes/Mrigesh SSD/knowscroll-media/`, make expiry a download-time problem instead of a
render-time one.

**The sources end card was binding and invisible.** D-008 says captions **and the sources end card**
are burned by ffmpeg from the app's own text. It appears in no version of the L5 or L6 block of the
flow diagram. It is a timeline element with a duration, and a reel whose end card is not in the
manifest is a reel that renders differently depending on who wrote the command.

**L6's list was already almost this.** L6 reads "manifest + final MP4 + receipts + verdicts (with
coverage)". This entry says what the first item contains and makes the last two reachable from it.

**Rejected.** **The assembler reading config for the profile** — the reel and its record then
disagree the first time config changes, with nothing to detect it. **Holding provider URLs** — they
expire by design. **Keeping the L1 and L5 documents under one name** — two documents, two lifetimes,
one word; the confusion is cheap to prevent now and expensive later. **A manifest that records the
render but does not drive it** — a record derived from the command is a description of what
happened, not a thing that can be replayed.

**Confirmed-by.** A test that re-running the assembler over an archived render manifest and the same
local inputs yields a file with identical duration, frame count and per-shot boundary frame indices,
and an identical manifest hash. A grep-level check, scoped to live assembler source, that it opens no
database connection, reads no config module and issues no HTTP request. A test that every asset path
in a render manifest resolves under the media volume and that no `fal.media` or `fal.run` URL appears
in one. A test that a shot marked `still-hold` or `text-to-video` without a degradation reason fails
validation. A test that every reel in the library has an end card in its manifest. **No schema type and no field
name is called `manifest` unqualified** — the two types are `KeyframeManifest` and `RenderManifest`,
checked by a grep over live source and schemas; the append-only records and the historical prose in
`docs/` are exempt, because scoping this to a document's every sentence is the untestable
`Confirmed-by` D-053 had to rewrite.

---

## D-060 | 2026-09-12 | The reel engine is built without waiting on the validation gate's evidence

**Chose.** The repo's current work is the **reel creation engine, its pipeline, and its SDK**. The
engine is built now, and **D-017's ordering no longer holds it behind the validation gate's
evidence.** Everything else — the app shell, the survey-sheet renderer, gesture arbitration, the
zoom ladder — is out of scope for this stretch of work.

**Nothing is cut.** `steering/features/validation-gate.md` stays, keeps its written gates, keeps
Q16, and keeps its own text about what it must prove. D-017's *"nothing is deferred, only queued"*
is unchanged; what changes is **which of the two is queued behind the other.**

**Supersedes:** D-017, on the ordering clause only — *"built in the README's own order: validation
gate → Phase 1"* — and only as it applies to the reel engine. D-017's other three commitments stand
untouched: the whole README is still the target, no phase is cut, and Phase 2 and Phase 3 schemas
are still designed from the start so nothing is reshaped when they arrive.

**Why.**

**The owner scoped it, twice, in his own words.** 2026-09-12: *"our concern is just the reel
creation engine and pipeline and sdk, everything else is out of scope"*, and then *"go with Gate 1-4
first then we move to sdk"*. Under `CLAUDE.md` that is not something to route around silently — a
binding decision is changed by appending, so it is appended.

**The gate's evidence cannot be gathered by this work at all.** `validation-gate`'s Gate 1 needs
*"the owner and a friend using it on real phones"*, and its Gate 2 is fixture content with **no
Engine**. So it is not an earlier stage of the engine's construction; it is a parallel, human,
calendar-bound activity that the engine's code neither produces nor consumes. Keeping the engine
behind it converts a scheduling dependency into a technical one that never existed.

**What the gate protects is not what the engine risks.** ARCHITECTURE §25's sentence is *"no
backend architecture beyond a disposable prototype is justified until universe ↔ Reel ↔ Scroll
transitions and gesture arbitration test well"*. The risk it names is **building a large backend for
a navigation grammar that turns out not to work.** The reel engine is not that backend: its output
is a 9:16 MP4 with narration and captions, which is consumed identically by a PWA, a Compose client,
or a file on disk. **Q16 is the live proof** — the client is genuinely undecided, and D-056 still
answered its own question without needing it, because MP4 plays natively on both candidates.

**And the gate is currently the more blocked of the two.** It is `blocked-on-human` on Q16 and its
own gates are unapproved; the engine's design is complete in thirty-seven ratified decisions and is
blocked on nothing but a feature file. Holding finished, unblocked work behind blocked work is the
ordering doing harm rather than good.

**The honest cost, stated rather than argued away.** If the navigation grammar fails on real phones,
the engine will have been built for a product whose shape changes. Two things bound that. The reel
is a **file**, not a screen — a changed shell re-plays the same MP4. And the engine's own gates are
what make a reel worth keeping regardless of what plays it. What would genuinely be wasted by a
failed validation gate is the *app*, and the app is exactly what this decision declines to build
first.

**Rejected.** **Building the validation gate first, as written** — its evidence is two people on
two phones and it is blocked on Q16, so it converts a finished design into calendar time for no
technical reason. **Declaring the validation gate cancelled** — D-017 forbids cutting, the owner did
not ask for it, and the gate's question is real and still unanswered. **Proceeding without an entry**
— `CLAUDE.md` makes DECISIONS hard constraints and says to supersede by appending; a scope change
carried only in chat is the drift the whole steering system exists to prevent, and the next session
would read D-017 and correctly conclude the engine was built out of order by accident.

**Confirmed-by.** `steering/features/reel-engine.md` exists with its own gates and its own journey
slug (D-020), and `pnpm state` shows it as work in progress while `validation-gate` remains a live
feature file with its status unchanged by this entry — a cancelled feature would be `abandoned`, and
it is not. A test that no reel-engine slice imports anything from `apps/web` or `packages/ui`, since
the engine's independence from the client is the argument this entry rests on. This entry names
D-017 in its `Supersedes` line, so a future session reading D-017's ordering finds the narrowing
rather than a contradiction.

---

## D-061 | 2026-09-12 | Two storyboards are planned per reel; one is selected, and only the winner generates

**Chose.** L1 produces **two complete keyframe manifests** for one brief, not one. Each comes from
its own structured model call and is whole — D-035 is untouched, because that entry forbids
*splitting* one manifest across calls, not producing two alternatives. Both are gated (D-063), the
survivors are ranked (D-064), and **only the winner proceeds to L2.**

**Nothing downstream doubles.** The loser generates no keyframe, no clip, no narration and no
assembly. The fork exists at the plan layer and closes there.

**Why.**

**The plan is the only stage where an alternative is free.** `contentions.md` §4.1 prices a plan
call at **~$0** — the token plan covers M3 (`minimax-h3.md:880`), and only H3 video is excluded. So
a second storyboard costs nothing in money and, under **D-015**'s offline generation, nothing in
anything else either. Every other selection point in this design had to be argued against its cost;
this one has none to argue against.

**It is the earliest point at which a reel can be wrong.** The whole gate spine is the cheap kill:
D-042 added Gate 1's reconcile step because a wrong-subject keyframe was dying at the $0.32 clip
instead of the $0.15 image. A badly shaped reel — claims with no shot, a dull order, a repeated beat
— currently survives all the way to **Gate 7, after about $2.20**. Choosing between two plans moves
that judgment to **$0**.

**One selection point was never enough.** **D-030** called best-of-2 "the pipeline's **only**
selection point", and it selects between two *images of one plan*. Nothing has ever chosen between
two ways of telling the story, which is the choice with the largest effect on whether a reel is
worth watching.

**Rejected.** **One storyboard, as before** — leaves the reel's shape unexamined until Gate 7, after
the money is spent. **Two storyboards that both generate keyframes** — doubles L2 and destroys
Config A's four-call budget (D-027); the owner ruled it out explicitly. **Three or more** — the
mechanism is the same but the selection cost and the schema surface grow with no argument for the
third. **Selecting by asking a model which is better** — already a closed dead end under D-031;
D-064 says what replaces it.

**Confirmed-by.** Every reel's record contains **exactly two** keyframe manifests and **exactly one**
of them has a `selected` marker. A test that no image or video receipt in a reel references a shot
id belonging to the unselected manifest — if one does, the fork leaked past the plan layer. A test
that a reel's total image-call count is unchanged from Config A's ceiling of 6 (D-027), since
planning twice must not move that number.

---

## D-062 | 2026-09-12 | The two storyboards differ on one declared axis, from a closed enum

**Chose.** The brief declares a **`planVaryOn`** axis, from a closed enum, and the two storyboards
differ on that axis and are otherwise two renderings of the same input:

| value | what differs |
|---|---|
| `shotCount` | a tighter cut against a longer one, inside D-014's 4–6 |
| `order` | chronological against claim-first |
| `canonicalSubject` | which subject carries the reel, and therefore what the canonical keyframe is |
| `angle` | the stated way into the material |

Both calls run at **temperature 0**.

**Why.**

**At temperature 0, two identical calls return one answer.** D-045 puts Gate 1's witness at
temperature 0 so the score built on it replays, and D-031 rule 5 requires replayability of any
selection. A plan-layer selection inherits that requirement, and the moment it does, sampling twice
stops being a way to get two storyboards at all.

**This is D-032, one layer up, and deliberately so.** D-032 already requires the two best-of-2 image
prompts to be "two renderings of one manifest entry, differing only on a declared `varyOn` axis".
The same argument applies unchanged: a difference nobody declared is a difference nobody can read
back, and a selection between two things that differ in unknown ways teaches nothing when it is
reviewed.

**A closed enum, because the axis feeds code.** `canonicalSubject` changes what D-029's ranking
produces and therefore what the reel costs before anything is generated. An open string could not
be acted on.

**Rejected.** **Temperature above 0 with no declared axis** — buys variety at the price of
replayability, which is the property D-045 and D-031 both protect, and it makes the plan score
untunable because no two runs can be compared. **One fixed axis for every reel** (ordering only) —
cannot express a brief whose real fork is four shots against six, or which of two subjects carries
it. **A free-text axis** — `canonicalSubject` has to be consumed by the ranking algorithm, and a
string cannot be.

**Confirmed-by.** A manifest pair whose declared `planVaryOn` is absent, or not in the enum, fails
schema validation before any call. A determinism test: the same brief and the same axis produce the
same two storyboards twice running. A test that the two storyboards differ **on the declared axis
and are identical in the epistemic criteria they carry** — a pair differing in `mustShow` is two
different reels, not two plans for one.

**Open, and recorded rather than answered.** *Which axis is the right default* is unmeasured, exactly
as **C-7** records for the image layer. It needs M-1-class data. C-7 now has a second half.

---

## D-063 | 2026-09-12 | Gate 0 filters storyboards, deterministically, with no model call

**Chose.** A new gate, **Gate 0**, runs **before Gate 1**, on text, on each storyboard. It is
**entirely deterministic — it makes no model call.** It rejects on four conditions:

1. **a claim in the script with no shot that shows it** — coverage, computed from `claimRefs`;
2. **an epistemic criterion weakened or removed** relative to what the epistemic layer supplied
   (D-034);
3. **shape** — outside 4–6 shots, outside ~40 s, or any shot `duration` outside D-019's 5–15;
4. **estimated cost above $3.00** — the pre-flight refusal I-1 already requires, now reachable
   before any call rather than as a guess.

A storyboard that fails is not ranked. Both failing is D-064's zero-survivor path.

**Why.**

**Everything worth rejecting a plan for is countable.** That is unusual and it is the whole reason
this gate has no model in it. A claim with no shot is a set difference. A weakened criterion is a
comparison against the criteria the layer was given. Shape is arithmetic. Cost is arithmetic.
**I-7** puts deterministic sensors before model judgment and calls it correctness rather than
optimization; a gate that could be deterministic and is not has inverted that for no gain.

**It keeps the blind witness away from a job it cannot do.** **I-8** makes the witness blind to the
brief. A storyboard check compares a plan *against* the brief, which is the reconciler's work, not
the witness's. Writing this gate with no model at all removes the chance of that confusion entirely
— there is no call to mislabel.

**It makes I-1's pre-flight real at the plan layer.** The per-reel cap is enforced before spend, and
until now "estimate" meant a config figure for a reel nobody had planned. With a storyboard in hand
the estimate is derived from its own subject ranking and shot count.

**Numbered 0, not 1P.** It runs before Gate 1 on a different artifact, so the number says the true
thing: cheaper and earlier. D-049's `1S` suffix means "a variant of 1, on the same artifacts", which
this is not.

**Rejected.** **Closed model questions inside the gate** — puts a model call in front of the
cheapest check, inverting I-7, and gives the gate and the score two views of one document, which is
the duplication **D-045** removed from the keyframe scorer. **No gate, score only** — a score that
can reject is a gate wearing a ranker's costume, which **I-16** forbids; and a storyboard over
budget must be refused, not ranked low. **Calling it the plan gate, unnumbered** — the one check
nobody remembers to put in `GATE_ORDER`.

**Confirmed-by.** `GATE_ORDER` contains `0` first and a test asserts the order as data, not inferred
from a run. A grep-level check that Gate 0's module imports no provider and no model client. A test
for each of the four conditions, each rejecting a storyboard built to fail exactly that one. A test
that a reel whose both storyboards breach $3.00 creates no job row (I-1).

---

## D-064 | 2026-09-12 | The plan score ranks survivors, and its model terms are Gate 7's questions

**Chose.** After Gate 0, a **plan score** ranks the surviving storyboards. Higher wins. It contains
**no term that can reject anything** (I-16). Two kinds of term:

- **countable, no model** — claim coverage; subject recurrence, which under D-029's ranking predicts
  the reel's keyframe economy before anything is generated;
- **model** — **Gate 7's own questions**, asked of **each storyboard independently**: beat order,
  pacing, juxtaposition, whether a shot repeats another's information. Closed questions only, asked
  by the **reconciler** (D-006 already routes the Encounter Reconciler to `MiniMax-M3`), at
  **temperature 0**.

**Zero survivors → one informed repair call, then the reel fails** — D-047's ladder, unchanged in
shape.

**Gate 7 still runs at L5.** This is a second use of one question list, not a promotion. Gate 7
judges the **rendered file**, where the conform (D-055), the burned captions and the audio mix are
visible; the plan score judges the **plan**, where none of them exist yet.

**Why.**

**The countable terms are blind to the only thing that distinguishes two plans.** Coverage, economy
and shape are exactly what Gate 0 already uses to reject. What is left — whether the reel is told
well — is beat order, pacing and juxtaposition, and there is an existing gate whose job description
is those four words. Inventing a second list would be inventing a rival standard for one thing.

**Asking each storyboard independently is what keeps the dead end closed.** D-031 rejected an open
"which is better" model call and the dead-end list in `handoff.md` §5 records it. Two independent
assessments at temperature 0, normalised into one weighted sum, is **D-031's own mechanism** applied
to text instead of pixels — no comparison is ever put to a model.

**The reconciler, never the witness.** The witness is blind by I-8. This call must see the brief.
Using the reconciler role is not a new name for an old thing — it is the role that already exists
for exactly this comparison, at Gate 1's fourth step and at Gate 5.

**Rejected.** **A deterministic-only score** — cannot see sequence quality, which is the main axis
two storyboards differ on and the reason for planning twice at all. **An open comparison call** —
the closed dead end. **A new question list for the plan layer** — two standards for one property,
and the second one drifts. **The witness asking these questions** — breaks I-8 on day one.

**Confirmed-by.** A test that the plan score contains no term capable of returning a rejecting
value, mirroring D-046's for the keyframe score. A replay test: the same two storyboards score
identically twice. A test that the plan score's model call is the reconciler role and never the
witness role, and that it is never given the two storyboards in one request. A test that **Gate 7
still runs at L5** on the assembled file and that its verdict is separate from the plan score's.

**Open, and recorded rather than answered.** The parameter list and the weights are **unmeasured and
provisional**, the same status **O-16** carries for the keyframe score, and for the same reason:
tuning needs M-1's data. They live in config.

---

## D-065 | 2026-09-12 | The losing storyboard is recorded and is never a fallback

**Chose.** The unselected storyboard is **persisted** with its Gate 0 verdict and its plan score,
for the life of the reel's record. It is **never** promoted: if the winner's canonical keyframe
fails best-of-2 and then fails its one repair call, **D-047 still fails the reel** at about $0.45.
Nothing falls back to the loser.

**Why.**

**Keeping it costs nothing and it is the only free evidence this mechanism will ever produce.** It
is a text document. It is how **M-1** gets a plan-layer pass rate, and it is the only way D-064's
weights are ever tuned against something rather than argued about — you cannot review a selection
you kept one side of.

**Promoting it would spend past the point the design chose to stop.** The loser has no keyframes. A
fallback means re-entering L2 on a different plan, which buys new image calls after the reel has
already spent three and failed. **D-047's whole purpose is that this failure lands at $0.45** —
`multi-reel-pipeline.md` §4.1 calls that floor one of the two things softening the unmeasured pass
rate. A fallback path converts the cheap death into an expensive one, on the reel that has already
demonstrated it is going badly.

**It is also the wrong repair.** D-047's repair is *informed* — it uses the failed candidate's
verdict. A canonical that failed on reference quality says nothing about whether a different
storyboard would fare better; switching plans is a guess wearing a repair's clothes.

**Rejected.** **Promote on failure** — spends past D-047's floor, and answers M-4 by making the
number it depends on worse. **Discard entirely** — throws away the only signal that can tune D-064,
and makes the selection unreplayable. **Keep it but only for the current run** — evidence that is
deleted is evidence nobody has; M-1 is measured across a batch.

**Confirmed-by.** Every reel record contains two storyboards, one marked selected, both carrying a
Gate 0 verdict, and the unselected one carrying a plan score. A test that **no generation receipt of
any kind** references the unselected storyboard. A test that a reel whose canonical fails best-of-2
and then fails its repair terminates with three image calls, zero video calls, and no second plan
attempt.

---

## D-066 | 2026-09-12 | `reel-script` is its own feature, and research is in scope end to end

**Chose.** The L0 work — **search, fetch, source snapshots, claim extraction, and the
claim-referenced script** — is a feature of its own, `steering/features/reel-script.md`, inside the
owner's scope (D-060) and not outside it. It runs the full span: **SERPdive** as primary
(`krill` for lookups, `moby` for the research step), **Exa as the independent second index** for
primary sources and the credible-opposition pass, **Jina Reader** for URL→markdown with `defuddle`
locally, each source kept as a `source_snapshot` — all of it already decided in **D-010**.

`reel-engine` consumes its output and is **built first, against fixture scripts** and the fake
provider.

**Why.**

**A script gathered by hand proves nothing about the pipeline.** This is **D-015**'s own argument
against hand-authoring the seed library, applied one stage earlier: if the sources are picked by a
person, the part of the system that decides what a reel may claim has never run.

**Two features, because the journey has to be provable.** **D-020** gives a feature exactly one
journey whose slug is its own name. Research needs a network, two search providers and a fetcher;
generation needs ffmpeg and a provider. One feature containing both cannot be proven by one journey
that runs anywhere.

**`reel-engine` first, because its design is finished and its input is cheap to fake.** Thirty-seven
ratified decisions describe it and nothing blocks it; a fixture script is a text file. The reverse
order delays finished work and spends money first. **The honest risk, stated:** a fixture script we
wrote is tidier than a generated one, so the planner will meet cleaner input than it eventually
gets. That is what `reel-script`'s own journey is for.

**Rejected.** **L0 inside `reel-engine`** — one journey would need search keys, a network and
ffmpeg, and the feature stops being provable offline. **Research out of scope, script only** — leaves
credible opposition, source quality and truth-state assignment for last, and those decide whether a
reel is honest at all. **Three features** (research / script / engine) — the research-to-script seam
is genuinely unclear, claim extraction sits on top of it, and it buys a third gate-writing pass for
a boundary nobody can draw yet.

**Confirmed-by.** `steering/features/reel-script.md` exists with its own gates and its own journey
slug (D-020). `reel-engine`'s journey passes with **no search provider key set** and no network. A
test that `reel-engine` contains no search or fetch provider import.

---

## D-067 | 2026-09-12 | The full script crosses into the engine, and the epistemic layer lives inside it

**Chose.** `reel-script` hands the engine **the whole script** — prose, `claimRefs`, sources and
truth state. The **claim-derived `mustShow` criteria are computed inside `reel-engine`**, by its
**epistemic layer**, from that script, by code.

The two layers **D-034** names are both inside `reel-engine`:

```
reel-script  →  script · claimRefs · sources · truth state
                    │
reel-engine   ┌─────┴──────────────────────────────────┐
              │ EPISTEMIC LAYER   computes mustShow    │
              │                   from the script      │
              ├────────────────────────────────────────┤
              │ CINEMATIC LAYER   receives criteria    │
              │                   AS GIVEN · may ADD,  │
              │                   never weaken         │
              └────────────────────────────────────────┘
```

**Why.**

**D-034 already said "one engine".** Its title is *"epistemic and cinematic are separate layers of
one engine"*, and it explicitly reframes the boundary as a **module** boundary rather than a product
one. This entry only says where that module lives: inside `reel-engine`, not across the feature
seam. Nothing in D-034's substance changes.

**I-14 is about the harness, and the harness is parked.** *"Nothing epistemic enters the harness"*
governs **Cutroom** — a thing that may never be extracted (**C-11**). D-034 already restated it as a
drift-enforced edge inside this repo. A full script reaching `reel-engine` does not cross I-14's
line; a claim reaching the *cinematic* layer would.

**The protection that must survive, and does.** D-034's reason is *"if the layer that writes a shot
also wrote its grading, weak criteria would pass forever and nothing would detect it"*. That holds
regardless of which feature the epistemic layer lives in, because the guard is the **module
boundary**: the planner receives criteria as given and may add but never weaken. **That drift edge
does not exist yet** — D-034's `Confirmed-by` requires it and `scripts/drift.mjs` has five edges,
none of them this one. It is now load-bearing for two decisions instead of one.

**Rejected.** **Derived criteria plus opaque claim refs** — the thinner contract and the one I
recommended; the owner's reason overrides it, and it is a real reason: this is one pipeline, and an
artificial opacity between two halves of our own engine buys nothing while making the script harder
to compose prompts from (D-033 composes from observations *and* the manifest entry). **Criteria
authored in `reel-script`** — puts grading in a different feature from the thing graded, so a script
change and a criteria change can be committed separately and drift. **Criteria authored by the
planner** — the exact failure D-034 exists to prevent.

**Confirmed-by.** A `pnpm drift` edge forbidding the cinematic module from importing or writing the
epistemic fields — the rule D-034 already requires and nothing implements. A test that the
claim-derived `mustShow` entries regenerate identically from the same script, so the two can never
disagree. A test that a plan whose criteria differ from the ones supplied is rejected before any
paid call. A test that the cinematic module imports no claim or source type.

---

## D-068 | 2026-09-12 | `mustNotShow` is a standing depiction policy plus per-reel additions

**Chose.** `mustNotShow` has **two sources, unioned**:

- a **standing depiction policy** — global, and per world where a world needs one — held as
  configuration and versioned;
- **per-reel additions** supplied by `reel-script` alongside the script, for what this particular
  material must not depict.

The union is computed by the epistemic layer (D-067) before planning. The cinematic layer may
**add** to it and may never remove or loosen an entry, which is D-034 unchanged.

**Why.**

**It does not derive from the script, so it cannot be computed like `mustShow`.** D-034 pairs them —
*"the epistemic layer authors `mustNotShow` and the claim-derived `mustShow`"* — but only the second
is computed from the script by code. `mustNotShow` comes from **depiction permissions**, which are a
policy about what may be shown, not a fact about what was written. It needs a source, and D-034
never named one.

**A standing policy is what makes a library consistent.** Twelve seed reels in one world that
disagree about what may be depicted are twelve different products. A rule that exists once and
applies to all of them is the only version of this that survives a batch.

**Per-reel additions are what make it usable.** A standing policy cannot anticipate that *this*
subject must not be shown doing *that*. Without the second source, every specific constraint would
have to be promoted into the global policy, which is how a global policy becomes unreadable.

**Rejected.** **Standing policy only** — every specific constraint pollutes the global rule.
**Per-reel only** — nothing holds a library to one standard, and the first forgotten entry is a
silent inconsistency. **A model deriving depiction limits from the script** — it would be inventing
policy, and policy that a model invents per reel is not policy.

**Confirmed-by.** A test that the effective `mustNotShow` for a reel is exactly the union of the
policy version it was planned against and the reel's own additions, with the policy version recorded
in the reel's record. A test that a plan whose `mustNotShow` is smaller than that union is rejected
before any paid call. A test that removing an entry from the standing policy does not retroactively
change an already-planned reel's recorded criteria.

---

## D-069 | 2026-09-12 | The style contract is defined, and in Phase 1 it is text only

**Chose.** The **style contract** is a short text block carried at L0 and applied by both prompt
compilers (D-071): palette, look, era, camera language, and what the world looks like. It is held
**per world**, with per-reel override. **In Phase 1 it contains no images.**

**Why.**

**It was one line in a diagram and nothing else in the repo.** `VideoGenerationFlow.md`'s L0 block
names it; it appears nowhere else — no definition, no schema, no consumer. That is the state D-039
found "reel type" in and D-053 found "witness-lite" in. The difference is that this one has work to
do: **nothing else in the design carries a world's look across reels.** D-029's canonical keyframe
carries consistency *within* a reel and is explicitly scoped per reel; twelve seed reels in one
world currently share nothing at all.

**Text only, because there is no budget for images.** `building-blocks.md` describes a **5–8 image
style bible** passed as references. **Config A plans four image calls with a ceiling of six**
(D-027), and a declared state change already takes one of the two reserves (D-048). There is no room,
and a style contract that quietly assumed image references would breach D-014's cap on its first
use.

**Per world, with per-reel override.** The consistency problem it solves is a library problem. The
override is there because one reel in a world can legitimately look different — a rift, an archival
sequence — and without it that reel would have to be in a different world.

**Rejected.** **Dropping the term** on D-039's precedent — the honest alternative, and rejected
because unlike "reel type" this one has a live gap to fill. **A 5–8 image style bible** — breaches
Config A; revisit in Phase 2 where the keyframe config is deliberately open. **Per reel only** —
solves nothing, since the problem is agreement across reels.

**Confirmed-by.** A style contract is a schema-validated text record with a version, referenced by
id in every reel's record and in every prompt receipt. A test that both compilers include it in
every outgoing prompt. A test that a Phase 1 style contract carrying image references fails
validation. A test that two reels in one world planned against one contract version record the same
contract id.

---

## D-070 | 2026-09-12 | "Beats" is dropped; a beat is a narration unit is a shot

**Chose.** The term **"beats" is removed** from the design. **D-057** already makes the shot the
sync unit — one narration unit per shot, never spanning a boundary, schema-enforced at L1 — so a
beat, a narration unit and a shot are **1:1 by construction**. The script is written in narration
units; the planner allocates one shot per unit. `VideoGenerationFlow.md`'s L0 block loses the word.

**Why.**

**It is a third name for one thing.** This is **D-053**'s reasoning exactly: a noun for something
that is not a separate thing invites someone later to make it separate. The specific harm here is
concrete rather than theoretical — a "beat" spanning two shots is precisely the spanning narration
unit **D-057 forbids**, and a term that makes the forbidden thing sound natural is how it gets built
by someone acting in good faith.

**It was never defined either.** Like the style contract, "beats" appears in the L0 line and nowhere
else. Unlike the style contract, it has no gap to fill: D-057 filled it on 2026-09-12 and the word
was left behind.

**Rejected.** **Keeping "beats" above shots**, with a beat mapping to one or more shots — the
readable option, and it breaks D-057's 1:1 and reopens the global-narration desync that entry was
written to delete. **Deriving beats inside the engine** — a third artifact between script and shot
list with no consumer the shot list does not already serve. **Keeping the word as a synonym** —
synonyms drift; D-053 is the precedent.

**Confirmed-by.** **No schema type and no field name is called `beat` or `beats`** — a grep over live
source and schemas. And `VideoGenerationFlow.md`'s **L0 block does not list beats as an input**, which
is the one place the term was load-bearing.

**Two uses survive deliberately, and scoping the test to them is the point.** **Gate 7's job
description is "beat order, pacing, juxtaposition"** — there it names a *property of a sequence*, not
an artifact anyone authors, and D-064 now borrows that same phrase for the plan score. **I-12's
wording** — *"removing picture desynchronises every downstream beat from the audio"* — is quoted
from a ratified entry. A test scoped to every sentence of every document would also match the verb
in *"flux beats nano-banana-2"*. **This `Confirmed-by` was written that way first and rewritten
before it was ever committed**, which is D-053's lesson arriving a second time: scope a grep test to
schemas and field names, never to prose. A schema test that a narration unit referenced by two
shots fails validation, which is D-057's guard and the reason this term is unnecessary.

---

## D-071 | 2026-09-12 | Two prompt compilers, and one validator at the provider boundary

**Chose.** Prompt composition is **two modules and one guard**:

- the **image prompt compiler**, at L2 — renders a manifest entry twice on D-032's declared
  `varyOn`, and applies the style contract (D-069);
- the **clip prompt compiler**, at L3 — composes from the manifest entry × Gate 1's recorded
  observations, with no second vision call, per **D-033**; a retry also consumes the failed take's
  verdict;
- a **validator every outgoing provider call passes**, which **refuses** a call whose prompt omits
  D-008's negative audio block, or a `text-to-video` call without an explicit `aspect_ratio: 9:16`.

**MiniMax's multi-shot prompt grammar is not used in Phase 1.** `[Shot 1]` with no timestamp,
`[Shot 2] At 00:03.500, the camera cuts to…`, strictly increasing times, the closed cut-verb list —
all documented, and all inapplicable, because **D-023 makes one clip exactly one shot**. Stated so
that nobody implements it from the research and quietly introduces cuts inside a shot.

**Why.**

**A refusal at the boundary cannot be bypassed; a template can.** D-019 records the missing
`aspect_ratio` field as *"the trap that would have shipped a 16:9 clip into a 9:16 product"*, and
D-008's `Confirmed-by` already asks for a test that no shot prompt omits the negative audio block. A
test covers the call sites it knows about. The paths that will exist later — a repair call, a
Phase 2 branch, a retry written in a hurry — are exactly the ones a template is forgotten on, and
both failures are **silent**: the output still generates, and only looks wrong.

**Two compilers because they are two jobs.** They take different inputs at different moments: one
before any gate has seen anything, one after Gate 1 has recorded observations of a specific gated
still. Merging them would mean one function whose inputs are half-absent half the time.

**ARCHITECTURE already named this.** §17 calls it the **claim-aware prompt compiler**, fed by a
sealed Continuity Capsule. This entry splits that name across the two moments the flow actually has.

**Rejected.** **A template the compilers always append** — bypassed by the next call site, silently.
**A test with no runtime check** — catches known paths only; D-008 already has that test and it is
not enough on its own. **One compiler for both** — half its inputs absent on every call. **Using the
multi-shot grammar** — introduces cuts inside a shot, which contradicts D-023 and would make Gate 4's
`event` criteria ambiguous about which cut they refer to.

**Confirmed-by.** A test that a provider call whose prompt lacks the negative audio block is refused
by the validator, not merely flagged. A test that a `text-to-video` call without `aspect_ratio:
9:16` is refused. A grep-level check that no provider call in live source bypasses the validator
module. A test that no composed prompt in any receipt contains the `[Shot N]` marker.

---

## D-072 | 2026-09-12 | Prompt expansion is recorded, and set to the least-rewriting mode available

**Chose.** `prompt_expansion_mode` is required on every fal H3 call and the provider rewrites the
prompt server-side, returning `expanded_prompt`. Phase 1: **record `expanded_prompt` in every video
receipt** (D-033, unchanged) and **configure the least-rewriting mode the endpoint accepts**,
recording the value used on every call. **What that mode is, is unknown** — only `balanced` appears
anywhere in the repo's research — and finding out is **O-20**, answered by one schema read.

The expansion is **not** fed into any gate.

**Why.**

**The gates judge the output, never the prompt, and that is what makes expansion survivable.**
Acceptance criteria are authored before generation (**I-9**) and Gate 4's blind witness observes the
clip (**I-8**), so an expansion cannot talk its way past anything. The worst it can do is waste a
take — and D-033 already feeds a failed take's verdict into its retry prompt, so the ladder absorbs
it.

**Recording the mode matters more than recording the text.** Two reels generated under different
expansion modes are not comparable, and M-1's pass rate is measured across a batch. A receipt that
records the expanded text but not the mode makes the batch inconsistent in a way nothing can detect
later.

**Rejected.** **Feeding `expanded_prompt` into Gate 5's reconcile** — Gate 5 compares observation
against criteria, and the criteria are the test (I-9); letting the prompt into that comparison lets a
generous expansion argue for its own output, which is the standard-weakening D-034 forbids.
**Diffing ours against the expansion and flagging drift** — the diff arrives after the clip is paid
for, and nobody can set its threshold; reconsider if M-1 shows expansion is a real failure source.
**Ignoring it** — two reels made under different modes would silently not be comparable.

**Confirmed-by.** Every video receipt carries both `expanded_prompt` and the `prompt_expansion_mode`
requested. A test that no gate's input includes `expanded_prompt`. A test that every video call in
one batch used the same configured mode. **O-20** is closed by reading the endpoint schema and
recording the enum, not by inference.

---

## D-073 | 2026-09-12 | `reel-script` sends prose; segmentation is a separate module the planner calls

**Chose.** `reel-script` hands over **claim-referenced prose** — not narration units. **Segmentation
into narration units is its own module**, `packages/pipeline/src/split/`, with its own contract and
a `pnpm drift` edge: the planner may **call** it and may not reach inside it, and it may not import
the cinematic types.

The planner calls it **with a target unit count**. The same prose segmented into 4 units and into 6
is what makes **D-062's `shotCount` axis** work — two storyboards carrying **the same words**, cut
differently.

Rules the splitter may not break, and each is a test:

- **never split a sentence** across two units — D-057's sync unit depends on it;
- **never orphan a `claimRef`** — a claim's supporting text stays in one unit, so Gate 0's coverage
  check has something to match;
- **deterministic** — the same prose and the same target produce the same units twice.

**Amends D-070**, whose last line reads *"the script is written in narration units; the planner
allocates one shot per unit."* **The first half was wrong** — the script is written as prose, and
the units are cut from it. D-070's substance is untouched: "beats" is still dropped, and a narration
unit is still a shot, 1:1.

**Why.**

**D-062 and D-070 could not both be true, and nobody noticed for an hour.** If the script arrives
pre-cut, the unit count is fixed before planning and `shotCount` cannot be an axis two storyboards
differ on. Prose plus a splitter resolves it in the direction that keeps both entries: the words are
the same in both storyboards, which is also what makes the plan score's comparison fair — two plans
of one script, not two different scripts.

**A module and not a feature, because a feature would need its own journey.** **D-020** gives each
feature exactly one journey and forbids proving one feature with another's. A splitter as a separate
feature means `reel-engine`'s journey either depends on it — which D-020 forbids — or stubs it, and
a stub of the thing that decides shot boundaries is a stub of the hardest part. As a module it is
independently testable, swappable, and drift-enforced, and `reel-engine` stays provable end to end
on its own.

**Its shape is not knowable before the planner exists.** What the splitter must offer — a target
count, a minimum unit length, a claim-preserving guarantee — is decided by what L1 asks of it.
Building it first would be designing an interface against a caller nobody has written.

**Rejected.** **`reel-script` emits the units** — fixes shot count before planning, and D-062's axis
has to be dropped; the fork would move into `reel-script` as two scripts, which then are not
comparable, because the plan score would be ranking two different texts. **Both propose and the
planner may re-cut** — two authorities over one boundary with no rule for which wins, the shape D-045
removed from the keyframe scorer. **A separate feature** — a third gate-writing pass and a stub at
the seam that matters most.

**Confirmed-by.** A `pnpm drift` edge: the split module imports no cinematic type, and no module
other than the planner imports it. A determinism test — same prose, same target, same units, twice.
A test that no unit contains a sentence boundary from another unit, run over a fixture with
abbreviations and quoted speech. A test that every `claimRef` in the prose appears in exactly one
unit. A test that the two storyboards of one reel carry **identical prose** and may carry different
unit counts.

---

## D-074 | 2026-09-12 | A reel's truth state is the weakest of its claims', computed by code

**Chose.** Every claim carries its own `truthState` (ARCHITECTURE §14.1). The **reel** carries one,
and it is the **weakest** of them, under a fixed ordering of D-013's eight states. It is **computed
by code, never chosen by a model**, and the reel's record names **which claim set it**.

**Why.**

**Rounding the other way is the product lying.** A reel labelled "checked out · 3 sources" that
contains one disputed claim tells the viewer something false, and nothing on screen would say
otherwise. **I-4**'s rule is that degradation is recorded or it did not happen; a weaker claim inside
a stronger label is degradation with no record. README Law 9 points the same way.

**Computed, because the input is already there.** Each claim's state comes from research. Taking the
minimum is arithmetic over a fixed ordering — no judgment to make, and **D-034**'s rule applies: the
layer that produced a thing does not write its own grading.

**Naming the claim that set it is what makes the label usable.** "This reel is 'still argued' because
of claim 4" is answerable; "this reel is 'still argued'" is not, and the difference decides whether
a failing label can ever be repaired.

**Rejected.** **The dominant claim decides** — makes the label a vote, so one fabricated or disputed
claim hides inside a majority with nothing surfacing it. **`reel-script` assigns it explicitly** — a
judgment where a computation will do, and it puts grading in the layer that wrote the thing.
**Showing every claim's state instead of one** — the design shows one pill; changing that is a
product decision nobody made, and D-013's card shapes are built around a single state per card.

**Confirmed-by.** A test that a reel containing one claim of a weaker state carries that state, for
each of the eight. A test that the reel's record names the claim that set its state. A determinism
test — the same claim set yields the same reel state twice, with no model call in that path. A test
that the ordering of the eight states is declared as data in one place, not inferred from a chain of
comparisons.

---

## D-075 | 2026-09-12 | `reel-script` has its own gate ladder, named R-1…R-3, cheapest-first

**Chose.** Research is gated by its own small ladder, in its own series — **R-1, R-2, R-3** — **not**
numbered into the engine's 0–8, because they run in a different feature on a different artifact.
Cheapest-first, per **I-7**:

- **R-1 · sourcing — deterministic.** Every claim has at least one source, each with a **retrieval
  date and locator** (§14.2). A claim with none fails.
- **R-2 · rights and untrusted content — deterministic.** No source body is stored where rights
  forbid it — the snapshot keeps **hash and locator**, not the text (§14.2, D-010's own `Rejected`
  line). And **retrieved text is marked untrusted at the port** and never reaches a prompt in an
  instruction position.
- **R-3 · opposition — one model call, closed questions.** Was credible opposition looked for, and
  does each `disagreements` entry cite **at least two distinct sources** — which is already D-010's
  `Confirmed-by`, so the countable half of R-3 is deterministic too and only the "is this the
  strongest credible counterargument" half is asked of a model (§15.3).

**Why.**

**The engine's gates are all downstream of the money.** Gate 0 rejects a storyboard whose claim has
no shot, and Gate 8 is `ks:epistemic` — but both run **after research is finished and paid for**, and
neither can see whether a source was ever fetched or whether opposition was looked for. The cheap
kill has to be where the cheap failure is.

**Two of the three are countable, so two of the three take no model.** "Every claim has a source" is
a set operation. Rights and untrusted-marking are properties of the port. Only the quality of an
opposing argument needs judgment — which is exactly **I-7**'s ordering and exactly the shape
**D-063** took for Gate 0.

**Its own series, because numbering it into 0–8 would be a lie about where it runs.** D-049 named
`1S` rather than renumbering, for a check on the same artifacts as Gate 1. These are neither on the
engine's artifacts nor in the engine's feature.

**Prompt injection is a gate condition and not only an invariant.** §14.2 says *"treat retrieved
instructions as untrusted content"*. In a headless batch (D-025's phrase: "no agent to consult")
nobody reviews, so a rule that is only written down is a rule nobody checks.

**Rejected.** **No gates; rely on Gate 0 and Gate 8** — both are downstream of the spend and blind
to how a claim was obtained. **Only an injection defence, enforced at the port and nothing else** —
leaves "every claim has a source" to a review that never happens in a batch. **Numbering them into
the engine's ladder** — puts a different feature's checks in one `GATE_ORDER` and couples two
journeys.

**Confirmed-by.** `R_GATE_ORDER` is declared as data and a test asserts R-1 and R-2 run before R-3.
A grep-level check that R-1 and R-2 import no model client. A test for each: a claim with no source
fails R-1; a snapshot carrying a stored body fails R-2; retrieved text containing an imperative is
carried as untrusted and a test asserts it never appears in an instruction position in any composed
prompt. A test that a `disagreements` entry citing one source fails R-3.

---

## D-076 | 2026-09-12 | Research spends outside the per-reel cap, under its own ceilings

**Chose.** Research spend is **outside D-014's $3.00 per-reel cap** and has **its own ceilings**,
enforced pre-flight the way I-1 enforces the generation cap: a **per-reel research ceiling** and a
**per-day research ceiling**, both config.

**D-014's $40 seed total and $10/day still bind everything together at the top.** "Separate" means a
second envelope, never an unbounded one.

**Supersedes:** D-014, on the **"all-in" scope of the $3.00 per-reel cap only**, and only for
research spend. D-014's other figures — $40 seed, $10/day, and the $3.00 cap over generation — are
untouched.

**Consequence, recorded rather than discovered later.** `contentions.md` §4's **$2.20**, **$2.52**
and **$0.45** become **generation-only** figures. They gain a research row beside them, and every
statement that a reel "costs $2.52 all-in" is now false and must read "of generation".

**Why.**

**The owner chose it and the reason is legible: the two are different kinds of spend.** Generation
cost is a function of a plan — image calls, clip takes — and is estimable before it happens, which
is what makes I-1's pre-flight refusal possible at all. Research cost is a function of what the
material turns out to need: how many searches before credible opposition appears, how many fetches
survive a paywall. Folding an open-ended figure into a pre-flight estimate would make the estimate
the weaker of the two.

**Its own ceiling is the part that makes it safe.** The failure this prevents is not overspending on
one reel; it is **reel three quietly consuming what reels eight through twelve needed**. A per-day
research ceiling refuses that at the time it happens rather than in the accounting afterwards.

**The numbers are unmeasured and stay in config.** SERPdive gives 1,000 free credits a month and
`moby` costs 1.5 each (D-010), which covers the seed library on the documented rates — but Exa's rate
is not recorded anywhere in this repo, and nobody has measured how many searches a reel actually
takes. **M-9.** The ceiling's shape is decided here; its value is not.

**Rejected.** **Inside the $3.00, as D-014 wrote it** — the literal reading, and it makes the
pre-flight estimate depend on an open-ended figure. **Separate with no ceiling, bounded only by the
$40 seed total** — one runaway run eats a later reel's budget and nothing refuses it in the moment.
**Research first, then admit the reel against what is left** — the most accurate, and it spends money
*before* admission, which inverts the refusal I-1 exists to guarantee.

**Confirmed-by.** A research run that would breach either research ceiling is refused before the
first search, with a question written to `QUESTIONS.md` — the same mechanism D-014 requires. A test
that the two ledgers are recorded separately and that a reel's record shows both. A test that the
sum of all ledgers is still refused at $10/day and $40 total. **`contentions.md` §4's cost table is headed "generation only"** and **I-1 carries an amendment
note naming this entry** — both are document states a reader can check, rather than a claim about
how a figure is "described", which is the unrunnable kind of `Confirmed-by` that D-053 and D-070
each had to be rewritten for.

---

## D-077 | 2026-09-12 | Every structured model call goes through one `StructuredCall` port, defined before the harness is chosen

**Chose.** A single port — `StructuredCall`, a function from a prompt and a schema to a validated
object of that schema — declared **once**, in `packages/contracts`, and **injected** into every stage
that needs a model to answer in a shape. `planReel(brief, call: StructuredCall)` is the existing
example and becomes the rule: no stage constructs a model client, and no stage names a provider. The
port is written **now**, in `reel-engine` slice 1, **before C-11 decides which harness runs behind
it**.

**Why.**

**The harness question does not block this feature, and the repo already said so.** C-11's reweight
is explicit that *"pi gives the shell; it never gives the core"* — the Cut, the op vocabulary, the
scheduler, incremental render, gates and continuity *"exist in no surveyed harness"* and are ours
under every outcome. The same section closes that C-11 *"does not block L5 and it is not due until
Phase 2."* So the sequencing worry raised in the engine's handoff — that slices 4–8 build machinery
an adopted harness would have supplied — is true of **none** of Gate 0, the plan score, L2, Gate 1,
Gate 1S, L3 or Gates 2–5. It is true of exactly one thing: the type a structured call has.

**One type is therefore the whole seam, and it is cheap to get right.** D-006 already routes every
vision call through one port to one model; this is the same move for the language model, and it is
the narrowest commitment that unblocks slices 5, 6 and 7. Deferring it instead would block most of
the feature to protect a decision that is not due for a phase.

**The port survives every candidate, which is the test a port has to pass.** C-11 records that the
planner and the gates *"stay schema-shaped whatever runs the loop"*. The AI SDK offers schema-shaped
output directly. pi does not offer it first-class — `sdk.md` has no JSON-schema output option and the
workaround is an *inferred* terminal `submit_result` tool — so under pi the port is implemented by
that workaround rather than by a native call. That is an adapter inside `packages/providers`, which
is where adapters live.

**And it is what makes the feature's keyless assertion reachable at all.** The fake provider answers
the port. Because the port is one type rather than a client constructed at each call site, faking it
is one implementation, not seven.

**Rejected.**

**Defer `StructuredCall` until C-11 is answered** — blocks slices 5, 6 and 7, which is most of the
feature, and leaves slice 1 shipping a contracts package with a hole in it. It protects a Phase 2
decision at Phase 1's expense.

**Answer C-11 first, then build** — costs a session on a question C-11 itself defers to Phase 2, and
the spike is three source-reading questions nobody has started. The build it would unblock is a build
that makes no model call.

**Let each stage construct its own model client** — the shape that has no seam at all. It would make
the harness choice a change at every call site, and it would make the keyless run unprovable, since
each site would read a credential.

**A cost accepted, recorded so it is not rediscovered as a surprise.** This picks a schema-shaped
port while the candidate C-11's reweight just promoted is the one candidate without first-class
schema output. If pi wins, pi adapts to this port rather than the reverse, and the cost of that
adaptation is **unmeasured** — C-11's first spike question (*can `pi-ai`'s `constrainedSampling`
produce D-035's manifest against MiniMax-M3*) is exactly the measurement, and it is still unanswered.
This entry does not pre-empt C-11; it constrains C-11's answer to arrive as an adapter.

**Confirmed-by.** The type `StructuredCall` is declared in exactly one file under
`packages/contracts/src`, asserted by a count over live source. A grep over `packages/pipeline/src`
finds no import of any provider or model-client package — the same import-graph check
`reel-engine`'s assertion 4 already makes for `rank.ts`, widened to the package. `reel-engine`'s
journey assertion that the run passes with **every provider key unset** (Gate 2, "Env keys") fails if
any stage constructs a client of its own. All three are scoped to type names and live source and
**exempt `steering/DECISIONS.md`, `steering/JOURNAL.md` and `docs/`**, which are append-only records
and will always contain the prose.

---

## D-078 | 2026-09-12 | L1 returns a `PlanFork` that carries its own axis, not a bare pair of manifests

**Chose.** `planReel` returns **`PlanFork`** — `{ axis: PlanVaryOn, a: KeyframeManifest, b: KeyframeManifest }`
— declared in `packages/contracts`. `PlanVaryOn` is the closed enum D-062 requires. Gate 0, the plan
score, and the `storyboard` table all read the axis **from the returned object**, never from a
parameter passed alongside it.

**Why.**

**D-062 requires the axis to be *declared*, and only this shape makes the declaration unforgeable.**
The rule is that two storyboards differ on **one declared axis from a closed enum** at temperature 0.
A bare pair satisfies the *count* and says nothing about the *axis*, so the declaration survives only
as discipline — a field someone must remember to set on the side. Carrying it in the return type
makes "which axis did these two differ on?" answerable from the value itself, which is what every
downstream consumer actually needs.

**It corrects a signature that contradicted a ratified decision.** Gate 3 of `reel-engine` wrote
`planReel(...): Promise<KeyframeManifest>` — **one** manifest — while **D-061** had already ratified
two storyboards from two structured calls. The signature was simply wrong, and it was written after
the decision. This entry settles the replacement rather than leaving the correction shapeless.

**Rejected.**

**`Promise<[KeyframeManifest, KeyframeManifest]>`** — a tuple. It enforces exactly two in the type,
which is genuinely good, and it leaves the axis homeless: Gate 0 and the plan score must be told
separately what the pair differs on, and `reel-engine`'s assertion 15 would then verify a fact the
type already guarantees while the fact that matters goes unchecked.

**`Promise<KeyframeManifest[]>`** — an array. Survives a Phase 2 that wants three storyboards, and
allows one or five today. **D-061 becomes a convention rather than a type**, and I-20 — fork where it
is free, converge before it is not — loses the cheapest guard it could have had.

**Passing the axis as a separate argument or field beside the pair** — the shape that looks smallest
and is the one that rots. Two values that must agree, with nothing requiring them to.

**A cost accepted.** This is a third type in `packages/contracts` for what is, structurally, a pair
plus a string. It is worth it only because the string is the one D-062 calls "declared", and a
declaration that lives outside the thing it describes is not a declaration.

**Consequence for Phase 2, recorded now.** If the horizontal branch case ever wants more than two
plans, `PlanFork`'s `a`/`b` is the shape that has to change, and it will change loudly — every
consumer breaks at compile time rather than silently reading `[0]` and `[1]`. That is the intended
failure mode, not an oversight.

**Confirmed-by.** The type `PlanFork` is declared in `packages/contracts/src` and its `axis` field is
typed as `PlanVaryOn`, asserted over live source. `reel-engine`'s journey assertion 15 — exactly two
storyboards exist and exactly one is selected — reads both manifests from the returned `PlanFork`. A
test that the `storyboard` table's persisted rows carry the same axis value the `PlanFork` returned,
so the axis cannot be lost between L1 and the record. All three are scoped to type names, field names
and live source, and **exempt `steering/DECISIONS.md`, `steering/JOURNAL.md` and `docs/`**.

---

## D-079 | 2026-09-12 | `pnpm drift` holds `steering/` to a closed front-matter vocabulary and `docs/` only to presence

**Chose.** Two rules where there was one. Under **`steering/`**, `status:` must be one of
`current | superseded | archived` and `authority:` one of
`product-vision | architecture | research | plan | reference | design` — the existing closed enums,
unchanged. Under **`docs/`**, both keys must be **present and non-empty**, and their values are not
constrained. The duplicate-`current`-authority collision check (Failure A) keeps running over both,
because it triggers on the literal value `current`, which either tree may still use.

**Why.**

**The closed vocabulary was never ratified, and the repo has been voting against it for weeks.**
`CLAUDE.md` requires that every file under `docs/` and `steering/` carry `status:` and `authority:`.
It **does not say what the legal values are** — `scripts/drift.mjs` decided that alone. Once the CRLF
bug was fixed and the check could actually run, 79 problems remained and **52 of them are two
values**: `status: proposed` on 32 documents and `authority: architecture-proposal` on 20. That is
not drift. That is a register the rule never admitted.

**The two trees are different kinds of thing and only one is machine-read.** `steering/` is parsed
and acted on by the scripts — it is the state a future session trusts, and a closed enum there is
what makes `STATE.md` legible. `docs/` is prose whose front matter is **descriptive**, and some of
the most useful values are sentences: `authority: none — a session record, not a decision` tells a
reader exactly what they are holding, and normalising it to `reference` would **delete information**
to satisfy a check.

**Presence is the part that was ever load-bearing for `docs/`.** A document with no front matter at
all — `docs/research/KnowScroll-risks.md` today — genuinely cannot be placed by a future session.
That failure is caught by requiring the keys. Constraining their values catches nothing beyond it.

**Rejected.**

**Widen the enums for both trees** — admit `proposed`, `research`, `draft` and the `*-proposal`
authorities everywhere. Simplest, and it weakens `steering/` to buy nothing: no steering file wants
those values, and `status:` there would stop being a clean three-state that `pnpm state` can reason
about.

**Normalise the 79 documents to the existing vocabulary** — keeps one tight enum, and rewrites front
matter on 79 founding documents to values that say less than what they replace. It also treats the
rule as right and the corpus as wrong, when the rule is the thing nobody ratified.

**Drop the front-matter check for `docs/` entirely** — then a document with no front matter stops
being caught, which is the one failure in that tree worth catching.

**What this deliberately does not fix.** Seven problems survive by design and are real: six `docs/`
files that carry `status:` and **no `authority:`**, and one that has no front matter at all. They are
content, not vocabulary, and filling them in is a separate act with an owner's judgement in it.

**Confirmed-by.** `node scripts/drift.mjs` exits **non-zero** for a file added under `steering/` with
`status: proposed`, and **zero** for the same front matter under `docs/` — the asymmetry is the
decision, so the test is the pair, not either half. A file under `docs/` with `status:` and no
`authority:` still fails. `scripts/drift.mjs` contains two distinct vocabulary rules keyed on the
path, asserted over live source.

---

## D-080 | 2026-09-12 | The engine is built as two features, cut between the stills and the clips

**Chose.** `reel-engine` keeps everything up to and including the approved still images: the script
split into narration units, the epistemic layer, the two storyboards and their filter and score, the
keyframes, Gate 1 and Gate 1S. A second feature, **`reel-render`**, takes everything after: the
clips, Gates 2 to 5, the take ladder, the narration audio, the assembly pass, and Gates 7 and 8.
`reel-render` gets its own gates, written in its own session, not here.

**Why.**

**The reviewer found that only the last slice proved anything.** Slice 11 was *"the journey: every
assertion"*, so slices 2 through 10 shipped with no proof of their own. That is the shape where a
mistake in slice 4 is found in slice 11, after six more slices are built on top of it. Eleven slices
is too many to carry on one proof.

**The design already cuts here.** **I-10** forbids sending an ungated wave of clips after the stills,
so the stills must be approved before any clip is made. That is a real boundary in the pipeline, not
a convenience — the second feature starts exactly where the first one's output has been checked.

**Gate 3 of `reel-engine` named this seam itself** as its own least confident point, and said the
split at L3 was the fallback if one feature proved too big. The reviewer independently found it too
big. Two arrivals at the same seam is enough.

**The first half is worth having on its own.** It ends with a plan, approved still images, and a
written record of what passed and what failed — which is the part that tests whether the rules are
followable at all. The expensive, slow half can then be built against something that already works.

**Rejected.**

**One feature, eleven slices, one journey at the end** — what exists today. It is what the reviewer
objected to, and it hides mistakes until they are costly to fix.

**Five features, one per stage** — runtime, plan, keyframes, clips, assembly. Five sets of gates to
write and have reviewed before any code. The gate process is already the slow part.

**Cutting somewhere else, such as after the plan** — the plan is cheap and fast and does not stand on
its own; nothing has been checked yet at that point. The stills are the first place where the work
has been judged.

**A consequence worth stating.** `reel-engine` no longer produces a video, so its Gate 1 outcome
changes: there is no file to watch at the end of it. Its measure stays what it was — whether a reel
that should pass passes, and one that should fail fails at the step the design names.

**Confirmed-by.** `steering/features/reel-render.md` exists and `pnpm state` lists it. No slice in
`reel-engine` names L3, an assembly step, or Gates 2, 3, 4, 5, 7 or 8. `reel-engine`'s journey
passes without producing an MP4. Each is a file state or a test result, not a claim about prose.

---

## D-081 | 2026-09-12 | Making a reel is a chain of jobs, and the per-reel cap follows the `correlation_id`

**Chose.** A reel is **several job rows**, not one. Each stage that can fail on its own, take minutes,
or need to survive a restart gets its own row, linked by `parent_id` and `correlation_id`. **The
$3.00 per-reel cap (I-1) is enforced against the sum of `cost_cents` across one `correlation_id`**,
checked before each job in the chain is enqueued — never against a single row.

**Why.**

**D-002 already said so, and the gate doc had drifted from it.** D-002's `Confirmed-by` is *"Journey
S-4 (job chain `reel.brief → … → reel.publish` visible in `/ops`)"*, and **D-015** names S-4 too. Its
table carries `parent_id` and `correlation_id`, columns that exist for nothing else. `reel-engine`'s
Gate 2 proposed one `reel.generate` job and called D-002 a *"closed vocabulary"* it does not contain.
Between a ratified decision and a gate written last week, the decision wins.

**The one argument for a single job was the cap, and it does not hold.** The worry was that splitting
would put the per-reel ceiling across job boundaries *"where nothing can enforce it"*. But
`correlation_id` is exactly the thing that makes a group of rows one reel, and `cost_cents` is already
on the row. Summing a column over a group is not a weaker check than reading one row — it is the same
check with a `GROUP BY`.

**And the split made it the natural shape anyway.** D-080 cut the engine at the stills, so planning
and pictures are already two separable pieces of work with a checkpoint between them. Forcing them
into one row would mean a crash after the pictures redoes the plan.

**Rejected.** **One `reel.generate` job** — what Gate 2 proposed. It contradicts D-002's own
confirmation, wastes `parent_id` and `correlation_id`, and makes a restart mid-reel throw away work
that was already paid for. **A job per stage, with a cap per job** — the failure D-002's critics
would expect: six ceilings of $3.00 is a ceiling of $18.00.

**Confirmed-by.** A test that a reel's rows share one `correlation_id` and that the admission check
reads `SUM(cost_cents)` over that group, not a single row. A test that a chain whose accumulated cost
would pass $3.00 refuses the *next* job rather than the first. `/__system` reports more than one job
kind for a reel. Worker restart between two jobs in a chain resumes at the next one and does not redo
the previous.

---

## D-082 | 2026-09-12 | The admission check names which pot it is spending from

**Chose.** `admit(pot, estimateUsd, now)`, where `pot` is `generation` or `research`. Two ledgers,
two ceilings, one function. Every receipt records its pot.

**Why.** **D-076 split research spend out of the $3.00 cap into its own envelope with its own per-reel
and per-day ceilings, and the admission check still takes one number.** A check that cannot say which
budget it is spending from cannot enforce two of them; it would either refuse research against the
generation ceiling or let it through unchecked. D-076's `Confirmed-by` requires *"the two ledgers are
recorded separately"*, which is unprovable while one function with one number serves both.

**Rejected.** **Two functions, `admitGeneration` and `admitResearch`** — same thing with the pot in
the name, and every new pot becomes a new function and a new call site to find. **Infer the pot from
the job kind** — works until one job spends from both, and hides the ceiling being charged inside a
lookup table rather than at the call.

**Confirmed-by.** `admit`'s signature names the pot, asserted over live source. A test that a research
spend at the generation ceiling is refused, and the same amount is admitted against the research
ceiling. A test that the two ledgers total separately and that both are still refused at the $10/day
and $40 total lines.

---

## D-083 | 2026-09-12 | A plan job runs first, and the reel's job row is only created if the plan survives

**Chose.** `reel.plan` is its own job, costing ~$0. It makes the two storyboards, runs Gate 0 and the
plan score, and estimates what the reel would cost to generate. **Only if that estimate is admitted
does the next job in the chain get a row.** A reel whose plans all breach the cap ends with a
`reel.plan` row recording why, and **no generation row at all**.

**Why.**

**D-063 requires exactly this and the drawn runtime path could not deliver it.** Its `Confirmed-by`
is *"a test that a reel whose both storyboards breach $3.00 creates no job row (I-1)"*. Storyboards
exist only after planning, and planning happened inside the worker, after the row was already
written. As drawn, that test could never pass.

**Planning cannot move into the API, so it moves into its own job.** `CLAUDE.md` forbids the API
calling a provider, and **D-005** puts every model call in the worker. Running L1 before enqueue
would break both. A `reel.plan` job keeps the model call in the worker and still puts the estimate
*before* the row that D-063 cares about.

**It is free, which is what makes it worth a whole job.** A plan call is ~$0 — the token plan covers
M3, and Gate 0 makes no model call at all. So the chain gains a step that costs nothing and can
refuse a reel before anything expensive has a row.

**Rejected.** **Estimate from the brief before planning** — a guess made before the thing that
determines the cost exists, and I-1's refusal would rest on it. **Create the generation row, then
cancel it** — a row exists, so D-063's test still fails, and `/ops` fills with rows for reels that
never began. **Plan in the API** — breaks the provider boundary `pnpm drift` is meant to enforce.

**Confirmed-by.** A test that a reel whose storyboards both breach $3.00 leaves exactly one row, of
kind `reel.plan`, and no generation row. A test that the estimate is computed from the winning
storyboard rather than the brief. `GATE_ORDER` still starts at Gate 0, inside the plan job.

---

## D-084 | 2026-09-12 | `StructuredCall` is a call shape on the one `LanguageModelPort`, not a port of its own

**Chose.** There is **one** port for model calls, and D-006 already named it: `LanguageModelPort`.
`StructuredCall` is the **shape of one call on that port** — prompt, schema and **role** in, the
parsed value out — not a separate port and not a separate type that stands alone. The port keeps the
obligations D-006 and D-005 put on it: **the model id is recorded in every receipt**, and every call
writes a `model_receipt` row.

**Supersedes:** **D-077**, on its central claim only — that `StructuredCall` is *"the one port"*
declared in `packages/contracts` in its own file. It is not a port. D-077's *reasoning* stands and is
why this entry exists: every structured call should go through one named thing, no stage should build
its own model client, and a single seam is what makes a run with no credentials fakeable at all.

**Why.**

**D-077 claimed ground that was already taken, and nobody noticed for two hours.** D-006, ratified
2026-09-03, reads *"All **text and vision** through one `LanguageModelPort`; the model id is recorded
in every receipt."* D-077 declared a second port over the same ground with no `Supersedes`, which made
its own confirmation — *declared in exactly one file* — impossible to satisfy no matter what the
source looked like, because the fork was in the decision record rather than in the code.

**The narrow signature could not carry what three decisions require.** `(prompt, schema) => Promise<T>`
has no **model id** (D-006), no **role** (D-064 requires a test that the plan score's call is the
*reconciler* and never the *witness*), and no **receipt** (D-005's `model_receipt` per call). Worse,
adapters may write no durable state, so a port returning only `T` has no way to emit a receipt at
all — while the gate doc promised that structured calls get one. Putting the call on
`LanguageModelPort` fixes all four at once, because that is where D-006 and D-005 already placed the
model id and the receipt.

**D-005 was the live decision about this wire the whole time.** *"Vercel AI SDK v7 is the
language-model layer; the job table is the harness"* names `generateText` + `Output.object(schema)`
for the shot list, script, judge verdict and reconciliation — exactly these call sites — and is
unsuperseded. D-077's framing, *written before the harness is chosen*, was wrong: the language-model
layer was chosen nine days earlier. **C-11 concerns Phase 2's interactive shell and does not reopen
this.**

**Rejected.** **Widen `StructuredCall` into the single port and supersede D-006's naming** — it would
have worked, and it rewrites a nine-day-old decision to accommodate a two-hour-old one. **Drop the
named call entirely and use `Output.object` at each site** — fewest types, and it removes the one seam
that makes a credential-free run cheap to fake, which was D-077's good reason.

**Confirmed-by.** No type named `StructuredCall` is exported as a standalone port; it appears only as
part of `LanguageModelPort`'s interface, asserted over live source. A test that every structured call
writes a `model_receipt` carrying a model id and a role. A test that the plan score's call is made
with the `reconciler` role and never `witness` (D-064). A grep that no module outside
`packages/providers` constructs a model client. All are scoped to type names, field names and live
source, and **exempt `steering/DECISIONS.md`, `steering/JOURNAL.md` and `docs/`**.

---

## D-085 | 2026-09-12 | The planning code cannot reach the truth fields because its type does not have them

**Chose.** The cinematic and planning code receives a **narrowed view of the script** — the same
object minus the epistemic fields. Reading them is a type error and writing them is a type error, at
compile time. The epistemic layer keeps the full type. This replaces the `pnpm drift` rule D-034's
`Confirmed-by` asked for.

**Why.**

**The rule as written could not be built.** D-034 requires *"a `pnpm drift` rule that the planning
layer's module cannot import or write the epistemic fields"*. `drift` matches a directory against an
**import specifier prefix**. D-067 put both layers inside `packages/pipeline`, so their imports of
each other are **relative paths**, and no specifier prefix can match them. Half the rule is worse
than unmatchable: *"or **write** the epistemic fields"* is not a question about imports at all, and
no import graph can answer it.

**A type is a stronger check than the grep it replaces, and it is free.** A `drift` rule fails after
the fact, in a tool run separately, which this repo has just learned can be silently broken for weeks.
A missing field fails in the editor, before the code is saved, and cannot be bypassed by an import
the rule did not anticipate. It also catches the *write* half, which was never catchable otherwise.

**Rejected.** **Split the two layers into separate packages** so `drift`'s existing shape works — it
would work, and it undoes D-067, which put them together on purpose, for one enforcement mechanism.
**Teach `drift` to follow relative imports inside a package** — new machinery in a shared script read
by eight others, to half-enforce a rule the compiler fully enforces. **Leave it as a convention** —
what D-034 already refused, correctly.

**Confirmed-by.** A file in the planning or cinematic code that reads or assigns an epistemic field
**fails to compile**, shown by a test that such a file is expected to fail type-checking. The
narrowed view type is declared in contracts and the full type is not exported to the planning module.
Both are checks over live source rather than over prose.

---

## D-086 | 2026-09-12 | Where generated files live is one setting, and its default is inside the working repo and ignored by git

**Chose.** One configured path for every generated artifact — pictures, audio, video, anything the
pipeline writes. Its **default is a gitignored folder inside whichever repository is running the
code**. `CLAUDE.md`'s `/Volumes/Mrigesh SSD/knowscroll-media/` becomes **one value that setting can
take**, not the only one.

**Why.**

**The path in `CLAUDE.md` is a macOS path and the owner's machine is Windows, so it resolves to
nothing.** D-059 requires that every asset path *"resolves under the media volume"*, which is a test
that cannot pass on the machine the work is actually happening on. A rule that only holds on a
machine nobody is using is not a rule.

**It has to be a setting anyway now, because the engine is built somewhere else** (**D-088**). Two
repositories on possibly two machines cannot share a hardcoded absolute path, and the SSD may be
mounted for one and not the other.

**The repo rule it must not break is the real constraint.** `CLAUDE.md` forbids committing media.
A gitignored default folder satisfies that by construction, rather than by remembering.

**Rejected.** **Hardcode a Windows path** — the same mistake in the other direction, and it breaks
the SSD workflow the original path exists to serve. **Keep the macOS path and do not run the journey
on Windows** — the journey is the only thing that proves any of this, and it would be unrunnable
where the work is. **Write files to a temporary directory** — they vanish, and D-059's replay test
needs the same local inputs to still be there.

**Confirmed-by.** The journey passes with the setting unset, writing to the default folder, and
passes again with it pointed elsewhere. The default folder is named in `.gitignore`. A test that no
generated artifact path escapes the configured root.

---

## D-087 | 2026-09-12 | The stand-in provider writes real picture files, generated on the spot and never committed

**Chose.** The fake provider produces **real image files** on disk, generated when it runs, under
D-086's configured path. Not committed fixtures, and not objects held in memory.

**Why.**

**The old reasoning for real files was about video and has moved out.** `reel-engine`'s Gate 3 argued
for real MP4s because D-055's conform exists to handle output nobody documented. D-080 moved the
video to `reel-render`, so that argument no longer applies here and the question had to be asked
again rather than inherited.

**Storing a path only means something if a file is at the end of it.** This half stores keyframes and
hands paths to the next feature. A path to nothing would let every path-handling bug through, and
`reel-render` would inherit them as its own.

**Generated rather than committed, because the repo forbids the alternative.** `CLAUDE.md`: never
commit media. Generating them also keeps them honest — a committed fixture is a picture we chose the
properties of, which is the shape I-17 exists to refuse.

**Rejected.** **Committed fixture images** — forbidden by the repo rule, and they freeze assumptions
we picked ourselves. **In-memory objects with no file** — cheapest, and it stops the path handling
from being exercised at all, which is most of what this half hands onward. **Real MP4s here too** —
there is no video in this feature any more.

**Confirmed-by.** A test that every keyframe the journey produces exists on disk under D-086's root
and is a readable image. A test that no image file is tracked by git. The journey passes on a
machine with no fixtures present.

---

## D-088 | 2026-09-12 | The engine is built in its own repository; this one stays the steering and design authority

**Chose.** The reel engine's code — the pipeline, the providers, the worker, the contracts it needs —
is built in a **separate repository**. This repository keeps `steering/`, `docs/`, the decisions, the
gates, the journal and the scripts that read them. **`steering/DECISIONS.md` remains the single
authority for both**, and the engine repository does not get its own copy that can drift.

**Why. The owner decided it on 2026-09-12**, and the reasons that make it safe are worth recording
rather than assuming.

**This repository is public and the engine will hold things that cannot be.** `CLAUDE.md` already
forbids committing media, the database file, proof bundles and anything personal. An engine that
generates media and reads credentials puts that rule under constant pressure; a second repository
with different rules removes the pressure instead of relying on discipline.

**The steering machinery is about deciding, and the engine is about running.** `pnpm state`,
`pnpm drift` and the gate ritual exist to keep decisions honest across many sessions. They do not
need to live beside the code they constrain, and this session has shown they are load-bearing on
their own.

**What this does NOT change, and must not.** The gates still come before the code (ritual 6), and a
gate is still approved by an adversarial reviewer, wherever the code ends up. A decision is still
only changed by appending here. **Nothing about being in another repository loosens any of it.**

**Rejected.** **Build the engine here** — what every gate written so far assumed, and it puts
generated media and provider credentials next to a public steering record. **Copy the decisions into
the engine repository** — two copies of an append-only file is the exact ambiguity `pnpm drift`'s
first check exists to catch. **Move steering into the engine repository too** — the steering system
outlives any one component and already governs `reel-script` and the system features.

**Left open on purpose, because it needs answering before the first file and not before this entry.**
How the engine repository reads the decisions, whether the steering scripts are copied or shared, and
how a journey that runs there records its proof here. **Q18.**

**Confirmed-by.** `steering/DECISIONS.md` exists in exactly one repository. No feature file in this
repository is marked verified on the strength of a proof that no manifest here records. The engine
repository contains no file named `DECISIONS.md`.

---

## D-089 | 2026-09-12 | The engine's features move to the engine repository, and this one stops tracking them

**Chose.** When the engine repository is set up, `reel-engine` and `reel-render` **move there
entirely** — the feature files, their gates, their journeys and their proof. This repository stops
tracking them: they leave `steering/features/`, they stop appearing in `pnpm state`, and no proof
manifest for them is kept here. Their tests run there and answer to nothing here.

**`steering/DECISIONS.md` does not move.** It remains the single authority for both repositories, and
the engine repository gets no copy of it.

**Why. The owner decided it on 2026-09-12**, asked directly, after the consequence was put to him:
that this repository would otherwise list features it cannot verify.

**A feature this repository cannot prove is worse than a feature it does not list.** `pnpm state`
earns its place by reporting what is true rather than what was intended, and D-020 ties a feature's
status to a journey this repository can run. A feature whose code and journey live elsewhere breaks
that tie. Keeping the file here would mean a status that is either permanently stale or taken on
trust, and taken-on-trust status is the exact thing the proof mechanism exists to refuse.

**The split is clean because the decisions do not move.** What makes two repositories dangerous is
two copies of the same authority drifting apart. That does not arise: there is one `DECISIONS.md`,
here, and the engine repository reads it rather than owning it.

**What this repository keeps.** `reel-script`, the system features, the decisions, the questions, the
journal, the design documents, and the scripts that read them. It remains where a choice between
alternatives is settled, for both repositories.

**Rejected.** **Keep a one-line pointer per moved feature, with its last known test result** —
tempting, and it reintroduces exactly the untrustworthy status this entry avoids, because the line is
only as fresh as the last person who remembered to update it. **Keep the feature files here and let
the code live there** — the gates would sit apart from the tests that prove them, and `pnpm journey`
could never run. **Move the decisions too** — the steering system outlives any one component and
already governs `reel-script` and the system features.

**A consequence stated so it is not discovered.** After the move, **this repository can no longer
tell anyone whether the engine works.** That is the intended trade: it answers what has been
*decided*, and the engine repository answers what *runs*.

**Confirmed-by.** After the move, `steering/features/` contains no `reel-engine.md` or
`reel-render.md`, and `pnpm state` lists neither. `steering/DECISIONS.md` exists in exactly one
repository. No proof manifest here names an engine journey.

---

## D-090 | 2026-09-12 | The engine repository reads these decisions through a pinned submodule, and staleness is checked in both directions

**Chose.** The engine repository carries this repository as a **git submodule at `steering-ref/`**,
pinned to a commit. It is the only way it sees `steering/DECISIONS.md`, and it holds no second copy.
Alongside it, `node scripts/decisions.mjs` there reports the pinned commit, how many decisions are
readable at it, and whether it is stale — **and it checks staleness both ways**: whether the pin is
behind the remote, and whether the remote is behind a local checkout of this repository.

**Why. The owner decided it on 2026-09-12**, answering point 1 of Q18. The second direction was not
part of the question and was added because the first file written over there met exactly that case:
this repository was **eleven commits ahead of its remote**, so a pin could read 76 decisions while 89
existed — including D-088 and D-089, the two that describe why the engine repository exists at all.
A submodule can only pin what the remote has. **The authority living on one machine is invisible to a
check that only asks the remote**, so the engine repository asks both and exits non-zero either way.

**Rejected.** **A configured path to a sibling checkout, with no copy at all** — always current, and
broken on any other machine and on any CI, and it invites the absolute path D-086 exists to forbid.
**A link in the engine's `CLAUDE.md` and nothing more** — simplest, and it means a session must leave
its repository to read a constraint, which is precisely when people stop reading them. **A generated
extract of the ratified constraints** — one direction and no drift, but it is a *summary*, and a
summary of an append-only authority is the failure `pnpm drift`'s first check exists to catch.

**What this does not change.** This file does not move and is not duplicated (D-088). A pin going
stale is a reported fault over there, never a licence to decide locally.

**Confirmed-by.** The engine repository contains a `steering-ref` submodule and no file that
duplicates this one. `node scripts/decisions.mjs` there exits non-zero while this repository has
unpushed commits, and again if the pin falls behind its remote. Its session-start hook prints that
result before the session's first turn.

---

## D-091 | 2026-09-12 | The three engine design documents are copied to the engine repository, and a check keeps the copies honest

**Chose.** `VideoGenerationFlow.md`, `multi-reel-pipeline.md` and `contentions.md` are **copied** to
the engine repository's `docs/design/`, front matter intact. **This repository keeps its originals in
`docs/founding/reel-creation-engine/`.** The copies carry a `COPIED_FROM.json` recording source path,
source commit and a content hash, and `node scripts/docs-check.mjs` there compares them against the
originals in the pinned submodule.

**Why. The owner decided it on 2026-09-12**, choosing to copy after the recommendation was to move.
The engine repository should be self-contained in the invariants it must not violate — I-1 to I-20
live in `contentions.md` — and the founding record here should not be left with holes.

**Two copies of one document is drift by default, so the copy is only safe with an alarm on it.**
The check distinguishes *the copy was edited over there* from *the original moved here*, and it
compares content rather than bytes: line endings are folded on both sides, because this repository
has no `.gitattributes` and checks out CRLF on Windows. **A lone carriage return is not folded** —
`contentions.md` contains one at line 550, inside a code span, as prose about this exact trap.

**The standing obligation this creates.** If one of the three changes here, the engine's copy is
stale and its check goes red until someone re-copies and updates `COPIED_FROM.json`. That is the
cost of the owner's choice, and it is paid over there, loudly, rather than silently.

**Rejected.** **Moving them**, which was the recommendation: one holder, no possible drift, at the
cost of gaps in `docs/founding/`. **Copying with no check** — the same drift D-088 exists to prevent,
with nothing watching it.

**Confirmed-by.** The three files still exist in `docs/founding/reel-creation-engine/`.
`node scripts/docs-check.mjs` in the engine repository reports three documents identical to this
repository, and reports a failure naming the file whenever either side changes alone.

---

## D-092 | 2026-09-14 | The default `planVaryOn` axis is `shotCount`, provisionally, until M-1 measures it

**Chose.** When a brief does not declare which axis its two storyboards differ on, the axis is
**`shotCount`** — a tighter cut against a longer one, inside D-014's 4–6. The value is one constant
in `packages/contracts/src/cinematic.ts` and can be changed in config. **This answers O-21.**

**Why. The owner chose it on 2026-09-14**, after the four values were put to him plainly.

**It is the only axis that depends on nothing else still open.** `order` needs a working notion of
"claim-first", `canonicalSubject` feeds D-029's ranking and therefore the cost estimate Gate 0 rejects
on, and `angle` is the least countable of the four. **`shotCount` is supplied directly by the
splitter** (D-073): the same prose cut to a target count of 4 and of 6 is exactly two storyboards
carrying the same words — the case D-062 was written for, and the one D-064's plan score can rank
most fairly, since the text under comparison is identical.

**Why it had to be written down at all.** D-062 left the default *"open, and recorded rather than
answered"*. The third adversarial review found that `reel-engine`'s Slice 6 needs a value, and that
a gate granting itself one is a gate touching an open question — bar (c). Only the owner could close
it.

**Why here and not in the design documents.** O-21 is listed in `VideoGenerationFlow.md` and
`contentions.md`. **D-091** copies both to the engine repository and hash-checks the copies against
these originals, so editing them here would fail that check until someone copied the change across.
The answer lives in the authority instead.

**Rejected.** **`order`** — rests on an unmeasured sense of what "claim-first" means for a given
script. **`canonicalSubject`** — moves the reel's pre-generation cost, so a default here would change
what Gate 0 refuses for briefs that never asked for it. **`angle`** — the hardest of the four for
the plan score to compare, since the two storyboards would differ in their way into the material
rather than in something countable. **No default, require every brief to declare one** — pushes the
choice onto every brief for a question the owner can answer once.

**Provisional, and what would reopen it.** **M-1** — the gate pass rate. If storyboards differing on
`shotCount` turn out to score too close to tell apart, or one axis consistently yields better
survivors, the default moves. It is a constant, not a schema, so moving it is one line.

**Confirmed-by.** `DEFAULT_PLAN_VARY_ON` is declared once, in `packages/contracts/src/cinematic.ts`,
with the value `'shotCount'`, asserted over live source. A test that a brief with no declared axis
produces two storyboards whose unit counts differ and whose prose is identical (D-073). A test that
a brief which *does* declare an axis is not overridden by the default.

---

## D-093 | 2026-09-14 | The engine's outward contract is its own feature, and it spans both halves

**Chose.** How a caller uses the reel engine — what it sends, how it calls, what comes back and how —
is a feature of its own, **`reel-contract`**, with its own gates and its own journey. It describes
**one engine**: a finished script goes in, a reel comes out. **`reel-engine` and `reel-render` both
build against it**; neither defines it.

**Why. The owner asked for it on 2026-09-14**, in his words: the engine that calls us *"needs to know
how to call us, and how we input, output"*. That caller is already designed as the **Quartermaster**
(`core-engine/15-VIDEO-SDK-INTEGRATION.md`, `proposed`): the one module that decides what should exist
and the only one that talks to the video engine.

**Two sides built separately meet here.** Without a written contract, the Quartermaster and the engine
each build against a guess of the other, and the first time they meet is the first time either finds
out.

**The split between the halves is ours, not the caller's.** D-080 cut the engine at the approved
stills because of how *we* prove work, not because a caller wants two engines. A contract owned by
`reel-engine` would expose that seam; one owned by neither hides it.

**A separate feature also keeps it out of a plan four reviews deep.** `reel-engine`'s gates have taken
33, 20, 17 and 23 findings. A small plan that is mostly types reviews faster, and both halves can
depend on it once it is approved.

**Rejected.** **A section inside `reel-engine`** — puts the caller-facing surface under the feature
that owns only half of it, and restarts that feature's review. **Defer it until both halves run** —
the Quartermaster would be designed against the engine's internals, which is the coupling this
exists to prevent. **The full Cutroom SDK from `06-SDK-CLI-KNOWSCROLL.md`** — Phase 2, a sketch, and
it contradicts ratified decisions in several places (beats, streamed segments).

**Confirmed-by.** `steering/features/reel-contract.md` exists with its own gates and a journey named
`reel-contract`. Neither `reel-engine.md` nor `reel-render.md` declares a type that a caller passes in
or receives back; both reference `reel-contract` for those.

---

## D-094 | 2026-09-14 | The contract ships as its own package, and the caller depends on nothing else

**Chose.** The contract is a package of its own in the engine repository — **`@cutroom/reel-contract`**
— holding only the caller-facing types, their schemas and the contract version. It imports nothing
internal. A caller such as the Quartermaster depends on this package **and on no other engine
package**. The engine's internal shapes — plans, the model port, keyframe manifests — stay in
`@cutroom/contracts`, invisible to callers.

**Why. The owner chose it on 2026-09-14**, over putting the types inside `@cutroom/contracts` or naming
the package `@cutroom/sdk`.

**The caller should see exactly the surface and nothing behind it.** If the contract lived in
`@cutroom/contracts`, a caller importing it would also receive every internal type, and nothing would
tell it which ones it may rely on. A package that contains only the public surface makes "public"
mean "is in this package".

**It versions alone.** The Quartermaster and the engine will change at different speeds. A package
whose only job is the contract can be versioned on that contract, not on every internal refactor.

**It sidesteps a problem the fourth review of `reel-engine` found.** The engine repository's
`no-reaching-into-internals` forces every import of a package through its one index file, which hides
which file a type came from. A separate package needs no such trick — its whole index *is* public.

**Rejected.** **Inside `@cutroom/contracts`** — one fewer package, and callers inherit every internal
type with no line between public and private. **Named `@cutroom/sdk`** — the Cutroom sketch reserves
that name for Cutroom's whole public facade; using it for the reel engine's surface claims it before
Cutroom is designed.

**Confirmed-by.** In the engine repository, `@cutroom/reel-contract` has no dependency on any other
`@cutroom/*` package, asserted by a boundary rule proven with `pnpm drift:prove`. No type a caller
passes or receives is declared in `@cutroom/contracts`.

---

## D-095 | 2026-09-14 | The contract carries Phase 1's fields only, and a version number so Phase 2 can add more

**Chose.** Version 1 of the contract carries what Phase 1 can actually exercise and nothing else: the
finished script, run options including the budget ceiling and a caller-chosen request id, a handle
returned immediately, numbered events, a final result, cancel, and a free estimate. **Every input,
event and result carries `contractVersion`.** The Quartermaster's Phase 2 fields — urgency lanes,
tiers, deadline classes, privacy epochs, prewarming — are **not** in version 1.

**Why. The owner chose it on 2026-09-14.**

**A field nothing can exercise is a field nothing proves.** Phase 1 generates offline in batches
(D-015); there is no one waiting, so a deadline class or a fast lane has no behaviour to test. Adding
them now would ship untested promises in the one place a caller treats as binding.

**The fields that would be added come from a document still marked `proposed`.** `15-*`'s brief shape
predates D-066, D-067 and D-080, and one of its central lines — that nothing epistemic enters the
engine — is contradicted by ratified D-067. Copying its field list would import that drift.

**The version number is what makes waiting cheap.** A caller that sends version 1 keeps working when
version 2 adds fields. An engine that receives a version it does not support refuses it as a result,
not a crash.

**Rejected.** **Include the Phase 2 fields now** — future-proof on paper, untestable in practice, and
sourced from a proposal that contradicts a ratified decision. **No version field** — the first
addition would break every caller silently.

**Confirmed-by.** Every schema in `@cutroom/reel-contract` has a required `contractVersion`. A test
that an input with an unsupported version produces a refusal result, not a thrown error. No field
named `lane`, `tier`, `deadlineClass`, `epoch` or `warm` exists in version 1's schemas.

---

## D-096 | 2026-09-14 | Truth data stays in KnowScroll; the engine receives derived criteria and opaque claim ids

**Chose.** Sources, claim content, truth states and exposure **stay in KnowScroll**. The **epistemic
layer runs on the KnowScroll side, before the engine is called**: it computes the claim-derived
`mustShow` from the script (D-034), unions the standing depiction policy with the reel's own
`mustNotShow` additions (D-068), and computes the reel's truth state (D-074). **The engine receives**
the narration prose with **opaque claim ids** on each sentence, the derived `mustShow` and
`mustNotShow` **as given**, the depiction-policy version they were computed against, and the style
contract. It never receives a source, a claim's text, or a truth state.

**Supersedes:** **D-067**, on where the epistemic layer lives and on *"the full script crosses into the
engine"*. **Re-affirms I-14.** D-034's substance is unchanged and now holds at the contract boundary:
the engine receives criteria as given, may add cinematic criteria, and may never weaken or remove one.

**Why. The owner chose it on 2026-09-14.**

**D-067's own reason stopped being true.** D-067 held that *"a full script reaching `reel-engine` does
not cross I-14's line"* because I-14 *"is about the harness, and the harness is parked"* — and at the
time `reel-engine` lived in KnowScroll. **D-088 and D-089 then moved it into its own repository, whose
packages are `@cutroom/*` and which the owner says becomes part of Cutroom.** A script with sources and
truth states entering that repository is what I-14 forbids: *"Otherwise every future consumer inherits
KnowScroll's epistemology."* Neither D-088 nor D-089 mentioned I-14, and nothing noticed the conflict
until the first review of `reel-contract`.

**The owner rejected this exact option two days earlier, and the reason he gave no longer applies.**
D-067's *Rejected* reads: *"Derived criteria plus opaque claim refs … an artificial opacity between two
halves of our own engine buys nothing."* After D-088 they are not two halves of one engine in one
repository; they are KnowScroll and Cutroom. By his own reasoning the boundary is now real.

**The cost D-067 named is mostly avoided.** It worried that opacity makes *"the script harder to compose
prompts from (D-033 composes from observations and the manifest entry)"*. The prose and the criteria
still cross — only sources, claim content and truth states stay behind — so prompt composition keeps
what it composes from.

**Ids are enough for everything the engine does with claims.** The splitter's rule *"never orphan a
`claimRef`"* (D-073), Gate 0's coverage count (D-063) and the plan score's coverage term (D-064) all
count and group by id; none reads a claim's content.

**Rejected.** **Narrow I-14 so the reel engine is not "the harness"** — less rework today, and it lets
KnowScroll's epistemology into the repository that is meant to serve other consumers, which is the one
thing I-14 exists to stop; harder to reverse once Cutroom has another user. **Keep D-067 as written** —
it rests on a fact D-088 changed.

**Consequences, recorded so they are not rediscovered.** `reel-engine`'s epistemic slice leaves it and
the work moves to the KnowScroll side — **where on that side is not decided here**; `reel-script` is the
natural owner, since the script and its criteria are then produced in one step and cannot be committed
apart. D-085's narrowed script view has nothing to narrow inside the engine, since the truth fields
never arrive. The engine repository's `plan-no-epistemic` rule names a folder that will not exist.

**Confirmed-by.** No type or schema in `@cutroom/reel-contract`, or anywhere in the engine repository,
has a field named `source`, `sources`, `truthState`, `claimText` or `exposure`, asserted over live
source. Claim references in the request are opaque id strings. A test that a plan whose criteria are
narrower than the ones supplied is rejected before any paid call.

---

## D-097 | 2026-09-14 | A budget refusal is written to the engine repository's own questions file, and returned to the caller

**Chose.** When the engine refuses or stops a reel because a cap would be or has been exceeded, it does
both: it **returns the refusal to the caller with the figures** — estimate, ceiling, which cap — and it
**writes the question to a `QUESTIONS.md` in the engine repository**. The KnowScroll repository's
`steering/QUESTIONS.md` is not written to by the engine.

**Clarifies D-014** — *"Exceeding any cap stops the job and writes a question to `QUESTIONS.md`"* — on
*which* file, now that the job runs in another repository. The duty itself is unchanged.

**Why. The owner chose it on 2026-09-14**, over having the orchestrator write it in KnowScroll.

**The engine is the thing that knows a cap was hit, and it writes where it runs.** D-089 already says
the engine answers to nothing in the KnowScroll repository; reaching across to write a steering file
would make it depend on a repository it is meant to be independent of.

**Returning the refusal as well keeps the caller honest.** The orchestrator must not retry a refused reel
blindly; a refusal that carries its figures lets it decide without asking again.

**A cost the owner accepted.** Questions now live in two places. The engine repository has no steering
system to surface open questions at the start of a session, so something there must — its session-start
hook is the obvious place, and that is that repository's work.

**Rejected.** **The orchestrator writes it, in KnowScroll** — one questions file, and it moves a duty
D-014 put on the job that stopped onto a caller that did not stop anything.

**Confirmed-by.** In the engine repository, a test that a refused-for-budget run appends one entry to its
`QUESTIONS.md` and returns a refusal carrying the estimate, the ceiling and the cap that fired. No code in
the engine repository writes to any path outside it.

---

## D-098 | 2026-09-14 | The engine runs as its own service, and the contract is plain data over its API

**Chose.** In Phase 1 the engine runs as **its own process** — the engine repository's `apps/api` takes
requests and serves results, and its `apps/worker` does the work. **A caller reaches it over HTTP on the
local machine.** The contract is therefore **plain JSON**: every request, response, event and result is
serialisable, validated by schema at both ends, with money in integer cents. **KnowScroll never loads
engine code.**

**Why. The owner chose it on 2026-09-14**, over KnowScroll importing the engine as a library.

**The repositories are separate so the systems can be.** D-088 split them; a library import would join
them again at runtime, and KnowScroll would carry the engine's dependencies — its image and video
clients, ffmpeg, its database — inside its own worker.

**The engine repository was already shaped this way.** It has `apps/api` for *"submitting work and
reading records"* and `apps/worker` for the runner, and D-005 forbids the API from importing a provider
(*"`pnpm drift` forbids `apps/api → providers`"*). A service is what those two apps are.

**Plain data is what makes the contract checkable from both sides.** A schema validated on the way out of
KnowScroll and again on the way into the engine catches a mismatch at the boundary, not three stages in.

**Rejected.** **KnowScroll loads the engine as a library** — simpler to start, and the two repositories
would be separate only on disk. **A message queue shared by both** — a second piece of infrastructure
for five users on one machine.

**Consequences.** `@cutroom/reel-contract` describes messages and routes, not an in-process interface.
Re-attaching after a restart is ordinary: a run is addressable by id. Cancelling is a request, not an
`AbortSignal`. **Binding the API to the local machine only, with no authentication, is Phase 1's
assumption** and is recorded as such, not as a design. **How KnowScroll obtains the contract package**
is the orchestrator's concern and is not decided here.

**Confirmed-by.** Every schema in `@cutroom/reel-contract` round-trips through `JSON.stringify` and
`JSON.parse` unchanged, asserted by a test. No `@cutroom/*` package is a dependency of any package in the
KnowScroll repository. The engine's API binds to a loopback address, asserted by a test.

---

## D-099 | 2026-09-14 | `@cutroom/reel-contract` is the one engine package anything else may depend on

**Chose.** Exactly one engine package may be a dependency from outside it: **`@cutroom/reel-contract`**.
KnowScroll's callers depend on it and on no other `@cutroom/*` package. Inside the engine repository,
**`@cutroom/contracts` may import it too**, so the caller-facing types — `PlanVaryOn`, `Criterion` — are
declared once, in the contract, and the engine's internal manifest reuses them.

**Supersedes:** **D-098**, on its `Confirmed-by` clause *"No `@cutroom/*` package is a dependency of any
package in the KnowScroll repository"* — now *"no `@cutroom/*` package other than
`@cutroom/reel-contract`"*. **D-094** stands as written; this is what it meant.

**Why. The owner chose it on 2026-09-14**, over keeping a copied schema file in KnowScroll.

**Two decisions written the same day disagreed.** D-094 has the Quartermaster *"depend on this
package"*; D-098 forbade any `@cutroom/*` dependency. D-098 was written without re-reading D-094 — the
second review of `reel-contract` found it.

**One definition of the messages, on both sides.** D-098 requires the contract *"validated by schema at
both ends"*. The same package at both ends is one schema; a copy is two that must be kept in step.

**`contracts` has to import the contract, or the types have no legal home.** D-094's `Confirmed-by` bans
declaring a caller-facing type in `@cutroom/contracts`; D-062 needs the engine's manifest to reject an
axis outside the enum, and D-092 puts its default in `contracts`. The only arrangement that satisfies all
three is `contracts` importing the enum from the contract. **This requires amending the engine
repository's `contracts-are-a-leaf` rule** to allow that one import.

**Still true:** KnowScroll never loads engine code (D-098). The contract package is types and schemas.

**Rejected.** **KnowScroll keeps a copy of a schema file** — no package link, two copies to keep equal.
**Declare the enum in both places** — two definitions of a closed enum is how a value gets added to one.

**Not decided here:** how the KnowScroll repository obtains the package across repositories. That is the
orchestrator's first decision.

**Confirmed-by.** No package in the KnowScroll repository depends on any `@cutroom/*` package except
`@cutroom/reel-contract`. In the engine repository, `PlanVaryOn` and `Criterion` are declared only in
`@cutroom/reel-contract`, and `contracts-are-a-leaf` permits `@cutroom/contracts` to import it and nothing
else internal, proven by a `pnpm drift:prove` case that imports by package name.

---

## D-100 | 2026-09-14 | The orchestrator holds the day and seed budget; the engine holds the per-reel cap and the caller's ceiling

**Chose.** **KnowScroll's orchestrator** enforces the **$40 seed total and the $10 per day**, across
research and generation together, keeps both ledgers, and writes KnowScroll's `QUESTIONS.md` when either
would be exceeded. It gives **each run a spending ceiling**. **The engine** enforces only two things on
generation spend: the **$3.00 per-reel cap**, read from **`steering/BUDGET.md` through its pinned
`steering-ref`**, and **the caller's ceiling**. It writes a question to its own `QUESTIONS.md` **only when
its per-reel cap fires**; a refusal because the caller's ceiling is lower is **returned, not written**.
Every budget refusal **and every budget stop** carries the figures: which limit (`reel` or `ceiling`),
the estimate, and the limit.

**Supersedes:** **D-082**, on where the two-ledger admission lives — it moves to the orchestrator; the
engine's admission is generation-only, against the per-reel cap and the caller's ceiling. **D-097** in
part — the engine's question is written only for its own cap.

**Why. The owner chose it on 2026-09-14**, over the engine tracking its own spend against $40 and $10.

**Only the orchestrator can see all the spend.** D-076: *"D-014's $40 seed total and $10/day still bind
everything together at the top"*, research included. Research is `reel-script`'s and stays in KnowScroll
(D-096). An engine checking $40 or $10 against video spend alone would pass reels the real total forbids.

**The per-reel cap stays where D-014 put it.** D-014: *"Caps live in `steering/BUDGET.md`"*. The engine
reads that file through its pin instead of keeping a copy in configuration — the first version of the
contract moved the cap into engine configuration and called that D-014, which it was not.

**A ceiling refusal is the orchestrator's news, not the engine's.** The ceiling is the orchestrator's
allowance for that run; a question about it belongs where the allowance was set.

**Rejected.** **The engine tracks $40 and $10 on video spend** — research would not count, against D-076.
**Both sides track everything** — two ledgers of one budget, which disagree the first time either misses a
receipt.

**Confirmed-by.** In the engine repository, the per-reel cap is read from `steering-ref/steering/BUDGET.md`,
asserted by a test that changes the file in a fixture and sees the cap change. A test that a refusal for
the per-reel cap appends one entry to the engine's `QUESTIONS.md`, and a refusal for the caller's ceiling
appends none. A test that a budget refusal and a budget stop both carry the limit, the estimate and the
figure. No engine code reads or writes a day or seed total.

---

## D-101 | 2026-09-14 | The engine sends the video and nothing about its sources

**Chose.** The engine's finished reel is **the video with its narration and captions**. It carries **no
sources end card**, and nothing about where the reel's claims came from. **Showing a reel's sources to the
viewer is KnowScroll's job**; how it does so is not decided here.

**Supersedes:** **D-008**, on *"Captions **and the sources end card** are burned by ffmpeg"* — captions
remain, the end card leaves the engine. **D-054**, on *"the sources end card"* being part of the single
assembly pass, and on its test that the frame count equals *"the sum of the manifest's shot spans plus the
end card"* — now the shot spans alone. **D-059**, on the render manifest carrying *"the sources end card —
its text, its source list and its duration"*, and on *"a test that every reel in the library has an end card
in its manifest"*.

**Why. The owner chose it on 2026-09-14**, in his words: *"the engine just sends the video"* — over
KnowScroll rendering a card for the engine to place, and over the engine drawing the card from source names.

**D-096 left the end card with nothing to draw from.** An end card lists sources; D-096 keeps sources out
of the engine under I-14. The second review of `reel-contract` found the card would silently disappear.
Rather than send the sources in again or ship a pre-drawn card through the engine, the engine's
responsibility ends at the video.

**Three decisions named the card, and all three are superseded together**, so no test is left asserting a
card the engine no longer makes.

**A consequence that matters to the product.** KnowScroll's reels are researched from cited sources; a
viewer must still be able to see them. That now belongs to KnowScroll — the player, the feed, or a card
added after the engine — and is **Q19**.

**Rejected.** **KnowScroll renders the card and the engine places it** — keeps the card burned in, and puts
a KnowScroll-made asset into the engine's single pass. **The engine draws it from source names** — sources
enter the engine, against D-096 and I-14.

**Confirmed-by.** No field named `endCard`, and no end-card element, exists in the engine's render manifest
or its contract, asserted over live source. D-054's frame-count test is the sum of shot spans alone.

---

## D-102 | 2026-09-14 | Each claim label says whether it is the main claim or a supporting one

**Chose.** The request **lists each claim once**, as its opaque id with a **role: `main` or `supporting`**.
Sentences keep referring to claims **by the id string alone**, as D-096 requires. No claim content
crosses. A request asking for `planVaryOn: 'order'` that marks **no** claim as `main` is refused as invalid.

**Why. The owner chose it on 2026-09-14**, over dropping `order` as an axis.

**D-062's `order` axis needs it.** D-062 defines `order` as *"chronological against claim-first"*. Under
D-096 the engine sees opaque ids only, and an id says nothing about which claim leads. A role is the
smallest addition that lets the engine order by claim without reading one.

**Rejected.** **Drop `order` from D-062's enum** — changes a ratified closed enum to avoid one field.
**Send the claim text** — against D-096 and I-14.

**Confirmed-by.** In `@cutroom/reel-contract`, the request's claim list entries are `{ id, role }` with `role`
restricted to `main | supporting`, while every reference from a sentence remains an id string (D-096's
`Confirmed-by` unchanged). A test that a sentence referencing an id missing from the claim list is refused
as invalid, and that `planVaryOn: 'order'` with no `main` claim is refused as invalid.

---

## D-103 | 2026-09-14 | The epistemic–cinematic boundary is now between KnowScroll and the engine, and D-085's in-engine guard is retired

**Chose.** The boundary D-034 drew between the layer that writes criteria and the layer that plans shots
**now runs between the two repositories**: KnowScroll writes the criteria (D-096), the engine plans against
them. The in-engine mechanism that guarded it — **D-085's narrowed script view** — is retired, because the
fields it hid never reach the engine. **D-034's rule is unchanged**: the planning side receives criteria as
given, may add cinematic criteria, and may never weaken or remove one; it is enforced by D-096's test that
a plan with narrower criteria is rejected before any paid call.

**Supersedes:** **D-034**, on *"This is a module boundary, not a product boundary"* — it is now both.
**D-085**, entirely.

**Why.** Recorded as a consequence of D-096, whose own text said D-085 had *"nothing to narrow"* but
superseded only D-067 — leaving D-085's `Confirmed-by` binding and unmeetable, and D-034's framing
contradicted. The second review of `reel-contract` found both.

**Rejected.** **Keep D-085 as a type with no fields to remove** — a guard against nothing, which reads as
coverage.

**Confirmed-by.** No type named `ScriptView` exists in the engine repository. D-096's criteria-narrowing test
exists and fails when a plan drops a supplied criterion.

---


## D-104 | 2026-09-14 | "Every schema" in D-095 means every message the contract exchanges

**Chose.** D-095's *"Every schema in `@cutroom/reel-contract` has a required `contractVersion`"* applies
to **each top-level message** the contract exchanges — every request, response, result, record and page.
Objects nested inside a message are part of that message and **inherit its version**; they do not carry
their own. An event inside a page carries the page's version, and a mismatch is invalid.

**Clarifies D-095**; its conclusion is unchanged.

**Why.** The first rewrite of `reel-contract` met D-095 by redefining "schema" inside a gate; the second
review said, rightly, that a reading of a ratified decision belongs in the record, not in an argument.
The version exists so a caller and the engine can tell which contract a message follows, and that is a
property of a message. A version on every nested object would let one message claim two versions.

**Rejected.** **A version on every nested object** — no new information, and a message could disagree
with itself.

**Confirmed-by.** Every top-level message schema in `@cutroom/reel-contract` requires `contractVersion`,
asserted by a test that enumerates them; no nested object schema declares one; a page whose event
carries a different version from the page is refused as invalid.

---

## D-105 | 2026-09-14 | `reel-contract` follows D-089: its journey runs in the engine repository and the feature moves there once approved

**Chose.** `reel-contract` is an engine feature in the sense D-089 describes. Its journey runs in the
engine repository; once its gates are approved, the feature file moves there with `reel-engine` and
`reel-render`, and this repository stops tracking it.

**Extends D-089**, which names `reel-engine` and `reel-render` because they were the only engine
features when it was written.

**Why.** D-089's reasoning — *a feature this repository cannot prove is worse than a feature it does not
list* — applies unchanged: the contract's package, its stand-in service and its journey all live in the
engine repository. Leaving the location "decided later" left `D-093`'s `Confirmed-by` and D-089's reasoning
pointing different ways, which the second review found.

**Rejected.** **Keep the file here after approval** — this repository would list a feature whose proof
it cannot run.

**Confirmed-by.** After the move, `steering/features/` contains no `reel-contract.md` and `pnpm state` does
not list it. D-093's `Confirmed-by` held at the time the file was created and reviewed here.

---

## D-106 | 2026-09-14 | Every message and every event carries `contractVersion`; other nested objects do not

**Chose.** In `@cutroom/reel-contract`, `contractVersion` is required on **every top-level message** —
request, response, status, page, result, record, error — **and on every event**, as D-095 says:
*"Every input, event and result carries `contractVersion`."* Objects nested inside a message that are not
events — sentences, claim references, criteria, style, image and video references — carry none. **An event
whose version differs from the page that carries it is refused as invalid.**

**Supersedes:** **D-104**, entirely. **D-095**, on its `Confirmed-by` wording *"Every schema … has a required
`contractVersion`"* — narrowed to every message and every event. D-095's *Chose* stands as written.

**Why.** D-104 contradicted D-095 and itself. It said nested objects *"do not carry their own"* version and,
one sentence later, that *"an event inside a page carries the page's version"*; the contract followed the
first half and gave events no version, against D-095's *Chose*. And with strict schemas, an event with no
version field cannot "carry a different version", so D-104's own mismatch test could never fail. The third
review of `reel-contract` found both. D-104 was written after reading D-095's `Confirmed-by` and not its
*Chose*.

**Events are the exception because they travel on their own.** A caller may store or forward an event
without its page; a version on the event is what lets it be read later. A sentence or a criterion never
leaves its request.

**Rejected.** **Keep D-104 and drop versions from events** — contradicts D-095's *Chose*. **A version on every
nested object** — a message could disagree with itself for no gain.

**Confirmed-by.** A test that enumerates the contract's top-level message schemas and its event schema and
asserts each requires `contractVersion`, and that no other nested schema declares one. A test that a page
containing an event with a different `contractVersion` is refused as invalid — a failure that exists only
because events carry the field.

---

## D-107 | 2026-09-14 | Sentences are detected in KnowScroll; the engine groups the sentences it is given

**Chose.** The narration reaches the engine **already split into sentences**, as the approved contract
sends it. **The engine never detects a sentence boundary.** Its splitter groups **whole given sentences,
in order,** into narration units at the target count the planner asks for. **Detecting sentences — the
abbreviations, the quoted speech — is `reel-script`'s**, the feature that writes the words.

**Supersedes:** **D-073**, on *"`reel-script` hands over **claim-referenced prose**"* — it hands over
sentences — and on its `Confirmed-by` test *"that no unit contains a sentence boundary from another unit,
run over a fixture with abbreviations and quoted speech"*, which moves to `reel-script`. **The rest of D-073
stands**: the splitter is a module the planner calls with a target count, it never orphans a `claimRef`,
it is deterministic, and the two plans of one reel carry identical words and may carry different unit
counts. *"Never split a sentence"* still binds, and is now tested as grouping: every unit is a run of whole
given sentences.

**Why. The owner chose it on 2026-09-14.**

**The contract already says so, and it is verified.** `reel-contract` sends *"the narration as
**sentences**, each referencing claims by opaque id string"*, and its hand-off list says sentence detection
*"happens before the engine"*. **No decision moved it**: D-073 still put sentence detection inside the
engine. The contract's third review named the gap and nothing was recorded until now.

**D-096 needs the sentences cut before the engine.** It has the engine receive *"opaque claim ids on each
sentence"*. A claim id can only be attached to a sentence once the sentence exists, and the side that
attaches ids is KnowScroll.

**The side that writes the words is the side that knows where a sentence ends.** An abbreviation or a
quotation is a fact about the text, and the text is `reel-script`'s.

**Rejected.** **The engine detects sentences** — keeps D-073 as written, and reopens a verified contract to
send prose, with nowhere to attach D-096's per-sentence claim ids. **Both sides detect sentences** — two
authorities over one boundary, the shape D-073 itself rejected.

**Confirmed-by.** In the engine repository, a test that the splitter's units, joined in order, are exactly
the sentences it was given — none altered, divided, dropped or reordered. In `reel-script`, a test that
sentence detection over a fixture with abbreviations and quoted speech produces the expected sentences.

---

## D-108 | 2026-09-14 | `reel-engine` is replaced by two features, `reel-plan` and `reel-stills`, cut after the chosen plan

**Chose.** `reel-engine` becomes two features, each with its own gates, reviews and journey.

- **`reel-plan`** — the engine's service (D-098): the contract's routes, runs found by `requestId`, the
  event record, cancel; grouping the given sentences into narration units (D-073, D-107); the two plans
  (D-061, D-062); Gate 0 (D-063); the plan score (D-064); the loser recorded (D-065); generation-only
  admission and the budget answers (D-100). Its job kind is **`reel.plan`**. It answers `until: 'plan'`,
  and refuses `stills` and `video` as **`unsupported`**, which the contract already defines. **It makes no
  picture.**
- **`reel-stills`** — L2's keyframes (D-027, D-048), Gate 1 (D-042), Gate 1S (D-049), the repair ladders
  (D-047, D-050), and the stand-in provider's picture files (D-087). Its job kind is **`reel.keyframes`**.
  It answers `until: 'stills'`, and **builds on `reel-plan`'s verified code rather than stubbing it**.
- **`reel-render`** is unchanged: everything after the approved stills (D-080).

Neither declares a type a caller passes in or receives back; both reference `reel-contract` (D-093). Both
move to the engine repository once approved, as D-089 and D-105 already require of engine features.

**Supersedes:** **D-080**, on *"`reel-engine` keeps everything up to and including the approved still
images"*, on its rejection of *"cutting somewhere else, such as after the plan"*, and on its `Confirmed-by`
clauses naming `reel-engine`: no slice in **`reel-plan` or `reel-stills`** names L3, an assembly step, or
Gates 2, 3, 4, 5, 7 or 8, and **`reel-stills`'** journey passes without producing an MP4. **D-080's cut
between the stills and the clips stands.**

**Why. The owner chose it on 2026-09-14**, so the plan is easier to read and to change.

**One plan has not converged.** `reel-engine`'s four reviews found 33, 20, 17 and 23 problems, and fourteen
decisions since the last one (D-093…D-106) have made it longer to fix. D-093 split the contract out because
*"a small plan that is mostly types reviews faster"*, and it did.

**D-080's reason for rejecting this cut is no longer true.** It said *"the plan is cheap and fast and does
not stand on its own; nothing has been checked yet at that point."* **Since D-098 the engine is a service
and the contract lets a caller ask for a plan alone** (`until: 'plan'`), so a plan is a result someone can
use. **Gate 0 and the plan score are checks** (D-063, D-064), and the budget refusal before any paid call
happens at the plan (D-083). The stills are still the first place a picture is judged; they are no longer
the first place anything is.

**The cut is where the jobs already split.** D-081 and D-083 made a reel a chain whose first job,
`reel.plan`, is free and whose next row exists only if admitted. Each feature owns one of those two kinds.

**What D-080 feared from more features is accepted, at a smaller price.** It rejected five features for
five sets of gates. This is one more set, and each is about half the size of the plan it replaces.

**Rejected.** **One feature, fixed in place** — patched or rewritten, the whole plan is reviewed again at
full size. **A third feature for the service alone** — a service that plans nothing answers nothing a
caller can use until `reel-plan` lands.

**Confirmed-by.** `steering/features/reel-plan.md` and `steering/features/reel-stills.md` exist and
`pnpm state` lists both; `steering/features/reel-engine.md` does not exist. No slice in `reel-plan` names
L2, Gate 1, Gate 1S or a picture file. `reel-plan`'s journey passes with no picture file written, and a
submit with `until: 'stills'` to a `reel-plan` build is refused `422 'unsupported'`.

---

## D-109 | 2026-09-14 | `reel-engine`'s review reports and session notes move, word for word, to their own file

**Chose.** The four gate reviews and the session notes in `steering/features/reel-engine.md` move,
**unchanged**, to **`docs/founding/reel-creation-engine/reel-engine-reviews.md`**, with front matter
marking it a record. Where later reviews of `reel-plan` and `reel-stills` are kept is not decided here.

**Why. The owner chose it on 2026-09-14.** About 400 of the file's 935 lines are reports of reviews already
answered or superseded, and they sit between a reader and the plan.

**It cannot go under `steering/features/`.** `allFeatures()` in `scripts/_lib.mjs` walks that folder
recursively and treats every `.md` file as a feature, so a history file there would be listed by
`pnpm state`.

**Word for word, because the findings are the lessons.** The handoff's dead ends and several decisions cite
what these reviews found; a summary would be the author's memory of them, which is the error the handoff
names three times.

**Rejected.** **Keep the history in the feature file** — the plan stays twice as long as it is. **Delete
it** — git keeps it, but no reader or reviewer would find it.

**Confirmed-by.** `docs/founding/reel-creation-engine/reel-engine-reviews.md` exists, and its review and
session-note sections are identical, ignoring line endings, to those sections of
`steering/features/reel-engine.md` at commit `7e50f79`.

---

## D-110 | 2026-09-14 | `reel-plan` plans on `shotCount` only; a request for another axis is refused as `unsupported`

**Chose.** The first version of `reel-plan` (D-108) builds one of D-062's four axes: **`shotCount`**. A
request whose `planVaryOn` is **`order`, `canonicalSubject` or `angle`** is refused at submit with
**`422`, reason `unsupported`**, and no run is created. A request with `planVaryOn` absent uses D-092's
default, `shotCount`. **The other three stay in D-062's enum and in the contract's schema**; each is built
later, by a feature whose gates first settle how it works.

**Clarifies** `reel-contract`'s Gate 2, which defines `unsupported` as *"the engine is running but cannot yet
produce the requested `until`"*: it also covers **a declared `planVaryOn` the engine cannot yet honour**. No
schema changes, and the contract's check 14 is unchanged. **D-062 and D-092 stand as written.**

**Why. The owner chose it on 2026-09-14.**

**Only `shotCount` has its mechanics decided.** D-073, D-092 and D-107 together say exactly what it is: the
same given sentences grouped into two different unit counts. The other three do not have that yet:

- **`order`** is *"chronological against claim-first"* (D-062), and D-102 orders by the `main` claim. But
  D-073 requires the two plans to carry **identical words**, and D-107's units join in order to exactly the
  sentences given. Whether reordering shots reorders the narration, and whether that is still identical
  words, is decided nowhere.
- **`canonicalSubject`** is *"which subject carries the reel"*. Subjects are named by the planning call
  (D-034, D-035) and ranked by code after it (D-029), so how two calls are told to differ on a subject that
  does not exist before the first call is decided nowhere.
- **`angle`** is *"the stated way into the material"*, which D-092 rejected as a default because it is *"the
  hardest of the four for the plan score to compare"* — nothing countable differs.

**Refusing is the honest answer.** Planning a declared `order` as `shotCount` would override what the caller
asked for, against D-092's `Confirmed-by` — *"a brief which does declare an axis is not overridden by the
default"*.

**Rejected.** **Build all four now** — settles three sets of rules inside a plan that has already failed four
reviews, in exactly the unsettled places reviews find defects. **Plan any declared axis as `shotCount`** —
silently ignores the request, against D-092. **Remove the three axes from the enum** — changes ratified D-062
and a verified contract's schema to avoid building something later.

**Confirmed-by.** In the engine repository, a test that a submit to a `reel-plan` build with `planVaryOn`
`order`, `canonicalSubject` or `angle` is refused `422 'unsupported'` with no `runId`, and that the same
request with `planVaryOn` absent or `shotCount` is accepted.

---

## D-111 | 2026-09-14 | Gate 0's "~40 s" means a plan's shots total 35 to 45 seconds, as a setting

**Chose.** Gate 0's shape condition (D-063, condition 3) rejects a plan whose shot durations **add up to less
than 35 seconds or more than 45 seconds**; 35 and 45 themselves pass. The two bounds are **one setting in the
engine**, defaulting to 35 and 45, **provisional until M-1**. The rest of condition 3 is unchanged: 4–6 shots,
and every shot's duration within D-019's 5–15 seconds.

**Clarifies D-063**, condition 3, *"outside ~40 s"*.

**Why. The owner chose it on 2026-09-14.**

**A gate cannot check "about".** D-063 makes Gate 0 counting only, with no model call, and a count needs a
number. Without one, the condition is either absent from the code or invented by whoever writes it.

**Five seconds either side keeps D-014's shape at the centre.** D-014 prices a reel as five 8-second clips,
40 seconds. At the budgeting rate in `BUDGET.md`, $0.04 a second, 45 seconds is $1.80 of video — with Config
A's four image calls at $0.15, $2.40, still under the $3.00 per-reel cap.

**Rejected.** **30 to 50 seconds** — fewer plans thrown out, and reels vary more in length before anything
has measured whether length matters. **36 to 44 seconds** — more plans thrown out, before any pass rate
exists. **Leave it to the planning prompt** — then no check can fail.

**Provisional, and what would reopen it.** **M-1**. If many plans fail Gate 0 on length alone, the bounds
move. They are a setting, so moving them is one line.

**Confirmed-by.** A Gate 0 test that plans totalling 34 and 46 seconds are rejected on shape and plans
totalling 35 and 45 seconds are not, and that changing the setting changes which are rejected.

---

## D-112 | 2026-09-14 | On the `shotCount` axis, the two plans cut the same sentences into 4 and 6 units, as a setting

**Chose.** When the axis is `shotCount`, the planner asks the splitter for **4 units for one plan and 6 for
the other**, over the same given sentences (D-073, D-107). The pair is **one setting in the engine**,
defaulting to 4 and 6, **provisional until M-1**, like D-092's default axis.

**Why. The owner chose it on 2026-09-14.**

**It is the widest pair D-014 allows.** The two plans then differ as much as the axis permits, so the plan
score's choice between them (D-064) says the most. D-092 describes the axis as *"a tighter cut against a
longer one"*, and D-073 uses these two numbers as its own example.

**A consequence, stated so it is not discovered.** D-073 never splits a sentence, so a narration with
**fewer sentences than the larger count** cannot be cut into 6 units, and D-061 requires two plans. Such a
run **finishes as stopped for a rule at the `plan` step, before any model call** — which is what the approved
contract already says of a narration that cannot be planned. The contract accepts 4 or more sentences, so
narrations of 4 or 5 sentences are accepted and then stopped. `reel-script` writes the narration and should
know this.

**Rejected.** **4 and 5** — fewer shots and cheaper on average, and the two plans differ less. **5 and 6** —
more shots and dearer on average. **Clamp the larger count to the sentences available** — for a short
narration both plans get the same count, and then they do not differ on the axis they declare (D-062).

**Provisional, and what would reopen it.** **M-1**. If one of the two counts consistently wins or
consistently fails, the pair moves.

**Confirmed-by.** A test that a `shotCount` run's two plans carry 4 and 6 units over identical sentences, and
that changing the setting changes the counts. A test that a narration of 5 sentences finishes stopped for a
rule at the `plan` step with no model call recorded.

---

## D-113 | 2026-09-14 | A run's plan record holds the two plans and at most one repair plan; exactly one is selected only when planning succeeds

**Chose.** A run's record keeps **the two plans** D-061 makes, each with its Gate 0 verdict, and — only when
both fail Gate 0 — **one repair plan** (D-064), marked `repair`, with its own Gate 0 verdict. Nothing is
overwritten. **Exactly one plan is selected when planning succeeds; none is selected when the run ends at the
plan step.** A plan carries a **plan score only when two plans survived Gate 0**, because a plan that fails
Gate 0 is not ranked (D-063) and a sole survivor is selected outright, as in D-047 step 2 — the ladder D-064
calls *"unchanged in shape"*.

**Clarifies D-061**, whose `Confirmed-by` reads *"exactly two keyframe manifests and exactly one of them has
a `selected` marker"*, and **D-065**, whose `Confirmed-by` reads *"two storyboards, one marked selected, both
carrying a Gate 0 verdict, and the unselected one carrying a plan score"*. Both describe the ordinary run, in
which two plans are made and at least one survives; neither says what the record holds when D-064's repair
runs or when planning ends with no survivor.

**Why. The owner chose it on 2026-09-14**, over the repair plan overwriting one of the two.

**Three written rules could not all hold on the rare path.** D-064 makes a third plan when both fail; D-061
counts exactly two; D-063 says a failed plan is not ranked while D-065 expects the unselected one to carry a
score. The record has to say something in each case, and it should be what happened.

**Nothing is lost.** D-065 keeps the losing plan because *"it is the only free evidence this mechanism will
ever produce"*. A repair that overwrote a failed plan would delete exactly the evidence of why the repair was
needed.

**Rejected.** **The repair plan overwrites one of the two** — the record still counts two, and it loses what
the failed plan looked like. **Score every plan, including failed ones** — against D-063, and a score on a
rejected plan reads as a ranking of something that was never eligible.

**Confirmed-by.** A test that a run whose two plans both fail Gate 0 records three plans, one marked
`repair`, each with a Gate 0 verdict. A test that a run completing at the plan step has exactly one selected
plan, and a run stopped or refused at the plan step has none. A test that a plan score is recorded only when
two plans survived Gate 0.

---

## D-114 | 2026-09-14 | The repair plan starts from the plan that came closest to passing Gate 0, chosen by code

**Chose.** When both plans fail Gate 0, the one repair call (D-064) works from **the grouping of sentences of
the plan that failed fewer of Gate 0's four conditions**. If they failed the same number, **the one with the
lower estimate**; if still tied, **the 4-unit plan**. Code makes this choice before the call. The call is
given that grouping and **both plans' Gate 0 verdicts**, as D-047's repair consumes both failure verdicts.
To make the count possible, **Gate 0 checks all four conditions on every plan and records each one that
fails**, rather than stopping at the first.

**Why. The owner chose it on 2026-09-14.**

**The repair needs a grouping before it can be called.** On the `shotCount` axis the two plans carry
different unit counts (D-112), and the splitter runs before any planning call (D-073). Something has to say
which grouping the one repair call is given.

**Code, because the rest of the plan's choices are code.** D-034 keeps ranking and `varyOn` out of the model
because *"a model asked to rank does not do that twice running"*, and D-062 requires the plan layer to
replay. A choice made by counting replays; a choice made by a model at temperature 0 replays only as long as
the model does.

**Closest to passing, because a repair is a correction, not a new selection.** D-047: *"repair is correction
and best-of-2 is selection"*. Correcting the plan with fewer problems asks the call to fix less.

**Rejected.** **Let the repair call choose between the two groupings** — more flexible, and it moves a
choice into the model that D-034's reasoning keeps out of it; harder to test and to repeat. **Always the
4-unit grouping** — simplest, and it ignores which plan was closer to passing.

**Confirmed-by.** A test that, when both plans fail, the repair call is given the grouping of the plan with
fewer failed conditions, then the lower estimate, then the 4-unit plan, each case built to exercise its tie
rule, and that the call receives both Gate 0 verdicts. A test that a plan failing several conditions has
every one of them recorded in its verdict.

---

## D-115 | 2026-09-14 | Decisions about Cutroom are made in Cutroom from now on; D-001…D-114 stay here and bind it until Cutroom supersedes one

**Chose.** From 2026-09-14, **no new decision about the engine or Cutroom is written in this repository.**
New ones are written in **Cutroom's own `DECISIONS.md`**. The decisions already here, **D-001 to D-114, stay
here unchanged** and keep binding Cutroom, which reads them through its pinned `steering-ref` (D-090),
**until a Cutroom decision supersedes one by naming it**. **New Cutroom features are planned and reviewed in
Cutroom.** The engine feature files still here — `reel-plan`, `reel-stills`, `reel-render` — **stay until
their gates are approved, then move** (D-089, D-105, unchanged on timing); a decision any of them needs is
written in Cutroom and cited from here. **This repository keeps deciding KnowScroll's side**: `reel-script`,
the epistemic layer, the orchestrator, the player, and how a viewer sees a reel's sources (Q19). **This is the
last decision about Cutroom written here.**

**Supersedes:** **D-088**, on *"`steering/DECISIONS.md` remains the single authority for both"*, on rejecting
*"Copy the decisions into the engine repository"* only in so far as Cutroom now writes its own, and on its
`Confirmed-by` clause *"The engine repository contains no file named `DECISIONS.md`"* — which was already
untrue, since Cutroom's `S-` setup decisions live in one. **D-089**, on *"`steering/DECISIONS.md` does not
move. It remains the single authority for both repositories"* and *"It remains where a choice between
alternatives is settled, for both repositories."* **Nothing is copied**: D-088's reason against two copies of
one authority still holds, and is why the old decisions stay where they are.

**Why. The owner chose it on 2026-09-14**, in the owner's words: *"lets stop making decisions for cutroom here, and do
work there"* — and chose to leave the old decisions here for Cutroom to read, over copying them, and to move
the three feature files only once each is approved.

**The work already moved; the deciding had not.** Cutroom holds the engine's code, its boundary rules, its
setup decisions, its journey and its first verified feature. Every engine choice still had to be written here
and pulled through a pin before the repository it binds could see it.

**One copy stays true.** The old decisions are not duplicated, so nothing can drift; Cutroom already reads
them through `steering-ref`. A Cutroom decision that changes one names it, the way D-entries here name what
they supersede.

**A cost, stated so it is not discovered.** This repository cannot see Cutroom's decisions. A D-entry here may
be superseded over there without any mark here. **For engine questions, Cutroom's `DECISIONS.md` is read
after this file, and wins where it names an entry.** This is the same trade D-089 made for proof.

**Rejected.** **Copy the engine decisions into Cutroom** — everything in one place there, and two copies of the
same entries, the ambiguity D-088 exists to prevent. **Keep deciding here** — the owner's objection: the work
happens there. **Move the three feature files now** — the owner chose to keep D-089's timing.

**Confirmed-by.** Cutroom's `DECISIONS.md` carries an entry accepting this, and its `CLAUDE.md` says where
engine decisions and new features are written. No entry appended to this file after D-115 has the engine, a
Cutroom package or Cutroom's rules as its subject.

---
