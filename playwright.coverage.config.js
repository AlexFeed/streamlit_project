import { defineConfig } from '@playwright/test';
import config from './playwright.config.js';

export default defineConfig(config, {
  use: { collectCoverage: true, baseURL: 'http://127.0.0.1:4174' },
  webServer: {
    ...config.webServer,
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 4174 --strictPort',
    url: 'http://127.0.0.1:4174',
  },
  outputDir: 'test-results/coverage',
  reporter: [['list'], ['./tests/coverage-reporter.js']],
});
