---
status: partly ratified — S-1, S-3, S-4, S-6 are now D-023…D-026; S-2 and S-5 are not
authority: none — steering/DECISIONS.md is the authority for anything ratified here
date: 2026-09-10
project: KnowScroll video generation flow (harness working name: Cutroom)
scope: Design only. No implementation and no paid generation authorized by this document.
---

# Video generation flow — what is decided so far

**Read this first.** Everything in §2 was agreed in conversation on 2026-09-10. Under
`CLAUDE.md` ritual 3, a choice is not a decision until it is a `steering/DECISIONS.md` entry
with `Rejected` and `Confirmed-by`.

| | Status |
|---|---|
| **S-1, S-3, S-4, S-6** | **ratified 2026-09-11 as D-023, D-024, D-025, D-026** — binding |
| **S-2, S-5** | agreed in conversation only; blocked on O-11 and O-12. **Not binding.** |

This file remains the reasoning, not the authority. Where it and `steering/DECISIONS.md`
disagree, the decision file wins — including where a ratified entry has since been superseded.

**Companion files.** `contentions.md` holds what must never break (invariants), what is still
genuinely open (contentions), what will bite us (traps), and the full cost and latency model
behind every number quoted here. This file is what was decided; that one is what is unsettled.
`multi-reel-pipeline.md` covers how *many* reels are made — batching, supply, and why money
rather than speed turns out to be the binding constraint.

§5 records a conflict between an early version of these choices and binding decision **D-014**.
It was **resolved by S-5** later the same day, by keying keyframes to subjects rather than to
shots. The history is kept because the arithmetic that caused it is the reason S-5 has the shape
it has.

---

## 1. The flow, end to end

```
L0  INPUT           brief · beats · claim-referenced script · style contract
                    │
L1  PLAN            structured model call → shot list + KEYFRAME MANIFEST    S-5
                    each shot carries acceptance criteria written NOW:
                      mustShow · mustNotShow · textPolicy · audioPolicy
                      duration · camera
                    the manifest names every distinct subject and which
                    shots reference it — props declared here, never later
                    ── briefs are tests: written before generation ──
                    │
L2  KEYFRAMES       built as a POOL, before shots are allocated              S-5
                    │
                    ├─ Tier A · REFERENCES ── backgrounds · heroes · props
                    │    never sent to the video model
                    │    solid/black backgrounds are ffmpeg `color`, $0
                    │         │
                    │         ▼  image model composes
                    └─ Tier B · SHOT KEYFRAMES ── the literal frame 1
                         one per distinct opening view; shared where
                         shots open on the same view
                    │
      ╔═ GATE 1 ═══ technical + text + witness-lite ════════════════════════╗
      ║  FAIL → regenerate the KEYFRAME only. Never reaches the clip stage. ║
      ║  (D-014 already mandates "keyframes judged before animating")       ║
      ╚═════════════════════════════════════════════════════════════════════╝
                    │
L3  CLIPS           shots in parallel · i2v from gated Tier B keyframes,
                    t2v where no keyframe                                S-1, S-6
                    ║ narration (T2A, D-008) + captions run in parallel ║
                    │
      ╔═ GATE 2 ═══ technical — ffprobe, blackdetect, freezedetect,          ║
      ║             silencedetect, ebur128 ─────────────── <1 s, FREE       ║
      ╠═ GATE 3 ═══ text (OCR) · audio (ASR + music/speech) ──── 1–5 s      ║
      ╠═ GATE 4 ═══ witness — vision model, BLIND to the brief ── 2–10 s    ║
      ╠═ GATE 5 ═══ brief — reconcile witness observations vs L1 ─ 1–3 s    ║
      ╚═════════════════════════════════════════════════════════════════════╝
                    │  FAIL → S-3 retry ladder, then S-4 fallback
                    │
L4  SELECT          score handover frames · set anchors · pick best accepted
                    take · ops → new Cut version
                    │
      ╔═ GATE 6 ═══ continuity — identity/space/motion across joins ─ 1–5 s ═╗
      ╚═════════════════════════════════════════════════════════════════════╝
                    │
L5  ASSEMBLE        segment render → stream-copy concat → manifest      UNDECIDED (§4)
                    │
      ╔═ GATE 7 ═══ cut — whole sequence: beat order, pacing, juxtaposition,║
      ║             caption/narration alignment ────── one model call       ║
      ╠═ GATE 8 ═══ custom — ks:epistemic (KnowScroll plugin)               ║
      ╚═════════════════════════════════════════════════════════════════════╝
                    │
L6  OUTPUT          manifest + final MP4 + receipts + verdicts (with coverage)
                    publication stays in KnowScroll
```

Gate ordering is cheapest-first, and that is a correctness requirement rather than an
optimization: Artifact-Bench reports multimodal judges under 10% on fine-grained artifact
detection (47.5% best model vs 87.7% human), so deterministic sensors must own pixels and the
model is asked only closed semantic questions. `research/03-*` Part 4.

---

## 2. Decisions taken in conversation

Numbered `S-n` (session) so they are never mistaken for ratified `D-0nn` entries.

### S-1 · The unit of generation is the shot — ratified as **D-023**

A reel is generated as independent shots (~5–15 s each; the provider's `duration` range is 5–15
per D-019), not as one long clip and not as a small number of larger sections.

**Why.** Three gains, in order of weight: failure is isolated to one shot instead of the whole
reel; failure is caught cheap, at the keyframe stage rather than the clip stage; independent
shots generate in parallel. `02-THE-CUT` §7.4, `04-FAST` §2.

**Rejected.** One clip per reel (a single failure burns the whole generation). Splitting into
~3 larger sections (inherits the same seam and identity-drift problems as per-shot splitting,
with none of the parallelism or cheap-kill gains).

**Consequence.** Most shot-to-shot joins are cuts, not continuations. **NOT yet confirmed by
the owner** — see O-1 in §4.

### S-2 · Selection policy: best-of-2 keyframes, retry clips

Two keyframes are generated per shot and the better is selected; clips are generated once and
retried only on gate failure.

**Why. Not cost.** `03-HOW-IT-WORKS` §7.1 justifies this policy as "~1.15×" on the premise that
"keyframes are cheap and clips are expensive". **At the rates recorded in `steering/BUDGET.md`
that premise is inverted** — a keyframe is $0.15 and a 5 s clip is $0.20, so a keyframe is 75%
of a clip, not 15%. The real justifications are:

- **Latency.** Best-of-2 keyframes runs in parallel and costs zero extra wall time; a clip
  retry costs a full generation round on the critical path.
- **Blast radius.** A wrong keyframe guarantees a wrong clip, so catching it pre-clip also
  saves the clip.

**The limit of the latency argument.** D-015 states seeds are generated **offline** — "Phase 1
generates offline; Phase 2 generates in response." Latency therefore does not apply to the seed
library at all. For Phase 1 only blast radius survives.

**Rejected.** Best-of-3 whole videos (selection is not correction — against a wrong brief it
selects the best of three wrongs; ViMax's ablation puts k=2 as sufficient with 3–4 adding
nothing; and 3× lands on the most expensive artifact). Best-of-2 on clips as well (2× on the
expensive stage for a gain the evidence does not support).

**Conflicted with D-014 as originally stated; narrowed by S-5.** Best-of-2 now applies to
keyframes in the subject-keyed pool, not to every shot. See §5.

### S-3 · Cap: 3 paid clip takes per shot — ratified as **D-024**

One initial take plus two retries. Counted in **takes**, not retries, to remove the off-by-one.

**Why.** Consistent with D-014's binding "retries ≤ 2 per shot" and `BUDGET.md`'s "Retries per
shot: 2" — the same policy in different units, so no amendment is needed. Without a cap, one
unachievable shot consumes the whole reel budget alone; the surveyed evidence is that
retry-until-pass mostly burns money.

**Three separate counters.** They must not share:

| Counter | Bounds | Notes |
|---|---|---|
| clip takes | 3 per shot | the cap above |
| keyframes | 2 per shot | fixed by S-2, unconditional, not a retry |
| provider transient errors | `maxAttempts` with backoff | a 500 is not a bad picture and is often unbilled; must never decrement the take cap |

**Takes may span strategies.** `03-HOW-IT-WORKS` §7 already allows one alternative strategy
after two failures on the first. So three takes is up to two strategies (e.g. i2v from
keyframe → i2v new seed → direct t2v or FLF2V), not three identical rolls.

**Rejected.** Cap of 4 (breaches the $3.00 per-reel cap in the worst case). Cap of 2
(considered and reverted by the owner; would also have required amending `BUDGET.md`).

**Consequence.** The doom-loop rule in `03-HOW-IT-WORKS` §4.4 ("3 regenerations without gate
improvement → ask") fires exactly at the cap and is therefore redundant on the workflow path.
Keep it only for the Phase 2 agent path.

### S-4 · At the cap: label → still-hold → fail the reel — ratified as **D-025**

Ordered by failure class. Workflow mode is headless with no agent to ask, so this is fixed
policy rather than a judgment call at runtime.

| Failure class | Action | Cost |
|---|---|---|
| soft — style adherence, camera not exactly as asked | `accept_with_label`; verdict records why | $0 |
| picture right, motion broken — freeze, morph, artifact | hold the **gated keyframe** as a `still` with a slow push | **$0** |
| keyframe never passed, or `mustShow` unmet | **fail the reel**, publish nothing | — |

**Why the still-hold works.** The keyframe has already passed Gate 1: composition, identity and
`mustShow` are witness-confirmed. What failed is motion. Holding a verified image for the
shot's duration preserves the planned content, keeps narration in sync because duration is
exact, and costs nothing. The primitive already exists — `02-THE-CUT` §2.3 defines a `still`
clip ("an image asset held for a duration, with optional Ken Burns; edit-only, cheap") and
`05-PROVIDERS-AND-ENGINES` §4 implements it with ffmpeg `zoompan`.

**Hard rule kept.** `accept_with_label` cannot rescue a failed `mustShow`. A label fixes
framing, not substance.

**Rejected.** *Cut the shot* — the generic doc offers it, but narration is a separate T2A track
under D-008, so removing picture desynchronises every downstream beat from the audio. That is a
broken reel, not graceful degradation. *Degrade the brief and retry* — dropping a failing
`mustShow` is the pipeline silently lowering its own standard, which is what gates exist to
prevent, and `BUDGET.md` states the system "never silently degrades quality".

**Not silent.** The still-hold is recorded: labelled on the shot, in the verdict, in the
receipt, visible in the Cut view. Which seeds contain a held shot must be queryable.
Degradation that is logged is a decision; degradation that is not is a lie.

### S-5 · Keyframes are keyed to subjects, pooled, and built before shot allocation

A keyframe belongs to a **subject**, not to a shot. Shots that show the same thing share one.
The pool is built before shots are allocated, and it has two tiers.

**Tier A · references.** Backgrounds and settings, heroes, and shot-specific props. These are
**never sent to the video model**. They are inputs to the image model.

**Tier B · shot keyframes.** The literal first frame of a clip, composed *from* Tier A by the
image model. One per distinct opening view; shared by every shot that opens on that view.

```
hero reference    ──┐
background plate  ──┼──►  IMAGE MODEL  ──►  shot keyframe  ──►  video (i2v)
prop reference    ──┘        $0.15                                $0.04/s
```

**Why two tiers.** The video endpoint takes **one** image. A background keyframe and a hero
keyframe cannot both be frame 1. Composing them at the image stage resolves that, and it is the
verified ViMax pattern — a child shot waits on the parent's frame and is prompted "The
composition and background are correct but some elements may be wrong… replace the characters
in the image with the provided character portraits. Don't change the background."
(`research/03-*` §6.1.)

**Why before allocation.** If each shot generates its own keyframe at generation time, shot 3
cannot know shot 1 already made a usable image of the same subject. Reuse is impossible by
construction. Sharing requires a pool that exists first. This is the cast bank of
`02-THE-CUT` §2 and `00-TALK` idea 17, and ViMax's rule of generating first the shots that
others depend on.

**Props are declared in the plan, never created at shot time.** A shot that "creates a prop
keyframe and offers it to the pool" hits the same ordering problem: earlier shots have already
generated. Every prop is named in L1's manifest and deduped there.

**Solid backgrounds cost nothing.** A black screen, a flat colour or a simple gradient is an
ffmpeg `color` source (`05-PROVIDERS-AND-ENGINES` §4), not a model call. Never spend $0.15 on
something ffmpeg draws.

**Scope is per reel, not per world.** *(Owner's ruling, 2026-09-10.)*

**Why.** References scoped to a world would be cheaper — twelve seeds across four worlds is
three reels per world, so a world's plates would amortize roughly 3×. Rejected because reels
sharing a visual vocabulary go stale and boring. Freshness beats the saving.

**Rejected.** Per-world reference scoping (staleness). Keyframes keyed to shots rather than
subjects (makes reuse impossible and is what breached the budget — see §5).

**Note.** Heroes may be an empty tier. Of the four seed worlds (D-016: Predictive History,
Coding, Startups, Anime), a coding reel plausibly has no character at all. The schema must
allow zero heroes rather than assume every reel has a cast.

### S-6 · Reference semantics are applied at the image layer — ratified as **D-026**

The clip's relationship to its keyframe is **first-frame**, not loose reference. Identity work
that needs "same subject, new composition" happens at the image stage instead.

**Why.** MiniMax exposes three shapes, and the one that treats an image as a free reference is
priced out:

| Endpoint | What the image does | Rate |
|---|---|---|
| `text-to-video` | no image; has `aspect_ratio` | $0.04/s |
| `image-to-video` | image **is** frame 1; no `aspect_ratio`, inherits from the image (D-019) | $0.04/s |
| `reference-to-video` | image is a **reference**; model composes freely | **$0.08/s + token-billed refs**, h3-max only |

A 40 s reel entirely on `reference-to-video` is `40 × $0.08 = $3.20` — over the $3.00 cap with
zero keyframes generated. Mixing it into two shots lands near $2.84 with $0.16 of headroom, and
"token-billed refs" has no published rate in `BUDGET.md`, so that figure is a floor rather than
a number. It is also off D-007's permitted path (`fal-ai/minimax-h3-turbo/*`).

**What replaces it.** Tier A → Tier B. The image model takes the hero reference and composes a
new angle for $0.15, and that composition becomes frame 1. Reference semantics for a flat
$0.15 per shot instead of 2× on every second of video.

**Hard requirement this creates.** The image model **must accept reference images**. Without
that, S-5 collapses. This is now a constraint on O-4, not a free choice.

**Consequence worth stating.** Because i2v starts at the keyframe, the keyframe is on screen at
t=0 — a bad keyframe is not merely a bad seed, the viewer sees it. That is the concrete reason
Gate 1 earns its place.

**Rejected.** `reference-to-video` for Phase 1 (arithmetic above; off D-007's path). Parked as a
Phase 2 question if the per-reel cap ever loosens.

**Unverified, do not lean on it.** FLF2V (first-and-last-frame conditioning) would give control
over where a clip *ends* as well as where it starts, while staying on the cheap endpoint.
D-019 records only `text-to-video` and `image-to-video` for the h3-turbo path. Whether that
path exposes FLF2V needs one check before any design depends on it.

---

## 3. Cost model

**Every figure below is budgeted, not observed.** `H3 Turbo 768P = $0.04/s` is **unread** (Q9;
fal exposes no billing endpoint — `/billing/user_spending` and `/billing/balance` both 404) and
`nano-banana-pro keyframe = $0.15/image` is marked **UNVERIFIED** in `BUDGET.md`. D-014 blocks
the seed library until the owner reads the real charge off the fal dashboard.

**Reel shape is set by D-014, not by the design docs:** 4–6 shots per reel, ~40 s, five clips of
~8 s. `04-FAST` §2's 3-shot / 15 s reel is that document's illustration and carries no
authority; earlier arithmetic in this session used it by mistake.

At D-014's shape — 5 shots, 40 s, $0.32 per 8 s clip:

| Policy | Keyframes | Clips | Total | vs $3.00 cap |
|---|---|---|---|---|
| S-2 keyed to **shots** (best-of-2 on all 5) | 5 × 2 × $0.15 = $1.50 | $1.60 | **$3.10** | **BREACHES before any retry** |
| single keyframe on all 5 shots | 5 × $0.15 = $0.75 | $1.60 | $2.35 | fits, $0.65 spare |
| **S-5 keyed to subjects** — worked example below | $0.90 | $1.60 | **$2.50** | fits, $0.50 spare |

**Worked example under S-5.** Five shots; two open on the same view; two need no keyframe:

```
Tier A  2 background plates + 1 hero          3 x $0.15  =  $0.45
        (a black/solid background would be $0 — ffmpeg)
Tier B  1 shared keyframe (2 shots)  best-of-2  2 x $0.15  =  $0.30
        1 single-use keyframe        single     1 x $0.15  =  $0.15
        2 shots text-to-video                                $0
Clips   40 s x $0.04                                       =  $1.60
                                                             -------
                                                              $2.50
```

**Both tiers are paid image calls.** A hero reference is $0.15 *and* the keyframe composed from
it is another $0.15. One saving is available and is ViMax's own trick: the **first shot's Tier B
keyframe can serve as the Tier A reference** for later shots, so the reference is not always a
separate call. Treat that as an optimization to measure, not an assumption.

**The per-reel cap binds before the per-shot cap does.** At $0.32 per clip take and ~$0.80 of
headroom, a reel affords roughly **two clip retries in total across all five shots**. S-3's
per-shot cap of 3 would permit up to ten. The money stops the reel long before the take cap
does, so the $3.00 pre-flight check is the control that matters and S-3 is a backstop.

### 3.1 The four ways to build a reel — plain version

Full arithmetic, every case and every permutation, lives in **`contentions.md` §4**. This is the
short version.

There are four ways to make a 5-shot, 40-second reel. They differ only in how many "source of
truth" pictures get made before any video is generated.

| | What it is | Cost | Time | What you get |
|---|---|---|---|---|
| **0** | no pictures at all — every shot described in words | **$1.60** | **19 s** | cheapest and fastest; nothing looks consistent |
| **A** | one picture defines the look; other shots copy from it | $2.20 | 41 s | one thing stays consistent; room to fix two broken clips |
| **B** | two pictures define the look | $2.50 | 41 s | two things stay consistent; **no room left to fix anything** |
| **C** | one picture, plus a second showing it changed | $2.35 | 41 s | consistency plus one state change |

Three things fall out of this, and they are the useful part.

**1. A shot costs the same whether it has a picture or not.** Video bills at $0.04 per second
either way. So a picture is never bought to make the clip cheaper — only to keep things looking
like themselves, and to catch a mistake early while it is still cheap to throw away.

**2. Extra pictures are nearly free in time; extra *layers* are not.** A, B and C all finish in
41 seconds despite making 4, 6 and 5 pictures — because pictures made at the same moment run
side by side. What costs time is a picture that has to **wait** for another picture. Wide is
cheap. Deep is expensive.

**3. Consistency has a price, and it is small.** Measured against doing nothing at all:

> **+$0.60 and +22 seconds.** That is what "everything looks like itself" costs.

**Which to pick.** For the seed library, **A**. Seeds are generated offline (D-015), so the 22
seconds costs nothing real, and A is the only keyframed option with money left to repair a
broken clip. Phase 2, where a person is waiting, may well want a different answer — and it
should be made then, against real timing data rather than the single measurement that exists
today.

### 3.2 Why 41 seconds is probably not a problem at all

Full treatment in **`multi-reel-pipeline.md`**. The short version, because it changes how much
the numbers above matter.

Reels in the vertical feed are **independent** — nothing carries from reel N to reel N+1. So
they need not be made one at a time, or at the moment they are asked for. Make several at once,
ahead of the viewer, and serve from a queue that is already full.

Once you do that, **per-reel latency stops being a user-facing number.** It becomes a throughput
number: does the queue refill faster than the viewer drains it. And by that measure the numbers
are small — a batch of **six** covers all five users watching simultaneously.

Which quietly settles the Config A question above. If batching absorbs latency entirely, the
pipeline should be tuned purely for cost and quality, and A's extra 22 seconds costs nothing.

**The catch, and it is a large one.** Throughput was never the constraint. `BUDGET.md` caps
spend at $10/day, which at $2.52 a reel is **about four new reels per day across all users** —
while five people watching continuously would consume roughly $1,134 of reels per hour. Three
orders of magnitude apart.

So the feed cannot be generation-driven. It has to be mostly a **library** — seeds, cache,
branches already taken — with generation as the rare exception at the frontier. That is what
D-015 and `04-FAST` already assert; `multi-reel-pipeline.md` §4 is the arithmetic showing why.

Note the scope: this covers **vertical** movement only. Horizontal branches are derived from the
reel being watched, cannot be batched blind, and remain a genuine latency problem.

---

## 4. Open — nothing here is assumed

| # | Question | Where it bites |
|---|---|---|
| O-1 | **Are cuts the default and chains the exception?** Stated in this session, never confirmed. | L1, L4 |
| O-2 | **Who plans shots** — KnowScroll passes beats and the script and Cutroom plans, or KnowScroll authors shots fully? (`00-TALK` Q8) | L0 → L1 |
| O-3 | **Who writes the acceptance criteria** (`mustShow` etc.) — the planner model or KnowScroll? | L1 |
| O-4 | **Which image model for keyframes.** No decision exists. `BUDGET.md` budgets nano-banana-pro at $0.15 and marks it UNVERIFIED; D-006/D-007 cover video only. **S-6 attaches a hard requirement: it must accept reference images.** | L2 |
| O-11 | **What earns a subject a keyframe?** Proposed and *not* answered: "named in ≥2 shots". Also unanswered: does the reel's topic always get one even when it appears once? Without a countable rule the planner decides by taste and the §3 ceiling is not enforceable. | L1, L2 |
| O-12 | **Does best-of-2 apply only to shared keyframes?** Proposed and not confirmed: best-of-2 on shared (blast radius scales with reuse), single on single-use, none on t2v shots. §3's worked example assumes it. | L2 |
| O-13 | **"Per reel type or per reel"** — the owner's words. *Reel type* is not a defined concept anywhere in the repo. Needs definition or dropping. | L1 |
| O-14 | **Who pays for a shared reference?** Per-reel scoping (S-5) mostly removes this, but a reference reused across reels within one lineage still needs an owner: D-014's cap is per reel and pre-flight is per job. | budget |
| O-15 | **Does `h3-turbo` expose FLF2V?** D-019 records only `text-to-video` and `image-to-video`. One check. | L3 |
| O-5 | **Which gates run per lane/tier**, and what "witness-lite" is. (`07-BUILD` Q10) | Gates 1–8 |
| O-6 | **Which model runs the witness**, and whether it sees sampled frames or full video. (`07-BUILD` Q9) | Gate 4 |
| O-7 | **Handover-frame scoring thresholds**; matters less if O-1 lands on cuts. | L4 |
| O-8 | **HLS/fMP4 or progressive MP4** as the playable form. (`07-BUILD` Q22) | L5 |
| O-9 | **Which harness**, if any, is adopted rather than built. Parked earlier this session. | whole runtime |
| O-10 | **Q9 — the real fal rate.** Gates every number in §3, and D-014 gates the seed library on it. | everything |

---

## 5. Conflict with a binding decision — needs the owner

**S-2 (best-of-2 keyframes on every shot) contradicts D-014.**

D-014's reasoning, verbatim:

> Twelve reels fit in $40 only with discipline: 4–6 shots per reel, text-to-video for
> establishing shots, keyframes only where continuity needs them, and keyframes judged before
> animating.

Two clauses collide with S-2. D-014 says **text-to-video for establishing shots** and
**keyframes only where continuity needs them**; S-2 puts two keyframes on every shot. §3 shows
the result: **$3.10 against a $3.00 per-reel cap, before a single retry.**

D-014 is binding and append-only.

### Resolved in principle by S-5 — 2026-09-10

The conflict came from keying keyframes to **shots**. S-5 keys them to **subjects**, and the
breach disappears: the worked example in §3 lands at **$2.50 against the $3.00 cap**, with
text-to-video on the shots that need no keyframe.

That is D-014's own instruction — "keyframes only where continuity needs them" — with the
missing half supplied: *continuity needs them when a subject recurs*. **No superseding decision
is required, and none was taken.** Three earlier options (narrow S-2, supersede D-014, split by
phase) are all moot.

**What still has to land before S-2 and S-5 can be ratified:** the rule that decides which
subjects earn a keyframe (O-11) and whether best-of-2 applies only to shared keyframes (O-12).
Until those are fixed the $2.50 figure is one plausible plan, not a guaranteed ceiling — a
planner that declares eight subjects on a five-shot reel breaches the cap again.

---

## 6. When this becomes real

**Done 2026-09-11.** S-1 → **D-023**, S-3 → **D-024**, S-4 → **D-025**, S-6 → **D-026**. Each
carries `Rejected` and `Confirmed-by`.

Note what those `Confirmed-by` clauses commit us to. None of the named tests exists yet — a
duration-and-shot-count contract test, a take-counter test that transient errors do not
decrement, a queryable-degradation test, and a startup assertion that the image model advertises
reference input. Until they are written the four entries are, in the decision file's own words,
wishes rather than constraints.

**S-2 and S-5 remain unratified**, blocked on O-11 and O-12 — without a countable rule for what
earns a keyframe, §3's $2.50 is one plausible plan rather than an enforceable ceiling.

Two corrections are still outstanding, in the source documents rather than here:
`03-HOW-IT-WORKS` §7.1's "~1.15×" (it is ~1.43× at recorded rates, and the policy's real
justification is latency and blast radius), and the reel shape used throughout `04-FAST` §2
(3 shots / 15 s is an illustration; D-014 binds 4–6 shots and ~40 s).
