// pnpm archive <slug> "<reason>" — move a superseded or abandoned feature out of the
// active tree. Nothing superseded stays as a peer of live code (Failure B).
import { STEERING, read, write, today, c } from './_lib.mjs';
import { join } from 'node:path';
import { existsSync, unlinkSync } from 'node:fs';

const [slug, ...reasonParts] = process.argv.slice(2);
const reason = reasonParts.join(' ');
if (!slug || !reason) {
  console.error('usage: pnpm archive <slug> "<one-line reason>"');
  process.exit(2);
}

const from = join(STEERING, 'features', `${slug}.md`);
if (!existsSync(from)) {
  console.error(`no such feature: steering/features/${slug}.md`);
  process.exit(1);
}

const date = today();
const text = read(from);
const archived = text
  .replace(/^status:\s*.*$/m, 'status: archived')
  .replace(/^(---\n[\s\S]*?\n---\n)/, `$1\n> **Archived ${date}.** ${reason}\n`)
  .replace(/^Status:\s*.*$/m, 'Status: abandoned');

write(join(STEERING, 'archive', `${date}-${slug}.md`), archived);
unlinkSync(from);
console.log(`${c.green('✓')} steering/features/${slug}.md → steering/archive/${date}-${slug}.md`);
console.log(c.dim(`  reason: ${reason}`));
