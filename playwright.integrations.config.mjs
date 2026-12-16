import config from './playwright.config.mjs'

// The integration examples built by tests/integrations/check.mjs, served on port 4184.
export default {
  ...config,
  testDir: './tests/integrations',
  outputDir: 'test-results/integrations',
  use: { ...config.use, baseURL: 'http://127.0.0.1:4184', locale: 'en-US' },
  webServer: {
    command: 'node tests/integrations/serve.mjs',
    url: 'http://127.0.0.1:4184/umd/vanilla.html',
    reuseExistingServer: false
  }
}
