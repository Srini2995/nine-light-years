import { defineConfig, devices } from "@playwright/test";

const base = process.env.BASE_URL ?? "http://localhost:3000";
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: base, trace: "retain-on-failure", channel: process.env.PW_CHANNEL,
    // No graphics card in CI, so the shaders run on the processor. Slow, but it is the same code.
    launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] },
  },
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"], channel: process.env.PW_CHANNEL } }],
  webServer: process.env.BASE_URL ? undefined : { command: "npm start", url: base, reuseExistingServer: true },
});
