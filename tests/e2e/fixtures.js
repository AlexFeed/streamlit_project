import { test as base } from '@playwright/test';

export { expect } from '@playwright/test';

export const test = base.extend({
  collectCoverage: [false, { option: true }],

  page: async ({ page, collectCoverage, baseURL }, runTest, testInfo) => {
    if (!collectCoverage) {
      await runTest(page);
      return;
    }

    await page.coverage.startJSCoverage({ resetOnNavigation: false });
    try {
      await runTest(page);
    } finally {
      const entries = await page.coverage.stopJSCoverage();
      const sourcePrefix = new URL('/src/', baseURL).href;
      const sources = entries.filter(({ url }) =>
        url.startsWith(sourcePrefix) && /\.(js|jsx)$/.test(new URL(url).pathname)
      );
      await testInfo.attach('v8-coverage', {
        body: JSON.stringify(sources),
        contentType: 'application/json',
      });
    }
  },
});
