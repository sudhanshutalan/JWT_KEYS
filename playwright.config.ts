import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests/e2e',
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://127.0.0.1:4328',
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: [{
    command: 'python3 -m http.server 4328 --bind 127.0.0.1 --directory dist',
    url: 'http://127.0.0.1:4328',
  }, {
    command: 'npm run astro -- build --config tests/fixtures/breadcrumbs/config.mjs && python3 -m http.server 4329 --bind 127.0.0.1 --directory evidence/breadcrumb-site',
    url: 'http://127.0.0.1:4329',
  }],
});
