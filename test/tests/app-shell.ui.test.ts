import { expect, test } from "../fixtures.ts";
import { expectNoSidewaysScrolling } from "../app.ts";
import { pod, whilePaused } from "../pod.ts";

test("a signed-in user sees the app shell with the app's title @phone", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Learn language");
  await expect(page.getByRole("banner").getByRole("link", { name: "Learn language" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language" })).toBeVisible();
  await expect(page.getByText("Select a source to start learning:", { exact: true })).toBeVisible();
  await expectNoSidewaysScrolling(page);

  await expect(page.getByRole("button", { name: "Profile menu" })).toHaveText("TU");
  await page.getByRole("button", { name: "Profile menu" }).click();
  await expect(page.getByRole("menu")).toContainText("Test User");
});

test("an unknown address keeps the shell", async ({ page }) => {
  await page.goto("/no-such-page");

  await expect(page.getByRole("link", { name: "Learn language" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Profile menu" })).toBeVisible();
  await expect(page.getByRole("main")).toBeEmpty();
  await expect(page.getByRole("heading", { name: "Welcome to Learn Language" })).toHaveCount(0);
  await expect(page.getByText("Page not found")).toHaveCount(0);

  await page.getByRole("link", { name: "Learn language" }).click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language" })).toBeVisible();
});

/** The server answers 503 once its database pool gives up waiting (5 s). */
const untilGivenUp = { timeout: 15_000 };

const sourcesFailure = () =>
  `An error occurred. Http failure response for ${new URL("/api/sources", pod.baseUrl).href}: 503 Service Unavailable`;

test("a failed API request shows the error notification", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources");

    await expect(page.getByText(sourcesFailure(), { exact: true })).toBeVisible(untilGivenUp);
    await expect(page.getByRole("button", { name: "Dismiss" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
  });
});

test("dismiss closes the error notification", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources");
    await expect(page.getByText(sourcesFailure(), { exact: true })).toBeVisible(untilGivenUp);

    await page.getByRole("button", { name: "Dismiss" }).click();

    await expect(page.getByText(/^An error occurred\./)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Dismiss" })).toHaveCount(0);
  });
});

test("the error notification closes on its own", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources");
    await expect(page.getByText(sourcesFailure(), { exact: true })).toBeVisible(untilGivenUp);
    const opened = Date.now();

    await page.waitForTimeout(Math.max(0, 3000 - (Date.now() - opened)));
    expect(await page.getByText(sourcesFailure(), { exact: true }).isVisible()).toBe(true);

    await expect(page.getByText(/^An error occurred\./)).toHaveCount(0, {
      timeout: 4000 + 1000 - (Date.now() - opened),
    });
  });
});

test("the error notification fits a phone @phone", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources");

    await expect(page.getByText(sourcesFailure(), { exact: true })).toBeVisible(untilGivenUp);
    await expect(page.getByText(sourcesFailure(), { exact: true })).toBeInViewport({ ratio: 1 });
    await expect(page.getByRole("button", { name: "Dismiss" })).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScrolling(page);
  });
});

test("a failed request is not sent again when the window regains focus", async ({ page }) => {
  let sourceRequests = 0;
  page.on("request", (request) => {
    if (request.method() === "GET" && new URL(request.url()).pathname === "/api/sources") sourceRequests += 1;
  });

  await whilePaused("db", async () => {
    await page.goto("/sources");
    await expect(page.getByText(sourcesFailure(), { exact: true })).toBeVisible(untilGivenUp);
    await expect(page.getByText(/^An error occurred\./)).toHaveCount(0, { timeout: 6000 });
  });
  expect(sourceRequests).toBe(1);

  // The window regains focus: the page becomes visible again and gets focus.
  // `visibilitychange` doesn't bubble, so it goes to the document and the window.
  await page.evaluate(() => {
    document.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("visibilitychange"));
    window.dispatchEvent(new Event("focus"));
  });

  // Give a refetch, if one were made, time to be sent.
  await page.waitForTimeout(1000);
  expect(sourceRequests).toBe(1);
  await expect(page.getByText(/^An error occurred\./)).toHaveCount(0);
});

test("successful requests show no notification", async ({ page }) => {
  await page.goto("/sources");

  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A2" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe B1" })).toBeVisible();
  await expect(page.getByText(/^An error occurred\./)).toHaveCount(0);
});
