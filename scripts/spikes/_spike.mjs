// Shared harness for the Phase 0.2 provider spikes.
//
// Each spike makes ONE cheap real call and records what came back, so that every claim in
// DECISIONS.md about a provider is backed by an observation rather than a doc. A spike that
// fails is a result, not an error: it goes to QUESTIONS.md with its fallback (Part K.2 — a
// missing key stops the provider spike only).
import { writeFileSync, mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const RESULTS = join(ROOT, 'docs', 'research', 'spike-results.json');

/**
 * Strip credentials out of anything a spike tries to record.
 *
 * A provider's RESPONSE can carry a third party's secret. MiniMax's T2A returns a presigned
 * Alibaba OSS URL whose query string holds `OSSAccessKeyId` and `Signature`; storing it put a
 * live credential into a file committed to a public repo. GitHub's push protection caught it
 * when a sweep for the owner's own four keys did not.
 *
 * So redaction lives at the recording boundary rather than in each spike's head: any spike
 * that records a URL gets its query string dropped, and any obviously key-shaped value is
 * masked, whether or not its author thought about it.
 */
const CREDENTIAL_PARAMS = /^(.*(key|token|secret|signature|sig|credential|password|auth).*)$/i;

const redact = (value) => {
  if (typeof value === 'string') {
    if (/^https?:\/\//.test(value)) {
      try {
        const u = new URL(value);
        let stripped = false;
        for (const p of [...u.searchParams.keys()]) {
          if (CREDENTIAL_PARAMS.test(p)) { u.searchParams.delete(p); stripped = true; }
        }
        // A presigned URL is a credential even after the obvious params go: the remaining
        // query can still authorise. Keep origin + path only.
        return stripped ? `${u.origin}${u.pathname} (query withheld: presigned)` : value;
      } catch { return value; }
    }
    if (/^(sk-|sd_live_|eyJ[A-Za-z0-9_-]{20,})/.test(value) && value.length > 24) {
      return `<redacted ${value.length}-char secret>`;
    }
    return value;
  }
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) =>
        CREDENTIAL_PARAMS.test(k) && typeof v === 'string' && v.length > 12
          ? [k, `<redacted ${v.length}-char value>`]
          : [k, redact(v)]
      )
    );
  }
  return value;
};

export const record = (name, data) => {
  mkdirSync(dirname(RESULTS), { recursive: true });
  const all = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {};
  all[name] = { ...redact(data), at: new Date().toISOString() };
  writeFileSync(RESULTS, JSON.stringify(all, null, 2) + '\n');
};

export const need = (envVar) => {
  const v = process.env[envVar];
  if (!v) {
    console.log(`  SKIP — ${envVar} not in the environment. Run: source scripts/env.sh`);
    process.exit(0);
  }
  return v;
};

/** Never print a key, a token, or more than a taste of a response body. */
export const preview = (s, n = 400) => {
  const t = typeof s === 'string' ? s : JSON.stringify(s);
  return t.length > n ? `${t.slice(0, n)}…(${t.length} chars)` : t;
};

export const ok = (m) => console.log(`  \x1b[32m✓\x1b[0m ${m}`);
export const bad = (m) => console.log(`  \x1b[31m×\x1b[0m ${m}`);
export const info = (m) => console.log(`    \x1b[2m${m}\x1b[0m`);
