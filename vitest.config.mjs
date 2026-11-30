import process from 'node:process'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['tests/unit/**/*.test.js'],
    reporters: process.env.CI ?
      ['default', ['junit', { outputFile: 'test-results/junit/unit.xml' }]] :
      ['default'],
    coverage: {
      provider: 'v8',
      include: ['js/src/**/*.js'],
      reporter: ['text-summary', 'html', 'cobertura'],
      reportsDirectory: 'coverage',
      // Unit coverage only: the DOM parts (BaseComponent, Data API, sanitizer, host
      // state, focus) are exercised by the Playwright suites, which do not contribute
      // here. The thresholds sit just below the values measured with #1 and are only
      // ever raised (see AGENTS.md).
      thresholds: { statements: 50, branches: 46, functions: 52, lines: 50 }
    }
  }
})
