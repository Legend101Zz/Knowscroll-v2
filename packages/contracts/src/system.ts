import { z } from 'zod';

/**
 * The runtime's account of itself.
 *
 * ARCHITECTURE §21.3: "The intended route is verified in production-like runtime, not
 * inferred from code existence." This is the endpoint that makes that possible — it is
 * what `pnpm truth` compares the repository against, and the one place a future session
 * can ask the running system what it actually is rather than reading code and hoping.
 */
export const SystemReport = z.object({
  gitSha: z.string(),
  branch: z.string(),
  startedAt: z.string(),
  migrationHead: z.string(),
  migrationsApplied: z.number().int(),
  routes: z.array(z.string()),
  jobKinds: z.array(z.string()),
  /**
   * The runtime's own identity, read in the serving process.
   *
   * The database driver broke once when the Node version changed under it, and this endpoint
   * could not say which Node was serving. Nothing validates this at request time — the handler
   * calls `c.json(...)` without parsing — so a future runtime whose version string does not
   * match fails the journey rather than 500ing the endpoint during exactly the runtime change
   * it exists to detect.
   *
   * `nodeVersion` carries a shape because `v<digits>.` is stable across every Node release.
   * `platform` carries only non-emptiness: `process.platform` is a closed set today, but
   * freezing Node's future platform list into this contract is a promise we have no standing
   * to make. `arch` and `process.versions.modules` complete the identity of a build and are
   * queued, not cut — QUESTIONS.md Q14, `steering/features/system-runtime-abi.md`.
   */
  nodeVersion: z.string().regex(/^v\d+\./),
  platform: z.string().min(1),
  policyVersion: z.string(),
  promptVersions: z.record(z.string(), z.string()),
  providers: z.array(
    z.object({
      port: z.string(),
      adapter: z.string(),
      model: z.string().nullable(),
      configured: z.boolean(),
    })
  ),
});
export type SystemReport = z.infer<typeof SystemReport>;
