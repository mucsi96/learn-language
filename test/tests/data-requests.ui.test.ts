import type { BrowserContext, Page } from "@playwright/test";
import { expect, test } from "../fixtures.ts";

// The Sources page's data request is the list of sources.
const sourcesRequest = "**/api/sources";

test("a failed request is reported", async ({ context, page }) => {
  await context.route(sourcesRequest, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto("/sources");

  await expect(notifications(page).getByRole("listitem")).toHaveText(
    /^An error occurred\.\s*Service unavailable$/,
  );
});

test("a rate-limited request is retried without an error", async ({ context, page }) => {
  const requests = await turnAwaySources(context, { times: 2, retryAfter: "1" });

  await page.goto("/sources");

  await expect(emptySourcesHeading(page)).toBeVisible();
  expect(requests).toHaveLength(3);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
});

test("retries are limited to six", async ({ context, page }) => {
  const requests = await turnAwaySources(context, { times: 7, retryAfter: "0" });

  await page.goto("/sources");

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\./);
  expect(requests).toHaveLength(7);
});

test("a past requested wait retries at once", async ({ context, page }) => {
  const requests = await turnAwaySources(context, {
    times: 1,
    retryAfter: "Wed, 21 Oct 2015 07:28:00 GMT",
  });

  await page.goto("/sources");

  await expect(emptySourcesHeading(page)).toBeVisible();
  expect(requests).toHaveLength(2);
  // Without a usable requested wait, the shortest backoff is half a second.
  expect(requests[1] - requests[0]).toBeLessThan(500);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
});

/**
 * Answers the sources request `times` times as too frequent, asking to wait
 * `retryAfter`, then lets the gateway stand-in answer. Returns when each
 * request arrived, in milliseconds.
 */
async function turnAwaySources(
  context: BrowserContext,
  { times, retryAfter }: { times: number; retryAfter: string },
): Promise<number[]> {
  const requests: number[] = [];
  await context.route(sourcesRequest, (route) => {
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

const emptySourcesHeading = (page: Page) =>
  page.getByRole("heading", { name: "No sources yet", exact: true });
