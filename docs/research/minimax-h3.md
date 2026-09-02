---
status: current
authority: research
note: read-only source research, 2026-09-03.
---

# MiniMax H3 (Hailuo 3 / "Hailuo-03") — programmatic usage research

Research date: 2026-09-03. All prices/limits were read from live pages on this date unless marked INFERRED. Source files were saved under `scratchpad/src/` (fal OpenAPI JSON per endpoint, fal docs `.md`, MiniMax docs `.md`, GitHub prompt guides, community READMEs).

Legend: **VERIFIED** = read directly from an authoritative page/schema. **INFERRED** = my deduction, not stated anywhere. **COMMUNITY** = third-party guide/anecdote, not official.

---

## 0. Executive orientation (what the variants actually are)

There are three distinct "H3" families you can call, plus legacy slugs:

| Family | Who made it | Where | Native res | Duration | Reference inputs | Audio | Speed claim |
|---|---|---|---|---|---|---|---|
| **MiniMax H3** (official model, "Hailuo-03", `MiniMax-H3`) | MiniMax | fal `minimax/h3/*`, MiniMax direct `api.minimax.io/v2/video_generation` | 768p native; 2K via "H3-Regenerate-2K" in-context regeneration; fal also exposes 480P and a 4K upscale | 4–15 s (direct), 5–15 s (fal) | Up to 9 images + 3 videos + 3 audio (≤12 files), first/last frame | Native 32 kHz stereo, dialogue in 11 languages, lip-sync | OpenRouter reports P50 end-to-end ~361 s for the official endpoint (2K). Not fast. |
| **H3 Max** (`MiniMax-H3-Max`) | fal Research post-trained MiniMax H3; co-released by MiniMax + fal (Sept 1 2026) | fal `minimax/h3-max/*`; MiniMax direct with `model: "MiniMax-H3-Max"` | 480P / 768P only (no 2K) | 5–15 s | fal has `reference-to-video` for H3 Max; MiniMax direct says T2V + I2V only, "Reference Generation is coming soon" | Native audio | "generates a five-second video in approximately three seconds of wall time, roughly 35x the throughput of the official MiniMax H3 endpoint" (fal press release) |
| **H3 Max Turbo** | fal | fal `minimax/h3-max-turbo/*` (T2V, I2V) | 480P / 768P | 5–15 s | none (no reference endpoint returned by OpenAPI probe) | Native audio | Not quantified on the page; priced at half of H3 Max (INFERRED: fewer sampling steps) |
| **`fal-ai/minimax-h3-turbo/*`** (the slug in the user's truncated URL) | fal | fal | 480P / 768P | 5–15 s | T2V, I2V, **and** reference-to-video | Native audio | Page title literally "Minimax H3 Turbo (Unknown) API on fal"; schema is byte-identical (except schema class names) to `minimax/h3-max-turbo` (T2V/I2V) and `minimax/h3-max/reference-to-video`. No pricing block rendered on the page. **INFERRED:** an unlisted/alias slug for H3 Max Turbo; prefer the canonical `minimax/h3-max-turbo/*` slugs. |
| Legacy slugs `minimax/hailuo-03/*`, `fal-ai/minimax/hailuo-03/*` | fal | fal | 2K only ("Only 2K is currently supported") | 5–15 s | ref endpoint exists for `minimax/hailuo-03` | yes | older schema: `prompt` max 2000 chars, no `seed`, no `prompt_expansion_mode`, no `sync_mode`. Treat as deprecated. |
| `minimax/h3/text-to-video/lora`, `minimax/h3/image-to-video/lora` | fal | fal | 480P/768P/2K/4K | 5–15 s | first/last frame | yes | same as `minimax/h3` plus `loras[]` (1–3 adapters, HF repo or URL, `scale` 0–4) |

Unrelated but same name: "MiniMax H3 Turbo-SLA" is a Lightx2v-distilled 4-step FL2V checkpoint for local ComfyUI/LightX2V use (comfyui-wiki, 2026-08-20). It is not an API product.

Bottom line for cost/speed-sensitive programmatic use: **`minimax/h3-max-turbo/text-to-video` / `image-to-video`** (768P, $0.04/s regular) or **`minimax/h3-max/*`** (768P, $0.08/s regular; adds reference-to-video). Use **`minimax/h3/*`** only when you need 2K/4K, the official model's behaviour, or LoRAs.

---

## (a) Variant / endpoint table (fal.ai) — VERIFIED via `https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=<slug>`

Every endpoint below returned HTTP 200 with a full OpenAPI schema. 404 was returned for: `fal-ai/minimax-h3-turbo` (bare), `fal-ai/minimax-h3/*`, `fal-ai/minimax-h3-standard/*`, `fal-ai/minimax-h3-max/*`, `minimax/h3-max-turbo/reference-to-video`, `minimax/h3/regenerate-2k`, `minimax/h3/edit`, `minimax/h3/video-to-video`, `fal-ai/minimax/h3/*`.

| Endpoint id (POST `https://queue.fal.run/<id>`) | Mode | `resolution` enum / default | `duration` | `aspect_ratio` | Reference / frame inputs | Extra | Price (fal page, per output second) |
|---|---|---|---|---|---|---|---|
| `minimax/h3-max-turbo/text-to-video` | T2V | `480P`,`768P` / `768P` | int 5–15, default 5 | `21:9,16:9,4:3,1:1,3:4,9:16` / `16:9` | — | `prompt_expansion_mode` (balanced/quality), `seed`, `sync_mode`, `enable_safety_checker` | **Promo (until Sep 7): $0.00625 (480p) / $0.01 (768p). Regular: $0.025 / $0.04** |
| `minimax/h3-max-turbo/image-to-video` | I2V + first/last frame (also acts as T2V if `image_url` omitted) | `480P`,`768P` / `768P` | 5–15 | follows image (16:9 if no image) | `image_url` (first frame, optional), `end_image_url` (last frame) | same | same as above (INFERRED same as T2V; the page block is shared) |
| `minimax/h3-max/text-to-video` | T2V | `480P`,`768P` / `768P` | 5–15 | 6 ratios / `16:9` | — | same | **Promo: $0.0125 / $0.02. Regular: $0.05 (480p) / $0.08 (768p)** |
| `minimax/h3-max/image-to-video` | I2V / FL2V | `480P`,`768P` / `768P` | 5–15 | follows image | `image_url`, `end_image_url` | same | same as H3 Max T2V |
| `minimax/h3-max/reference-to-video` | Ref2V | `480P`,`768P` / `768P` | 5–15 | `adaptive` + 6 ratios / `adaptive` | `reference_image_urls[≤9]`, `reference_video_urls[≤3]`, `reference_audio_urls[≤3]`, ≤12 files total | output also returns `seed` | Output $0.08/s (768p) + token-billed references: first 4,096 tokens free, then $0.02 per 1k tokens. Image tokens = w×h/1024 (1024² = 1,024 tokens → first 4 free, then $0.02 each; 2048² = 4,096 tokens → first 1 free then $0.08). Video tokens depend on duration and OUTPUT resolution: 480p 5s = 14,430 tokens ($0.21 billable), 480p 10s = 28,860 ($0.50), 480p 15s = 43,290 ($0.78), 768p 5s = 37,296 tokens. Audio ≈ 80 tokens/s (15 s = 1,200 tokens = $0.024). Worked example on page: 5-s 768p with two 1024² images + one 5-s ref clip = $0.40 + $0.70 = **$1.10**. |
| `minimax/h3/text-to-video` | T2V (official model) | `480P`,`768P`,`2K`,`4K` / `2K` ("480P and 768P are native generation modes; 2K and 4K upscale a 768P base result") | 5–15 | 6 ratios / `16:9` | — | `prompt_expansion_mode` nullable: `fast`/`balanced`/`quality` (default `balanced`, "picks per request") | **$0.05 (480p) / $0.06 (768p) / $0.13 (2K) / $0.16 (4K)** |
| `minimax/h3/image-to-video` | I2V / FL2V | same 4 | 5–15 | follows image | `image_url`, `end_image_url` | same | same |
| `minimax/h3/reference-to-video` | Ref2V | same 4 | 5–15 | `adaptive` + 6 | 9 img / 3 vid / 3 aud, ≤12 | same | same per-second + "the first 5 reference images are free and each additional image costs $0.08" |
| `minimax/h3/text-to-video/lora`, `minimax/h3/image-to-video/lora` | + LoRA | same 4 | 5–15 | | + `loras[1..3]` {`path`, `weight_name?`, `scale` 0–4 default 1} | | $0.0625 / $0.075 / $0.1625 / $0.20 (search-result figure; page not re-verified) |
| `fal-ai/minimax-h3-turbo/text-to-video`, `/image-to-video`, `/reference-to-video` | as above | `480P`,`768P` / `768P` | 5–15 | as above | as above | identical schema to H3 Max Turbo / H3 Max ref | **No pricing rendered on page**; INFERRED alias of H3 Max Turbo |
| `minimax/hailuo-03/text-to-video`, `/image-to-video`, `/reference-to-video`, `fal-ai/minimax/hailuo-03/text-to-video`, `/image-to-video` | legacy | `2K` only | 5–15 | 6 ratios (T2V), adaptive (ref) | `image_url` REQUIRED on I2V, `end_image_url` optional | `prompt` maxLength **2000**; no seed/expansion/sync | not re-verified (older $0.26/s-of-2K launch pricing appears in fal marketing copy) |

Notes on pricing text quirks (VERIFIED, quoted from page HTML): the H3 Max pages carry two contradictory promo notes — "these are promotional launch rates — 50% off for a limited time. The discount ends September 1, after which 480p is $0.05/second and 768p is $0.08/second" and "these are promotional launch rates, 75% off for a limited time. The discount ends September 7, after which 480p is $0.05/second and 768p is $0.08/second". The H3 Max Turbo page says "$0.00625 per second at 480p, $0.01 per second at 768p … The discount ends September 7, after which 480p is $0.025/second and 768p is $0.04/second." Budget on the regular rates.

Latency (VERIFIED quotes): fal press release, Sept 1 2026: H3 Max "generates a five-second video in approximately three seconds of wall time, roughly 35x the throughput of the official MiniMax H3 endpoint"; orcarouter: "under 3 seconds for a 5-second 768p clip; about 15 seconds for a 15-second clip". `prompt_expansion_mode: "quality"` adds "up to ~30s". OpenRouter for the official `minimax/hailuo-3` (2K): "End-to-end latency (P50): 361.45 seconds". No published latency for `minimax/h3` on fal at 2K/4K (upscale step adds time — INFERRED).

fal's own capability blurbs (VERIFIED, page meta descriptions): `minimax/h3/text-to-video`: "generates video from a text prompt alone, rendering at 2K in durations from 5 to 15 seconds across seven aspect ratios." `minimax/h3/reference-to-video`: "generates 2K video from multimodal references up to 9 images for subject and style, 3 video clips for motion, and 3 audio clips each cited in the prompt by order, keeping subjects consistent while following the referenced motion and audio." H3 Max: "fal's H3 Max is a post-trained variant of MiniMax H3, tuned for stronger prompt adherence and better aesthetics while co-optimized with our custom inference stack for higher throughput with no compromises on output quality". fal/learn: 2K "puts 1440 pixels on the short edge for ratios between 16:9 and 9:16 and reaches roughly 3.7 megapixels on wider formats, for example 2976x1248 at 21:9."

Leaderboards (press release): "Design Arena currently ranks H3 Max #1 on its recent Image-to-Video leaderboard, with an Elo rating of 1,341"; Artificial Analysis "#1 on its Image-to-Video Leaderboard with Audio".

---

## (b) Exact input / output schemas per variant (VERIFIED from OpenAPI JSON)

Common to all fal H3-family endpoints:
- Queue status object: `status` ∈ `IN_QUEUE | IN_PROGRESS | COMPLETED`, `request_id`, `response_url`, `status_url`, `cancel_url`, `logs`, `metrics`, `queue_position`.
- Output `video` is a `File`: `{ url: string (required), content_type?: string, file_name?: string, file_size?: int }`.
- `prompt`: string, minLength 1, **maxLength 50000** on all `minimax/h3*` endpoints (2000 on the legacy `hailuo-03` slugs). MiniMax direct caps at 7,000 chars.

### `minimax/h3-max-turbo/text-to-video` — `H3MaxTurboTextToVideoInput`
```
prompt                 string   REQUIRED  1..50000 chars
duration               integer  default 5, min 5, max 15   "The duration of the video in seconds."
resolution             enum     ['480P','768P'] default '768P'   "The native generation resolution of the video."
aspect_ratio           enum     ['21:9','16:9','4:3','1:1','3:4','9:16'] default '16:9'
prompt_expansion_mode  string   REQUIRED, default 'balanced', examples ['balanced','quality']
                       "How much effort to spend rewriting the prompt before generation. 'balanced' returns in about a second. 'quality' spends up to ~30s on a richer prompt."
seed                   integer|null   "Random seed. A random seed is selected when omitted."
sync_mode              boolean  default false  "Return the generated video as base64 instead of a CDN URL."
enable_safety_checker  boolean  default true
```
Output `H3MaxTurboTextToVideoOutput`: `video: File` (required), `expanded_prompt: string|null` ("The prompt after expansion, as sent to the model. Null when prompt expansion was disabled, left the prompt unchanged, or was performed internally by MiniMax's hosted API."), `timings: {[k:string]: number}|null` ("'inference' is the DiT denoising time on the GPU backend. Null on routes that do not report backend timings.").

### `minimax/h3-max-turbo/image-to-video` — `H3MaxTurboImageToVideoInput`
Same as T2V minus `aspect_ratio`, plus:
```
image_url      string|null  "Optional URL of the image to use as the first frame. When provided, the output aspect ratio follows this image. When omitted, the request is handled as text-to-video (16:9 by default)."
end_image_url  string|null  "Optional URL of the image to use as the last frame, for first-to-last keyframe generation."
```
Output: `video`, `expanded_prompt`, `timings`.

### `minimax/h3-max/text-to-video` / `image-to-video`
Identical field sets to the Turbo equivalents (`H3MaxTextToVideoInput`, `H3MaxImageToVideoInput`).

### `minimax/h3-max/reference-to-video` — `H3MaxReferenceToVideoInput`
```
prompt                 string   REQUIRED  "Text prompt for video generation. Refer to reference assets by their modality and order in the reference lists: Image 1, Image 2, Video 1, Audio 1, and so on."
                       example: "Image 1 is the female protagonist. Image 2 is her small dog. Keep the woman and dog consistent with their respective reference images while they walk together through a sunlit garden."
duration               integer  5..15 default 5
resolution             enum ['480P','768P'] default '768P'
aspect_ratio           enum ['adaptive','21:9','16:9','4:3','1:1','3:4','9:16'] default 'adaptive'
reference_image_urls   string[] maxItems 9   "URLs of subject/style reference images, referenced in the prompt as Image 1, Image 2, and so on. Reference images, videos, and audio clips must add up to at most 12 files."
reference_video_urls   string[] maxItems 3   "URLs of motion/reference video clips (2-15 seconds each, combined duration at most 15 seconds), referenced in the prompt as Video 1, Video 2, and so on. ..."
reference_audio_urls   string[] maxItems 3   "URLs of reference audio clips (2-15 seconds each, combined duration at most 15 seconds), referenced in the prompt as Audio 1, Audio 2, and so on. Audio cannot be the only reference input; provide at least one reference image or video with it. ..."
prompt_expansion_mode  string REQUIRED default 'balanced' ['balanced','quality']
seed, sync_mode, enable_safety_checker  as above
```
Output `H3MaxReferenceToVideoOutput`: `video`, `expanded_prompt`, `seed: integer` (required, "Base seed for reproducing the generation."), `timings`.

### `minimax/h3/text-to-video` — `H3TextToVideoInput` (official model on fal)
```
prompt                 string REQUIRED 1..50000
duration               integer 5..15 default 5
resolution             enum ['480P','768P','2K','4K'] default '2K'
                       "480P and 768P are native generation modes; 2K and 4K upscale a 768P base result."
aspect_ratio           enum ['21:9','16:9','4:3','1:1','3:4','9:16'] default '16:9'
prompt_expansion_mode  string|null default 'balanced', examples ['fast','balanced','quality']
                       "'fast' returns in about a second. 'balanced' picks per request. 'quality' spends up to ~30s on a richer prompt."
seed                   integer|null
sync_mode              boolean default false
enable_safety_checker  boolean default true
```
Output `H3TextToVideoOutput`: `video`, `expanded_prompt` (no `timings`, no `seed`).

### `minimax/h3/image-to-video` — `H3ImageToVideoInput`
As T2V minus `aspect_ratio`, plus `image_url` (nullable; T2V fallback when omitted) and `end_image_url`.

### `minimax/h3/reference-to-video` — `H3ReferenceToVideoInput`
As `h3-max/reference-to-video` but `resolution` enum `['480P','768P','2K','4K']` default `'2K'`, `prompt_expansion_mode` nullable with `fast|balanced|quality`. Output: `video`, `expanded_prompt`.

### `minimax/h3/text-to-video/lora`, `minimax/h3/image-to-video/lora`
As `minimax/h3/*` plus:
```
loras  LoRAInput[]  REQUIRED, minItems 1, maxItems 3
  path         string REQUIRED  "URL or HuggingFace repo id (owner/repo) of the LoRA weights."
  weight_name  string|null      "Only used when `path` is a HuggingFace repo and it holds more than one LoRA."
  scale        number default 1, min 0, max 4
```

### Legacy `minimax/hailuo-03/*` and `fal-ai/minimax/hailuo-03/*`
```
prompt         string REQUIRED 1..2000
duration       integer 5..15 default 5
resolution     string default '2K'  "Only 2K is currently supported."
aspect_ratio   (T2V) 6 ratios default '16:9'; (ref) adaptive + 6
image_url      (I2V) string REQUIRED; end_image_url string|null
reference_*_urls (ref) as above, no 12-file note
```
Output: `video` only.

### Fields that do NOT exist on any fal H3 endpoint (VERIFIED by schema absence)
`negative_prompt`, `prompt_optimizer` (the equivalent is `prompt_expansion_mode`), `fps`, `audio`/`enable_audio` toggle (audio is always generated), `camera_control`, `num_frames`, `guidance_scale`, `steps`, `watermark`. Negative direction must be written inside `prompt` as prose.

### MiniMax direct API (VERIFIED from platform.minimax.io OpenAPI `.md`)
`POST https://api.minimax.io/v2/video_generation`, `Authorization: Bearer <API_KEY>`, `Content-Type: application/json`.
```
model       enum ['MiniMax-H3','MiniMax-H3-Max']  REQUIRED
content     ContentItem[]  REQUIRED; must include one non-empty {type:'text', text:'≤7000 chars'}
  ContentItem: { type: 'text'|'image_url'|'video_url'|'audio_url',
                 text?, image_url?:{url}, video_url?:{url}, audio_url?:{url},
                 role?: 'first_frame'|'last_frame'|'reference_image'|'reference_video'|'reference_audio' }
  url forms: public URL | mm_file://{file_id} | data:<mime>;base64,...   (body ≤ 64 MB)
resolution  enum ['480P','768P','2K'] REQUIRED   (H3: 768P|2K; H3-Max: 480P|768P, 2K unsupported)
duration    integer 4..15 REQUIRED              (H3: 4–15; H3-Max: 5–15)
ratio       enum ['adaptive','21:9','16:9','4:3','1:1','3:4','9:16'] default 'adaptive'
            T2V: REQUIRED and cannot be 'adaptive'. I2V: always adaptive (follows image). Ref: optional.
callback_url string (optional) — server first POSTs a `challenge` you must echo within 3 s; then POSTs task status changes with the same body as Query Task. Status values: queued, running, succeeded, failed, cancelled.
```
Rules: "Image-to-video and reference-to-video are mutually exclusive"; `last_frame` "must be paired with first_frame"; "MiniMax-H3-Max … Supports text-to-video and image-to-video (first / last frame) only; middle frames and reference-to-video … are not supported".
Input limits: images JPG/JPEG/PNG/WEBP/HEIC/HEIF ≤30 MB, 256–5760 px, w/h 0.4–2.5, first ≤1, last ≤1, reference ≤9; videos MP4/MOV, H.264/H.265, AAC/MP3 audio, ≤50 MB, ≤3 clips, 2–15 s each, total ≤15 s, fps 23.976–60; audio WAV/MP3 ≤15 MB, ≤3, 2–15 s each, total ≤15 s.
Response: `{"task_id": "424010985738629"}`. Errors are OpenAI-style: 400 `bad_request_error` (e.g. "content must include a non-empty text item (prompt is required) (2013)"), 401 `authorized_error` (1004), 402 `insufficient_balance_error` (1008), 422 `unprocessable_entity_error` ("video description contains sensitive content (1026)"), 429 `rate_limit_error` (1002), 500 `server_error` (1000), 529 `overloaded_error`.
Query: `GET https://api.minimax.io/v2/query/video_generation/{task_id}` → `task.status` ∈ queued/running/succeeded/failed/cancelled, `task.content.url` (download; "Video output URLs are time-limited, so download or store them promptly"), `task.usage {total_seconds,input_seconds,output_seconds,input_image_count}`, `task.ratio`, `task.task_type` ∈ generation/regeneration/context_ir. Tasks queryable for 7 days. Recommended polling interval in the official sample: 10 s. Also `GET /v2/list/...` (List Tasks) and cancel/delete endpoints.
Sibling endpoints: `POST /v2/h3_context_ir` (returns an enhanced prompt only, in `content.prompt`; same `content[]` input; billed $0.90/M in, $3.60/M out) and `POST /v2/video_regeneration` (768P→2K; by `source_task_id` [whitelist] or `content[{type:'video_url',role:'base_video'}]`; $0.05/s output).
Legacy v1 `/v1/video_generation` (Hailuo 2.3 / 02 / T2V-01-Director with `[Truck left]`-style bracket commands, `prompt_optimizer`, `fast_pretreatment`) is a different API generation and does not apply to H3.

---

## (c) Queue / API mechanics and Node TypeScript snippets (VERIFIED from fal docs `.md`)

Key facts:
- Auth: `Authorization: Key $FAL_KEY` (REST). SDKs read `FAL_KEY` from env automatically; or `fal.config({ credentials })`. Keys have `API` or `ADMIN` scope. Never ship the key to the browser — use `@fal-ai/server-proxy` (`createRouteHandler()` in Next.js) and `fal.config({ proxyUrl: "/api/fal/proxy" })`.
- Base URLs: sync `https://fal.run/<id>` (no retries; avoid for video), queue `https://queue.fal.run/<id>`; status `GET …/requests/{request_id}/status?logs=1`; SSE stream `…/status/stream?logs=1`; result `GET …/requests/{request_id}`; cancel `PUT …/requests/{request_id}/cancel` (202 `CANCELLATION_REQUESTED`, 400 `ALREADY_COMPLETED`, 404 `NOT_FOUND`).
- Queue guarantees: "Requests in the queue are never dropped … There is no queue size limit"; failures (503/504/connection) are "retried up to 10 times"; 5xx failures are not billed; model fallbacks may reroute after 5 failed retries (disable per request with header `x-app-fal-disable-fallback`); disable retries with `X-Fal-No-Retry: 1`.
- Concurrency: "Every new account starts with a concurrency limit of 2 concurrent requests … Self-serve limits scale up to 40 concurrent requests" based on paid invoices in the last four weeks; only `IN_PROGRESS` counts; queued requests wait (no cap on requeues); per-endpoint limits may exist on high-demand models; >40 via sales. Raw HTTP 429 with type `concurrent_requests_limit` and header `X-Fal-needs-retry: 1` → exponential backoff.
- Timeouts: `startTimeout` (server, header `X-Fal-Request-Timeout`, 504 + `X-Fal-Request-Timeout-Type: user` if a runner never starts before the deadline); `timeout` ms on `subscribe` (client-side only); app `request_timeout` default 3600 s.
- Priority: `priority: "low"` (header `X-Fal-Queue-Priority`) — deprioritizes vs all users of a shared model; only useful on your own apps.
- Routing hint: `hint` (header `X-Fal-Runner-Hint`) for runner affinity.
- Files: `fal.storage.upload(File)` → `https://v3b.fal.media/files/b/{prefix}/{filename}`; multipart above 90 MB (JS) / 100 MB (Py); public by default; any public/presigned URL also works; data URIs accepted but discouraged.
- Retention: request JSON payloads 30 days (`X-Fal-Store-IO: 0` to opt out); CDN media retention configurable via header `X-Fal-Object-Lifecycle-Preference: {"expiration_duration_seconds": 3600}` (or `null`); download outputs you need to keep.
- Webhooks: pass `webhookUrl` (SDK) or `?fal_webhook=` (REST). Payload `{request_id, gateway_request_id, status: "OK"|"ERROR", payload | null, error?, payload_error?}`. Must reply 2xx; 15 s first-attempt timeout, 120 s on retries; retried with backoff "until the stored result expires — about 1 hour after the request completes, or about 6 minutes for results of 10 KB or more — up to a maximum of 31 retries"; redirects (3xx) are permanent failures; private/loopback IPs dropped. Verify signatures: headers `X-Fal-Webhook-Request-Id`, `X-Fal-Webhook-User-Id`, `X-Fal-Webhook-Timestamp` (±300 s), `X-Fal-Webhook-Signature` (hex ED25519); message = `request_id\nuser_id\ntimestamp\nsha256hex(body)`; keys from `https://rest.fal.ai/.well-known/jwks.json` (cache ≤24 h). Webhook source IPs listed at `https://api.fal.ai/v1/meta` → `webhook_ip_ranges`.

### Node/TypeScript: install and configure
```bash
npm install @fal-ai/client
export FAL_KEY="..."
```
```ts
import { fal } from "@fal-ai/client";
// fal.config({ credentials: process.env.FAL_KEY }); // only if env var is not visible
```

### Typed inputs (hand-written from the OpenAPI schemas)
```ts
export type H3Res = "480P" | "768P";
export type H3AspectRatio = "21:9" | "16:9" | "4:3" | "1:1" | "3:4" | "9:16";

export interface H3MaxT2VInput {
  prompt: string;                          // 1..50000 chars
  duration?: number;                       // 5..15, default 5
  resolution?: H3Res;                      // default "768P"
  aspect_ratio?: H3AspectRatio;            // default "16:9"
  prompt_expansion_mode?: "balanced" | "quality"; // default "balanced"
  seed?: number | null;
  sync_mode?: boolean;                     // default false
  enable_safety_checker?: boolean;         // default true
}
export interface H3MaxI2VInput extends Omit<H3MaxT2VInput, "aspect_ratio"> {
  image_url?: string | null;               // first frame; omit => T2V 16:9
  end_image_url?: string | null;           // last frame
}
export interface H3MaxRefInput extends Omit<H3MaxT2VInput, "aspect_ratio"> {
  aspect_ratio?: "adaptive" | H3AspectRatio; // default "adaptive"
  reference_image_urls?: string[];         // ≤9, cite as "Image 1", "Image 2"…
  reference_video_urls?: string[];         // ≤3, 2–15 s each, ≤15 s total, "Video 1"…
  reference_audio_urls?: string[];         // ≤3, needs ≥1 image or video, "Audio 1"…
}
export interface H3VideoOutput {
  video: { url: string; content_type?: string | null; file_name?: string | null; file_size?: number | null };
  expanded_prompt?: string | null;
  timings?: Record<string, number> | null; // e.g. { inference: 2.9 }
  seed?: number;                           // reference-to-video only
}
```

### Simplest blocking call: `fal.subscribe` (queue-backed, auto-polls, server-side 429 handling)
```ts
const result = await fal.subscribe("minimax/h3-max-turbo/text-to-video", {
  input: {
    prompt: "…",
    duration: 8,
    resolution: "768P",
    aspect_ratio: "9:16",
    prompt_expansion_mode: "balanced",
  } satisfies H3MaxT2VInput,
  logs: true,
  timeout: 10 * 60_000,                    // client-side deadline in ms (server keeps running)
  onQueueUpdate: (u) => {
    if (u.status === "IN_QUEUE") console.log("queue position", u.queue_position);
    if (u.status === "IN_PROGRESS") u.logs?.forEach((l) => console.log(l.message));
  },
});
const out = result.data as H3VideoOutput;
console.log(out.video.url, out.expanded_prompt, out.timings, result.requestId);
```

### Fire-and-forget with `fal.queue.submit` + polling/streaming (for batch pipelines)
```ts
const { request_id } = await fal.queue.submit("minimax/h3-max/image-to-video", {
  input: {
    prompt: "…",
    image_url: firstFrameUrl,
    end_image_url: lastFrameUrl,           // optional FL2V
    duration: 6,
    resolution: "768P",
  } satisfies H3MaxI2VInput,
  startTimeout: 900,                       // seconds; server returns 504 if no runner starts by then
  priority: "normal",
});

// Option A: poll
let status = await fal.queue.status("minimax/h3-max/image-to-video", { requestId: request_id, logs: true });
while (status.status !== "COMPLETED") {
  await new Promise((r) => setTimeout(r, 3000));
  status = await fal.queue.status("minimax/h3-max/image-to-video", { requestId: request_id, logs: true });
}
// Option B: SSE stream
for await (const s of await fal.queue.streamStatus("minimax/h3-max/image-to-video", { requestId: request_id, logs: true })) {
  if (s.status === "COMPLETED") break;
}
const res = await fal.queue.result("minimax/h3-max/image-to-video", { requestId: request_id });
const out = res.data as H3VideoOutput;
```
Cancel: `await fal.queue.cancel(endpoint, { requestId })`.

### Reference-to-video with uploads
```ts
import { readFile } from "node:fs/promises";
const img = new File([await readFile("hero.png")], "hero.png", { type: "image/png" });
const clip = new File([await readFile("motion.mp4")], "motion.mp4", { type: "video/mp4" });
const voice = new File([await readFile("voice.wav")], "voice.wav", { type: "audio/wav" });
const [imgUrl, clipUrl, voiceUrl] = await Promise.all([img, clip, voice].map((f) => fal.storage.upload(f)));

const r = await fal.subscribe("minimax/h3-max/reference-to-video", {
  input: {
    prompt: "Use Image 1 only for the presenter's face, hair and outfit. Use Video 1 only for camera movement and pacing. Use Audio 1 only for the presenter's vocal timbre; speak the dialogue written here, not the words in Audio 1. …",
    reference_image_urls: [imgUrl],
    reference_video_urls: [clipUrl],
    reference_audio_urls: [voiceUrl],
    aspect_ratio: "9:16",
    duration: 10,
    resolution: "768P",
  } satisfies H3MaxRefInput,
});
```

### Webhook flow (Express) with signature verification
```ts
const { request_id } = await fal.queue.submit("minimax/h3-max-turbo/text-to-video", {
  input: { prompt: "…", duration: 5 },
  webhookUrl: "https://example.com/api/fal/webhook",   // must be final https URL; no redirects; public IP
});
```
```ts
import express from "express";
import crypto from "node:crypto";
import sodium from "libsodium-wrappers";
const app = express();
let jwks: any[] = []; let jwksAt = 0;
async function keys() {
  if (!jwks.length || Date.now() - jwksAt > 86_400_000) {
    jwks = (await (await fetch("https://rest.fal.ai/.well-known/jwks.json")).json()).keys ?? []; jwksAt = Date.now();
  }
  return jwks;
}
app.post("/api/fal/webhook", express.raw({ type: "application/json" }), async (req, res) => {
  await sodium.ready;
  const h = (n: string) => req.header(n) ?? "";
  const ts = Number(h("x-fal-webhook-timestamp"));
  if (Math.abs(Date.now() / 1000 - ts) > 300) return res.sendStatus(400);
  const msg = Buffer.from([h("x-fal-webhook-request-id"), h("x-fal-webhook-user-id"), h("x-fal-webhook-timestamp"),
    crypto.createHash("sha256").update(req.body).digest("hex")].join("\n"), "utf8");
  const sig = Buffer.from(h("x-fal-webhook-signature"), "hex");
  const ok = (await keys()).some((k) => { try { return sodium.crypto_sign_verify_detached(sig, msg, Buffer.from(k.x, "base64url")); } catch { return false; } });
  if (!ok) return res.sendStatus(401);
  const body = JSON.parse(req.body.toString());        // { request_id, gateway_request_id, status:"OK"|"ERROR", payload, error? }
  res.sendStatus(200);                                  // ack fast; fal retries up to 31 times on non-2xx
  // idempotent handling keyed by body.request_id …
});
```

### Raw REST (curl) equivalents
```bash
curl -X POST "https://queue.fal.run/minimax/h3-max-turbo/text-to-video?fal_webhook=https://example.com/hook" \
  -H "Authorization: Key $FAL_KEY" -H "Content-Type: application/json" \
  -H 'X-Fal-Object-Lifecycle-Preference: {"expiration_duration_seconds": 86400}' \
  -d '{"prompt":"…","duration":5,"resolution":"768P","aspect_ratio":"16:9","prompt_expansion_mode":"balanced"}'
curl "https://queue.fal.run/minimax/h3-max-turbo/text-to-video/requests/$ID/status?logs=1" -H "Authorization: Key $FAL_KEY"
curl "https://queue.fal.run/minimax/h3-max-turbo/text-to-video/requests/$ID" -H "Authorization: Key $FAL_KEY"
```

### Python (for completeness)
```python
import fal_client
h = fal_client.submit("minimax/h3-max/text-to-video", arguments={"prompt": "…", "duration": 5}, webhook_url=None)
for ev in h.iter_events(with_logs=True): ...
out = h.get()               # {"video": {"url": ...}, "expanded_prompt": ..., "timings": ...}
url = fal_client.upload_file("hero.png")
```

### MiniMax direct (TypeScript, no SDK)
```ts
const base = "https://api.minimax.io";
const headers = { Authorization: `Bearer ${process.env.MINIMAX_API_KEY}`, "Content-Type": "application/json" };
const { task_id } = await (await fetch(`${base}/v2/video_generation`, { method: "POST", headers, body: JSON.stringify({
  model: "MiniMax-H3-Max", resolution: "768P", duration: 8, ratio: "9:16",
  content: [{ type: "text", text: "…≤7000 chars…" }],
}) })).json();
let task: any;
do { await new Promise(r => setTimeout(r, 10_000));
     task = (await (await fetch(`${base}/v2/query/video_generation/${task_id}`, { headers })).json()).task;
} while (!["succeeded","failed","cancelled"].includes(task.status));
// task.content.url (time-limited) ; task.usage.output_seconds
```
Note: MiniMax's Token Plan "Subscription Key" is NOT usable here; see §(g).

---

## (d) Prompt-engineering playbook

### d.1 The official prompt grammar (VERIFIED — `skills/h3-prompt-writing/references/base-en.txt` and `ref-en.txt` in github.com/MiniMax-AI/MiniMax-H3; same files ship as `docs/VIDEO_PROMPT_WRITING_GUIDE_base_en.md` / `_ref_en.md` on HF)

This is the format H3-Base is trained to consume. Hosted endpoints (MiniMax and fal) run "H3-Context-IR" (a hosted LLM rewriter) or fal's `prompt_expansion_mode` to convert free text into it; you can also write it yourself, and fal returns what was sent in `expanded_prompt` so you can inspect/learn from it. Community testing (dreampixelforge, deapi, HF discussion #28) reports that writing this structure directly gives the most deterministic control, especially for dialogue and timing.

Modes: **T2VA** (text), **I2VA** (first frame), **FL2VA** (first+last), **L2VA** (last frame only — MiniMax direct only; fal has no last-frame-only field), **Ref2VA** (references).

Part one — alignment line (keyframe modes only, must be the first line, then one blank line):
```
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.
```
FL2VA:
```
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.
```
Part two — three core fields, exact names, this order:
```
integrated_multimodal_description: [Shot 1] ...
overall_soundscape: ...
non_diegetic_music: ...
```
Rules (quoted/condensed from base-en.txt):
- `[Shot 1]` has no timestamp; later shots: `[Shot 2] At 00:03.500, the camera cuts to...` with strictly increasing times inside the duration. Cut verbs: `the camera cuts to`, `the shot cuts to`, `the shot transitions to`, `the shot changes to`, `the shot switches to`; dissolve/fade/wipe only when requested. "A cut should introduce new information … If only the distance or a slight angle needs to change, prefer camera motion."
- Open `[Shot 1]` with style + initial composition: `Cinematic`, `live-action`, `2D-animated`, `3D CG`, `claymation`, `watercolor`, `vintage film`.
- Camera motion vocabulary (**this is the official camera syntax; the old bracket `[Push in]`/`[Pan left]` Director tokens belong to the v1 Hailuo API and are not H3's format**): motion types `Zoom In / Zoom Out`, `Push In / Pull Out`, `Pan Left / Pan Right`, `Truck Left / Truck Right`, `Tilt Up / Tilt Down`, `Pedestal Up / Pedestal Down`, `Arc Shot`, `Tracking Shot`, `Static Shot`, `Shake Slightly / Shake Strongly`, `POV`, `Roll Clockwise / Roll Counterclockwise`; amplitude `with small amplitude` / `with large amplitude`; speed `at slow speed` / `at fast speed`. Write as prose: "The camera pushes in with small amplitude at slow speed toward the folded letter in her hands." Not stacked tags.
- Speakers: stable IDs `(S1)`, `(S2)`, compound `(S1,S2)`; describe voice on first appearance (age, gender, pitch, timbre, rate, accent, on/off-screen). Dialogue only inside `<d>[Language] ...</d>`, verbatim, untranslated: `The young woman with a quiet, breathy voice (S1) says: <d>[English] I get off at the next station.</d>`
- Voiceover: "use the exact phrase `says in an off-screen voiceover`. Immediately after every voiceover `<d>` block, state that the corresponding on-screen character's lips remain closed": `The man (S1) says in an off-screen voiceover: <d>[English] I still remember that road.</d> while his lips remain completely closed.`
- Dialogue across a cut: `<scenetrans>` at both sides + "continues seamlessly across the cut"; truncated by video end: `<cutoff>`.
- On-screen text: put visible text in English double quotes, verbatim, untranslated: `A red neon sign reading "营业中" glows above the doorway.`
- `overall_soundscape`: 1–4 sentences, ambience + physical + non-verbal human sounds; no dialogue/music here; `N/A` only for total silence.
- `non_diegetic_music`: 1–3 sentences, instrumentation/tempo/rhythm/dynamics, "do not use abstract mood words"; `N/A` when none. Diegetic music (radio, singing) goes in the description instead.
- Ref2VA uses six sections in order: `subject_definitions`, `summary`, `retention_analysis`, `detailed_description`, `overall_soundscape`, `non_diegetic_music`. Labels `<Subject N>`, `<Picture N>`, `<Video N>`, `<Audio N>` (independent numbering). `summary` starts with a task-type prefix like `[reference generation + audio reference]` (types: keyframe completion, reference generation, video editing, video continuation, audio reuse, audio reference). `retention_analysis` markers for visuals: `fully_preserved`, `partially_preserved`, `attribute_transfer`, `weak_reference`; for audio: `fully_copy`, `partially_copy`, `reference`, `weak_reference`. `detailed_description` "normally 350-500 English words" for generation tasks; style opening sentence before `[Shot 1]`.
- SKILL.md tips: "Always match the total duration of the description to the requested video length (4–15 seconds)"; "Prefer concrete visual and audio details over abstract words like 'cinematic' or 'beautiful'".

On fal, references are cited as `Image 1`, `Video 1`, `Audio 1` (schema text) in free-form prompts; if you write the official Ref2VA format yourself use `<Picture N>`/`<Video N>`/`<Audio N>` labels — the fal expander maps by order. (INFERRED mapping; the schema only documents the "Image N" convention.)

### d.2 What the free-text (non-official-format) prompts that work have in common (COMMUNITY, converging across fal/learn, atlascloud "45 official prompts", Krea, reapi, kapwing, hackernoon, morphed, awesome README)

1. **Assign a job to every reference** (fal's #1 technique): "Use Image 1 for the overall mood, location, and film texture; Image 2 for the talent; Image 3 for the bag; and Image 4 for the closing brand mark." Undefined references "create contests" (Krea).
2. **Timecoded shot list** for anything beyond one beat: `[0–3s] … [3–7s] …` or `00:00–00:02 —`. fal: "MiniMax H3 follows the structure, and it keeps the pacing from drifting into a slideshow." atlascloud: without a timeline you get "one idea stretched over full duration". Budget ≈ one cut per 3 s, ≥3 s per shot (deapi).
3. **Direct the audio as a separate layer** (dialogue / SFX tied to actions / ambience / music with instrumentation + timing). "Silence should be stated. Without 'no music' or 'no dialogue,' the model may fill an empty sound bed." (hackernoon). atlascloud: "No audio block → model auto-generates unwanted room tone."
4. **Negative list at the end** — unusually effective: "No soft dissolves or fluid morphs." "Do not introduce Chinese text, garbled characters, or misspellings." "No subtitles, extra people, duplicate cans, added logos, or morphing." atlascloud: "Blocks 5 and 6 [text spelled out, negative list] are free … and they are where most of the quality lives."
5. **Spell every on-screen word literally in quotes**, whitelist the allowed words, then forbid all others: 'Render only that exact title. No other text, no misspellings, no logos, no additional letters, no subtitles.' Text either renders cleanly or becomes "letter-shaped noise" (atlascloud/rundiffusion).
6. **Lock identity by listing preservable features** ("Preserve the half-up long black hair, openwork silver crown, indigo ribbon…"), separately from motion.
7. **One camera move per shot**, written as physical camera language (dolly/track/pan/tilt/orbit/handheld/locked-off/rack focus). "a 'dolly in while orbiting, craning up, and whip-panning' shot is usually a request for conflict" (hackernoon). Morphed: "One camera move per clip. Stacking … degrades into drift."
8. **Describe actions as trajectories** (start state → movement → end state) and **observable behaviour instead of mood** ("her gaze is fixed downward, her fingers grip the table edge").
9. **Chronological connectors** ("first, then, as, finally") "changed outcomes more than any other single edit" (morphed).
10. **Edits = list of substitutions + what must stay stable** (fal): "Replace the newspaper with a green hardcover book; replace the chair with a red sofa; … Keep the actor's grip, walking pace, shadow…"
11. **Dialogue budget**: ≈2.5 words/s (deapi); "a five-second shot usually cannot support a long paragraph of dialogue" (rundiffusion). One speaker per shot performs best.
12. **Repetition stabilises** (evolink ABCD): identical LETTER→SOUND→OBJECT loop four times "is the strongest stabilizer H3 has".
13. **Length**: fal/MiniMax cap 7,000 chars (fal schema allows 50k but MiniMax expander/API cap is 7,000 — treat 7k as the practical ceiling). atlascloud found official showcase prompts median ≈130 chars when references carry the load, up to 657–858 chars text-only; dreampixelforge recommends 300–700 words in official format.
14. **Test at 5 s first**, then extend (morphed); iterate one variable at a time (minimax-h3.app).
15. For >15 s, chain clips: last frame of clip N → `image_url` of clip N+1 (FL2V), cut on beats, keep an identical style header, "Lock one master audio track for the whole piece and align the clips to it" (dreampixelforge). Scenario.com: "Duration capped at 15 seconds with no extend-to-30s option".

Practical structure for explainers (synthesised from official skills + community): STYLE CONTRACT → (references + jobs) → TIMELINE with per-beat narration in quotes and `[Ns–Ms]` → CAMERA (one move per beat, or "locked off") → AUDIO (narrator voice description, SFX per beat, music bed or `no music`) → TEXT whitelist in quotes → NEGATIVE list. Then either send as-is (fal `balanced`/`quality` expansion) or convert into the three-field official format with `(S1) says in an off-screen voiceover … while … lips remain completely closed` for narration.

### d.3 Verbatim example prompts (18)

**1. Official T2VA (base-en.txt Case 1) — dialogue + cut carry-over. Params: 4–15 s any ratio; written for ~8 s.**
```
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a medium-wide shot frames a baker opening the shutters of a small street bakery before sunrise. The camera pushes in with small amplitude at slow speed as the middle-aged baker with a calm, slightly raspy voice (S1) places a fresh loaf on the wooden counter and says: <d>[English] First batch of the morning.</d> [Shot 2] At 00:05.000, the camera cuts to a close-up of steam rising from the sliced bread while the baker's final words carry over from the previous shot.

overall_soundscape: Wooden shutters scrape open over a quiet street as trays clink softly inside the bakery. The doorbell rings once, followed by light footsteps and the crisp sound of bread being sliced.

non_diegetic_music: A soft acoustic-guitar pattern at a moderate tempo, joined by sparse upright-bass notes and a gentle fade at the end.
```

**2. Official I2VA (Case 2) — first-frame anchor.**
```
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, the young woman shown in <Picture 1> remains beside the rain-covered train window, preserving her appearance, clothing, seat position, and the carriage layout. The camera trucks right with small amplitude at slow speed as she lifts her gaze from the folded letter toward the passing city lights. Her reflection moves across the glass while the quiet, breathy young woman (S1) says: <d>[English] I get off at the next station.</d> She folds the letter along its existing crease.

overall_soundscape: The train wheels produce a steady metallic rhythm beneath a low ventilation hum. Rain ticks against the window while paper rustles softly in her hands.

non_diegetic_music: Sustained cello notes at a slow tempo with widely spaced piano tones, gradually decreasing in volume.
```

**3. Official FL2VA (Case 3) — 8-second single shot between two frames.**
```
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the 8.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, a rain-soaked cyclist begins in the position and framing established by Picture 1, holding a closed black umbrella beside a silver bicycle. The camera pulls out with small amplitude at slow speed as she releases the bicycle handle, raises the umbrella above her shoulder, and presses the runner upward until the canopy opens. Water rolls from the expanding fabric while she steps beneath it, rotates the handle into the final angle, and settles into the pose, spacing, and composition established by Picture 2 at the end of the shot.

overall_soundscape: Rain falls steadily on the pavement, followed by the metallic click of the umbrella runner and the soft snap of the canopy opening. Water drips from the bicycle frame as distant traffic passes.

non_diegetic_music: N/A
```

**4. Official L2VA (Case 4) — 6-second, converge on last frame (MiniMax direct only).**
```
How the reference pictures align with the target video — <Picture 1> (from [Shot 1]) aligns with the 6.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, a close shot begins with an intact drinking glass near the edge of a dark wooden table, while the same hand and sleeve visible in <Picture 1> approach from the right. The camera pushes in with small amplitude at slow speed as the fingertips strike the rim. The glass tips, falls, and hits the floor with a sharp impact; cracks spread through it as fragments slide outward. Toward the end, the moving pieces lose momentum and settle into the exact broken arrangement, hand position, camera angle, lighting, and final composition established by <Picture 1>.

overall_soundscape: Fingertips tap the glass before it scrapes across the tabletop, falls, and breaks with a sharp crash. Small fragments scatter and gradually stop sliding across the floor.

non_diegetic_music: A low electronic pulse at a slow tempo, ending immediately after the glass breaks.
```

**5. Official Ref2VA complete example (ref-en.txt §7) — 4 images + 2 videos + 1 audio, three-shot sitcom with two speakers and voice-timbre reference.**
```
subject_definitions:
<Subject 1> is the coffee-shop environment in <Picture 1>, featuring an exposed brick wall, an orange tufted sofa with patterned pillows, a neon sign, and a wooden coffee table.
<Subject 2> is the fluffy white Samoyed in <Picture 2>, <Picture 3>, and <Picture 4>, with thick white fur, pointed ears, a dark nose, and a curved tail.
<Subject 3> is the young blonde woman in <Video 1>, with long blonde hair and a light-pink button-down shirt with rolled-up sleeves.
<Subject 4> is the young man in <Video 2>, with short wavy brown hair and a dark-grey hoodie with drawstrings.
<Audio 1> is the voice-timbre reference for <Subject 3> (S1), containing a spoken English vocal layer.

summary:
[reference generation + audio reference] The target video shows <Subject 3> eating a cookie in <Subject 1>. <Subject 4> enters with <Subject 2>, which lunges toward the cookie. The three-shot exchange uses <Audio 1> as the voice-timbre reference for <Subject 3> and ends with a canned audience laugh.

retention_analysis:
<Subject 1> (appears in [Shot 1], [Shot 2], [Shot 3]): fully_preserved - the exposed brick wall, orange tufted sofa, patterned pillows, neon sign, and wooden coffee table are retained.
<Subject 2> (appears in [Shot 1], [Shot 2]): fully_preserved - the Samoyed's thick white fur, pointed ears, dark nose, and curved tail are retained.
<Subject 3> (appears in [Shot 1], [Shot 2], [Shot 3]): fully_preserved - the blonde woman's identity, long hair, and light-pink shirt are retained.
<Subject 4> (appears in [Shot 1], [Shot 2]): fully_preserved - the young man's short wavy brown hair and dark-grey hoodie are retained.
<Audio 1>: reference - its vocal timbre guides the dialogue delivery of <Subject 3> without copying the original signal.

detailed_description:
The target video uses a realistic multi-camera sitcom style with warm indoor lighting.
[Shot 1] A medium shot establishes <Subject 1>, the coffee shop with its exposed brick wall, orange tufted sofa, patterned pillows, neon sign, and wooden coffee table. <Subject 3> (S1), the young woman with long blonde hair and a light-pink button-down shirt with rolled-up sleeves, sits on the sofa holding a chocolate-chip cookie. From the left, <Subject 4>, the young man with short wavy brown hair and a dark-grey hoodie with drawstrings, enters holding the leash of <Subject 2>, the thick-furred white Samoyed with pointed ears, a dark nose, and a curved tail. The dog lunges toward the cookie and pulls the leash taut. <Subject 3> (S1) jerks her hand back and, using the clear youthful voice timbre referenced from <Audio 1>, exclaims with light annoyance, <d>[English] Hey! Watch your dog!</d> She closes her lips and guards the cookie while <Subject 4> pulls the dog back.
[Shot 2] At 00:03.000, the shot cuts to a close-up of <Subject 4> (S2), the young man in the dark-grey hoodie from Shot 1, sitting beside <Subject 3> on the sofa and holding <Subject 2> securely in his arms. <Subject 4> (S2) says in a casual young male voice with a playful tone and an easy conversational pace, <d>[English] He just likes cookies more than me.</d> He closes his mouth into an apologetic smile and strokes the dog's thick white fur.
[Shot 3] At 00:05.000, the shot cuts to a close-up of <Subject 3> (S1), the blonde woman in the light-pink shirt from Shot 1. Her annoyance softens as she looks toward the Samoyed. <Subject 3> (S1) replies in the same clear youthful voice referenced from <Audio 1> with an amused cadence, <d>[English] Well, he has good taste at least.</d> She smiles and raises the cookie in a small toast-like gesture. A classic canned audience laugh begins immediately after the line and continues through the final frame.

overall_soundscape:
Soft indoor coffee-shop room tone continues throughout the scene.

non_diegetic_music:
N/A
```

**6. Official expander output (H3-Context-IR docs) — what a one-line prompt becomes. Input: "Epic space-opera theatrical teaser: a female captain stands alone before a massive observation window as the last fleet gathers and jumps away in a blinding flash, the bridge shaking, leaving her behind." (duration 5, ratio 16:9). Output (truncated in the docs):**
```
integrated_multimodal_description: [Shot 1] Cinematic, wide shot with a slow push in on a female captain standing center frame with her back to the camera. She has a slender build and short, swept-back silver hair, wearing a crisp, dark navy-blue futuristic military uniform adorned with rigid silver epaulets. Before her stretches a colossal, curved glass observation window dominating the dimly lit starship bridge. The interior features sleek metallic consoles on the left and right emitting soft cyan light. Outside the window, a massive fleet of dark-grey, heavily armored dreadnoughts and cruisers is assembling against a backdrop of a swirling deep-purple and magenta nebula. The rear thrusters of the distant ships glow intensely with fiery orange light. [Shot 2] At 00:02.800, the camera cuts to a medium close-up of the captain from Shot 1 in profile facing right, while the camera shakes strongly. Her facial features are now visible, revealing a woman in her late forties with sharp cheekbones and a stoic expression. A sudden, blinding flash of brilliant cyan and white light bursts through the window as the fleet outside simultaneously jumps into warp, casting harsh, overexposed illumination across her face. The bridge vibrates violently, causing her shoulders to tense and her uniform collar to tremble. The intense light instantly fades into deep shadow, leaving her completely alone against the newly emptied, pitch-black void of space.
overall_soundscape: Deep, resonant low-frequency thrumming of ship engines, overlaid with rhythmic, high-pitched electronic beeps from the consoles, followed by a sudden, deafening sub-bass boom and a loud, sizzling crackle as the warp drives engage. The immense acoustic impact causes a heavy, metallic …
```

**7. Educational / documentary explainer — "why keyboards say QWERTY" (COMMUNITY, artificialstudio.ai tutorial). Params: 15 s, 9:16, text-to-video.**
```
A 15-second vertical 9:16 Vox-style documentary explainer short about why keyboards say QWERTY. Style: Clean Vox motion graphics aesthetic – bold condensed kinetic typography, yellow highlighter accents, flat illustrated icons, subtle paper texture, muted archival-style backgrounds with film grain, smooth push-ins, quick cuts, callout lines and diagram arrows. Energetic but calm documentary feel. Consistent yellow/black/off-white palette. No real brand marks on any typewriter or device. Structure timed exactly: 0-3.2s (Hook): Top-down illustrated view of a modern keyboard on a desk. The camera pushes in slowly toward the top-left letter row. Bold white letters stamp on one by one over the keys: "Q W E R T Y". A yellow highlighter sweeps under them. Calm narrator: "Look at your keyboard. Why this order?" 3.2-7.8s (The problem): Cut to a flat illustrated 1870s typewriter, cross-section view, generic and unbranded. Two metal typebars swing up, collide mid-air and lock together. A red callout line points at the jam with the text "JAM". The image rewinds and the letters visibly slide apart across the keyboard diagram, yellow arrows tracing each one to its new position. Text stamp: "1874". Narrator: "Eighteen-seventies typewriters jammed, so the common letters were pulled apart." 7.8-12s (Why it stuck): Split-screen illustration – on the left the typewriter fades into grey and dissolves; on the right a chain of devices appears in sequence, each drawn flat and generic: electric typewriter, desktop computer, laptop, smartphone. The same QWERTY row carries across all of them, highlighted in yellow. Small illustrated hands type on each device. Text stamp: "THE JAM IS GONE". Narrator: "The jamming stopped. The layout stayed — everyone had learned it." 12-15s (Close): Quick push-in back to the modern keyboard from the opening shot, now with the Q W E R T Y keys glowing yellow. Bold final text stamps centered: "A FIX FOR A PROBLEM THAT NO LONGER EXISTS". Yellow accent underline sweeps beneath it. Narrator: "You're still typing around a dead problem." Overall: High-energy educational short, legible text at all times, smooth camera moves, soft documentary music bed with light percussion hits landing on each text stamp. Ends holding on the glowing keyboard. Perfect for TikTok/Reels/YouTube Shorts.
```

**8. Educational — "A-B-C-D Learning Animation" (COMMUNITY, evolink.ai library, credited to @lepadphone). Params: Text to Video · 15 s · 16:9 · no reference assets.**
```
Create a 15-second animated educational video that teaches young children the letters A, B, C, and D.

The learning pattern for every letter must be:

LETTER → SOUND → OBJECT → PLAYFUL ACTION → OBJECT NAME

Target audience: children ages 3 to 6.

Visual style:
Use adorable rounded 3D characters, soft pastel colors, gentle facial expressions, and simple recognizable objects. Combine this with a premium minimalist technology aesthetic featuring clean white space, elegant composition, soft studio lighting, subtle reflections, smooth gradients, rounded geometry, crisp typography, and extremely polished transitions.

The animation should feel playful and child-friendly while remaining calm, uncluttered, and beautifully designed.

Use a clean off-white background with a different soft color glow behind each letter.

0:00–0:01 | Introduction
A small smiling star mascot bounces into the center of the screen.

Colorful letters briefly float around it.

Display the text:

“Let’s learn!”

The mascot taps the screen, creating a soft ripple that reveals the first letter.

0:01–0:04 | A is for Apple

Show a large uppercase “A” and smaller lowercase “a” beside it.
Use thick, rounded, highly readable typography.

The narrator says:

“A. A says ah. A is for Apple.”

The uppercase A gently inflates and transforms into a shiny red apple.

Its top point becomes the apple stem, and a small green leaf unfolds from the side.

The apple gains a cute smiling face and performs one soft bounce.

Display the word:

“APPLE”

Highlight the first letter A in red.

Add a soft pop and a tiny crunchy sound.

0:04–0:07 | B is for Ball

The apple rolls across the screen and leaves behind a curved red trail.

The trail loops twice and forms a large uppercase “B,” with a lowercase “b” appearing beside it.
The narrator says:

“B. B says buh. B is for Ball.”

The two rounded sections of the B expand and merge into a colorful striped ball.

The ball bounces twice with playful squash-and-stretch animation.

Display the word:

“BALL”

Highlight the first letter B in blue.

Synchronize each bounce with a soft musical note.

0:07–0:10 | C is for Cat

On its final bounce, the ball stretches into a curved shape and becomes a large uppercase “C.”

A lowercase “c” slides gently into place beside it.

The narrator says:
“C. C says kuh. C is for Cat.”

The C rotates and becomes the curled tail of a cute orange cat.

The rest of the cat forms from soft rounded shapes.

The cat stretches, blinks, and gives one gentle wave with its paw.

Display the word:

“CAT”

Highlight the first letter C in orange.

Add a quiet and friendly “meow.”

0:10–0:13 | D is for Duck

The cat’s tail uncurls and transforms into the curved side of a large uppercase “D.”

A lowercase “d” pops up beside it.

The narrator says:

“D. D says duh. D is for Duck.”
The straight line of the D becomes the duck’s neck.

The curved section becomes its round yellow body.

A small orange beak and two tiny wings pop into place.

The duck waddles forward, flaps its wings, and gives one cheerful quack.

Display the word:

“DUCK”

Highlight the first letter D in yellow.

Add tiny water ripples beneath its feet.

0:13–0:15 | Recap

The apple, ball, cat, and duck slide into four clean rounded tiles.

Place their letters above them:

“A B C D”

The mascot returns and points to each object as they bounce once in sequence.

Narrator:
“A, B, C, D. Great job!”

Finish with the text:

“Great job!”

Use a small sparkle animation and a warm musical chime.

Animation requirements:

Keep each letter fully visible for a moment before it transforms.

Show uppercase and lowercase versions clearly.

Make every object instantly recognizable.

Use smooth shape morphing so children can visually understand how the letter becomes the object.

Maintain stable spelling, clean letterforms, accurate object shapes, and consistent character design.

Use gentle squash-and-stretch, soft motion blur, subtle shadows, polished lighting, and precisely synchronized sound effects.
Avoid fast camera movement, cluttered backgrounds, harsh colors, tiny text, warped letters, random symbols, duplicated objects, scary expressions, or overly complex transformations.

The final video should feel cute, educational, memorable, calming, and exceptionally polished.
```

**9. "This Is Fine" dog — official showcase prompt reproduced by atlascloud (I2V from the comic panel; ~10 s). Shows locked camera + timed beats + exact spoken line + text preservation + full negative block.**
```
Hand-painted 2D webcomic panel, brought to life. Keep the original watercolour texture, visible ink outlines, off-register paper grain and flat comic palette in every frame. Do not smooth, do not re-render in 3D, do not clean up the linework, do not add new objects, do not add new text.

[0s-3s] Almost nothing moves. The dog sits perfectly still, holding the mug, eyes fixed forward. Only the flames behind him move: slow orange licks climbing the wall, one ember drifting up. The speech bubble reading 'THIS IS FINE.' stays exactly where it is, fully legible, unchanged, hand-lettered.

[3s-6s] The dog lifts the mug and takes one small, calm sip. The speech bubble fades out after the sip. The fire brightens. The wall behind him begins to warp with heat. His hat starts to smoulder at the brim.

[6s-8.5s] The heat reaches him. His ears sag, his outline softens and begins to run downward like wet paint. He still does not move his eyes. The mug stays in his paw.

[8.5s-10s] Full melt. The face distorts, one eye slides, teeth bared in a fixed grin, the fur runs red and orange. He holds the pose. Hold on the final frame for the last half second.

Camera: locked off, single static wide shot, no push in, no handheld, no cuts. The frame never moves. This is one continuous take inside one comic panel.

Audio: room-tone of an interior fire throughout - low crackle, occasional pop of burning wood, a faint structural creak. At 3s, one ceramic mug touching teeth and a small swallow. A calm, flat, unbothered male voice says exactly: 'This is fine.' - deadpan, no emotion, slightly too relaxed. From 6s the crackle grows louder and the room tone thickens; the last 2 seconds add a low sub-bass swell. No music, no laugh track, no sound effects that are not in this list.

Do not add subtitles. Do not add a watermark. Do not spell any word other than the words already in the image. Do not change 'THIS IS FINE.' Do not cut away.
```

**10. Brand-title reveal with exact on-screen text (COMMUNITY, Krea). Params: 8 s, 16:9, T2V.**
```
Create an 8-second title reveal for a premium outdoor campaign.
[0-3s] A black hiking boot steps onto wet slate in a misty mountain pass; close, low-angle camera, rain and boot tread sounds.
[3-6s] The camera rises with the boot as mist clears to reveal a wide ridge at dawn.
[6-8s] Center the exact title "FIND YOUR LINE" in clean white uppercase letters against the dark ridge, then hold it still. Render only that exact title. No other text, no misspellings, no logos, no additional letters, no subtitles. Restrained cinematic color, 16:9.
```

**11. UI walkthrough with labelled interface text (COMMUNITY, Krea). Params: 10 s, 16:9, T2V.**
```
Create a 10-second 16:9 product-demo clip for a fictional strategy game inventory interface.
[0-3s] A cursor opens a dark slate equipment panel with three clearly separated item slots; subtle interface click sounds.
[3-7s] The cursor drags a bronze compass from the left slot to the center slot; the center slot gains a soft blue active outline.
[7-10s] The panel closes into a clean in-game view of a traveler holding the bronze compass at sunset. Render the interface labels exactly as "MAP", "GEAR", and "COMPASS". No extra menus, no unreadable text, no overlapping panels, no hands on keyboard. Controlled screen-recording camera, crisp UI edges, restrained motion.
```

**12. Talking-head with identity + voice reference and exact dialogue (COMMUNITY, Krea). Params: 10 s, 9:16, reference-to-video with Image 1 (face) + Audio 1 (voice).**
```
Use Image 1 only for the creator's face, hair, body proportions, and identity. Use Audio 1 only for the creator's speaking voice and vocal character. Create a 10-second vertical creator video in a bright home studio: the creator holds a small sketchbook toward the camera, smiles, and says, "Three thumbnails, one clear idea." Begin with a medium shot, then make a gentle handheld step closer as the sketchbook enters the foreground. Soft window light, believable room tone, subtle paper movement, natural lip sync. Preserve Image 1 identity throughout. Do not change the voice, do not add captions, do not add other people, 9:16.
```

**13. Compact single-shot T2V with explicit silence (COMMUNITY, hackernoon). ~8 s.**
```
Eight-second medium-wide shot of a cyclist waiting beneath an overpass in light rain. She tightens one glove, looks toward the road, then pushes off and exits frame right. Slow handheld track forward; focus stays on her face until the bicycle moves. Cool daylight, wet concrete, small amber reflections from passing cars. Rain on concrete, a freewheel click, one distant bus, no music, no dialogue. One continuous shot, no cuts, no on-screen text.
```

**14. Two-speaker dialogue in official format (COMMUNITY, oxen.ai). T2V, ~10 s.**
```
integrated_multimodal_description: [Shot 1] Live-action mockumentary comedy, a medium-wide shot frames Jim and Dwight seated at their neighboring desks in the fluorescent-lit Dunder Mifflin office, with beige computers, paperwork, and coworkers softly out of focus. Jim, a tall young white man in a pale blue shirt and loosened tie, turns toward Dwight and casually says in a dry, measured voice (S1): <d>[English] So you're saying a language model can pretty much do your job?.</d> Dwight Schrute, a rigid young white man with center-parted brown hair, glasses, and a mustard shirt, stops typing and stares suspiciously. [Shot 2] At 00:05.100, the camera cuts to a tight mockumentary close-up of Dwight. He leans forward and says in an intense, clipped voice (S2): <d>[English] False. The combination of silicon and human flesh is superior.</d> [Shot 3] At 00:08.100, the camera cuts to Jim glancing directly into the lens with a restrained half-smile while Dwight resumes typing aggressively in the background.

overall_soundscape: Low office ventilation, distant phones, subdued coworker chatter, keyboard tapping, and paper shuffling fill the room. Dwight's final rapid keystrokes become distinctly louder beneath Jim's silent camera glance.

non_diegetic_music: N/A
```

**15. Timed UGC beat sheet with per-beat dialogue and product lock (COMMUNITY, awesome README #25, @AIwithJessica). 15 s, 9:16, reference image of face + product photo.**
```
CHARACTER & WORLD LOCK + FULL 15-SEC MASTER PROMPT

A 15-second continuous UGC-style vlog in 9:16 vertical format. Jessy, a woman in her mid-20s — use her facial features exactly as shown in her reference photo, keep everything else about the scene freshly designed — wears an attractive pastel-colored dress (soft lavender, mint, or buttery yellow) that visually pops in contrast against the bubblegum-pink Olipop can. Location: a bright, clean modern kitchen/countertop with soft natural daylight. Product: a can of Olipop Blackberry Vanilla — pastel pink can, magenta blackberry illustration, white vanilla flower, dark green "Blackberry Vanilla" wordmark, "Supports Digestive Health" text near the top, "A New Kind of Soda™" tagline (use the uploaded product photo as the exact visual reference for the can). Style: authentic smartphone UGC vlog, natural handheld feel, realistic skin texture, no over-retouched look. She speaks casual, upbeat, conversational English directly to camera with natural lip-sync.

The video follows this exact beat sheet, with clean cuts between each moment:

00:00–00:02 — Front-camera selfie, slight handheld sway, Jessy fans herself lightly in the kitchen, looking for something refreshing, smiles at camera: "Okay I need something fun to drink right now."

00:02–00:04 — Eye-level medium shot, she opens the fridge and pulls out the pink Olipop can, face lighting up with delight: "Ooh, Blackberry Vanilla Olipop — yes please."

00:04–00:06 — Close-up on her hands slowly turning the can, label details ("Prebiotics, Botanics, Plant Fiber") visible: "Prebiotics AND it tastes like dessert? Sold."

00:06–00:08 — Tight macro shot, her fingers pop the tab, condensation and a light fizz mist visible: "Listen to that fizz."

00:08–00:10 — Slow-motion macro shot, pink soda pouring over ice into a clear glass, bubbles rising: "Look how pretty that color is."

00:10–00:12 — Close-up on her face as she sips, eyes lighting up with genuine, pleasantly surprised reaction: "Wait... that's actually so good."

00:12–00:13 — Macro hero shot of the can alone on the counter, condensation dripping, soft bokeh kitchen background, slow subtle push-in, no dialog.

00:13–00:14 — Medium shot, she smiles at camera, can raised slightly at chest height: "Blackberry vanilla was the right call."

00:14–00:15 — Close front-camera selfie, can held beside her face, warm bright smile into the lens: "Go grab an Olipop, seriously."

Continuous natural ambient kitchen sound, subtle upbeat pop background music underneath, her voice clear and casual throughout. Consistent face, outfit, and setting across every beat. No text overlays, no captions, no watermarks, no horizontal framing, no changes to the can's design or branding.
```

**16. Retro anime crime title sequence — text credits + music timeline (fal/learn official showcase, reference-to-video). 15 s, 16:9.**
```
Create a 15-second, 16:9 opening-title sequence for a stylish crime mystery. Draw from retro Japanese animation titles, hard-edged silhouettes, comic-book collage, asymmetric split screens, bold geometric color fields, English credit typography, sparse katakana accents, and a noir-jazz sensibility. Aim for 60% suspense and 40% jazz: mysterious, cool, agile, and urban—never horror, heavy drama, or a cheerful jazz music video.

Build the sequence as motion-graphics collage: linework appears over black, split-screen boundaries snap into place, then color blocks and frames assemble piece by piece. Character silhouettes, prop close-ups, and English credits slide, pop, and reveal through masks on the beat. Keep it designed and graphic, not like conventional narrative animation.

Credits must be clean and legible. Animate thin frames drawing on, names sliding in, letters appearing one at a time, or color blocks revealing type, then hold briefly. Do not introduce Chinese text, garbled characters, or misspellings. Each role and each name appears once only; do not assign multiple roles to the same name.

Vary the transitions: circular vinyl-record wipes, vertical car-door cuts, long character shadows wiping frame, red-line slices, oversized letter masks, split-screen reconfigurations, hard color-block cuts, and tiled frames snapping into place. Keep every transition crisp, rhythmic, suspenseful, and collage-driven. No soft dissolves or fluid morphs.

BGM: an original 15-second title cue, 60% suspense and 40% jazz. Use a low drone, tense string pizzicato, cool synth pulses, low kick, sparse brushwork, fragments of walking bass, short baritone-sax phrases, and clipped brass accents. Build suspense with low frequencies and hi-hat in the first 2 seconds; bring in the low beat at 3 seconds, jazz-bass movement at 6 seconds, and a short sax/brass riff at 10 seconds. Freeze the final 2 seconds on a tense chord and drum hit. Keep it mysterious and criminally cool, never upbeat, and do not imitate an existing melody.
```

**17. Interactive game equipment UI — timecoded blocks + exact UI strings (fal/learn official showcase, reference-to-video: Image 1 character, Image 2 UI style). 15 s.**
```
Use Image 1 for the character and Image 2 for the UI style.

[0–2 seconds] High-angle overhead shot. The character sits on a vivid, highly saturated purple floor, looks up at camera, and matches Image 1. A game menu appears on the right: START NEW GAME, CONTINUE (highlighted), SETTINGS, EXIT GAME. Player profile MINIMAX appears top left. The cursor selects CONTINUE.

[2–4 seconds] Smoothly push in to her right arm. A RIGHT ARM EQUIPMENT panel slides in from the right. PHANTOM GRIP is selected, then the selection moves to CHRONOS CLAW. Her mechanical hand reconfigures: fingers separate, new claw-like joints lock into place, and cyan LEDs flare brighter.

[4–7 seconds] Arc smoothly to her left. An ARMAMENT CUSTOMIZATION grid slides in, showing hand, forearm, elbow, and upper-arm components. The selector cycles rapidly. Her left arm disassembles section by section: the forearm plate releases, new armor slides in, the elbow joint swaps, and the hand reconfigures, with exposed wiring and pistons visible during the change.

[7–8.5 seconds] Pull back to a medium shot. CONFIRM CONFIG flashes; click it. All UI panels collapse inward and vanish. She uncrosses her legs and settles into a relaxed seated pose with one knee raised, lifting the prosthetic hand for a subtle post-configuration movement.

[8.5–10 seconds] A LOADING bar appears along the bottom and races from 0% to 100%. The saturated purple environment darkens as shadows creep inward and warm golden light begins to bleed through.

[10–15 seconds] As she stands, the full world loads around her: a dense cyberpunk slum with flickering neon, rain-wet streets, moving crowds, passing motorcycles, tangled overhead cables, and stacked buildings stretching toward futuristic towers. Settle into a third-person camera behind her. HUD elements fade in: minimap top right, health and ammo bottom left, then a mission marker. She steps into the street.
```

**18. Cinematic B-roll / establishing shot template — documentary tone, explicit "no dialogue or music" (COMMUNITY, reapi). ~8 s.**
```
Scene: Wide coastal fishing town at golden hour; small working boats in sheltered harbor; low warm sunlight from frame left creating long shadows; light atmospheric haze over distant buildings; natural documentary color rather than saturated travel-ad grading
Timeline:
[0–3s] Locked wide establishing shot; boats move subtly with water; distant pedestrians cross waterfront
[3–8s] Camera begins very slow lateral truck to the right, revealing additional buildings while maintaining same horizon height and lighting direction
Camera: Wide lens, eye-level distant viewpoint; locked for first three seconds, then slow rightward truck; no zoom
Audio: Distant gulls; small waves against harbor wall; faint boat rigging and distant town ambience; no dialogue or music
Constraints: Maintain same time of day, weather, light direction, and geographic continuity; avoid oversaturated colors, exaggerated lens flare, or dramatic speed ramps
```

Editing prompts (fal/learn, reference-to-video with source video), verbatim: "Replace the cat in the video with a dog." · "Change the lighting in the reference video from daytime to night." · "In Video 1, replace the woman's line—"There's no way we can be together. It's not that I don't love you; we simply can't make it to the end."—with the line from Audio 1: "Please don't go. This time, let's not let each other go." Adjust the performance subtly to match the new dialogue." · "Remove the green-screen background from Video 1 and replace it with a fairy-tale environment similar to Video 2. Make every background element respond correctly to the subject's movement, and relight the subject so they blend naturally into the new scene."

Voice clone (fal/learn): "The character says: "Follow the wind, live free. Leave worries behind, enjoy the moment." Match the voice in Audio 1." (MiniMax docs' equivalent: "Character speaks: Follow the wind, live free. Leave worries behind, enjoy the moment. Voice timbre follows reference audio 1.")

### d.4 Official explainer skills in the H3 repo (VERIFIED, `skills/papercraft-stop-motion-explainer/SKILL.md`, `skills/paper-collage-explainer-generator/SKILL.md`)
MiniMax ships eight style skills (`minimalist-product-ad-generator`, `3d-animation-short-generator`, `papercraft-stop-motion-explainer`, `brand-promo-video-generator`, `music-video-subtitle-generator`, `co-op-game-intro-generator`, `paper-collage-explainer-generator`, `handdrawn-live-video-generator`). They "Require the MiniMax Hub agent" (not portable), but their content is a usable recipe for educational videos: one knowledge beat per shot; 15 s ≈ 4 shots, 30 s ≈ 5–6, 60 s ≈ 7–9; camera "Slow push-in… Lateral pan with multi-plane parallax… Static medium shot for host explanation… Macro close-up"; avoid "High-speed flying camera, Full 360-degree orbit…, Liquid morphing"; tactile SFX list; music "light marimba, xylophone, pizzicato strings, soft percussion" for science topics, "ducking" under narration; a standing negative block ("smooth plastic 3D, glossy CG render, … digital glitch effects, … melting or liquid morphing"); voiceover QA ("If the deviation is over 20%, ask… whether to shorten the script, extend the video"). The workflow generates voiceover separately (Hub TTS) rather than relying on H3's in-video narration for long pieces — a hint that for >15 s explainers you should plan H3 clips as visuals plus a separately generated VO track. (Last sentence INFERRED from the skill structure.)

---

## (e) Known failure modes and workarounds

| Failure (source) | Workaround |
|---|---|
| Garbled/"letter-shaped noise" text when text is described not shown (atlascloud, rundiffusion) | Spell each word literally in quotes; whitelist only those words; add "do not misspell, do not add other text, do not add subtitles"; for logos/packaging pass an image reference ("text packaging style and texture reference the images"); keep text count small (evolink: "adding more text reintroduces the spelling drift"). Scenario.com: "On-screen logos/brand text can drift; keep abstract when precision matters". |
| Unrequested speech, dialogue assigned to wrong person, gibberish filling silence, unrequested background music (Reddit round-ups via leadde/virse; weshop A/B test) | Use official format: `(S1)` IDs, `<d>[English] …</d>`, `non_diegetic_music: N/A`, explicit "no dialogue"/"no music"; for narration write `says in an off-screen voiceover … while his lips remain completely closed`; one speaker per shot. |
| Long dialogue does not fit; lips keep moving after words end (rundiffusion, deapi) | ≈2.5 words/s; leave beats for breath/reaction; give each line its own timed shot. |
| "One idea stretched over full duration" / slideshow feel (atlascloud, fal) | Timecoded shot list; ≥3 s per shot; describe start→movement→end for every action. |
| Camera "lurching"/drift when moves are stacked (hackernoon, morphed) | One camera move per shot; extra moves become framing constraints; use amplitude + speed qualifiers. |
| Identity drift, extra limbs, duplicated subjects in multi-shot pieces (awesome README authors, Reddit) | Feature-list locks ("Preserve face, close-cropped hair…"), anatomy locks ("two arms, two hands, five fingers each, one sword"), "no extra people, no duplicated characters", close-ups for faces ("Show the face only in close-up or extreme close-up. In wide shots, use back view… never show a distant frontal face" — fal showcase). |
| Distant/wide-shot faces soften or pixelate; eye flicker; deformation during image+audio lip-sync (Reddit) | Compose faces at medium/close; use higher resolution (2K on `minimax/h3`); avoid audio-driven lip-sync at distance. |
| Reference-to-video output softer/more artifacts than I2V; slow R2V (Reddit) | Fewer/shorter references, clear roles per asset, sharp front/three-quarter identity image; prefer FL2V when you have the frame. |
| Slow-motion look; "Cannot output at slow-motion; audio plays at real-time pitch regardless of picture speed" (fal explainer page) | Do not request slow-mo with synced audio; say "real-time speed, no slow motion". |
| Soft dissolves/morphs appear uninvited (atlascloud) | "No soft dissolves, no fluid transitions"; describe transitions as physical events (fal #8). |
| H3 Max audio is "ambience/SFX-oriented, not reliable for dialogue… less consistent at rendering clear spoken dialogue than the base MiniMax H3 model" (Scenario.com, COMMUNITY) | For dialogue-heavy educational clips, test H3 Max vs `minimax/h3` on the same prompt; keep dialogue short; consider separate TTS + FL2V visuals. |
| First/Last Frame mode incompatible with reference inputs; last frame only with first frame (Scenario; MiniMax API) | Separate requests: FL2V endpoint vs reference endpoint. |
| `duration` > 15 impossible; clips must be stitched | FL2V chaining with the previous clip's final frame; cut on beats; master audio track (dreampixelforge). |
| Moderation blocks (MiniMax: "Content suspected of being unlawful, pornographic, or infringing third-party rights may be blocked"; 422 `sensitive content (1026)`; fal `enable_safety_checker`) | Avoid real brands/people/likeness; fictional names ("NOIR ÉLITE", "SHIOBA LENS"). |
| Ratio errors on MiniMax direct: T2V must set a concrete `ratio`; I2V ignores it | Validate inputs client-side. |
| Prompt too long: MiniMax 7,000 chars hard limit; fal accepts 50k but expander/route to MiniMax may still cap (INFERRED) | Keep ≤7,000 chars. |
| Copying prompts written for Veo/Seedance "fails silently" (dreampixelforge) | Re-author in H3 grammar (fields, speaker IDs, timecodes). |
| Local/open-weights: full attention only ("sparse-attention implementation will be released in a future update"), Context-IR and Regenerate-2K not open-sourced, reduced steps damage audio (Reddit) | Use hosted APIs for 2K; keep default steps. |

---

## (f) Cost table (USD per clip, output seconds only; regular = post-promo list price)

fal (VERIFIED per-second rates on pages 2026-09-03):

| Endpoint | Res | $/s | 5 s | 10 s | 15 s |
|---|---|---|---|---|---|
| `minimax/h3-max-turbo/*` (regular) | 480P | 0.025 | 0.125 | 0.25 | 0.375 |
| | 768P | 0.04 | 0.20 | 0.40 | 0.60 |
| `minimax/h3-max-turbo/*` (promo to Sep 7) | 480P | 0.00625 | 0.031 | 0.0625 | 0.094 |
| | 768P | 0.01 | 0.05 | 0.10 | 0.15 |
| `minimax/h3-max/*` (regular) | 480P | 0.05 | 0.25 | 0.50 | 0.75 |
| | 768P | 0.08 | 0.40 | 0.80 | 1.20 |
| `minimax/h3-max/*` (promo to Sep 7) | 480P | 0.0125 | 0.0625 | 0.125 | 0.1875 |
| | 768P | 0.02 | 0.10 | 0.20 | 0.30 |
| `minimax/h3/*` (official model on fal) | 480P | 0.05 | 0.25 | 0.50 | 0.75 |
| | 768P | 0.06 | 0.30 | 0.60 | 0.90 |
| | 2K | 0.13 | 0.65 | 1.30 | 1.95 |
| | 4K | 0.16 | 0.80 | 1.60 | 2.40 |
| `minimax/h3/*/lora` (search-result figures) | 480P/768P/2K/4K | 0.0625/0.075/0.1625/0.20 | 0.31/0.375/0.81/1.00 | 0.625/0.75/1.625/2.00 | 0.94/1.125/2.44/3.00 |

Reference surcharges on fal: `minimax/h3/reference-to-video`: first 5 images free, +$0.08/image after. `minimax/h3-max/reference-to-video`: token model (4,096 free; $0.02/1k) — e.g. 1024² image ≈ $0.02 each after the first 4; a 5-s reference clip ≈ $0.21 (480p) / ≈ $0.66 (768p, 33,200 billable tokens); audio ≈ $0.0016/s.

MiniMax direct (VERIFIED, pricing-paygo, pay-as-you-go only):

| Model | Res | $/s | 5 s | 10 s | 15 s |
|---|---|---|---|---|---|
| `MiniMax-H3` | 768P | 0.08 | 0.40 | 0.80 | 1.20 |
| `MiniMax-H3` | 2K | 0.13 | 0.65 | 1.30 | 1.95 |
| `MiniMax-H3-Max` | 480P | 0.05 | 0.25 | 0.50 | 0.75 |
| `MiniMax-H3-Max` | 768P | 0.08 | 0.40 | 0.80 | 1.20 |
| `MiniMax-H3-Regeneration` 768P→2K | — | 0.05 | 0.25 | 0.50 | 0.75 (plus original inputs re-billed: images first 5 free then $0.025, video $0.05/s) |

MiniMax direct inputs: audio free; images first 5 free then $0.04 each; reference video billed by input duration at the output-resolution rate (2K $0.13/s, 768P $0.08/s). H3-Context-IR: $0.90/M input tokens, $3.60/M output tokens (a few cents per prompt). "MiniMax-H3-Max currently supports T2V and I2V only. Only the output video is billed; input materials (images) are not billed for now."

Cheapest vs best: cheapest usable = `minimax/h3-max-turbo` 768P at $0.40 per 10 s (regular) or $0.10 during promo; best fidelity = `minimax/h3` at 2K $1.30 per 10 s on fal (same $0.13/s as MiniMax direct, and fal additionally offers 768P at $0.06/s vs MiniMax's $0.08/s and a 480P tier MiniMax direct lacks for H3).

---

## (g) Open questions / what could not be verified

1. **`fal-ai/minimax-h3-turbo/*` identity and price.** The page exists (title "Minimax H3 Turbo (Unknown) API on fal"), the OpenAPI schemas are identical to `minimax/h3-max-turbo` (T2V/I2V) and `minimax/h3-max/reference-to-video`, but no pricing block renders and it is not linked from fal's "Recently Added" list. INFERRED: an alias/unlisted slug. Recommend using `minimax/h3-max-turbo/*` and `minimax/h3-max/reference-to-video`. Confirm billing by running one 5-s job and reading the dashboard.
2. **H3 Max Turbo speed and quality delta vs H3 Max** are not quantified anywhere on fal; only the price (½ of H3 Max) and the same "post-trained… higher throughput" blurb. Bench yourself with `timings.inference`.
3. **Promo end dates conflict** on the same fal pages ("50% off… ends September 1" and "75% off… ends September 7"). Regular rates are unambiguous; use them for budgeting.
4. **Latency for `minimax/h3` on fal at 2K/4K** is unpublished; OpenRouter's P50 of ~361 s for the official endpoint is the only datapoint.
5. **MiniMax "Coding Plan"/Token Plan does NOT cover H3 video.** VERIFIED: pricing-token-plan page: "Available model coverage includes the full MiniMax lineup (M3 / M2.7 / image / speech). A small number of special models (MiniMax H3, voice design, rapid voice cloning, etc.) are not currently supported." Video pages: "To use MiniMax H3 or MiniMax H3 Max, please select the Pay-as-you-go API." The Token Plan "Subscription Key is not interchangeable with pay-as-you-go API Keys." (The Token Plan replaced the Coding Plan; some third-party pages claim a "$50 Max" tier includes video — that is outdated/incorrect versus the live docs.)
6. **Whether fal's `balanced`/`quality` expansion is MiniMax's H3-Context-IR or fal's own LLM** — the schema says `expanded_prompt` is "Null when … performed internally by MiniMax's hosted API", implying both paths exist per route. Unverified which route each endpoint uses today.
7. **Legacy `hailuo-03` slugs pricing** and deprecation timeline not verified.
8. **fal `minimax/h3` 4K**: is an upscale of the 768P base per the schema; quality vs MiniMax's 2K in-context regeneration not verified.
9. **Reddit threads** could not be fetched directly (search returned only aggregator write-ups: leadde.ai, virse.ai). Failure-mode claims from them are marked COMMUNITY.
10. **Open-weights license scope**: MiniMax H3 Community License limits open-weight use to EU/UK/South Korea/US territories ("Applicable Territory"), requires "Powered by MiniMax H3" notices and prior written authorization above US$20M yearly revenue, forbids using outputs "to improve any other artificial intelligence model", and requires downstream safeguards. The API (fal/MiniMax) is global. Confirm with counsel before self-hosting from India.

---

## Sources (fetched 2026-09-03)
- fal OpenAPI: `https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=…` for all slugs listed in (a).
- fal model pages: `https://fal.ai/models/minimax/h3-max/text-to-video`, `/image-to-video`, `/reference-to-video`; `https://fal.ai/models/minimax/h3-max-turbo/text-to-video`; `https://fal.ai/models/minimax/h3/text-to-video`, `/image-to-video`, `/reference-to-video`; `https://fal.ai/models/fal-ai/minimax-h3-turbo/*`.
- fal docs: `https://fal.ai/docs/documentation/model-apis/inference/queue.md`, `…/inference/webhooks.md`, `…/inference/reliability.md`, `…/inference/client-setup.md`, `…/model-apis/fal-cdn.md`, `…/model-apis/concurrency-limits.md`, `…/model-apis/media-expiration.md`, `…/setting-up/authentication/index.md`.
- fal learn: `https://fal.ai/learn/devs/minimax-h3-prompting-guide` (44 examples), `https://fal.ai/learn/tools/minimax-h3-explained`; press release (PR Newswire, Sept 1 2026).
- MiniMax: `https://github.com/MiniMax-AI/MiniMax-H3` README + `skills/h3-prompt-writing/{SKILL.md,references/base-en.txt,references/ref-en.txt}`, `skills/papercraft-stop-motion-explainer/SKILL.md`, `skills/paper-collage-explainer-generator/SKILL.md`; HF `MiniMaxAI/MiniMax-H3` (LICENSE, `docs/QA-about-License.md`); `https://platform.minimax.io/docs/api-reference/video-generation-v2-create.md`, `…-v2-query.md`, `…-v2-h3-context-ir.md`, `…-v2-regeneration.md`, `https://platform.minimax.io/docs/guides/video-generation.md`, `…/video-prompt.md`, `…/pricing-paygo.md`, `…/pricing-token-plan.md`, `https://platform.minimax.io/docs/token-plan/intro.md`.
- Community: `https://github.com/Anil-matcha/awesome-minimax-h3-prompts` (30 prompts), Krea blog (10 prompts), atlascloud.ai (45 official prompts study), reapi.ai, hackernoon, kapwing, weshop.ai, rundiffusion, dreampixelforge, deapi.ai, morphed.app, minimax-h3.app, evolink.ai (A-B-C-D prompt), artificialstudio.ai (QWERTY prompt), oxen.ai (Office prompt), HF discussion #28, gist Naxdy prompt-enhancer, Scenario.com "H3 essentials", leadde.ai/virse.ai Reddit round-ups, openrouter.ai/minimax/hailuo-3, wavespeed.ai pricing post, comfyui-wiki Turbo-SLA note.
