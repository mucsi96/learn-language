import { expect, test } from "../fixtures.ts";

test("home page title", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Learn language");
});

test("sources page title", async ({ page }) => {
  await page.goto("/sources");
  await expect(page).toHaveTitle("Sources | Learn language");
});
