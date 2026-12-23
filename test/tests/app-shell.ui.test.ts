import { expect, test } from "../fixtures.ts";
import { expectNoSidewaysScrolling } from "../app.ts";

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
