// What the regular checks of the voices leave behind for learners: nothing but billing alerts.
import type { Page } from "@playwright/test";
import { acceptWork, failVoices, offerVoices, refuseWork } from "../ai.ts";
import { tableColumns } from "../app.ts";
import { billingIssues, createSource, rememberedCalls } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { expectNotReady, expectReady, waitForChecks } from "../health.ts";
import {
  billingAlert,
  billingAlertHeadings,
  billingRefusals,
  providerUnavailable,
  resolveButton,
} from "../provider-billing.ts";
import { testVoiceDe, testVoiceHu } from "../voices.ts";

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

test.beforeEach(() => {
  // The checks are 15 seconds apart.
  test.setTimeout(150_000);
});

test("the Sources page works while the service is not ready", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await failVoices();
  await expectNotReady({ voices: "failed", data: "working" });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(page.getByRole("table", { name: "Sources", exact: true }), ["Name"]))
    .toEqual([{ Name: "Goethe A1" }]);
  await expect(notifications(page)).toHaveCount(0);
});

test("checks of the voices are no AI calls", async () => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  expect(await rememberedCalls()).toEqual([]);

  await waitForChecks(2);

  await expectReady();
  expect(await rememberedCalls()).toEqual([]);
});

test("a check refused for billing reasons raises the alert until it is resolved", async ({ page }) => {
  await offerVoices([testVoiceDe, testVoiceHu]);
  expect(await billingIssues()).toEqual([]);
  await refuseWork("voices", billingRefusals.ElevenLabs.quota_exceeded);
  await expectRefusedCheck();

  await page.goto("/");

  const alert = billingAlert(page, "ElevenLabs");
  await expect(alert).toBeVisible();
  await expectNotReady({ voices: "failed", data: "working" });

  await acceptWork("voices");
  await expectReady();
  await page.reload();

  await expect(alert).toBeVisible();

  await resolveButton(alert).click();

  await expect(alert).toHaveCount(0);
  await waitForChecks(1);
  await expectNoAlertAfter(page, () => page.reload());
});

test("the alert comes back while checks are refused", async ({ page }) => {
  await refuseWork("voices", billingRefusals.ElevenLabs.quota_exceeded);
  await expectRefusedCheck();
  const [{ first: began }] = await billingIssues();
  await page.goto("/");
  const alert = billingAlert(page, "ElevenLabs");
  await expect(alert).toBeVisible();

  await resolveButton(alert).click();
  await expect(alert).toHaveCount(0);
  // Resolved trouble that comes back has a new beginning.
  await expect
    .poll(async () => (await billingIssues()).filter(({ first }) => first > began), { timeout: 30_000 })
    .toEqual([expect.objectContaining({ provider: "ELEVENLABS" })]);
  await page.reload();

  await expect(alert).toBeVisible();
});

test("a check that fails for another reason raises no alert", async ({ page }) => {
  await refuseWork("voices", providerUnavailable);
  await waitForChecks(1);
  await expectNotReady({ voices: "failed", data: "working" });

  await expectNoAlertAfter(page, () => page.goto("/"));

  expect(await billingIssues()).toEqual([]);
});

/** Waits until ElevenLabs has refused a check for billing reasons. */
async function expectRefusedCheck(): Promise<void> {
  await expect
    .poll(billingIssues, { timeout: 30_000 })
    .toEqual([expect.objectContaining({ provider: "ELEVENLABS" })]);
}

/** Loads the home page with `load` and checks that it shows no billing alert once the app knows of all trouble. */
async function expectNoAlertAfter(page: Page, load: () => Promise<unknown>): Promise<void> {
  const checked = page.waitForResponse("**/api/provider-billing-issues");
  await load();
  await (await checked).finished();
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true })).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
}
