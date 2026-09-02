/**
 * Module boundaries, mirroring steering/SYSTEM.md.
 *
 * These are not style rules. Each forbidden edge is a product invariant that would be
 * invisible in a code review and obvious only in production:
 *   - a provider secret reaching the client,
 *   - a long-running provider call blocking an API request,
 *   - a database write from a module that does not own it.
 */
module.exports = {
  forbidden: [
    {
      name: 'web-no-providers',
      severity: 'error',
      comment:
        'The web app must never import a provider adapter. Provider secrets live server-side only ' +
        '(ARCHITECTURE §2.1; README §15 "no direct model-provider calls from the client").',
      from: { path: '^apps/web' },
      to: { path: '^packages/providers' },
    },
    {
      name: 'web-no-domain',
      severity: 'error',
      comment:
        'The web app must never import the domain layer. It talks to the API over HTTP, so that ' +
        'every mutation passes the command boundary and its authorization check (ARCHITECTURE §8.1).',
      from: { path: '^apps/web' },
      to: { path: '^packages/domain' },
    },
    {
      name: 'api-no-providers',
      severity: 'error',
      comment:
        'The API must never call a provider SDK. All provider calls live in the worker, so a slow or ' +
        'failing provider degrades a job rather than a request (ARCHITECTURE §2.1, §3 invariant 11; D-005).',
      from: { path: '^apps/api' },
      to: { path: '^packages/providers' },
    },
    {
      name: 'providers-no-db',
      severity: 'error',
      comment:
        'Adapters have no database access. They return typed results; the worker decides what becomes ' +
        'durable state (ARCHITECTURE §3 invariant 1: no model call writes durable state directly).',
      from: { path: '^packages/providers' },
      to: { path: '^(packages/domain|db/)' },
    },
    {
      name: 'pipeline-no-apps',
      severity: 'error',
      comment:
        'The pipeline is pure functions over typed inputs. Importing an app would make its stages ' +
        'unrunnable in a test and untestable without a server (D.1).',
      from: { path: '^packages/pipeline' },
      to: { path: '^apps/' },
    },
    {
      name: 'contracts-are-a-leaf',
      severity: 'error',
      comment: 'packages/contracts is shared by everything and must depend on nothing internal.',
      from: { path: '^packages/contracts' },
      to: { path: '^(apps|packages)/(?!contracts)' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'A cycle between modules means neither owns its write path.',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(node_modules|dist|\\.test\\.ts$)' },
    tsConfig: { fileName: 'tsconfig.json' },
    tsPreCompilationDeps: true,
  },
};
