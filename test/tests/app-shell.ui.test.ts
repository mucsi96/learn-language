import { expect, test } from "../fixtures.ts";

test("shows the signed-in user the app shell with the product's title", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1, name: "Learn Language" })).toBeVisible();
  await expect(page.getByRole("banner").getByRole("link", { name: "Learn Language" })).toBeVisible();
  const profileMenu = page.getByRole("button", { name: "Profile menu" });
  await expect(profileMenu).toHaveText("TU");

  await profileMenu.click();
  await expect(page.getByRole("menu").getByText("Test User", { exact: true })).toBeVisible();
});
