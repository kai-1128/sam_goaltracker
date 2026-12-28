import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  reporter: "list",
  use: {
    baseURL: "http://localhost:3200",
    launchOptions: { executablePath: process.env.CHROME_PATH },
  },
  projects: [
    // iPhone size and touch. Chromium stands in for Safari's engine here.
    { name: "phone", use: { ...devices["iPhone 15"], browserName: "chromium" } },
    { name: "tablet", use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
  ],
  webServer: { command: "npx next start -p 3200", port: 3200, reuseExistingServer: true },
});
