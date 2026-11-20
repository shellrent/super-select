import { defineConfig } from '@playwright/test'

// Port 4183 avoids clashing with tick-tock-picker (4173) when both run locally.
const reporter = process.env.CI ?
  [['list'], ['junit', { outputFile: process.env.PLAYWRIGHT_JUNIT_OUTPUT_FILE || 'test-results/junit/browser.xml' }]] :
  'list'

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  workers: 2,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter,
  use: {
    baseURL: 'http://127.0.0.1:4183',
    locale: 'it-IT',
    timezoneId: 'Europe/Rome',
    viewport: { width: 1280, height: 900 },
    trace: 'retain-on-failure'
  },
  projects: ['chromium', 'firefox', 'webkit'].map(browserName => ({ name: browserName, use: { browserName } })),
  webServer: {
    command: 'vite --host 127.0.0.1 --port 4183 --strictPort',
    url: 'http://127.0.0.1:4183/examples/',
    reuseExistingServer: false
  }
})
