---
status: current
authority: research
note: read-only source research, 2026-09-03.
---

# Building blocks for a personal anti-doomscroll reels app (TS/Node + React, MiniMax H3 via fal.ai)

Research date: 2026-09-03. Scale assumption: owner + ~4 friends, macOS dev box + external SSD, must reach iPhones.

Legend: **READ** = taken from a fetched page/README/API this session. **INFERRED** = from my own knowledge or from a search-engine summary I could not verify against the primary page. Star counts / last-push dates are READ from the GitHub API on 2026-09-03.

---

## 1. Vertical snap-scroll reel player (React) + iOS Safari constraints

### Candidate code to borrow from (none worth taking as a dependency; all are small enough to read and re-implement)

| Item | URL | License | Maturity | Borrow | Gotchas |
|---|---|---|---|---|---|
| react-vertical-feed | https://github.com/reinaldosimoes/react-vertical-feed | MIT | 14 stars, pushed 2026-08-31 | Simplest correct shape: CSS `scroll-snap-type: y mandatory`, each item fills container, `IntersectionObserver` at threshold 0.75 toggles play/pause, videos default `muted playsInline autoplay preload="metadata"`, `overscroll-behavior-y: contain`, `onEndReached` for infinite load. Zero runtime deps. (READ) | No virtualization — mounts every item. Fine for 5–20 reels, fatal past the iOS decoder limit (below). |
| react-tiktok-style-video-scroller | https://github.com/neomavkda3/react-tiktok-style-video-scroller | MIT | 1 star, pushed 2026-04 | Shows the virtualization pattern: `@tanstack/react-virtual` + `react-intersection-observer`, keyboard nav, snap. (READ from search summary; INFERRED details) | Toy-grade; read it, don't depend on it. |
| LogRocket "custom TikTok autoplay hook" | https://blog.logrocket.com/build-custom-tiktok-autoplay-react-hook-intersection-observer/ | article | — | The `useIntersectionObserver`-style hook. (INFERRED) | — |
| Media-pool pattern | https://dev.to/shihn/autoplaying-back-to-back-videos-on-the-web-using-a-media-pool-c6n | article | — | Fixed pool of ~7 `<video>` elements; 3 active (prev/current/next); the **"blessing" trick**: in the first user-gesture handler (tap to unmute) call `play()`/unmute on *every pooled element* then immediately re-mute the inactive ones, so all elements are gesture-unlocked and later programmatic unmuted `play()` works without another tap. Pool elements are pre-loaded with a tiny silent MP4 so they can be muted/unmuted. Queue operations per element to avoid `play()`/`pause()` interruption errors. (READ) | Keep pool size well under 16. |
| Swiper | https://github.com/nolimits4web/swiper | MIT | 41.9k stars, pushed 2026-09-02 | If you want a library: outer Swiper `direction: 'vertical'`, inner horizontal Swiper with **`nested: true`** — this is Swiper's documented fix for touch conflicts between axes. (READ from search summary) | Heavy; `virtual` slides + nesting + React had reported problems (discussion #6859). |
| Embla | https://github.com/davidjerleke/embla-carousel | MIT | 8.4k stars, pushed 2026-08-21 | `axis: 'y'` + WheelGesturesPlugin `forceWheelAxis: 'y'`. | Nested carousels are a **known problem** (issue #141: inner drag scrolls parent). Prefer Swiper or native scroll-snap for the vertical+horizontal branch. |
| keen-slider | https://github.com/rcbyr/keen-slider | MIT | 5.0k stars, pushed 2026-01 | Lightweight alternative. (INFERRED) | Less active. |
| @use-gesture/react | https://github.com/pmndrs/use-gesture | MIT | 9.6k stars, pushed 2024-07 | If you hand-roll gestures: `useDrag` with `axis: 'lock'` gives per-gesture axis locking (vertical = next reel, horizontal = branch). (INFERRED) | Stale-ish maintenance; works. |

### Recommended player architecture (INFERRED synthesis)
- **Native CSS scroll-snap for the vertical axis** (`scroll-snap-type: y mandatory; height: 100dvh; overscroll-behavior: contain`), one `<section>` per reel with `scroll-snap-align: start; scroll-snap-stop: always` (prevents skipping reels on a fast flick).
- **Horizontal branch**: either (a) a nested horizontal scroll-snap container inside the active reel only — mobile browsers axis-lock nested scrollers natively — or (b) Swiper nested. Sources warn nested snap containers are the flakiest part of scroll-snap; test on real iOS. Only render the horizontal branch container for the *current* reel to avoid extra `<video>` mounts.
- **Only mount `<video>` for prev/current/next** (3 elements); render posters (first frame JPEG) for everything else. Use `preload="metadata"` on neighbors, `preload="auto"` on current. Detect current via IntersectionObserver threshold ≥0.75 or `scrollend` event + `Math.round(scrollTop / clientHeight)`.
- **iOS decoder limit is ~16 concurrent `<video>` elements**: Tumult forum + Mux `elements` issue #876 — the 17th shows black, error "The decoder required for this media is busy". (READ from search summary.) This is why virtualization is not optional.
- **Autoplay**: must have `muted`, `playsinline`, `autoplay` attributes (set `video.muted = true` in JS too — React's `muted` prop has a known quirk of not being written as an attribute on first render; INFERRED). Unmuted playback needs the blessing trick above.
- **MP4 progressive over HLS** for short reels: Mux documented a Mobile Safari HLS bug with short looping clips; hls.js cannot run on iOS Safari (no MSE except Managed Media Source in newer iOS), and native HLS adds nothing for 10–60s files on a fast link. Serve MP4 with `-movflags +faststart` and correct HTTP Range support (Express `serve-static` does this). (READ: Mux blog; INFERRED: faststart/range.)
- **PWA**: add-to-home-screen works; standalone mode keeps the same autoplay/gesture rules; use `100dvh` and `env(safe-area-inset-*)`; iOS PWAs have their own storage sandbox separate from Safari (login cookies don't carry over — sign in once inside the PWA). (INFERRED)

---

## 2. Open-source short-video pipelines and assembly

| Item | URL | License | Maturity | What to borrow | Gotchas |
|---|---|---|---|---|---|
| MoneyPrinterTurbo | https://github.com/harry0703/MoneyPrinterTurbo | MIT | 119.8k stars, pushed 2026-09-02 | The reference *stage list*: script (LLM) → keyword extraction → footage sourcing → TTS → subtitles (two modes: "edge" = derive from TTS timing, fast; "whisper" = local transcription, precise) → assembly (ffmpeg/moviepy). Supports MiniMax as LLM/TTS and lists "MiniMax H3" as a footage source already. (READ) | Python; whisper model download ≈3 GB; ffmpeg auto-download can fail. Use it as a design reference, not code. |
| ShortGPT | https://github.com/RayVentura/ShortGPT | MIT | 7.9k stars, **last push 2025-02** (stale) | `ContentShortEngine` step model (script → TTS → assets → captions → `EditingEngine`); EdgeTTS as free TTS. (READ) | Effectively unmaintained; moviepy-based. |
| Remotion | https://github.com/remotion-dev/remotion | Custom (free for individuals and teams ≤3 people incl. commercial; Company License $25/seat, min $100/mo for 4+) | 58.1k stars, pushed 2026-09-02 | `@remotion/captions` (`Caption` type with `startMs/endMs/timestampMs`, `createTikTokStyleCaptions()`), `@remotion/install-whisper-cpp` (`transcribe()` → `toCaptions()` using whisper.cpp DTW `t_dtw` token timestamps), `openAiWhisperApiToCaptions()`, and the **template-tiktok** repo (277 stars, pushed 2026-08-26) which is a working word-by-word animated caption overlay. Render via headless Chrome. (READ) | Rendering is Chrome-based (slower, heavier than ffmpeg). The ≤3-people free tier fits a personal app; a 5-person *friend group* is not a "team" but read the FAQ if in doubt. |
| Revideo | https://github.com/redotvideo/revideo (now midrender/revideo) | MIT | 4.0k stars, pushed 2026-07-15 | Motion-Canvas-derived TS scene graph, `renderVideo()` headless + React player for preview; MIT if Remotion's license bothers you. (READ) | PostHog telemetry on by default (`DISABLE_TELEMETRY=true`). Smaller ecosystem than Remotion. |
| editly | https://github.com/mifi/editly | MIT | 5.5k stars, **last push 2025-05** | Declarative JSON edit spec: `clips[].layers[]` (video, image, title, subtitle, fill-color, canvas, GL shaders), `audioTracks[]` with `mixVolume`, ducking/normalization options, auto letterbox/crop, transitions. Good model for *your own* JSON assembly spec. (READ) | Native GL deps (`gl`, canvas); ESM-only; maintenance slowed. Prefer plain ffmpeg. |
| CaptionsPlease | https://github.com/ozten/CaptionsPlease | MIT | 2 stars | Tiny example of TikTok captions + silence removal. (READ from search) | Toy. |

### ffmpeg recipes (assembly without any framework)
All commands target 1080x1920 9:16, 24 fps (H3 outputs 24 fps natively). Sources: concat/scale/pad — ffmpeg-micro/ffmpeglab guides (READ); sidechain ducking — ffmpeglab amix guide (READ); last frame — 32blog/kombitz (READ); scdet — FFmpeg filter docs (READ); subtitles/ass — ffmpeg-cookbook (READ). Flag combinations marked INFERRED are mine.

```bash
# ffprobe: duration, dims, fps, codecs as JSON (INFERRED)
ffprobe -v error -show_entries format=duration:stream=index,codec_type,codec_name,width,height,r_frame_rate -of json clip.mp4

# First frame (poster) and LAST frame (for image-to-video continuity chaining)
ffmpeg -y -i clip.mp4 -frames:v 1 first.png
ffmpeg -y -sseof -0.5 -i clip.mp4 -update 1 last.png          # seeks 0.5s before EOF; -update overwrites so the final write is the true last frame (READ)

# Normalize + concat N generated clips with their native audio (concat FILTER, re-encodes; use when clips may differ)
ffmpeg -y -i c1.mp4 -i c2.mp4 -i c3.mp4 -filter_complex "\
[0:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v0];\
[1:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v1];\
[2:v]scale=1080:1920:force_original_aspect_ratio=decrease,pad=1080:1920:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=24[v2];\
[v0][0:a][v1][1:a][v2][2:a]concat=n=3:v=1:a=1[v][a]" \
-map "[v]" -map "[a]" -c:v libx264 -crf 20 -preset medium -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart stitched.mp4

# Concat DEMUXER (stream copy; only when every clip already has identical codec/size/fps/timebase — true if all came from the same H3 endpoint + resolution)
printf "file '%s'\n" /abs/c1.mp4 /abs/c2.mp4 /abs/c3.mp4 > list.txt
ffmpeg -y -f concat -safe 0 -i list.txt -c copy stitched.mp4

# Mix narration + looped music with sidechain ducking + loudness normalize; keep video (INFERRED composition of READ pieces)
ffmpeg -y -i stitched.mp4 -i narration.wav -i music.mp3 -filter_complex "\
[2:a]aloop=loop=-1:size=2e9,volume=0.5[m];\
[1:a]asplit=2[nv][nk];\
[m][nk]sidechaincompress=threshold=0.02:ratio=6:attack=50:release=400[md];\
[nv][md]amix=inputs=2:duration=first:normalize=0,loudnorm=I=-16:TP=-1.5:LRA=11[a]" \
-map 0:v -map "[a]" -c:v copy -c:a aac -b:a 160k -shortest mixed.mp4
# If you want H3's native ambience under narration, add [0:a] as a third amix input at low volume.

# Burn captions. ASS keeps full styling (word highlight, positions); SRT + force_style for simple styling
ffmpeg -y -i mixed.mp4 -vf "ass=captions.ass" -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a copy -movflags +faststart final.mp4
ffmpeg -y -i mixed.mp4 -vf "subtitles=captions.srt:force_style='FontName=Inter,FontSize=22,PrimaryColour=&H00FFFFFF,OutlineColour=&H00000000,Outline=2,Alignment=2,MarginV=280'" -c:a copy final.mp4
# Burn-in always re-encodes video (READ). Note ASS colours are &HAABBGGRR.

# Scene-change detection (for QA: an unintended cut inside one generated clip = artifact)
ffmpeg -i clip.mp4 -vf "scdet=t=10,metadata=mode=print:key=lavfi.scd.time" -f null - 2>&1 | grep scd   # threshold good range 8–14 (READ)
# Older select-based variant: -vf "select='gt(scene,0.4)',showinfo"

# Frame sampling for the VLM witness: 1 fps, downscaled
ffmpeg -i clip.mp4 -vf "fps=1,scale=512:-2" -q:v 3 frames/f_%03d.jpg
```

---

## 3. Narration / TTS and word timestamps

| Option | Price | Word timestamps? | Notes |
|---|---|---|---|
| **MiniMax T2A direct** (platform.minimax.io, `speech-2.8-hd`/`-turbo`, also 2.6/02) | Official: speech-2.8-hd **$100/1M chars**, speech-2.8-turbo **$60/1M chars** (READ from search summary of official pricing page; verify on your dashboard) | **YES, natively.** `subtitle_enable: true` returns `subtitle_file` (JSON, ms timestamps); `subtitle_type` selects sentence-level (default, ≤50-char chunks), **word-level**, or streaming word-level. Non-streaming only. Max 10,000 chars/request; formats mp3/pcm/flac/wav/opus; sample rates up to 44.1k. (READ: https://platform.minimax.io/docs/api-reference/speech-t2a-http) | This is the winner: one call yields audio + word timings → captions with no ASR step. Voice cloning and Voice Design exist too. The key already sits in Keychain (`minimax_api_key`) per project memory. |
| MiniMax speech on fal (`fal-ai/minimax/speech-2.8-hd`, `speech-02-hd`, etc.) | **$0.10 / 1,000 chars** (= $100/1M) (READ) | Not exposed by the fal wrapper as far as the page shows (READ: output is just `audio.url`) | Same price as direct, fewer features. Use direct API. |
| ElevenLabs | ~$0.10/1k chars (v2/v3), ~$0.05/1k (Flash/Turbo) on API plans (READ from summary) | Yes — `/v1/text-to-speech/{voice_id}/with-timestamps` returns **character-level** `alignment.char_start_times_ms/char_end_times_ms`; derive words by splitting on spaces (pipecat has a helper). (READ) | Best quality/emotion; most expensive. |
| OpenAI `gpt-4o-mini-tts` | $0.60/1M text-in tokens + $12/1M audio-out tokens ≈ **$0.015/min** (INFERRED; token-based so not per-char). `tts-1` $15/1M chars, `tts-1-hd` $30/1M chars (INFERRED) | No timestamps | Cheap, decent. Needs ASR for captions. |
| Kokoro-82M local (`kokoro-js`) | Free. npm `kokoro-js` 1.2.1 (May 2025), Apache-2.0; 82M params, runs on CPU via Transformers.js/ONNX (`dtype: "q8"`, `device: "cpu"`), 28 English voices (`af_heart`, `af_bella`, `bf_emma`), `TextSplitterStream` streaming. (READ: https://github.com/hexgrad/kokoro/tree/main/kokoro.js) | JS build exposes phonemes, **not** word timestamps; the Rust port (Kokoros `--timestamps`) and Kokoro-FastAPI do emit per-word TSV. (READ from search summary) | Good fallback / dev-mode voice; quality below MiniMax/ElevenLabs. 24 kHz output (INFERRED). |

### ASR for word timestamps (only needed if you don't use MiniMax's `subtitle_file`)
- **faster-whisper** (MIT, 25.2k stars, last push 2025-11): `model.transcribe(audio, word_timestamps=True)` → `segment.words[].start/.end/.word`. CPU INT8 works on macOS. (READ — corrects a search summary that wrongly said it lacks word timestamps.)
- **whisper.cpp** (MIT, 53.4k stars, pushed 2026-08-31): `-ml 1` / `--output-json-full` with DTW `t_dtw` token times when built with a DTW-aheads preset; Metal on Apple Silicon. Remotion's `@remotion/install-whisper-cpp` wraps install + `transcribe({ tokenLevelTimestamps: true })` + `toCaptions()`. (READ)
- **WhisperX** (BSD-2, 23.9k stars): forced alignment for the most accurate word times + diarization. **whisper-timestamped** (AGPL-3.0 — avoid). (READ)
- **Deepgram Nova-3** batch ≈ **$0.0043/min**, word timestamps included. (READ from summary)

---

## 4. Continuity across generated clips (H3 on fal)

### fal endpoints (slugs READ from fal pages unless noted)
| Slug | Inputs | Price | Notes |
|---|---|---|---|
| `minimax/h3/image-to-video` | `prompt` (req), `image_url` (first frame; sets aspect ratio), **`end_image_url`** (last frame → first/last keyframe interpolation), `duration` (int, default 5; model range **4–15 s**), `resolution` enum `480P|768P|2K|4K` (default `2K`), `prompt_expansion_mode` `fast|balanced|quality`, `seed`, `enable_safety_checker`, `sync_mode` | **$0.05/s @480p, $0.06/s @768p, $0.13/s @2K, $0.16/s @4K** | Output `{ video: {url,content_type,file_name,file_size}, expanded_prompt }`. Omit `image_url` → text-to-video 16:9. Native stereo audio is generated in the same pass (READ: HF writeup). |
| `minimax/h3/text-to-video` | prompt, duration, resolution, aspect ratio (9:16 supported) | same per-second table (INFERRED) | Use only for establishing shots. |
| `minimax/h3/reference-to-video` | `prompt`, `reference_image_urls` (≤9, subject+style), `reference_video_urls` (≤3, motion), `reference_audio_urls` (≤3), `aspect_ratio`, `duration`, `resolution` | same per-second table; **first 5 reference images free, then $0.08/image** on fal (MiniMax direct says $0.04) | Prompt cites refs by order ("Image 1 is the locked character reference… preserve …"). This *is* the character/subject-reference feature (successor of S2V-01). |
| H3 Max (fal post-trained fast variant, 480p/768p) | — | cheaper/faster (INFERRED) | Slug not verified (fal page rate-limited me); look under fal "minimax/h3-max" or the fal MiniMax H3 landing page. |
| Video edit endpoint | — | — | Mentioned on fal's H3 page; not needed. |
| MiniMax direct: first+last frame API | https://platform.minimax.io/docs/api-reference/video-generation-fl2v | $0.13/s @2K (READ) | Same model without fal; fal adds queue/webhooks/CDN. |

Other model facts (READ: https://huggingface.co/blog/ResterChed/minimax-h3-hailuo-3-0): 24 fps fixed; aspect 21:9/16:9/4:3/1:1/3:4/9:16/adaptive; 12 files max per request, 64 MB body; audio refs must accompany an image/video; open weights announced under a "MiniMax Community License" (<$20M revenue, attribution) but not shipped as of Aug 2026.

### Keyframe image models on fal (for a consistent *start frame* before image-to-video)
| Slug | Price | Why |
|---|---|---|
| `fal-ai/nano-banana-pro` / `fal-ai/nano-banana-pro/edit` | **$0.15/image** (4K double); 1K/2K/4K; aspect incl. 9:16; edit accepts **up to 14 reference images**, "consistency for up to 5 people" (READ) | Best for a **style bible + character sheet → per-shot keyframe** loop: feed the character sheet + previous shot's last frame + the shot description. |
| `fal-ai/nano-banana-2`, `nano-banana-2/edit` | cheaper tier (INFERRED) | Same family, faster. |
| `fal-ai/flux-2-pro`, `fal-ai/flux-2-pro/edit` | **$0.03 first MP + $0.015/extra MP** (≈$0.045 for 1080p) (READ) | Cheapest high-quality option; multi-reference edit. |
| `bytedance/seedream/v5/lite/edit` (Seedream 5) | — | Alternative editor. (READ slug only) |

> **Superseded 2026-09-11 — re-read live off fal. `steering/BUDGET.md` "Image models — verified
> rates" is authoritative; the table above is kept as the 2026-09-03 record.** Three rows were
> wrong or incomplete. **`nano-banana-2` is $0.08/image** (14 refs, explicit 9:16) — not an
> unpriced "cheaper tier", and the cheapest candidate clearing both hard requirements.
> **`seedream/v5/lite/edit` is $0.035/image flat, 10 refs, ≤9MP**, and documents no 9:16
> anywhere. **flux-2-pro's formula bills input megapixels as well as output**, so "≈$0.045 for
> 1080p" understates an edit call carrying a reference (~$0.06); its `portrait_16_9` preset is
> 576×1024, below the 768P clips need. nano-banana-pro's $0.15 is confirmed.

### Continuity techniques (synthesis; INFERRED unless marked)
1. **Style bible as text + images**: keep a 5–8 image "bible" (character turnaround, palette board, environment plates) generated once with Nano Banana Pro; pass ≤5 of them (free tier) as `reference_image_urls` to every `reference-to-video` call, or as edit references when making each shot's keyframe.
2. **Keyframe-then-animate**: for each shot, generate a 9:16 keyframe (Nano Banana Pro edit with bible refs + previous `last.png`), QA it cheaply with the VLM, *then* `image-to-video` with `image_url=keyframe`. Images are ~$0.15 vs ~$0.65–1.30 for a 5–10 s 2K clip, so reject early.
3. **Last-frame chaining**: `ffmpeg -sseof -0.5 -i prev.mp4 -update 1 last.png` → next shot's `image_url`. Expect slow drift/quality decay after 3–4 hops; re-anchor with a fresh keyframe from the bible.
4. **First+last interpolation** (`image_url` + `end_image_url`) for planned transitions between two keyframes; keep them visually close or H3 will invent a cut.
5. **Fixed `seed`** per series and identical `resolution`/`duration` so the concat demuxer can stream-copy.
6. Resolution economics: 768p ($0.06/s) is plenty for a phone feed; 2K is 2.2x the price. A 45 s reel of 6 clips ≈ $2.70 at 768p, ≈ $5.85 at 2K, plus keyframes ≈ $0.90.

### fal client (READ: fal queue docs + npm)
`@fal-ai/client` 1.10.1 (MIT). `fal.subscribe(slug, {input})` blocks; `fal.queue.submit(slug, {input, webhookUrl})` → `{request_id}`; `fal.queue.status/result`. Webhook POST `{request_id, status: "OK"|"ERROR", payload}` — reply 200 fast. **Media URLs expire per your account's media-expiration setting — download to the SSD immediately.** `fal.storage.upload(file)` exists for sending local keyframes (INFERRED name; verify in docs).

---

## 5. Visual QA ("blind witness") for generated clips

| Judge | Access | Price | Notes |
|---|---|---|---|
| **MiniMax M3** (vision + video) | platform.minimax.io OpenAI-compatible chat: content parts `image_url` **and `video_url`** (inline ≤50 MB video, ≤10 MB image, 64 MB body; larger via Files API `mm_file://{id}` up to 512 MB); `detail: low|default|high`, `max_long_side_pixel`. ViT 336–2016 px dynamic. (READ from summary) | OpenRouter lists **$0.23 in / $0.96 out per 1M tokens**, 1M context, images+video accepted (READ) | Send the *whole clip* as a blind witness — no frame sampling needed. Project memory says M3 is the only MiniMax vision model. |
| fal `openrouter/router/vision` | any VLM (Claude, GPT, Gemini, Qwen, Pixtral…) via one fal endpoint (READ) | pass-through | Convenient if you're already on fal; images only. |
| Qwen3-VL (8B/30B-A3B/32B/235B) via OpenRouter | ~$0.10–0.20 / 1M input (READ) | cheapest second opinion | Good OCR for garbled-text checks. |
| Gemini 3.x Flash | ~$0.50/1M input (READ from summary) | — | Native video input, strong. |

**Method (INFERRED synthesis, informed by Artifact-Bench 2026 / VQ-Insight / VideoScore findings that general VLMs are mediocre at spotting AI artifacts unless asked pointed questions):**
1. *Blind description* (no prompt shown): "Describe what happens; list every on-screen text verbatim; count hands/fingers when visible; note any object that morphs, pops in/out, or any sudden cut." Compare with the shot list via a second LLM call → alignment score.
2. *Targeted probes* on sampled frames (`fps=1`, 512 px): hands, text legibility (ask for verbatim OCR; garble = fail), face count consistency, duplicate limbs.
3. *Signal checks without a VLM*: `scdet` score spikes inside a single clip (unwanted cut); ffprobe duration ≠ requested; audio RMS silence; last-frame vs first-frame of next clip SSIM (drift). PySceneDetect (BSD-3, 5.1k stars) offers `detect-adaptive`/`detect-content`/hash detectors if you want Python — ffmpeg `scdet` is faster and enough.
4. Judge both keyframes (cheap) and clips; retry with a new `seed` or regenerate keyframe on fail; cap retries at 2.

---

## 6. Local-first backend on macOS + external SSD

### Database
- **better-sqlite3** (MIT, 7.5k stars, pushed 2026-08): fastest, synchronous (fine for SQLite), and Drizzle's default SQLite driver; **drizzle-kit does not support `node:sqlite`** (issue #5471), so `node:sqlite` is out for migrations. `@libsql/client` is async-only and mainly useful if you later want Turso sync. (READ)
- **Drizzle ORM** (Apache-2.0, 35.7k stars). Postgres-in-Docker buys nothing here except if you pick pg-boss/graphile-worker.
- Gotcha (INFERRED): keep the SQLite file on the internal disk or an **APFS** external volume with WAL mode; avoid exFAT/network volumes (locking). Media on the SSD is fine. Unmount = stop the worker (project rule already in memory).

### Job queue without Redis
| Option | Notes |
|---|---|
| **plainjob** https://github.com/justplainstuff/plainjob | MIT, 98 stars, repo pushed 2026-08-27 but npm still 0.0.14 (Oct 2024); `defineQueue/defineWorker`, `queue.add`, `queue.schedule` (cron), delayed jobs, timeouts/re-queue, multi-process via `fork()`. Retries not documented. (READ) |
| **workmatic** https://github.com/litepacks/workmatic | MIT, 7 stars, v1.1.3 Jun 2026; priorities, delayed, retries with backoff, lease-based claims, built-in dashboard. (READ from search) |
| **pg-boss** (MIT, 3.9k) / **graphile-worker** (MIT, 2.4k) | Mature, but require Postgres. pg-boss has job dependencies/workflows, singleton keys, dead-letter, Drizzle adapter; graphile-worker has 2–3 ms latency via LISTEN/NOTIFY. (READ) |
| **Hand-rolled** | For a single worker process: one `jobs` table (`id, kind, payload, state, attempts, run_at, locked_at, error`), claim with `UPDATE … SET state='running', locked_at=… WHERE id = (SELECT id … WHERE state='queued' AND run_at<=now ORDER BY priority, id LIMIT 1) RETURNING *`, poll every 500 ms. ~150 lines; matches your plan→research→shots→generate→assemble→judge DAG as `parent_id` rows. (INFERRED) |

### Media storage / egress (READ from pricing summaries)
- **Local disk first**: Node `serve-static`/`res.sendFile` honours HTTP Range; put `/media` behind the same auth. 50 GB on the SSD costs nothing.
- If you need off-box: **Cloudflare R2** 10 GB free, then $0.015/GB-mo, **$0 egress** → 50 GB ≈ $0.60/mo. **Backblaze B2** 10 GB free, ~$6/TB-mo, egress free up to 3× stored → ≈ $0.30/mo. **Supabase Storage** 1 GB free then Pro $25/mo, $0.021/GB + $0.09/GB egress over quota → worst fit.

### Reaching phones
- **Owner**: Tailscale app on iPhone → `https://mac.tailnet.ts.net` via `tailscale serve` (private, no exposure). Tailscale personal plan allows only 3 users (INFERRED) — don't invite all 4 friends as tailnet users.
- **Friends (no install)**: **Tailscale Funnel** — public HTTPS on ports 443/8443/10000 only, auto TLS, viewers need nothing, relayed with **non-configurable bandwidth limits** (numbers undisclosed) and requires the open-source macOS variant (`tailscaled`) for full support. (READ) Video streaming through Funnel may throttle — test with a 20 MB reel.
- **Cloudflare Tunnel + Cloudflare Access**: free, custom domain, **Access is free for ≤50 users** with Google/GitHub/one-time-PIN login → a friends allowlist by email with no app code. Better throughput than Funnel for MP4 delivery. (READ) Cloudflare's free CDN ToS on heavy video is tolerant at personal scale but R2/Stream is the "intended" path (INFERRED).
- The Mac must stay awake: `caffeinate -s` or Energy Saver "prevent sleeping"; run the worker under launchd. (INFERRED)

---

## 7. Research / citation tooling for the script step

| Service | Free tier | Paid | Notes (READ from pricing pages) |
|---|---|---|---|
| **Exa** https://exa.ai/pricing | $20 on signup + **$10/month** | $7/1k standard search, $12–15/1k deep; contents $1/1k pages (+$1/1k with summaries) | Neural search + built-in full-text "contents" + highlights = fewest calls per cited fact. |
| **Tavily** https://www.tavily.com/pricing | **1,000 credits/mo** | $0.008/credit PAYG | Citation-ready snippets; extract endpoint. |
| **Brave Search API** https://brave.com/search/api/ | **$5 credit/mo** (≈1k queries) | $5/1k (Search, 50 QPS), Answers $4/1k + tokens; "LLM Context" grounding included in Search plan | Independent index; best raw-search value. |
| **Firecrawl** https://www.firecrawl.dev/pricing | **1,000 credits/mo**, 2 concurrent | Hobby $16/mo 5k credits; scrape 1 credit/page, search 2 credits/10 results | Best for JS-rendered pages and structured extraction. |
| **Jina Reader** https://jina.ai/reader | `r.jina.ai/<url>` **no key: 20 RPM free**; key: 500 RPM + **10M free tokens**; `s.jina.ai` search costs ≥10k tokens/request | per-token after that | Zero-setup URL→markdown; use as the fallback fetcher. |
| **defuddle** (kepano) https://github.com/kepano/defuddle | MIT, 9.2k stars, pushed 2026-08-25 | — | Node via `defuddle/node` + JSDOM/linkedom; **Markdown output**, 14+ metadata fields (author, published, schema.org); "more forgiving than Readability"; author says "very much a work in progress"; may call FxTwitter for client-rendered tweets (disable). (READ) |
| **@mozilla/readability** https://github.com/mozilla/readability | Apache-2.0, 11.4k stars | — | Returns cleaned HTML, not markdown; highest *median* score in Trafilatura's benchmark (0.970) but lower F1 (0.874) than Trafilatura (0.909). (READ) |
| **trafilatura** https://github.com/adbar/trafilatura | Apache-2.0, 6.8k stars, Python | — | Best F1 in its own benchmark; 7 output formats; Python only (shell out or skip). (READ) |

Pattern (INFERRED): Exa or Brave for discovery → Jina/defuddle for full text → store `{url, title, published, quote, retrievedAt}` per claim → script writer must attach a claim id to every sentence → on-screen "sources" card at the end of the reel and a tappable citation list in the app.

---

## 8. Products to learn UX / pipeline from

| Product | Pipeline (as published) | Take-aways |
|---|---|---|
| **NotebookLM Cinematic + Short Video Overviews** (Mar 2026) | **Gemini 3 = "creative director"** (narrative, style, format), **Nano Banana Pro = image assets**, **Veo 3 = animation**; Short Overviews ≈ **60 s vertical**, hook → single core claim + evidence → CTA; pulls labelled figures from sources and shows **source filenames as on-screen anchors**; guide warns compression can mislabel charts → human verify. (READ; corrects a search summary that said Nano Banana did narration) | Exactly your stack shape (planner LLM → image model → video model). Copy: one-idea-per-reel, source anchors on screen. |
| **Higgsfield Explainer** | topic/URL/file → single-pass script + scenes + narration; **preset = style bible** ("defines aesthetic, motion logic, visual character of the entire video") applied to every scene; 20 s–10 min; 9:16 available; 40+ voices; no post-edit affordances. (READ) | Presets-as-style-bible is the right consistency lever. Also has a "Shorts Studio" for restyling existing clips (not relevant). |
| **Google Vids** | "Help me create": prompt + @docs → **outline → suggested scenes** with text/media/script/voiceover; Veo 3.1 avatars + Nano Banana 2 for avatar look; voiceover with audio tags. (READ from summary) | Outline→scenes editable *before* rendering = cheap human gate. |
| **invideo AI** | LLM script → TTS → **semantic-embedding clip matching** to 16M stock assets → captions/music. (READ from summary) | Not generative; but embedding-based retrieval is a good fallback for B-roll. |
| **Pictory** | script → scene split per paragraph → stock match → captions → TTS. (READ from summary) | Same. |
| **Hedra Character-3** | image + audio → lip-synced talking head. | Only if you want a presenter; otherwise skip. |

---

## Recommended stack for THIS project

| Layer | Pick | Why (see sections) |
|---|---|---|
| App | React + Vite PWA, TypeScript | iPhone via Safari/home screen; no native build. |
| Player | Native CSS scroll-snap (y, `scroll-snap-stop: always`) + IntersectionObserver hook + **3-element `<video>` window** with media-pool blessing; Swiper `nested:true` (or a nested x scroll-snap) *only inside the active reel* for horizontal branches | iOS 16-decoder cap; MP4+faststart, no HLS. |
| API/server | Node 22 + Hono or Express, `serve-static` for `/media` (Range), simple email-allowlist session | Tiny surface. |
| DB | **SQLite (better-sqlite3) + Drizzle** | drizzle-kit support, zero ops. |
| Queue | **Hand-rolled SQLite `jobs` table** (or plainjob if you want cron for free) — single worker process | 7–98-star queue libs vs 150 lines you control; pg-boss only if you adopt Postgres. |
| Orchestrator worker | TS state machine over job rows: plan → research → shots → keyframes → clips → assemble → judge; every stage writes artifacts to `/Volumes/SSD/reels/<id>/` | Resumable, inspectable. |
| Planner/writer/judge LLM | MiniMax M3 (text; also the vision witness) | One vendor, cheap, video input. |
| Research | Exa (discovery + contents) or Brave; Jina `r.jina.ai` / defuddle for full text | Free tiers cover a personal cadence. |
| Keyframes | `fal-ai/nano-banana-pro(/edit)` with a 5-image style bible; FLUX.2 pro for cheap variants | Character consistency, 9:16. |
| Clips | `minimax/h3/image-to-video` @768P, `duration` 5–8, `end_image_url` for planned transitions; `reference-to-video` for character-heavy shots | $0.06/s; native audio. |
| Narration | **MiniMax T2A direct with `subtitle_enable` word-level** | Free word timestamps → captions. Kokoro-js for offline/dev. |
| Captions/assembly | ffmpeg only (ASS burn-in from MiniMax word timings); Remotion **only** if you want animated word-pop captions and are fine with Chrome rendering | Simpler, faster, no license question. |
| QA | M3 blind-witness on the whole clip + `scdet` + ffprobe checks; retry ≤2 | |
| Reach | Owner: Tailscale Serve. Friends: **Cloudflare Tunnel + Access (Google login allowlist)**; Funnel as the zero-domain fallback | |
| Storage | SSD; R2 later if you ever want off-box (10 GB free, $0 egress) | |

### Do NOT build (a library/service already covers it)
- Snap physics / momentum scrolling → CSS scroll-snap (or Swiper).
- Word-level timing / forced alignment → MiniMax `subtitle_file` (or faster-whisper / Remotion install-whisper-cpp).
- Caption rendering engine → ASS via ffmpeg `ass=`; TikTok word-pop via `@remotion/captions` + template-tiktok if desired.
- Video concat/mix/duck/normalize/frame extraction/scene cuts → ffmpeg recipes above.
- Async generation plumbing (polling, retries on fal's side, CDN delivery) → `@fal-ai/client` queue + `webhookUrl`.
- Character consistency tricks → H3 `reference-to-video` (≤9 refs) and Nano Banana Pro edit (≤14 refs, 5-person consistency).
- Article extraction/readability → defuddle or @mozilla/readability; URL→markdown → Jina Reader.
- Search index → Exa/Brave/Tavily.
- Auth for friends → Cloudflare Access policies (email allowlist) or Tailscale identity.
- TLS/certs/tunnels → Tailscale Funnel/Serve or cloudflared.
- SQLite driver/ORM/migrations → better-sqlite3 + Drizzle.
- A Postgres/Redis deployment → not needed at this scale.

### Things I could not verify (treat as INFERRED)
- Exact slug/pricing of the fal "H3 Max" fast variant (fal's landing page returned 429).
- Whether Remotion's free tier is comfortable with a 5-person friend group (it is written for individuals/teams ≤3).
- Tailscale Funnel's actual throughput for MP4 streaming.
- `fal.storage.upload` exact signature in `@fal-ai/client` 1.10.
- OpenAI TTS numbers (from search summary, not the pricing page).
- The precise enum strings for MiniMax `subtitle_type` (docs summary said sentence / word / streaming-word).
