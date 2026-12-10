const { defineConfig } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://127.0.0.1:18145', browserName: 'chromium' },
  webServer: {
    command: 'python3 -m http.server 18145 --bind 127.0.0.1',
    url: 'http://127.0.0.1:18145',
    reuseExistingServer: false
  }
});
