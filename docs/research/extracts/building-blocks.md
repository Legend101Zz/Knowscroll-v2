---
status: current
authority: research
note: distilled from docs/research/building-blocks.md on 2026-09-03. Ends with the contradictions against PROMPT_SESSION_00.md and the list of facts that must be verified live.
---

# building-blocks.md — operational extract

Source: `/Users/comreton/Documents/ChatGPT/Knowscroll/docs/research/building-blocks.md` (260 lines, read in full).
Header: "Building blocks for a personal anti-doomscroll reels app (TS/Node + React, MiniMax H3 via fal.ai)". Research date **2026-09-03**. Scale assumption: **owner + ~4 friends, macOS dev box + external SSD, must reach iPhones**.
Legend used throughout the doc: **READ** = taken from a fetched page/README/API this session. **INFERRED** = own knowledge or an unverified search-engine summary. Star counts / last-push dates are READ from the GitHub API on 2026-09-03.

---

## (a) iOS/Safari video player constraints

**Decoder limit.** "iOS decoder limit is ~16 concurrent `<video>` elements" — Tumult forum + Mux `elements` issue #876; the **17th shows black**, error text: **"The decoder required for this media is busy"**. (READ from search summary.) "This is why virtualization is not optional."

**Mount window.** Only mount `<video>` for **prev/current/next** (3 elements); render posters (first-frame JPEG) for everything else. `preload="metadata"` on neighbours, `preload="auto"` on current. Detect current via IntersectionObserver threshold **≥0.75**, or `scrollend` event + `Math.round(scrollTop / clientHeight)`.

**Autoplay rules.** Must have `muted`, `playsinline`, `autoplay` attributes, **and** set `video.muted = true` in JS too — React's `muted` prop has a known quirk of not being written as an attribute on first render (INFERRED). Unmuted playback requires the blessing trick.

**Media-pool "blessing" technique** (source: https://dev.to/shihn/autoplaying-back-to-back-videos-on-the-web-using-a-media-pool-c6n, READ): fixed pool of **~7** `<video>` elements, **3 active** (prev/current/next). In the **first user-gesture handler** (tap to unmute) call `play()`/unmute on **every pooled element**, then **immediately re-mute the inactive ones** — all elements are then gesture-unlocked, so later programmatic *unmuted* `play()` works without another tap. Pool elements are pre-loaded with a **tiny silent MP4** so they can be muted/unmuted. **Queue operations per element** to avoid `play()`/`pause()` interruption errors. Gotcha: "Keep pool size well under 16."

**Scroll-snap specifics.** Native CSS scroll-snap on the vertical axis: `scroll-snap-type: y mandatory; height: 100dvh; overscroll-behavior: contain`, one `<section>` per reel with `scroll-snap-align: start; scroll-snap-stop: always` (`scroll-snap-stop: always` prevents skipping reels on a fast flick). react-vertical-feed's shape (MIT, 14 stars, pushed 2026-08-31, zero runtime deps): `scroll-snap-type: y mandatory`, each item fills container, IntersectionObserver at threshold 0.75 toggles play/pause, videos default `muted playsInline autoplay preload="metadata"`, `overscroll-behavior-y: contain`, `onEndReached` for infinite load. Its gotcha: no virtualization — mounts every item; "Fine for 5–20 reels, fatal past the iOS decoder limit".

**Horizontal branch axis.** Either (a) a nested horizontal scroll-snap container **inside the active reel only** — mobile browsers axis-lock nested scrollers natively — or (b) Swiper nested. "Sources warn nested snap containers are the flakiest part of scroll-snap; test on real iOS." Only render the horizontal branch container for the *current* reel to avoid extra `<video>` mounts.
- Swiper (MIT, 41.9k stars, pushed 2026-09-02): outer Swiper `direction: 'vertical'`, inner horizontal Swiper with **`nested: true`** — Swiper's documented fix for cross-axis touch conflicts. Heavy; `virtual` slides + nesting + React had reported problems (discussion #6859).
- Embla (MIT, 8.4k stars, pushed 2026-08-21): `axis: 'y'` + WheelGesturesPlugin `forceWheelAxis: 'y'`. **Nested carousels are a known problem (issue #141: inner drag scrolls parent)** — prefer Swiper or native scroll-snap for the vertical+horizontal branch.
- `@use-gesture/react` (MIT, 9.6k stars, pushed 2024-07): `useDrag` with `axis: 'lock'` gives per-gesture axis locking (vertical = next reel, horizontal = branch). Stale-ish maintenance.
- keen-slider (MIT, 5.0k stars, pushed 2026-01): lightweight alternative, less active.

**What breaks with HLS, and the workaround.** "MP4 progressive over HLS for short reels": Mux documented a Mobile Safari HLS bug with short looping clips; **hls.js cannot run on iOS Safari** (no MSE except Managed Media Source in newer iOS); native HLS adds nothing for 10–60 s files on a fast link. Workaround: serve **MP4 with `-movflags +faststart` and correct HTTP Range support** (Express `serve-static` does this).

**PWA.** Add-to-home-screen works; standalone mode keeps the same autoplay/gesture rules; use `100dvh` and `env(safe-area-inset-*)`; **iOS PWAs have their own storage sandbox separate from Safari** (login cookies don't carry over — sign in once inside the PWA). (INFERRED)

Other candidates listed: react-tiktok-style-video-scroller (MIT, 1 star, pushed 2026-04 — shows `@tanstack/react-virtual` + `react-intersection-observer` virtualization pattern, "toy-grade; read it, don't depend on it"); LogRocket "custom TikTok autoplay hook" article. Verdict on all: "none worth taking as a dependency; all are small enough to read and re-implement".

---

## (b) ffmpeg recipes — VERBATIM

Preamble: "All commands target 1080x1920 9:16, 24 fps (H3 outputs 24 fps natively). Sources: concat/scale/pad — ffmpeg-micro/ffmpeglab guides (READ); sidechain ducking — ffmpeglab amix guide (READ); last frame — 32blog/kombitz (READ); scdet — FFmpeg filter docs (READ); subtitles/ass — ffmpeg-cookbook (READ). Flag combinations marked INFERRED are mine."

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

Pipeline references (do not adopt as code): MoneyPrinterTurbo (MIT, 119.8k stars, pushed 2026-09-02) — reference stage list: script (LLM) → keyword extraction → footage sourcing → TTS → subtitles (two modes: "edge" = derive from TTS timing, fast; "whisper" = local transcription, precise) → assembly (ffmpeg/moviepy); already lists MiniMax as LLM/TTS and "MiniMax H3" as a footage source. Gotchas: Python; whisper model download ≈3 GB; ffmpeg auto-download can fail. ShortGPT (MIT, 7.9k stars, last push 2025-02, stale). Remotion (58.1k stars; custom licence: **free for individuals and teams ≤3 people incl. commercial; Company License $25/seat, min $100/mo for 4+**) — `@remotion/captions` (`Caption` type with `startMs/endMs/timestampMs`, `createTikTokStyleCaptions()`), `@remotion/install-whisper-cpp` (`transcribe()` → `toCaptions()` using whisper.cpp DTW `t_dtw` token timestamps), `openAiWhisperApiToCaptions()`, and **template-tiktok** (277 stars, pushed 2026-08-26) word-by-word animated captions; Chrome-based rendering. Revideo (MIT, 4.0k stars, pushed 2026-07-15; `renderVideo()`; **PostHog telemetry on by default — `DISABLE_TELEMETRY=true`**). editly (MIT, 5.5k stars, last push 2025-05) — declarative JSON edit spec `clips[].layers[]`, `audioTracks[]` with `mixVolume`; "Good model for *your own* JSON assembly spec"; "Prefer plain ffmpeg."

---

## (c) TTS with word timestamps

**MiniMax T2A direct (the recommended winner).** Doc URL: `https://platform.minimax.io/docs/api-reference/speech-t2a-http` (READ). Models `speech-2.8-hd` / `speech-2.8-turbo`, also 2.6/02. Pricing: **speech-2.8-hd $100/1M chars, speech-2.8-turbo $60/1M chars** (READ from a search summary of the official pricing page; "verify on your dashboard"). Word timestamps: **YES, natively** — `subtitle_enable: true` returns **`subtitle_file`** (JSON, **ms** timestamps); **`subtitle_type`** selects sentence-level (default, **≤50-char chunks**), **word-level**, or **streaming word-level**. **Non-streaming only.** **Max 10,000 chars/request**; formats **mp3/pcm/flac/wav/opus**; sample rates **up to 44.1k**. "one call yields audio + word timings → captions with no ASR step." Voice cloning and Voice Design exist. Key is in Keychain as `minimax_api_key`. *(The doc gives no curl example and no other field names.)*

**MiniMax speech on fal** (`fal-ai/minimax/speech-2.8-hd`, `speech-02-hd`, etc.): **$0.10 / 1,000 chars (= $100/1M)** (READ). Word timestamps **not exposed by the fal wrapper** as far as the page shows (output is just `audio.url`). "Same price as direct, fewer features. Use direct API."

**ElevenLabs**: ~$0.10/1k chars (v2/v3), ~$0.05/1k (Flash/Turbo) on API plans (READ from summary). Endpoint `/v1/text-to-speech/{voice_id}/with-timestamps` returns **character-level** `alignment.char_start_times_ms` / `alignment.char_end_times_ms`; derive words by splitting on spaces (pipecat has a helper).

**OpenAI**: `gpt-4o-mini-tts` $0.60/1M text-in tokens + $12/1M audio-out tokens ≈ **$0.015/min** (INFERRED; token-based, not per-char). `tts-1` $15/1M chars, `tts-1-hd` $30/1M chars (INFERRED). No timestamps.

**kokoro-js (local, free).** Source: `https://github.com/hexgrad/kokoro/tree/main/kokoro.js` (READ). npm **`kokoro-js` 1.2.1 (May 2025), Apache-2.0**; **82M params**; runs on CPU via Transformers.js/ONNX with **`dtype: "q8"`, `device: "cpu"`**; **28 English voices** (`af_heart`, `af_bella`, `bf_emma`); **`TextSplitterStream`** for streaming. The **JS build exposes phonemes, NOT word timestamps**; the Rust port (**Kokoros `--timestamps`**) and **Kokoro-FastAPI** do emit **per-word TSV**. 24 kHz output (INFERRED). "Good fallback / dev-mode voice; quality below MiniMax/ElevenLabs."

**ASR for word timestamps (only if not using MiniMax `subtitle_file`).**
- **faster-whisper** (MIT, 25.2k stars, last push 2025-11): `model.transcribe(audio, word_timestamps=True)` → `segment.words[].start` / `.end` / `.word`. CPU INT8 works on macOS. (READ — "corrects a search summary that wrongly said it lacks word timestamps.")
- **whisper.cpp** (MIT, 53.4k stars, pushed 2026-08-31): **`-ml 1`** / **`--output-json-full`** with DTW **`t_dtw`** token times when built with a **DTW-aheads preset**; Metal on Apple Silicon. Remotion's `@remotion/install-whisper-cpp` wraps install + `transcribe({ tokenLevelTimestamps: true })` + `toCaptions()`. **The doc gives no full `whisper-cli` command line — only these flags.**
- **WhisperX** (BSD-2, 23.9k stars): forced alignment for the most accurate word times + diarization. **whisper-timestamped is AGPL-3.0 — avoid.**
- **Deepgram Nova-3** batch ≈ **$0.0043/min**, word timestamps included (READ from summary).

---

## (d) Continuity techniques beyond H3 (doc §4, "synthesis; INFERRED unless marked")

1. **Style bible as text + images** — a **5–8 image** bible (character turnaround, palette board, environment plates) generated once with Nano Banana Pro; pass **≤5 of them (free tier)** as `reference_image_urls` to every `reference-to-video` call, or as edit references when making each shot's keyframe.
2. **Keyframe-then-animate** — per shot, generate a 9:16 keyframe (Nano Banana Pro edit with bible refs + previous `last.png`), QA it cheaply with the VLM, *then* `image-to-video` with `image_url=keyframe`. Images ≈ **$0.15** vs **$0.65–1.30** for a 5–10 s 2K clip, "so reject early."
3. **Last-frame chaining** — `ffmpeg -sseof -0.5 -i prev.mp4 -update 1 last.png` → next shot's `image_url`. **Expect slow drift/quality decay after 3–4 hops; re-anchor with a fresh keyframe from the bible.**
4. **First+last interpolation** (`image_url` + `end_image_url`) for planned transitions between two keyframes; **keep them visually close or H3 will invent a cut.**
5. **Fixed `seed` per series and identical `resolution`/`duration`** so the concat demuxer can stream-copy.
6. **Resolution economics** — 768p ($0.06/s) is plenty for a phone feed; 2K is 2.2× the price. **A 45 s reel of 6 clips ≈ $2.70 at 768p, ≈ $5.85 at 2K, plus keyframes ≈ $0.90.**

**fal H3 endpoint facts as this doc has them** (slugs `minimax/h3/*`, not the turbo alias): `minimax/h3/image-to-video` inputs `prompt` (req), `image_url` (first frame; sets aspect ratio), **`end_image_url`**, `duration` (int, default 5; **model range 4–15 s**), `resolution` enum **`480P|768P|2K|4K` (default `2K`)**, `prompt_expansion_mode` **`fast|balanced|quality`**, `seed`, `enable_safety_checker`, `sync_mode`. Price **$0.05/s @480p, $0.06/s @768p, $0.13/s @2K, $0.16/s @4K**. Output `{ video: {url, content_type, file_name, file_size}, expanded_prompt }`. Omit `image_url` → text-to-video 16:9. Native stereo audio in the same pass. `minimax/h3/reference-to-video`: `prompt`, `reference_image_urls` (**≤9**, subject+style), `reference_video_urls` (**≤3**, motion), `reference_audio_urls` (**≤3**), `aspect_ratio`, `duration`, `resolution`; **first 5 reference images free, then $0.08/image on fal (MiniMax direct says $0.04)**; "Prompt cites refs by order ('Image 1 is the locked character reference… preserve …')". MiniMax direct first+last frame API: `https://platform.minimax.io/docs/api-reference/video-generation-fl2v`, $0.13/s @2K. Model facts (READ, `https://huggingface.co/blog/ResterChed/minimax-h3-hailuo-3-0`): **24 fps fixed**; aspect **21:9/16:9/4:3/1:1/3:4/9:16/adaptive**; **12 files max per request, 64 MB body**; audio refs must accompany an image/video; open weights announced under a "MiniMax Community License" (<$20M revenue, attribution) but **not shipped as of Aug 2026**.

**Keyframe models on fal**: `fal-ai/nano-banana-pro` / `fal-ai/nano-banana-pro/edit` — **$0.15/image** (4K double); 1K/2K/4K; aspect incl. 9:16; edit accepts **up to 14 reference images**, "consistency for up to 5 people" (READ). `fal-ai/nano-banana-2`, `nano-banana-2/edit` — cheaper tier (INFERRED). `fal-ai/flux-2-pro` / `/edit` — **$0.03 first MP + $0.015/extra MP (≈$0.045 for 1080p)** (READ). `bytedance/seedream/v5/lite/edit` (READ slug only).

**fal client** (READ: fal queue docs + npm): **`@fal-ai/client` 1.10.1 (MIT)**. `fal.subscribe(slug, {input})` blocks; `fal.queue.submit(slug, {input, webhookUrl})` → `{request_id}`; `fal.queue.status` / `result`. Webhook POST body `{request_id, status: "OK"|"ERROR", payload}` — reply 200 fast. **Media URLs expire per your account's media-expiration setting — download to the SSD immediately.** `fal.storage.upload(file)` exists for sending local keyframes (INFERRED name; verify in docs).

---

## (e) The Visual Witness method (doc §5)

Judges: **MiniMax M3** (vision + video) via platform.minimax.io OpenAI-compatible chat — content parts `image_url` **and `video_url`**; **inline ≤50 MB video, ≤10 MB image, 64 MB body; larger via Files API `mm_file://{id}` up to 512 MB**; `detail: low|default|high`, `max_long_side_pixel`; ViT 336–2016 px dynamic (READ from summary). OpenRouter lists **$0.23 in / $0.96 out per 1M tokens, 1M context**, images+video accepted (READ). "Send the *whole clip* as a blind witness — no frame sampling needed." Alternatives: fal `openrouter/router/vision` (any VLM via one fal endpoint, images only, pass-through pricing); Qwen3-VL 8B/30B-A3B/32B/235B via OpenRouter ~$0.10–0.20 / 1M input, "Good OCR for garbled-text checks"; Gemini 3.x Flash ~$0.50/1M input, native video input.

**Method (INFERRED synthesis, informed by Artifact-Bench 2026 / VQ-Insight / VideoScore findings that general VLMs are mediocre at spotting AI artifacts unless asked pointed questions):**

1. **Blind description (no prompt shown)** — verbatim ask:
   > "Describe what happens; list every on-screen text verbatim; count hands/fingers when visible; note any object that morphs, pops in/out, or any sudden cut."

   Then "Compare with the shot list via a second LLM call → alignment score."
2. **Targeted probes on sampled frames (`fps=1`, 512 px)**: hands, text legibility (**ask for verbatim OCR; garble = fail**), face count consistency, duplicate limbs.
3. **Signal checks without a VLM**: `scdet` score spikes **inside a single clip** (unwanted cut); **ffprobe duration ≠ requested**; **audio RMS silence**; **last-frame vs first-frame-of-next-clip SSIM (drift)**. PySceneDetect (BSD-3, 5.1k stars) offers `detect-adaptive` / `detect-content` / hash detectors if you want Python — "ffmpeg `scdet` is faster and enough."
4. **Judge both keyframes (cheap) and clips; retry with a new `seed` or regenerate the keyframe on fail; cap retries at 2.**

---

## (f) Backend / queue / media serving (doc §6)

**Database.** **better-sqlite3** (MIT, 7.5k stars, pushed 2026-08): fastest, synchronous, and Drizzle's default SQLite driver. **drizzle-kit does not support `node:sqlite` (issue #5471)**, so `node:sqlite` is out for migrations. `@libsql/client` is async-only, mainly useful for later Turso sync. **Drizzle ORM** (Apache-2.0, 35.7k stars). "Postgres-in-Docker buys nothing here except if you pick pg-boss/graphile-worker." Gotcha (INFERRED): keep the SQLite file on the internal disk **or an APFS external volume with WAL mode**; **avoid exFAT/network volumes (locking)**. Media on the SSD is fine. **Unmount = stop the worker.**

**Queue without Redis.**
- **plainjob** (https://github.com/justplainstuff/plainjob) MIT, 98 stars, repo pushed 2026-08-27 but **npm still 0.0.14 (Oct 2024)**; `defineQueue` / `defineWorker`, `queue.add`, `queue.schedule` (cron), delayed jobs, timeouts/re-queue, multi-process via `fork()`. **Retries not documented.**
- **workmatic** (https://github.com/litepacks/workmatic) MIT, 7 stars, v1.1.3 Jun 2026; priorities, delayed, retries with backoff, lease-based claims, built-in dashboard.
- **pg-boss** (MIT, 3.9k) / **graphile-worker** (MIT, 2.4k): require Postgres; pg-boss has job dependencies/workflows, singleton keys, dead-letter, a Drizzle adapter; graphile-worker has **2–3 ms latency via LISTEN/NOTIFY**.
- **Hand-rolled (the recommendation)** — one `jobs` table with columns **`id, kind, payload, state, attempts, run_at, locked_at, error`**; claim with:
  ```sql
  UPDATE … SET state='running', locked_at=… WHERE id = (SELECT id … WHERE state='queued' AND run_at<=now ORDER BY priority, id LIMIT 1) RETURNING *
  ```
  **poll every 500 ms**; **~150 lines**; "matches your plan→research→shots→generate→assemble→judge DAG as `parent_id` rows."

**Media storage / serving.** **Local disk first**: Node **`serve-static`/`res.sendFile` honours HTTP Range**; put `/media` behind the same auth; 50 GB on the SSD costs nothing. Off-box options (READ from pricing summaries): **Cloudflare R2** 10 GB free, then **$0.015/GB-mo, $0 egress** → 50 GB ≈ **$0.60/mo**; **Backblaze B2** 10 GB free, ~**$6/TB-mo**, egress free up to **3× stored** → ≈ **$0.30/mo**; **Supabase Storage** 1 GB free then Pro $25/mo, $0.021/GB + $0.09/GB egress over quota → **worst fit**.

Recommended stack rows relevant here: API/server = **Node 22 + Hono or Express, `serve-static` for `/media` (Range), simple email-allowlist session**; DB = **SQLite (better-sqlite3) + Drizzle**; Queue = **hand-rolled SQLite `jobs` table** (or plainjob if you want cron for free) — single worker process; Orchestrator = **TS state machine over job rows: plan → research → shots → keyframes → clips → assemble → judge; every stage writes artifacts to `/Volumes/SSD/reels/<id>/`**.

---

## (g) Reach options (doc §6 "Reaching phones")

- **Owner**: Tailscale app on iPhone → `https://mac.tailnet.ts.net` via **`tailscale serve`** (private, no exposure). **Tailscale personal plan allows only 3 users (INFERRED) — don't invite all 4 friends as tailnet users.**
- **Friends (no install)**: **Tailscale Funnel** — public HTTPS on **ports 443/8443/10000 only**, auto TLS, viewers need nothing, **relayed with non-configurable bandwidth limits (numbers undisclosed)**, and **requires the open-source macOS variant (`tailscaled`) for full support** (READ). "Video streaming through Funnel may throttle — **test with a 20 MB reel**."
- **Cloudflare Tunnel + Cloudflare Access**: free, custom domain, **Access is free for ≤50 users** with **Google/GitHub/one-time-PIN** login → a friends allowlist by email with **no app code**. **Better throughput than Funnel for MP4 delivery** (READ). Cloudflare's free CDN ToS on heavy video is "tolerant at personal scale but R2/Stream is the 'intended' path" (INFERRED).
- **Recommendation row**: "Owner: Tailscale Serve. Friends: **Cloudflare Tunnel + Access (Google login allowlist)**; Funnel as the zero-domain fallback."
- **The Mac must stay awake**: `caffeinate -s` or Energy Saver "prevent sleeping"; run the worker under **launchd** (INFERRED).

*(The doc gives no literal `tailscale serve` / `tailscale funnel` / `cloudflared` command lines — only the command names above.)*

---

## (h) Research APIs (doc §7)

**SERPdive is NOT mentioned anywhere in this document.** No `krill`/`mako`/`moby` modes, no `api.serpdive.com` endpoint, no auth header, no credit costs. Everything the founding session believes about SERPdive comes from elsewhere (PROMPT_SESSION_00 §D.3).
**yt-dlp is NOT mentioned anywhere in this document** — no transcript command.

What the doc does give:

| Service | Free tier | Paid | Notes (READ from pricing pages) |
|---|---|---|---|
| **Exa** (https://exa.ai/pricing) | **$20 on signup + $10/month** | **$7/1k standard search, $12–15/1k deep; contents $1/1k pages (+$1/1k with summaries)** | Neural search + built-in full-text "contents" + highlights = fewest calls per cited fact. |
| **Tavily** (https://www.tavily.com/pricing) | **1,000 credits/mo** | **$0.008/credit PAYG** | Citation-ready snippets; extract endpoint. |
| **Brave Search API** (https://brave.com/search/api/) | **$5 credit/mo (≈1k queries)** | **$5/1k (Search, 50 QPS)**, Answers **$4/1k + tokens**; "LLM Context" grounding included in the Search plan | Independent index; best raw-search value. |
| **Firecrawl** (https://www.firecrawl.dev/pricing) | **1,000 credits/mo, 2 concurrent** | **Hobby $16/mo 5k credits; scrape 1 credit/page, search 2 credits/10 results** | Best for JS-rendered pages and structured extraction. |
| **Jina Reader** (https://jina.ai/reader) | **`r.jina.ai/<url>` — no key: 20 RPM free**; with key: **500 RPM + 10M free tokens**; **`s.jina.ai` search costs ≥10k tokens/request** | per-token after that | Zero-setup URL→markdown; use as the fallback fetcher. |
| **defuddle** (kepano, https://github.com/kepano/defuddle) | MIT, 9.2k stars, pushed 2026-08-25 | — | Node via **`defuddle/node` + JSDOM/linkedom**; **Markdown output**, **14+ metadata fields** (author, published, schema.org); "more forgiving than Readability"; author says "very much a work in progress"; **may call FxTwitter for client-rendered tweets (disable)**. |
| **@mozilla/readability** | Apache-2.0, 11.4k stars | — | Returns cleaned HTML, not markdown; **highest median score in Trafilatura's benchmark (0.970)** but **lower F1 (0.874)** than Trafilatura (**0.909**). |
| **trafilatura** | Apache-2.0, 6.8k stars, Python | — | Best F1 in its own benchmark; 7 output formats; Python only (shell out or skip). |

**Pattern (INFERRED):** "Exa or Brave for discovery → Jina/defuddle for full text → store `{url, title, published, quote, retrievedAt}` per claim → script writer must attach a claim id to every sentence → on-screen 'sources' card at the end of the reel and a tappable citation list in the app."

---

## (i) The complete "Do NOT build" list, verbatim with reasons

- Snap physics / momentum scrolling → **CSS scroll-snap (or Swiper)**.
- Word-level timing / forced alignment → **MiniMax `subtitle_file`** (or faster-whisper / Remotion install-whisper-cpp).
- Caption rendering engine → **ASS via ffmpeg `ass=`**; TikTok word-pop via `@remotion/captions` + template-tiktok if desired.
- Video concat/mix/duck/normalize/frame extraction/scene cuts → **ffmpeg recipes above**.
- Async generation plumbing (polling, retries on fal's side, CDN delivery) → **`@fal-ai/client` queue + `webhookUrl`**.
- Character consistency tricks → **H3 `reference-to-video` (≤9 refs) and Nano Banana Pro edit (≤14 refs, 5-person consistency)**.
- Article extraction/readability → **defuddle or @mozilla/readability**; URL→markdown → **Jina Reader**.
- Search index → **Exa/Brave/Tavily**.
- Auth for friends → **Cloudflare Access policies (email allowlist) or Tailscale identity**.
- TLS/certs/tunnels → **Tailscale Funnel/Serve or cloudflared**.
- SQLite driver/ORM/migrations → **better-sqlite3 + Drizzle**.
- A Postgres/Redis deployment → **not needed at this scale**.

---

## Bonus: products to learn from (doc §8, all relevant to the pipeline shape)

- **NotebookLM Cinematic + Short Video Overviews (Mar 2026)**: **Gemini 3 = "creative director"** (narrative, style, format), **Nano Banana Pro = image assets**, **Veo 3 = animation**; Short Overviews ≈ **60 s vertical**, hook → single core claim + evidence → CTA; pulls labelled figures from sources and shows **source filenames as on-screen anchors**; the guide warns compression can mislabel charts → human verify. (READ; "corrects a search summary that said Nano Banana did narration".) Take-away: "Exactly your stack shape (planner LLM → image model → video model). Copy: one-idea-per-reel, source anchors on screen."
- **Higgsfield Explainer**: topic/URL/file → single-pass script + scenes + narration; **preset = style bible** ("defines aesthetic, motion logic, visual character of the entire video") applied to every scene; **20 s–10 min**; 9:16 available; 40+ voices; no post-edit affordances. "Presets-as-style-bible is the right consistency lever."
- **Google Vids**: "Help me create": prompt + @docs → **outline → suggested scenes** with text/media/script/voiceover; Veo 3.1 avatars + Nano Banana 2. "Outline→scenes editable *before* rendering = cheap human gate."
- **invideo AI**: LLM script → TTS → **semantic-embedding clip matching** to 16M stock assets → captions/music. **Pictory**: script → scene split per paragraph → stock match → captions → TTS. **Hedra Character-3**: image + audio → lip-synced talking head ("only if you want a presenter; otherwise skip").

## Recommended stack table (the doc's own conclusion)

App = React + Vite PWA, TypeScript · Player = native CSS scroll-snap (y, `scroll-snap-stop: always`) + IntersectionObserver hook + **3-element `<video>` window** with media-pool blessing; Swiper `nested:true` (or a nested x scroll-snap) **only inside the active reel** · API = Node 22 + Hono or Express with `serve-static` Range `/media` · DB = SQLite (better-sqlite3) + Drizzle · Queue = hand-rolled SQLite jobs table · Planner/writer/judge LLM = **MiniMax M3** (text; also the vision witness) · Research = Exa (discovery + contents) or Brave; Jina `r.jina.ai` / defuddle for full text · Keyframes = `fal-ai/nano-banana-pro(/edit)` with a 5-image style bible; FLUX.2 pro for cheap variants · Clips = `minimax/h3/image-to-video` **@768P, `duration` 5–8, `end_image_url` for planned transitions**; `reference-to-video` for character-heavy shots · Narration = **MiniMax T2A direct with `subtitle_enable` word-level** (kokoro-js for offline/dev) · Captions/assembly = **ffmpeg only** (ASS burn-in from MiniMax word timings); Remotion **only** for animated word-pop captions · QA = M3 blind-witness on the whole clip + `scdet` + ffprobe checks, retry ≤2 · Reach = Tailscale Serve (owner) + Cloudflare Tunnel + Access (friends), Funnel fallback · Storage = SSD; R2 later.

## Contradictions with PROMPT_SESSION_00.md

- fal video endpoint family: building-blocks documents `minimax/h3/image-to-video` / `text-to-video` / `reference-to-video` and recommends them; PROMPT_SESSION_00 §F.1 locks the product to `fal-ai/minimax-h3-turbo/*` and demotes `minimax/h3/*` to a fallback used only if a shot fails the witness twice.
- Price per second at 768P: building-blocks says $0.06/s (and $0.05/s @480p, $0.13/s @2K, $0.16/s @4K); PROMPT_SESSION_00 says the Turbo variant is $0.04/s at 768P regular with a promo of $0.01/s until about Sep 7, and that the alias page renders no price so billing must be confirmed from the fal dashboard.
- `duration` range: building-blocks says int, default 5, model range 4-15 s; PROMPT_SESSION_00 §F.2 says int 5-15, default 5.
- `resolution` enum: building-blocks says `480P|768P|2K|4K` with default `2K`; PROMPT_SESSION_00 says Turbo/Max accept only `480P|768P` and that only the official endpoint adds `2K|4K` and defaults to 2K.
- `prompt_expansion_mode`: building-blocks lists `fast|balanced|quality`; PROMPT_SESSION_00 says Turbo takes `balanced` or `quality` only (required on Turbo) and that `fast` exists only on the official endpoint.
- Cost of a reel: building-blocks computes a 45 s reel of 6 clips at ~$2.70 (768p) plus ~$0.90 keyframes; PROMPT_SESSION_00 §F.7 computes a 40 s reel of five clips at $1.60 of video on Turbo 768P plus $0.15 per keyframe.
- reference-to-video reference billing: building-blocks says first 5 reference images free then $0.08/image on fal ($0.04 direct); PROMPT_SESSION_00 says first references free, then token-billed.
- Primary search provider: building-blocks never mentions SERPdive and its 'do not build' list says 'Search index -> Exa/Brave/Tavily'; PROMPT_SESSION_00 §D.3 makes SERPdive (`POST api.serpdive.com/v1/search`, krill/mako/moby) the primary SearchPort with Exa as the second index. None of the SERPdive facts are corroborated by this doc.
- Auth for friends: building-blocks recommends Cloudflare Access email-allowlist policies (Google/GitHub/one-time-PIN, free for <=50 users) and lists 'Auth for friends' under do-not-build; PROMPT_SESSION_00 §D.7 chose invite codes -> session cookie with explicitly no email, no OAuth, no passwords.
- Reach default: building-blocks recommends Cloudflare Tunnel + Access as the friend path with Funnel as the zero-domain fallback; PROMPT_SESSION_00 §I.4 defaults to Tailscale Serve for the owner and Tailscale Funnel for friends unless the owner owns a domain.
- Jobs table columns: building-blocks specifies `id, kind, payload, state, attempts, run_at, locked_at, error`; PROMPT_SESSION_00 D-002 extends it with `lease_until, parent_id, correlation_id, cost_cents`.
- Narration fallback path: building-blocks says the kokoro-js JS build exposes phonemes and NOT word timestamps, and points to faster-whisper / Remotion's install-whisper-cpp / WhisperX for word times; PROMPT_SESSION_00 assumes 'kokoro-js + whisper-cli' as the fallback. The doc gives no whisper-cli invocation, only whisper.cpp flags (`-ml 1`, `--output-json-full`, DTW `t_dtw`, DTW-aheads build preset).
- yt-dlp: PROMPT_SESSION_00 §D.3 specifies `yt-dlp --write-auto-subs --skip-download` for YouTube transcripts; building-blocks does not mention yt-dlp at all.
- Visual Witness input: building-blocks says send the whole clip to M3 as the blind witness and that no frame sampling is needed (inline video <=50 MB, or Files API `mm_file://{id}` up to 512 MB); PROMPT_SESSION_00 §D.5 stage 8 phrases it as 'final MP4 (or 1-fps frames)'.
- Remotion licence risk: building-blocks flags that Remotion is free only for individuals and teams of <=3 people ($25/seat, $100/mo min for 4+) and that it could not verify whether a 5-person friend group qualifies; PROMPT_SESSION_00 sidesteps this by choosing ffmpeg-only captions, so the licence question never has to be answered.

## Must be verified live

- Exact slug and pricing of the fal 'H3 Max' fast variant - fal's landing page returned HTTP 429; look under fal 'minimax/h3-max' or the fal MiniMax H3 landing page.
- Whether Remotion's free tier is comfortable with a 5-person friend group (it is written for individuals/teams <=3).
- Tailscale Funnel's actual throughput for MP4 streaming - the doc says test with a 20 MB reel; Funnel's bandwidth limits are non-configurable and the numbers are undisclosed.
- `fal.storage.upload` exact signature in `@fal-ai/client` 1.10 (the name itself is INFERRED; verify in docs).
- OpenAI TTS pricing numbers (gpt-4o-mini-tts $0.60/1M text-in + $12/1M audio-out ~= $0.015/min; tts-1 $15/1M chars; tts-1-hd $30/1M chars) - taken from a search summary, not the pricing page.
- The precise enum strings for MiniMax T2A `subtitle_type` - the docs summary said sentence / word / streaming-word, but the literal values are unverified.
- MiniMax T2A pricing (speech-2.8-hd $100/1M chars, speech-2.8-turbo $60/1M chars) - READ from a search summary of the official pricing page; the doc says 'verify on your dashboard'.
- Nested scroll-snap containers on iOS: sources warn they are the flakiest part of scroll-snap - 'test on real iOS' before committing to the nested-x-inside-active-reel design.
- The React `muted` prop quirk (not written as an attribute on first render, hence also setting `video.muted = true` in JS) is marked INFERRED.
- Tailscale personal plan's 3-user limit is INFERRED, not read from Tailscale's pricing page.
- kokoro-js 24 kHz output sample rate is INFERRED.
- `minimax/h3/text-to-video` pricing is INFERRED to follow the same per-second table as image-to-video.
- `fal-ai/nano-banana-2` being a 'cheaper tier' is INFERRED; no price was read.
- Cloudflare's free-CDN ToS tolerance for heavy personal video is INFERRED; R2/Stream is described as the 'intended' path.
- The SQLite-file placement rule (internal disk or APFS with WAL; avoid exFAT/network volumes for locking) is INFERRED.
- The `caffeinate -s` / Energy Saver / launchd recipe for keeping the Mac awake is INFERRED.
- The iOS ~16-concurrent-decoder cap and the 'The decoder required for this media is busy' error are READ only from a search summary of a Tumult forum thread and Mux `elements` issue #876, not from a primary spec.
- Whether MP4 `+faststart` plus HTTP Range is genuinely required (Mux's HLS bug is READ; the faststart/range conclusion is INFERRED).
