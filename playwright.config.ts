import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests',
  testMatch: '**/*.spec.ts',
  timeout: 45000,
  workers: 1,
  use: {
    baseURL: process.env.PORTFOLIO_URL || 'http://127.0.0.1:3000',
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    viewport: { width: 1440, height: 900 },
    reducedMotion: 'no-preference',
  },
})
