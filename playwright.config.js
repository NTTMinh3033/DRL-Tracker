const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/system',
  workers: 1,
  fullyParallel: false,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:5500',
    headless: true,
  },
  webServer: {
    command: 'node scripts/serve.js',
    url: 'http://127.0.0.1:5500/src/pages/login.html',
    reuseExistingServer: true,
  },
});