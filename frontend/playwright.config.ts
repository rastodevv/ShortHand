import { defineConfig, devices } from '@playwright/test'

// Browser tests run against demo mode: real event shapes, no account, no AI cost.
// They use the Chrome already installed, so no browser download is needed.
export default defineConfig({
  testDir: 'e2e',
  timeout: 45_000,
  workers: '75%',
  expect: { timeout: 10_000 },
  use: { baseURL: 'http://localhost:5174', channel: 'chrome' },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'phone', use: { ...devices['Pixel 7'], channel: 'chrome' } },
  ],
  webServer: {
    // --bypass-lock: a second dev server on its own port, so tests run while you work on 5173
    command: 'npx vite --mode demo --port 5174 --strictPort --bypass-lock',
    env: { VITE_DEMO_FAST: '1' },
    url: 'http://localhost:5174',
    reuseExistingServer: false,
  },
})
