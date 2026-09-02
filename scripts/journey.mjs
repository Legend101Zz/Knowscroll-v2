// pnpm journey <slug> — run a golden journey and record what actually happened.
//
// PASS flips the feature's Status. FAIL fills its Divergence line and stops there.
// Evidence is appended by this script and never typed by hand (C.2). You may add a
// journey; you may never weaken or delete one to reach green (C.4 ritual 9).
import { ROOT, STEERING, sh, read, write, today, c, fail } from './_lib.mjs';
import { join } from 'node:path';
import { existsSync, mkdirSync } from 'node:fs';

const slug = process.argv[2];
// --red evidences the RED half of red-then-green (CLAUDE.md ritual 7: never write a test that
// passes against pre-change code). Without it the ritual's most important rule is the one
// thing the evidence machinery cannot record: a plain FAIL run writes a FAIL manifest, fills
// Divergence and halts, so deliberately demonstrating a red would file a divergence that is
// not one. In --red mode a failure is the expected result and is recorded as evidence; an
// unexpected PASS is the error, because it means the test does not discriminate and would
// have passed against unchanged code. Found by the first child session.
const expectRed = process.argv.includes('--red');
if (!slug) {
  console.error('usage: pnpm journey <slug> [--red]');
  process.exit(2);
}

const spec = join(ROOT, 'journeys', `${slug}.spec.ts`);
if (!existsSync(spec)) {
  fail(`no journey at journeys/${slug}.spec.ts — a feature that touches product behaviour needs one before it can be verified.`);
  process.exit(1);
}

const date = today();
const bundle = join(ROOT, 'proof', `${date}-${slug}`);
mkdirSync(bundle, { recursive: true });

console.log(c.dim(`  running journeys/${slug}.spec.ts …`));
let result = 'PASS';
let output = '';
try {
  output = sh('npx', ['playwright', 'test', spec, '--reporter=list'], {
    env: { ...process.env, KNOWSCROLL_PROOF_DIR: bundle, KNOWSCROLL_JOURNEY_SLUG: slug },
  }) ?? '';
} catch (e) {
  result = 'FAIL';
  output = `${e.stdout ?? ''}${e.stderr ?? ''}`;
}

// --- --red: the failure IS the evidence -------------------------------------------
if (expectRed) {
  const red = {
    slug,
    date,
    mode: 'red',
    result: result === 'FAIL' ? 'RED (expected)' : 'UNEXPECTED PASS',
    spec: `journeys/${slug}.spec.ts`,
    gitSha: sh('git', ['rev-parse', '--short', 'HEAD'], { allowFail: true }) ?? null,
    recordedAt: new Date().toISOString(),
  };
  write(join(bundle, 'red.json'), JSON.stringify(red, null, 2) + '\n');
  write(join(bundle, 'red-output.log'), output);

  // Record the red ONLY when it actually happened. An unexpected pass must never leave a
  // line claiming the test failed against pre-change code — that is the precise fiction this
  // mode exists to prevent, and Evidence is append-only, so a false line is permanent.
  if (result === 'FAIL') {
    const featurePathRed = join(STEERING, 'features', `${slug}.md`);
    const featureRed = read(featurePathRed);
    if (featureRed) {
      write(
        featurePathRed,
        featureRed.replace(
          /^(## Evidence[^\n]*\n)/m,
          `$1- ${date} journey=RED (expected, pre-change) proof/${date}-${slug}/red-output.log\n`
        )
      );
    }
  }

  console.log('');
  if (result === 'FAIL') {
    console.log(`  ${c.green('RED')} ${slug} — fails against pre-change code, as it must.`);
    console.log(c.dim(`  Recorded in the feature's Evidence. Now make it pass, then run without --red.\n`));
    process.exit(0);
  }
  console.log(`  ${c.red('UNEXPECTED PASS')} ${slug}`);
  console.log(c.dim('  The test passes against unchanged code, so it does not discriminate.'));
  console.log(c.dim('  Strengthen it until it fails, then implement. Do not proceed.\n'));
  process.exit(1);
}

// The divergence is the FIRST broken boundary, walked in order (C.2). A journey reports
// it by writing the boundary name into the bundle; absent that, we fall back to the
// first failing assertion, which is less useful but never a guess.
const BOUNDARIES = ['UI trigger', 'client request', 'API handler', 'queue', 'worker', 'provider', 'DB', 'response', 'UI render'];
let divergence = 'none';
if (result === 'FAIL') {
  const declared = read(join(bundle, 'divergence.txt'));
  if (declared) divergence = declared.trim();
  else {
    const hit = BOUNDARIES.find((b) => output.includes(b));
    const firstError = output.split('\n').find((l) => /Error|expect\(|✘|✗/.test(l))?.trim();
    divergence = hit ? `${hit}: ${firstError ?? 'see proof bundle'}` : (firstError ?? 'unknown — see proof bundle');
  }
}

// --- proof manifest: committed. The bundle it points at: not. ---
const manifest = {
  slug,
  date,
  result,
  spec: `journeys/${slug}.spec.ts`,
  gitSha: sh('git', ['rev-parse', '--short', 'HEAD'], { allowFail: true }) ?? null,
  divergence,
  bundle: `proof/${date}-${slug}/`,
  recordedAt: new Date().toISOString(),
};
write(join(bundle, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
write(join(bundle, 'output.log'), output);

// --- append evidence to the feature file, newest first ---
const featurePath = join(STEERING, 'features', `${slug}.md`);
const feature = read(featurePath);
if (feature) {
  let next = feature;
  const evidenceLine = `- ${date} journey=${result}${result === 'FAIL' ? ` at ${divergence}` : ''} proof/${date}-${slug}/`;
  next = next.replace(
    /^(## Evidence[^\n]*\n)/m,
    `$1${evidenceLine}\n`
  );
  next = next.replace(/^(## Divergence[^\n]*\n)[\s\S]*?(?=\n## )/m, `$1${divergence}\n`);
  if (result === 'PASS') next = next.replace(/^Status:.*$/m, 'Status: verified');
  write(featurePath, next);
}

console.log('');
if (result === 'PASS') {
  console.log(`  ${c.green('PASS')} ${slug} — proof/${date}-${slug}/manifest.json`);
} else {
  console.log(`  ${c.red('FAIL')} ${slug}`);
  console.log(`  divergence: ${c.yellow(divergence)}`);
  console.log(c.dim(`  proof/${date}-${slug}/output.log`));
  console.log(c.dim('\n  Stop here and report. Do not edit the journey to make it pass.\n'));
  process.exit(1);
}
