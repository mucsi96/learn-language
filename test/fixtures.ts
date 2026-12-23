// The `test` every `ui` test imports: each test starts from empty tables plus
// the legacy default sources and no stored images or audio, signed in, with client telemetry answered as
// the legacy suite does.
import { test as base } from "@playwright/test";
import { signIn } from "./auth.ts";
import { cleanupDbRecords } from "./db.ts";
import { cleanupStorage } from "./storage.ts";

export const test = base.extend<{ cleanupDbRecords: void }>({
  cleanupDbRecords: [
    async ({}, use) => {
      await cleanupDbRecords();
      cleanupStorage();
      await use();
    },
    { auto: true },
  ],
  context: async ({ context }, use) => {
    await signIn(context);
    // The gateway routes telemetry to the collector in production; the pod has none.
    await context.route("**/_telemetry/collect", (route) =>
      route.fulfill({ status: 202, body: "ok" }),
    );
    await use(context);
  },
});

export { expect } from "@playwright/test";
