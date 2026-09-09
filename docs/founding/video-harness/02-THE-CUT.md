---
status: proposed
authority: architecture
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. Schema fields are proposals; names will change in implementation review.
---

# The Cut: the document an agent edits

A coding agent edits files. Cutroom's agent edits a **Cut**: an immutable, content-addressed JSON document that fully describes a video project at one point in time. Media never lives inside it; media is referenced by hash from a project-level asset store.

This document explains: what is in a Cut, how time is represented, what operations change it, how two versions are diffed, how a diff tells the renderer what to re-render, and how continuity between generated shots is represented.

## 1. Three stores, one document

```mermaid
flowchart LR
  subgraph Project["Project (durable, on disk: SQLite + blob store)"]
    A[(Assets<br/>content-addressed media + derived artifacts)]
    C[(Cut versions<br/>immutable JSON, lineage DAG, refs)]
    J[(Jobs, receipts, sessions, events, budget ledger)]
  end
  C -- "references by asset id" --> A
  J -- "produces takes, renders" --> A
  J -- "produces new versions via ops" --> C
```

| Store | Contents | Mutability |
|---|---|---|
| **Assets** | video, image, audio, subtitle, font blobs; probe metadata; provenance; derived artifacts (thumbnails, proxies, waveforms, transcripts, witness observations, extracted frames) | append-only; an asset id is a hash of its bytes |
| **Cut versions** | the JSON documents below; parents; refs (`main`, branch names, `head`) | append-only; a version id is a hash of its canonical JSON |
| **Runtime** | jobs, receipts, sessions, events, budget ledger, latency histograms | append-only event log plus mutable job rows |

A Cut is small (kilobytes). Diffing, viewing, and versioning it is cheap. That is the point.

## 2. The Cut schema (v1 proposal)

```jsonc
{
  "schema": "cutroom.cut/1",
  "id": "cut_9f3a…",                       // sha256 of canonical JSON (without id/parents/message)
  "parents": ["cut_7c1b…"],                 // lineage; [] for the root version
  "message": "replace sh_contrast with a closer take",
  "createdAt": "2026-09-09T10:41:02Z",
  "createdBy": { "kind": "session", "id": "ses_…", "step": 14 },   // or api | cli | workflow

  "settings": {
    "canvas": { "width": 768, "height": 1344, "fps": 24 },
    "audio":  { "sampleRate": 48000, "channels": 2 },
    "targetDuration": { "min": 15, "max": 30 },                    // seconds, optional
    "renderProfile": "reel-9x16-h264"                              // named encoder profile
  },

  "style": {                                                       // the project's style contract
    "id": "sty_2a…",
    "text": "quiet, precise, natural light, no on-screen text, handheld but stable",
    "palette": ["#0b1a24", "#f2e9d8"],
    "references": ["as_ref01", "as_ref02"],                       // image assets
    "negative": ["lens flare", "captions", "watermarks"]
  },

  "cast": {                                                        // the character / place bank; shots refer to entries by id
    "scribe": {
      "kind": "character",
      "description": "an elderly scribe, grey beard, brown wool robe",
      "references": ["as_scribe_front", "as_scribe_side"],         // multi-view identity images
      "voice": null,
      "handles": { "fal:minimax/h3-max": null, "kling": "element_…" }   // provider-side identity handles where a provider offers them
    },
    "desk": { "kind": "place", "description": "a wooden desk by a tall window", "references": ["as_desk_ref"] }
  },

  "shots": {
    "sh_intro": {
      "brief": {                                                   // the seven-field shot record the field converged on, plus acceptance fields
        "text": "A folded letter on a wooden desk, morning light, camera pushes in slowly.",
        "cast": [],                                                // cast ids present; identity references are resolved from the bank
        "action": "the letter lies still; dust drifts in the light",
        "background": "desk",                                      // a cast place id or free text
        "lighting": "morning, soft, from the window",
        "camera": "push in, small amplitude, slow",
        "duration": { "value": 120, "rate": 24 },                  // 5 s
        "dialogue": null,
        "mustShow": ["a folded letter", "a wooden desk"],
        "mustNotShow": ["faces", "readable text"],
        "textPolicy": "none",                                      // none | allowed | required
        "audioPolicy": { "speech": "forbid", "music": "forbid", "ambience": "allow" }
      },
      "references": ["as_keyframe_intro"],                          // images/videos the generator may condition on
      "anchorIn": null,                                            // continuity from a previous shot
      "anchorOut": "an_intro_out",                                 // continuity offered to the next shot
      "takes": [
        { "id": "tk_1", "asset": "as_v_11…", "job": "job_…", "verdict": { "outcome": "reject", "gate": "witness", "reason": "readable text on the letter" } },
        { "id": "tk_2", "asset": "as_v_12…", "job": "job_…", "verdict": { "outcome": "accept", "gates": ["technical", "witness", "brief"] } }
      ],
      "selectedTake": "tk_2",
      "status": "accepted"                                         // planned | generating | accepted | failed | suspect
    },
    "sh_contrast": { "brief": { "…": "…" }, "anchorIn": "an_mech_out", "takes": [], "selectedTake": null, "status": "planned" }
  },

  "anchors": {
    "an_intro_out": {
      "fromShot": "sh_intro",
      "fromTake": "tk_2",
      "frame": { "asset": "as_v_12…", "time": { "value": 116, "rate": 24 } },   // chosen handover frame, not blindly the last
      "frameAsset": "as_png_…",                                    // extracted PNG for image-to-video conditioning
      "identityRefs": ["as_keyframe_intro"],
      "cameraState": "static after push-in, subject centered, eye-level",
      "audioBoundary": { "ambience": "room tone, quiet", "cutAt": { "value": 120, "rate": 24 } },
      "providerTokens": { "luma": { "generationId": "…" }, "google:omni": { "previousInteractionId": "…" } }, // server-side handles where a provider offers them (Luma generation id, Veo video handle, Kling element id, Omni previous_interaction_id)
      "score": 0.91,
      "reasons": ["sharp", "no occlusion", "motion residual low", "identity sim 0.88"]
    }
  },

  "tracks": [
    {
      "id": "tr_v1", "kind": "video",
      "clips": [
        {
          "id": "cl_001",
          "source": { "kind": "shot", "shot": "sh_intro" },         // resolves to shots.sh_intro.selectedTake → asset
          "sourceRange": { "start": { "value": 0, "rate": 24 }, "duration": { "value": 120, "rate": 24 } },
          "timelineStart": { "value": 0, "rate": 24 },
          "speed": 1.0,
          "transform": null,
          "effects": [],
          "transitionOut": { "kind": "crossfade", "duration": { "value": 12, "rate": 24 } }
        },
        {
          "id": "cl_004",
          "source": { "kind": "asset", "asset": "as_stock7" },      // imported footage
          "sourceRange": { "start": { "value": 48, "rate": 24 }, "duration": { "value": 132, "rate": 24 } },
          "timelineStart": { "value": 372, "rate": 24 },
          "speed": 1.0,
          "transform": { "fit": "cover" },
          "effects": [{ "kind": "color", "params": { "saturation": 0.9 } }]
        }
      ]
    },
    {
      "id": "tr_nar", "kind": "audio", "role": "narration",
      "clips": [
        { "id": "cl_n1", "source": { "kind": "asset", "asset": "as_tts_…" },
          "sourceRange": { "start": { "value": 0, "rate": 48000 }, "duration": { "value": 998400, "rate": 48000 } },
          "timelineStart": { "value": 0, "rate": 48000 }, "gain": 0, "fadeIn": null, "fadeOut": { "value": 4800, "rate": 48000 } }
      ]
    },
    {
      "id": "tr_amb", "kind": "audio", "role": "ambience",
      "policy": { "duckUnder": "tr_nar", "duckDb": -12 },
      "clips": [ { "id": "cl_a1", "source": { "kind": "shot", "shot": "sh_intro", "stream": "audio" }, "…": "…" } ]
    },
    {
      "id": "tr_cap", "kind": "caption", "style": "cap_default",
      "clips": [
        { "id": "cl_c1", "timelineStart": { "value": 0, "rate": 24 }, "duration": { "value": 58, "rate": 24 },
          "text": "Rome could not price political risk.",
          "words": [ { "w": "Rome", "s": 0.00, "e": 0.31 }, { "w": "could", "s": 0.31, "e": 0.52 } ] }
      ]
    }
  ],

  "markers": [ { "id": "mk_1", "at": { "value": 240, "rate": 24 }, "label": "beat: mechanism" } ],

  "meta": {                                                        // opaque to Cutroom; owned by the consumer
    "knowscroll": { "capsuleHash": "…", "claimIds": ["…"], "truthState": "synthesis" }
  }
}
```

### 2.1 Why these parts exist

| Part | Why it is in the document |
|---|---|
| `settings` | the renderer and every generate call need canvas, fps and profile; putting them in the Cut makes a version self-describing |
| `style` | "make it more cinematic" changes one object; every shot brief inherits it; the witness can check adherence |
| `cast` | identity across non-adjacent shots only holds through reference images or provider-side identity handles (`research/03-*` §2.10); the bank is where they live, once, keyed by id |
| `shots` | the unit of generation. A clip on the timeline references a shot, and the shot owns its brief, references, anchors and **takes**. This is what makes "regenerate this shot" and "a better version of this shot" precise |
| `anchors` | continuity is application state, not model memory. An anchor is an explicit, inspectable handoff between shots |
| `tracks` / `clips` | the timeline. Borrowed from OpenTimelineIO's Track/Clip/Gap/Transition vocabulary so the model is familiar and exportable |
| `markers` | beats, notes, review pins; cheap and useful for the agent's plan |
| `meta` | the consumer's private data travels with the version and is hashed into its id, so a KnowScroll capsule change produces a different Cut version |

### 2.2 Time

Time is **rational**, OTIO-style: `{ value, rate }`. A video clip uses the canvas fps as its rate; an audio clip uses the sample rate. Conversions are exact; there are no floating-point drift bugs at 3 a.m. Two ranges exist per clip and must not be confused:

- **sourceRange**: which part of the asset is used (start + duration in the asset's own timebase);
- **timelineStart** (+ duration derived from sourceRange and speed): where it sits on the timeline.

A `gap` is represented by absence: a track's clips are sorted by `timelineStart` and may leave empty time. Overlaps within a video track are only legal inside a declared transition; layered overlays go on separate tracks in stacking order.

**Stored rational, shown in seconds.** Every agent surface in the survey (`research/02-*` §8.7) presents seconds to the model, and every one that stores floats eventually drifts at 29.97. Cutroom stores `{ value, rate }`, renders the Cut view in seconds with three decimals, and lets ops carry seconds; the validator snaps a video time to the nearest frame at the canvas fps and an audio time to the nearest sample, and records the snap in the op result so the model is never surprised by a 0.02 s shift.

### 2.3 What a clip can be

| `source.kind` | Meaning | Who creates it |
|---|---|---|
| `shot` | resolves at render time to the shot's selected take | generation |
| `asset` | an imported or previously generated asset | import, reuse |
| `title` | a rendered text card (no asset; the engine draws it) | edit-only |
| `still` | an image asset held for a duration, with optional Ken Burns | edit-only, cheap |
| `color` | a solid; used for pads and fades | edit-only |

The `shot` indirection is deliberate: choosing a different take changes **nothing** on the timeline except the resolved asset. The diff is tiny and the invalidation is exact.

## 3. Ops: the only way to change a Cut

An op is a typed, validated, serializable change. Ops are applied as a **batch** that yields one new version with one message. A failed validation rejects the whole batch. Ops are the vocabulary of the agent's edit tool, of the SDK, of the CLI, and of any future UI: **one command registry, several transports** (the rule Timeline Studio states verbatim and the survey found in every surviving agent editor, `research/02-*` §7.5).

The batch envelope:

```jsonc
{
  "baseVersion": "cut_7c1b…",          // optimistic concurrency: rejected if head moved
  "dryRun": false,                     // true → validate, diff, estimate; write nothing
  "message": "replace sh_contrast with a closer take",
  "ops": [
    { "id": "op_01J…", "type": "shot.update", "shot": "sh_contrast", "brief": { "…": "…" } },
    { "id": "op_01K…", "type": "clip.trim", "clip": "cl_002", "end": 10.4, "mode": "ripple" }
  ]
}
```

Op ids make a batch idempotent: re-sending the same envelope after a crash returns the version it already produced instead of applying twice. `dryRun` is how the agent asks "what would this do" before committing; the answer is the diff of §4.

### 3.1 The op set (v1)

| Family | Op | Preconditions | Effect |
|---|---|---|---|
| clip | `clip.insert { track, at | after, clip }` | position is free or `mode: ripple` | adds a clip; ripple shifts later clips |
| clip | `clip.remove { clip, mode: ripple | leaveGap }` | exists | removes; ripple closes the gap |
| clip | `clip.replace { clip, source }` | new source resolves | swaps source, keeps placement and effects |
| clip | `clip.trim { clip, start? , end?, mode: ripple | overwrite }` | within asset bounds | changes sourceRange and timeline placement |
| clip | `clip.split { clip, at }` | `at` inside clip | two clips, same source |
| clip | `clip.move { clip, to, mode }` | target legal | changes timelineStart (and track if given) |
| clip | `clip.retime { clip, speed | duration }` | speed > 0 | changes playback speed; audio pitch policy per track |
| clip | `clip.transform.set`, `clip.effect.add/remove` | valid params | visual transforms and effects |
| transition | `transition.set { clip, side: in | out, transition | null }` | neighbours overlap allowed | crossfade/dip/wipe with duration |
| caption | `caption.set { range, text, words? }`, `caption.clear { range }`, `caption.restyle { style }` | — | caption clips; words carry timestamps |
| audio | `audio.add { track, asset, at, gain }`, `audio.gain`, `audio.fade`, `audio.duck { track, under, db }` | — | audio placement and mix policy |
| shot | `shot.create { id, brief, references?, anchorIn? }` | id unique | a planned shot (no take yet) |
| shot | `shot.update { id, brief? , references?, anchorIn? }` | exists | changes intent; marks takes stale if the brief changed materially |
| shot | `shot.addTake { id, take }` | asset exists | records a generated candidate with its job and verdict |
| shot | `shot.selectTake { id, take | null }` | take exists | chooses what the timeline resolves to |
| shot | `shot.setAnchorOut { id, anchor }` | — | publishes continuity for successors |
| shot | `shot.markSuspect { id, reason }` | — | flags a dependent shot after an upstream change |
| track | `track.add`, `track.remove`, `track.reorder`, `track.policy.set` | — | tracks and mix policies |
| settings | `settings.set`, `style.set`, `meta.set` | — | project-wide values |

Every op has an **inverse** where one exists (`clip.remove` ↔ `clip.insert`), which gives undo without special machinery: revert = apply inverses, or simply check out the parent version.

### 3.2 Validation

A batch is validated before it produces a version:

1. schema validity (zod);
2. referential integrity: every asset id exists, every shot referenced by a clip exists, every anchor's `fromShot` exists;
3. track legality: no illegal overlaps, transitions only between adjacent clips, captions within the timeline;
4. duration constraints: if `targetDuration` is set, a warning (not an error) when violated;
5. **cost awareness**: the batch result reports `generationRequired` (shots with no accepted take) and the segment set it invalidates (see §5), so a caller can estimate before committing to a render.

### 3.3 `check`: the structural lint

Before any render or model call, a free deterministic pass reports issues with codes and ranges, in the spirit of Diffusion Studio's `dapi check` (`research/02-*` §1.6):

| Code | Meaning |
|---|---|
| `no-visuals` | a timeline range with nothing on any video track |
| `missing-take` | a `shot`-sourced clip whose shot has no selected take |
| `suspect-shot` | a shot flagged by an upstream change |
| `aspect-mismatch` | a source whose aspect differs from the canvas (with the crop percentage under `fit: cover`) |
| `caption-overrun` | captions extend past the timeline, or narration has no captions |
| `audio-gap` | narration silence longer than a threshold |
| `duration-out-of-range` | timeline vs `targetDuration` |
| `transition-too-long` | a transition longer than either neighbour |
| `stale-take` | the selected take predates a material brief change |

`check` runs on every version, its output is the ISSUES block of the Cut view, and a workflow can refuse to render on error-severity codes. It is the cheapest test in the system and the first one the agent should read.

## 4. Diff: what changed between two versions

`diff(cutA, cutB)` returns a structured result, not a text diff:

```ts
type CutDiff = {
  settings: FieldChange[];
  style: FieldChange[];
  shots: { added: ShotId[]; removed: ShotId[]; changed: Array<{ id: ShotId; fields: FieldChange[]; takeChanged: boolean }> };
  anchors: { added: AnchorId[]; removed: AnchorId[]; changed: AnchorId[] };
  clips: { added: ClipRef[]; removed: ClipRef[]; moved: ClipRef[]; changed: Array<{ ref: ClipRef; fields: FieldChange[] }> };
  captions: { changedRanges: TimeRange[] };
  audio: { changedRanges: TimeRange[] };
  // derived
  invalidatedSegments: SegmentKey[];   // what must re-render
  generationRequired: ShotId[];        // shots with no accepted take after the change
  suspectShots: ShotId[];              // downstream continuity that should be re-checked
  estimate: { renderSeconds: number; generateCostUsd: [min, max] };
};
```

The agent sees a rendered version of this before committing a batch ("this will re-render 2 of 5 segments, needs 1 generation, est. $0.40"). The CLI's `cutroom diff v6 v7` prints the same thing. KnowScroll's worker uses `estimate` to decide whether a speculative branch is affordable.

## 5. Render invalidation: from diff to "what re-renders"

The renderer never renders "the video". It renders **segments** and concatenates them.

### 5.1 Segmentation

The timeline is cut into segments at every video clip boundary. A transition does not swallow its two clips; it produces a small **junction segment** covering only the overlap window (OTIO's `in_offset`/`out_offset`), padded to a keyframe-aligned length, so a transition change re-renders a fraction of a second, not two clips. Captions and audio do not create segment boundaries; they are inputs to whichever segments they overlap.

```
timeline:  |---cl_001---|xfade|---cl_002---|---cl_003---|---cl_004---|
segments:  |--- S1 ---|-J1-|--- S2 ---|--- S3 ---|--- S4 ---|
            body       junction  body       body       body
```

Every dirty segment is re-encoded; an untouched segment is never touched. Stream copy applies to **segments** at assembly, never to cutting inside a clip (a stream-copy cut snaps to the source's keyframes, which is the frame-accuracy bug `research/02-*` §2.3 found in the agentic-video-editor pipeline).

### 5.2 Render keys

Each segment has a **render key** = hash of everything that affects its pixels and samples:

- canvas, fps, render profile;
- for every clip overlapping the segment: resolved asset hash, sourceRange, speed, transform, effects, transition;
- every caption clip overlapping the segment, with style;
- every audio clip overlapping the segment, with gain, fades and duck policy;
- engine version.

Same key → same bytes → cache hit. Changing a caption's text on segment 3 invalidates only segment 3. Selecting a different take for `sh_intro` invalidates S1 and J1 only. Changing the canvas invalidates everything, as it should.

One trade-off is deliberate: captions are **burned per segment**, so a caption *style* change invalidates every segment that has captions. The alternative (a second compositing pass) would make progressive output a two-stage pipeline. Style changes are rare and text fixes are local, so burning wins for short-form work; the streaming manifest additionally carries the captions as a WebVTT sidecar track, which costs nothing and lets a player restyle without a render.

### 5.3 Assembly

Segments are encoded independently with identical codec parameters (same profile, level, pixel format, GOP starting on a keyframe, same audio codec and rate). That makes the final assembly a **concat without re-encode** (stream copy). Audio priming samples at segment joins are handled by encoding audio for each segment with the engine's join-safe settings and, for the final MP4, by an optional single-pass audio remux when a gate flags a click at a join.

Progressive output (see `04-FAST.md`) is the same mechanism viewed from the other side: segments are published into a manifest as they finish, in timeline order, so playback can begin before the last segment exists.

### 5.4 Preview vs final

Two profiles per project: `preview` (low resolution, fast preset, burned captions) and `final`. Both use the same segmentation and cache. The agent's `render.preview` tool renders only the segments it asks about, at preview quality, and returns frames plus a playable file.

## 6. Takes, shots and the cost of a change

A shot's takes are its attempt history. Rules:

- **Best accepted wins.** The newest take is not automatically selected; a take with an `accept` verdict and the best gate scores is.
- **Rejected takes are kept.** They cost money, they carry evidence, and a later brief change might make one usable. They are pruned by retention policy, not by the agent.
- **A brief change stales takes.** `shot.update` with a material brief change marks existing takes `stale`; they remain selectable but the shot's status becomes `planned` again unless the caller keeps the selection.
- **A take is immutable.** Its asset, job, receipt and verdict never change. A new gate run creates a new verdict record referencing the take; the shot shows the latest.

## 7. Continuity: anchors and the dependency closure

Generated shots are only continuous if something carries state across them. Cutroom represents that state explicitly.

### 7.1 Five kinds of continuity (from the Sept 8 doc, kept)

semantic · identity/spatial · motion · audio · transport. An anchor addresses identity/spatial, motion and audio. Semantic continuity is the consumer's job (the brief). Transport is the renderer's job.

### 7.2 Choosing a handover frame

The last frame is often wrong: closed eyes, mid-blur, a frozen tail, a transition. Cutroom scores candidate frames in the final window of an accepted take:

| Signal | How | Cost |
|---|---|---|
| sharpness | Laplacian variance | free |
| motion residual | frame difference vs. previous frames; detects frozen tails | free |
| identity similarity | embedding distance to identity references (face or general) | cheap, local |
| occlusion / pose sanity | optional vision-model check on the top 3 candidates | one small model call |

The chosen frame is extracted as a PNG asset (so an image-to-video call can consume it) and recorded with its score and reasons. If no candidate scores above threshold, the anchor is marked `unsafe` and the planner prefers a motivated cut or a keyframe-conditioned shot instead.

### 7.3 Dependency closure

`anchorIn` edges form a DAG over shots. When shot B changes (new selected take, changed brief), every shot whose `anchorIn` derives from B is marked `suspect`. Suspect does not mean regenerate. It means: run the continuity gate on the join; if it passes, clear the flag; if it fails, repair the smallest closure (regenerate C; re-check D). The agent sees suspect shots in its Cut view and decides; the workflow mode applies the policy automatically.

### 7.4 Parallel plans versus chains

Anchors create sequential dependencies, which is slow (see `04-FAST.md`). The alternative that most short-form work should use: **keyframe-first**. Generate keyframes for all shots in parallel with an image model, gate them (cheap), then generate all clips in parallel with first-frame (and optionally last-frame) conditioning. Identity comes from the keyframes and references, not from the previous clip's last frame. Anchors then encode "the keyframe this shot started from", and shot-to-shot joins are cuts, not continuations. A true continuation chain is reserved for shots that must flow into one another.

## 8. Lineage: versions, refs, branches

- Every op batch creates a version whose `parents` point at what it was applied to.
- **Refs** are named pointers: `main`, `head`, and any branch (`alt-ending`, `ks-branch-oppose-…`).
- **Fork** = create a ref at any version. Alternative cuts of the same footage share assets and takes by construction.
- **Revert** = check out a parent. **Undo** in a session = revert to the version before the last batch.
- **Merge** is not in v1. Two branches that each changed different shots can be combined by re-applying one branch's op batches onto the other (ops are serialized); conflicts surface as validation failures. This is enough for "try two endings, keep one".
- **Export**: a Cut can be exported to OpenTimelineIO JSON (tracks, clips, transitions, markers; shots/takes/anchors as metadata) for interchange with NLEs. Import from OTIO/FCPXML is a later feature.

## 8.1 Precedents this model borrows from

`research/02-video-representations-and-editors.md` surveyed the systems; the Cut takes one idea from each rather than adopting any of them whole.

| From | Borrowed | Not borrowed |
|---|---|---|
| **OpenTimelineIO** | rational time; source range vs placement in parent; transition offsets; track/clip/gap vocabulary; export target | storage format (no ids, no audio gain, no captions, no render state, no JS binding) |
| **Timeline Studio** (`MartinDelophy/ai-video-editor`, MIT) | `baseRevision`, idempotent op ids, `dryRun`, diff-before-apply, whole-batch failure, one command registry for CLI/MCP/UI | browser-bound WebCodecs render, its prescriptive skill file |
| **Diffusion Studio editor** (`dapi`) | content-hashed assets, declarative generated assets with `generating/failed/done` state, `check` with issue codes, `capture` frames instead of a full export, timing rule `end − start = sourceOut − sourceIn` | TSX as the document (needs a compile to know semantics), Chromium runtime, full re-render on export |
| **ffmpeg** | segment cache + concat demuxer, HLS event playlists, detection filters | hand-written filtergraphs as the agent's interface |
| **agentic-video-editor** | stable `file#start` shot ids; forbidding raw ffmpeg to the model; ASS word-highlight captions | re-planning and re-rendering from scratch on every retry; stream-copy cuts that snap to keyframes |
| **Shotstack / json2video** | flat readability; generated-asset clip types | hosted opaque render |
| **ViMax** (HKUDS, MIT) and the multi-agent generation literature | the seven-field shot record; the character/background bank; the shot dependency DAG that generates keyframes first and parallelizes independent clips; best-of-2 selection | role-named agents as architecture; offline film-making with no latency model |
| **OpenMontage / kinocut** | stage contracts with budget, revision and wall-time caps; receipts and release checkpoints | AGPL pipeline shape |

The survey's own conclusion (`research/02-*` §B) is the shape above: a native JSON document with ids and a revision, OTIO's time discipline, content-addressed assets, declarative generated clips, and a **visible** render-segment cache. None of the surveyed open systems implements render invalidation; every one re-renders in full. That is the gap the Cut closes.

## 9. What is deliberately not in the Cut

- **Render state.** Segment cache, manifests and output files are derived and live in the runtime store keyed by render key.
- **Jobs and receipts.** Takes reference job ids; the job rows live in the runtime store.
- **The conversation.** Sessions reference versions they produced; versions do not embed prompts. `createdBy` is enough to navigate back.
- **Provider prompts.** The compiled prompt sent to a model is in the job's receipt, not in the brief. The brief is intent; the prompt is an artifact of one attempt.

## 10. Worked example: "replace the middle shot"

Starting from version v6 with shots `sh_intro → sh_mech → sh_contrast` chained by anchors:

1. `shot.update sh_mech { brief: "…closer, hands visible…" }` → takes stale, `sh_mech.status = planned`, `sh_contrast.status = suspect` (its `anchorIn` came from `sh_mech`).
2. Diff for the pending batch: invalidates S2 (and S3 because its transition touches `sh_mech`), `generationRequired: [sh_mech]`, `suspectShots: [sh_contrast]`, estimate ≈ one 6-second take at the configured provider rate.
3. Commit → v7. A generate job runs for `sh_mech` with `anchorIn = an_intro_out` (unchanged) and the new brief; `shot.addTake` → v8; gates pass; `shot.selectTake` → v9.
4. A new anchor is computed from the accepted take: `shot.setAnchorOut sh_mech an_mech_out_v2` → v10. The continuity gate runs on the `sh_mech → sh_contrast` join using the old take of `sh_contrast` against the new anchor.
5. If it passes: `sh_contrast` cleared; only S2 and S3 re-render; concat. If it fails: `sh_contrast` regenerates with the new anchor, S3 and S4 re-render. Nothing upstream is touched.

Ten versions, all diffable, all revertible, each with a message and a receipt trail. That is the difference between an editor and a prompt.
