// Shared helpers for the steering commands. Node builtins only — these must run
// before `pnpm install` has ever been executed.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, dirname, relative, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
export const STEERING = join(ROOT, 'steering');

export const sh = (cmd, args, opts = {}) => {
  try {
    return execFileSync(cmd, args, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim();
  } catch (e) {
    if (opts.allowFail) return null;
    throw e;
  }
};

export const git = (...args) => sh('git', args, { allowFail: true });

/** Today in the owner's local timezone, as YYYY-MM-DD. Dates in steering files are absolute. */
export const today = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const read = (p) => (existsSync(p) ? readFileSync(p, 'utf8') : null);
export const write = (p, s) => {
  mkdirSync(dirname(p), { recursive: true });
  writeFileSync(p, s);
};

/** Every file under docs/ and steering/ carries front matter (C.5). */
export function frontMatter(text) {
  if (!text?.startsWith('---')) return null;
  const end = text.indexOf('\n---', 3);
  if (end < 0) return null;
  const out = {};
  // Strip CR before splitting. This working tree is CRLF, and a trailing '\r' makes the match
  // below return null — `.` cannot match '\r', because it is a JS line terminator, and `$`
  // cannot sit before one without the `m` flag. This function then handed back an empty object
  // that is still truthy, so drift.mjs's `!fm` guard never fired and all 139 docs reported
  // "front matter has no status:" while plainly having one.
  //
  // Splitting on /\r?\n/ is NOT enough on its own: `end` indexes the '\n' of the closing
  // "\r\n---", so the slice keeps the '\r' that precedes it and the LAST key alone still fails.
  // That is why the steering files each reported only `authority:` missing — it is their last
  // line. Removing CR from the block handles both positions at once.
  for (const line of text.slice(4, end).replace(/\r/g, '').split('\n')) {
    const m = line.match(/^([a-z_]+):\s*(.*)$/i);
    if (m) out[m[1]] = m[2].trim();
  }
  return out;
}

/** Walk a directory tree, returning absolute file paths. */
export function walk(dir, filter = () => true, acc = []) {
  if (!existsSync(dir)) return acc;
  for (const name of readdirSync(dir)) {
    if (name === 'node_modules' || name === '.git' || name === 'dist') continue;
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walk(p, filter, acc);
    else if (filter(p)) acc.push(p);
  }
  return acc;
}

export const rel = (p) => relative(ROOT, p);

/** Parse a feature file's header fields and its checkbox sections. */
export function parseFeature(path) {
  const text = read(path);
  if (!text) return null;
  // basename, not split('/'): walk() builds paths with the platform separator, so on Windows
  // split('/') splits nothing and every slug became the whole absolute path. That is how the
  // owner's home directory came to be rendered throughout STATE.md and pushed to a public
  // repository every session. `pnpm journey` is unaffected — it takes its slug from argv, not
  // from here — so the damage was confined to what STATE.md displays and how features sort.
  const slug = basename(path, '.md');
  const grab = (label) => text.match(new RegExp(`^${label}:\\s*(.+)$`, 'm'))?.[1]?.trim() ?? null;
  // NOTE the absent `m` flag. With it, `$` matches at every line end, so the lazy
  // `[\s\S]*?` satisfied the `(?=\n##\s|$)` lookahead at the FIRST newline and every section
  // came back empty — every feature read `slices=0, pending=0`, and STATE's "Blocked on the
  // owner" could never populate from a feature file. It said "nothing is blocked" above a
  // dozen open questions. Without `m`, `$` means end-of-string, which is what the lookahead
  // always meant; `(?:^|\n)` does the line-start job the flag was there for.
  const section = (heading) => {
    const re = new RegExp(`(?:^|\\n)##\\s+${heading}[^\\n]*\\n([\\s\\S]*?)(?=\\n##\\s|$)`);
    return text.match(re)?.[1] ?? '';
  };
  const slices = [...section('Gate 4').matchAll(/^-\s*\[([ x])\]\s*(.+)$/gm)];
  const outcomes = [...section('Outcome').matchAll(/^-\s*\[([ x])\]\s*(.+)$/gm)];
  const pending = [...section('Pending human decisions').matchAll(/^-\s*\[([ x])\]\s*(.+)$/gm)];
  return {
    slug,
    path,
    text,
    status: grab('Status'),
    decisions: grab('Decisions'),
    gates: grab('Gates'),
    divergence: section('Divergence').trim().split('\n')[0]?.trim() ?? '',
    slices: slices.map((m) => ({ done: m[1] === 'x', label: m[2] })),
    outcomes: outcomes.map((m) => ({ done: m[1] === 'x', label: m[2] })),
    pending: pending.map((m) => ({ done: m[1] === 'x', label: m[2] })).filter((p) => !p.done && p.label !== '…'),
  };
}

export function allFeatures() {
  return walk(join(STEERING, 'features'), (p) => p.endsWith('.md'))
    .map(parseFeature)
    .filter(Boolean)
    .sort((a, b) => a.slug.localeCompare(b.slug));
}

/** Proof manifests are committed; the bundles they point at are not. */
export function allManifests() {
  return walk(join(ROOT, 'proof'), (p) => p.endsWith('manifest.json'))
    .map((p) => {
      try {
        return { path: p, ...JSON.parse(readFileSync(p, 'utf8')) };
      } catch {
        return null;
      }
    })
    .filter(Boolean);
}

export const c = {
  red: (s) => `\x1b[31m${s}\x1b[0m`,
  green: (s) => `\x1b[32m${s}\x1b[0m`,
  yellow: (s) => `\x1b[33m${s}\x1b[0m`,
  dim: (s) => `\x1b[2m${s}\x1b[0m`,
  bold: (s) => `\x1b[1m${s}\x1b[0m`,
};

export function fail(msg) {
  console.error(`\n${c.red('FAIL')} ${msg}\n`);
  process.exitCode = 1;
}
