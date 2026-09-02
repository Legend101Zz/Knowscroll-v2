// pnpm handoff <slug> — build a deterministic context pack for a child session.
//
// A child session inherits NOTHING from the parent except this file. That is the point
// (Failure B): a handoff assembled from files cannot carry the parent's private, lossy
// model of the project. Never hand a child a summary written from memory.
import { ROOT, STEERING, read, write, today, git, allFeatures, c } from './_lib.mjs';
import { join } from 'node:path';
import { existsSync } from 'node:fs';

const slug = process.argv[2];
if (!slug) {
  console.error('usage: pnpm handoff <slug>');
  process.exit(2);
}

const date = today();
const featurePath = join(STEERING, 'features', `${slug}.md`);
const feature = read(featurePath);
const state = read(join(STEERING, 'STATE.md')) ?? '(run pnpm state first)';
const prompt = read(join(ROOT, 'docs', 'founding', 'PROMPT_SESSION_00.md')) ?? '';

// Part A.4 (how to behave) and C.4 (the ritual) go verbatim — never a paraphrase.
const slice = (heading, next) => {
  const i = prompt.indexOf(heading);
  if (i < 0) return `(section ${heading} not found)`;
  const j = next ? prompt.indexOf(next, i) : -1;
  return prompt.slice(i, j > 0 ? j : i + 6000).trim();
};
const behave = slice('### A.4 How to behave', '---');
const ritual = slice('### C.4 The ritual', '### C.5');

// Decisions this feature cites, in full.
const decisionsText = read(join(STEERING, 'DECISIONS.md')) ?? '';
const cited = (feature?.match(/^Decisions:\s*(.+)$/m)?.[1] ?? '')
  .split(/[,\s]+/).filter((d) => /^D-\d+$/.test(d));
const decisionBlocks = cited.map((id) => {
  const re = new RegExp(`^## ${id} \\|[\\s\\S]*?(?=\\n---\\n|$)`, 'm');
  return decisionsText.match(re)?.[0] ?? `(${id} not found in DECISIONS.md)`;
});

const out = `---
status: current
authority: plan
generated: ${date}
for: child session — feature "${slug}"
---

# Handoff — ${slug}

You are a child session. You own exactly one feature: **${slug}**. You inherit nothing from
the session that wrote this except what is in this file. Read all of it before you run a
command.

**Commit:** ${git('rev-parse', '--short', 'HEAD') ?? '(none)'}
**Repo:** ${ROOT}

Your first action is to recite, in your own words, what you believe the state is. Then work.
Append to \`steering/JOURNAL.md\` when you finish; the stop-gate hook will refuse to let you
end otherwise. Append to the steering files — never rewrite them. They are owned by the
founding session.

---

## How to behave (verbatim, PROMPT_SESSION_00.md §A.4)

${behave}

---

## The ritual (verbatim, PROMPT_SESSION_00.md §C.4)

${ritual}

---

## Current state (generated \`pnpm state\`)

${state}

---

## Your feature file

${feature ? `Live at \`steering/features/${slug}.md\`. Its current contents:\n\n---\n\n${feature}` : `**It does not exist yet.** Create \`steering/features/${slug}.md\` from the template in PROMPT_SESSION_00.md §C.2 and get Gates 1–4 approved before you write an implementation file.`}

---

## Decisions this feature cites (binding — full text)

${decisionBlocks.length ? decisionBlocks.join('\n\n---\n\n') : '_This feature cites no decisions yet. If you make a choice between alternatives, append one._'}

---

## What to read next, in this order

1. \`CLAUDE.md\` — the conventions and the ritual in short form.
2. \`steering/SYSTEM.md\` — what the system currently *is*.
3. \`steering/DECISIONS.md\` — all of it. Binding.
4. \`docs/founding/README.md\` §${'2–13'} — the product, for the sections your feature touches.
5. \`docs/design/DESIGN_CONTRACT.md\` — the screens, if your feature has a surface.

Do not read the whole of \`docs/founding/\` before starting. Read what your gates need.
`;

const path = join(STEERING, 'handoffs', `${date}-${slug}.md`);
write(path, out);
console.log(`${c.green('✓')} steering/handoffs/${date}-${slug}.md  (${(out.length / 1024).toFixed(1)} KB)`);
console.log(c.dim(`\n  Start the child with:\n    claude -p --effort ultracode "$(cat 'steering/handoffs/${date}-${slug}.md')"\n`));
