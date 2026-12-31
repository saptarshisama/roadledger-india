import { defineConfig } from '@playwright/test'
const port = Number(process.env.TEST_PORT || 4273)
const local = process.platform === 'win32' && !process.env.CI
const projects = [
  { name: 'chromium', use: { browserName: 'chromium', channel: local ? 'chrome' : undefined } },
  { name: 'firefox', use: { browserName: 'firefox' } },
  ...(local ? [{ name: 'edge', use: { browserName: 'chromium', channel: 'msedge' } }] : []),
]
export default defineConfig({
  testDir: 'tests/browser',
  projects,
  workers: 2,
  timeout: 60000,
  expect: { timeout: 7000 },
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:' + port,
    viewport: { width: 1366, height: 768 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'node --experimental-sqlite server/index.mjs',
    env: { HOST: '127.0.0.1', PORT: String(port) },
    url: 'http://127.0.0.1:' + port + '/api/health',
    reuseExistingServer: false,
  },
})
