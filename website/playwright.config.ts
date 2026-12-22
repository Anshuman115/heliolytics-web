import { defineConfig } from '@playwright/test';

const PORT = 4321;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // Shared CI machines are slow enough to upset animation timing now and then.
  retries: process.env.CI ? 2 : 0,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, browserName: 'chromium' },
  webServer: {
    command: `npx serve out -l ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
