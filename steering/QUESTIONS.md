---
status: current
authority: plan
---

# Questions for the owner

This is your queue. Every pending human decision from every feature file lands here,
deduplicated, each with **my recommended default** and **what proceeds meanwhile**.

**To answer:** write an `Answer:` line under the question. The next turn picks it up.
An answer unblocks its feature. Anything you write here outranks the founding prompt.

Nothing here is blocking work right now. Q1–Q4 are already unblocked — you added the keys.

---

## Answered by your own setup (no action needed, recorded for the record)

### Q1 — fal key ✅ RESOLVED
Part I.1 expected this to be missing. `fal_api_key` **is present** in Keychain (69 chars).
Phase 0.2 will generate the first real clip with it.

### Q2 — SERPdive key ✅ RESOLVED
`serpdive_api_key` **is present** (51 chars, `sd_liv…`). `exa_api_key` **is also present**
(36 chars), so the credible-opposition pass (D-010) is live from day one, not deferred.

---

## Open — answer when convenient, none of these are blocking

### Q3 — T2A speech coverage ✅ RESOLVED 2026-09-03 — it is covered
Your MiniMax key is a token-plan (ex-"coding plan") key. Its docs say the plan covers M3, M2.7,
image and **speech** via custom base URL, and excludes H3 video. So T2A with word timestamps is
*probably* covered — but nothing is proven until Phase 0.2 makes one call.

- **If it works:** nothing to do. Narration gets real word-level timestamps (D-008).
- **If it does not:** either add a pay-as-you-go MiniMax key to Keychain as
  `minimax_paygo_api_key`, or accept the fallback.

> **My default:** proceed with the fallback if the call fails — `kokoro-js` (free, local) for
> audio and `whisper-cli` to derive word timestamps. The pipeline keeps running either way, and
> captions stay accurate; they are just derived rather than given.
>
> One caveat found in research: `kokoro-js` exposes phonemes, **not** word timestamps, so
> whisper is genuinely required in the fallback path — it is not optional polish.

**Answer:** Verified by spike, not by you — no action needed. `speech-2.8-hd` with
`subtitle_enable: true` returned 110 KB of audio **and** a `subtitle_file` URL, so word-level
timestamps are given to us. The kokoro-js + whisper-cli fallback stays unbuilt, and
`minimax_paygo_api_key` is not needed. Recorded in D-019.

---

### Q4 — Reach: how do friends get to the app?
- **You:** LAN + Tailscale Serve. Already decided, no question.
- **Friends:** Cloudflare Tunnel + Access with an email allowlist **if you own a domain**,
  otherwise Tailscale Funnel.

**Do you own a domain I can point a tunnel at?**

> **My default:** Tailscale Serve for you now; Funnel for friends. Revisit when friends
> actually arrive (Phase 1.8). I will test a 20 MB reel through whichever path we pick and
> record the observed throughput in STATE — Funnel's bandwidth limits are undisclosed and
> non-configurable, so this needs a real measurement, not a guess.
>
> Note the research disagrees mildly with the prompt here: `building-blocks.md` prefers
> Cloudflare Access (free for ≤50 users, one-time-PIN login) over Funnel for friends. If you
> own a domain, that is the better path and I will take it.

**Answer:**

---

### Q5 — Rest card cadence
The rest card ("That's a good place to stop.") appears after N encounters and **never blocks** —
it is a card in the stream, not a modal or a limit.

> **My default:** every 10 encounters.

**Answer:**

---

### Q6 — Friends before Phase 3
Invite codes give each friend their own universe from Phase 1. Nothing is shared between
universes until Phase 3's projections. So a friend can use the app early, they just cannot see
your world yet.

> **My default:** yes — issue codes as soon as the seed library is watchable (Phase 1.8).

**Answer:**

---

### Q7 — Night tick
A scheduled bounded episode at 03:00 that reads yesterday's ledger, researches one unresolved
question or one blank region, and writes one Chronicle entry you see next morning
("A path changed while you were away"). ≤ $0.50/night, ≤ 8 steps, full receipts (D-011).

> **My default:** on at 03:00, but **not enabled until the seed library exists** — there is
> nothing for it to reason about before then. I will build it in Phase 2.7 and leave the
> launchd plist unloaded until you say go.

**Answer:**

---

### Q8 — Seed titles
The twelve reel titles in Part H.1 are my proposals inside your four worlds (Predictive History,
Coding, Startups, Anime). Research decides the final truth state — a title I guessed was
"checked out" may come back "still argued", and that is the system working.

Edit any of them freely before Phase 3 starts. The worlds themselves are settled (D-016).

> **My default:** build them as written; rename after you see the first batch.

**Answer:**

---

## Raised by research, not in the original brief

### Q9 — The H3 endpoint you chose may be an unpriced alias
You chose `fal-ai/minimax-h3-turbo/*` and hold a key for it. Research found its fal page renders
**no pricing block**, it is not linked from fal's "Recently Added", and its page title is
literally *"Minimax H3 Turbo (Unknown) API on fal"*. Its request schemas are byte-identical to
`minimax/h3-max-turbo`, which is consistent with it being an alias — but I cannot verify the
**billing rate** without spending your money once.

Also: `minimax/h3-max-turbo/reference-to-video` **does not exist** (404). The only
reference-to-video path bills at **$0.08/s — double the workhorse rate** — plus token-billed
reference images.

> **My default (D-018):** run one 5-second 768P job on your alias in Phase 0.2, then read the
> fal dashboard and write the *observed* rate into `BUDGET.md`. If it bills above the Turbo
> rate, switch to `minimax/h3-max-turbo/*` and record the switch. I will not run the seed
> library until the real rate is known — a wrong assumption here is the difference between
> $40 and $80.

**Answer:**

---

### Q10 — Anthropic-wire context limit, if we use it
MiniMax exposes two wires: `https://api.minimax.io/v1` (OpenAI-compatible) and
`https://api.minimax.io/anthropic/v1`. A MiniMax GitHub issue reports the **Anthropic wire
advertises a 200K context, not 1M**. That matters because D-006 routes ">200k tokens of sources"
to M3 specifically for its 1M window — on the wrong wire that routing rule is a lie.

> **My default:** use the OpenAI-compatible `/v1` wire, verify both with one curl each in Phase
> 0.2, and record in `SYSTEM.md` which one we actually use. No action needed from you.

**Answer:**

---

## Designed-in-theme surfaces awaiting your confirm-or-redraw

Part B.3 lists surfaces the README needs that the two Claude Design sets do not draw. I will
design each in the same register (survey sheet for places, poster cards with truth-state shapes
for things), write it into `docs/design/ADDITIONS.md`, and put a rendered screenshot in the
proof bundle.

**Each of these is: "designed in theme — confirm, or redraw in Claude Design."**
None is blocking; they are queued behind the surfaces that *are* drawn.

- [ ] operator console `/ops` (jobs, receipts, cost, tick history, blocked risk-tier objects, journey status)
- [ ] friend-connection and invite flow; projection settings beyond "Friends see my sheet"; revoke
- [ ] co-voyage presence on the sheet and inside a Reel; shared Idea Room membership; "bring something"
- [ ] Station as a landmark; star, moon, constellation, supernova and black-hole marks as survey symbols with key entries
- [ ] Scroll blocks beyond the three drawn: animation, diagram, mini-game, map-fragment, agent-exchange, data-viz, external-action, and the code block's run result
- [ ] the simulation's assumptions and uncertainty panel; the Rift's "alternate models" list
- [ ] Relic carry into another context; Relic execution receipt; prediction resolution and revision
- [ ] "A path changed while you were away" as a Chronicle entry with source-backed lineage
- [ ] shadow-mode and risk-tier review surfaces inside `/ops`
- [ ] account deletion confirmation and the deletion receipt
