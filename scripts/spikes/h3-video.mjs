// THE PAID SPIKE. One 5-second 768P clip. ~$0.05-$0.20 depending on the real rate (Q9).
//
// Purpose: settle the price of the owner's chosen alias, and prove the VERTICAL path end to
// end. Uses text-to-video deliberately, because it is the only endpoint that accepts
// aspect_ratio — image-to-video has no such field (D-018/D-019), so 9:16 there depends
// entirely on the keyframe being 9:16. Proving vertical here costs one call and no keyframe.
//
// Run with --confirm. Without it, this prints the request and exits without spending.
import { need, record, ok, bad, info } from './_spike.mjs';
import { writeFileSync, mkdirSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const key = need('FAL_KEY');
const SLUG = process.env.H3_SLUG ?? 'fal-ai/minimax-h3-turbo/text-to-video';
const MEDIA = process.env.KNOWSCROLL_MEDIA_DIR ?? '/Volumes/Mrigesh SSD/knowscroll-media';
const OUT = join(MEDIA, 'spike-h3');

// Seeds are caller-generated because text-to-video never returns one (D-019). Fixed here so
// the spike is repeatable.
const SEED = 20260903;

// Part F.5's three-field grammar, written directly rather than left to the expander:
// style contract first, one camera move, no on-screen text, explicit silence, negative list.
const prompt = [
  'integrated_multimodal_description: [Shot 1] Papercraft stop-motion. A cut-paper library ' +
    'interior in warm cream and deep ink, tall paper shelves receding, a single paper desk lamp ' +
    'casting a soft pool of light onto an open paper book whose pages are layered cardstock. ' +
    'Dust motes of tiny paper flecks drift slowly through the lamp beam. The camera pushes in ' +
    'with small amplitude at slow speed toward the open book. No dialogue, no speech, no music. ' +
    'No text, no letters, no subtitles, no logos, no watermark, no UI. No people. ' +
    'Negative: no soft dissolves, no fluid morphs, no slow motion, no glitch effects, no melting, ' +
    'no added people, no text.',
  'overall_soundscape: The dry rustle of paper settling. A faint room tone. The soft click of a ' +
    'lamp switch at the start.',
  'non_diegetic_music: N/A',
].join('\n');

const input = {
  prompt,
  duration: 5,
  resolution: '768P',
  aspect_ratio: '9:16',
  prompt_expansion_mode: 'balanced',
  seed: SEED,
  enable_safety_checker: true,
};

console.log(`  slug        ${SLUG}`);
console.log(`  input       duration=5 resolution=768P aspect_ratio=9:16 seed=${SEED}`);
console.log(`  prompt      ${prompt.length} chars`);

if (!process.argv.includes('--confirm')) {
  info('DRY RUN — nothing submitted. Re-run with --confirm to spend.');
  process.exit(0);
}

const submit = await fetch(`https://queue.fal.run/${SLUG}`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Authorization: `Key ${key}` },
  body: JSON.stringify(input),
  signal: AbortSignal.timeout(120_000),
});
const submitBody = await submit.json().catch(() => null);
if (!submit.ok) {
  bad(`submit failed: HTTP ${submit.status} ${JSON.stringify(submitBody).slice(0, 400)}`);
  record('h3-video', { ok: false, slug: SLUG, status: submit.status, body: submitBody });
  process.exit(1);
}
const requestId = submitBody.request_id;
ok(`queued — request_id ${requestId}`);

const started = Date.now();
let result = null;
for (let i = 0; i < 120; i++) {
  await new Promise((r) => setTimeout(r, 3000));
  const st = await fetch(`https://queue.fal.run/${SLUG.split('/').slice(0, 2).join('/')}/requests/${requestId}/status`, {
    headers: { Authorization: `Key ${key}` },
  });
  const s = await st.json().catch(() => ({}));
  process.stdout.write(`\r    ${s.status ?? '?'} … ${Math.round((Date.now() - started) / 1000)}s   `);
  if (s.status === 'COMPLETED') {
    const rr = await fetch(`https://queue.fal.run/${SLUG.split('/').slice(0, 2).join('/')}/requests/${requestId}`, {
      headers: { Authorization: `Key ${key}` },
    });
    result = await rr.json();
    break;
  }
  if (s.status === 'FAILED') { result = { failed: true, detail: s }; break; }
}
console.log('');

if (!result || result.failed) {
  bad(`generation did not complete: ${JSON.stringify(result).slice(0, 400)}`);
  record('h3-video', { ok: false, slug: SLUG, requestId, result });
  process.exit(1);
}

const wallSeconds = Math.round((Date.now() - started) / 1000);
ok(`completed in ${wallSeconds}s wall`);
info(`timings: ${JSON.stringify(result.timings ?? null)}`);
info(`expanded_prompt present: ${Boolean(result.expanded_prompt)} (${result.expanded_prompt?.length ?? 0} chars)`);
info(`seed returned: ${result.seed ?? 'NO — as D-019 predicted for text-to-video'}`);

// fal output URLs expire. Download immediately and store the local key (F.3).
mkdirSync(OUT, { recursive: true });
const videoUrl = result.video?.url;
const localPath = join(OUT, `spike-${requestId}.mp4`);
if (videoUrl) {
  const vid = await fetch(videoUrl, { signal: AbortSignal.timeout(180_000) });
  writeFileSync(localPath, Buffer.from(await vid.arrayBuffer()));
  const bytes = statSync(localPath).size;
  ok(`downloaded ${(bytes / 1024 / 1024).toFixed(2)} MB -> ${localPath}`);

  // The whole point of using text-to-video: does 9:16 actually come back vertical?
  try {
    const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0',
      '-show_entries', 'stream=width,height,duration,codec_name',
      '-show_entries', 'format=duration', '-of', 'json', localPath], { encoding: 'utf8' });
    const p = JSON.parse(probe);
    const st = p.streams?.[0] ?? {};
    const vertical = Number(st.height) > Number(st.width);
    (vertical ? ok : bad)(`${st.width}x${st.height} ${st.codec_name} ${p.format?.duration}s — ${vertical ? 'VERTICAL as requested' : 'NOT VERTICAL'}`);
    record('h3-video', {
      ok: true, slug: SLUG, requestId, seedSent: SEED, seedReturned: result.seed ?? null,
      wallSeconds, timings: result.timings ?? null,
      expandedPromptChars: result.expanded_prompt?.length ?? 0,
      width: st.width, height: st.height, codec: st.codec_name,
      durationSeconds: Number(p.format?.duration), bytes, vertical, localPath,
    });
  } catch (e) {
    bad(`ffprobe failed: ${e.message}`);
    record('h3-video', { ok: true, slug: SLUG, requestId, wallSeconds, bytes, probeError: e.message });
  }
}

console.log('');
info('NOW READ THE FAL DASHBOARD and write the observed charge into steering/BUDGET.md (Q9).');
