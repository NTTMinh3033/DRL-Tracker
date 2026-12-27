const { test: base, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');

const rawDir = path.resolve(process.cwd(), 'coverage-raw');

const test = base.extend({
  page: async ({ page }, use, testInfo) => {
    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    await use(page);
    if (!page.isClosed()) {
      const entries = await page.coverage.stopJSCoverage();
      const filtered = entries.filter(
        (e) => e.url.includes('/src/js/') && e.url.endsWith('.js')
      );
      fs.mkdirSync(rawDir, { recursive: true });
      const safeName = testInfo.testId.replace(/[^a-zA-Z0-9_-]/g, '_');
      fs.writeFileSync(path.join(rawDir, `${safeName}.json`), JSON.stringify(filtered));
    }
  },
});

module.exports = { test, expect };
