---
status: current
authority: research
note: distilled from docs/research/minimax-h3.md on 2026-09-03. Ends with the contradictions against PROMPT_SESSION_00.md and the list of facts that must be verified live.
---

# minimax-h3.md — operational contract extract

Doc header: "Research date: 2026-09-03. All prices/limits were read from live pages on this date unless marked INFERRED." Legend used throughout: **VERIFIED** = read from authoritative page/schema; **INFERRED** = doc author's deduction; **COMMUNITY** = third-party guide/anecdote.

---

## (a) Endpoints, prices, resolutions, when to use

POST base for all fal endpoints: `https://queue.fal.run/<endpoint_id>`. All slugs below returned HTTP 200 from `https://fal.ai/api/openapi/queue/openapi.json?endpoint_id=<slug>`.

**404 (do not exist):** `fal-ai/minimax-h3-turbo` (bare), `fal-ai/minimax-h3/*`, `fal-ai/minimax-h3-standard/*`, `fal-ai/minimax-h3-max/*`, **`minimax/h3-max-turbo/reference-to-video`**, `minimax/h3/regenerate-2k`, `minimax/h3/edit`, `minimax/h3/video-to-video`, `fal-ai/minimax/h3/*`.

| Endpoint id | Mode | `resolution` enum / default | `duration` | `aspect_ratio` | Price per output second |
|---|---|---|---|---|---|
| `minimax/h3-max-turbo/text-to-video` | T2V | `480P`,`768P` / `768P` | int 5–15, default 5 | 6 ratios / `16:9` | Promo (to Sep 7): $0.00625 (480p) / $0.01 (768p). **Regular: $0.025 / $0.04** |
| `minimax/h3-max-turbo/image-to-video` | I2V + first/last frame; acts as T2V if `image_url` omitted | same | 5–15 | follows image (16:9 if no image) | same as T2V (INFERRED — page block is shared) |
| `minimax/h3-max/text-to-video` | T2V | `480P`,`768P` / `768P` | 5–15 | 6 ratios / `16:9` | Promo: $0.0125 / $0.02. **Regular: $0.05 / $0.08** |
| `minimax/h3-max/image-to-video` | I2V / FL2V | same | 5–15 | follows image | same |
| `minimax/h3-max/reference-to-video` | Ref2V | `480P`,`768P` / `768P` | 5–15 | `adaptive`+6 / `adaptive` | $0.08/s (768p) **plus token-billed references** |
| `minimax/h3/text-to-video` | T2V (official model) | `480P`,`768P`,`2K`,`4K` / **`2K`** | 5–15 | 6 ratios / `16:9` | $0.05 / $0.06 / $0.13 / $0.16 |
| `minimax/h3/image-to-video` | I2V / FL2V | same 4 | 5–15 | follows image | same |
| `minimax/h3/reference-to-video` | Ref2V | same 4, default `2K` | 5–15 | `adaptive`+6 | same + "first 5 reference images are free and each additional image costs $0.08" |
| `minimax/h3/text-to-video/lora`, `minimax/h3/image-to-video/lora` | +LoRA | same 4 | 5–15 | — | $0.0625 / $0.075 / $0.1625 / $0.20 (search-result figure; page not re-verified) |
| `fal-ai/minimax-h3-turbo/text-to-video`, `/image-to-video`, `/reference-to-video` | as above | `480P`,`768P` / `768P` | 5–15 | as above | **No pricing rendered on page.** INFERRED alias of H3 Max Turbo |
| `minimax/hailuo-03/*`, `fal-ai/minimax/hailuo-03/*` | legacy | `2K` only | 5–15 | — | not re-verified; `prompt` max **2000**, no `seed`/`prompt_expansion_mode`/`sync_mode`. Deprecated. |

Six ratios = `21:9`, `16:9`, `4:3`, `1:1`, `3:4`, `9:16`.

**On `fal-ai/minimax-h3-turbo/*` (the slug PROMPT_SESSION_00 selects):** page title is literally "Minimax H3 Turbo (Unknown) API on fal"; schemas are byte-identical (except schema class names) to `minimax/h3-max-turbo` (T2V/I2V) and `minimax/h3-max/reference-to-video`; no pricing block renders; not linked from fal's "Recently Added". The doc's recommendation, verbatim: *"Recommend using `minimax/h3-max-turbo/*` and `minimax/h3-max/reference-to-video`. Confirm billing by running one 5-s job and reading the dashboard."*

**Bottom line from the doc:** "cheapest usable = `minimax/h3-max-turbo` 768P at $0.40 per 10 s (regular) or $0.10 during promo; best fidelity = `minimax/h3` at 2K $1.30 per 10 s".

**Ref2V token billing (`minimax/h3-max/reference-to-video`):** first 4,096 tokens free, then $0.02 per 1k tokens. Image tokens = w×h/1024 (1024² = 1,024 tokens → first 4 free, then $0.02 each; 2048² = 4,096 tokens → first 1 free then $0.08). Video tokens depend on duration and OUTPUT resolution: 480p 5s = 14,430 tokens ($0.21 billable), 480p 10s = 28,860 ($0.50), 480p 15s = 43,290 ($0.78), 768p 5s = 37,296 tokens. Audio ≈ 80 tokens/s (15 s = 1,200 tokens = $0.024). Worked example on the fal page: 5-s 768p with two 1024² images + one 5-s ref clip = $0.40 + $0.70 = **$1.10**.

**Promo-date conflict (VERIFIED quotes, same pages):** "50% off … The discount ends September 1" and "75% off … The discount ends September 7". Doc: "Budget on the regular rates."

**Latency (VERIFIED quotes):** H3 Max "generates a five-second video in approximately three seconds of wall time, roughly 35x the throughput of the official MiniMax H3 endpoint" (fal press release, Sept 1 2026). orcarouter: "under 3 seconds for a 5-second 768p clip; about 15 seconds for a 15-second clip". `prompt_expansion_mode: "quality"` adds "up to ~30s". OpenRouter for official `minimax/hailuo-3` (2K): "End-to-end latency (P50): 361.45 seconds". **H3 Max Turbo speed is not quantified anywhere** — bench with `timings.inference`.

fal/learn on 2K: "puts 1440 pixels on the short edge for ratios between 16:9 and 9:16 and reaches roughly 3.7 megapixels on wider formats, for example 2976x1248 at 21:9."

---

## (b) Exact request/response schema

`prompt`: string, minLength 1, **maxLength 50000** on all `minimax/h3*` endpoints (2000 on legacy `hailuo-03`). MiniMax direct caps at **7,000** chars.

### `H3MaxTurboTextToVideoInput` (`minimax/h3-max-turbo/text-to-video`)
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
Output `H3MaxTurboTextToVideoOutput`: `video: File` (**required**), `expanded_prompt: string|null` ("The prompt after expansion, as sent to the model. Null when prompt expansion was disabled, left the prompt unchanged, or was performed internally by MiniMax's hosted API."), `timings: {[k:string]: number}|null` ("'inference' is the DiT denoising time on the GPU backend. Null on routes that do not report backend timings.").

`File` = `{ url: string (required), content_type?: string, file_name?: string, file_size?: int }`.

### `H3MaxTurboImageToVideoInput`
Same as T2V **minus `aspect_ratio`**, plus:
```
image_url      string|null  "Optional URL of the image to use as the first frame. When provided, the output aspect ratio follows this image. When omitted, the request is handled as text-to-video (16:9 by default)."
end_image_url  string|null  "Optional URL of the image to use as the last frame, for first-to-last keyframe generation."
```
Output: `video`, `expanded_prompt`, `timings`.

`minimax/h3-max/text-to-video` / `image-to-video` (`H3MaxTextToVideoInput`, `H3MaxImageToVideoInput`) have identical field sets to the Turbo equivalents.

### `H3MaxReferenceToVideoInput` (`minimax/h3-max/reference-to-video`)
```
prompt                 string REQUIRED  "Text prompt for video generation. Refer to reference assets by their modality and order in the reference lists: Image 1, Image 2, Video 1, Audio 1, and so on."
                       example: "Image 1 is the female protagonist. Image 2 is her small dog. Keep the woman and dog consistent with their respective reference images while they walk together through a sunlit garden."
duration               integer  5..15 default 5
resolution             enum ['480P','768P'] default '768P'
aspect_ratio           enum ['adaptive','21:9','16:9','4:3','1:1','3:4','9:16'] default 'adaptive'
reference_image_urls   string[] maxItems 9   (cited as Image 1, Image 2 …; images+videos+audio ≤ 12 files total)
reference_video_urls   string[] maxItems 3   (2-15 s each, combined ≤ 15 s; cited as Video 1 …)
reference_audio_urls   string[] maxItems 3   (2-15 s each, combined ≤ 15 s; "Audio cannot be the only reference input; provide at least one reference image or video with it.")
prompt_expansion_mode  string REQUIRED default 'balanced' ['balanced','quality']
seed, sync_mode, enable_safety_checker  as above
```
Output `H3MaxReferenceToVideoOutput`: `video`, `expanded_prompt`, **`seed: integer` (required, "Base seed for reproducing the generation.")**, `timings`.

### `H3TextToVideoInput` (`minimax/h3/text-to-video`)
Same as Turbo T2V except: `resolution` enum `['480P','768P','2K','4K']` **default `'2K'`** ("480P and 768P are native generation modes; 2K and 4K upscale a 768P base result"); `prompt_expansion_mode` is `string|null` default `'balanced'`, examples `['fast','balanced','quality']` ("'fast' returns in about a second. 'balanced' picks per request. 'quality' spends up to ~30s on a richer prompt.").
Output `H3TextToVideoOutput`: `video`, `expanded_prompt` — **no `timings`, no `seed`**.

`minimax/h3/image-to-video`: as T2V minus `aspect_ratio`, plus nullable `image_url` and `end_image_url`. `minimax/h3/reference-to-video`: as h3-max ref but 4-value resolution enum default `2K`, nullable expansion mode; output = `video`, `expanded_prompt` only.

### LoRA endpoints
```
loras  LoRAInput[]  REQUIRED, minItems 1, maxItems 3
  path         string REQUIRED  "URL or HuggingFace repo id (owner/repo) of the LoRA weights."
  weight_name  string|null      "Only used when `path` is a HuggingFace repo and it holds more than one LoRA."
  scale        number default 1, min 0, max 4
```

### Fields that do NOT exist on any fal H3 endpoint (VERIFIED by schema absence)
`negative_prompt`, `prompt_optimizer`, `fps`, `audio`/`enable_audio` toggle (audio is always generated), `camera_control`, `num_frames`, `guidance_scale`, `steps`, `watermark`. "Negative direction must be written inside `prompt` as prose."

### Queue status object (all endpoints)
`status` ∈ `IN_QUEUE | IN_PROGRESS | COMPLETED`, plus `request_id`, `response_url`, `status_url`, `cancel_url`, `logs`, `metrics`, `queue_position`.

---

## (c) Queue mechanics, auth, webhooks

- **Auth:** `Authorization: Key $FAL_KEY` (REST). SDKs read `FAL_KEY` from env; or `fal.config({ credentials })`. Keys have `API` or `ADMIN` scope. Never ship to browser — use `@fal-ai/server-proxy` (`createRouteHandler()` in Next.js) + `fal.config({ proxyUrl: "/api/fal/proxy" })`.
- **URLs:** sync `https://fal.run/<id>` (**no retries; avoid for video**); queue `https://queue.fal.run/<id>`; status `GET …/requests/{request_id}/status?logs=1`; SSE `…/status/stream?logs=1`; result `GET …/requests/{request_id}`; cancel `PUT …/requests/{request_id}/cancel` (202 `CANCELLATION_REQUESTED`, 400 `ALREADY_COMPLETED`, 404 `NOT_FOUND`).
- **Queue guarantees:** "Requests in the queue are never dropped … There is no queue size limit"; failures (503/504/connection) "retried up to 10 times"; 5xx failures not billed; model fallbacks may reroute after 5 failed retries (disable per request with header `x-app-fal-disable-fallback`); disable retries with `X-Fal-No-Retry: 1`.
- **Concurrency:** "Every new account starts with a concurrency limit of 2 concurrent requests … Self-serve limits scale up to 40 concurrent requests" based on paid invoices in the last four weeks. Only `IN_PROGRESS` counts; queued requests wait (no cap on requeues); per-endpoint limits may exist on high-demand models; >40 via sales. HTTP 429, type `concurrent_requests_limit`, header `X-Fal-needs-retry: 1` → exponential backoff.
- **Timeouts:** `startTimeout` (server; header `X-Fal-Request-Timeout`; 504 + `X-Fal-Request-Timeout-Type: user` if no runner starts before deadline); `timeout` ms on `subscribe` is client-side only; app `request_timeout` default 3600 s.
- **Priority:** `priority: "low"` (header `X-Fal-Queue-Priority`) — deprioritizes vs all users of a shared model; only useful on your own apps. Routing hint `hint` (header `X-Fal-Runner-Hint`).
- **Files:** `fal.storage.upload(File)` → `https://v3b.fal.media/files/b/{prefix}/{filename}`; multipart above 90 MB (JS) / 100 MB (Py); public by default; any public/presigned URL works; data URIs accepted but discouraged.
- **Retention:** request JSON payloads kept 30 days (`X-Fal-Store-IO: 0` to opt out); **CDN media retention configurable per request** via header `X-Fal-Object-Lifecycle-Preference: {"expiration_duration_seconds": 3600}` (or `null`); "download outputs you need to keep."
- **Webhooks:** `webhookUrl` (SDK) or `?fal_webhook=` (REST). Payload `{request_id, gateway_request_id, status: "OK"|"ERROR", payload | null, error?, payload_error?}`. Must reply 2xx; **15 s first-attempt timeout, 120 s on retries**; retried with backoff "until the stored result expires — about 1 hour after the request completes, or about 6 minutes for results of 10 KB or more — up to a maximum of 31 retries"; redirects (3xx) are permanent failures; private/loopback IPs dropped. Source IPs at `https://api.fal.ai/v1/meta` → `webhook_ip_ranges`.
- **Signature verification:** headers `X-Fal-Webhook-Request-Id`, `X-Fal-Webhook-User-Id`, `X-Fal-Webhook-Timestamp` (±300 s), `X-Fal-Webhook-Signature` (**hex ED25519**); message = `request_id\nuser_id\ntimestamp\nsha256hex(body)`; keys from `https://rest.fal.ai/.well-known/jwks.json` (cache ≤24 h).

### Verbatim webhook verification code (Express)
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

### Verbatim queue.submit / poll / stream / result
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

### Verbatim curl equivalents
```bash
curl -X POST "https://queue.fal.run/minimax/h3-max-turbo/text-to-video?fal_webhook=https://example.com/hook" \
  -H "Authorization: Key $FAL_KEY" -H "Content-Type: application/json" \
  -H 'X-Fal-Object-Lifecycle-Preference: {"expiration_duration_seconds": 86400}' \
  -d '{"prompt":"…","duration":5,"resolution":"768P","aspect_ratio":"16:9","prompt_expansion_mode":"balanced"}'
curl "https://queue.fal.run/minimax/h3-max-turbo/text-to-video/requests/$ID/status?logs=1" -H "Authorization: Key $FAL_KEY"
curl "https://queue.fal.run/minimax/h3-max-turbo/text-to-video/requests/$ID" -H "Authorization: Key $FAL_KEY"
```

### MiniMax direct API (not used by this product, recorded for completeness)
`POST https://api.minimax.io/v2/video_generation`, `Authorization: Bearer <API_KEY>`. `model` ∈ `['MiniMax-H3','MiniMax-H3-Max']`; `content[]` of `{type:'text'|'image_url'|'video_url'|'audio_url', role?: 'first_frame'|'last_frame'|'reference_image'|'reference_video'|'reference_audio'}`; text ≤7000 chars; `resolution` ∈ `['480P','768P','2K']` REQUIRED; `duration` 4..15 REQUIRED (H3 4–15, H3-Max 5–15); `ratio` default `adaptive`, T2V REQUIRED and cannot be `adaptive`. Response `{"task_id": "424010985738629"}`. Query `GET /v2/query/video_generation/{task_id}`; status ∈ queued/running/succeeded/failed/cancelled; "Video output URLs are time-limited"; tasks queryable 7 days; official sample polls every 10 s. `callback_url` first POSTs a `challenge` you must echo within 3 s. Errors: 400 `bad_request_error`, 401 `authorized_error` (1004), 402 `insufficient_balance_error` (1008), 422 `unprocessable_entity_error` ("video description contains sensitive content (1026)"), 429 `rate_limit_error` (1002), 500, 529. Rules: "Image-to-video and reference-to-video are mutually exclusive"; `last_frame` "must be paired with first_frame"; H3-Max "Supports text-to-video and image-to-video (first / last frame) only".

---

## (d) The three-field prompt format

Official grammar from `skills/h3-prompt-writing/references/base-en.txt` and `ref-en.txt` in github.com/MiniMax-AI/MiniMax-H3. Modes: **T2VA**, **I2VA**, **FL2VA**, **L2VA** (last-frame-only — MiniMax direct only; fal has no last-frame-only field), **Ref2VA**.

Part one — alignment line (keyframe modes only, must be the first line, then one blank line):
```
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.
```
FL2VA form:
```
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot N) aligns with the S.SS-second mark of the target video.
```
Part two — three core fields, exact names, this order:
```
integrated_multimodal_description: [Shot 1] ...
overall_soundscape: ...
non_diegetic_music: ...
```
Rules: `[Shot 1]` carries no timestamp; later shots `[Shot 2] At 00:03.500, the camera cuts to…` with strictly increasing times inside the duration. Cut verbs: `the camera cuts to`, `the shot cuts to`, `the shot transitions to`, `the shot changes to`, `the shot switches to`; dissolve/fade/wipe only when requested. "A cut should introduce new information … If only the distance or a slight angle needs to change, prefer camera motion." Open `[Shot 1]` with style + initial composition (`Cinematic`, `live-action`, `2D-animated`, `3D CG`, `claymation`, `watercolor`, `vintage film`). Speakers get stable IDs `(S1)`, `(S2)`, compound `(S1,S2)`; dialogue only inside `<d>[Language] …</d>`, verbatim, untranslated. Voiceover uses the exact phrase `says in an off-screen voiceover`, and "Immediately after every voiceover `<d>` block, state that the corresponding on-screen character's lips remain closed". Dialogue across a cut: `<scenetrans>` on both sides + "continues seamlessly across the cut"; truncated by video end: `<cutoff>`. On-screen text goes in English double quotes, verbatim. `overall_soundscape`: 1–4 sentences, ambience + physical + non-verbal human sounds, no dialogue/music, `N/A` only for total silence. `non_diegetic_music`: 1–3 sentences of instrumentation/tempo/rhythm/dynamics, "do not use abstract mood words", `N/A` when none.

Ref2VA uses six sections in order: `subject_definitions`, `summary`, `retention_analysis`, `detailed_description`, `overall_soundscape`, `non_diegetic_music`. Labels `<Subject N>`, `<Picture N>`, `<Video N>`, `<Audio N>` (independent numbering). `summary` starts with a task-type prefix like `[reference generation + audio reference]` (types: keyframe completion, reference generation, video editing, video continuation, audio reuse, audio reference). `retention_analysis` markers — visuals: `fully_preserved`, `partially_preserved`, `attribute_transfer`, `weak_reference`; audio: `fully_copy`, `partially_copy`, `reference`, `weak_reference`. `detailed_description` "normally 350-500 English words". On fal, references are cited as `Image 1`, `Video 1`, `Audio 1` in free-form prompts (schema text); the `<Picture N>` labels are the official-format alternative and "the fal expander maps by order" (INFERRED).

### Verbatim example prompt 1 — Official T2VA (base-en.txt Case 1), dialogue + cut carry-over, written for ~8 s
```
integrated_multimodal_description: [Shot 1] Live-action, cinematic, a medium-wide shot frames a baker opening the shutters of a small street bakery before sunrise. The camera pushes in with small amplitude at slow speed as the middle-aged baker with a calm, slightly raspy voice (S1) places a fresh loaf on the wooden counter and says: <d>[English] First batch of the morning.</d> [Shot 2] At 00:05.000, the camera cuts to a close-up of steam rising from the sliced bread while the baker's final words carry over from the previous shot.

overall_soundscape: Wooden shutters scrape open over a quiet street as trays clink softly inside the bakery. The doorbell rings once, followed by light footsteps and the crisp sound of bread being sliced.

non_diegetic_music: A soft acoustic-guitar pattern at a moderate tempo, joined by sparse upright-bass notes and a gentle fade at the end.
```

### Verbatim example prompt 2 — Official I2VA (Case 2), first-frame anchor
```
For the target video, at 0.00 seconds into the target video, <Picture 1> (from [Shot 1]) is fully referenced.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, the young woman shown in <Picture 1> remains beside the rain-covered train window, preserving her appearance, clothing, seat position, and the carriage layout. The camera trucks right with small amplitude at slow speed as she lifts her gaze from the folded letter toward the passing city lights. Her reflection moves across the glass while the quiet, breathy young woman (S1) says: <d>[English] I get off at the next station.</d> She folds the letter along its existing crease.

overall_soundscape: The train wheels produce a steady metallic rhythm beneath a low ventilation hum. Rain ticks against the window while paper rustles softly in her hands.

non_diegetic_music: Sustained cello notes at a slow tempo with widely spaced piano tones, gradually decreasing in volume.
```

### Verbatim example prompt 3 — Official FL2VA (Case 3), 8-second single shot between two frames
```
How the reference pictures align with the target video — Picture 1 (from Shot 1) aligns with the 0.00-second mark of the target video; Picture 2 (from Shot 1) aligns with the 8.00-second mark of the target video.

integrated_multimodal_description: [Shot 1] Live-action, cinematic, a rain-soaked cyclist begins in the position and framing established by Picture 1, holding a closed black umbrella beside a silver bicycle. The camera pulls out with small amplitude at slow speed as she releases the bicycle handle, raises the umbrella above her shoulder, and presses the runner upward until the canopy opens. Water rolls from the expanding fabric while she steps beneath it, rotates the handle into the final angle, and settles into the pose, spacing, and composition established by Picture 2 at the end of the shot.

overall_soundscape: Rain falls steadily on the pavement, followed by the metallic click of the umbrella runner and the soft snap of the canopy opening. Water drips from the bicycle frame as distant traffic passes.

non_diegetic_music: N/A
```

### Verbatim example prompt 4 — "This Is Fine" (official showcase via atlascloud; I2V, ~10 s). Locked camera + timed beats + exact spoken line + text preservation + full negative block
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

### Verbatim example prompt 5 — B-roll / establishing template with explicit "no dialogue or music" (COMMUNITY, reapi), ~8 s — closest template to a narration-over-silent-visuals pipeline
```
Scene: Wide coastal fishing town at golden hour; small working boats in sheltered harbor; low warm sunlight from frame left creating long shadows; light atmospheric haze over distant buildings; natural documentary color rather than saturated travel-ad grading
Timeline:
[0–3s] Locked wide establishing shot; boats move subtly with water; distant pedestrians cross waterfront
[3–8s] Camera begins very slow lateral truck to the right, revealing additional buildings while maintaining same horizon height and lighting direction
Camera: Wide lens, eye-level distant viewpoint; locked for first three seconds, then slow rightward truck; no zoom
Audio: Distant gulls; small waves against harbor wall; faint boat rigging and distant town ambience; no dialogue or music
Constraints: Maintain same time of day, weather, light direction, and geographic continuity; avoid oversaturated colors, exaggerated lens flare, or dramatic speed ramps
```

The doc also carries 13 more verbatim prompts (QWERTY explainer 15 s 9:16; A-B-C-D children's animation; Krea brand-title reveal; UI walkthrough; talking-head ref2v; hackernoon single-shot; oxen.ai two-speaker official format; UGC beat sheet; retro anime title sequence; game-equipment UI; official expander output sample; editing prompts; voice-clone line).

---

## (e) Camera vocabulary, amplitude/speed modifiers, stacking rules

**This is the official camera syntax; the old bracket `[Push in]` / `[Pan left]` Director tokens belong to the v1 Hailuo API and are not H3's format.**

Motion types (complete list, verbatim): `Zoom In / Zoom Out`, `Push In / Pull Out`, `Pan Left / Pan Right`, `Truck Left / Truck Right`, `Tilt Up / Tilt Down`, `Pedestal Up / Pedestal Down`, `Arc Shot`, `Tracking Shot`, `Static Shot`, `Shake Slightly / Shake Strongly`, `POV`, `Roll Clockwise / Roll Counterclockwise`.

Amplitude: `with small amplitude` / `with large amplitude`. Speed: `at slow speed` / `at fast speed`.

Written as prose, not stacked tags: "The camera pushes in with small amplitude at slow speed toward the folded letter in her hands."

Stacking rules: "**One camera move per shot**, written as physical camera language (dolly/track/pan/tilt/orbit/handheld/locked-off/rack focus). 'a "dolly in while orbiting, craning up, and whip-panning" shot is usually a request for conflict' (hackernoon). Morphed: 'One camera move per clip. Stacking … degrades into drift.'" MiniMax explainer skills restrict camera to "Slow push-in… Lateral pan with multi-plane parallax… Static medium shot for host explanation… Macro close-up" and forbid "High-speed flying camera, Full 360-degree orbit…, Liquid morphing".

---

## (f) Failure-mode table (complete, symptom → cause/source → mitigation)

| Failure (source) | Workaround |
|---|---|
| Garbled/"letter-shaped noise" text when text is described not shown (atlascloud, rundiffusion) | Spell each word literally in quotes; whitelist only those words; add "do not misspell, do not add other text, do not add subtitles"; for logos/packaging pass an image reference; keep text count small (evolink: "adding more text reintroduces the spelling drift"). Scenario.com: "On-screen logos/brand text can drift; keep abstract when precision matters". |
| Unrequested speech, dialogue assigned to wrong person, gibberish filling silence, unrequested background music (Reddit round-ups via leadde/virse; weshop A/B test) | Use official format: `(S1)` IDs, `<d>[English] …</d>`, `non_diegetic_music: N/A`, explicit "no dialogue"/"no music"; for narration write `says in an off-screen voiceover … while his lips remain completely closed`; one speaker per shot. |
| Long dialogue does not fit; lips keep moving after words end (rundiffusion, deapi) | ≈2.5 words/s; leave beats for breath/reaction; give each line its own timed shot. |
| "One idea stretched over full duration" / slideshow feel (atlascloud, fal) | Timecoded shot list; ≥3 s per shot; describe start→movement→end for every action. |
| Camera "lurching"/drift when moves are stacked (hackernoon, morphed) | One camera move per shot; extra moves become framing constraints; use amplitude + speed qualifiers. |
| Identity drift, extra limbs, duplicated subjects in multi-shot pieces | Feature-list locks ("Preserve face, close-cropped hair…"), anatomy locks ("two arms, two hands, five fingers each, one sword"), "no extra people, no duplicated characters", close-ups for faces ("Show the face only in close-up or extreme close-up. In wide shots, use back view… never show a distant frontal face" — fal showcase). |
| Distant/wide-shot faces soften or pixelate; eye flicker; deformation during image+audio lip-sync (Reddit) | Compose faces at medium/close; use higher resolution (2K on `minimax/h3`); avoid audio-driven lip-sync at distance. |
| Reference-to-video output softer/more artifacts than I2V; slow R2V (Reddit) | Fewer/shorter references, clear roles per asset, sharp front/three-quarter identity image; prefer FL2V when you have the frame. |
| Slow-motion look; "Cannot output at slow-motion; audio plays at real-time pitch regardless of picture speed" (fal explainer page) | Do not request slow-mo with synced audio; say "real-time speed, no slow motion". |
| Soft dissolves/morphs appear uninvited (atlascloud) | "No soft dissolves, no fluid transitions"; describe transitions as physical events. |
| H3 Max audio is "ambience/SFX-oriented, not reliable for dialogue… less consistent at rendering clear spoken dialogue than the base MiniMax H3 model" (Scenario.com, **COMMUNITY**) | For dialogue-heavy educational clips, test H3 Max vs `minimax/h3` on the same prompt; keep dialogue short; consider separate TTS + FL2V visuals. |
| First/Last Frame mode incompatible with reference inputs; last frame only with first frame (Scenario; MiniMax API) | Separate requests: FL2V endpoint vs reference endpoint. |
| `duration` > 15 impossible; clips must be stitched | FL2V chaining with the previous clip's final frame; cut on beats; master audio track (dreampixelforge). |
| Moderation blocks (MiniMax: "Content suspected of being unlawful, pornographic, or infringing third-party rights may be blocked"; 422 `sensitive content (1026)`; fal `enable_safety_checker`) | Avoid real brands/people/likeness; fictional names ("NOIR ÉLITE", "SHIOBA LENS"). |
| Ratio errors on MiniMax direct: T2V must set a concrete `ratio`; I2V ignores it | Validate inputs client-side. |
| Prompt too long: MiniMax 7,000 chars hard limit; fal accepts 50k but expander/route to MiniMax may still cap (INFERRED) | Keep ≤7,000 chars. |
| Copying prompts written for Veo/Seedance "fails silently" (dreampixelforge) | Re-author in H3 grammar (fields, speaker IDs, timecodes). |
| Local/open-weights: full attention only, Context-IR and Regenerate-2K not open-sourced, reduced steps damage audio (Reddit) | Use hosted APIs for 2K; keep default steps. |

---

## (g) Continuity techniques present in THIS doc

The doc's continuity content is thinner than PROMPT_SESSION_00 Part F.4 implies. What it actually contains:

1. **Chaining beyond 15 s (item d.2 #15, COMMUNITY, dreampixelforge):** "For >15 s, chain clips: last frame of clip N → `image_url` of clip N+1 (FL2V), cut on beats, keep an identical style header, 'Lock one master audio track for the whole piece and align the clips to it'." Scenario.com: "Duration capped at 15 seconds with no extend-to-30s option".
2. **`end_image_url`:** "Optional URL of the image to use as the last frame, for first-to-last keyframe generation." Present on `minimax/h3-max-turbo/image-to-video`, `minimax/h3-max/image-to-video`, `minimax/h3/image-to-video`, and legacy `hailuo-03` I2V. Incompatible with reference inputs (separate requests). On MiniMax direct, `last_frame` "must be paired with first_frame".
3. **Seed discipline:** `seed integer|null` — "Random seed. A random seed is selected when omitted." The seed is **returned in the output only on reference-to-video** (`H3MaxReferenceToVideoOutput.seed`, required, "Base seed for reproducing the generation."). T2V/I2V outputs do not return a seed, so you must generate and store it yourself.
4. **Identity locks (d.2 #6):** "Lock identity by listing preservable features ('Preserve the half-up long black hair, openwork silver crown, indigo ribbon…'), separately from motion."
5. **Ref2VA `retention_analysis`** markers are the official continuity mechanism inside the reference format: `fully_preserved`, `partially_preserved`, `attribute_transfer`, `weak_reference`.
6. **Repetition stabilises** (evolink ABCD): identical LETTER→SOUND→OBJECT loop four times "is the strongest stabilizer H3 has".
7. **Reference-job assignment** (fal's #1 technique): "Use Image 1 for the overall mood, location, and film texture; Image 2 for the talent; Image 3 for the bag; and Image 4 for the closing brand mark." Undefined references "create contests".

**Not in this doc:** no ffmpeg command anywhere (no terminal-frame extraction recipe); no use of the term "style bible"; no "keyframe-then-animate" named technique; no re-anchor cadence. The `ffmpeg -sseof -0.5 -i prev.mp4 -update 1 last.png` command in PROMPT_SESSION_00 F.4 does not originate here.

---

## (h) nano-banana-pro

**Nothing.** The string `nano-banana` does not appear anywhere in this doc. No slug, no price, no edit mode, no reference-image limits. PROMPT_SESSION_00 F.4's `fal-ai/nano-banana-pro` at "≈$0.15" per keyframe is sourced elsewhere (likely `docs/research/building-blocks.md`) and is unverified by this document.

---

## Cost tables (regular = post-promo list price, output seconds only)

| Endpoint | Res | $/s | 5 s | 10 s | 15 s |
|---|---|---|---|---|---|
| `minimax/h3-max-turbo/*` regular | 480P | 0.025 | 0.125 | 0.25 | 0.375 |
| | 768P | 0.04 | 0.20 | 0.40 | 0.60 |
| `minimax/h3-max-turbo/*` promo to Sep 7 | 480P | 0.00625 | 0.031 | 0.0625 | 0.094 |
| | 768P | 0.01 | 0.05 | 0.10 | 0.15 |
| `minimax/h3-max/*` regular | 480P | 0.05 | 0.25 | 0.50 | 0.75 |
| | 768P | 0.08 | 0.40 | 0.80 | 1.20 |
| `minimax/h3-max/*` promo | 480P | 0.0125 | 0.0625 | 0.125 | 0.1875 |
| | 768P | 0.02 | 0.10 | 0.20 | 0.30 |
| `minimax/h3/*` | 480P | 0.05 | 0.25 | 0.50 | 0.75 |
| | 768P | 0.06 | 0.30 | 0.60 | 0.90 |
| | 2K | 0.13 | 0.65 | 1.30 | 1.95 |
| | 4K | 0.16 | 0.80 | 1.60 | 2.40 |

MiniMax direct pay-as-you-go: `MiniMax-H3` 768P $0.08/s, 2K $0.13/s; `MiniMax-H3-Max` 480P $0.05/s, 768P $0.08/s; `MiniMax-H3-Regeneration` 768P→2K $0.05/s. MiniMax direct inputs: audio free; images first 5 free then $0.04 each. H3-Context-IR: $0.90/M input tokens, $3.60/M output tokens.

Note: fal is cheaper than MiniMax direct for the official model at 768P ($0.06/s vs $0.08/s) and fal offers a 480P tier MiniMax direct lacks for H3.


## Contradictions with PROMPT_SESSION_00.md

- Endpoint choice: PROMPT_SESSION_00 F.1 makes `fal-ai/minimax-h3-turbo/*` the production path. The research doc's explicit recommendation is the opposite: 'Recommend using `minimax/h3-max-turbo/*` and `minimax/h3-max/reference-to-video`' because the alias is INFERRED, renders no price, isn't linked from fal's Recently Added, and its title is literally 'Minimax H3 Turbo (Unknown) API on fal'. The doc also notes the bare `fal-ai/minimax-h3-turbo` slug 404s.
- reference-to-video is NOT part of the Turbo family at Turbo prices. `minimax/h3-max-turbo/reference-to-video` returned 404 — it does not exist. The only Turbo-named ref path is the alias `fal-ai/minimax-h3-turbo/reference-to-video`, whose schema is byte-identical to `minimax/h3-max/reference-to-video`, which bills $0.08/s (2x Turbo) plus token-billed references. Part F's table implies ref2v sits alongside the $0.04/s workhorse.
- Part F F.1 says reference-to-video has '≤9 images; first references free, then token-billed'. The exact rule differs by endpoint: `minimax/h3-max/reference-to-video` bills first 4,096 tokens free then $0.02 per 1k tokens (a 1024x1024 image = 1,024 tokens, so 4 free then $0.02 each); `minimax/h3/reference-to-video` instead gives 'first 5 reference images free, each additional image $0.08'. Also the true cap is 9 images AND 3 videos AND 3 audio with a combined maximum of 12 files, and audio can never be the only reference input.
- Part F F.2 says output is 'video.url, expanded_prompt, timings.inference' as if universal. Schema: `minimax/h3/text-to-video` and `minimax/h3/reference-to-video` outputs contain video and expanded_prompt ONLY — no timings, no seed. `timings` is nullable everywhere ('Null on routes that do not report backend timings'). `seed` appears in output ONLY on reference-to-video (H3MaxReferenceToVideoOutput.seed, required).
- Part F F.4 says 'fixed seed ... within a series'. Since T2V/I2V never return a seed, seed reproducibility depends on the caller generating and persisting the integer; you cannot recover it from the receipt on the workhorse endpoint.
- Part F F.2 says aspect_ratio is 'inherited from the image on image-to-video'. More precisely: image-to-video has NO aspect_ratio field at all, and when `image_url` is omitted the request 'is handled as text-to-video (16:9 by default)'. A vertical 9:16 reel therefore requires either text-to-video with aspect_ratio:'9:16' or a genuinely 9:16 keyframe — an omitted or non-vertical image_url silently yields 16:9.
- Part F F.5's camera list omits `Zoom In / Zoom Out` and `Shake Strongly`, and abbreviates the directional pairs. The complete official vocabulary is: Zoom In / Zoom Out, Push In / Pull Out, Pan Left / Pan Right, Truck Left / Truck Right, Tilt Up / Tilt Down, Pedestal Up / Pedestal Down, Arc Shot, Tracking Shot, Static Shot, Shake Slightly / Shake Strongly, POV, Roll Clockwise / Roll Counterclockwise.
- Part F F.3 says webhooks are 'retried up to 31 times'. The 31 is an upper bound capped by result expiry: retries continue 'until the stored result expires — about 1 hour after the request completes, or about 6 minutes for results of 10 KB or more'. A large payload can therefore exhaust retries in ~6 minutes, not an hour.
- Part F F.3 says output URLs 'expire per your account's media-lifecycle setting'. The doc documents a PER-REQUEST header, `X-Fal-Object-Lifecycle-Preference: {"expiration_duration_seconds": 3600}` (or null), which the pipeline can set explicitly rather than relying on an account default. `sync_mode: true` (base64 instead of CDN URL) is a second, unmentioned mitigation.
- Part F states H3's native audio 'is ambience' as fact. The doc marks that claim COMMUNITY (Scenario.com) and applies it specifically to H3 Max: 'ambience/SFX-oriented, not reliable for dialogue… less consistent at rendering clear spoken dialogue than the base MiniMax H3 model'. The doc's mitigation is to bench H3 Max vs `minimax/h3` on the same prompt, not to assume it.
- Part F F.1 says the promo runs 'until about Sep 7'. The doc records two contradictory notes rendered on the SAME fal H3 Max pages — '50% off … ends September 1' and '75% off … ends September 7' — and instructs budgeting on regular rates.
- The doc contains NO nano-banana-pro information at all (no slug, price, edit mode, or reference limits) and NO ffmpeg command. PROMPT_SESSION_00 F.4's `fal-ai/nano-banana-pro`, the $0.15 keyframe cost, and `ffmpeg -sseof -0.5 -i prev.mp4 -update 1 last.png` are not verified by this document and must be sourced from docs/research/building-blocks.md or live.
- Part F never mentions latency. The doc's numbers matter for pipeline design: H3 Max is ~3 s wall time for a 5-s 768p clip and ~15 s for a 15-s clip; the official H3 endpoint at 2K has an OpenRouter P50 of 361.45 seconds; H3 Max Turbo's speed is unquantified anywhere.
- Part F F.2 says image_url is 'first frame' without noting it is optional/nullable on every current fal H3 endpoint (it is REQUIRED only on the legacy `minimax/hailuo-03/image-to-video`).

## Must be verified live

- `fal-ai/minimax-h3-turbo/*` identity and price: page renders no pricing block, is not in fal's Recently Added, and the alias status is INFERRED. Doc says: 'Confirm billing by running one 5-s job and reading the dashboard.'
- H3 Max Turbo's speed and quality delta vs H3 Max are not quantified anywhere on fal — only the price (half of H3 Max). Doc: 'Bench yourself with `timings.inference`.'
- Promo end dates conflict on the same fal pages (September 1 vs September 7). Only the regular rates are unambiguous.
- Latency for `minimax/h3` on fal at 2K/4K is unpublished; OpenRouter's ~361 s P50 for the official endpoint is the only datapoint.
- Whether fal's `balanced`/`quality` expansion is MiniMax's H3-Context-IR or fal's own LLM is unverified per route — the schema implies both paths exist ('Null when … performed internally by MiniMax's hosted API').
- Legacy `hailuo-03` slug pricing and deprecation timeline not verified.
- fal `minimax/h3` 4K is an upscale of the 768P base per the schema; its quality vs MiniMax's 2K in-context regeneration is not verified.
- The 7,000-char practical prompt ceiling: fal's schema allows 50,000 but 'the expander/route to MiniMax may still cap' — marked INFERRED.
- Image-to-video pricing on Turbo/Max is marked 'INFERRED same as T2V; the page block is shared' — not independently verified.
- LoRA endpoint pricing ($0.0625/$0.075/$0.1625/$0.20) is a search-result figure; the page was not re-verified.
- Mapping of official-format `<Picture N>`/`<Video N>`/`<Audio N>` labels onto fal's order-based `Image 1`/`Video 1`/`Audio 1` convention is INFERRED; the schema documents only the 'Image N' form.
- Reddit-sourced failure modes could not be fetched directly (only aggregator write-ups leadde.ai and virse.ai) and are marked COMMUNITY, not verified.
- MiniMax open-weights license territory (EU/UK/South Korea/US only, 'Powered by MiniMax H3' notices, prior written authorization above US$20M revenue, no using outputs 'to improve any other artificial intelligence model') — doc says 'Confirm with counsel before self-hosting from India.' The hosted API (fal/MiniMax) is global.
- PROMPT_SESSION_00 itself instructs: 'Verify every field against fal's live schema before you rely on it' and 'Re-verify the live schema on day one and record the exact fields you use in SYSTEM.md.'
