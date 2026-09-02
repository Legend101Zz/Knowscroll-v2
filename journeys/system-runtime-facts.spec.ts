import { test, expect, request } from '@playwright/test';
import { writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { SystemReport } from '@knowscroll/contracts';

/**
 * system-runtime-facts — the owner can see which Node and platform the runtime is on.
 *
 * This feature exists because the database driver broke once when the Node version changed
 * under it, and `/__system` could not say which Node was serving.
 *
 * These assertions are identities, not shapes. A hardcoded `'v22.0.0'` would satisfy a regex
 * while failing the feature's one declared measure — "whether the reported version matches the
 * process that is actually serving". Comparing against this runner's own `process.*` is legal
 * because `playwright.config.ts` sets `reuseExistingServer: false` and starts the API itself
 * with `pnpm --filter @knowscroll/api start`, so the server is a child process of the same Node
 * installation as this test. A session that changes that config invalidates this precondition.
 *
 * If these ever disagree, that is a Divergence to report — not a licence to fall back to a
 * shape check (Gate 3, approved 2026-09-03).
 *
 * Immutable by rule: add to this file, never weaken or delete an assertion to reach green
 * (CLAUDE.md ritual 7). This journey carries this feature's slug, per D-020.
 */
const PROOF = process.env.KNOWSCROLL_PROOF_DIR;
const declareDivergence = (boundary: string, detail: string): void => {
  if (!PROOF) return;
  mkdirSync(PROOF, { recursive: true });
  writeFileSync(join(PROOF, 'divergence.txt'), `${boundary}: ${detail}\n`);
};

const report = async (baseURL: string | undefined): Promise<Record<string, unknown>> => {
  const api = await request.newContext({ baseURL });
  return (await (await api.get('/__system')).json()) as Record<string, unknown>;
};

test('/__system reports the Node version of the process that is serving', async ({ baseURL }) => {
  const body = await report(baseURL);

  if (body.nodeVersion !== process.version) {
    declareDivergence(
      'response',
      `/__system reports nodeVersion ${JSON.stringify(body.nodeVersion)}, but the process serving it runs ${process.version}`
    );
  }
  expect(body.nodeVersion, 'the reported Node version must be the serving process’s own').toBe(process.version);

  if (PROOF) writeFileSync(join(PROOF, 'runtime-facts.json'), JSON.stringify(body, null, 2));
});

test('/__system reports the platform of the process that is serving', async ({ baseURL }) => {
  const body = await report(baseURL);

  if (body.platform !== process.platform) {
    declareDivergence(
      'response',
      `/__system reports platform ${JSON.stringify(body.platform)}, but the process serving it runs on ${process.platform}`
    );
  }
  expect(body.platform, 'the reported platform must be the serving process’s own').toBe(process.platform);
});

test('the contract constraint on the runtime facts is live, not decorative', async ({ baseURL }) => {
  const body = await report(baseURL);

  // LOAD-BEARING — do not delete as a duplicate of system-truth's schema test. It is the
  // attribution premise for the two negative cases below: without it, a `success: false` only
  // proves that *something* in the body is invalid, and both negatives would pass while proving
  // nothing about the constraint they are named after.
  const control = SystemReport.safeParse(body);
  if (!control.success) {
    declareDivergence(
      'response',
      `the live /__system body does not satisfy its own contract: ${control.error.issues.map((i) => i.path.join('.')).join(', ')}`
    );
  }
  expect(control.success, 'the live response must satisfy the contract before a negative case means anything').toBe(true);

  // A version string without its leading `v` must be rejected BY THE nodeVersion CONSTRAINT.
  const badVersion = SystemReport.safeParse({ ...body, nodeVersion: '22.23.0' });
  expect(badVersion.success, 'the contract must reject a version string that is not a Node version').toBe(false);
  expect(
    !badVersion.success && badVersion.error.issues.some((i) => i.path[0] === 'nodeVersion'),
    'the rejection must come from the nodeVersion constraint, not from some other field'
  ).toBe(true);

  const badPlatform = SystemReport.safeParse({ ...body, platform: '' });
  expect(badPlatform.success, 'the contract must reject an empty platform').toBe(false);
  expect(
    !badPlatform.success && badPlatform.error.issues.some((i) => i.path[0] === 'platform'),
    'the rejection must come from the platform constraint, not from some other field'
  ).toBe(true);
});
