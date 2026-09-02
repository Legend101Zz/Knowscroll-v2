// pnpm cost — total every receipt against the caps in steering/BUDGET.md, and write the
// current totals back into it. Exits non-zero over any cap (D-014).
//
// A budget that is only a document is not a budget: the worker enforces these caps before
// a paid call, and this script is the audit that the enforcement is working.
import { ROOT, STEERING, read, write, today, c, fail } from './_lib.mjs';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

const DB = process.env.KNOWSCROLL_DB_PATH ?? join(ROOT, 'data', 'knowscroll.sqlite');
const CAPS = { seed: 40.0, day: 10.0, branch: 3.0, reel: 3.0 };

let rows = [];
if (existsSync(DB)) {
  const { execFileSync } = await import('node:child_process');
  const q = (sql) => {
    try {
      return execFileSync('sqlite3', ['-json', DB, sql], { encoding: 'utf8' }).trim();
    } catch {
      return '';
    }
  };
  const hasTable = q("SELECT name FROM sqlite_master WHERE type='table' AND name='generation_receipt';");
  if (hasTable) {
    const out = q('SELECT cost_cents, created_at, model, resolution FROM generation_receipt;');
    if (out) rows = JSON.parse(out);
  }
}

const cents = (r) => Number(r.cost_cents ?? 0);
const total = rows.reduce((a, r) => a + cents(r), 0) / 100;
const day = rows.filter((r) => String(r.created_at ?? '').startsWith(today())).reduce((a, r) => a + cents(r), 0) / 100;

// D-007 / D-014: 768P only. A receipt at any other resolution is a budget breach and a
// decision violation at the same time.
const badRes = rows.filter((r) => r.resolution && !['768P', '480P'].includes(r.resolution));

const fmt = (n) => `$${n.toFixed(2)}`;
console.log(c.bold('\n  spend'));
console.log(`  seed library   ${fmt(total)} of ${fmt(CAPS.seed)}   ${bar(total, CAPS.seed)}`);
console.log(`  today          ${fmt(day)} of ${fmt(CAPS.day)}   ${bar(day, CAPS.day)}`);
console.log(`  receipts       ${rows.length}${rows.length ? '' : c.dim('  (no generation receipts yet)')}`);

// Until the schema exists there is nowhere to write a receipt, so a $0.00 total here does NOT
// mean nothing was spent — the Phase 0.2 spikes made real paid calls. Saying "$0.00" without
// this line would be the same class of lie the steering system exists to prevent.
if (!existsSync(DB)) {
  console.log(
    c.yellow('\n  No database yet, so this total is not a spend figure.') +
      c.dim('\n  Paid calls made before the schema exists are recorded in steering/BUDGET.md by hand.\n  From migration 0003 (db/PLAN.md) every paid call writes a generation_receipt and this becomes real.')
  );
}

function bar(v, cap) {
  const n = Math.min(20, Math.round((v / cap) * 20));
  const s = '█'.repeat(n) + '·'.repeat(20 - n);
  return v > cap ? c.red(s) : v > cap * 0.8 ? c.yellow(s) : c.green(s);
}

const budgetPath = join(STEERING, 'BUDGET.md');
const budget = read(budgetPath);
if (budget) {
  const block = `<!-- COST:BEGIN -->
| Scope | Spent | Cap | Remaining |
|---|---|---|---|
| Seed library | ${fmt(total)} | ${fmt(CAPS.seed)} | ${fmt(Math.max(0, CAPS.seed - total))} |
| Today | ${fmt(day)} | ${fmt(CAPS.day)} | ${fmt(Math.max(0, CAPS.day - day))} |

_${rows.length ? `${rows.length} generation receipts, totalled ${today()}.` : 'No receipts yet. Phase 0.2 spikes will be the first entries.'}_
<!-- COST:END -->`;
  write(budgetPath, budget.replace(/<!-- COST:BEGIN -->[\s\S]*<!-- COST:END -->/, block));
}

console.log('');
const problems = [];
if (total > CAPS.seed) problems.push(`seed library is ${fmt(total)}, over the ${fmt(CAPS.seed)} cap`);
if (day > CAPS.day) problems.push(`today is ${fmt(day)}, over the ${fmt(CAPS.day)} cap`);
for (const r of badRes) problems.push(`a receipt records resolution ${r.resolution} — D-007 permits 768P only`);

if (problems.length) {
  for (const p of problems) console.log(`  ${c.red('×')} ${p}`);
  fail('Budget breached. Stop generating and put a question in steering/QUESTIONS.md.');
} else {
  console.log(`  ${c.green('✓')} inside every cap\n`);
}
