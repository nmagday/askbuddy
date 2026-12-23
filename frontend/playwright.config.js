import { defineConfig, devices } from '@playwright/test';

// Browser tests (Phase 4, Step 5). Run them with:  npx playwright test
// Before that, start the test backend in another terminal (see backend/start-test-backend.ps1).
export default defineConfig({
  testDir: './e2e',
  // One test at a time: all tests share one backend and one test database.
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  // Playwright starts these two for you (and reuses them if they already run).
  webServer: [
    {
      command: 'node e2e/fake-ai-server.js',
      url: 'http://127.0.0.1:9999/health',
      reuseExistingServer: true,
    },
    {
      command: 'npm run dev',
      url: 'http://localhost:5173',
      reuseExistingServer: true,
    },
  ],
});
