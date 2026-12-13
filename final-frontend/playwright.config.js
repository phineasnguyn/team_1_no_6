import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  workers: 1,
  timeout: 30000,
  use: { baseURL: process.env.WEB_URL || 'http://127.0.0.1:5173', trace: 'retain-on-failure' },
  outputDir: '../output/playwright',
});
