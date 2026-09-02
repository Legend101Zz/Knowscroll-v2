import { z } from 'zod';

/**
 * The closed vocabulary of job kinds (D-002, D.5).
 *
 * The worker registers a handler per kind, and `/__system` reports the kinds it can
 * actually handle. A kind listed here with no handler is a promise the queue will break
 * at 3am, so `pnpm truth` compares the two lists and fails when they disagree.
 */
export const JOB_KINDS = [
  'reel.brief',
  'reel.research',
  'reel.script',
  'reel.keyframes',
  'reel.clips',
  'reel.narration',
  'reel.assemble',
  'reel.witness',
  'reel.reconcile',
  'reel.publish',
] as const;

export const JobKind = z.enum(JOB_KINDS);
export type JobKind = z.infer<typeof JobKind>;

/** ARCHITECTURE §12.6 preparation lifecycle, applied to the job row itself. */
export const JobState = z.enum(['queued', 'leased', 'done', 'failed', 'dead', 'cancelled']);
export type JobState = z.infer<typeof JobState>;
