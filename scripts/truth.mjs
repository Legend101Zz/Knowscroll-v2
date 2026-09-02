// pnpm truth — what the runtime ACTUALLY is, not what the code suggests it should be.
//
// This is the answer to Failure D (verification proves the wrong thing). It reads the
// repository's claims, then asks the running API for its own account of itself, and
// reports every place the two disagree. Silence here means the repo and the runtime
// agree; it does not mean either is correct.
import { ROOT, git, read, walk, rel, c, fail } from './_lib.mjs';
import { join } from 'node:path';
import { existsSync, readdirSync } from 'node:fs';

const API = process.env.KNOWSCROLL_API_URL ?? 'http://127.0.0.1:8787';

// --- what the repository claims ---------------------------------------------------
const sha = git('rev-parse', '--short', 'HEAD') ?? '(no commits yet)';
const branch = git('rev-parse', '--abbrev-ref', 'HEAD') ?? '(none)';
const dirty = (git('status', '--porcelain') ?? '').split('\n').filter(Boolean).length;

const migrationsDir = join(ROOT, 'db', 'migrations');
const migrations = existsSync(migrationsDir)
  ? readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
  : [];
const migrationHead = migrations.at(-1) ?? '(none)';

// Routes are declared where they are registered, so grep the registration call rather
// than a doc that can drift away from it.
const routeFiles = walk(join(ROOT, 'apps', 'api', 'src'), (p) => p.endsWith('.ts'));
const routes = new Set();
for (const f of routeFiles) {
  for (const m of (read(f) ?? '').matchAll(/\.(get|post|put|patch|delete)\(\s*['"`]([^'"`]+)/g)) {
    routes.add(`${m[1].toUpperCase()} ${m[2]}`);
  }
}

// Job kinds are the worker's real vocabulary — a kind that exists in the registry but
// never in a handler is a lie the queue will tell you at 3am.
const workerFiles = walk(join(ROOT, 'apps', 'worker', 'src'), (p) => p.endsWith('.ts'));
const jobKinds = new Set();
for (const f of workerFiles) {
  for (const m of (read(f) ?? '').matchAll(/kind:\s*['"`]([a-z]+\.[a-z_]+)['"`]/g)) jobKinds.add(m[1]);
  for (const m of (read(f) ?? '').matchAll(/registerHandler\(\s*['"`]([^'"`]+)/g)) jobKinds.add(m[1]);
}

console.log(c.bold('\n  repository claims'));
console.log(`  git            ${sha} on ${branch}${dirty ? c.yellow(`  (${dirty} uncommitted)`) : ''}`);
console.log(`  migration head ${migrationHead}${migrations.length ? c.dim(`  (${migrations.length} total)`) : ''}`);
console.log(`  routes         ${routes.size ? [...routes].sort().join(', ') : c.dim('(none registered yet)')}`);
console.log(`  job kinds      ${jobKinds.size ? [...jobKinds].sort().join(', ') : c.dim('(none registered yet)')}`);

// --- what the runtime says about itself --------------------------------------------
let live = null;
try {
  const res = await fetch(`${API}/__system`, { signal: AbortSignal.timeout(2500) });
  if (res.ok) live = await res.json();
} catch {
  /* not running — reported below, not thrown */
}

if (!live) {
  console.log(c.bold('\n  runtime'));
  console.log(`  ${c.yellow('not reachable')} at ${API}${c.dim('  — start it with the run skill, then re-run')}`);
  console.log(c.dim('\n  Nothing is proven while the runtime is unreachable.\n'));
  process.exit(0);
}

console.log(c.bold('\n  runtime says'));
console.log(`  git            ${live.gitSha ?? '?'}`);
console.log(`  migration head ${live.migrationHead ?? '?'}`);
console.log(`  routes         ${(live.routes ?? []).length}`);
console.log(`  job kinds      ${(live.jobKinds ?? []).length}`);

// --- disagreements ------------------------------------------------------------------
const problems = [];
if (live.gitSha && !live.gitSha.startsWith(sha) && sha !== '(no commits yet)') {
  problems.push(`runtime is on ${live.gitSha}, the repo is on ${sha} — you are looking at code that is not running`);
}
if (live.migrationHead && live.migrationHead !== migrationHead) {
  problems.push(`runtime migration head is ${live.migrationHead}, the repo's is ${migrationHead} — run pnpm db:migrate`);
}
for (const r of routes) {
  if (!(live.routes ?? []).includes(r)) problems.push(`route ${r} is in the code but the runtime does not serve it`);
}
for (const k of jobKinds) {
  if (!(live.jobKinds ?? []).includes(k)) problems.push(`job kind ${k} is in the code but the worker does not handle it`);
}

console.log('');
if (problems.length) {
  for (const p of problems) console.log(`  ${c.red('×')} ${p}`);
  fail(`${problems.length} disagreement${problems.length > 1 ? 's' : ''} between the repo and the runtime.`);
} else {
  console.log(`  ${c.green('✓')} repo and runtime agree\n`);
}
