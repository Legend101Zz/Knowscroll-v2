---
status: record — history, not a plan
authority: none — moved word for word from steering/features/reel-engine.md at 7e50f79 (D-109)
date: 2026-09-14
---

# reel-engine — its gate reviews and session notes

Moved here unchanged by **D-109**. `reel-engine` itself is replaced by `reel-plan` and `reel-stills`
(**D-108**). Nothing below is a plan and nothing below binds; `steering/DECISIONS.md` does.

## Gate review — 2026-09-12, adversarial reviewer, evidence pack only

**Verdict: CHANGES REQUIRED on all four gates. Feature flipped to `blocked-on-human` on bars (a)
and (c)** of `PROMPT_SESSION_00.md` §C.4 — a gate that contradicts a founding-doc decision, and a
gate that touches an already-open question. Run per §C.4: the reviewer received an evidence pack
(this file, `DECISIONS.md`, `DESIGN_CONTRACT.md`, `contentions.md`, the two pipeline designs,
`CLAUDE.md`, and `scripts/drift.mjs`) and was denied the repository.

**Nothing below is fixed yet.** It is recorded so the fixes are not re-derived, and because several
findings need the owner rather than an author.

### Bar (a) — the gate contradicts ratified decisions. Verified against `DECISIONS.md` directly.

1. **Two ports for one job.** **D-006** reads *"All **text and vision** through one
   `LanguageModelPort`; the model id is recorded in every receipt."* **D-077**, written 2026-09-12,
   declares `StructuredCall` as *the* port for every structured model call and carries **no
   `Supersedes`**. That is a second port over ground D-006 already assigned, and it makes D-077's own
   assertion 21 — *declared in exactly one file* — unprovable, because the fork is in the decision
   record rather than in the source.
2. **D-005 is unsuperseded, uncited, and live.** *"Vercel AI SDK v7 is the language-model layer; the
   job table is the harness"* (2026-09-03), naming `generateText` + `Output.object(schema)` for the
   shot list, script, judge verdict and reconciliation — **exactly D-077's call sites** — and
   requiring a **`model_receipt` row per call** with `result.steps`, `response.messages` and `usage`.
   Gate 2's table list has no `model_receipt`. D-077's framing, *"before the harness is chosen"*,
   overstates the openness: **the language-model layer was chosen on 2026-09-03.**
3. **The port signature cannot carry what three decisions demand.**
   `StructuredCall = <T>(prompt, schema) => Promise<T>` has no **model id** (D-006), no **role**
   (D-064 requires a test that the plan score's call is the *reconciler* and never the *witness*),
   and no **usage or receipt** (D-005). Gate 2 promises *"a structured call gets a receipt too"* while
   the port returns only `T` and adapters may write no durable state — **the receipt has no way out
   of the port.**
4. **D-002's `Confirmed-by` names a job *chain*** — journey S-4, `reel.brief → … → reel.publish`,
   which **D-015** also names — and Gate 2 builds one `reel.generate` job while calling D-002 a
   *"closed vocabulary"* it does not contain.
5. **D-076 requires two envelopes** and Gate 2/3 build one: `admit(estimateUsd, now)` has no envelope
   discriminator, so the ledger is already wrong for *"two ledgers recorded separately"*.

### Bar (c) — the gate touches open questions

- **Slice 6** requires D-072's expansion mode, which **O-20 / T-10** leaves unnameable: *"configure
  the least-rewriting value currently names a setting we cannot select."*
- **Slice 4**'s drift edge rested on a tool recorded broken under **Q15**. **Now stale** — the CRLF
  defect was fixed this session (`_lib.mjs`, commit `44f9bd4`) and `pnpm drift` reaches its boundary
  checks for the first time. The reviewer flagged honestly that `_lib.mjs` was **not in its pack**.
- **Q9** is correctly handled: this feature spends nothing and D-060 carries the scope change.

### The defect that repeated, and it is the one worth remembering

**The fake provider still cannot run the feature.** **D-008** makes narration a separate **MiniMax
T2A** call with word-level timestamps, and **D-019** records T2A as covered by the token plan with
**no fallback** — so the real path reads a MiniMax credential. The fake answers MP4s, witness
observations and structured calls, and nothing else. **Slice 9, assertion 10, assertion 14 and
Outcome bullet 5 cannot all be true.** Its MP4s are also **silent** — an ffmpeg `color` source has no
audio stream — so D-055's audio conform, D-008's ducking and I-17's *"sample rate, channel layout"*
are never exercised.

This is the **same shape** as the structured-call gap closed earlier the same day: the gate
enumerated the fake's capabilities from **the stages it remembered**, not from **every call site that
reads a credential**. That is the general rule this feature needs and did not have.

### Structural findings, by gate

**Gate 1.** Technical language the gate forbids itself: *"a command and a file on disk"*, *"burned
in"*, and **"degradation"** three times as a term of art. *"The cost is always zero"* is a property
asserted of a **setting** — the fake is *"selected by configuration"*, and nothing makes the paid
path unreachable. No product-law violation found; copy voice clean.

**Gate 2.** **Gate 0 missing** from the pipeline's owned list (D-063 requires `GATE_ORDER` to start
with it). **L4 SELECT and Gate 6 are claimed as built and appear in no slice.** *"No provider calls
at all"* is now false in the other direction — slice 6 and assertion 18 require a **provider call**
to be refused, and the fake is a provider; the precise claim is **no call leaves the machine and no
call reads a credential**. **`pipeline → domain` is not a drift edge** — the edge the whole *"no
stage touches the database"* argument rests on — and neither is `pipeline → providers`, assertion
22's subject. **D-034's edge cannot be expressed in `drift.mjs` at all**: both modules live inside
`packages/pipeline`, so their imports are relative and no specifier prefix matches, and *"or **write**
the epistemic fields"* is not an import question. Line 13's *"thirty-seven entries"* is stale.

**Gate 3.** Assertion 1 says **duration** where D-054 says **frame count, exactly** — I-17 exists to
stop trusting a header number. Assertion 11 greps `apps/worker` while Gate 3 puts the assembler in
`packages/pipeline`. Assertion 3 is scoped to prose; write `GATE_ORDER` as literal data. **Assertion
13 can never pass as the runtime path is drawn** — D-063 requires *both storyboards breaching $3.00
to create **no job row***, and storyboards exist only at L1, inside the worker, after the row.
**Seven modules the slices build have no file location**, including `packages/pipeline/src/split/`.
Eight assertions demanded by cited decisions are absent. Least-confident #2's I-17 argument is
self-defeating — an ffmpeg source whose duration and geometry **we pass on the command line** is
exactly *"our own assumption consistent with itself"*; the honest reason is that D-055's conform runs
over a real container, and the fake should emit at least one file that is **not** 9:16.

**Gate 4.** **No slice but 11 is independently provable** — slice 11 is *"the journey: every
assertion"*, the classic deferred-verification shape. **Slice 7 is proved by slices 8 and 10.**
**D-073 is missing entirely** — it puts `packages/pipeline/src/split/` in this package *specifically
so `reel-engine` stays provable without another feature*, and D-062's `shotCount` axis requires it.
**Slice 1 is a horizontal layer**, not a vertical slice.

### What the reviewer could not check

`.dependency-cruiser.cjs` (so the five-edge count is exact for the fast pre-check only), `_lib.mjs`,
`QUESTIONS.md`, `07-BUILD`, `SYSTEM.md`, the package manifests and the live `JOB_KINDS`, `BUDGET.md`,
and the L0–L6 documents beyond the two supplied.


## Gate review 2 — 2026-09-12, second pass, evidence pack only

**Verdict: CHANGES REQUIRED on all four gates. Bars (a) and (c) again — different instances.**
Twenty findings. The pack this time included `_lib.mjs`, `QUESTIONS.md` and the fixed `drift.mjs`,
which the first reviewer had flagged as missing, plus `reel-render.md` so the split could be checked
for gaps as well as overlaps.

**What the first review's findings actually did.** Most were genuinely fixed and the reviewer
verified rather than accepted them: the two-port contradiction, `model_receipt`, the job chain,
`admit(pot, …)`, D-063 made reachable, Gate 0 present, L4/Gate 6 handed over, the corrected
"nothing leaves this machine" claim, D-073's splitter given a home, Gate 1's three banned phrases,
and all 33 checks owned by exactly one slice — mapped and confirmed, nothing unassigned, nothing
double-assigned.

**Three findings are against the rewrite itself, and all three were verified directly.**

1. **`PlanVaryOn` was fabricated.** Gate 3 wrote `'shotCount' | 'openingShot' | 'pacing' |
   'framing'` and labelled it *"closed, D-062"*. **D-062's ratified enum is `shotCount | order |
   canonicalSubject | angle`.** Three values invented, and the deleted one — **`canonicalSubject`** —
   is the one D-062 exists to protect: it decides *"which subject carries the reel, and therefore
   what the canonical keyframe is"*, which feeds D-029's ranking and therefore Gate 0's cost reject.
   Check 14 would have passed against the wrong enum.
2. **Check 22 states the opposite of D-050.** It read *"a set-consistency failure is recorded and
   the reel stops here"*. **D-050 step 3: "The reel does not fail, and the shot is never cut."** And
   step 1 is *"one informed image call"* — this feature's half, not the sibling's. As written the
   check would fail a correct implementation and pass a wrong one.
3. **`ModelRole` carries `'splitter'` and nothing can use it.** D-073 requires the splitter
   deterministic and Gate 3's own signature `split(prose, targetUnits)` takes no port. Either the
   role is dead or the splitter makes a model call, contradicting D-073.

**The sharpest structural finding, and it is new.** Gate 2 rests its whole *"no stage touches the
database"* argument on two `drift` edges that Slice 7 adds. **Those edges cannot work where the code
is going.** `drift.mjs` walks `ROOT/<edge.from>` and `_lib.mjs`'s `walk` opens with
`if (!existsSync(dir)) return acc;` — verified by running it against a missing directory: it returns
`[]` with no error and no warning. **D-088 and D-089 put `packages/pipeline` in another repository,
so both edges would walk nothing and pass silently, forever.** That is the same shape as the D-034
rule this document congratulates itself for retiring, and the sentence describing the failure is on
the gate's own line 95.

**D-073's own drift edge has the same impossibility** — split and planner both live under
`packages/pipeline`, so their imports are relative and the specifier-prefix matcher can never fire.
D-085 retired that shape for D-034 only; D-073's edge has no replacement and no superseding entry.

**D-089 is absent from the document entirely**, while the Pending section says the owner's answer
*"should be written up as a decision"* — it already is, as the newest entry. Its consequences are
unabsorbed: `pnpm journey reel-engine` cannot run here, so Gate 3's journey and the Evidence section
are dead machinery; check 28 writes to a `QUESTIONS.md` in the other repository; and D-089's own
`Confirmed-by` requires this file to stop existing here.

**Bar (a):** `PlanVaryOn` vs D-062; check 22 vs D-050; Gate 1's *"nothing here can reach anything
that charges"* against Gate 2 line 79, which builds the image and model adapters in this feature and
selects the stand-in *"by configuration"*. The first reviewer called this *"a property asserted of a
setting"*; the rewrite asserted it **harder** without changing the architecture that makes it false.

**Bar (c):** **Q18 point 1 is open in its own words** — how the engine repository reads
`DECISIONS.md` — and the gate depends on it in four places. Worse, the document states Q18's open
part **backwards**, saying the journey's result gets recorded here, which D-089 answered in the
negative.

**Eleven ratified `Confirmed-by` clauses have no home** in either feature: D-062's temperature-0
replay; D-064's I-16 no-rejecting-term test, its replay, and *"never given the two storyboards in one
request"*; D-073's *"every `claimRef` appears in exactly one unit"* and its determinism; D-070/D-057's
*"a narration unit referenced by two shots fails validation"*; D-069's two contract tests; D-068's
version-isolation test; D-049's FLF2V-pair exclusion and I-16 clause; D-027's *"no Phase 1 reel plans
more than 4"*; and **D-064's zero-survivor path, which appears in no slice and no check at all**.

**Also:** Slice 2 is assigned checks 26 and 27 it cannot produce — 27 needs plans that do not exist
until Slice 6, and computing the estimate from the brief instead is *the alternative D-083 explicitly
rejects*; 26 needs two rows in a chain and Slice 2 enqueues one. Slice 6 needs `rank.ts`, whose proof
sits in Slice 8. Slice 1 is still a horizontal layer. Both feature files' `Decisions:` fields
overlap in ranges their own prose disclaims, and D-050's repair image call sits in neither.

**Not checkable from the pack, and still not supplied:** `.dependency-cruiser.cjs`, which `drift.mjs`
delegates to when installed — so the five-edge count is exact for the fast pre-check only, and
`pipeline → domain` may already be covered there. **This is the second review to ask for it.**


## Gate review 3 — 2026-09-12, third pass, evidence pack with the boundary config included

**Verdict: CHANGES REQUIRED on all four. Bars (a) and (c) fire.** Seventeen findings. The pack finally
carried `.dependency-cruiser.cjs`, which reviews 1 and 2 both asked for.

**What held.** **The quoting discipline.** The reviewer checked every enum and every quoted clause in
checks 34–50 and the enums in 1–33 against source and found **every quotation accurate**. All three
defects review 2 found were verified fixed: `PlanVaryOn` is D-062's ratified four, check 22 quotes
D-050 step 3 correctly, the dead `'splitter'` role is gone. Gate 4's mapping was re-counted —
4+1+5+4+5+19+3+8+1 = 50, each check in exactly one slice. Bar (b) verified clean. O-20/M-8 confirmed
genuinely discharged: D-072's expansion mode is *"required on every fal **H3** call"*, a video
setting, so it did leave with `reel-render`.

**What broke, and the diagnosis is the valuable part.** *"The author stopped writing from memory of a
decision's text and started writing from memory of the design. Same root cause, one layer up."* The
new defects are not misquotations — they are **claims the design cannot deliver**.

1. **The port cannot carry vision, and this is D-077's defect a third time.** D-006 is *"All **text
   and vision** through one `LanguageModelPort`"* and its table routes the **Visual Witness and
   keyframe judge** to `MiniMax-M3`, *"the only vision model"*. Gate 3's port is
   `structured<T>(p: { prompt: string; schema; role })` — **no image input**. The witness judges a
   still at Gate 1 step 3 (D-042) and cannot be called on this port. **D-084 exists because the
   narrow signature could not carry what three decisions require; the material written to implement
   D-084 recommitted the same defect one level down.**
2. **Check 48 contradicts the signature 105 lines above it.** It asserts *"the port takes the
   observation's inputs as typed fields rather than a free-text prompt the manifest could be
   serialised into"*. The signature is `prompt: string`. The D-042 quote is accurate; the mechanism
   offered cannot produce the check.
3. **The boundary argument contradicts Q18's own closed answer.** `QUESTIONS.md:629` records that
   `drift` **was rewritten in the engine repository** — *"because module boundaries can only be
   checked where the code is"* — and **gained a `--prove` mode that writes a deliberate violation of
   every rule and fails if any rule stays silent**, which is precisely the silent-pass failure Gate 2
   spends a page arguing against. **That text was read in this session and quoted aloud, and Gate 2
   was still written proposing a second, uninstalled checker without mentioning it.** The gate cites
   Q18 four times and contradicts its recorded answer.
4. **D-073's edge is still swapped in prose with no superseding entry** — review 2 said this and it
   is unfixed. D-085 is scoped to D-034 by its own words. And the swap is only half-valid anyway:
   *"the split module imports no cinematic **type**"* is type-granularity, while every
   dependency-cruiser rule is `from:{path}` → `to:{path}`. Gate 3 also puts the cinematic types in
   the same file as the script handover, so a path rule blocking one blocks what it needs.
5. **Gate 1 tells the owner the reel always stops.** *"the record says so and the reel stops there"*
   is D-047's ladder only; D-050 step 3 and D-027 both say it usually completes — and **the
   document's own check 22 says so.**
6. **Nine more homeless ratified clauses, after the pass whose purpose was to home eleven** — D-078's
   axis-persistence test, D-062's schema rejection, D-027's 5th-call completion, D-049's receipt
   presence, **D-084's own *"no module outside `packages/providers`"*** (check 9 covers only
   `packages/pipeline/src`), D-086's `.gitignore` and escape tests, D-087's no-fixtures run, D-069's
   id-in-every-receipt, D-068's recorded policy version.
7. **I-15 appears nowhere** — *"one vision call per generated image, and everything downstream cites
   it"*, whose two named consequences are that Gate 1's verdict carries its `WitnessObservation` on
   **accept** and that the witness runs at temperature 0. Both are Slice 8's and neither is checked.
8. **Checks 26, 27 and 13 moved to slices that also cannot produce them.** Slice 6 names no
   admission, no estimate and no enqueue; 13 needs image receipts that first exist in Slice 8.
9. **Slice 7's description does not contain the work Gate 2 assigns it** — two meanings of
   "boundary" one page apart, the provider-call validator and the module rules.
10. **D-091 absent; the two `Decisions:` fields still overlap** on D-014, D-015, D-023, D-050, D-071,
    D-072 while the sibling asserts they are disjoint.

**Bar (c) narrows to one thing the owner must rule.** Q17 and Q18 both verified closed. **O-21** —
which `planVaryOn` is the default — is open, and the gate admits *"Slice 6 needs a value"*. The
gate's argument that any value in a closed enum is safe and the choice is config is probably right,
**but a document cannot grant itself that waiver.** One line in `QUESTIONS.md` naming a provisional
default pending M-1 closes it.

**Unverifiable from the pack, and load-bearing:** whether `depcruise` is actually uninstalled. The
pack carries no `package.json`. Gate 2 asserts *"none of them has ever run"* as fact and rests its
argument on it.

## Gate review 4 — 2026-09-14, fourth pass, with the engine repository's real config in the pack

**Verdict: CHANGES REQUIRED on all four. Bar (a) fires three times; (b) and (c) are clean.** The owner's
deferral list was honoured — nothing on it was re-reported as a finding. The three bar-(a) instances
were verified against source before being recorded.

**Bar (c) is clean for the first time in four reviews.** Q17 answered, Q18 closed, O-21 answered by
D-092. **Bar (b) clean.**

**What held.** Every rule name and path pattern in Gate 2's table matched the engine repository's
config character for character; `pnpm drift` does run dependency-cruiser; `--prove` has fifteen cases.
D-092's enum matches D-062 exactly. Gate 1's failure paragraph matches D-047 and D-050. The 50-check
mapping still totals 50. No technical language in Gate 1.

**Bar (a), verified.**

1. **"One approved picture per shot" contradicts D-027.** Config A is one canonical subject best-of-2,
   **two derived keyframes, and the remaining two shots `text-to-video` with no keyframe**. The phrase
   is in Gate 1, check 1, and Outcome bullet 1. It is also arithmetically impossible: 4–6 shots with
   best-of-2 on the canonical needs 5–7 image calls against a plan limit of 4 and a ceiling of 6.
2. **Check 47 contradicts D-048 point 1** — *"A reel declaring one discrete state change plans **5**."*
   Check 47 said no Phase 1 reel plans more than 4, quoting D-027 and missing that D-048 amended it.
3. **D-073's type rule cannot fire on legal code.** `no-reaching-into-internals` forces every import of
   `@cutroom/contracts` through `src/index.ts`; that index must re-export the cinematic types for
   `plan/`; so the splitter's import path is always `index.ts`, never a path containing `cinematic`,
   and `split-no-cinematic` stays silent. Moving the types to `cinematic.ts` fixed the file layout and
   did nothing for the import path. The claim that D-073 is met *"literally"* is false.

**Structural findings, not bars.**

- **`drift --audit` goes permanently red from Slice 4.** Two rules name `packages/pipeline/src/cinematic/`,
  which no gate creates, and `--audit` marks a rule dead once its package has source and its folder is
  missing. Slice 7 requires only `drift` and `drift:prove` green, so it would go unseen.
- **The rule table overclaims.** `pipeline-no-providers` matches `^packages/providers` only — a stage
  importing the `ai` SDK, `@fal-ai/client` or calling global `fetch` passes all fifteen rules.
  `pipeline-no-domain` misses `drizzle-orm` and `better-sqlite3`.
- **Some pipeline work has no port.** Gate 1's technical and text sensors and Gate 1S's local embeddings
  must read pixels, which `pipeline-no-io` forbids inside the pipeline. No port, adapter or file names
  them.
- **The runtime diagram shows the worker calling the splitter**, which `split-imported-only-by-plan` and
  D-073 forbid.
- **The witness is sighted by another route.** `structured` accepts images, a free prompt and any schema
  including `WitnessObservation`, so a Gate 1 step that shows the manifest to a vision call compiles.
  TypeScript also rejects extra fields only on fresh literals, and `ImageRef.path` is a string. Check 48
  is proved for `observe`, not for the witness step.
- **`observe` receipts carry no role**, check 10 no longer covers witness calls, and check 11's "never
  witness" half can no longer fail.
- **D-092's three `Confirmed-by` clauses have no check.** Check 28 still calls a closed point open.
  `ScriptView` omits `claimRefs` while the planner is the splitter's only caller.

**Two deferred items the reviewer argues are not deferrable.** D-062's *"an absent axis fails schema
validation"* becomes a silent contradiction the moment D-092's default is filled in at parse time. And
D-084's *"no module constructs a model client"* has no check that can fail anywhere, since the rule it
leans on does not catch an npm client.

**The trend.** Findings by round: 33, 20, 17, 23. **Not converging.** The defects have moved from
misquoted decisions to claims the design cannot deliver, and now to **how the tools actually behave** —
the worst finding here depends on how dependency-cruiser resolves a re-export, which the reviewer
could not run and a two-file experiment in the engine repository would settle in minutes.

## Session notes

**2026-09-12 — session 05c.** Written after the owner scoped the repo's current work to the reel
engine, its pipeline and its SDK, and asked for Gates 1–4 before the SDK question. Gates are
**written, not approved** — the three verified features in this repo were each approved by an
adversarial reviewer rather than by their author, and ritual 6 forbids an implementation file until
that happens. Found while writing Gate 2: **D-034 claims a `pnpm drift` rule that does not exist**;
slice 4 adds it.

**2026-09-12 — session 06.** Opened on the handoff's sequencing worry — that slices 4–8 build stage
and gate machinery an adopted harness would have supplied, so the build might be ordered ahead of
**C-11**, which decides its shape. **The worry did not survive reading C-11.** That section already
records that *"pi gives the shell; it never gives the core"*, that the Cut, the scheduler,
incremental render, gates and continuity *"exist in no surveyed harness"*, and that C-11 *"does not
block L5 and it is not due until Phase 2."* Gate 0, the plan score, L2, Gate 1, Gate 1S, L3 and
Gates 2–5 are ours under every outcome. **One type was the whole seam** — settled as **D-077**.

**Three defects found while settling it, none by a check** — the same way §5 of the handoff describes
finding the previous three:

1. **Gate 2's fake provider could not run the feature.** It listed MP4s, `WitnessObservation`s and
   receipts, and **not structured text responses** — yet L1 needs two storyboards before Gate 0 has
   anything to filter, and D-064's plan score needs the reconciler's answers. Hidden by the phrase
   *"no provider calls that cost money"*, which is true of an M3 call and irrelevant, because the
   binding constraint is the **key**, not the price. Fixed here; the gate now says **none at all**.
2. **Gate 3's `planReel` returned one manifest**, contradicting **D-061** outright. Corrected to two.
   **The exact shape is deliberately left open** — pair, array, or a `PlanFork` carrying the axis is
   slice 5's decision with the owner, not this session's.
3. **Structured calls had no receipt.** $0 is a cost, not an absence; a run that made four plan calls
   must say so. Slice 3 now requires it.

Gates remain **written and unapproved**. Nothing here approves them.

**Superseded within the same day.** The adversarial review below returned **CHANGES REQUIRED on all
four gates** and flipped this feature to `blocked-on-human`. It found that **D-077 — written in this
same session — contradicts D-006**, which had declared a `LanguageModelPort` for *text and vision*
nine days earlier, and that the fake provider **still** could not run the feature, for the same
reason the structured-call gap existed: capabilities enumerated from remembered stages rather than
from every call site that reads a credential. See **Q17**.
