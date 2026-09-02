// Which MiniMax wire actually works, and does it report usage? (D-006, Q10)
//
// Two wires exist: the OpenAI-compatible /v1 and the Anthropic-shaped /anthropic/v1.
// Research flags that the Anthropic wire may advertise a 200K context rather than 1M,
// which would silently invalidate D-006's ">200k tokens -> M3" routing rule.
import { need, record, ok, bad, info, preview } from './_spike.mjs';

const key = need('MINIMAX_API_KEY');
const results = {};

async function tryOpenAIWire(model) {
  const res = await fetch('https://api.minimax.io/v1/chat/completions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${key}` },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: 'Reply with exactly: PONG' }],
      max_tokens: 16,
      temperature: 0,
    }),
    signal: AbortSignal.timeout(60_000),
  });
  const text = await res.text();
  let json = null;
  try { json = JSON.parse(text); } catch { /* keep raw */ }
  return {
    status: res.status,
    content: json?.choices?.[0]?.message?.content ?? null,
    usage: json?.usage ?? null,
    baseResp: json?.base_resp ?? null,
    raw: json ? null : preview(text),
  };
}

for (const model of ['MiniMax-M2.7-highspeed', 'MiniMax-M2.7', 'MiniMax-M3']) {
  process.stdout.write(`  ${model} on /v1 … `);
  try {
    const r = await tryOpenAIWire(model);
    results[model] = r;
    if (r.status === 200 && r.content) {
      console.log('');
      ok(`${model}: "${r.content.trim()}"`);
      if (r.usage) info(`usage: ${JSON.stringify(r.usage)}`);
    } else {
      console.log('');
      bad(`${model}: HTTP ${r.status}${r.baseResp ? ` base_resp=${JSON.stringify(r.baseResp)}` : ''}${r.raw ? ` ${r.raw}` : ''}`);
    }
  } catch (e) {
    console.log('');
    bad(`${model}: ${e.message}`);
    results[model] = { error: e.message };
  }
}

record('minimax-text', { wire: 'https://api.minimax.io/v1', models: results });
