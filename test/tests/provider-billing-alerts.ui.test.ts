import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectPageFillsScreen, expectWithinScreenWidth } from "../app.ts";
import { signInAsReader } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createBillingIssue, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { billingAlert, billingAlertHeadings, billingLink, resolveButton } from "../provider-billing.ts";

const billingRequest = "**/api/provider-billing-issues";
const resolveRequest = "**/api/provider-billing-issues/*";

/** The line that says that the billing status could not be checked. */
const failedCheck = (page: Page) =>
  page.getByRole("status").filter({ hasText: /^Could not check AI billing status\.$/ });
const retryButton = (page: Page) => page.getByRole("button", { name: "Retry billing status", exact: true });

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

test.describe("in Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("tells what is wrong and when it was last reported", async ({ page }) => {
    await createBillingIssue({
      provider: "OPENAI",
      first: new Date("2026-03-04T08:00:00+01:00"),
      last: new Date("2026-03-05T14:30:00+01:00"),
    });

    await page.goto("/");

    const alert = billingAlert(page, "OpenAI");
    await expect(
      alert.getByRole("heading", { name: "OpenAI billing needs attention", exact: true }),
    ).toBeVisible();
    for (const text of [
      "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation.",
      "AI operations using OpenAI may fail until this is resolved.",
      "Last reported Mar 5, 2026, 2:30:00 PM. This alert stays visible across visits until marked resolved.",
    ]) {
      await expect(alert.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(billingLink(alert, "OpenAI")).toBeVisible();
    await expect(resolveButton(alert)).toBeVisible();
  });

  test("resolving an older occurrence keeps a newer one", async ({ page }) => {
    await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T14:30:00+01:00") });
    const alert = billingAlert(page, "OpenAI");
    await page.goto("/sources");
    await expect(alert).toContainText("Last reported Mar 5, 2026, 2:30:00 PM.");
    await holdBackChecks(page);
    await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T14:31:00+01:00") });

    await resolveButton(alert).click();

    await expect(alert).toContainText("Last reported Mar 5, 2026, 2:31:00 PM.");
    await page.unroute(billingRequest);
    await page.reload();
    await expect(alert).toContainText("Last reported Mar 5, 2026, 2:31:00 PM.");

    await resolveButton(alert).click();

    await expect(alert).toHaveCount(0);
    await reloadAndExpectNoAlert(page);
  });
});

test("links to the billing page of every provider", async ({ page }) => {
  await createBillingIssue({
    provider: "OPENAI",
    first: new Date("2026-03-05T08:00:00Z"),
    last: new Date("2026-03-05T12:00:00Z"),
  });
  await createBillingIssue({ provider: "ANTHROPIC", last: new Date("2026-03-05T09:00:00Z") });
  await createBillingIssue({ provider: "ELEVENLABS", last: new Date("2026-03-05T10:00:00Z") });

  await page.goto("/");

  // In the order in which the trouble of each began.
  await expect(billingAlertHeadings(page)).toHaveText([
    "OpenAI billing needs attention",
    "Anthropic billing needs attention",
    "ElevenLabs billing needs attention",
  ]);
  for (const [provider, url] of [
    ["OpenAI", "https://platform.openai.com/settings/organization/billing/"],
    ["Anthropic", "https://platform.claude.com/settings/billing"],
    ["ElevenLabs", "https://elevenlabs.io/app/subscription"],
  ] as const) {
    const link = billingLink(billingAlert(page, provider), provider);
    await expect(link).toHaveAttribute("href", url);
    await expect(link).toHaveAttribute("target", "_blank");
  }
});

test("trouble already resolved in another window is no failure", async ({ context, page: firstWindow }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  const secondWindow = await context.newPage();
  for (const window of [firstWindow, secondWindow]) {
    await window.goto("/");
    await expect(billingAlert(window, "OpenAI")).toBeVisible();
  }
  await holdBackChecks(secondWindow);
  await resolveButton(billingAlert(firstWindow, "OpenAI")).click();
  await expect(billingAlert(firstWindow, "OpenAI")).toHaveCount(0);

  await resolveButton(billingAlert(secondWindow, "OpenAI")).click();

  for (const window of [secondWindow, firstWindow]) {
    await expect(billingAlert(window, "OpenAI")).toHaveCount(0);
    await expect(notifications(window)).toHaveCount(0);
  }
});

test("a failed resolving can be tried again", async ({ page }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await createBillingIssue({ provider: "ANTHROPIC", last: new Date("2026-03-05T13:35:00Z") });
  let fail = () => {};
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route(resolveRequest, async (route) => {
    await failing;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await page.goto("/");
  const alert = billingAlert(page, "OpenAI");
  const failure = (scope: Page | Locator) =>
    scope.getByText("Could not mark this issue resolved. Please try again.", { exact: true });

  await resolveButton(alert).click();

  await expect(resolveButton(alert)).toBeDisabled();
  await expect(resolveButton(billingAlert(page, "Anthropic"))).toBeEnabled();
  fail();
  await expect(failure(alert)).toBeVisible();
  await expect(failure(page)).toHaveCount(1);
  await expect(resolveButton(alert)).toBeEnabled();
  await expect(billingAlert(page, "Anthropic")).toBeVisible();
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await page.unroute(resolveRequest);
  await resolveButton(alert).click();

  await expect(billingAlertHeadings(page)).toHaveText(["Anthropic billing needs attention"]);
});

test("a failed check can be tried again", async ({ page }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await failChecks(page);
  await page.clock.install();

  await page.goto("/sources");

  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
  await expect(failedCheck(page)).toBeVisible();
  await expect(retryButton(page)).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await stopRegularChecks(page);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.unroute(billingRequest);
  await page.route(billingRequest, async (route) => {
    await answering;
    await route.fallback();
  });
  const retried = page.waitForRequest(billingRequest);
  await retryButton(page).click();

  // The line stays until the check has succeeded.
  await retried;
  await page.clock.runFor(100);
  await expect(failedCheck(page)).toBeVisible();
  answer();
  await expectAlertAtOnce(page);
  await expect(failedCheck(page)).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);
});

test("alerts stay while checking fails", async ({ page }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await page.clock.install();
  await page.goto("/");
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  await expect(failedCheck(page)).toHaveCount(0);

  await failChecks(page);
  await page.clock.runFor(15_000);

  await expect(failedCheck(page)).toBeVisible();
  await expect(billingAlert(page, "OpenAI")).toBeVisible();

  await page.unroute(billingRequest);
  await page.clock.runFor(15_000);

  await expect(failedCheck(page)).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
});

test("a learner who may only read decks cannot resolve", async ({ context, page }) => {
  const occurrenceId = "0b9c1f6e-3d52-4c1a-9a57-6f0e2d8b4c31";
  await createBillingIssue({ provider: "OPENAI", occurrenceId, last: new Date("2026-03-05T13:30:00Z") });
  await signInAsReader(context);
  await page.goto("/");
  const alert = billingAlert(page, "OpenAI");
  await expect(billingLink(alert, "OpenAI")).toBeVisible();
  await expect(resolveButton(alert)).toHaveCount(0);

  // The page offers no way to ask for it, so the request is sent from the page itself.
  const status = await page.evaluate(
    async (path) => (await fetch(path, { method: "DELETE" })).status,
    `/api/provider-billing-issues/${occurrenceId}`,
  );

  expect(status).toBe(403);
  await page.reload();
  await expect(alert).toBeVisible();
});

test("alerts fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await createBillingIssue({ provider: "ELEVENLABS", last: new Date("2026-03-05T13:35:00Z") });

  await page.goto("/sources");

  for (const provider of ["OpenAI", "ElevenLabs"] as const) {
    const alert = billingAlert(page, provider);
    await expectWithinScreenWidth(page, [alert, billingLink(alert, provider), resolveButton(alert)]);
  }
  await expectNoSidewaysScrolling(page);
});

test("studying with alerts fits a phone screen", async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await createBillingIssue({ provider: "ELEVENLABS", last: new Date("2026-03-05T13:35:00Z") });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "lernen", word: "lernen", hungarian: "tanulni" });
  // The providers' own pages are not part of the test.
  await context.route(/^https:/, (route) => route.fulfill({ contentType: "text/html", body: "Billing" }));
  const flashcard = page.getByRole("region", { name: "Flashcard", exact: true });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await flashcard.getByRole("heading", { name: "tanulni", exact: true }).click();

  const word = flashcard.getByRole("heading", { name: "lernen", exact: true });
  await expect(word).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(2);
  for (const name of ["Profile menu", "Incorrect", "Correct"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
  await expect(flashcard).toBeInViewport({ ratio: 1 });
  // The alerts between the header and the card take at most a quarter of the screen.
  const header = await edges(page.getByRole("banner"));
  expect((await edges(page.getByRole("main"))).top - header.bottom).toBeLessThanOrEqual(844 / 4);
  await flashcard.hover();
  await page.mouse.wheel(0, 10_000);
  await expect(word).toBeInViewport({ ratio: 1 });
  await expectPageFillsScreen(page);

  for (const [provider, url] of [
    ["OpenAI", "https://platform.openai.com/settings/organization/billing/"],
    ["ElevenLabs", "https://elevenlabs.io/app/subscription"],
  ] as const) {
    const link = billingLink(billingAlert(page, provider), provider);
    await scrollAlertsTo(page, link);
    const opened = context.waitForEvent("page");
    await link.click();
    const billingPage = await opened;
    await expect(billingPage).toHaveURL(url);
    await billingPage.close();
    await scrollAlertsTo(page, resolveButton(billingAlert(page, provider)));
  }
  // From the last to the first, as the alerts are now scrolled to their end.
  for (const provider of ["ElevenLabs", "OpenAI"] as const) {
    const alert = billingAlert(page, provider);
    await scrollAlertsTo(page, resolveButton(alert));
    await resolveButton(alert).click();
    await expect(alert).toHaveCount(0);
  }
  await expectPageFillsScreen(page);
});

test("returning to the page shows new trouble at once", async ({ page }) => {
  await openHomeWithoutTrouble(page);
  await setInBackground(page, true);
  await stopRegularChecks(page);
  await createBillingIssue({ provider: "OPENAI", last: new Date() });

  await setInBackground(page, false);

  await expectAlertAtOnce(page);
});

test("being online again shows new trouble at once", async ({ context, page }) => {
  await openHomeWithoutTrouble(page);
  await context.setOffline(true);
  await stopRegularChecks(page);
  await createBillingIssue({ provider: "OPENAI", last: new Date() });

  await context.setOffline(false);

  await expectAlertAtOnce(page);
});

/** Scrolls down with the mouse over the alerts, right below the header, until all of `control` is in view. */
async function scrollAlertsTo(page: Page, control: Locator): Promise<void> {
  const { left, bottom } = await edges(page.getByRole("banner"));
  await page.mouse.move(left + 20, bottom + 20);
  await expect(async () => {
    await expect(control)
      .toBeInViewport({ ratio: 1, timeout: 200 })
      .catch(async (outOfView) => {
        await page.mouse.wheel(0, 40);
        throw outOfView;
      });
  }).toPass({ timeout: 10_000, intervals: [0] });
}

/** Leaves the page's checks for billing trouble unanswered from now on, so it does not notice what changes. */
async function holdBackChecks(page: Page): Promise<void> {
  await page.route(billingRequest, () => {});
}

/** Lets the page's checks for billing trouble fail from now on. */
async function failChecks(page: Page): Promise<void> {
  await page.route(billingRequest, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
}

/** Reloads the Sources page and checks that it shows no billing alert once the app knows of all trouble. */
async function reloadAndExpectNoAlert(page: Page): Promise<void> {
  const checked = page.waitForResponse(billingRequest);
  await page.reload();
  await (await checked).finished();
  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
}

/** Opens the home page on a clock the test controls, and waits until the app knows of no trouble. */
async function openHomeWithoutTrouble(page: Page): Promise<void> {
  await page.clock.install();
  const checked = page.waitForResponse(billingRequest);
  await page.goto("/");
  await (await checked).finished();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true })).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
}

/** Stops the page's clock, so that no regular check is due any more. */
async function stopRegularChecks(page: Page): Promise<void> {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

/**
 * Checks that the alert of OpenAI appears while the page's clock moves on by
 * only a few tenths of a second, which the app needs to show an answer.
 */
async function expectAlertAtOnce(page: Page): Promise<void> {
  await expect(async () => {
    await page.clock.runFor(100);
    await expect(billingAlert(page, "OpenAI")).toBeVisible({ timeout: 100 });
  }).toPass({ timeout: 5000 });
}

/**
 * Puts the page's tab in the background or back in front. Playwright keeps
 * every tab visible, so the page is told as the browser would tell it.
 */
async function setInBackground(page: Page, inBackground: boolean): Promise<void> {
  await page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  }, inBackground ? "hidden" : "visible");
}
