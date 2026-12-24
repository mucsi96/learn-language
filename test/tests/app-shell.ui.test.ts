import { expect, test } from "../fixtures.ts";

test("header links to the home page", async ({ page }) => {
  await page.goto("/");

  const homeLink = page.getByRole("banner").getByRole("link", {
    name: "Learn language",
    exact: true,
  });
  await expect(homeLink).toBeVisible();
  await expect(homeLink).toHaveAttribute("href", "/");

  await homeLink.click();
  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: "Learn Language", exact: true })).toBeVisible();
});

test("home page title", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Learn language");
});
