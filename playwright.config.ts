import { defineConfig, devices } from '@playwright/test';
import { environments } from './src/config/environments';
import { ensureRunId } from './src/config/run-context';
import type { FrameworkOptions } from './src/fixtures';

// Set once here, in the main process; the workers inherit it.
ensureRunId();

export default defineConfig<FrameworkOptions>({
  testDir: './tests',
  outputDir: './test-results',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // No automatic retries. In a regulated setting a retry that passes hides a result;
  // flaky tests are triaged on purpose instead (see the triage-failure skill).
  retries: 0,
  workers: process.env.CI ? 2 : 4,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/html', open: 'never' }],
    ['json', { outputFile: 'reports/results.json' }],
    ['./src/reporting/evidence-reporter.ts'],
  ],
  use: {
    ...devices['Desktop Chrome'],
    trace: 'retain-on-failure',
    // Video stays off: the shop's animated widgets make video finalisation hang when
    // the browser context closes (T-003). Per-step screenshots and the trace cover it.
    video: 'off',
    // The evidence fixture takes its own screenshot after every step.
    screenshot: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
  },
  projects: [
    { name: 'prod', use: { baseURL: environments.prod.baseURL, target: environments.prod } },
    { name: 'bugs', use: { baseURL: environments.bugs.baseURL, target: environments.bugs } },
  ],
});
