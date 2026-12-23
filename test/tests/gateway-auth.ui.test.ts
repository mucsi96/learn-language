import { expect, test } from "../fixtures.ts";

test("Faro uses build-time configuration and the app origin", async ({ page }) => {
  const telemetry = page.waitForRequest(
    (request) => request.url().endsWith("/_telemetry/collect") && request.method() === "POST",
  );
  await page.goto("/");
  const request = await telemetry;
  expect(new URL(request.url()).origin).toBe(new URL(page.url()).origin);
  expect(request.postDataJSON().meta.app.name).toBe("learn-language-client");
  const environment = await (await page.request.get("/api/environment")).json();
  expect(environment).not.toHaveProperty("clientLogUrl");
  expect(environment).not.toHaveProperty("clientId");
});
