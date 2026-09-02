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

export const record = (name, data) => {
  mkdirSync(dirname(RESULTS), { recursive: true });
  const all = existsSync(RESULTS) ? JSON.parse(readFileSync(RESULTS, 'utf8')) : {};
  all[name] = { ...data, at: new Date().toISOString() };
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
