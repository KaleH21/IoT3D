import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 90000,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    channel: process.env.IOTLAB_BROWSER || undefined,
    launchOptions: { args:['--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
    viewport: { width:1366, height:768 }
  },
  webServer: {
    command:'pnpm --filter @iotlab/web preview --host 127.0.0.1 --port 4173 --strictPort',
    url:'http://127.0.0.1:4173',
    reuseExistingServer: !process.env.CI
  }
})
