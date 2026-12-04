// following https://playwright.dev/docs/intro
// and https://playwright.dev/docs/test-reporters
const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  workers: 1,
  globalTeardown: './tests/teardown.js',

  use: {
    baseURL: 'http://127.0.0.1:3000',
    browserName: 'chromium',
    // headless: false,
  },

  webServer: {
    command: 'npm start',
    url: 'http://127.0.0.1:3000',
    reuseExistingServer: true,
  },
});
