import { defineConfig } from '@playwright/test';

// Esta suite nunca toma el dominio de producción. Usa dos emuladores del proyecto ficticio.
const url = 'http://127.0.0.1:4329';
export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.probe.ts',
  workers: 1,
  retries: 0,
  reporter: 'list',
  timeout: 65000,
  use: {
    baseURL: url,
    actionTimeout: 10000,
    locale: 'es-CO',
    channel: 'chrome',
    reducedMotion: 'reduce',
    viewport: { width: 1366, height: 880 },
  },
  webServer: { command: 'node scripts/test-server.mjs', url, reuseExistingServer: false },
});
