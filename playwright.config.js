import { chromium, defineConfig, devices } from "@playwright/test";
import { chromiumFallback, devPort } from "./scripts/_browserEnv.mjs";

const isLiveMode = process.env.PLAYWRIGHT_MODE === "live";
const liveBaseUrl =
  process.env.PLAYWRIGHT_BASE_URL || "https://www.casedive.ca";
const port = devPort();
const devUrl = `http://localhost:${port}`;

const executablePath = chromiumFallback(chromium.executablePath());
if (executablePath) {
  console.warn(`Playwright's own Chromium isn't installed. Using ${executablePath}`);
}
const chromiumOptions = executablePath ? { launchOptions: { executablePath } } : {};

export default defineConfig({
  testDir: isLiveMode ? "./tests/live" : "./tests/e2e",
  fullyParallel: isLiveMode ? false : true,
  forbidOnly: !!process.env.CI,
  // Playwright uses half the cores by default. Nothing else runs on a CI
  // machine, so use them all there.
  workers: process.env.CI && !isLiveMode ? "100%" : undefined,
  retries: isLiveMode ? 1 : process.env.CI ? 2 : 0,
  reporter: [
    [
      "html",
      {
        outputFolder: isLiveMode
          ? "playwright-report-live"
          : "playwright-report",
        open: "never",
      },
    ],
  ],
  timeout: isLiveMode ? 90000 : undefined,
  use: {
    baseURL: isLiveMode ? liveBaseUrl : devUrl,
    actionTimeout: isLiveMode ? 10000 : undefined,
    navigationTimeout: isLiveMode ? 30000 : undefined,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], ...chromiumOptions } },
    { name: "Mobile Chrome", use: { ...devices["Pixel 5"], ...chromiumOptions } },
    { name: "Mobile Safari", use: { ...devices["iPhone 12"] } },
  ],
  webServer: isLiveMode
    ? undefined
    : {
        // Vite allows one dev server per project, and still counts one that was
        // stopped a moment ago. The port already keeps runs apart.
        command: `npm run dev -- --port ${port} --strictPort --bypass-lock`,
        url: devUrl,
        reuseExistingServer: true,
        timeout: 30000,
      },
});
