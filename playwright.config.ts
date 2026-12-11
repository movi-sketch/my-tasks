import { defineConfig, devices } from '@playwright/test'

// E2E по умолчанию идёт по опубликованному сайту. В CI (E2E_PREVIEW=1)
// Playwright сам поднимает `vite preview` над свежим dist/ с base=/my-tasks/.
const PREVIEW_BASE = 'http://127.0.0.1:4173/my-tasks/'
const usePreview = process.env.E2E_PREVIEW === '1'

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [['list']],
  use: {
    baseURL: usePreview ? PREVIEW_BASE : 'https://movi-sketch.github.io/my-tasks/',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'off',
  },
  webServer: usePreview
    ? {
        command: 'pnpm exec vite preview --host 127.0.0.1 --port 4173 --strictPort',
        url: PREVIEW_BASE,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
      }
    : undefined,
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
})
