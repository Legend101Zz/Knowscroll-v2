import { test, expect, request } from '@playwright/test';
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { SystemReport } from '@knowscroll/contracts';

/**
 * system-truth — the owner can ask the running system what it actually is.
 *
 * Immutable by rule: add to this file, never weaken or delete an assertion to reach green
 * (CLAUDE.md ritual 7). If one of these fails, the system is wrong, not the test.
 *
 * A failing journey writes the first broken boundary to divergence.txt in the proof bundle,
 * so `pnpm journey` reports where the runtime path broke rather than guessing from a stack.
 */
const PROOF = process.env.KNOWSCROLL_PROOF_DIR;
const declareDivergence = (boundary: string, detail: string): void => {
  if (!PROOF) return;
  mkdirSync(PROOF, { recursive: true });
  writeFileSync(join(PROOF, 'divergence.txt'), `${boundary}: ${detail}\n`);
};

test('/__system responds with a schema-valid SystemReport', async ({ baseURL }) => {
  const api = await request.newContext({ baseURL });
  const res = await api.get('/__system');

  if (!res.ok()) {
    declareDivergence('API handler', `GET /__system returned ${res.status()}`);
  }
  expect(res.ok(), 'GET /__system must return 2xx').toBeTruthy();

  const body = await res.json();
  const parsed = SystemReport.safeParse(body);
  if (!parsed.success) {
    declareDivergence('response', `SystemReport schema rejected the body: ${parsed.error.issues.map((i) => i.path.join('.')).join(', ')}`);
  }
  expect(parsed.success, 'the response must validate against the SystemReport contract').toBeTruthy();

  if (PROOF) writeFileSync(join(PROOF, 'system.json'), JSON.stringify(body, null, 2));
});

test('reports every route it actually serves', async ({ baseURL }) => {
  const api = await request.newContext({ baseURL });
  const report = SystemReport.parse(await (await api.get('/__system')).json());

  expect(report.routes.length, 'a system that serves no routes is not serving').toBeGreaterThan(0);

  // A reported route that does not resolve is exactly the drift this endpoint exists to
  // prevent — a doc claiming a capability the runtime does not have.
  for (const entry of report.routes) {
    const [method, path] = entry.split(' ');
    if (method !== 'GET') continue;
    const res = await api.get(path);
    if (res.status() === 404) {
      declareDivergence('API handler', `/__system reports "${entry}" but that route 404s`);
    }
    expect(res.status(), `/__system reports "${entry}" — it must actually resolve`).not.toBe(404);
  }
});

test('never leaks a secret', async ({ baseURL }) => {
  const api = await request.newContext({ baseURL });
  const raw = await (await api.get('/__system')).text();

  // The repo is public and this response gets pasted into issues and handoffs. Provider
  // configuration is reported as a boolean; the value must never appear.
  for (const key of ['MINIMAX_API_KEY', 'FAL_KEY', 'SERPDIVE_API_KEY', 'EXA_API_KEY']) {
    const value = process.env[key];
    if (!value || value.length < 8) continue;
    if (raw.includes(value)) declareDivergence('response', `${key}'s value appears in the /__system body`);
    expect(raw.includes(value), `${key}'s value must never appear in /__system`).toBeFalsy();
  }
  // Nor any obvious key-shaped string.
  expect(raw).not.toMatch(/\b(sk-|Bearer\s+[A-Za-z0-9._-]{16,})/);
});

test('pnpm truth agrees with the running system', () => {
  try {
    const out = execFileSync('node', ['scripts/truth.mjs'], {
      cwd: join(import.meta.dirname, '..'),
      encoding: 'utf8',
      env: { ...process.env, KNOWSCROLL_API_URL: process.env.KNOWSCROLL_API_URL ?? 'http://127.0.0.1:8787' },
    });
    expect(out).toContain('repo and runtime agree');
  } catch (e: any) {
    const output = `${e.stdout ?? ''}${e.stderr ?? ''}`;
    declareDivergence('worker', `pnpm truth reported a disagreement:\n${output}`);
    throw new Error(`pnpm truth found a disagreement between the repo and the runtime:\n${output}`);
  }
});
