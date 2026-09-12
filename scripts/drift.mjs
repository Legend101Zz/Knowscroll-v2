// pnpm drift — catch the repo lying to a future session.
//
// Three checks, each aimed at a named failure mode:
//   1. Doc authority (Failure A: "which doc is current?") — every file under docs/ and
//      steering/ carries front matter, and no two `current` files claim the same authority
//      for the same subject.
//   2. Code anchors (Failure A again) — a line in SYSTEM.md that describes code carries
//      `@./path#Symbol`, and the symbol must still exist. Documentation that describes a
//      function that was deleted is worse than no documentation.
//   3. Module boundaries (Failure D) — the forbidden edges of SYSTEM.md, enforced.
import { ROOT, STEERING, read, walk, rel, frontMatter, c, fail } from './_lib.mjs';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

const problems = [];
let checked = 0;

// --- 1. doc authority --------------------------------------------------------------
const docFiles = [
  ...walk(join(ROOT, 'docs'), (p) => p.endsWith('.md')),
  ...walk(STEERING, (p) => p.endsWith('.md')),
];
// D-079: two vocabularies, not one. `steering/` is machine-read — pnpm state parses it and a
// future session trusts it — so its values stay a closed enum. `docs/` front matter is
// descriptive prose, and some of its most useful values are sentences ("authority: none — a
// session record, not a decision"); constraining them there would delete information to satisfy
// a check. Presence is the part that was ever load-bearing for docs: a file with no front matter
// cannot be placed by a future session, and that is still caught.
const AUTHORITIES = ['product-vision', 'architecture', 'research', 'plan', 'reference', 'design'];
const STATUSES = ['current', 'superseded', 'archived'];
const isSteering = (f) => rel(f).replace(/\\/g, '/').startsWith('steering/');
const currentByAuthority = new Map();

for (const f of docFiles) {
  checked++;
  const fm = frontMatter(read(f));
  if (!fm) {
    problems.push(`${rel(f)}: no front matter — every doc needs status: and authority:`);
    continue;
  }
  const closed = isSteering(f);
  if (!fm.status) problems.push(`${rel(f)}: front matter has no status:`);
  else if (closed && !STATUSES.includes(fm.status)) problems.push(`${rel(f)}: status "${fm.status}" is not one of ${STATUSES.join(' | ')} (steering/ is a closed vocabulary — D-079)`);
  if (!fm.authority) problems.push(`${rel(f)}: front matter has no authority:`);
  else if (closed && !AUTHORITIES.includes(fm.authority)) problems.push(`${rel(f)}: authority "${fm.authority}" is not one of ${AUTHORITIES.join(' | ')} (steering/ is a closed vocabulary — D-079)`);

  // Two `current` files claiming the same authority for the same SUBJECT is the ambiguity
  // Failure A describes ("which doc is current?"). Subject defaults to the filename stem,
  // so BUDGET.md and QUESTIONS.md are both plans about different things and never collide;
  // a genuine collision — SYSTEM.md and SYSTEM-v2.md both declaring `subject: system` —
  // does. Declare `subject:` explicitly when two filenames describe one thing.
  if (fm.status === 'current' && fm.authority) {
    const dir = rel(f).split('/').slice(0, -1).join('/');
    const stem = rel(f).split('/').pop().replace(/\.md$/, '').toLowerCase();
    const subject = (fm.subject ?? stem).toLowerCase();
    const key = `${dir}::${fm.authority}::${subject}`;
    if (!currentByAuthority.has(key)) currentByAuthority.set(key, []);
    currentByAuthority.get(key).push(rel(f));
  }
}
for (const [key, files] of currentByAuthority) {
  if (files.length > 1) {
    const [dir, authority, subject] = key.split('::');
    problems.push(
      `${files.length} current "${authority}" files claim subject "${subject}" in ${dir}: ${files.join(', ')} — only one can be current`
    );
  }
}

// --- 2. code anchors ----------------------------------------------------------------
const systemMd = read(join(STEERING, 'SYSTEM.md'));
if (systemMd) {
  // An anchor names a real file with an extension. `@./path#Symbol` in prose is the
  // documentation of the convention, not an instance of it.
  for (const m of systemMd.matchAll(/@\.\/([\w./-]+\.(?:ts|tsx|mjs|js|sql|sh))#([A-Za-z_][A-Za-z0-9_]*)/g)) {
    checked++;
    const [, path, symbol] = m;
    const abs = join(ROOT, path);
    if (!existsSync(abs)) {
      problems.push(`SYSTEM.md anchors @./${path}#${symbol} but that file does not exist`);
      continue;
    }
    const src = read(abs) ?? '';
    const declared = new RegExp(
      `\\b(?:function|class|const|let|var|type|interface|enum)\\s+${symbol}\\b|\\b${symbol}\\s*[:=]|export\\s+\\{[^}]*\\b${symbol}\\b`
    ).test(src);
    if (!declared) problems.push(`SYSTEM.md anchors @./${path}#${symbol} but ${symbol} is not declared there`);
  }
}

// --- 3. module boundaries ------------------------------------------------------------
// dependency-cruiser owns the import graph; this is the fast pre-check that runs without
// node_modules, so a session with no install still gets the boundary answer.
const EDGES = [
  { from: 'apps/web',           to: '@knowscroll/providers', why: 'the client must never touch a provider SDK' },
  { from: 'apps/web',           to: '@knowscroll/domain',    why: 'the client must never touch the database' },
  { from: 'apps/api',           to: '@knowscroll/providers', why: 'all provider calls live in the worker (D-005)' },
  { from: 'packages/providers', to: '@knowscroll/domain',    why: 'adapters have no database access' },
  { from: 'packages/pipeline',  to: 'apps/',                 why: 'the pipeline is pure functions, not an app' },
];
for (const edge of EDGES) {
  const files = walk(join(ROOT, edge.from), (p) => /\.(ts|tsx)$/.test(p));
  for (const f of files) {
    checked++;
    const src = read(f) ?? '';
    for (const im of src.matchAll(/(?:from|import)\s*\(?\s*['"]([^'"]+)['"]/g)) {
      if (im[1].startsWith(edge.to)) {
        problems.push(`${rel(f)} imports ${im[1]} — forbidden: ${edge.why}`);
      }
    }
  }
}

// dependency-cruiser, when it is installed
if (existsSync(join(ROOT, 'node_modules', '.bin', 'depcruise')) && !process.argv.includes('--lint-only')) {
  const { execFileSync } = await import('node:child_process');
  try {
    execFileSync('node_modules/.bin/depcruise', ['--config', '.dependency-cruiser.cjs', 'apps', 'packages'], {
      cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'],
    });
  } catch (e) {
    problems.push(`dependency-cruiser: ${(e.stdout ?? e.stderr ?? '').trim().split('\n').slice(0, 12).join('\n    ')}`);
  }
}

console.log('');
if (problems.length) {
  for (const p of problems) console.log(`  ${c.red('×')} ${p}`);
  fail(`${problems.length} drift problem${problems.length > 1 ? 's' : ''} across ${checked} checks.`);
} else {
  console.log(`  ${c.green('✓')} no drift — ${checked} checks (doc authority, code anchors, module boundaries)\n`);
}
