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
