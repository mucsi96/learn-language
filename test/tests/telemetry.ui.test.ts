import type { Response } from "@playwright/test";
import { expect, test } from "../fixtures.ts";

// What a telemetry address or a sign-in client identity would look like in an
// answer from the server.
const runTimeSettings = ["telemetry", "client_id", "clientId", "mock-api-client-id", "learn-language-e2e"];

test("usage telemetry goes to the app's own site", async ({ page }) => {
  const serverAnswers: Response[] = [];
  page.on("response", (response) => {
    const { pathname } = new URL(response.url());
    if (pathname.startsWith("/api/") || pathname.startsWith("/oauth2/")) {
      serverAnswers.push(response);
    }
  });
  const telemetry = page.waitForRequest(
    (request) => request.method() === "POST" && new URL(request.url()).pathname === "/api/telemetry",
  );

  await page.goto("/");

  const request = await telemetry;
  expect(new URL(request.url()).origin).toBe(new URL(page.url()).origin);
  expect(request.postDataJSON()).toEqual({ service: "learn-language-client", event: "pageView", path: "/" });
  expect((await request.response())?.status()).toBe(204);

  await expect(page.getByRole("button", { name: "Profile menu" })).toHaveText("TU");
  for (const response of serverAnswers) {
    const body = await response.text();
    for (const setting of runTimeSettings) {
      expect(body, `${response.url()} carries "${setting}"`).not.toContain(setting);
    }
  }
});
