---
status: current
authority: plan
---

# reel-engine — a brief becomes a plan and approved still pictures, for $0

Status: blocked-on-human
Decisions: D-001, D-002, D-005, D-006, D-007, D-014, D-015, D-023…D-035, D-041…D-050, D-060…D-073, D-077, D-078, D-080…D-092 (scope: D-060, D-080, D-088, D-089)
Gates: product CHANGES REQUIRED 2026-09-14 (4th review) · architecture CHANGES REQUIRED 2026-09-14 (4th review) · program-design CHANGES REQUIRED 2026-09-14 (4th review) · slices CHANGES REQUIRED 2026-09-14 (4th review)

> The design is finished — `docs/founding/reel-creation-engine/` specifies L0→L6 and
> `steering/DECISIONS.md` binds it. **Nothing of it exists as code.**
>
> **Cut in two on 2026-09-12 by D-080.** This feature now stops at the approved still pictures.
> Everything after them — the clips, their gates, the narration audio, the assembly — is
> **`reel-render`**, a separate feature with its own gates. The split happened because a reviewer
> found that only the last of eleven slices proved anything, and because the design already refuses
> to make clips from unchecked stills (I-10).
>
> What is left here runs **against a fake provider**, so every stage and every gate in this half is
> executed before one cent is spent.
>
> **The code is built in a different repository** (**D-088**), and **this feature file moves there
> too — this repository stops tracking it** (**D-089**). Nothing about that loosens ritual 6 or the
> adversarial review. Three consequences this document must carry rather than imply: `pnpm journey`
> will not run here, so the Evidence section below is machinery that moves with the file; check 28's
> `QUESTIONS.md` is in *this* repository while its test is in the other; and **Q18's one open point**
> was how the engine repository reads `DECISIONS.md`, which does **not** move — answered by **D-090**:
> a submodule at `steering-ref/`, pinned to a commit, with a staleness check that runs **both ways**,
> because this repository was found eleven commits ahead of its remote and a pin can only read what
> the remote has. **Q18 is closed**, so no open question blocks these gates.
>
> **The paid path is a separate, later feature.** It is gated on Q9 and on this one's proof.
> Scope note: the owner scoped this repo's current work to the reel creation engine, its pipeline
> and its SDK on 2026-09-12 — see D-060, which narrows D-017's ordering to allow it.

## Gate 1 — Product (no technical language)

**The problem, in the owner's words.** "I have decided everything about how a reel gets made and
none of it runs. I cannot tell whether the rules I wrote are rules a machine can actually follow,
and the only way I have been offered to find out is to start paying for clips."

**The visible outcome.** The owner asks for a reel about something. A little later there are two
things. First, a plan: what the reel will say, cut into the pieces that become one shot each, with a
note on each piece saying what the picture has to show and what it must never show. Second, one
approved picture for every shot.

Beside them is a plain record of how they were chosen — what each shot was meant to show, which
checks it passed, which it failed, what happened next, and what it cost. **It cost nothing: nothing
here reaches out of this machine and nothing here reads a secret.** The pictures are stand-ins.
What is being tested is not the pictures. It is whether the rules can be followed.

**A picture is "approved" when it has been looked at and judged to show what its shot was meant to
show, and nothing it was told not to show.** What happens when one fails depends on which picture
it is:

- **The main picture** — the one the whole reel is built around — is tried twice at once. If both
  fail, it gets one more try that is told exactly why the first two failed. **Only if that fails too
  does the reel stop**, before any other picture is made.
- **Any other picture** that does not match the rest is tried once more if there is room left in the
  reel's allowance. If there is not, **the reel carries on** and that shot is written down as made
  worse, with the reason. It is never dropped, and the reel does not fail because of it.

**There is no video at the end of this, on purpose.** Turning approved pictures into something you
can watch is the next piece of work, not this one.

And when a reel cannot be made, the owner is told **which rule stopped it and at which step**, before
anything further is attempted.

**Surfaces.** None. Nothing to look at and nothing to click. The player is separate and is not part
of this.

**The one measure allowed.** Whether a reel that should pass passes, and a reel that should fail
fails **at the step the design says it should fail at** — the cheap one, before the expensive ones.
Never watch time, never anything about the owner.

**What must NOT happen.** Nothing may be quietly made worse. If a picture was accepted at second
best, or the reel went ahead with something missing, the record says so in plain words, and the owner
can afterwards ask for every reel that had one. Something made worse and not written down did not
happen — it was a lie.

And nothing may quietly cost money. This is not a promise about care, and it is **not** the claim
that the paying part does not exist — it does, in the same place as the stand-in, and a setting
chooses between them. The claim that holds is narrower and checkable: **a run of this work reaches
nothing outside the machine and reads no secret**, and it is proved by running the whole thing with
every secret removed.

## Gate 2 — Architecture

**Modules touched, and the boundary that decides which.**

| Package | Owns | May not |
|---|---|---|
| `packages/contracts` | every schema — the script handover, the style contract, the two plans, `WitnessObservation`, verdict, receipts, job payloads, `LanguageModelPort` | import anything internal; it is the shared leaf |
| `packages/pipeline` | **the stages and the gates as pure functions** — the splitter, the epistemic layer, L1, L2, and **Gates 0, 1 and 1S** | import `apps/*`, `domain`, or any provider |
| `packages/providers` | the image adapter, the model adapter, and the **stand-in provider** | import `domain`; adapters return typed results and write no durable state |
| `packages/domain` | tables, migrations, the job queue, the budget ledger | — |
| `apps/worker` | the runner: claims a job, calls stages in order, persists what they return, enforces the budget | — |
| `apps/api` | submitting a reel and reading its record | import `providers` — a slow provider must degrade a job, not a request |

**Everything after the approved pictures — the clips, Gates 2 to 8, the narration audio, the
assembly — belongs to `reel-render`** (D-080) and is not built here.

**Why the pipeline is pure.** A stage takes its inputs and returns a record; the worker decides what
is written. That is what makes every gate runnable in a test with no server and no database, which is
the only way the failure ladders get exercised at all.

**The boundary rules this argument rests on live in the engine repository, and they already run.**
Checked by reading and running them on 2026-09-14, not recalled:

- The engine repository's `pnpm drift` **is** dependency-cruiser. `scripts/drift.mjs` there loads
  `.dependency-cruiser.cjs`, the tool is an installed dependency, and the config holds **fifteen**
  rules — among them **`pipeline-no-domain`**, **`pipeline-no-providers`**, `pipeline-no-io`,
  `contracts-are-a-leaf`, `no-reaching-into-internals`, `no-circular`, and the four below that this
  feature's decisions need.
- **`pnpm drift:prove`** builds a deliberate violation of every rule in a temporary folder and **fails
  if any rule stays silent**; `--audit` fails once a package has source and a folder a rule names is
  still missing, which is what a rename looks like. Run today it reports *"no source files yet"* —
  correct, since no engine code exists. Q18's closed answer recorded this rewrite; an earlier version
  of this paragraph ignored it and proposed a second checker.
- **This repository's** `drift.mjs` matches import **strings** and walks `ROOT/<from>`, returning
  `[]` silently for a missing folder, and its `depcruise` is not installed. Both are facts about
  *this* repository only. The engine's boundaries are not checked here and are not meant to be
  (D-088, D-089).

**The rules this feature depends on, by name, as they exist in the engine repository's config:**

| Rule | Decision | What it forbids |
|---|---|---|
| `pipeline-no-domain` | Gate 2's purity argument | any stage reaching the database |
| `pipeline-no-providers` | D-084 | any stage reaching a provider or model client |
| `plan-no-epistemic` | D-085 | `plan/` or `cinematic/` importing `epistemic/` — the backstop to the type |
| `split-no-cinematic` | **D-073** | `split/` importing any path containing `cinematic` |
| `split-imported-only-by-plan` | **D-073** | anything but `plan/` or `split/` importing the splitter |
| `split-entered-through-its-index` | **D-073** | reaching past `split/index.ts` |

**D-073's `Confirmed-by` asks for *"a `pnpm drift` edge"*, and that is literally what these are** —
no mechanism was swapped and no superseding decision is needed. The third review read an earlier
version of this gate that *described* a swap; the description was wrong, not the decision.

**One condition makes `split-no-cinematic` bite, and Gate 3 meets it.** The rule matches by **path**,
so it can only forbid a cinematic *type* if cinematic types live in a file whose path contains
`cinematic`. Gate 3 therefore puts the plan and keyframe shapes in
`packages/contracts/src/cinematic.ts`, apart from the script handover — otherwise a rule blocking one
would block the other, and the splitter legitimately needs the script.

**What the script hands over, and how the planning code is kept off the truth fields.**
`reel-script` (D-066) produces the script — prose, claim references, sources, truth state — plus the
style contract (D-069). **The whole script crosses** (D-067). The **epistemic layer lives here**: it
works out from the script, by code, what each shot must show, and unions the standing depiction
policy with the reel's own additions (D-068).

The planning and cinematic code receives **a narrowed view of the script with the epistemic fields
absent** (**D-085**), so reading or writing one is a compile error. This replaces the `drift` rule
D-034 asked for, which could never have been built: `drift` matches a directory against an import
specifier prefix, D-067 put both layers in one package so their imports of each other are relative,
and *"or **write** the fields"* was never an import question at all.

This feature runs on **fixture scripts** until `reel-script` exists, so its journey needs no search
provider and no network.

**The splitter is a module here, not a feature** (**D-073**). It cuts the script's prose into
narration units at a **target count the planner asks for**, never splitting a sentence. It has to be
here: D-020 forbids proving one feature with another's journey, so a separate splitter feature would
leave this one stubbing the thing that decides where shots begin. **D-062's `shotCount` axis depends
on it** — the same words cut into four units and into six is what two plans differ on.

**The plan layer forks and closes.** L1 produces **two** plans (D-061) differing on one declared axis
from a closed list (D-062). **Gate 0** filters them by counting — deterministic, **no model call**
(D-063). A plan score ranks what survives, its model questions being Gate 7's own, asked
independently by the reconciler (D-064). The loser is recorded and **never promoted** (D-065).
**I-20** is the shape: fork where it is free, converge before it is not.

**Prompt composition and the refusing validator.** The image compiler is built here and applies the
style contract to every outgoing prompt (D-069). The **validator at the provider boundary** (D-071,
I-19) is built here because every call passes it; **its video rules — the negative audio block and
`aspect_ratio: 9:16` — are exercised in `reel-render`**, where the video calls are.

**One port for model calls, and D-006 named it nine days before this gate was written** (**D-084**,
superseding D-077 on this point). The port is **`LanguageModelPort`**. `StructuredCall` is the
**shape of one call on it** — prompt, schema, **role** and, where the call is about a picture, the
**images** in; the parsed value out — not a port of its own. **D-006 is *"All text and vision
through one `LanguageModelPort`"***, and routes the Visual Witness, the Encounter Reconciler and the
keyframe judge to `MiniMax-M3`, *"the only vision model"*. A port with no image input could serve
none of the calls that look at a picture — the third review caught exactly that. **The witness gets
its own call on the same port, `observe`, which takes an image and nothing a caller can write text
into** — see Gate 3. The port carries what D-006 and D-005 put there: the **model id in every
receipt**, and a **`model_receipt` row per call**. Stages take the port as an argument: **no stage builds a model
client and no stage names a provider.**

**The wire is not open and never was.** D-005 (2026-09-03, unsuperseded) is *"Vercel AI SDK v7 is the
language-model layer; the job table is the harness"*, naming `generateText` + `Output.object(schema)`
for the shot list, script, judge verdict and reconciliation — these exact call sites. **C-11 is about
Phase 2's interactive shell and does not reopen it.**

**Job kinds.** A reel is a **chain** of rows sharing one `correlation_id`, not one row (**D-081**),
and the $3.00 cap is the **sum of `cost_cents` over that group**. **`reel.plan` runs first and is
free** (**D-083**); the next row is created only if its estimate is admitted, which is what D-063's
*"creates no job row"* always required. The kinds here are **`reel.plan`** and **`reel.keyframes`**.

**Superseded, kept because it is what the review caught.** This gate said one job kind,
`reel.generate`, on the grounds that splitting *"would put the per-reel cap (I-1) across job
boundaries where nothing can enforce it"*. D-081 shows that argument was wrong: `correlation_id` is
what makes a group of rows one reel, and summing a column over a group is the same check with a
`GROUP BY`. D-002's own `Confirmed-by` had named a chain all along.

**Tables added.** `reel`, `shot`, `keyframe`, `narration_unit`, `verdict`, `storyboard` (two rows per
reel, one marked selected — D-061, D-065), `generation_receipt`, **`model_receipt`** (D-005 — one row
per model call, carrying the model id and the role), `style_contract` (versioned, per world — D-069;
authored by `reel-script`, read here), `depiction_policy` (versioned — D-068), and `degradation`,
which is its own table rather than a column because I-4 requires it **queryable** — "every reel that
was made worse" must be a query, not a scan of JSON.

`take` and `render_manifest` are **`reel-render`'s** and are not created here.

**Provider calls.** **Nothing leaves this machine and nothing reads a credential.** That is the
precise claim, and it is not the same as "no calls": the boundary validator's whole job is to
**refuse** a malformed call, and the stand-in is itself a provider, so calls are made and answered
locally. What does not happen is a network request or a key read.

`packages/providers` gains a **stand-in provider** selected by configuration, which:

- **writes real picture files** (**D-087**) under the configured artifact path (**D-086**), generated
  when it runs rather than committed, because a stored path means nothing if no file is at the end of
  it — and paths are this half's whole output to the next feature;
- **answers every `StructuredCall`** with a scripted object matching the schema it was asked for, so
  L1 can produce two plans, Gate 0 can have something to filter, and D-064's reconciler can answer —
  all with no credential;
- returns **scripted `WitnessObservation` objects**, so a journey can drive Gate 1 to accept, to fail
  on a veto, or to fail best-of-2 twice (D-047), on purpose;
- records a receipt for **everything, including the free calls** — `costUsd: 0` and a `fake: true`
  flag that **cannot be absent**. A receipt with neither a real request id nor the flag fails
  validation, so a stand-in run can never later be mistaken for a paid one. **$0 is a cost, not an
  absence**: a run that made four plan calls must say so.

**A rule learned twice in one day, written down so it is not learned a third time.** Both times this
gate's stand-in was found unable to run the feature, the cause was the same: **its capabilities were
enumerated from the stages someone remembered, not from every call site that reads a credential.**
The list above is derived the second way.

**Env keys.** None read — not for pictures, not for the language model. A journey run with **every
key unset** must pass, and that assertion is what makes an omission here a defect rather than a
preference.

**Where files go.** One configured path (**D-086**), defaulting to a folder inside the working
repository that git ignores. `CLAUDE.md`'s `/Volumes/Mrigesh SSD/knowscroll-media/` is one value that
setting can take, not the only one — it is a macOS path and the work is happening on Windows.

**Expected runtime path.**

```mermaid
sequenceDiagram
  Owner->>API: POST /reels {brief}
  API->>Domain: enqueue reel.plan  (free, D-083)
  Worker->>Domain: claim reel.plan
  Worker->>Pipeline: split script into narration units (D-073)
  Worker->>Pipeline: epistemic layer → mustShow / mustNotShow (D-067, D-068)
  Worker->>Pipeline: L1 → TWO plans on a declared axis (D-061, D-062)
  Worker->>Pipeline: Gate 0 — counting only, no model call (D-063)
  Worker->>Pipeline: plan score, reconciler role (D-064)
  Worker->>Domain: admit(generation, estimate, now)  (I-1, D-082)
  Worker->>Domain: enqueue reel.keyframes ONLY if admitted (D-083)
  Worker->>Domain: claim reel.keyframes
  Worker->>Pipeline: L2 keyframes → Gate 1 (4 steps) → Gate 1S
  Worker->>Domain: persist plans, keyframes, verdicts, receipts, degradations
  Worker-->>Owner: plan + approved pictures, or the rule and the step that stopped it
```

## Gate 3 — Program design

**File locations and why.**

- `packages/contracts/src/script.ts` — the script handover (D-067) and `NarrationUnit`. What the
  splitter needs, and **nothing cinematic**.
- `packages/contracts/src/cinematic.ts` — `KeyframeManifest`, `PlanFork`, `PlanVaryOn`, and the style
  contract (D-069). **Its own file, and named so, because `split-no-cinematic` matches by path**: a
  cinematic type sharing a file with the script handover could not be forbidden to the splitter
  without forbidding the script too (D-073).
- `packages/contracts/src/reel.ts` — `WitnessObservation` (D-041) and `Verdict`. In contracts because
  the API produces a job payload, the worker persists the records and the pipeline returns them;
  contracts is the only package all three import.
- `packages/contracts/src/model.ts` — **`LanguageModelPort`** (D-006) with two call shapes on it:
  `structured`, which may carry images (**D-084**), and **`observe`, the blind witness** (D-042,
  I-8) — plus the `ModelReceipt` record D-005 requires. Names no provider and imports no client.
- `packages/contracts/src/script-view.ts` — **the narrowed script view** (**D-085**): the same script
  type minus the epistemic fields. Its own file so that the full type can be kept out of the planning
  module's imports entirely.
- `packages/pipeline/src/split/` — **the splitter** (**D-073**), with its own contract. Separate
  directory because D-073 requires it decoupled from the cinematic types without being a feature.
- `packages/pipeline/src/epistemic/` — computes `mustShow` from the script by code and unions
  `mustNotShow` (D-067, D-068). **The only module that imports the full script type.**
- `packages/pipeline/src/plan/` — L1 and the plan score. Imports `script-view.ts`, never the full
  script. This is the pairing D-085 enforces.
- `packages/pipeline/src/gates/gate0.ts` — counting only. **No provider and no model client is
  reachable from it** (D-063).
- `packages/pipeline/src/gates/` — one file per gate, and **`GATE_ORDER` is a literal list**, not
  control flow, because I-7 makes the ordering a correctness rule and a rule spread across `if`
  statements cannot be asserted.
- `packages/pipeline/src/stages/keyframes.ts` — L2.
- `packages/pipeline/src/prompt/image.ts` — the image compiler, applying the style contract (D-069).
- `packages/pipeline/src/prompt/validate.ts` — the refusing boundary validator (D-071, I-19).
- `packages/pipeline/src/rank.ts` — subject ranking (D-029) and `varyOn` (D-032). Separate file with
  **no model call reachable from it**, because D-034's determinism test has to point at something.
- `packages/providers/src/fake/*.ts` — the stand-in: picture files, scripted structured answers,
  scripted witness observations, receipts.
- `packages/domain/src/budget.ts` — admission, called **before** each enqueue in the chain.
- `apps/worker/src/reel.ts` — the runner. The only place that knows both a stage and a table.

**Signatures.**

```ts
// packages/contracts/src/model.ts — ONE port, text AND vision (D-006), D-084.
// The witness is deliberately NOT a ModelRole: it has its own call with no text input.
export type ModelRole = 'planner' | 'reconciler' | 'keyframeJudge';  // no splitter: D-073 is code
export interface ImageRef { path: string }   // under the configured artifact root, D-086
export interface LanguageModelPort {
  structured<T>(p: {
    prompt: string; schema: z.ZodType<T>; role: ModelRole; images?: readonly ImageRef[];
  }): Promise<{ value: T; receipt: ModelReceipt }>;   // model id + usage, D-006 + D-005

  // The blind witness (D-042, I-8). No prompt, no schema, no free text of any kind: the
  // question list and the WitnessObservation schema are fixed inside the adapter, so a
  // manifest has nowhere to be written into. That is what "enforced at the port" means.
  observe(p: { image: ImageRef }): Promise<{ value: WitnessObservation; receipt: ModelReceipt }>;
}

// packages/contracts/src/cinematic.ts — the path contains 'cinematic' on purpose (split-no-cinematic)
export type PlanVaryOn = 'shotCount' | 'order' | 'canonicalSubject' | 'angle';  // closed, D-062
export const DEFAULT_PLAN_VARY_ON: PlanVaryOn = 'shotCount';   // O-21, the owner's choice, D-092
export interface PlanFork { axis: PlanVaryOn; a: KeyframeManifest; b: KeyframeManifest }  // D-078

// packages/contracts/src/script-view.ts — D-085
export type ScriptView = Omit<Script, 'mustShow' | 'mustNotShow' | 'claimRefs' | 'truthState'>;

// packages/pipeline/src/split/index.ts — D-073
export function split(prose: string, targetUnits: number): NarrationUnit[];  // never splits a sentence

// packages/pipeline/src/plan/index.ts — D-061, D-062, D-078. Takes the NARROWED view.
export function planReel(brief: Brief, script: ScriptView, model: LanguageModelPort): Promise<PlanFork>;

// packages/pipeline/src/gates/index.ts — I-7, D-063
export const GATE_ORDER = ['0', '1', '1S'] as const;   // literal data, asserted as data
export function runGates(order: typeof GATE_ORDER, input: GateInput): Promise<Verdict[]>;

// packages/pipeline/src/rank.ts
export function rankSubjects(m: KeyframeManifest): RankedSubject[];  // no model, deterministic

// packages/domain/src/budget.ts — I-1, D-082
export type Pot = 'generation' | 'research';
export function admit(pot: Pot, estimateUsd: number, now: Date): AdmitResult;
```

**Journey test names, written before the code.** One journey, `reel-engine`, per D-020 — but **each
check is owned by the slice that produces it** (Gate 4), so no slice ships unproven. **Checks 34 to
50 were added after the second review found eleven ratified `Confirmed-by` clauses with no home in
either feature** — including D-064's zero-survivor path, which appeared in no slice and no check at
all.

1. `a brief becomes a plan and one approved picture per shot, and the ledger totals $0`
2. `every verdict carries coverage` — I-6.
3. `GATE_ORDER equals ['0','1','1S']` — asserted against the literal, not inferred from a run (I-7,
   D-063).
4. `ranking is deterministic and no model is reachable from it` — same input ranks identically
   twice; the module's import graph contains no provider.
5. `the claim-derived mustShow regenerates identically from the same script` — D-034.
6. `mustNotShow is the standing policy unioned with the reel's own additions` — D-068.
7. `a file in the plan module that reads an epistemic field fails to compile` — D-085.
8. `no StructuredCall type is exported as a standalone port` — D-084; it exists only inside
   `LanguageModelPort`.
9. `no file under packages/pipeline/src imports a provider, a model client or the domain` — D-084;
   enforced by `pipeline-no-providers` and `pipeline-no-domain` in the engine repository, and proved
   by `pnpm drift:prove` making each of them fire.
10. `every structured call writes a model_receipt carrying a model id and a role` — D-006, D-005.
11. `the plan score's call uses the reconciler role and never witness` — D-064.
12. `exactly two plans exist and exactly one is selected` — D-061.
13. `no receipt of any kind references the unselected plan` — I-20.
14. `the two plans carry identical epistemic criteria` — D-062.
15. `Gate 0 imports no provider and no model client` — D-063, a grep over live source.
16. `each of Gate 0's four reject conditions rejects a plan built to fail exactly that one` — D-063.
17. `the splitter never splits a sentence` — D-073, run over a fixture with abbreviations and quoted
    speech.
18. `the same prose split to 4 units and to 6 yields 4 and 6` — D-073, and it is what makes D-062's
    axis possible.
19. `a plan that weakens an epistemic criterion is rejected before any call` — D-034.
20. `a keyframe of the wrong subject dies at Gate 1` — D-042, and **no clip is ever requested**
    (I-10).
21. `zero survivors costs one repair call and then fails the reel` — D-047; the ledger shows three
    image calls and nothing else.
22. `a Gate 1S failure takes one informed repair image call when a reserve slot is free, and the reel
    does not fail` — **D-050 steps 1 and 3, quoted: "The reel does not fail, and the shot is never
    cut."** The second review found this check previously said the opposite. **Step 2 — discarding
    the frame and falling back to `text-to-video` — is `reel-render`'s**, because it is a clip call;
    **step 1's repair is an image call and is this feature's.**
23. `the image compiler puts the style contract in every outgoing prompt` — D-069.
24. `the validator refuses a malformed call rather than flagging it` — D-071, I-19.
25. `total image calls never exceed Config A's ceiling of 6` — D-061.
26. `a reel's rows share one correlation_id and the cap reads SUM(cost_cents) over that group` —
    D-081.
27. `a reel whose plans both breach $3.00 leaves one reel.plan row and no keyframes row` — D-083,
    D-063, and the estimate is computed **from the winning plan, never from the brief**, which is the
    alternative D-083 rejects by name.
28. `a refused reel writes a question to QUESTIONS.md` — D-014, I-1. **Which repository's
    `QUESTIONS.md` is Q18's open point**; until it is answered this check asserts the write happens,
    not where it lands.
29. `every keyframe exists on disk under the configured root and is a readable image` — D-086, D-087.
30. `no image file is tracked by git` — D-087.
31. `the journey passes with the artifact path unset and again with it pointed elsewhere` — D-086.
32. `no schema type or field is named beat or beats` — D-070, a grep over live source and schemas.
33. `the run passes with every provider key unset` — the whole point.
34. `the same brief and the same axis produce the same two plans twice` — D-062's temperature-0
    replay.
35. `the plan score contains no term capable of returning a rejecting value` — D-064, I-16.
36. `the same two plans score identically twice` — D-064's replay test.
37. `the plan score is never given the two plans in one request` — D-064.
38. `zero Gate 0 survivors costs one informed repair call and then the reel fails` — D-064, D-047's
    ladder unchanged in shape. **Absent from the previous list entirely.**
39. `every claimRef in the prose appears in exactly one unit` — D-073.
40. `the same prose and the same target produce the same units twice` — D-073's determinism test.
41. `the two plans of one reel carry identical prose and may carry different unit counts` — D-073.
42. `a narration unit referenced by two shots fails validation` — D-057's guard, named by D-070.
43. `a Phase 1 style contract carrying image references fails validation` — D-069.
44. `two reels in one world planned against one contract version record the same contract id` —
    D-069.
45. `removing an entry from the standing policy does not retroactively change an already-planned
    reel's recorded criteria` — D-068, and the reason the table is versioned.
46. `a plan whose mustNotShow is smaller than the union is rejected before any paid call` — D-068.
47. `no Phase 1 reel plans more than 4 image calls` — D-027; a plan of 5 or 6 means subject-keying or
    the config has drifted. Check 25's ceiling of 6 is the *receipt* limit, not the *plan* limit.
48. `the witness call's inputs contain no manifest field, enforced at the port` — D-042, I-8. Proved
    by the type, not a grep: `observe` accepts exactly `{ image }`, so passing it a manifest, a prompt
    or a criterion **fails to compile**, and a test asserts that such a call is a type error. An
    earlier version of this check described typed fields while the only call on the port took
    `prompt: string` — a free-text field a manifest could be pasted into.
49. `Gate 1S's suspicion check excludes FLF2V pairs` — D-049, and T-2 warns about its behaviour.
50. `no embedding score alone produces a fail` — D-049, I-16.

**The three least confident decisions.**

1. **The splitter as a module rather than its own feature.** D-073 settled it, and the discomfort is
   real: the splitter decides where shots begin, which is close to a product decision, and it has no
   journey of its own. **Named seam if it proves too big:** it already has its own directory and its
   own contract, so promoting it later costs a file move, not a rewrite.
2. **The stand-in writing real picture files rather than holding objects in memory.** It makes the
   journey touch the filesystem, which is slower and one more thing to go wrong. Chosen because paths
   are this half's entire output to `reel-render`, and a path to nothing would let every path bug
   through for the next feature to inherit. **This argument was re-made from scratch** — the previous
   one was about video containers and left with the video (D-080, D-087).
3. **Two job kinds rather than three.** `reel.plan` and `reel.keyframes`, with the splitter and the
   epistemic layer inside the plan job. A third job for the script preparation would give finer
   restart granularity. Not taken because both are free and fast, and a job boundary between them
   would separate the script from the plan derived from it for no gain. Recorded because
   `reel-render` will add its own kinds and may want the symmetry.

## Gate 4 — Slices

**Every slice carries its own checks, and every check is produced by the slice it is assigned to.**
The first review found all checks sitting in the last slice. The second found three assigned to
slices that could not produce them — **Slice 2 was given checks 26 and 27, which need plans that do
not exist until Slice 6**, and Slice 6 depended on `rank.ts` whose proof sat in Slice 8. Both are
corrected below. The check numbers refer to Gate 3's list.

- [ ] **Slice 1 — the shapes, and the refusals they enforce.** Every type in `packages/contracts`:
      the script handover (D-067), `ScriptView` (D-085), and in `cinematic.ts` the style contract
      (D-069) and `PlanFork` with **D-062's ratified axis enum** (D-061, D-062, D-078);
      `LanguageModelPort` with its `structured` and `observe` calls and `ModelReceipt` (D-006, D-005,
      D-042, D-084); `Pot` (D-082). Plus the migrations,
      `reel.plan` and `reel.keyframes` registered, and the `degradation` table, which is a table
      because I-4 requires it queryable.
      **Proves: 8, 32, 42, 43** — two greps and **two schema refusals**, which is what stops this
      being a layer: a narration unit referenced by two shots and a style contract carrying image
      references must both fail validation here, before anything consumes them.

- [ ] **Slice 2 — tracer bullet.** Submit a brief; the worker claims a `reel.plan` row and writes an
      empty plan record; admission refuses a reel **before any row exists** when the brief alone is
      already over the daily or seed ceiling.
      **Proves: 28.** Checks 26 and 27 moved to Slice 6 — they need a chain and a winning plan, and
      estimating from the brief is what D-083 rejects by name.

- [ ] **Slice 3 — the stand-in provider.** Real picture files under the configured root, scripted
      structured answers, scripted witness observations, receipts that cannot omit `fake` — including
      receipts for the free calls.
      **Proves: 10, 29, 30, 31, 33.**

- [ ] **Slice 4 — the splitter** (D-073). Prose to narration units at a target count, never splitting
      a sentence, deterministically.
      **Proves: 17, 18, 39, 40.**

- [ ] **Slice 5 — the epistemic layer and the narrowed view** (D-067, D-068, D-085). `mustShow`
      computed by code; `mustNotShow` as the standing policy unioned with the reel's own, against a
      recorded policy version; and the planning module compiling only against `ScriptView`.
      **Proves: 5, 6, 7, 45, 46.**

- [ ] **Slice 6 — the plan forks and closes.** Two plans on D-062's declared axis at temperature 0
      (D-061, D-062); **Gate 0**, counting only, four reject conditions (D-063); the plan score with
      the reconciler role, no rejecting term, each plan asked independently (D-064); the loser
      recorded and never promoted (D-065); the zero-survivor ladder (D-064, D-047); subject ranking,
      because Gate 0's fourth condition estimates cost from it (D-029, D-063).
      **Proves: 3, 4, 11, 12, 13, 14, 15, 16, 19, 26, 27, 34, 35, 36, 37, 38, 41, 44, 47.**

- [ ] **Slice 7 — prompts and the refusal.** The image compiler applying the style contract (D-069)
      and the provider-call validator that refuses rather than flags (D-071, I-19). **Module
      boundaries are not this slice's work** — they are already rules in the engine repository, and
      this slice only has to keep `pnpm drift` and `pnpm drift:prove` green with real source.
      **Proves: 9, 23, 24.**

- [ ] **Slice 8 — pictures and their gates.** L2, Gate 1's four steps with the witness called through
      `observe`, which takes only an image (D-042, I-8), Gate 1S including its FLF2V exclusion
      (D-049), best-of-2 and the score, the zero-survivor ladder and D-050's repair call.
      **Proves: 2, 20, 21, 22, 25, 48, 49, 50.**

- [ ] **Slice 9 — the journey, end to end.** Every check above in one run, with every provider key
      unset.
      **Proves: 1, and re-runs all of them together.**


**Moved to `reel-render` by D-080.** What used to be slices 8, 9 and 10 — L3 and Gates 2 to 5, the
take ladder and the still-hold, the narration audio and captions, and the one-pass assembly with
Gates 7 and 8 — are that feature's, and are not built here.
## Outcome

- [ ] A brief becomes a plan and one approved picture per shot, against the fake provider, and the
      ledger says $0.00
- [ ] Every verdict carries coverage, and every degradation is queryable in words
- [ ] Each failure ladder in this half lands at the step the design names, and the receipts prove
      nothing downstream was attempted — in particular **no clip was ever asked for** (I-10)
- [ ] The run passes on a machine with no provider credentials at all — **including no language
      model key** — through the one port D-084 settled
- [ ] Every slice carries its own checks; none waits for the last one
- [ ] No video file is produced, and no slice here tries to make one (D-080)

## Evidence (newest first; appended by `pnpm journey`, never typed by hand)

## Divergence (the first broken boundary, or "none")
none

## Pending human decisions

**None blocking the gates.** Every decision this feature needs is made — D-077 through D-092 closed
the last of them, and **Q17 is answered**.

**Q18 is closed.** D-089 settled that this repository stops tracking these features, and **D-090**
settled how the engine repository reads the decisions: a git submodule, read-only, pinned to a
commit. No open question blocks these gates.

**Not blocking.** **Q9** (the real fal video rate) gates the *paid* feature that follows this one.
**O-20 / M-8** left with `reel-render` — expansion mode is a setting on the video call. **M-2 and
M-7 also left with it**: M-2 is fal concurrency and M-7 is what H3 returns, both video questions,
and the second review caught this paragraph still claiming them. What this feature genuinely makes
reachable is **M-1** (gate pass rate) and **O-4** (which image model), since both need the stand-in
path running and one provider setting changed. **O-21 — which axis is the default — is answered:
`shotCount`, by the owner, 2026-09-14 (D-092).** Provisional until M-1 measures pass rates, and
recorded in `DECISIONS.md` rather than in the design documents, because D-091 hash-checks those
against their copies in the engine repository and an edit there would break that check.


**Deferred to implementation by the owner, 2026-09-14 — known, recorded, deliberately not fixed in
these gates.** After the third review the owner chose to fix only the findings that block approval
and let the first slices with real code surface the rest, on the grounds that three rounds of prose
review had each introduced new defects while fixing old ones. These are **not regressions** and a
reviewer should not report them as such:

1. **Nine ratified `Confirmed-by` clauses without a numbered check** — D-078 (storyboard rows carry
   the axis `PlanFork` returned); D-062 (a pair with an absent or unknown axis fails validation);
   D-027 (a canonical failing best-of-2 still completes on a 5th call); D-049 (Gate 1S present in the
   receipts of every reel with a derived keyframe, none without); D-084 (no module **outside
   `packages/providers`** constructs a model client — check 9 covers only `packages/pipeline/src`);
   D-086 (the default folder is in `.gitignore`; no artifact path escapes the root); D-087 (the
   journey passes with no fixtures present); D-069 (the contract id in every reel record and prompt
   receipt); D-068 (the policy version recorded in the reel's record).
2. **I-15 is not cited** — Gate 1's verdict carrying its observation on *accept*, and the witness at
   temperature 0.
3. **Check 49 is narrower than D-049** — it says the suspicion check excludes FLF2V pairs; D-049 says
   the declared pair passes and is excluded from the drift comparison.
4. **`GATE_ORDER` across the seam** — this feature's list is `['0','1','1S']`; how I-7's single
   ordering holds once `reel-render` adds Gates 2–8 is unstated.
5. **Check 25 says "never exceed" 6 image calls; D-061 says "unchanged from" 6.**
6. **Checks 26 and 27 sit in Slice 6**, whose description names no admission step, estimate or
   enqueue.
7. **Check 13 sits in Slice 6**, before any image receipt exists to check.
8. **Slice 1 is still mostly a layer**, softened by two schema refusals but not a vertical cut.
9. **The two features' `Decisions:` fields still overlap** — D-014, D-015, D-023, D-050, D-071 and
   D-072 appear in both — while `reel-render.md` claims they are disjoint.
10. **Gate 1 says "It cost nothing" one paragraph before the qualification** that makes it precise.

**Also recorded for the first slice with source, from an audit of the engine repository on
2026-09-14:** no package has its own `test` script, and nothing asserts that removing one package
leaves the others' tests passing. The boundary rules make that true in principle; no test proves it.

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
