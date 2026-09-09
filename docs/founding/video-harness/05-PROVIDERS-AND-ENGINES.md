---
status: proposed
authority: architecture
date: 2026-09-09
project: Cutroom (working name)
scope: Design only. Interface shapes are proposals; adapter facts cite dated research.
---

# Providers and engines: how models and editors plug in

Cutroom is coupled to nothing below a port. A port is a TypeScript interface with a **capability snapshot**; an adapter implements it for one provider or engine. The plan compiler reads capabilities and adapts. Nothing above a port knows a provider's request shape.

## 1. The ports

```mermaid
flowchart LR
  subgraph Runtime
    PC[Plan compiler]
    SCH[Scheduler / workers]
    GT[Gates]
  end
  subgraph Ports
    VMP[VideoModelProvider]
    IMP[ImageModelProvider]
    SPP[SpeechProvider]
    TRP[TranscriptionProvider]
    VIP[VisionProvider]
    LMP[LanguageProvider]
    REN[RenderEngine]
    OBJ[ObjectStore]
  end
  subgraph Adapters
    F[fal queue adapter<br/>minimax/h3-max*, minimax/h3, others]
    MM[MiniMax direct<br/>video v2, T2A, M3]
    RP[Replicate · Runway · Luma · Kling · Veo · OpenAI]
    CU[ComfyUI local<br/>H3 continuation suite]
    IMG[image endpoints on fal]
    AI[Vercel AI SDK providers<br/>MiniMax · Anthropic · OpenAI · Google · local]
    FF[ffmpeg engine]
    RM[Remotion engine optional]
    DS[Diffusion Studio preview optional]
    FS[local disk · S3-compatible]
  end
  PC --> VMP & IMP & SPP & LMP
  SCH --> VMP & IMP & SPP & TRP & REN
  GT --> VIP & LMP & TRP & REN
  VMP --> F & MM & RP & CU
  IMP --> IMG & F
  SPP --> MM
  TRP --> MM & AI
  VIP --> AI & MM
  LMP --> AI
  REN --> FF & RM & DS
  OBJ --> FS
```

### 1.1 VideoModelProvider

```ts
interface VideoModelProvider {
  id: string;                                   // 'fal:minimax/h3-max-turbo'
  capabilities(): Promise<VideoCapabilities>;   // cached snapshot with TTL and endpointRevision
  estimate(req: VideoRequest): Estimate;        // usd (min/max), latency p50/p90 from histograms
  submit(req: VideoRequest, ctx: SubmitCtx): Promise<{ requestId: string; statusUrl?: string; cancelUrl?: string }>;
  status(requestId: string): Promise<ProviderStatus>;      // queued | running | succeeded | failed | cancelled (+ progress, logs)
  result(requestId: string): Promise<VideoResult>;         // { media: TempUrl | Bytes; seed?; expandedPrompt?; timings?; usage? }
  cancel(requestId: string): Promise<{ acknowledged: boolean }>;
  lookup?(idempotencyKey: string): Promise<string | null>; // for submission_unknown reconciliation
  webhook?: { verify(headers, body): boolean; parse(body): ProviderEvent };
}

type VideoCapabilities = {
  modes: Array<'t2v' | 'i2v' | 'flf2v' | 'ref2v' | 'extend' | 'v2v' | 'inpaint' | 'stream'>;
  durations: { min: number; max: number; step: number } | number[];         // seconds
  resolutions: string[];                                                     // '480P' | '768P' | '1080P' | '2K' …
  aspectRatios: string[] | 'follows-image';
  conditioning: {
    firstFrame: boolean; lastFrame: boolean;
    referenceImages: { max: number } | null; referenceVideos: { max: number } | null; referenceAudio: { max: number } | null;
    lora: boolean;
  };
  audio: { native: boolean; controllable: boolean };                          // can we forbid speech/music?
  seed: { accepted: boolean; returned: boolean };
  promptExpansion: { modes: string[]; returnsExpanded: boolean; required: boolean };
  ops: { cancel: 'guaranteed-while-queued' | 'best-effort' | 'none'; lookup: boolean; webhooks: boolean; sync: boolean; streaming: boolean; queuePriority: boolean };
  handles: { identity: boolean; priorGeneration: boolean; conversation: boolean };   // server-side handles: Kling element ids, Luma generation ids, Veo video handles, Omni previous_interaction_id
  singleShotControl: boolean;                                                         // can we forbid the model from inserting its own cuts (Wan 2.6 `multi_shots`, Seedance single-shot keywords)?
  pricing: { perSecondUsd: Record<string, number>; referenceTokens?: { freeTokens: number; usdPer1k: number }; minimumUsd?: number };
  pricingObservedAt: string;                                                  // date; stale pricing is flagged in estimates
  limits: { promptMaxChars: number; concurrency?: number };
  endpointRevision: string;                                                   // hash of the provider's schema at snapshot time
  license?: { notes: string[] };
};
```

The capability snapshot is the contract the planner reads. Two facts from KnowScroll's verified spikes show why it must be per-endpoint, not per-family: on fal, `image-to-video` has no `aspect_ratio` field and follows the input image (a missing keyframe silently yields 16:9), and `text-to-video`/`image-to-video` never return a seed while `reference-to-video` does (D-018). A snapshot encodes exactly that; the compiler generates the seed itself and refuses an i2v request without a 9:16 keyframe on a 9:16 canvas.

### 1.2 ImageModelProvider, SpeechProvider, TranscriptionProvider

Same lifecycle shape (`capabilities · estimate · submit · status · result · cancel`). Speech returns audio plus **word-level timestamps** when the provider supports them (MiniMax T2A does, verified in D-019); otherwise the transcription port derives them. Transcription is also used by the audio gate to detect unwanted speech in native audio.

### 1.3 VisionProvider

```ts
interface VisionProvider {
  id: string;
  capabilities(): { frames: boolean; video: boolean; maxFrames: number; structuredOutput: boolean };
  describe(input: { frames?: AssetId[]; video?: AssetId; audio?: AssetId }, schema: ZodSchema, opts: { blind: true }): Promise<Structured>;
}
```

Used by the witness gate (blind: it receives no prompt or brief), the anchor scorer (top candidates), and the cut gate (frame strips). MiniMax M3 accepts image and video input on its Anthropic-compatible endpoint (KnowScroll's `harness-sdks.md`); Gemini and GPT-class models are alternatives. The role is configurable independently of the director model.

### 1.4 LanguageProvider

The Vercel AI SDK `LanguageModel` interface. Cutroom uses `generateText` with tools for the director loop and `Output.object(schema)` for planner, reconciler and cut-gate calls. Any AI SDK provider works: MiniMax M3 through the OpenAI-compatible or Anthropic-compatible endpoints, Anthropic, OpenAI, Google, local servers. A pi-core adapter is the pre-authorized alternative behind the same port if the AI SDK loop proves insufficient for open-ended sessions (KnowScroll D-005's fallback clause).

### 1.5 RenderEngine

```ts
interface RenderEngine {
  id: string;
  probe(asset: AssetId): Promise<Probe>;                                         // streams, duration, fps, dims, codecs, loudness
  extractFrames(asset: AssetId, at: RationalTime[] | { strategy: 'uniform' | 'scene'; n: number }): Promise<AssetId[]>;
  waveform(asset: AssetId): Promise<AssetId>;
  detect(asset: AssetId, checks: Array<'black' | 'freeze' | 'silence' | 'scene' | 'loudness'>): Promise<Detections>;
  renderSegment(spec: SegmentSpec, profile: RenderProfile): Promise<AssetId>;   // one independently decodable segment
  assemble(segments: AssetId[], profile: RenderProfile): Promise<AssetId>;      // stream-copy concat → mp4
  packageManifest(segments: AssetId[], profile: RenderProfile): Promise<ManifestId>;  // HLS/fMP4
  capabilities(): { transitions: string[]; captionStyles: string[]; effects: string[]; hardwareEncode: boolean };
}
```

The engine receives a **SegmentSpec** compiled from the Cut (clips, transitions, captions, audio overlapping the segment) and returns bytes. It never reads the Cut directly, so a second engine can be added without touching the document model.

### 1.6 ObjectStore

Content-addressed put/get/exists/delete with scope labels and retention. Local disk in v1 (KnowScroll's media directory); an S3-compatible adapter later. Provider result URLs are downloaded into the store immediately and **never persisted as references** (fal result URLs expire; MiniMax's T2A returned a presigned URL carrying a third party's credential, D-022). Redaction happens in the adapter before a receipt is written.

## 2. The plan compiler: from brief to provider request

The compiler turns a shot's brief, its anchors and the project's style into a provider request, choosing the strategy from capabilities.

| Brief needs | Anchors | Capabilities | Chosen strategy |
|---|---|---|---|
| establishing shot, no identity constraint | none | t2v | **t2v** with `aspect_ratio` from canvas |
| a specific composition or identity | keyframe reference | i2v | **i2v** from the gated keyframe (cheapest identity control) |
| flow from the previous shot | `anchorIn` with a safe handover frame | i2v | **i2v** from the anchor's `frameAsset`, prompt describes change |
| start and end states both matter | keyframe + end keyframe | flf2v | **flf2v** (first + last frame) |
| a recurring character across shots | identity references | ref2v | **ref2v** with reference images (2× cost; token-billed refs on fal H3 Max), only when the brief marks identity as required |
| continue existing footage | anchor from imported asset | extend or i2v | **extend** where supported, else i2v from the handover frame plus a cut |
| change something inside a shot | region + take | inpaint / v2v | **inpaint** where supported; otherwise regenerate the shot |
| live staged experience | — | stream | **stream** job kind (v2) |

The compiled prompt = style contract + brief text + camera vocabulary in the provider's dialect (MiniMax H3 uses prose camera phrases, not bracket tags) + negative constraints (from `mustNotShow`, `textPolicy`, `audioPolicy`; e.g. KnowScroll's "no dialogue, no speech, no music" block from D-008) + reasons from previous failed takes. The compiler records: strategy, compiled prompt, expansion mode, caller-generated seed, conditioning asset hashes. All of that is in the receipt.

## 3. Adapters in v1 and after

| Adapter | Port | Status | Notes |
|---|---|---|---|
| **fal queue** (generic) | Video, Image | v1 | one adapter for every fal endpoint; endpoint descriptors (schema-derived) supply capabilities; queue API: submit → status/stream → result; `cancel` exists (202/400/404); results expire; concurrency limits per account |
| **MiniMax H3 family on fal** | Video | v1 | descriptors for `minimax/h3-max-turbo/{t2v,i2v}`, `minimax/h3-max/{t2v,i2v,ref2v}`, `minimax/h3/*`; verified schema facts from D-018/D-019 |
| **MiniMax direct** | Video, Speech, Transcription, Vision, Language | v1 for speech/vision/language; video when the owner's plan covers it | video v2 API has callback with challenge echo, task lookup for 7 days, cancel; T2A returns word timestamps |
| **Vercel AI SDK** | Language, Vision | v1 | MiniMax, Anthropic, OpenAI, Google, local |
| **ffmpeg** | Render | v1 | see §4 |
| Replicate, Runway, Luma, Kling, Google Veo 3.1 | Video | v2 | queue/poll/webhook lifecycles normalize to `queued/running/succeeded/failed/cancelled`; cancel exists on fal, Runway, Replicate only; see `research/03-*` §5.9 |
| Google Gemini Omni Flash (`gemini-omni-1.1-flash`, Interactions API) | Video (`edit`, `extend`) | v2 candidate | the first hosted model whose interface is a conversation with a prior generation as state (`previous_interaction_id`); 3–10 s, ≤40 s by multi-turn, up to 6 references, append-only extension, ~$0.10/s; latency unmeasured |
| OpenAI video (Sora 2) | — | **do not build** | OpenAI removes the Videos API and Sora 2 on 2026-09-24 (`research/03-*` §3.5b) |
| LTX-2.5 Fast, Wan 2.6, Seedance 2.0 on fal | Video | v2 | fast-lane candidates; Wan's `multi_shots` must be false for single-shot clips |
| ComfyUI local | Video | experiment | latent handover via the H3 continuation suite; capability `latentHandover: true`; GPU rights and license are the owner's |
| fal H3 Max Director (streaming) | Video (`stream`) | experiment | chunked session output; 60 s billing floor; two-minute public sessions; unbuffered output cannot be gated before display |
| Remotion | Render (overlays) | v2 | motion graphics rendered to an asset, composited by ffmpeg; license terms to confirm (`research/02-*`) |
| Diffusion Studio core | Render (browser preview) | later | WebCodecs, browser-first; a natural engine for a future timeline UI; license to confirm |

Every adapter ships **contract tests** against recorded fixtures (submit/status/result/cancel/lookup, error shapes, redaction) and an optional live smoke test behind an explicit spend flag.

## 4. The ffmpeg engine

ffmpeg is the v1 editing engine because it is deterministic, fast, server-side, language-neutral, and already the assembly tool in KnowScroll's design (D-008).

| Need | Mechanism |
|---|---|
| segment render | one `ffmpeg` invocation per segment from a compiled filtergraph: `trim`/`setpts` for source ranges, `scale`/`crop` for `fit: cover|contain`, `xfade` for video transitions (this is why a transition merges two clips into one segment), `overlay` for stacked tracks, `eq`/`curves` for simple color effects |
| captions | ASS subtitles generated from caption clips with word timestamps (karaoke-style timing), burned with `subtitles`/libass; styles from the caption track's style id |
| narration + ambience | `amix` with a deterministic gain envelope computed from narration word timestamps (ducking by envelope, not by sidechain, so results are reproducible); fades via `afade` |
| titles, stills, color | `drawtext` / image inputs / `color` source; Ken Burns via `zoompan` |
| independent segments | identical encoder params per profile (h264 high, fixed pix_fmt, GOP starting on a keyframe, AAC at 48 kHz); segments start on a keyframe by construction |
| assembly | concat demuxer with stream copy; HLS/fMP4 via the `hls` muxer with `-hls_segment_type fmp4`, or `-movflags frag_keyframe+empty_moov` for a progressive MP4 |
| analysis | `ffprobe` JSON; `blackdetect`, `freezedetect`, `silencedetect`, `ebur128`, `scdet`/`select='gt(scene,…)'` for cuts; frame extraction with `select` + `fps` |
| hardware | optional `h264_videotoolbox` on macOS, `h264_nvenc` on Linux, behind the profile |

The engine compiles a segment spec into a filtergraph once and caches the command with the render key; a second identical render never runs.

## 5. Why not Remotion or Diffusion Studio as the engine

- **Remotion** renders React through headless Chrome and re-renders everything by default; it is excellent for motion graphics and poor for "swap one shot and re-encode one segment". Its licensing for companies also needs checking. Cutroom uses it, if at all, to render overlay assets.
- **Diffusion Studio** has pivoted (September 2026) to "the professional video editor built for agents": a TSX source file is the document, a `dapi` CLI gives agents `probe/grab/filmstrip/waveform/transcribe/listen/check/capture/export`, and the runtime is an MPL-2.0 ECS that still needs a Chromium-class WebCodecs runtime; export is always a full re-render of the scene (`research/02-*` §1.6). It is the closest existing thing to Cutroom's agent surface and the best inspection tooling found, and the wrong engine for a server that must re-render one segment and stream the rest. Cutroom borrows its inspection verbs and asset discipline; it does not run on it. The closed `@diffusionstudio/core` npm engine watermarks without a license key.
- **Remotion's MCP server is deprecated** (shutdown after 2026-08-31); its agent story is now Agent Skills plus `llms.txt`. That does not change its role here.
- **MLT / NLE formats** are import/export targets (via OTIO), not the working representation: a JSON Cut is diffable and hashable; an NLE project is neither.

## 6. Provider policy: what the consumer controls

`cutroom.json`:

```jsonc
{
  "roles": {
    "director":   { "provider": "minimax", "model": "MiniMax-M3" },
    "planner":    { "provider": "minimax", "model": "MiniMax-M3" },
    "witness":    { "provider": "minimax", "model": "MiniMax-M3", "input": "video" },
    "reconciler": { "provider": "minimax", "model": "MiniMax-M2.7-highspeed" }
  },
  "video": {
    "default": "fal:minimax/h3-max-turbo",
    "quality": "fal:minimax/h3-max",
    "allow":   ["fal:minimax/*"],                     // KnowScroll: never 2K/4K
    "resolution": "768P",
    "promptExpansion": "balanced"
  },
  "image":  { "default": "fal:nano-banana-pro" },
  "speech": { "default": "minimax:t2a", "voice": "…" },
  "engine": "ffmpeg",
  "budget": { "perProjectUsd": 3.0, "perDayUsd": 10.0, "speculationPoolUsd": 2.0, "takesPerShot": 3, "approveAboveUsd": 0.5 },
  "gates":  { "T2": ["technical", "text", "audio", "witness", "brief"], "T3": ["+continuity", "+cut"], "speculativeFictional": ["technical", "text", "audio"] },
  "profiles": { "reel-9x16-h264": { "width": 768, "height": 1344, "fps": 24, "vcodec": "libx264", "crf": 20, "acodec": "aac", "ar": 48000 } }
}
```

Keys never live in this file. They come from the environment or the OS keychain through a `secrets` provider, as KnowScroll already does.

## 7. Capability drift

Providers change schemas, prices and defaults without notice (fal's H3 pages rendered two contradictory promotion end dates in the same week). The adapter records `endpointRevision` and `pricingObservedAt`; the estimate flags stale pricing; a scheduled `cutroom providers refresh` re-snapshots and diffs capabilities, and a contract test fails loudly when a required field disappears. Budgeting always uses the regular rate, never a promotion.
