import { defineConfig } from '@playwright/test';

/**
 * Golden journeys run against the REAL stack, never a mock of it (ARCHITECTURE §21.3:
 * "The intended route is verified in production-like runtime, not inferred from code
 * existence"). Playwright starts the API itself so a journey can never pass against a
 * server that someone left running from an older commit.
 */
export default defineConfig({
  testDir: './journeys',
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  timeout: 60_000,
  use: {
    baseURL: process.env.KNOWSCROLL_API_URL ?? 'http://127.0.0.1:8787',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'pnpm --filter @knowscroll/api start',
    url: 'http://127.0.0.1:8787/health',
    reuseExistingServer: false,
    timeout: 60_000,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
