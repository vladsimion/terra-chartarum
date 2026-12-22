import { defineConfig, devices } from '@playwright/test';

import { previewPort } from './e2e/preview-port';

/**
 * The editorial console (KAN-578). A separate config because it needs the
 * admin/ build, not the public site's. GitHub is played by the tests.
 */
const PORT = previewPort('console', process.env.PLAYWRIGHT_CONSOLE_PORT);

export default defineConfig({
  testDir: './e2e/console',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'on-first-retry',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npm run console:build && node e2e/console/serve.mjs ${PORT}`,
    port: PORT,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
