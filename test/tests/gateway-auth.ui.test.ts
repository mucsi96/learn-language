import { getAccessToken } from "../auth.ts";
import { expect, test } from "../fixtures.ts";

test("Faro uses build-time configuration and the app origin", async ({ page }) => {
  const telemetry = page.waitForRequest(
    (request) => request.url().endsWith("/_telemetry/collect") && request.method() === "POST",
  );
  await page.goto("/");
  const request = await telemetry;
  expect(new URL(request.url()).origin).toBe(new URL(page.url()).origin);
  expect(request.postDataJSON().meta.app.name).toBe("learn-language-client");
  // Not in the legacy test; the spec fixes the version at 1.0.0 (stricter, not looser).
  expect(request.postDataJSON().meta.app.version).toBe("1.0.0");
  // `page.request` bypasses the gateway stand-in (`context.route`), and the
  // endpoint needs a token (design.md, deviation from legacy permitAll).
  const response = await page.request.get("/api/environment", {
    headers: { authorization: `Bearer ${await getAccessToken()}` },
  });
  // Not in the legacy test: makes sure the properties are checked on the real environment.
  expect(response.status()).toBe(200);
  const environment = await response.json();
  expect(environment).not.toHaveProperty("clientLogUrl");
  expect(environment).not.toHaveProperty("clientId");
});
