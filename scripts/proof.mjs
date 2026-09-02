// pnpm proof [--smoke] — verify that every claim of "verified" has evidence behind it.
//
// This is the check that "done" means something. A feature whose Status says verified but
// whose newest proof manifest is a FAIL, or is missing, or is older than its last code
// change, is reported here rather than trusted.
import { ROOT, allFeatures, allManifests, sh, today, c, fail } from './_lib.mjs';

const smoke = process.argv.includes('--smoke');
const features = allFeatures();
const manifests = allManifests();
const now = today();

if (!features.length) {
  console.log(c.dim('\n  No feature files yet — nothing to prove.\n'));
  process.exit(0);
}

const problems = [];
const rows = [];

for (const f of features) {
  if (f.status === 'abandoned') continue;
  const mine = manifests.filter((m) => m.slug === f.slug).sort((a, b) => (a.date < b.date ? 1 : -1));
  const newest = mine[0];

  if (f.status === 'verified') {
    if (!newest) problems.push(`${f.slug}: Status is verified but there is no proof manifest at all`);
    else if (newest.result !== 'PASS') problems.push(`${f.slug}: Status is verified but the newest proof (${newest.date}) is a FAIL`);
    else {
      // Has the code moved since the proof was taken? A stale pass is not a pass.
      const changed = sh('git', ['log', '-1', '--format=%cs', '--', `steering/features/${f.slug}.md`], { allowFail: true });
      if (changed && changed > newest.date) {
        problems.push(`${f.slug}: proof is from ${newest.date} but the feature changed on ${changed} — re-run pnpm journey ${f.slug}`);
      }
    }
  }
  if (f.pending.length && f.status === 'verified') {
    problems.push(`${f.slug}: Status is verified but ${f.pending.length} human decision(s) are still pending`);
  }
  rows.push([f.slug, f.status ?? '?', newest ? `${newest.result} ${newest.date}` : '—']);
}

const w = (i) => Math.max(...rows.map((r) => r[i].length), 8);
console.log(c.bold('\n  feature'.padEnd(w(0) + 3) + 'status'.padEnd(w(1) + 2) + 'newest proof'));
for (const r of rows) {
  const mark = r[2].startsWith('PASS') ? c.green('✓') : r[2] === '—' ? c.dim('·') : c.red('×');
  console.log(`  ${mark} ${r[0].padEnd(w(0))} ${r[1].padEnd(w(1))} ${r[2]}`);
}

console.log('');
if (problems.length) {
  for (const p of problems) console.log(`  ${c.red('×')} ${p}`);
  fail(`${problems.length} claim${problems.length > 1 ? 's' : ''} of "verified" ${problems.length > 1 ? 'are' : 'is'} not backed by evidence.`);
} else {
  console.log(`  ${c.green('✓')} every verified feature has a passing proof${smoke ? ' (smoke)' : ''}\n`);
}
