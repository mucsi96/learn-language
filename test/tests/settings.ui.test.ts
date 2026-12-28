import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling } from "../app.ts";
import { expect, test } from "../fixtures.ts";

test("the profile menu leads to the Settings area", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();

  const entries = page.getByRole("menu").getByRole("menuitem");
  await expect(entries).toHaveText(["Sources", "Settings"]);
  const settingsEntry = page.getByRole("menu").getByRole("menuitem", { name: "Settings", exact: true });
  await expect(settingsEntry).toHaveAttribute("href", "/settings");

  await settingsEntry.click();

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(heading(page)).toBeVisible();
});

test("the settings navigation links to Learning Partners and survives a reload", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(learningPartnersLink(page)).toBeVisible();
  await expect(learningPartnersLink(page)).toHaveAttribute("aria-current", "page");

  await page.reload();

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(heading(page)).toBeVisible();
});

test("the Learning Partners link opens its own address", async ({ page }) => {
  await page.goto("/settings");

  await learningPartnersLink(page).click();

  await expect(page).toHaveURL("/settings/learning-partners");
  await expect(learningPartnersLink(page)).toHaveAttribute("aria-current", "page");
  await expect(heading(page)).toBeVisible();
});

test("the settings navigation links to Source Groups between Learning Partners and Daily Sessions", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page).getByRole("link")).toHaveText([
    "Learning Partners",
    "Source Groups",
    "Daily Sessions",
  ]);
  const sourceGroupsLink = settingsNavigation(page).getByRole("link", { name: "Source Groups", exact: true });

  await sourceGroupsLink.click();

  await expect(page.getByRole("heading", { level: 1, name: "Source Groups", exact: true })).toBeVisible();
  await expect(sourceGroupsLink).toHaveAttribute("aria-current", "page");
});

test("the Learning Partners page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/learning-partners");

  for (const element of [
    settingsNavigation(page),
    heading(page),
    page.getByRole("textbox", { name: "Partner name", exact: true }),
    page.getByRole("button", { name: "Add", exact: true }),
  ]) {
    await expect(element).toBeVisible();
    const box = (await element.boundingBox())!;
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  }
  await expectNoSidewaysScrolling(page);
});

function settingsNavigation(page: Page) {
  return page.getByRole("navigation", { name: "Settings navigation", exact: true });
}

function learningPartnersLink(page: Page) {
  return settingsNavigation(page).getByRole("link", { name: "Learning Partners", exact: true });
}

function heading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Learning Partners", exact: true });
}
