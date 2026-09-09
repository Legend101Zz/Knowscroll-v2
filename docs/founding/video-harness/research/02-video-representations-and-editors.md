---
status: research
date: 2026-09-09
author: research agent B
summary: >
  Study (2026-09-09) of how editing systems represent and render video, to inform an agentic video harness.
  Read in code: @diffusionstudio/core 4.0.3 (browser-only WebCodecs engine; seconds-native Composition/Layer/Clip with
  checkpoint JSON and ids) and diffusionstudio/editor (JSX source is the document, frames@30 internally, sourceIn/sourceOut
  vs start/end, content-hashed assets.yml, dapi CLI: probe/grab/filmstrip/waveform/transcribe/listen/check/capture/export);
  poseljacob/agentic-video-editor (Gemini ADK + ffmpeg; flat EditPlan, stream-copy cuts that snap to keyframes, no document,
  full re-render per retry); OpenTimelineIO 0.19 (RationalTime, source_range vs range_in_parent, Transition in/out offsets,
  multiple media refs per clip, deterministic JSON, no ids/spatial/audio-gain); Remotion 4.0.523 (integer frames, Chrome
  screenshots, Lambda planFrameRanges chunks joined via concat: for h264, no invalidation, Agent Skills + llms.txt, MCP
  deprecated, license gate at 3 employees); Revideo/Motion Canvas; ffmpeg filtergraphs, stream copy vs re-encode, concat
  demuxer, HLS/segment muxers, detection filters; editly, MoviePy, MLT XML; FCPXML/prproj/Resolve API/CMX3600 compared;
  VideoDB Director, Twelve Labs, Shotstack/Creatomate/json2video/Editframe schemas, Descript text-based editing, and the
  2025-26 repos Timeline Studio (best agent contract: ids + revision + project.diff + ~25 ops), FireRed-OpenStoryline, OpenCut.
  Conclusion: no surveyed system combines an id-addressed, revisioned, dry-run-diffable document with OTIO time discipline and
  a segment-level render cache; the recommended engine is ffmpeg behind a content-addressed segment cache (concat demuxer +
  HLS event playlists for progressive output), with OTIO-style JSON as the agent document and Remotion/ds-runtime only as
  producers of generated segments.
---

# 02 — How video editing systems represent and manipulate video

Purpose: an evidence-based study of how professional and programmatic video editors
model a project (clips, tracks, time, effects, audio, captions), how they render, how
they know what to re-render, and what a document + operation set an LLM agent should
operate against. This document is *input* to the harness design; it does not design
the harness.

Conventions used throughout:

- **VERIFIED** = I read the source file / page / spec cited. Citations give repo URL,
  file path, and approximate line numbers as of the commit hash recorded in §0.
- **INFERRED** = my interpretation, extrapolation, or a claim I could not confirm in
  code. Treat as a hypothesis.
- Date of this pass: **2026-09-09**. Repos were shallow-cloned that day; hashes below.

## 0. Sources inspected (commit hashes, 2026-09-09)


| Source | What | Commit / version inspected | How read |
|---|---|---|---|
| github.com/diffusionstudio/core | **Playground + docs only.** The engine source is *not* in this repo; `package.json` depends on `@diffusionstudio/core ^4.0.0` | `4e784a7` (2025-11-18) | cloned; docs at `docs/src/content/*.mdx` |
| npm `@diffusionstudio/core` | The actual engine (minified `dist/core.es.js` + full `dist/**/*.d.ts`) | `4.0.3`, MPL-2.0 | `npm install`, read `.d.ts` |
| github.com/diffusionstudio/editor | "The professional video editor built for agents" (`dapi` CLI, JSX-as-document) | `4a652f5` (2026-09-06), v0.204.2 | cloned; `apps/cli`, `apps/desktop`, `reference/` |
| github.com/diffusionstudio/skills | `/editor` and `/watch` Agent Skills | `57e9474` | cloned |
| github.com/poseljacob/agentic-video-editor | Gemini-ADK + ffmpeg ad editor | `47248b5` (2026-04-14) | cloned; read every file under `src/{models,tools,agents,pipeline}` |
| github.com/AcademySoftwareFoundation/OpenTimelineIO | Interchange model | `31e3101` (2026-09-08), `OTIO_VERSION.json` = 0.19.0 | cloned; C++ headers `src/opentimelineio/*.h`, `docs/tutorials/*.md`, Python adapters |
| github.com/remotion-dev/remotion | React video framework | `6ca7ade` (2026-09-09), 4.0.523 | cloned; `packages/{core,renderer,serverless,lambda,captions,skills,docs}` |
| github.com/redotvideo/revideo | Motion-Canvas fork, headless renderer | `b5de67a` (2026-07-15) | cloned |
| github.com/mifi/editly | JSON spec → node-canvas → ffmpeg | `dc46674` (2025-02-20) | cloned |
| github.com/video-db/Director | VideoDB agent framework | `70e0b3d` (2026-01-23) | cloned |
| github.com/MartinDelophy/ai-video-editor ("Timeline Studio") | local-first AI editor with agent command contract | `b1c6b77` (2026-09-08) | cloned |
| github.com/FireRedTeam/FireRed-OpenStoryline | MCP-based editing agent (MoviePy/ffmpeg) | `c9e9452` (2026-07-31) | cloned |
| github.com/OpenCut-app/OpenCut | rewrite in progress (Rust core, MCP planned) | `400f097` (2026-08-01) | cloned (README only has content) |
| Web | Shotstack API docs, json2video docs, Creatomate Node README, Twelve Labs `llms.txt`, MLT XML docs, Apple FCPXML reference, Resolve API (deric mirror), niwa.nu EDL guide, ffmpeg docs, MoviePy docs, Editframe docs, Descript help | fetched 2026-09-09 | WebFetch (URLs inline) |

Not reachable today: Motion Canvas docs (403) — covered via its fork Revideo; `trac.ffmpeg.org/wiki/Seeking` (Anubis wall) — covered via `ffmpeg.org/ffmpeg.html`; Creatomate JSON reference pages (redirect to marketing) — covered via the Node SDK README.

---

## 1. Diffusion Studio: `@diffusionstudio/core` (engine) and `diffusionstudio/editor` (agent editor)

### 1.1 What is actually open

**VERIFIED.** The GitHub repo `diffusionstudio/core` at `4e784a7` contains only `playground/*.ts`, `docs/`, `index.html`, `package.json` (`"name": "@diffusionstudio/playground"`, dependency `"@diffusionstudio/core": "^4.0.0"`). There is no `src/`. The engine ships on npm as minified `dist/core.es.js` plus complete `.d.ts` files. Everything below about the engine comes from `node_modules/@diffusionstudio/core/dist/**/*.d.ts` (v4.0.3) and the repo's `docs/src/content/*.mdx`.

**VERIFIED (README).** "You can use the engine for free as long as you keep the 'Made with Diffusion Studio' watermark… To remove the watermark, you can purchase a license key." The key is a signed payload verified locally against a bundled public key (`dist/license/{keys,pem,verify}.d.ts`). The npm `package.json` says `"license": "MPL-2.0"`. **INFERRED:** MPL applies to the distributed bundle; watermark removal is a separate commercial gate.

**VERIFIED (README, "When not to use").** "You need to render videos server side → Use Remotion." Requires `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` (SharedArrayBuffer). Built on Mediabunny for demux/mux and the WebCodecs API for decode/encode; frames painted with Canvas 2D. So: **browser-only** (or a browser-shaped runtime such as Electron/headless Chromium — which is what the editor does).

### 1.2 Object model (from `.d.ts`)

`dist/composition/composition.d.ts`:
```ts
class Composition extends EventEmitter & Serializer {
  id: string; renderer: Renderer; layers: Layer[]; markers: Markers;   // Marker = {time:number; name?; color?}
  data: Record<string, unknown>; playbackEndBehavior: 'stop'|'loop'|'reset';
  get settings(): {height, width, background: hex|'transparent', playbackEndBehavior}
  get playheadTime(): number; set playheadTime(t: Time)
  get duration(): number;      // seconds
  get currentTime(): number;   // "Get the last rendered time in **seconds**"
  get clips(): Clip[];
  add<L extends Layer>(layer: L, index?: number): Promise<L>;  // "index 0 = top layer"
  createLayer<L extends Clip>(index?: number): Layer<L>;
  update(): Promise<void>; screenshot(format?, quality?): string;
  seek(time?: Time); play(time?: Time); pause(); clear(); remove(layers);
  createCheckpoint(): Promise<unknown>; restoreCheckpoint(checkpoint, assets: Asset[]): Promise<this>;
}
```
`dist/layer/layer.d.ts`: `class Layer<Clp extends Clip> { id; data; disabled; clips: Clp[]; composition?; get type(): ClipType; mode: InsertMode; index: 'top'|'bottom'|number; add(clip, index?); relocate(clip, layer?, index?); remove(clip, detachEmptyLayer?); sequential(); get start(); get end(); createCheckpoint(); restoreCheckpoint() }`. `InsertMode` is `'DEFAULT' | 'SEQUENTIAL'` (`layer/strategies.d.ts` has `DefaultInsertStrategy` and `SequentialInsertStrategy`).

`dist/clips/clip/clip.d.ts`:
```ts
class Clip extends Serializer {
  id: string; _delay: number; _duration: number; data: Record<string, unknown>;
  readonly type: ClipType;   // 'IMAGE'|'AUDIO'|'TEXT'|'VIDEO'|'BASE'|'ELLIPSE'|'RECT'|'POLYGON'|'CAPTION'
  source?: BaseSource;       // "can be shared with other clips"
  disabled: boolean; animations: ClipAnimationOptions; layer?: Layer; input?: MediaInput;
  transition?: TransitionConfig;   // "how this clip transitions to the next clip"
  get start(): number; set start(t: Time)   // "first visible frame" — setting offsets the clip
  get end(): number;   set end(t: Time)
  get delay(): number; set delay(t: Time)   // "Change clip's offset to zero in seconds. Can be negative"
  get duration(): number; set duration(t: Time)
  get index(): number; set index(i)         // "ignored if the layer is not sequential"
  trim(start?: Time, end?: Time): this;
  split(time?: Time): Promise<this>;        // returns the newly created clip
  copy(): this;                             // new id, same source
  createCheckpoint(); restoreCheckpoint(checkpoint, assets);
}
```
`AudioClip` (`clips/audio/audio.d.ts`) adds `range: [number, number]` ("start and end values relative to the delay — which part of the media should be played"), `volume`, `baseVolume`, `muted`, `fadeInDurationSeconds`, `fadeOutDurationSeconds`, `updateAudioRampingKeyframes()`, `removeSilences(options): Promise<AudioClip[]>`. `VideoClip = VisualMixin(AudioClip)`. `VisualMixin` (`clips/visual/visual.d.ts`) adds `position | x | y | width | height | scale | anchor | translate | rotation | opacity | effects: Effect[] | blendMode | mask | constraints | keepAspectRatio | bounds`, with `x/y/width/height` accepting `number | Percent` (`'50%'`). `CaptionClip` (`clips/caption/caption.d.ts`) takes a `CaptionSource`, has `range`, `preset: CaptionPreset<'CLASSIC'|'CASCADE'|'SPOTLIGHT'|'WHISPER'|'SOLAR'|'PAPER'|'VERDANT'|'GUINEA'>`, `groups: WordGroup[]`, `maxWidth`, and full text styling.

Transitions (`layer/types.d.ts`): `TransitionType = 'dissolve' | 'slide-from-right' | 'slide-from-left' | 'fade-to-black' | 'fade-to-white'`; `TransitionConfig = { duration: Time; type }`. Docs: "To apply a transition, both Clips must be within the same Layer" and the example uses a `SEQUENTIAL` layer.

Keyframes (`types/index.d.ts`): `KeyframeOptions<K,T> = { key: K; extrapolate?: 'clamp'|'extend'; frames: {value: T; time: Time; easing?}[]; easing?: 'linear'|'ease-in'|'ease-out'|'ease-in-out'|'ease-out-in'|'log-linear' }`. Animatable visual keys are enumerated: `'opacity'|'rotation'|'scale'|'scaleX'|'scaleY'|'anchorX'|'anchorY'|'x'|'y'|'height'|'width'|'translateX'|'translateY'`.

Masks (`masks/mask/mask.d.ts`): `Mask { id; type; width; height; x; y; fillRule; animations; connect(clip); draw(renderer): Path2D }` with `RectangleMask`, `EllipseMask`, polygon.

### 1.3 Time model

**VERIFIED.** `type Time = `${number}ms` | `${number}s` | `${number}f` | `${number}min` | `${number}:${number}` | `${number}:${number}:${number}` | `${number}/${number}` | number` (`types/index.d.ts` l.82). Docs (`terminology.mdx`): bare numbers are seconds; `2f` is frames; "Diffusion Studio uses a default frame rate of 30 FPS" if not specified. Internally clip positions are stored as seconds (`_delay`, `_duration` are `number`; `Composition.currentTime` "in **seconds**"). Rendering fps is an **encoder** setting (`VideoConfig.fps` default 30). **INFERRED:** the engine is seconds-native and frame-quantizes only at encode time; a `'2f'` literal is converted using the default 30 fps, not the encoder's fps.

Trim vs offset: `delay` (timeline offset, can be negative) is separate from `range` (which part of the source plays). `trim(start,end)` and `split(time)` are the mutation primitives; `split` returns the new right-hand clip. Docs `clips/video.mdx`: `video.delay = -4` "move the clip to the left by 4 seconds"; `video.range = [4, 8]` "trims the clip from start to end seconds".

Layering: `layers.mdx` — "The Layer at index 0 will be rendered last, meaning it appears on top"; "clips cannot overlap. If the added clip overlaps with an existing clip, the new clip will be moved to a new layer."

### 1.4 Rendering, audio, captions

**VERIFIED** (`encoders/encoder.d.ts`, `encoders/interfaces.d.ts`): `new Encoder(composition, { video?: {codec: 'avc'|'hevc'|'vp9'|'av1'|'vp8', fullCodecString?, bitrate (10e6), fps (30), resolution (multiplier, 1)}, audio?: {codec: 'aac'|'opus'|…, sampleRate 48000, numberOfChannels 2, bitrate 128e3}, format: 'mp4'|'webm'|'ogg', range?: { end?: Time } }).render(target)` where `target` is a `WriteStreamCallback | FileSystemFileHandle | WritableStream | string`. `EncoderProgress = {total, progress, remaining: Date}`.

Two notable facts: (a) `range` has **only `end`** — there is no `start`, so the public API cannot render a sub-window from the middle (you would have to shift the composition); (b) `render` accepts a byte-callback `(data: Uint8Array, position: number)` — docs: "writes the MP4 chunks directly to disk as they are generated". **INFERRED:** without a fragmented-MP4 flag exposed, those chunks are not independently playable until the file is finalized.

Audio: `Renderer` owns `audioCtx: AudioContext | OfflineAudioContext` and `audioDestination`. **INFERRED:** mixing is Web Audio graph summation (clip `volume`, fades as ramp keyframes), then encoded by WebCodecs `AudioEncoder`.

Captions: `CaptionSource` (`sources/caption/caption.d.ts`) is built from a `Transcript = { text: string; words: {text; start; end}[] }[]` (seconds), offers `groupBy({count}|{duration}|{length})`, `computeWpm()`, `toSrt()`, `optimize()`; `CaptionClip` renders one preset for the whole transcript "using the same memory as a single text clip" (`clips/caption.mdx`).

Inspection helpers on sources (`source.mdx`, `sources/video/video.d.ts`): `VideoSource.thumbnailsInRange({start,end,count,width,height})`, `AudioSource.samplesInRange({start,end})` (waveform), `AudioSource.silences()` → `[{start,end}]`, `fps`, `bitrate`, `width`, `height`, `duration`.

### 1.5 Serialization and diffability

**VERIFIED.** Every class extends `Serializer { toJSON(exclude?: string[]); fromJSON(obj) }` (`services/serializer.d.ts`). `Composition.createCheckpoint()` "captures the entire composition state… JSON-serializable"; sources are serialized separately with `core.serializeSources(sources)` and passed back to `restoreCheckpoint(checkpoint, assets)`. Docs (`checkpoints.mdx`): "Restoring a checkpoint multiple times is safe. The algorithm efficiently updates only the differences between the current state and the checkpoint." Layers and clips can be restored individually. Clips, layers, masks, and the composition all carry stable `id`s.

**INFERRED:** because the closed engine already does a diff-apply on restore, a checkpoint JSON is a viable "document" for an agent to patch: patch → `restoreCheckpoint` → only changed entities are rebuilt. The *render*, however, has no incremental path (§1.4).

### 1.6 Is there an AI/agent-facing API? Yes — the `editor` repo (2026)

**VERIFIED** (`diffusionstudio/editor` README, `reference/`, `apps/cli/src/index.ts`, `apps/desktop/src/{projects,source,edit}.ts`). This is the most important finding about Diffusion Studio: the company pivoted to "The professional video editor built for agents", where:

- **The source is the document.** A project is a folder with `index.tsx` (SolidJS component), `package.json`, `assets.yml`, `assets/`. `reference/jsx/README.md`: the entry file "default-exports a Solid component; the app compiles it and a custom renderer (built on `solid-js/universal`…) mounts it directly into the editor's ECS. Every composition element becomes an entity; every prop is a component write." Pipeline: Stamp (mint `id` into source for any element lacking one) → Compile (esbuild + babel-preset-solid, universal mode) → Evaluate → Mount → Resolve (async `src`/`generate.*`) → Live. "A save replaces the whole run."
- **Bidirectional write-back.** `apps/desktop/src/edit.ts` defines `SourceSet {kind:'set'; source; props; text?}`, `SourceInsert {kind:'insert'; source; parent; tag; props; before?; text?}`, and a move edit, applied with **ts-morph** to the JSX; `source.ts` is the read-direction Babel plugin that numbers elements identically ("two parsers, two libraries, one order").
- **Element vocabulary** (`reference/jsx/*`): `<stage>` → `<scene name width height fill active workarea=[in,out] volume>` → `<sequence>` (track-like, non-overlapping invariant, transitions on direct children) / `<group>` → `<video> <image> <audio> <text> <rect> <html> <surface> <captions preset src> <adjustmentLayer>` plus paints, `<animation type="fade" phase="out">`, keyframes, `generate.image/video/voice/...` declarations.
- **Timing props** (`reference/jsx/timing.md`): `start`/`end` = placement on the parent timeline; `sourceIn`/`sourceOut` = which part of the source plays; `playbackRate`. Rule: "`end - start == sourceOut - sourceIn`" at rate 1; "Trimming the source is not the same as moving the clip… advance `start` and `sourceIn` together." **Canonical internal unit is frames at 30 fps** — `packages/jsx/src/time.ts`: `export const TIME_FPS = 30;` and `parseTime()` converts `"45f"` via `/ TIME_FPS`. Times in CLI output are plain seconds.
- **Transitions** (`transitions.md`): a `transition={{type, duration}}` prop on the *outgoing* clip, "rendered centered on the cut", valid only for direct children of `<sequence>`; types `dissolve | slideFromRight | slideFromLeft | fadeToBlack | fadeToWhite`.
- **Captions** (`captions.md`): `<captions preset="whisper" />` transcribes the scene's audible mix asynchronously; cached under `(scene id, seed)` — "Recutting a scene does not re-transcribe it: to pick up changed audio, bump `seed`." Presets: classic, whisper, cascade, spotlight, paper, guinea, stark.
- **Assets** (`packages/assets/src/{types,manifest}.ts`): `assets.yml` = `{version, folders[], assets: AssetRecord[]}`; an asset's `id` is a **content hash** ("the same bytes imported twice are one asset"); records carry `path` (library path used by `src`), `source` (absolute OS path / URL / project-relative), `type: 'IMAGE'|'AUDIO'|'VIDEO'|'TRANSCRIPT'|'SCRIPT'|'SEQUENCE'`, probe results (`duration`, `width`, `height`, `frameRate`, `bitRate`, `sampleRate`, `channels`), `transcript?`, `generation?: {key, id}` for generated assets, `stat {size, mtime}` for re-probe invalidation.
- **`dapi` CLI** (README table + `reference/*.md`): `open`, `context` (JSON: `projectDir`, `currentTime`, `fontFamilies`, `generations[{element, state:'generating'|'failed'|'done', asset?}]`), `capture <id> -t …` (frames "as an export would", contact sheets), `check <id>` (structural lint → `{stats{nodes, byKind, depth, duration}, issues[{code:'black-frames'|'no-visuals'|'never-visible'|'zero-duration'|'transparent'|'source-error', severity, message, node?, ranges?}]}`, exit 1 on errors), `export <sceneId> [out]` (settings from `package.json` → `diffusion.export.<id>`; returns `{path,width,height,duration,size,config}`), `media probe|grab|filmstrip|waveform|transcribe|listen` (ffprobe-like JSON; frames to PNG with timecode filenames; waveform PNG with silences flagged; word-level transcript; multimodal Q&A over the media), `models`, `voices`, `fonts`, `fetch` (yt-dlp), `screenshot`, `logs`, `report`. "Single results are one JSON value, collections are JSON Lines, errors go to stderr with exit code 1."
- **Skill** (`diffusionstudio/skills/editor/SKILL.md`): probe → waveform/filmstrip → listen/transcribe → grab frames; "Write the brief first"; "Lay down the A-roll… Layer the rest on top"; "Wrap clips in `<sequence>`"; "Add auto captions last"; "DO NOT export/render the scene for visual confirmation — `dapi capture` is equivalent to a render but far more efficient."

Packages: `runtime` (koota ECS world, "No DOM, no Solid"), `reconciler`, `jsx`, `assets`, `encoder` ("Offline video/audio/image encoding over runtime worlds (mediabunny)"), `koota-solid`. The desktop app is Electron; the web app is Solid + Vite. **INFERRED:** the ECS runtime is the successor of `@diffusionstudio/core`'s Composition/Layer/Clip model; it is open (MPL-2.0 headers on every file), but rendering still needs a Chromium-class runtime for WebCodecs.

### 1.7 Assessment for a harness

- Strengths: a real, agent-tested inspection surface (`probe/grab/filmstrip/waveform/transcribe/listen/capture/check`), an explicit source-vs-timeline timing model, content-hashed assets, declarative generated assets, and stable element ids with write-back — this is the closest existing thing to "an LLM edits a document and the editor stays in sync".
- Weaknesses for *our* goals: the document is TSX (needs compile to know semantics; `check` and `capture` are the only semantic oracles); export is always a full re-render of the scene's workarea (**VERIFIED** `export.md`: "the scene re-rendered from a fresh mount"); no incremental render, no streaming/HLS, no server-side path without Electron/headless Chromium; the desktop app is macOS-first; generation/transcription consume vendor credits.

---

## 2. `poseljacob/agentic-video-editor` (AVE) — what it actually is

**VERIFIED** (README + all of `src/`). A Python CLI (`ave edit --footage-dir … --brief … --pipeline pipelines/ugc-ad.yaml --style styles/dtc-testimonial.yaml`) that turns a folder of clips + a brief into a 9:16 ad. Google Gemini (`gemini-3.1-pro-preview`) via Google ADK for the agents; ffmpeg via `subprocess` for every edit; `faster-whisper` + PySceneDetect for preprocessing; `pysubs2` for ASS captions. A Next.js "AVE Studio" web UI exists but is marked work-in-progress.

### 2.1 The representation the LLM sees (`src/models/schemas.py`, 71 lines)

```python
class Shot(BaseModel):
    source_file: str; start_time: float; end_time: float; description: str
    energy_level: int; relevance_score: float; transcript: str
    words: list[WordTimestamp] = []          # WordTimestamp = {word, start, end} (seconds, source-relative)
    roll_type: str = "unknown"               # 'a-roll' | 'b-roll' | 'unknown' — from the source directory name
class FootageIndex(BaseModel):  source_dir; shots: list[Shot]; total_duration; created_at
class EditPlanEntry(BaseModel): shot_id: str; start_trim: float; end_trim: float; position: int
                                text_overlay: str | None; transition: str | None
class EditPlan(BaseModel):      brief: CreativeBrief; entries: list[EditPlanEntry]; music_path: str | None; total_duration: float
class ReviewScore(BaseModel):   adherence; pacing; visual_quality; watchability; overall; feedback
```

`shot_id` is the string `"{source_file}#{start_time}"` (director.py ll.42–58) — chosen "over a positional index so the contract does not depend on the ordering of shots inside the FootageIndex". The Editor resolves it by splitting on the last `#` and matching `(source_file, start_time)` with epsilon `1e-6`.

**This is the whole timeline model:** a flat, ordered list of `(shot_id, start_trim, end_trim, position)`. There are no tracks. B-roll is *implied*: entries whose shot has `roll_type == 'b-roll'` are composited as video-only overlays at the cumulative A-roll time of their position (director.py ll.144–159; `.claude/policies/broll-duration-accounting.md`). `total_duration` must count A-roll only.

### 2.2 Agents and tools

- **Preprocess** (`pipeline/preprocess.py`): PySceneDetect `ContentDetector` → shots; `faster-whisper` (`WhisperModel(size, device="cpu", compute_type="int8")`) with word timestamps → words assigned to shots by time; writes `footage_index.json` (cached).
- **Director** (`agents/director.py`): ADK `Agent` with tools `search_moments(footage_index_path, query, min_relevance, max_results)` (local lexical ranker, `tools/analyze.py`) and `analyze_footage(video_path, brief)` (uploads the whole clip to Gemini native video); `output_schema=EditPlan`. Instruction hard-codes creative rules (5–10 entries, ±10 % duration, hook in first 3 s) and format rules ("NEVER invent shot_ids").
- **Trim Refiner** (`agents/trim_refiner.py`): extracts a probe clip per entry (`_extract_probe_clip`) and asks Gemini where the action "BEGINS… not mid-word or mid-gesture", adjusting `start_trim/end_trim`.
- **Editor** (`agents/editor.py`): an ADK agent whose instruction is a *pre-computed table of tool calls with all paths filled in* (`_compute_output_paths`, l.449). The LLM is a "pure executor": "NEVER invent paths or parameters… NEVER call ffmpeg directly." Tools: `cut_clip`, `generate_ass_captions`, `burn_ass_subtitles`, `sequence_clips`, `composite_broll`, `add_music`, `render_final`.
- **Reviewer** (`agents/reviewer.py` + `tools/analyze.review_output`): Gemini watches the MP4 and returns `ReviewScore`; pipeline YAML `retry_if: {metric: overall, threshold: 0.65, max_retries: 2, feedback_target: director}` loops back to a fresh Director with feedback text; each iteration is saved as `{name}_v{N}.mp4` (`pipeline/runner.py`).

### 2.3 How it renders (`tools/edit.py`, `tools/render.py`, `tools/captions.py`)

| Tool | ffmpeg | Notes (verified in code comments) |
|---|---|---|
| `cut_clip(source,start,end,out)` | `ffmpeg -y -ss {start} -i src -t {dur} -c copy out` | "**stream copy**… The cut may snap to the nearest keyframe because stream copy cannot split frames mid-GOP." |
| `sequence_clips(clips,out)` | concat demuxer `-f concat -safe 0 -i list.txt -c copy` | "All clips must share codec, resolution, and timebase for stream copy to succeed." |
| `add_text_overlay` | `-vf drawtext=…:enable='between(t,s,e)' -c:a copy` | re-encodes video |
| `composite_broll(base, overlays)` | `-filter_complex "[i:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=…,setpts=PTS-STARTPTS+{start}/TB[s]; [prev][s]overlay=0:0:eof_action=pass:enable='between(t,s,e)'"` `-map 0:a -c:v libx264 -crf 18 -c:a copy` | policy file records the PTS bug: "NEVER use `setpts=PTS-STARTPTS` alone when compositing overlays at non-zero timeline positions." |
| `add_music` | `[1:a]volume=v[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]` `-c:v copy -c:a aac` | `normalize=0` "keeps the original dialogue at full level" |
| `render_final(video,out,"1080x1920")` | `scale=W:H:force_original_aspect_ratio=decrease,pad=W:H:(ow-iw)/2:(oh-ih)/2,setsar=1` `libx264 -preset medium -crf 23 -c:a aac -b:a 128k -movflags +faststart` | full re-encode at the end |
| `generate_ass_captions` | pysubs2 → `.ass` with per-word highlight `{\1c&H4ACFFF&}` | phrase grouping constants: ≤4 words, ≤28 chars, ≤1.8 s, gap ≥0.45 s breaks; words selected by midpoint inside `[clip_start, clip_end)` and re-based to clip time |
| `burn_ass_subtitles` | `-vf ass=file.ass` | re-encodes that clip |

**INFERRED pipeline shape:** cut (copy) → per-clip caption burn (re-encode) → normalize → concat (copy) → overlay B-roll (re-encode) → music (audio only) → final scale (re-encode). At least three full-video re-encodes per iteration; the stream-copy cuts are keyframe-snapped, so the Trim Refiner's frame-precise decisions are only honoured to the nearest GOP.

### 2.4 What an agent sees and what is missing

Sees: `FootageIndex` JSON (shots with transcripts and word times), tool return values (paths), the `EditPlan` it authored, the Reviewer's text feedback and scores. It never sees a rendered frame except through Gemini's video understanding.

Missing (relative to the harness brief): (1) no persistent editable timeline — every retry regenerates an `EditPlan` from scratch; (2) no targeted edit — there is no "change entry 3" operation, only "re-plan and re-render everything"; (3) no tracks/layers, no positions for overlays beyond three `drawtext` presets, no keyframes; (4) keyframe-snapped cuts; (5) no render cache even though intermediate per-clip files exist in `output/working/{slug}/`; (6) no preview/proxy; (7) no versioned document — versions are output files only. What is *good* and worth keeping: shot ids that are stable across reindexing; a Pydantic-validated plan as the LLM contract; a tool layer that forbids raw ffmpeg; the reviewer loop; the `.claude/policies/*.md` "back-pressure-failure" notes as durable lessons.

---

## 3. OpenTimelineIO (OTIO) — the industry interchange model

**VERIFIED** from `src/opentimelineio/*.h` (C++ core, schema versions in each header), `docs/tutorials/{time-ranges,otio-timeline-structure,otio-file-format-specification,otio-serialized-schema,adapters}.md`, Python package layout. OTIO_VERSION 0.19.0 at `31e3101`. Apache-2.0 (LICENSE.txt), ASWF-governed.

### 3.1 Schema (class → serialized `OTIO_SCHEMA` name.version)

```
SerializableObject                    to_json_string(), from_json_string(), clone(), is_equivalent_to()
└ SerializableObjectWithMetadata      name, metadata: AnyDictionary
  ├ Composable.1                      parent(), duration(), visible(), overlapping()
  │ ├ Item.1                          source_range: optional<TimeRange>, effects[], markers[], enabled, color
  │ │ ├ Clip.2                        media_references: map<string, MediaReference>, active_media_reference_key ("DEFAULT_MEDIA")
  │ │ ├ Gap.1                         (transparent filler; Gap(duration) ctor)
  │ │ └ Composition.1                 children[], insert_child/set_child/remove_child/append_child, child_at_time(), children_in_range(), find_clips()
  │ │   ├ Track.1                     kind: "Video" | "Audio"; neighbors_of(); handles_of_child()
  │ │   └ Stack.1                     painter-order layers
  │ └ Transition.1                    transition_type ("SMPTE_Dissolve" | "Custom_Transition"), in_offset, out_offset: RationalTime, enabled
  ├ Timeline.1                        tracks: Stack, global_start_time: optional<RationalTime>; audio_tracks(), video_tracks()
  ├ MediaReference.1                  available_range: optional<TimeRange>, available_image_bounds: optional<Box2d>, is_missing_reference()
  │ ├ ExternalReference.1             target_url
  │ ├ ImageSequenceReference.1        target_url_base, name_prefix/suffix, start_frame, frame_step, rate, frame_zero_padding
  │ ├ GeneratorReference.1            generator_kind, parameters: AnyDictionary
  │ └ MissingReference.1
  ├ Effect.1                          effect_name, enabled
  │ └ TimeEffect.1 → LinearTimeWarp.1 (time_scalar), FreezeFrame.1
  ├ Marker.3                          marked_range: TimeRange, color, comment
  └ SerializableCollection.1
opentime: RationalTime.1 {value: double, rate: double}; TimeRange.1 {start_time, duration}; TimeTransform
```

`Clip.2` is worth dwelling on: a clip holds a **map of named media references** with one active key (`clip.h` ll.292–301). This is how the model expresses "the same shot as proxy / online / generated take": `media_references = {"DEFAULT_MEDIA": <hi-res>, "proxy": <low-res>, "gen_v3": <generated>}` and `set_active_media_reference_key("gen_v3")`.

### 3.2 Time model

`RationalTime(value, rate)` = `value/rate` seconds; `rescaled_to(rate)`, `from_frames(frame, rate)`, `from_seconds(s, rate)`, `from_timecode()`, `to_frames()`, `is_valid_timecode_rate()` (`src/opentime/rationalTime.h`). `TimeRange(start_time, duration)` with `end_time_inclusive()` / `end_time_exclusive()`. Two coordinate frames per clip (`time-ranges.md`):

- **Clip time frame:** `available_range()` (what the media has), `source_range` (the trim, set on the clip), `trimmed_range()` (= `source_range` if set else `available_range`), `visible_range()` (trimmed range extended by adjacent transition handles).
- **Parent time frame:** `range_in_parent()` — in a Track "each clip within the Track will have a start time that is directly after the previous clip's end"; in a Stack every child starts at 0. Gaps are how you offset a clip on a track. `trimmed_range_in_parent()` accounts for the parent's own `source_range`. `transformed_time(t, to_item)` maps between frames.

Consequences: (1) there is **no absolute timeline position stored** on a clip — position is derived from the sequence of durations; inserting a clip shifts everything after it (ripple is the default physics); (2) `source_range` may legally exceed `available_range` ("I only rendered the first half of my shot… OTIO itself does no snapping or verification") — a natural way to express "generate media to fill this slot"; (3) rates can differ per object and are rescaled on demand.

### 3.3 Compositing semantics (`otio-timeline-structure.md`)

"Rendering of the image tracks in a timeline is done in painter order… from the bottom (the first entry in the stack) towards the top… alpha composite… Within a track, clips may overlap via a transition. In that case, the contribution of track is the linear blend of the elements joined by the transition… Rendering of the audio tracks is additive." Effects: "OpenTimelineIO does not say anything about the impact of the effect." Transitions: `in_offset`/`out_offset` "are not allowed to extend beyond the duration of the adjacent clips"; two transitions cannot be adjacent; a fade-to-black is a transition to a zero-length `Gap` (or a `GeneratorReference` clip for opaque black). **There is no spatial model** (no x/y/scale/opacity on clips) beyond `available_image_bounds: Box2d` — overlays, picture-in-picture, caption placement and audio gain must live in `metadata` or in effects with app-specific parameters.

### 3.4 JSON serialization (`otio-file-format-specification.md`)

- File extension `.otio`; a tree of dicts each carrying `"OTIO_SCHEMA": "Type.version"`; "there is no top level file format version… Each data type has a version instead."
- "OTIO does not support instancing, there cannot be references the same object multiple times… identical copies."
- "the OTIO library will write the keys of each object in a predictable order to help with change tracking, comparisons, etc." (deterministic key order; indent 4 by default; recommended not to minify — gzip instead).
- `metadata` is a free-form nested dict on almost every object, with the convention of namespacing (`"my_playback_tool": {...}`) to avoid collisions — "also useful when prototyping new OTIO schemas".
- Numbers: `int64_t` and IEEE `double` (NaN/Inf allowed).

Minimal example (abridged from the spec; a dissolve then two clips):
```json
{ "OTIO_SCHEMA": "Timeline.1", "name": "transition_test", "metadata": {},
  "tracks": { "OTIO_SCHEMA": "Stack.1", "name": "tracks", "source_range": null, "children": [
    { "OTIO_SCHEMA": "Track.1", "kind": "Video", "name": "Track1", "source_range": null, "children": [
      { "OTIO_SCHEMA": "Transition.1", "name": "t0", "transition_type": "SMPTE_Dissolve", "parameters": {},
        "in_offset":  {"OTIO_SCHEMA": "RationalTime.1", "rate": 24, "value": 10},
        "out_offset": {"OTIO_SCHEMA": "RationalTime.1", "rate": 24, "value": 10} },
      { "OTIO_SCHEMA": "Clip.1", "name": "A", "effects": [], "markers": [], "media_reference": null,
        "metadata": {"my_production_tracking_system": {"status": "IP"}},
        "source_range": {"OTIO_SCHEMA": "TimeRange.1",
          "start_time": {"OTIO_SCHEMA": "RationalTime.1", "rate": 24, "value": 0.0},
          "duration":   {"OTIO_SCHEMA": "RationalTime.1", "rate": 24, "value": 50}} },
      { "OTIO_SCHEMA": "Clip.1", "name": "B", "source_range": { "...": "50 frames @24" } }
    ]}
  ]}
}
```
(Current writers emit `Clip.2` with `"media_references": {"DEFAULT_MEDIA": {"OTIO_SCHEMA": "ExternalReference.1", "target_url": "file:///…", "available_range": {...}}}, "active_media_reference_key": "DEFAULT_MEDIA"`.)

### 3.5 Adapters, bundles, tools, algorithms

- Built-in adapters (`adapters/builtin_adapters.plugin_manifest.json`): `otio_json`, `otioz` (zip bundle of `.otio` + referenced media), `otiod` (directory bundle). Everything else moved to plugins (`docs/tutorials/adapters.md`): `OpenTimelineIO-Plugins` pip package gives **AAF, ALE, burnins, cmx_3600 (EDL), fcp_xml (FCP7 XML), maya_sequencer, svg, xges**; separately **kdenlive**, **fcpx_xml (FCPXML)**, **hls_playlist**.
- CLI (`console/`): `otiocat`, `otioconvert`, `otiostat`, `otiopluginfo`, `otiotool` (phases: input → filter → combine `--stack/--concat` → `--trim`, `--flatten`, `--relink-by-name`, `--copy-media-to-folder`, `--verify-media`, `--list-clips/--list-tracks`, `--inspect`, output).
- Algorithms (`algorithms/`): `track_trimmed_to_range`, `timeline_trimmed_to_range`, `track_with_expanded_transitions`, `top_clip_at_time` (flatten a stack), `filtered_composition` / `filtered_with_sequence_context` (visitor-style rewrite of a tree).
- Media linking hook (`media_linker.py`) and `hooks.py` (post_adapter_read etc.).
- Python API: `import opentimelineio as otio; tl = otio.adapters.read_from_file("x.otio"); for clip in tl.find_clips(): clip.source_range; clip.range_in_parent(); otio.adapters.write_to_file(tl, "y.fcpxml")` (adapter chosen by suffix).

### 3.6 Mutability and diffability

Everything is mutable in-memory (setters everywhere; `Composition.insert_child/remove_child`). `SerializableObject::clone()` and `is_equivalent_to()` give value semantics. Because the JSON is a deterministic tree with stable key order, **line-diffs are meaningful**, but there are **no object ids** in the core schema — a patch must address a clip by path (`tracks.children[0].children[3]`) or by `name`/`metadata.id`. The `.otioz` bundle plus `metadata` namespaces gives a portable project-with-media. Nothing in OTIO addresses render state, caches, or versions — it is purely the cut list.

### 3.7 Assessment for a harness

OTIO gives an exact vocabulary for cuts, trims, transitions, gaps, multiple takes per clip, time warps, markers, and interchange with FCP/Resolve/Premiere-via-XML/EDL/Kdenlive. It lacks: spatial layout, audio gain/mix, text/caption primitives, keyframes, ids, and any render concept. **INFERRED:** an agent-facing document can be "OTIO plus a namespaced `metadata` extension" (ids, transform, volume, captions), which keeps a lossless export path to real NLEs; or a purpose-built JSON that borrows OTIO's `source_range`-vs-`range_in_parent` discipline and its transition offsets.

---

## 4. Remotion (and Revideo / Motion Canvas): video as code

### 4.1 Model

**VERIFIED** (`packages/core/src/{Composition,Sequence}.tsx`, `use-current-frame.ts`). A `<Composition id component fps durationInFrames width height defaultProps schema calculateMetadata />` registers a React component; `calculateMetadata({props, defaultProps, abortSignal, compositionId, isRendering})` may return `{durationInFrames, fps, width, height, props, defaultCodec, …}` dynamically. Inside, `useCurrentFrame()` returns `frame - (context.cumulatedFrom + context.relativeFrom)` where the context is the enclosing `<Sequence>`. `<Sequence>` props (Sequence.tsx ll.70–140): `from`, `durationInFrames`, `trimBefore` (skip the first N frames of the child — the source-trim analogue), `freeze`, `premountFor`/`postmountFor`, `name`, `showInTimeline`, `hidden`, `width/height/cropLeft/…`, `layout: 'absolute-fill'|'none'`, `controls` (Studio interactivity schema). Media components (`<OffthreadVideo>`, `<Video>`, `<Audio>`, `<Img>`) are just components that seek their element to the current frame.

**Time = integer frame index at one fixed `fps` per composition.** There is no rational time, no per-clip fps; media is resampled to the composition frame grid. Trims and offsets are `from` (timeline offset) + `trimBefore` (source offset) + `durationInFrames` on `<Sequence>`, or `startFrom/endAt` on media components.

Everything else — layering, transforms, opacity, captions, transitions (`@remotion/transitions`), audio mixing (`volume` prop, functions of frame) — is React/CSS/DOM. There is no document; the *code* is the document.

### 4.2 Rendering pipeline

**VERIFIED** (`packages/renderer/src/render-media.ts`, `render-frames.ts`, `can-use-parallel-encoding.ts`, `combine-chunks.ts`, `can-concat-seamlessly.ts`, `combine-video-streams-seamlessly.ts`; `packages/serverless/src/plan-frame-ranges.ts`, `concat-videos.ts`; docs `lambda/concurrency.mdx`).

1. `renderFrames()` launches headless Chrome (puppeteer fork), opens a pool of pages (`concurrency`), sets the frame via the bundle's setter, screenshots each frame (`onFrameBuffer(buffer, frame)`), optionally writing PNG/JPEG to disk.
2. `renderMedia()`: if `canUseParallelEncoding(codec)` (`h264 | h264-mkv | h265`, not audio-only, not `REMOTION_PARTITIONED_RENDERING`), a pre-spawned ffmpeg (`prespawnFfmpeg`) receives frame buffers on stdin while frames are still being captured; otherwise frames are stitched afterwards (`stitchFramesToVideo`). Audio is collected as assets per frame (`collect-assets.ts`), mixed via ffmpeg filter graphs (`create-ffmpeg-complex-filter.ts`, `merge-audio-track.ts`), then muxed.
3. **Lambda / serverless chunking:** `planFrameRanges({framesPerFunction, frameRange, everyNthFrame})` returns `[start,end]` chunks; each function renders its chunk to a video-only and an audio-only file; `concatVideos()` → `internalCombineChunks()`: video chunks are joined **seamlessly** when `codec === 'h264'` using ffmpeg's `concat:` protocol (`combineVideoStreamsSeamlessly` literally returns `` `concat:${files.join('|')}` ``), audio seamlessly when `audioCodec === 'aac'` and `chunkDurationInFrames > 4`; otherwise chunks are re-muxed "normally" via `combineVideoStreams`. Docs: "On Lambda, [keyframe interval] sets the maximum GOP size per chunk. Additional keyframes will appear at chunk boundaries, every `framesPerLambda` frames." Concurrency heuristic (`concurrency.mdx`): `framesPerLambda = max(frameCount / concurrency, 20)`, evenly redistributed; max 200 functions; `concurrency` and `framesPerLambda` are mutually exclusive.

**Render invalidation: none.** Remotion re-captures every frame of the requested range every time. **INFERRED:** the Lambda chunk mechanism is the only cache-shaped seam — if a harness keeps chunk outputs keyed by (frame range, bundle hash, props hash) it could re-render only chunks whose inputs changed and re-run `combineChunks`, but nothing in the repo does this.

Preview: `@remotion/player` ("React component for embedding a Remotion preview into your app") plays the same component live in the DOM; Remotion Studio adds a timeline and interactive prop editing that writes back to code (`controls`, `withInteractivitySchema`). Browser rendering: `@remotion/web-renderer` ("Render videos in the browser") and `@remotion/webcodecs`; `@remotion/media` = "Experimental WebCodecs-based media tags".

Captions: `@remotion/captions` `type Caption = { text: string; startMs: number; endMs: number; timestampMs: number | null; confidence: number | null; pageBreakAfter?: boolean }`, `createTikTokStyleCaptions`, `parseSrt`, `serializeSrt`, `ensureMaxCharactersPerLine`; transcription via `@remotion/install-whisper-cpp` / `@remotion/openai-whisper` / `whisper-web`.

### 4.3 Remotion's LLM/agent guidance

**VERIFIED** (`packages/docs/docs/ai/*.mdx`, `packages/skills/skills/*/SKILL.md`):
- `ai/system-prompt.mdx`: a system prompt component "to teach [LLMs] the mechanics and rules of Remotion", also hosted as `https://www.remotion.dev/llms.txt`.
- `ai/skills.mdx`: **Agent Skills** installed with `npx skills add remotion-dev/skills` (or `npx remotion skills add`): `/remotion-best-practices` (router), `/remotion-create`, `/remotion-markup`, `/remotion-studio`, `/remotion-render`, `/remotion-maps`, `/remotion-captions`, `/remotion-saas`, `/remotion-interactivity`, `/remotion-docs`, `/remotion-upgrade`, `/remotion-multimedia`. The router skill starts with "**Preserve user changes** … If you detect a surprising change made in the meanwhile, don't overwrite it."
- `ai/mcp.mdx`: the hosted MCP is **deprecated** ("will shut down no earlier than August 31, 2026") because "agents do not invoke them reliably" and it duplicates `/remotion-docs`.
- `ai/claude-code-plugin.mdx`, `codex-plugin`, `cursor-plugin`, `kimi-code-plugin`, `github-copilot-plugin`: marketplace plugins bundling the skills.
- `ai/dynamic-compilation.mdx`: how to preview LLM-generated component *strings* at runtime — strip imports, wrap into `const DynamicComponent = () => {…}`, `Babel.transform(…, {presets:['react','typescript']})`, `new Function('React','AbsoluteFill','useCurrentFrame','spring','interpolate','Sequence', code)`, mount in `<Player>`; recommends a sandboxed iframe + CSP.
- `ai/index.mdx`: docs serve Markdown on `Accept: text/markdown` or by appending `.md` to any URL.
- Templates: `template-prompt-to-video`, `template-prompt-to-motion-graphics`, `template-tiktok`, `template-recorder`.

### 4.4 License

**VERIFIED** (`LICENSE.md`): free for individuals, for-profit orgs "with up to 3 employees", non-profits, and evaluation; otherwise a Company License from remotion.pro. "It is not allowed to copy or modify Remotion code for the purpose of selling, renting, licensing, relicensing, or sublicensing your own derivate of Remotion." Remotion 5.0 will "slightly change" the license (PR #3750).

### 4.5 Revideo and Motion Canvas

**VERIFIED** (`revideo/README.md`, `packages/renderer/server/render-video.ts`, docs `renderVideo.mdx`, `LICENSE`): MIT; `LICENSE` is "Copyright (c) 2022 motion-canvas" — Revideo is a fork of Motion Canvas. A scene is a **generator function**: `makeScene2D('name', function* (view) { view.add(<Rect/>); yield* waitFor(0.5); yield* cube().scramble(18); })` — animation is expressed as procedural flow (`yield*` tweens, `all()`, `waitFor()`), not as a declarative timeline. `renderVideo({projectFile, variables, settings: {outFile, workers, projectSettings: {range: [startSec, endSec], size, exporter}, ffmpeg, puppeteer}})` runs Vite + puppeteer; with `workers > 1` each worker renders a time-range partial (`numOfWorkers` loops at ll.284–420) and `@revideo/ffmpeg.concatenateMedia` joins partials. `<Player/>` (custom element + React wrapper) previews the same scene. Motion Canvas proper adds an editor UI with a timeline of "time events" that can be dragged and written back to code (site returned 403 today; **INFERRED** from lineage and prior knowledge — treat as unverified).

Fit for a harness: same profile as Remotion (code is the document, browser renders every frame, no cache), with a smaller ecosystem, MIT license, and a procedural time model that is harder for an LLM to make *targeted* edits to than a declarative clip list.

---

## 5. ffmpeg as an editing engine (+ editly, MoviePy, MLT)

### 5.1 Filtergraph model

**VERIFIED** (`ffmpeg.org/ffmpeg-filters.html`, `ffmpeg.org/ffmpeg-formats.html`, `ffmpeg.org/ffmpeg.html`, and the AVE/Remotion code that uses them).

- `-filter_complex` is a DAG of filters joined by labeled pads (`[0:v]trim=start=2:end=8,setpts=PTS-STARTPTS[a]; [1:v]…[b]; [a][b]concat=n=2:v=1:a=0[out]`). Inputs are decoded; output is encoded once. This is the *non-linear* path: any cut point, any transform, one re-encode.
- `trim` / `atrim` (`start`, `end`, `start_pts`…) + `setpts=PTS-STARTPTS` / `asetpts` re-base timestamps; without the re-base, downstream filters see the original PTS (the AVE overlay bug).
- `concat` **filter** (`n`, `v`, `a`): segments must have "same streams/resolution but may differ in codec" (they are decoded first); frame rates should match (use `fps=`/`settb`).
- `xfade` (`transition=<name>`, `duration`, `offset`): inputs must have "same size, same framerate, timebase, constant frame rate"; ~50 named transitions (fade, wipeleft, slideright, circlecrop, dissolve, pixelize, …). `acrossfade` (`duration`, `overlap`, `curve1/2`) is the audio pair.
- `overlay=x:y:eof_action=pass|repeat|endall:enable='between(t,s,e)'` — timeline-gated compositing; `enable` expressions accept `t`, `n`. Combine with `setpts=PTS-STARTPTS+{start}/TB` on the overlay input so its frames arrive when the window opens (AVE policy `ffmpeg-overlay-pts-timing.md`).
- Text/captions: `drawtext` (fontfile/textfile/x/y/enable) for burned titles; `subtitles=file.srt` and `ass=file.ass` (libass) for burned captions with per-word styling (`{\1c&H…&}` override tags as AVE does); or mux `mov_text`/WebVTT as sidecar tracks with `-c:s`.
- Audio mix: `amix=inputs=N:duration=first|longest|shortest:normalize=0`, `volume`, `afade`, `adelay=<ms>:all=1`, `amerge`, `sidechaincompress` (ducking), `loudnorm`.
- Speed: `setpts=0.5*PTS` + `atempo=2.0`; freeze: `loop`/`tpad`; scale/pad for 9:16: `scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1` (AVE `render_final`) or `crop` for fill.

### 5.2 Stream copy vs re-encode; keyframes

- `-ss` before `-i` = input seeking ("seeks in this input file to position"); after `-i` = output seeking ("decodes but discards input until the timestamps reach position"). With transcoding and `-accurate_seek` (default) "this extra segment between the seek point and position will be decoded and discarded" → frame-accurate. With `-c copy` nothing is decoded, so the cut can only begin at a keyframe (IDR) — the AVE code comment states exactly this ("stream copy cannot split frames mid-GOP"). Result: stream-copy cuts are fast and lossless but snap to the GOP grid (typically 1–10 s in consumer footage); precise cuts require re-encoding at least the head segment.
- Making segments concat-safe: encode all segments with identical codec, profile/level, pixel format, resolution, frame rate, timebase, and audio params; force a keyframe at each segment start (`-force_key_frames "expr:gte(t,n_forced*2)"` or explicit timestamps; `-g` for GOP size). Then the **concat demuxer** (`-f concat -safe 0 -i list.txt -c copy`, with optional `inpoint`/`outpoint` per file, "All files must have the same streams (same codecs, same time base, etc.)") or the `concat:` protocol (for raw H.264/MPEG-TS; Remotion uses this for its Lambda chunks) joins them without re-encoding. This is the mechanism a segment cache needs.

### 5.3 Segment/HLS/DASH output for progressive availability

- `segment` muxer: `-f segment -segment_time N -reset_timestamps 1 -segment_list list.csv/.m3u8`; splits at keyframes unless `break_non_keyframes` — so keyframe placement decides the achievable boundaries.
- `hls` muxer: `hls_time`, `hls_list_size` (0 = keep all), `hls_segment_filename`, `hls_playlist_type event|vod`, `hls_flags append_list+independent_segments+split_by_time+temp_file`, `hls_segment_type mpegts|fmp4`. An `event` playlist can be appended segment-by-segment while the encoder is still running; players start as soon as the first segments exist. **INFERRED (standard HLS behaviour):** a hand-written playlist can also stitch *independently encoded* segment files (one per shot) as long as codec parameters match and `#EXT-X-DISCONTINUITY` is inserted where they do not.
- `dash` muxer: `seg_duration`, `frag_duration`, `dash_segment_type`, `hls_playlist` (dual output), `lhls`.

### 5.4 Inspection with ffprobe and detection filters

- `ffprobe -v error -show_streams -show_format -of json` (codec, width/height, `r_frame_rate`, `time_base`, duration, bit rate, channels); `-show_frames -select_streams v -show_entries frame=pts_time,key_frame,pict_type` for the keyframe grid; `-skip_frame nokey` to list only keyframes quickly.
- Scene cuts: `select='gt(scene,0.4)',showinfo` or the `scdet` filter (`threshold`, `sc_pass`), reading `lavfi.scd.time` metadata; heavier alternatives used by the surveyed agents: PySceneDetect `ContentDetector` (AVE) and TransNetV2 (OpenStoryline `split_shots.py`, which then uses "ffmpeg segment copy" — stream copy at the detected boundaries).
- `blackdetect` (`d`, `pic_th`, `pix_th`), `freezedetect` (`n`, `d`), `silencedetect` (`n`, `d`) emit `lavfi.*` metadata lines usable as JSON-able events; `ebur128`/`loudnorm` for loudness; `showwavespic`/`showspectrumpic` for waveform PNGs (what `dapi media waveform` produces in-engine).

### 5.5 editly (JSON spec → node-canvas → ffmpeg)

**VERIFIED** (`README.md` "Edit spec", `src/types.ts`, `src/index.ts`, `src/ffmpeg.ts`). Spec: `{ outPath, width, height, fps, defaults: {duration: 4, transition: {duration: 0.5, name: 'random', audioOutCurve, audioInCurve}, layer: {fontPath…}, layerType: {…}}, clips: [{ duration?, transition?, layers: [{type, start?, stop?, …}] }], audioFilePath, loopAudio, keepSourceAudio, clipsAudioVolume, outputVolume, audioTracks: [{path, mixVolume, cutFrom, cutTo, start}], audioNorm: {enable, gaussSize, maxGain}, fast, customOutputArgs }`. Layer types: `video | audio | detached-audio | image | image-overlay | title | subtitle | title-background | news-title | slide-in-text | fill-color | pause | radial-gradient | linear-gradient | rainbow-colors | canvas | fabric | gl`. Time is **float seconds**, and the model is *clips-in-sequence, layers-within-clip* (no independent tracks; a "clip" is a scene). Transitions are gl-transitions by name. Rendering (`src/index.ts` ll.208–230): every frame is drawn with node-canvas/fabric/gl, piped as `-f rawvideo -pix_fmt …` into ffmpeg `libx264`; audio is mixed by ffmpeg. Slow (CPU per frame), fully deterministic, no cache, no preview beyond `fast: true`. Last commit 2025-02-20 — effectively dormant.

### 5.6 MoviePy (Python)

**VERIFIED** (`zulko.github.io/moviepy/user_guide/compositing.html`, v2 API): `concatenate_videoclips([...])` (sequential; "clips do not need to be the same size"), `clips_array` (grid), `CompositeVideoClip([bg, fg.with_start(2).with_end(5).with_position(("center","bottom"))], size=…)` — layer order = list order; `with_start/with_end/with_duration`, `subclipped(t1,t2)` for trims, `with_effects([vfx.CrossFadeIn(1)])`, `CompositeAudioClip` / `concatenate_audioclips`; `write_videofile()` renders frame by frame through an ffmpeg pipe. Same profile as editly (Python instead of Node): a convenient DSL over per-frame rasterization, no cache, no streaming. Used by OpenStoryline (README "Core Dependencies: MoviePy, FFmpeg").

### 5.7 MLT framework (Shotcut, Kdenlive)

**VERIFIED** (`mltframework.org/docs/mltxml/`): an XML DSL evaluated by the `melt` engine.
```xml
<mlt>
  <producer id="producer0"><property name="resource">clip1.dv</property></producer>
  <playlist id="playlist0">
    <entry producer="producer0" in="0" out="2999"/>   <!-- absolute frames relative to the producer -->
    <blank length="1000"/>
  </playlist>
  <tractor id="tractor0">
    <multitrack><track producer="playlist0"/><track producer="playlist1"/></multitrack>
    <transition in="2900" out="2999"><property name="a_track">0</property><property name="b_track">1</property><property name="mlt_service">luma</property></transition>
    <filter><property name="mlt_service">brightness</property></filter>
  </tractor>
</mlt>
```
Producers (media, colour, text, generators) → playlists (sequential entries with `in`/`out` frames and `blank`s for gaps) → tractors (a `multitrack` of playlists = layers; `transition`s reference `a_track`/`b_track` by index and cover an `in`/`out` window; `filter`s attach to any service). Time is **integer frames** at the profile's fps; "producers shouldn't include in/out points when reused across multiple playlists". Kdenlive `.kdenlive` and Shotcut `.mlt` files are this XML plus app metadata; Kdenlive ships an OTIO adapter. Rendering: `melt project.mlt -consumer avformat:out.mp4 …`. **INFERRED:** MLT is the only surveyed *open, server-side, C-native* NLE engine with a declarative document; it has no built-in segment cache either, but its per-service structure maps cleanly onto "render this playlist range only".

---

## 6. NLE project formats: FCPXML, Premiere `.prproj`, DaVinci Resolve API, CMX3600 EDL, MLT, OTIO

### 6.1 Per-format notes

**FCPXML** (VERIFIED, Apple "FCPXML Reference"): `<fcpxml version="1.9">` → `<resources>` (`<asset id src …>`, `<format id frameDuration="1001/30000s" …>`, `<effect>`, `<media>`) → `<library><event><project><sequence format duration><spine>…`. Spine children: `asset-clip`, `clip`, `ref-clip`, `gap`, `transition`, `title`, `video`, `audio`; each with `offset` (position in parent), `start` (in-point in source), `duration`, all **rational seconds as strings** (`"1800/30000s"`). Connected clips use `lane="1"`, `lane="-1"` (negative = below) for vertical stacking relative to the spine element they are attached to. `<marker start duration value>`, `<keyword>`, `<adjustments>` (`colorCorrection`, `audioChannelSource`, transforms), `<caption>` with `offset`/`duration`. Round-trippable, well documented, XML; the "magnetic timeline" (spine + lanes) is a different topology from tracks but converts to tracks (OTIO `otio-fcpx-xml-adapter`).

**Premiere `.prproj`** (from web sources, not inspected in code): gzip-compressed XML since CS6 (magic `1F 8B`, non-standard OS byte); an undocumented graph of thousands of nodes with numeric ids ("Every clip is an internal identifier pointing at another internal identifier, which points at a media reference"); text content stored as base64-encoded binary parameters; reshuffled between versions. Practically **not agent-editable**; interchange is done via Premiere's FCP7 XML export/import (`xmeml`) or EDL/AAF. Sources: pr2xml.com blog, fileformats.archiveteam.org, Adobe community thread.

**DaVinci Resolve scripting API** (VERIFIED via the deric mirror of the official README): Python/Lua API on the *running application*, not a file format. `Project.GetCurrentTimeline()`, `Timeline.GetTrackCount(type)`, `GetItemListInTrack(type, index)`, `TimelineItem.GetStart()/GetEnd()/GetLeftOffset()/GetDuration()` **in frames**, `GetMediaPoolItem()`, `SetProperty()`, `AddFusionComp()`, `AddMarker()`, `MediaPool.ImportTimelineFromFile()`, `AppendToTimeline()`, `InsertGeneratorIntoTimeline()`, `CreateSubtitlesFromAudio()`, `Timeline.Export(fileName, exportType, exportSubtype)` with `EXPORT_FCP_7_XML`, `EXPORT_FCPXML_1_x`, `EXPORT_AAF`, `EXPORT_EDL`, `EXPORT_OTIO`. Native `.drp` project files are opaque. Resolve is the reference example of "the app is the engine; scripts operate on live objects, and OTIO is the import/export document".

**CMX3600 EDL** (VERIFIED, niwa.nu guide): text; header `TITLE:` and `FCM: DROP FRAME|NON-DROP FRAME`; event lines `001  TAPE1  V   C   00:00:32:00 00:00:35:16 01:00:00:00 01:00:03:16` = event number, reel (≤8 chars), track (`V`, `A`, `A2`, `AA`, `AA/V`, `VA1A2A3A4`), transition (`C` cut, `D` dissolve, `W###` wipe, `K` key) with frame duration for D/W, source in/out, record in/out (timecode); `M2  TAPE1  012.5  00:00:04:07` speed change; `SPLIT: AUDIO DELAY=` for J/L cuts; comments `* FROM CLIP NAME:` / `* TO CLIP NAME:`. One video track per list, no effects, no layout, no captions — but universally supported, and OTIO's `cmx_3600` adapter reads/writes it.

**MLT XML**: see §5.7. **OTIO**: see §3.

### 6.2 Comparative table (what each format can represent natively)

| Concept | OTIO (JSON) | FCPXML | Premiere prproj | Resolve API (live) | CMX3600 EDL | MLT XML | Shotstack JSON | ds-editor JSX |
|---|---|---|---|---|---|---|---|---|
| Clips + source trim | `Clip.source_range` | `asset-clip start/duration` | yes (opaque) | `TimelineItem` frames | src in/out | `entry in/out` | `asset.trim` + `length` | `sourceIn/sourceOut` |
| Timeline position | implicit (sequence + Gap) | `offset` | yes | `GetStart()` | rec in/out | implicit (`blank`) | `start` (s) | `start/end` |
| Tracks / layers | `Track` in `Stack`, painter order | spine + `lane` | yes | numbered tracks | 1 V + audio ch. | `multitrack` tracks | `tracks[]` (first = top) | `<sequence>`/`<group>` nesting |
| Cuts | adjacency | adjacency | yes | yes | `C` | adjacency | adjacency | adjacency |
| Transitions | `Transition(in/out offset, type)` | `<transition>` | yes | yes | `D`/`W###` + dur | `transition a/b_track in/out` | `clip.transition.in/out` | `transition` prop on outgoing clip |
| Effects / transforms | `Effect(name)` + metadata; no spatial | `adjustments` | yes | Fusion / properties | none (M2 speed) | `filter mlt_service` | `fit/scale/position/offset/transform/filter/effect` | props + keyframes + `<effect>` |
| Time warp | `LinearTimeWarp`, `FreezeFrame` | `timeMap` (rate conform) | yes | yes | `M2` | `timewarp` producer | `asset.speed` | `playbackRate` |
| Audio mix | metadata only | `audio` elems, `adjustments` | yes | yes | channels only | `mix`/`volume` filters | `volume`, `soundtrack`, `volumeEffect` | `volume` per clip + scene bus (dB) |
| Captions / text | none (metadata) | `<caption>`, `<title>` | yes | subtitle tracks | none | text producers | `title/text/richtext/caption` assets | `<text>`, `<captions preset>` |
| Markers | `Marker(marked_range, color, comment)` | `<marker>`, `<keyword>` | yes | `AddMarker` | comments | none | none | none (editor UI only) |
| Asset refs | `ExternalReference.target_url`, `ImageSequenceReference`, `GeneratorReference`, multiple refs per clip | `<asset src>` | numeric id graph | `MediaPoolItem` | reel name | `producer resource` | `src` URL | `src` library path / content-hash id / `generate.*` |
| Generated footage | `GeneratorReference` / over-long `source_range` | generator effects | – | generators | – | colour/text producers | `tts`, `texttoimage`, `imagetovideo` assets | `generate.image/video/voice` declarations |
| Versions / revisions | none (external VCS) | none | none | none | none | none | none | git on the source |
| Time unit | rational (`value/rate`) | rational seconds string | ticks (254016000000/s) | frames | timecode | frames | float seconds | frames@30 internally; seconds/`"Nf"`/`"MM:SS"` in source |
| Stable ids | none in core | `id` on resources only | numeric ids | object handles | event numbers | `id` on producers/playlists | `alias` optional | `id` stamped on every element |
| Diff-friendly | yes (deterministic JSON) | moderately (XML) | no | n/a | yes (text) | moderately | yes | yes (source text) but semantics need compile |

---

## 7. Survey: agentic frameworks, understanding APIs, JSON render APIs, text-based editing, 2025–26 repos

### 7.1 VideoDB "Director"

**VERIFIED** (`director/README.md`, `backend/director/agents/*.py`, `core/session.py`). "Framework to build video agents that can reason through complex video tasks like search, editing, compilation, generation etc & instantly stream the results." A reasoning engine (LLM) orchestrates ~27 agents: `upload`, `index`, `search`, `summarize_video`, `transcription`, `subtitle`, `prompt_clip`, `stream_video`, `text_to_movie`, `video_generation`, `image_generation`, `audio_generation`, `dubbing`, `voice_replacement`, `clone_voice`, `censor`, `frame`, `comparison`, `download`, `slack_agent`, `composio`, `web_search_agent`, `code_assistant`, `pricing`. Video is **"video-as-data"** hosted in VideoDB: the agent never touches files; it calls the VideoDB SDK. Edits are expressed with `videodb.editor.Timeline`, `VideoAsset(asset_id|id, start, end)`, `AudioAsset`, `ImageAsset`, `TextAsset`: `timeline.add_inline(asset)` (sequential) and `timeline.add_overlay(t, asset)` (layered), then `stream_url = timeline.generate_stream()` (VERIFIED in `subtitle.py` ll.425–533 and `text_to_movie.py` ll.528–538). Search returns `SearchData{video_id, stream_url, duration, shots: [ShotData{search_score, start, end, text}]}` (`session.py` ll.150–167) — time-coded in seconds. Output is an **HLS stream URL** (the README links `stream.videodb.io/v3/published/manifests/….m3u8`), i.e. progressive availability is the default delivery, but the editing vocabulary is thin (inline/overlay only; no transitions, transforms, or keyframes) and the engine is a closed SaaS.

### 7.2 Twelve Labs (video understanding as the "inspect" tool)

**VERIFIED** (`docs.twelvelabs.io/v1.3/llms.txt` index): two model families — **Marengo** ("Search for specific content in your videos using natural language queries"; "Create video embeddings") and **Pegasus** ("Analyze videos and generate text based on their content"). API v1.3: `POST /indexes` (create index), `POST /tasks` (create a video indexing task = upload), `GET /indexes/{id}/videos`, `POST /search` (`query_text` or image query, `search_options` = visual/audio, `index_id`; results carry `start`/`end`/`score` per clip), `POST /analyze` (sync; `prompt` + `video_id`) and an async analysis task, `POST /embed` (v2: text, image, audio, video, documents), plus **knowledge stores** ("agentic orchestration for cross-video reasoning") and **entities** ("Find specific people in videos" from reference images). Fit: a hosted alternative to `dapi media listen` / Gemini-native video; gives the agent time-coded semantic search across a library, which none of the editing engines provide natively.

### 7.3 JSON video-edit APIs (schemas captured)

**Shotstack** (VERIFIED, `shotstack.io/docs/api/`). Time in **seconds**; a track is an array of non-overlapping clips; first track renders on top.
```json
{ "timeline": { "background": "#000000", "soundtrack": {"src": "https://…/music.mp3", "effect": "fadeInFadeOut", "volume": 0.5},
    "fonts": [{"src": "https://…/font.ttf"}], "cache": true,
    "tracks": [ { "clips": [
      { "asset": {"type": "video", "src": "https://…/a.mp4", "trim": 2, "volume": 1, "speed": 1,
                  "crop": {"top": 0.15, "bottom": 0.15, "left": 0, "right": 0},
                  "chromaKey": {"color": "#00b140", "threshold": 150, "halo": 100}},
        "start": 0, "length": 5, "fit": "cover", "scale": 1, "position": "center", "offset": {"x": 0, "y": 0},
        "transition": {"in": "fade", "out": "fade"}, "effect": "zoomIn", "filter": "greyscale", "opacity": 1,
        "transform": {"rotate": {"angle": 0}, "skew": {"x": 0, "y": 0}, "flip": {"horizontal": false}}, "alias": "MY_VIDEO_CLIP" } ] } ] },
  "output": { "format": "mp4", "resolution": "hd", "aspectRatio": "9:16", "fps": 25, "size": {"width": 1080, "height": 1920},
              "range": {"start": 3, "length": 6}, "poster": {"capture": 1}, "thumbnail": {"capture": 1, "scale": 0.3},
              "destinations": [{"provider": "shotstack"}] },
  "merge": [{"find": "NAME", "replace": "Jane"}], "callback": "https://…" }
```
Asset types: `video, image, audio, title, text, richtext, html, shape, luma, caption, tts, texttoimage, imagetovideo`. The `caption` asset takes an SRT/transcript and styles it; `tts`/`texttoimage`/`imagetovideo` make generated media first-class clip assets. `output.range` renders a sub-window (something ds-core lacks); `merge` gives template variables.

**Creatomate** (VERIFIED via the Node SDK README; JSON docs redirect). `{ "output_format": "mp4", "width": 1280, "height": 720, "elements": [ {"type": "video", "track": 1, "source": "https://…/video1.mp4"}, {"type": "video", "track": 1, "source": "https://…/video2.mp4", "transition": {"type": "fade", "duration": 1}}, {"type": "text", "text": "Your text overlay here", "width": "100%", "height": "100%", "x_padding": "3 vmin", "y_padding": "8 vmin", "x_alignment": "50%", "y_alignment": "100%", "font_family": "Aileron", "font_weight": 800, "font_size": "8.48 vh", "shadow_color": "rgba(0,0,0,0.65)", "fill_color": "#ffffff"} ] }`. Elements on the same `track` auto-sequence when `time` is omitted; units are seconds plus CSS-like `%`, `vw`, `vh`, `vmin`; `composition` elements nest; keyframes are arrays of `{time, value, easing}` on any property (from the intro page: "duration: automatically determined if unspecified"). Same family as Shotstack, but element-centric rather than track-centric.

**json2video** (VERIFIED, `docs/v2/reference/json-syntax/movie`). Movie: `{ id, comment, resolution: "sd|hd|full-hd|squared|instagram-story|instagram-feed|twitter-landscape|twitter-portrait|custom", quality: "low|medium|high", width, height, fps (25), cache (true), client-data, elements (movie-level overlays), exports, variables, template, thumbnail, scenes: [ { id, comment, duration, background-color, transition, condition, elements: [ {type: "video|image|audio|text|voice|subtitles|html|component|audiogram", start, duration, extra-time, z-index, position, x, y, width, height, cache, condition, variables, …} ] } ] }`; "if the movie has no `scenes`, these movie-level elements are rendered on their own as a single scene". Scenes are sequential (editly-like); `voice` (TTS) and `subtitles` (ASR) are element types. The `-1`/`-2` duration sentinels were not confirmed on the fetched page (**unverified**).

**Editframe** (VERIFIED summary of `editframe.com/docs`): not JSON-first — web components (`<ef-video>`, `<ef-text>`, `<ef-image>`, `<ef-overlay-layer>` …) or React components, a "time model" abstraction for scheduling, local CLI render / cloud render / dev-server preview, REST for uploads and render jobs. Closest to Remotion/ds-editor ("code is the document") among the SaaS APIs.

### 7.4 Text-based editing (Descript, CapCut/Canva-style)

**VERIFIED** (Descript help "Edit like a doc", descript.com/video-editing, tella.com explainer): "Delete a word from the transcript, and that word disappears from your audio or video"; filler words ("um", "uh") are auto-detected and removable in one click; "deleting a word deletes that moment of video and moving a sentence moves the footage with it"; the *Underlord* agent "can tighten cuts, remove silences or filler words… add visuals or captions". Implementation is not public. **INFERRED mapping (consistent with AVE's `_words_for_window`, ds-editor's `Transcript` type, OpenStoryline's `speech_rough_cut`, and Timeline Studio's `transcript.inspect`):** the transcript is a word array `{text, start, end}` in *source* time; the composition is an ordered list of kept source ranges; deleting words = removing their `[start,end]` (usually padded to the nearest silence/zero-crossing) and re-merging adjacent ranges into clips; moving a sentence = reordering ranges; captions are re-derived from the kept words. The timeline therefore *is* a set of `source_range`s in OTIO terms, and word-level timestamps are the addressing scheme an LLM finds easiest.

### 7.5 2025–2026 open-source "AI video editor / editing agent" repos

| Repo (commit) | What it is | Timeline representation | Agent surface | Render | Assessment |
|---|---|---|---|---|---|
| **MartinDelophy/ai-video-editor "Timeline Studio"** (`b1c6b77`, 2026-09-08, MIT, ~800★) | Browser PWA, React + WebGPU/ONNX models + WebCodecs; local-first | portable `.timeline` archive = JSON project + media; stable clip/track/marker ids; **seconds**; `baseRevision` counter | **Agent Skill + CLI + MCP over one command registry** (`references/command-contract.md`): plan envelope `{schemaVersion, project, baseRevision, dryRun, operations:[{id, type, …}], output}`; reads `project.inspect`, `track.inspect`, `clip.inspect`, `transcript.inspect`, `marker.inspect`, **`project.diff` (predicted state changes, duration changes, validation warnings)**; writes `asset.import`, `visual.append/insert/trim/split/reorder`, `overlay.add`, `timed.move/resize`, `clip.delete/set_property/set_speed/set_muted`, `caption.add/update/link_audio/unlink_audio`, `marker.*`, `transition.set`, `track.set_visibility/set_locked`, `project.set_ratio`; idempotent op ids; result envelope `{ok, revision, appliedOperationIds, warnings, artifacts}`; "Fail the whole transaction when a precondition fails" | browser WebCodecs export; separate `project.render` request for a "portable Visuals, Voiceover, and Music subset to H.264/AAC MP4" | The most complete *agent contract* found. Rule quoted verbatim: "Do not implement CLI and MCP editing separately… thin transport over the CLI's single command registry, pure project-state reducers, and shared validation." Weak spots: browser-bound render, a huge and prescriptive SKILL.md (≈200 lines of workflow rules), Chinese-TTS-specific constraints baked into the skill. |
| **FireRedTeam/FireRed-OpenStoryline** (`c9e9452`, 2026-07-31) | "AI video editing agent… LLM-powered planning, and precise tool orchestration"; Python, MCP server + FastAPI chat + Claude Code skills (`openstoryline-install`, `openstoryline-use`) | node outputs in **milliseconds**: `plan_timeline` builds `video_segments`, `voiceover_segments`, `subtitle_segments`, `bgm_segments`, optionally **beat-aligned** (`beat_timestamps_ms`, `beat_durations_ms`) | LangChain `StructuredTool` nodes: `load_media`, `split_shots` (TransNetV2 → "ffmpeg segment copy"), `understand_clips`, `search_media`, `filter_clips`, `generate_script`, `plan_timeline` / `plan_timeline_pro` / `plan_timeline_ai_transition`, `select_bgm`, `local_asr`, `speech_rough_cut` (filler/disfluency removal, 2026-03), `generate_ai_transition`, `elementrec_transition` | MoviePy + ffmpeg (full re-render) | Strong on *planning* (shot understanding, beats, rhythm) and reusable "Style Skills"; weak on *editing a persistent document* — the plan is regenerated by a node, not patched. |
| **OpenCut-app/OpenCut** (`400f097`, 2026-08-01, MIT, ~45k★ claimed) | "being rewritten from the ground up": Rust core for compositing/effects/masks, web + desktop (GPUI) + mobile | not published yet | promised: Editor API, MCP server, headless batch rendering, scripting tab | Rust core | Watch-list only; the classic version (`opencut-classic`) is a Next.js editor with no agent surface. |
| **diffusionstudio/editor** (§1.6) | JSX-as-document editor for agents | TSX source with stamped ids; frames@30 | `dapi` CLI + `/editor` skill | Chromium WebCodecs | Best inspection tooling; full re-render. |
| **poseljacob/agentic-video-editor** (§2) | Gemini ADK + ffmpeg | flat `EditPlan` | tools | ffmpeg | Pipeline, not an editor. |
| mazsola2k/ai-video-editor; "Frame" vibe editor (search hits) | not cloned | – | – | – | not assessed. |

Common pattern across the 2026 repos: **Agent Skills (SKILL.md) as the distribution channel, MCP as optional transport, and a strong preference for inspect → plan → validate/diff → apply → verify loops.** Two of them (Timeline Studio, ds-editor) explicitly reject "render to check" in favour of cheap structural checks (`project.diff`, `dapi check`) plus frame captures.

---

## 8. The core questions, answered from the evidence

### 8.1 How systems represent the editing concepts (summary; details in the tables of §A)

- **Clips.** Everyone has "a reference to media + which part of it + where it goes". The clean separation is OTIO's (`source_range` in clip time vs derived `range_in_parent`) and ds-editor's (`sourceIn/sourceOut` vs `start/end`, with the invariant `end - start == sourceOut - sourceIn` at rate 1). Shotstack/Creatomate/editly/AVE flatten this to `trim + start + length` in seconds. Remotion has `from + trimBefore + durationInFrames` on `<Sequence>`.
- **Timelines/tracks.** Two topologies: *track-stack* (OTIO Stack→Track, MLT tractor→multitrack, Shotstack tracks, Timeline Studio tracks, ds-core Layers) and *scene-sequence-with-layers* (editly clips→layers, json2video scenes→elements, ds-editor scene→sequence/group). FCPXML's spine+lanes is a third (magnetic) topology. Within a track, position is either implicit by adjacency (OTIO, MLT playlists, ds-core `SEQUENTIAL`, Creatomate auto-sequencing) or explicit `start` (Shotstack, ds-editor, Timeline Studio, ds-core `DEFAULT`).
- **Cuts** are adjacency everywhere; **transitions** are either a separate element between two clips (OTIO `Transition` with `in_offset/out_offset`; MLT `transition a_track/b_track`; EDL `D`/`W`) or a property of a clip edge (ds-core `clip.transition`, ds-editor `transition` prop on the outgoing clip "centered on the cut", Shotstack `transition.in/out`, Creatomate `transition` on the incoming element, editly `clip.transition`). The property form is simpler for an LLM to edit; the element form is exact about which frames are consumed (`visible_range()`).
- **Audio** is a track kind (OTIO `Track.kind: "Audio"`, EDL channels, MLT tracks) or a clip attribute (`volume`, fades, `muted`) plus a global soundtrack (Shotstack `soundtrack`, editly `audioFilePath/audioTracks`, AVE `add_music`); ds-editor adds a per-scene bus in dB.
- **Captions** are (a) burned text from word-timed transcripts (AVE ASS, ds-core `CaptionClip`, Remotion `@remotion/captions`, Shotstack `caption` asset, json2video `subtitles`), or (b) sidecar tracks (FCPXML `<caption>`, Resolve subtitle tracks, mov_text). Every agentic system standardizes on **word arrays `{text, start, end}`** (ds `Transcript`, AVE `WordTimestamp`, Remotion `Caption` in ms, Timeline Studio `transcript.inspect`).
- **Effects** are opaque names + parameters (OTIO `Effect.effect_name`, MLT `mlt_service`, Shotstack `effect/filter`, ds-core `effects: Effect[]`); **keyframes** exist only in the compositing engines (ds-core `KeyframeOptions`, Creatomate animations, Remotion `interpolate(frame, …)`).
- **Assets** are URLs/paths (OTIO `target_url`, Shotstack `src`), content-hash ids (ds-editor `assets.yml`, Timeline Studio "media import with hashing"), or opaque ids in a hosted store (VideoDB, Twelve Labs). OTIO alone models *multiple references per clip with an active key*.
- **Generated footage** is either a first-class clip asset (Shotstack `tts/texttoimage/imagetovideo`; json2video `voice`; ds-editor `generate.*` declarations resolved asynchronously and cached by content key) or a placeholder (OTIO `GeneratorReference`, or a `source_range` longer than `available_range` = "please make media for this").
- **Versions/revisions.** Only Timeline Studio has a revision counter in the document (`baseRevision` precondition → `revision` result). Everyone else relies on files (`_v{N}.mp4` in AVE) or git (Remotion, ds-editor). ds-core checkpoints are snapshots without lineage.

### 8.2 Time model

| System | Unit | Frame-rate handling | Trim vs offset |
|---|---|---|---|
| OTIO | `RationalTime{value, rate}`; mixed rates rescaled | per-object rate; timecode helpers | `source_range` (clip frame) / `range_in_parent()` (derived) |
| FCPXML | rational seconds string `"1001/30000s"` | `format frameDuration` | `start` (source) / `offset` (parent) / `duration` |
| MLT, Resolve API, EDL | integer frames / timecode | profile fps; drop-frame flag in EDL | `in/out` on entry; `GetLeftOffset()`; src/rec pairs |
| Remotion | integer frame at composition `fps` | one fps per composition; media resampled | `trimBefore` / `from` / `durationInFrames` |
| ds-core | float seconds (`Time` literals incl. `"Nf"` at default 30) | fps is an encoder setting | `range:[a,b]` / `delay` (can be negative) |
| ds-editor | frames at `TIME_FPS = 30` internally; seconds in output | export fps in `package.json` | `sourceIn/sourceOut` / `start/end` / `playbackRate` |
| Shotstack, Creatomate, editly, AVE, Timeline Studio, VideoDB | float seconds | output `fps` field | `trim`+`start`+`length`; `cutFrom/cutTo/start`; `start_trim/end_trim/position`; `sourceIn/sourceOut` |
| OpenStoryline, Remotion captions | integer milliseconds | – | segment lists |

**INFERRED recommendation:** store rational or integer-tick time in the canonical document (avoid float drift across hundreds of ripple edits), but *present* seconds to the LLM with a fixed precision (ms) — every agent-facing contract that works today (Timeline Studio, ds `dapi`, Shotstack, VideoDB) speaks seconds, and OTIO/FCPXML show that rational time is what keeps NLE round-trips exact. A `{value, rate}` pair with rate = the project fps (or 1000 for ms) satisfies both.

### 8.3 Immutable vs mutable; what can be diffed and patched

- **Document-as-data, patchable:** OTIO JSON (deterministic key order, `clone()`/`is_equivalent_to()`, but no ids → path-addressed patches), Shotstack/Creatomate/json2video JSON (ids optional), MLT XML (ids on producers/playlists), Timeline Studio `.timeline` (stable ids + revision + `project.diff` dry-run), ds-core checkpoint JSON (ids on every clip/layer; `restoreCheckpoint` "updates only the differences").
- **Document-as-code:** Remotion (TSX), Revideo (TS generators), Editframe (components), ds-editor (TSX with stamped ids and a ts-morph write-back API — the only code-document with a *structured* edit API: `SourceSet/SourceInsert/move`). Diffs are text diffs; semantics need a compile/mount to evaluate — ds-editor's `check` and `capture` are the oracles.
- **Not diffable:** Premiere `.prproj`; Resolve live objects (export OTIO to diff); AVE (no document — a plan is regenerated); ffmpeg command lines.
- **Media immutability:** all systems treat source media as immutable and address it by path/URL/hash; content-hash ids (ds-editor, Timeline Studio) are what make "did the input change?" cheap.

**INFERRED:** for an agent, the winning combination is *ids on every node + a revision number + a dry-run diff* (Timeline Studio) on top of *OTIO's time discipline* (source vs parent ranges, transition offsets) — none of the surveyed systems has both.

### 8.4 Render invalidation — how systems know what to re-render

| System | Strategy (VERIFIED unless noted) |
|---|---|
| Remotion | none — every frame re-captured; Lambda chunks (`planFrameRanges`) are re-rendered every run; seamless `concat:` join only for h264 (+aac) |
| Revideo | none — workers split by time range, partials concatenated, all re-rendered |
| ds-core / ds-editor | none — `export` = "the scene re-rendered from a fresh mount"; `Encoder.range` only has `end` |
| editly / MoviePy | none — per-frame rasterization pipeline |
| AVE | none at pipeline level; per-clip intermediates exist on disk but are rebuilt |
| Shotstack | `timeline.cache: true` flag and `output.range` sub-render exist; internals unknown (**unverified**) |
| Timeline Studio | `project.diff` predicts *state* changes; `project.render` re-renders the portable subset (**INFERRED**: full) |
| NLEs (Premiere/Resolve/FCP) | per-segment render caches keyed by clip/effect state; "render in/out" — general knowledge, **not verified in code here** |
| ffmpeg | no state; but concat demuxer/protocol of identically-encoded segments is a zero-cost join, so *external* caching of segments is straightforward |

**INFERRED design consequence.** The only cheap invalidation model available in open tooling is *segment-level content addressing*: split the timeline at every cut/transition boundary (and at caption/overlay boundaries if they are burned in), hash each segment's *resolved* description (source hash + source_range + effects + transforms + caption text/style + encode params + fps/size), render segments independently with a forced keyframe at frame 0 and identical encoder params, and join with the concat demuxer. An edit then invalidates exactly the segments whose hash changed (a trim changes one segment; a reorder changes none; a global caption style change changes all — unless captions are composed in a second pass over the segment stream). Transitions need a small re-rendered overlap window (OTIO's `in_offset/out_offset` says exactly how large). Audio that spans cuts (music bed, ducking) must be mixed as a separate pass and muxed last, which is what AVE and Remotion already do (video stream copy + `-c:a aac` remix).

### 8.5 Preview vs final render

- Proxies/low-res: ds-core `Encoder.video.resolution` multiplier and per-source `thumbnailsInRange`/`samplesInRange`/`silences()`; ds-editor `dapi media filmstrip|waveform|grab` and `capture` (render-equivalent frames without encoding); Shotstack `output.scaleTo: "preview"`, `poster`, `thumbnail`; editly `fast: true`; Remotion `<Player>` (live React) and `renderStill`; Revideo `<Player>`; Timeline Studio preview playback vs "deterministic offline rendering path separate from preview playback". NLEs use proxy media and background render.
- Semantic inspection: Gemini native video (AVE, Trim Refiner), `dapi media listen`, Twelve Labs Marengo/Pegasus, VideoDB index/search; word-level ASR everywhere (faster-whisper, whisper.cpp, local ASR nodes).
- Both agent-facing editors say the same thing: don't render to verify; use structural checks + frame grabs (`dapi check`/`capture`; Timeline Studio `project.diff` + "preview the opening, every cut or transition, caption boundaries, overlays, and the final frame").

### 8.6 Progressive / partial output

- Native: VideoDB `generate_stream()` returns an HLS manifest; ffmpeg `hls` muxer with `hls_playlist_type event` + `hls_flags append_list` publishes segments as they are encoded; `segment` muxer for plain files.
- Achievable with the segment cache of §8.4: each shot-segment is a valid HLS segment if encoded with a leading IDR and consistent params; write an `event` playlist that grows as segments finish (and rewrite it as `vod` at the end). A viewer can start when segment 1 exists; a re-edit that touches segment 7 only re-publishes segment 7 (with `#EXT-X-DISCONTINUITY` if params differ). Remotion's Lambda chunks could be published the same way but the framework does not. ds-core's byte-callback export is a single MP4 (not fragmented per the exposed API) — **INFERRED** not playable until finalized.

### 8.7 What an agent should *see* and *do* (evidence-backed)

Every successful agent surface in the survey shows the LLM a **flat, id-addressed, seconds-denominated JSON view** and gives it a **small verb set**:

- ds `dapi`: JSON per command; `context`, `check` (issues with codes and ranges), `capture` (PNG paths), `probe/transcribe/listen`.
- Timeline Studio: `project.inspect / track.inspect / clip.inspect / transcript.inspect / marker.inspect` + `project.diff` + ~25 write ops with stable ids.
- Shotstack: one JSON document, one POST.
- AVE: `FootageIndex` shots + `EditPlan` entries; tools that forbid raw ffmpeg.
- OTIO: `find_clips()`, `range_in_parent()`, `otiotool --list-clips/--inspect`.

Primitive operations that appear in ≥3 systems (names normalized): `insert(clip, track, at|after)`, `remove(id)`, `trim(id, sourceIn, sourceOut)` / `retime edges`, `split(id, t)`, `move(id, start | track)`, `reorder`, `set_speed`, `set_transition(id, type, duration)`, `overlay(asset, start, end, transform)`, `set_property(id, {opacity, transform, volume, muted, …})`, `add_caption(range, text | transcript)`, `add_audio(asset, start, volume, fades)`, `set_marker`, `import_asset`, `generate_asset(kind, prompt) → asset id`, `render(range?) `. Reads: `inspect(project|track|clip)`, `transcript`, `frames(t…)`, `waveform`, `probe(asset)`, `diff(plan)`.

---

## A. Comparison tables

### A.1 Representation

| System | Doc form | Clip | Track/layer | Transition | Effects/keyframes | Audio | Captions | Assets | Generated | Ids | Versions |
|---|---|---|---|---|---|---|---|---|---|---|---|
| OTIO | JSON tree | `Clip.source_range` + media refs map | `Track(kind)` in `Stack` | element, `in/out_offset` | `Effect`, `LinearTimeWarp`; no keyframes/spatial | audio tracks; no gain | none | `ExternalReference.target_url`, image seq, generator | `GeneratorReference` | none | none |
| ds-core 4.0.3 | object graph; checkpoint JSON | `Clip{delay,duration,range}` | `Layer{mode, index}` | clip prop | `effects[]`, `KeyframeOptions`, masks | `volume`, fades, ramps | `CaptionClip` presets | `Source`/`Asset{mimeType,input}` | – | uuid on all | checkpoints |
| ds-editor | TSX source | `<video start end sourceIn sourceOut playbackRate>` | `<sequence>`/`<group>`/`<scene>` | prop on outgoing clip | `<animation>`, keyframes, `<effect>`, `<adjustmentLayer>` | `volume` per clip + scene bus | `<captions preset seed>` | `assets.yml` content-hash | `generate.*` | stamped `id` | git |
| Remotion | TSX code | `<Sequence from trimBefore durationInFrames>` | React stacking | `@remotion/transitions` | code | `volume` fn | `@remotion/captions` | URLs / `staticFile` | code | none | git |
| Shotstack | JSON | `clip{asset, start, length}` | `tracks[]` | `transition.in/out` | `effect/filter/transform`, no keyframes (except via `alias` merge) | `soundtrack`, `volume` | `caption` asset | `src` | `tts/texttoimage/imagetovideo` | `alias` | none |
| Creatomate | JSON | element `{track, time, duration, trim_start}` | `track` int | `transition` on element | keyframe arrays | `volume` | text elements | `source` | – | `id` opt | none |
| json2video | JSON | element `{start, duration}` in scene | scenes (sequential) | scene `transition` | – | `audio`, `voice` | `subtitles` | `src` | `voice` | `id` opt | none |
| editly | JS/JSON | clip = scene w/ layers `{start, stop}` | layers per clip | `clip.transition` (gl) | Ken Burns; custom fns | `audioTracks`, mix | `subtitle/title` layers | paths | – | none | none |
| MLT | XML | `entry in out` | `multitrack` | `transition a/b_track` | `filter` services | filters | text producers | `resource` | producers | ids | none |
| FCPXML | XML | `asset-clip offset start duration` | spine + `lane` | `<transition>` | `adjustments` | `<audio>` | `<caption>` | `<asset src>` | generators | resource ids | none |
| EDL | text | src/rec in/out | 1V + audio ch | `C/D/W` | `M2` | ch flags | none | reel | – | event nos | none |
| Timeline Studio | JSON archive | `visual.*`/`timed.*` clips, seconds | tracks | `transition.set` | `clip.set_property/set_speed` | mute, voiceover/music tracks | `caption.*` linked to speech | hashed imports | planned | stable ids | `revision` |
| AVE | Pydantic plan | `{shot_id, start_trim, end_trim, position}` | implicit A/B-roll | string | `text_overlay` | `add_music` | ASS from words | file paths + shot ids | – | `shot_id` | `_v{N}.mp4` |
| VideoDB | SDK objects | `VideoAsset(id, start, end)` | inline vs overlay | – | – | `AudioAsset` overlay | `subtitle` agent | hosted ids | gen agents | ids | – |

### A.2 Diff-ability, render invalidation, engine fit

| System | Diffable doc | Patch API | Dry-run/validate | Render unit | Cache | Node/TS fit | Python fit | Server-side | License |
|---|---|---|---|---|---|---|---|---|---|
| OTIO | yes | in-memory API (C++/Py) | no | n/a (no renderer) | n/a | needs binding (no official JS) | first-class | yes | Apache-2.0 |
| ds-core | checkpoint JSON | `restoreCheckpoint` diff-apply | no | whole composition | none | TS, browser | no | Chromium only | MPL-2.0 + watermark key |
| ds-editor | source text | `SourceSet/Insert/Move` | `dapi check` | scene workarea | none | TS/Electron | via CLI | headless Electron | MPL-2.0 (app: hosted credits) |
| Remotion | code | none | typecheck | frames→chunks | none | first-class | no | yes (Chrome) | free ≤3 employees, else paid |
| Revideo | code | none | – | time-range workers | none | first-class | no | yes (Chrome) | MIT |
| ffmpeg | none | n/a | `ffprobe` | any range | external concat | via child_process | via subprocess | yes | LGPL/GPL |
| MLT | XML | DOM edits | – | any in/out | none | via `melt` CLI / node bindings? (unverified) | bindings | yes | LGPL |
| Shotstack et al. | JSON | replace doc | API validation | job (+`range`) | vendor | REST | REST | SaaS | commercial |
| Timeline Studio | JSON | op list | `project.diff` | project (portable subset) | none | Node CLI/MCP | – | browser render | MIT |

---

## B. The document an agent should edit — proposal grounded in the survey

Take Timeline Studio's *contract shape* (ids, revision, dry-run diff, idempotent ops), OTIO's *time discipline* (explicit source range vs parent placement, transition offsets, multiple media references per clip), ds-editor's *asset and generation discipline* (content-hashed assets, declarative generated assets with states, captions from word transcripts), and Shotstack's *flat readability* (seconds, one JSON). Time is `{value, rate}` in storage with a seconds view for the model.

```jsonc
{
  "schema": "kv.timeline/1", "id": "proj_8f3a", "revision": 14,
  "output": { "width": 1080, "height": 1920, "fps": 30, "sampleRate": 48000 },
  "assets": {                                   // content-addressed; immutable; probe results cached
    "a_9f3a": { "type": "video", "path": "assets/a-roll/take3.mp4", "sha256": "…", "duration": 94.2,
                "width": 1920, "height": 1080, "fps": 29.97, "keyframes": [0, 2.0, 4.0, "…"],
                "transcript": [{"text": "So", "start": 0.42, "end": 0.55}, "…"], "shots": [{"start": 0, "end": 7.9}, "…"] },
    "g_1c2d": { "type": "video", "generated": {"kind": "image-to-video", "prompt": "slow push-in", "model": "…", "key": "sha256(spec)"},
                "state": "done", "path": "assets/generated/g_1c2d.mp4", "duration": 5.0 },
    "m_77ab": { "type": "audio", "path": "assets/music/bed.mp3", "duration": 180.1, "beats": [0.51, 1.02, "…"] }
  },
  "tracks": [                                   // painter order: first = bottom (OTIO); each track kind is homogeneous
    { "id": "t_v1", "kind": "video", "clips": [
        { "id": "c_01", "asset": "a_9f3a", "source": {"in": 3.20, "out": 9.85}, "start": 0.0,   // duration = 6.65
          "rate": 1.0, "transform": {"fit": "cover"}, "volume": 1.0,
          "transitionOut": {"type": "dissolve", "duration": 0.5} },                         // centered on the cut
        { "id": "c_02", "asset": "g_1c2d", "source": {"in": 0, "out": 5.0}, "start": 6.65, "transform": {"fit": "cover"} },
        { "id": "c_03", "asset": "a_9f3a", "source": {"in": 41.0, "out": 52.3}, "start": 11.65, "words": ["w_311", "…"] }
    ]},
    { "id": "t_v2", "kind": "overlay", "clips": [
        { "id": "o_01", "type": "text", "text": "Day 1", "start": 0.3, "end": 2.3,
          "style": "title/lower-third", "keyframes": [{"key": "opacity", "frames": [{"t": 0, "v": 0}, {"t": 0.3, "v": 1}]}] }
    ]},
    { "id": "t_cap", "kind": "captions", "clips": [
        { "id": "cap_01", "fromClips": ["c_01", "c_03"], "preset": "classic", "verticalAlign": "bottom" }   // derived from words
    ]},
    { "id": "t_a1", "kind": "audio", "clips": [
        { "id": "mus_01", "asset": "m_77ab", "source": {"in": 12.0, "out": 35.3}, "start": 0, "volume": -14, "duck": {"under": ["t_v1"], "db": -12},
          "fadeIn": 0.5, "fadeOut": 1.5 }
    ]}
  ],
  "markers": [{"id": "mk_1", "t": 6.65, "kind": "beat", "note": "hook ends"}],
  "render": { "segments": [ {"id": "s_01", "clips": ["c_01"], "range": [0, 6.4], "hash": "…", "state": "cached"},
                             {"id": "s_02", "clips": ["c_01", "c_02"], "range": [6.4, 6.9], "hash": "…", "state": "dirty", "why": "transition window"} ],
              "manifest": "out/proj_8f3a/index.m3u8" }
}
```

Why each part: `assets.*.keyframes` lets the planner know where stream-copy cuts are free and where re-encode is needed (§5.2); `transcript`/`shots`/`beats` are the addressing schemes every agent used (words: Descript/AVE/ds/Timeline Studio; shots: AVE/OpenStoryline; beats: OpenStoryline); `source.in/out` + `start` copies ds-editor/OTIO and forbids the AVE ambiguity; `transitionOut` on the outgoing clip copies ds-editor/ds-core; `captions.fromClips` copies ds-editor's "captions derive from the scene's audible mix" but binds to clips so a re-cut invalidates only the affected caption span; `render.segments` is the §8.4 cache made visible so the model (and the UI) can reason about cost; `revision` + ids enable Timeline Studio's `diff → apply` protocol. Operations (from §8.7): `insert, remove, trim, split, move, reorder, set_speed, set_transition, overlay, set_property, add_caption, add_audio, set_marker, import_asset, generate_asset, render`, each carrying an `id` for idempotency and returning the new `revision` plus the list of dirty segments.

Where existing systems already offer this almost verbatim: Timeline Studio (`visual.trim {clipId, sourceIn, sourceOut}`, `project.diff`), OTIO + `otiotool` (structure, but no ops API for JS), Shotstack JSON (flat readability, generated-asset types), ds-editor (`sourceIn/sourceOut`, `assets.yml`, `generate.*`, `check`).

---

## C. Engine choices (ranked for: fast targeted edits, generated-clip insertion, captions, audio mix, 9:16 output, progressive availability; Node/TypeScript stack)

1. **ffmpeg filtergraphs behind a segment cache (own document, Node `child_process`, ffprobe JSON).** Deterministic, headless, fastest per edit because untouched segments are stream-copied (concat demuxer) and only dirty segments re-encode; HLS/segment muxers give progressive availability for free; captions via `ass`/`subtitles` with word-level ASS styling (AVE proves the recipe), overlays via `overlay+enable+setpts` (with the PTS rule), music via `amix normalize=0`/`sidechaincompress`; 9:16 via `scale+pad`/`crop`. Costs: you own the document, the invalidation logic, and a Canvas/Skia step if you want rich motion text (drawtext/ASS are limited); every feature is a filtergraph you must generate and test; no interactive preview beyond frame grabs. Python alternative: identical (ffmpeg/ffprobe via `subprocess`, OTIO for the document). **Best fit for the harness's stated goals.**
2. **OTIO (+ namespaced metadata) as the document, ffmpeg as the engine.** Same as (1) but the document is the industry model: free FCPXML/EDL/Kdenlive/Resolve export via adapters, `otiotool` for inspection, exact transition/handle semantics. Costs: no official JS binding (Python sidecar or a JSON-only TS reader you write; the schema is small), no ids/spatial/audio fields in core (put them in `metadata["kv"]`).
3. **Diffusion Studio editor/runtime (`@diffusionstudio/runtime` + `encoder`, MPL-2.0) driven headlessly.** Gives you a real compositor (keyframes, masks, captions presets, WebGPU/HTML paints), content-hashed assets, generated-asset declarations, `check`/`capture` oracles, and a human UI that agents and people share — the strongest "editor" story. Costs: Chromium/Electron runtime, full-scene re-export every time (no segment cache; you would wrap it with (1) for progressive output), macOS-first desktop, credits for hosted generation/ASR, closed `@diffusionstudio/core` if you use the npm engine instead of the editor's runtime, watermark key for the core engine.
4. **Remotion.** Unbeatable for generated motion graphics and title cards, excellent Skills/LLM docs, Lambda chunking; but every frame is a Chrome screenshot (cost/latency scale with duration, not with the edit), no invalidation, company license needed beyond 3 employees, and *editing footage* (cuts, trims, mixes) is not its center of gravity. Use it as a *segment producer* for generated overlays/titles inside (1), not as the editing engine. Revideo = MIT variant with a procedural time model; Motion Canvas similar.
5. **MLT (`melt`).** Mature NLE semantics in a declarative XML with frames, transitions, filters; server-side; LGPL; Kdenlive/Shotcut compatibility and an OTIO adapter. Costs: C/Python-centric, weaker Node story, dated text/caption rendering, no cache; for this harness it is a fallback engine or a validation reference rather than the core.
6. **Hosted JSON render APIs (Shotstack, Creatomate, json2video) or VideoDB.** Zero engine work, generated-asset clip types, VideoDB streams HLS; but opaque invalidation, per-render cost, no local preview, vendor lock-in — good comparators for the schema, poor as the harness's engine.

---

## D. Open questions

1. **Cut precision vs cache hit rate.** Stream-copy cuts snap to keyframes; frame-accurate cuts require re-encoding the head (or whole) segment. Should the harness always re-encode segments (uniform params, cache still works) and reserve stream copy for untouched *segments* only? (Likely yes — this is how the concat demuxer stays valid.)
2. **Segment granularity with burned captions/overlays.** If captions are burned per segment, a caption style change invalidates everything; if composed in a second pass, progressive output needs a two-stage pipeline. Which is cheaper for the typical short-form loop (many caption tweaks, few cuts)?
3. **Transitions across cached segments.** OTIO's `in_offset/out_offset` define the overlap window; the segment cache needs a "junction segment" per transition. How to keep junctions small and still keyframe-aligned for HLS?
4. **Time representation for the LLM.** Seconds with 3 decimals vs `{value, rate}`; every agent contract uses seconds, but drift and off-by-one frame at 29.97 are real. Store rational, present seconds? Who rounds, and where?
5. **Generated-clip lifecycle.** ds-editor's `generate.*` declarations (content-keyed, async, `generating|failed|done`) are the best model; should generated assets be placeholders in the timeline (OTIO's over-long `source_range`) so the cut can be planned before generation returns?
6. **Do we adopt OTIO as the *storage* format** (and accept metadata-namespaced extensions + no JS binding) or a native JSON with an OTIO exporter? The survey suggests native JSON with ids + revision, plus an exporter, but this deserves a prototype of both.
7. **Semantic inspection cost.** Gemini/Twelve Labs/`dapi listen` are per-call expensive; `ffprobe`, scene/silence detection, ASR and frame grabs are cheap. What is the minimum inspection bundle an agent needs per iteration? (ds-editor's skill: probe → waveform/filmstrip → transcribe → grab at transcript timestamps.)
8. **Human co-editing.** Timeline Studio and ds-editor both insist the UI and the agent dispatch the same commands/document. If the harness ships a UI later, is the command envelope (revision + ops + diff) the boundary from day one?
9. **Unverified claims to check before relying on them:** Shotstack's `cache` semantics; json2video's `-1/-2` durations; MLT Node bindings; Motion Canvas editor write-back; NLE render-cache internals; whether ds-core's byte-callback export is fragmented MP4.

