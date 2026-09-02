import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { JOB_KINDS, type SystemReport } from '@knowscroll/contracts';

const ROOT = join(import.meta.dirname, '..', '..', '..');
const STARTED_AT = new Date().toISOString();

const gitOr = (args: string[], fallback: string): string => {
  try {
    return execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim();
  } catch {
    return fallback;
  }
};

/**
 * Read from the filesystem on every call rather than caching at boot.
 *
 * If this cached, a migration applied while the server was running would be invisible
 * here — and `pnpm truth` would report agreement between a repo and a runtime that had
 * quietly diverged. The cost is a directory read; the benefit is that the answer is
 * never stale in the one place staleness would be undetectable.
 */
export function buildSystemReport(routes: string[]): SystemReport {
  const migrationsDir = join(ROOT, 'db', 'migrations');
  const migrations = existsSync(migrationsDir)
    ? readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort()
    : [];

  return {
    gitSha: gitOr(['rev-parse', '--short', 'HEAD'], 'unknown'),
    branch: gitOr(['rev-parse', '--abbrev-ref', 'HEAD'], 'unknown'),
    startedAt: STARTED_AT,
    migrationHead: migrations.at(-1) ?? '(none)',
    migrationsApplied: migrations.length,
    routes: [...routes].sort(),
    // Phase 0: the vocabulary is declared, no handlers are registered yet. The worker
    // will report the kinds it can genuinely handle; until then this is honest about
    // being a declaration rather than a capability.
    jobKinds: [...JOB_KINDS],
    // Read from this process, not computed elsewhere and handed in: the point of the field is
    // that it describes whatever is actually serving. No fallback — `gitOr` exists because git
    // can fail, `process` cannot.
    nodeVersion: process.version,
    platform: process.platform,
    policyVersion: 'phase0-2026-09-03',
    promptVersions: {},
    providers: [
      { port: 'LanguageModelPort', adapter: 'minimax', model: null, configured: Boolean(process.env.MINIMAX_API_KEY) },
      { port: 'VideoPort', adapter: 'fal-h3-turbo', model: null, configured: Boolean(process.env.FAL_KEY) },
      { port: 'SearchPort', adapter: 'serpdive', model: null, configured: Boolean(process.env.SERPDIVE_API_KEY) },
      { port: 'SearchPort', adapter: 'exa', model: null, configured: Boolean(process.env.EXA_API_KEY) },
    ],
  };
}
