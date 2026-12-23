import { defineConfig, devices } from "@playwright/test";
import { pod } from "./pod.ts";

const ci = Boolean(process.env.CI);

// The test code's dates are UTC, as on the legacy suite's CI runners: `pg`
// writes a Date into a `timestamp` column as the local wall time, which the
// server reads as UTC. The workers inherit this environment.
process.env.TZ = "UTC";

// `ui` tests only; `api` tests run in Vitest (vitest.config.ts).
export default defineConfig({
  testDir: "tests",
  testMatch: "*.ui.test.ts",
  // One pod, one database: tests run one at a time, and each test resets state.
  workers: 1,
  fullyParallel: false,
  retries: ci ? 2 : 0,
  forbidOnly: ci,
  reporter: ci ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: pod.baseUrl,
    // Fixed, so tests can compare the dates and times the app formats.
    locale: "en-GB",
    timezoneId: "Europe/Berlin",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    // Tests tagged @phone run again on a phone, at the narrowest width the specs support.
    {
      name: "phone",
      grep: /@phone/,
      use: { ...devices["Pixel 7"], viewport: { width: 375, height: 812 } },
    },
  ],
});
