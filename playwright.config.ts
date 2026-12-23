import { defineConfig } from '@playwright/test'
const isolated=process.env.IOTLAB_ISOLATED==='1'
const baseURL=isolated?'http://localhost:5190':'http://127.0.0.1:4173'
export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  timeout: 90000,
  use: {
    baseURL,
    channel: process.env.IOTLAB_BROWSER || undefined,
    launchOptions: { args:['--enable-unsafe-swiftshader'] },
    trace: 'retain-on-failure',
    viewport: { width:1366, height:768 }
  },
  webServer: {
    command:isolated?'pnpm isolated':'pnpm --filter @iotlab/web preview --host 127.0.0.1 --port 4173 --strictPort',
    url:baseURL,
    reuseExistingServer: !process.env.CI
  }
})
