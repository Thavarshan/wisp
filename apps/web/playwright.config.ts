import { defineConfig, devices } from '@playwright/test';

const port = 3100;

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL: `http://127.0.0.1:${port}`,
    ...devices['Desktop Chrome'],
  },
  webServer: {
    command: 'pnpm --filter @wisp/web start',
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    env: {
      CRON_SECRET: 'playwright-test-cron-secret',
      PORT: String(port),
      WISP_BASE_URL: `http://127.0.0.1:${port}`,
    },
    timeout: 120_000,
  },
});
