// SearchPort and FetchPort, live (D-010). One cheap call each.
//
// SERPdive `krill` is the free tier and is what Ask will use; `moby` returns full page text
// with dates and is what claim extraction needs. Exa is the SECOND index, used deliberately
// for the credible-opposition pass that RESEARCH §14.2 requires.
import { record, ok, bad, info, preview } from './_spike.mjs';

const out = {};
const Q = 'Turchin 2010 Nature letter political instability forecast 2020';

// --- SERPdive ---
const sd = process.env.SERPDIVE_API_KEY;
if (sd) {
  for (const mode of ['krill', 'mako']) {
    try {
      const res = await fetch('https://api.serpdive.com/v1/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${sd}` },
        body: JSON.stringify({ query: Q, mode }),
        signal: AbortSignal.timeout(60_000),
      });
      const raw = await res.text();
      let json = null;
      try { json = JSON.parse(raw); } catch { /* keep raw */ }
      if (res.ok) {
        const keys = json ? Object.keys(json) : [];
        ok(`SERPdive ${mode}: HTTP 200, top-level keys: ${keys.join(', ')}`);
        const n = json?.results?.length ?? json?.data?.length ?? json?.organic?.length ?? null;
        if (n !== null) info(`${n} results`);
        if (json?.answer) info(`answer: ${preview(json.answer, 160)}`);
        out[`serpdive-${mode}`] = { ok: true, keys, count: n };
      } else {
        bad(`SERPdive ${mode}: HTTP ${res.status} ${preview(raw, 200)}`);
        out[`serpdive-${mode}`] = { ok: false, status: res.status, body: preview(raw, 200) };
      }
    } catch (e) {
      bad(`SERPdive ${mode}: ${e.message}`);
      out[`serpdive-${mode}`] = { ok: false, error: e.message };
    }
  }
} else {
  info('SERPDIVE_API_KEY absent — skipped');
}

// --- Exa ---
const exa = process.env.EXA_API_KEY;
if (exa) {
  try {
    const res = await fetch('https://api.exa.ai/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': exa },
      body: JSON.stringify({ query: Q, numResults: 3, type: 'auto' }),
      signal: AbortSignal.timeout(60_000),
    });
    const raw = await res.text();
    let json = null;
    try { json = JSON.parse(raw); } catch { /* keep raw */ }
    if (res.ok) {
      ok(`Exa: HTTP 200, ${json?.results?.length ?? 0} results`);
      for (const r of (json?.results ?? []).slice(0, 3)) info(`${r.title} — ${r.url}`);
      out.exa = { ok: true, count: json?.results?.length ?? 0, costDollars: json?.costDollars ?? null };
      if (json?.costDollars) info(`cost: ${JSON.stringify(json.costDollars)}`);
    } else {
      bad(`Exa: HTTP ${res.status} ${preview(raw, 200)}`);
      out.exa = { ok: false, status: res.status, body: preview(raw, 200) };
    }
  } catch (e) {
    bad(`Exa: ${e.message}`);
    out.exa = { ok: false, error: e.message };
  }
} else {
  info('EXA_API_KEY absent — skipped');
}

// --- Jina Reader (no key needed) ---
try {
  const res = await fetch('https://r.jina.ai/https://en.wikipedia.org/wiki/Cliodynamics', {
    headers: { Accept: 'text/plain' },
    signal: AbortSignal.timeout(60_000),
  });
  const body = await res.text();
  if (res.ok && body.length > 500) {
    ok(`Jina Reader: HTTP 200, ${(body.length / 1024).toFixed(1)} KB of markdown`);
    info(preview(body.replace(/\s+/g, ' '), 140));
    out.jina = { ok: true, bytes: body.length };
  } else {
    bad(`Jina Reader: HTTP ${res.status}, ${body.length} bytes`);
    out.jina = { ok: false, status: res.status, bytes: body.length };
  }
} catch (e) {
  bad(`Jina Reader: ${e.message}`);
  out.jina = { ok: false, error: e.message };
}

record('search-fetch', out);
