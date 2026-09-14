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

---

## Raised by the C.6 child-session test (2026-09-03, feature `system-runtime-facts`)

The first child session ran the whole ritual on one small change. Q11 and Q12 are what it found
about the machinery; Q13 and Q14 are the two follow-on features it queued rather than building.
None of the four blocks anything today.

### Q11 — four findings about the proof mechanism, all in the same family

C.6 says: "if the loop does not close cleanly, fix the system, not the slice." The loop did close,
but four rough edges showed up on the way through. I did not fix any of them, because changing
`stop-gate.sh`, `journey.mjs` or the proof gitignore is its own change with its own gates.

1. **The stop-gate ratchet.** `stop-gate.sh` demands a `<today>`-dated PASS bundle for *every*
   feature whose Status is `verified`, and bundles are gitignored. So every session must re-run
   every previously-verified journey or be blocked from ending, and a fresh clone starts fully
   blocked. **This is observed, not predicted:** this session had to run `pnpm journey system-truth`
   for a feature it did not touch, purely to satisfy the ratchet. That is cheap now, with two
   features. At thirty it is the whole session.
2. **A red cannot be evidenced through `journey.mjs`.** Ritual 9 wants a test that fails against
   pre-change code. Ritual 4 makes any FAIL a Divergence-and-halt. So deliberately demonstrating
   the red through `pnpm journey` would file a divergence that is not one — the ritual's most
   important rule is the one thing the evidence machinery cannot record. This session ran the red
   with `npx playwright test` directly and pasted it into the JOURNAL instead.
3. **`manifest.json` is committed while CLAUDE.md says "never commit proof bundles."**
   `.gitignore` ignores `proof/*/` then re-includes `**/manifest.json`. Either a manifest is not a
   bundle — defensible; it is metadata and carries no response body, so nothing leaks — or the
   exception contradicts the law. Worth one sentence either way so nobody has to re-derive it.
4. **`pnpm typecheck` does not cover `journeys/`.** No tsconfig project includes it; Playwright
   transforms the specs itself. A spec can assert against a contract field that does not exist and
   only find out at run time. Harmless for assertions that fail closed, which is what this feature's
   three are, but a real hole for one that does not.

> **My default:** leave all four as they are and revisit when the feature count makes (1) hurt.
> The likely fix for (1) is a freshness window (a bundle from the last N days, or from the commit
> that last touched the feature) rather than same-day.

**Ordering rule, binding on whoever answers this.** Anyone proposing to change `stop-gate.sh`,
`journey.mjs`, or the proof gitignore is bound by this question and must treat it as one they
touch — which under C.2 means their gates cannot be self-approved until it is answered.

> **Update, 2026-09-03, appended by the child session that raised this — findings 1 and 2 are
> already fixed; only 3 and 4 remain open.** The founding session read this question while the
> child was still working and shipped **D-021**, which did what my recommended default did not
> ask for and which is better than it:
>
> - **(1) is fixed.** The stop-gate now demands a today-dated passing proof only for features
>   *touched this session*; untouched verified features are audited by `pnpm proof` against their
>   newest manifest instead. The treadmill is gone without `verified` losing its meaning.
> - **(2) is fixed.** `pnpm journey <slug> --red` now exists: the failure *is* the evidence,
>   recorded as `journey=RED (expected, pre-change)`, and an unexpected pass exits non-zero
>   because a test that passes against unchanged code proves nothing. This feature's own red is
>   the first thing recorded through it — one line beneath its PASS.
> - **(3) is mechanically fixed, textually still open.** Commit `3d487a1` found that
>   `proof/*/` had been excluding the manifests too — git cannot re-include a file whose parent
>   directory is excluded — so "verified" had been unauditable in the repo. `.gitignore` now
>   ignores `proof/*/*` with `!proof/*/manifest.json` and states the intent in a comment. What
>   remains is only wording: CLAUDE.md still says "never commit proof bundles" without
>   distinguishing the manifest from the bundle.
> - **(4) is untouched.** `pnpm typecheck` still does not cover `journeys/`.

**Answer:**

---

### Q12 — `system-truth`'s secret check guards a hardcoded list of four key names

`journeys/system-truth.spec.ts` asserts no secret leaks into `/__system` by iterating
`['MINIMAX_API_KEY', 'FAL_KEY', 'SERPDIVE_API_KEY', 'EXA_API_KEY']`. A fifth provider key —
`minimax_paygo_api_key` (Q3) or `firecrawl_api_key`, both already anticipated in SYSTEM.md — would
be silently uncovered, and nothing would fail to say so. The repo is public, so the failure mode is
the expensive one.

> **My default:** derive the list from wherever the providers table is derived from, so a new
> provider is covered the moment it is declared. That is a change to a `verified` feature's journey
> and needs its own gates; it is not urgent while the four listed keys are the only four.

**Answer:**

---

### Q13 — should `pnpm truth` compare the running Node against `engines.node`?

**Reason it is queued, not cut.** The owner's problem behind `system-runtime-facts` was that the
Node version changed *under* the app and broke a native driver. Reporting the version is passive —
the owner still has to look. The active version compares the runtime's `nodeVersion` against the
repo's declared `engines.node` (`>= 22.0.0`, `package.json:6`; there is no `.nvmrc`) and adds a
disagreement line to `pnpm truth`, which is the command whose entire job is repo-versus-runtime.
`scripts/truth.mjs` does not do this today. Feature file: `steering/features/truth-node-engine.md`.

**Phase it is queued for:** the validation gate (Phase 0), immediately after `system-runtime-facts`.
It is small and it depends on nothing but the two fields that feature adds.

> **My default:** build it next, unless you would rather it waited behind Phase 0.2's provider
> spikes. It is one comparison and one journey.

**Answer:**

---

### Q14 — should `/__system` also report `arch` and the Node ABI version?

**Reason it is queued, not cut.** `system-runtime-facts` reports `nodeVersion` and `platform`.
Neither is the fact that actually predicts the owner's failure. A prebuilt native binary is selected
by `{platform}-{arch}-{runtime}-{abi}`: `process.arch` and `process.versions.modules` are the other
two components, and `process.versions.modules` is what decides whether a compiled addon loads at
all. The concrete case the next session should not have to rediscover: `v22.23.0` + `darwin` does
not name a build, because `darwin-arm64` and `darwin-x64` are different binaries and an x64 prebuild
loading into an arm64 process is the canonical native-module failure — on this owner's M4
specifically. Feature file: `steering/features/system-runtime-abi.md`.

**Phase it is queued for:** the validation gate (Phase 0), alongside or after Q13.

**Why I did not simply add them.** You asked for the Node version. Adding two more fields to a
shared contract on my own judgement, while you are away, is the drift the gates exist to catch —
and the adversarial reviewer declined to order it in for the same reason: its approval is not your
consent. Adding a contract field later is cheap; removing one is a break. So the line between the
second field and the third is not principled, it is conservative.

> **My default:** add both when you confirm. It is a two-line change to the same contract and the
> same producer, with the same journey shape.

**Answer:**

---

### Q15 — `pnpm state` cannot read a feature's slices or its pending decisions, so "Blocked on the owner" is structurally dead

Found by the `system-runtime-facts` child session on 2026-09-03, after its two D-017 queue stubs
appeared in STATE under **"Ready — work that is not waiting on anyone"** while both were, in
fact, waiting on the owner.

**The bug.** `scripts/_lib.mjs#parseFeature` extracts a section with:

```js
new RegExp(`^##\\s+${heading}[^\\n]*\\n([\\s\\S]*?)(?=\\n##\\s|$)`, 'm')
```

The `m` flag makes `$` match at the end of *any* line, not only at end of input. The capture is
lazy, so it stops at the first position where the lookahead succeeds — and when a blank line
follows the heading, which is ordinary markdown and how every feature file in this repo is
written, that position is immediately. **The section always captures the empty string.**

**What it costs, checked rather than assumed** (`allFeatures()` at HEAD `ecbaa5c`):

```
system-runtime-abi   | status=planned  | slices=0 | pending=0
system-runtime-facts | status=verified | slices=0 | pending=0
system-truth         | status=verified | slices=0 | pending=0
truth-node-engine    | status=planned  | slices=0 | pending=0
```

`system-runtime-facts` has one ticked slice and `system-truth` has its own; both read zero. So:

- The **slices column has never been right** — every feature has reported `0/0` since the
  Features table existed, and STATE's Ready list says "slice 1 of ?" for everything.
- **`Pending human decisions` in a feature file is never read.** `pnpm state` builds "Blocked on
  the owner" from `f.pending`, so that section can only ever say *"Nothing is blocked on the
  owner"* — which it does right now, directly above a list of eleven open questions. A feature
  cannot signal that it is blocked, which is the one thing that section exists to surface.

**The fix is one character.** Drop the `m` flag, or anchor the alternative as `(?=\n##\s|$(?![\r\n]))`.
Without `m`, `^` no longer matches at line starts either, so the heading anchor needs `(?:^|\n)`.

**Why I did not fix it.** `_lib.mjs` is shared machinery read by `state`, `journey`, `proof`,
`drift` and `archive`, and the founding session was committing to `journey.mjs` and
`stop-gate.sh` in this same working tree while I was working — two sessions editing one file is
how work gets lost. It is a one-file change with no new route, table, job or screen, so under
ritual 6 it is eligible for the trivial-fix path straight to a slice with a journey.

**What I did instead, so STATE stops asserting something false in the meantime.** Both queue
stubs now carry `Status: blocked-on-human`, which `state.mjs` honours by status directly and
which does not depend on the broken parser. That is also the accurate status: each is waiting on
a one-line answer from the owner. Each stub says on its face that this is the *queued* kind of
blocked and that no C.2 escalation occurred.

> **My default:** fix the regex and add a journey that asserts a feature file with a ticked slice
> and a pending line parses as one slice and one pending decision — the assertion that would have
> caught this the day the parser was written.

**A second instance of the same family, found 2026-09-12 and not fixed.** `state.mjs`'s own
question-title cleanup is `heading.replace(/\s*—.*$/, '')`, meant to shorten a heading to `Q13`.
It does nothing on any existing question, because this file is CRLF and JavaScript's `.` does not
match ``, so `.*$` can never reach end-of-string. A newly appended question written with LF
endings **is** shortened — which is how Q16 first rendered in STATE as a bare `Q16` with its title
gone, while Q13–Q15 kept theirs. **The line endings were normalised rather than the regex changed**,
for the reason recorded above: `state.mjs` and `_lib.mjs` are shared machinery and this is the same
one-file fix as the rest of Q15.

**And one sentence in STATE is now false.** `state.mjs:73` hardcodes *"None of these block work —
each has a recommended default that is already in effect"* under the open-questions list. **Q16 does
block work**: `validation-gate` is `blocked-on-human` until it is answered, and it was the only
feature under "Ready". The default is in effect; what is waiting is the owner's confirmation before
seven slices of client code are written against it.

**Answer:**

---

### Q16 — which client does the validation gate build, web or Android? Answer before its slices start, not after

Raised 2026-09-12, opening the `validation-gate` feature. **This is the first question whose answer
changes work rather than documents**, and it is cheap right now for one reason only: **nothing has
been built.** `apps/web` and `packages/ui` contain a `package.json` and a `tsconfig.json` each and
no source file at all.

**The two positions, and neither of them is you saying so.**

- **Web.** `PROMPT_SESSION_00.md:285` specifies `apps/web/ React 19 + Vite PWA (workbox). Mobile-first
  at 390×844; desktop variants from the design.` That is the founding prompt, it is what the repo's
  workspace layout matches, and it is what `validation-gate.md`'s **Gate 2 is already written
  against** — `apps/web` owning the SVG survey-sheet renderer, native CSS scroll-snap, three
  `<video>` elements with media-pool blessing. `building-blocks.md`'s own recommended stack says the
  same.
- **Android.** `docs/design/2026-09-06-zoom-ladder-talk.md` §K recommends **native Kotlin + Jetpack
  Compose**, on a specific and checkable fact: Media3 1.11 ships `PlayerPool`, `rememberPooledPlayer`
  and a vertical short-form feed sample — first-party support for exactly the pooled three-player
  feed that is the hardest part of slices 3 and 5. Its §L then says **"Remove `vite-plugin-pwa` and
  the service-worker offline story"**, swap Playwright for Maestro on the client, and move the
  session cookie to a bearer token.

**The talk is not a decision and says so.** Its front matter reads *"a discussion document, not a
decision. Nothing here supersedes DECISIONS.md until a D-entry says so"*, and its closing line asks
for that entry — proposing the id **`D-023`**, which `DECISIONS.md` had already given to the unit of
generation. **It was never appended.** So the standing position is the founding prompt's, by
default rather than by choice. This is recorded as **T-9** in
`docs/founding/reel-creation-engine/contentions.md`, because `07-BUILD` Q22 had already quietly
treated the Android client as settled when answering a different question — the pattern, not the
instance.

**Why it must be answered before slice 1 and not during slice 4.** Every one of the seven slices is
client code. Slices 1–3 (tokens, the eight truth-state card shapes, the survey sheet at four scales,
the poster stage) are the ones that look most portable and are in fact the least: they are a
component library in one language. **Deciding after slice 4 throws away four slices**; deciding now
costs nothing, because nothing exists.

**What does not depend on this.** The whole reel pipeline. **D-056** chose a progressive MP4 partly
*because* it plays natively on both candidates, so L5 is safe either way. The API, the schema, the
job queue, `packages/contracts` and `packages/domain` are platform-neutral by construction. And the
grammar the gate exists to test — the zoom ladder, gesture arbitration priority, the transition
state machine, "the grid is the tell" — is evidence about the *design*, not about a framework.

> **My default: web — React 19 + Vite PWA, unchanged from the founding prompt.** Three reasons, in
> order. **(1)** It is the only one of the two you have actually written down. **(2)** The gate's
> purpose is to falsify the *grammar*, and grammar evidence gathered in a PWA transfers to a native
> build in full — so a web shell that passes de-risks a later Compose client rather than being
> wasted by it, which is not true in the other direction, because a Compose shell cannot be opened
> by a friend from a link. **(3)** Its Gate 1 evidence needs *"the owner and a friend"* on real
> phones; a link a friend taps is the lowest-friction way to get a second person's honest first
> five seconds, and it does not need a device, a build, or an install.
>
> **The honest cost of that default**, since the talk's argument is good: you rebuild the pooled
> video feed yourself instead of taking Media3's `PlayerPool`, which §L correctly calls the hardest
> thing a cross-platform build has to reinvent. Against ~40-second reels for five people, the
> three-element `<video>` window `building-blocks.md` describes is the known-workable version of it.
>
> **What proceeds meanwhile.** Gate 3 — program design — is written now, and deliberately written
> so that the parts that are genuinely platform-independent are separable: the transition state
> machine, the gesture priority ladder, the surface inventory, the fallback rules and the
> accessibility requirements. Only its technology bindings assume the web. **No slice starts until
> you answer.**

**No longer urgent, as of the same day (D-060).** The owner scoped the repo's current work to
the reel engine, its pipeline and its SDK, and **D-060 removes the validation gate from in front of
the engine**. So this question no longer blocks anything that is being built — it blocks only the
validation gate's own slices, whenever they are taken up. The reasoning above is unchanged and so
is the cost argument: `apps/web` and `packages/ui` still contain no source file, so answering stays
free until someone writes the first one.

**A third instance, found 2026-09-12, and this one is not cosmetic: `pnpm drift` cannot pass on
Windows at all.** `_lib.mjs#frontMatter` reads a front-matter line with
`/^([a-z_]+):\s*(.*)$/i`. On a CRLF file every line ends ``, JS's `.` does not match ``, and `$`
without the `m` flag means end-of-string — so **no line ever matches** and every document reports
*"front matter has no status:"*. Verified on `docs/founding/ARCHITECTURE.md`, which is untouched by
this session and does carry `status:` and `authority:`. Result: **139 problems across 78 checks**,
all false, and the command exits non-zero before its module-boundary checks can be read.

**Why that is worse than the other two.** `CLAUDE.md` names `pnpm drift` as the enforcement for
`apps/api → providers`, and **D-034 and D-067 both rest on a drift edge** separating the epistemic
layer from the cinematic one — recorded as **T-11**. On this machine that enforcement has never run.
It presumably passes on the macOS checkout where the repo was written, which is exactly why nobody
noticed.

> **My default, unchanged from above:** fix the whole family in one pass — `parseFeature`'s `m`
> flag, `state.mjs`'s title `replace`, and `frontMatter`'s line regex — with a journey asserting each
> against a CRLF fixture. It is one file, no new route, table, job or screen, so ritual 6's
> trivial-fix path applies. **I have not done it**, for the reason the first half of this question
> gives: `_lib.mjs` is shared machinery read by five scripts.

**Answer:**

---

### Q17 — `reel-engine` failed adversarial review on bars (a) and (c). Two ports now exist for one job, and only you can say which survives

Raised 2026-09-12, session 06, by the ritual itself: `PROMPT_SESSION_00.md` §C.4 says three things
cannot be self-approved and instead flip a feature to `blocked-on-human` with a line here. The
reviewer ruled **(a)** — the gate contradicts a founding-doc decision — and **(c)** — it touches an
already-open question. Both were then verified against `DECISIONS.md` directly rather than taken on
the reviewer's word. The full verdict is recorded under **`steering/features/reel-engine.md` § Gate
review**. This entry carries only the part that needs you.

**The decision that needs an owner, not an author.** **D-077 was written and ratified earlier in this
same session, and it is defective.** It declares `StructuredCall` as *the* one port for every
structured model call. But **D-006** (2026-09-03) already says:

> *"All **text and vision** through one `LanguageModelPort`; the model id is recorded in every
> receipt."*

So a port for text already existed, ratified, for nine days. D-077 carries **no `Supersedes`**, which
makes two ports for one job in the decision record — and makes D-077's own confirmation, *"declared
in exactly one file"*, unprovable no matter what the source looks like. **`DECISIONS.md` is
append-only, so D-077 cannot be edited; only a new entry can resolve it.**

**It is worse than a naming collision, and that is the useful part.** The signature
`StructuredCall = <T>(prompt, schema) => Promise<T>` cannot carry what three ratified decisions
require of every model call:

- **D-006** — the **model id** in every receipt. Not in the signature.
- **D-064** — *"a test that the plan score's model call is the **reconciler** role and never the
  witness role."* Nothing in the port can carry a role.
- **D-005** — a **`model_receipt` row per call** with `result.steps`, `response.messages` and
  `usage`. The port returns only `T`, and `packages/providers` may write no durable state, so **the
  receipt has no way out of the port.** Gate 2 promises structured calls get receipts; as signed,
  they cannot.

**And D-005 is the live decision about this wire, which D-077 never mentions.** *"Vercel AI SDK v7 is
the language-model layer; the job table is the harness"* (2026-09-03) names `generateText` +
`Output.object(schema)` for the shot list, script, judge verdict and reconciliation — **exactly
D-077's call sites** — and is unsuperseded. D-077's framing, *"written before the harness is
chosen"*, therefore overstates the openness: **the language-model layer was chosen nine days ago.**
C-11 reweights **pi as Phase 2's interactive shell**; it does not reopen this wire.

**Three ways out. Each is a real choice and I am not making it.**

1. **`StructuredCall` becomes a narrow alias over `LanguageModelPort`** — the structured-output shape
   of a port that already exists, not a second port. Smallest change, keeps D-006 and D-005 intact,
   and D-077's *"declared exactly once"* becomes provable once "the port" means one thing. Costs a
   superseding entry that admits D-077 overstated its own scope.
2. **Widen the port to `(prompt, schema, role) => Promise<{ value, receipt }>`** and let it be the
   single language-model port, explicitly superseding D-006's naming. Satisfies D-006's model id,
   D-064's role and D-005's receipt in one shape. Costs: the biggest edit to ratified ground, and it
   makes `packages/contracts` own a receipt type the worker persists.
3. **Supersede D-077 outright** and route every structured call through D-005's AI SDK
   `Output.object` directly, with no port of our own. Fewest types. Costs the keyless-run assertion
   its cheapest implementation, since there is then no one seam to fake.

> **My default, if you say nothing: (1).** It is the only one that changes no ratified decision's
> meaning, and the defect is genuinely that D-077 claimed ground D-006 already held — not that
> D-006 was wrong. But (2) is the one that makes the three failing `Confirmed-by` clauses pass
> *by construction* rather than by a second mechanism, so if you expect receipts and roles to be
> load-bearing soon, it is the better buy.

**Also blocking, and cheaper.** Bar (c) named **slice 6**, which requires D-072's expansion mode —
and **O-20 / T-10** says plainly that *"'configure the least-rewriting value' currently names a
setting we cannot select."* That is **M-8**, a single schema read costing $0, still unrun. It is the
cheapest thing on this list and it unblocks a slice.

**Not blocking any more.** Bar (c) also named **slice 4**'s drift edge, on the grounds that
`pnpm drift` was red before it started (**Q15**, **T-11**). **Fixed this session** — see `_lib.mjs`,
commit `44f9bd4`; drift reaches its module-boundary checks for the first time and the residue is
7 real problems, not 139 false ones. The reviewer flagged honestly that `_lib.mjs` was not in its
evidence pack.

**Answer: option 1, chosen by the owner 2026-09-12.** Written up as **D-084**, which supersedes
D-077 on its central claim. There is one port for model calls and D-006 already named it —
`LanguageModelPort`. `StructuredCall` is the shape of one call on that port, carrying the role, and
the port keeps D-006's model id and D-005's `model_receipt`. D-077's reasoning stands; only its
claim to be a second port is gone.

The other four points raised alongside this are settled too: **D-081** (a reel is a chain of jobs,
the cap follows `correlation_id`), **D-082** (the admission check names its pot), **D-083** (a free
`reel.plan` job runs before any generation row exists, which is what D-063 always required). L4 and
Gate 6 needed no decision — **D-080** moved them into `reel-render`.

---

### Q18 — the engine lives in another repository, so how does it read the decisions and how does its proof get back here?

Raised 2026-09-12 by **D-088**, which records the owner's decision that the engine is built
elsewhere. The decision itself is settled. These three follow from it and are not, and they need
answering **before the first file is written there**, because each one shapes what that file looks
like.

**1. How does the engine repository read the decisions?** D-088 says there is exactly one
`DECISIONS.md` and the engine does not get a copy that can drift. That leaves how it *sees* them.

- **A git submodule or subtree** pointing at this repository. One copy, pinned, updatable, and
  visible in the engine's own checkout. Costs a submodule, which people forget to update.
- **Nothing automatic — the engine repo just links to this one.** Simplest. Costs: an engine session
  cannot read a decision without leaving its own repository, which is exactly when people stop
  reading them.
- **Publish a small generated extract** — the ratified constraints as a single file, regenerated
  here by a script. One direction, no drift, and it is a *summary*, which is the failure mode
  `pnpm drift`'s first check exists to catch.

> **My default: the submodule.** It keeps one source of truth and puts it where a session working on
> the engine will actually look.

**2. Do the steering scripts get copied?** `pnpm state`, `pnpm drift` and `pnpm journey` read
`steering/`. The engine repository has code but no `steering/`.

- **Copy them and give the engine its own lighter steering** — two sets of machinery to keep in step,
  and this session has shown that machinery rots silently.
- **Do not copy them. The engine repository runs tests; this one runs the ritual.** The engine's
  journeys are ordinary test files there, and their results are recorded here.
- **Only `drift` is copied**, because module boundaries are a property of the code and cannot be
  checked from another repository at all.

> **My default: the third.** Boundaries must be checked where the code is; everything else is about
> deciding, which stays here.

**3. How does a journey that runs over there prove a feature over here?** D-020 gives a feature one
journey, and `pnpm journey <slug>` is what flips a feature's status. That command cannot run where
the code is not.

- **A proof manifest is written by the engine's test run and committed here** — a small file naming
  the commit, the journey, the result and the date. The status flip stays a thing this repository
  does, on evidence it can read.
- **Trust the engine repository's CI badge** — no.
- **Nothing formal; the owner says it passed** — which is what the whole proof mechanism exists to
  avoid.

> **My default: the proof manifest.** It is what `pnpm state` already reads, and it keeps the rule
> that a feature is verified only by evidence this repository holds.

**One thing that is not open.** Nothing about a second repository loosens ritual 6, the adversarial
review, or the append-only rule. Gates before code, wherever the code is.

**Answer, in part — the owner, 2026-09-12.** Point 3 is settled and it settles point 2 with it:
**this repository stops tracking the engine features altogether.** They move to the engine
repository with their gates and their journeys, their tests run there and answer to nothing here,
and no proof comes back. Written up as **D-089**. So there is no proof manifest to design and no
steering script to copy — the engine repository runs tests, this one runs the ritual.

**Point 1 is still open**: how the engine repository reads `DECISIONS.md`, which does not move and
stays the authority for both. The owner has said he will point the new repository at this one. My
default stands — a submodule, so there is one copy and it sits where a session working on the
engine will look.

**Answer: the submodule, chosen by the owner 2026-09-12.** Written up as **D-090**, with one
addition the question did not ask for. The engine repository pins this one at `steering-ref/` and
`node scripts/decisions.mjs` there checks staleness **in both directions**, because the first day of
that repository landed in the case the original three options all miss: **this repository was eleven
commits ahead of its remote**, so the pin could read 76 decisions while 89 existed — D-088 and D-089
among the missing. A pin cannot reach what the remote does not have, and a check that only asks the
remote cannot see it. So the engine asks both and fails either way.

**Point 2 has an addendum.** No steering script was copied, as settled above — but `drift` was
**rewritten** there rather than taken, because module boundaries can only be checked where the code
is. It gained a `--prove` mode that writes a deliberate violation of every rule and fails if any rule
stays silent. That mode earned itself immediately: in one of the new rules a doubled backslash
collapsed to a single one while the file was being written, so the regex held a bare dot and matched
any character where a literal one was meant. The rule read correctly and was wrong.

**A related choice, also the owner's, is D-091**: the three engine design documents are **copied**
there rather than moved, and this repository keeps its originals. A hash check over there is what
keeps the two copies from diverging quietly.

Q18 is closed.


---

### Q19 — how does a viewer see a reel's sources, now that the engine does not put them in the video?

Raised 2026-09-14 by **D-101**. The engine used to burn a sources end card into every reel (D-008,
D-054, D-059). Under D-096 sources stay in KnowScroll, and the owner chose that *"the engine just sends
the video"*. KnowScroll's reels are researched from cited sources, so a viewer must still be able to see
them — but nothing now says how.

**The options, none decided:**

- **The player shows them** — a sources panel or card beside or after the video, drawn by the app. No
  video work at all; sources stay live and correctable after publishing.
- **KnowScroll appends a card to the video** after the engine returns it — one extra encode on the
  KnowScroll side; the card is baked in and travels with the file.
- **The feed shows them** on the reel's card before or after playback.

> **My default:** the player shows them. It needs no second encode, and a source correction reaches every
> copy at once instead of requiring a re-render. It belongs to the player feature, not the engine.

**Answer:**

