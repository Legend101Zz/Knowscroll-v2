// Does the owner's token plan cover T2A speech WITH word-level timestamps? (Q3, D-008)
//
// This is the single question that decides whether narration captions are given to us or
// have to be derived. If this fails, the fallback is kokoro-js + whisper-cli — which works,
// but is more moving parts. Either way the pipeline keeps running.
import { need, record, ok, bad, info, preview } from './_spike.mjs';

const key = need('MINIMAX_API_KEY');
const text = 'Radar did not win the battle. The telephone did.';

// The T2A endpoint needs a GroupId; it is embedded in the JWT-shaped key when present.
let groupId = process.env.MINIMAX_GROUP_ID ?? null;
if (!groupId) {
  try {
    const payload = JSON.parse(Buffer.from(key.split('.')[1] ?? '', 'base64url').toString('utf8'));
    groupId = payload.GroupID ?? payload.group_id ?? payload.GroupId ?? null;
    if (groupId) info(`GroupId recovered from the key payload`);
  } catch { /* not a JWT — the key is an opaque sk-cp- token */ }
}

const attempt = async (url, body) => {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });
  const raw = await res.text();
  let json = null;
  try { json = JSON.parse(raw); } catch { /* keep raw */ }
  return { status: res.status, json, raw };
};

const body = {
  model: 'speech-2.8-hd',
  text,
  stream: false,
  subtitle_enable: true,
  voice_setting: { voice_id: 'English_Graceful_Lady', speed: 1.0, vol: 1.0, pitch: 0 },
  audio_setting: { sample_rate: 32000, bitrate: 128000, format: 'mp3', channel: 1 },
};

const urls = [
  groupId ? `https://api.minimax.io/v1/t2a_v2?GroupId=${groupId}` : null,
  'https://api.minimax.io/v1/t2a_v2',
].filter(Boolean);

let result = null;
for (const url of urls) {
  const r = await attempt(url, body);
  const code = r.json?.base_resp?.status_code;
  const msg = r.json?.base_resp?.status_msg;
  if (r.status === 200 && (code === 0 || code === undefined) && r.json?.data?.audio) {
    const audioHex = r.json.data.audio;
    const subtitle = r.json.data.subtitle_file ?? r.json.data.subtitle ?? null;
    ok(`T2A covered — ${Math.round(audioHex.length / 2 / 1024)} KB of audio returned`);

    // NEVER store the subtitle URL. MiniMax returns a PRESIGNED Alibaba OSS link whose query
    // string carries `OSSAccessKeyId` and `Signature` — a third-party credential. This file is
    // committed to a public repo, and GitHub push protection caught it here when a sweep for
    // the owner's own keys did not: a provider's *response* can carry someone else's secret.
    // Record only the shape, never the query string.
    const host = subtitle ? new URL(String(subtitle)).host : null;
    info(`subtitle returned: ${Boolean(subtitle)}${host ? ` (from ${host}, URL withheld — it is presigned)` : ''}`);
    result = {
      covered: true,
      hasSubtitle: Boolean(subtitle),
      subtitleHost: host,
      subtitleUrlWithheld: Boolean(subtitle),
      urlUsed: url.replace(/GroupId=[^&]*/, 'GroupId=***'),
    };
    break;
  }
  bad(`HTTP ${r.status}${code !== undefined ? ` status_code=${code}` : ''}${msg ? ` "${msg}"` : ''}`);
  if (!r.json) info(preview(r.raw, 240));
  result = { covered: false, status: r.status, code: code ?? null, message: msg ?? null, raw: r.json ? null : preview(r.raw, 240) };
}

if (!result?.covered) {
  info('Fallback per D-008: kokoro-js for audio + whisper-cli for word timestamps.');
  info('To use real T2A instead, add a pay-as-you-go key as minimax_paygo_api_key (Q3).');
}
record('minimax-t2a', result);
