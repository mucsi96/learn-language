import type { Page } from "@playwright/test";
import { createBillingIssue } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { billingAlert, billingAlertHeadings, billingLink } from "../provider-billing.ts";

const billingRequest = "**/api/provider-billing-issues";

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
