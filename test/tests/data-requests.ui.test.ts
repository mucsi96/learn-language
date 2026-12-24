import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../fixtures.ts";

// The home page's one data request is the learner's profile.
const profileRequest = "**/oauth2/userinfo";

test("a failed request is reported", async ({ context, page }) => {
  await context.route(profileRequest, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto("/");

  await expect(notifications(page).getByRole("listitem")).toHaveText(
    /^An error occurred\.\s*Service unavailable$/,
  );
});

test("a rate-limited request is retried without an error", async ({ context, page }) => {
  const requests = await turnAwayProfile(context, { times: 2, retryAfter: "1" });

  await page.goto("/");

  await expect(profileMenuButton(page)).toHaveText("TU");
  expect(requests).toHaveLength(3);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
});

test("retries are limited to six", async ({ context, page }) => {
  const requests = await turnAwayProfile(context, { times: 7, retryAfter: "0" });

  await page.goto("/");

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\./);
  expect(requests).toHaveLength(7);
});

test("a past requested wait retries at once", async ({ context, page }) => {
  const requests = await turnAwayProfile(context, {
    times: 1,
    retryAfter: "Wed, 21 Oct 2015 07:28:00 GMT",
  });

  await page.goto("/");

  await expect(profileMenuButton(page)).toHaveText("TU");
  expect(requests).toHaveLength(2);
  // Without a usable requested wait, the shortest backoff is half a second.
  expect(requests[1] - requests[0]).toBeLessThan(500);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
});

/**
 * Answers the profile request `times` times as too frequent, asking to wait
 * `retryAfter`, then lets the gateway stand-in answer. Returns when each
 * request arrived, in milliseconds.
 */
async function turnAwayProfile(
  context: BrowserContext,
  { times, retryAfter }: { times: number; retryAfter: string },
): Promise<number[]> {
  const requests: number[] = [];
  await context.route(profileRequest, (route) => {
    requests.push(Date.now());
    if (requests.length > times) {
      return route.fallback();
    }
    return route.fulfill({
      status: 429,
      headers: { "Retry-After": retryAfter },
      json: { error: "Too many requests" },
    });
  });
  return requests;
}

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });

const profileMenuButton = (page: Page) => page.getByRole("button", { name: "Profile menu" });
