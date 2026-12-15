import { defineConfig } from '@playwright/test';

const baseURL = process.env.BASE_URL || 'http://127.0.0.1:4329';

export default defineConfig({
  testDir: './tests',
  timeout: 45_000,
  retries: 0,
  workers: 3,
  fullyParallel: true,
  reporter: 'list',
  use: {
    baseURL,
    locale: 'es-CO',
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
    channel: process.env.PW_CHANNEL || 'chrome',
  },
  projects: [
    { name: 'escritorio', use: { viewport: { width: 1366, height: 860 }, colorScheme: 'light' } },
    {
      name: 'móvil',
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
        colorScheme: 'dark',
      },
    },
  ],
  webServer: process.env.BASE_URL
    ? undefined
    : {
        command: 'node scripts/test-server.mjs',
        url: baseURL,
        reuseExistingServer: false,
      },
});
