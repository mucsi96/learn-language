import { expect, test } from "../fixtures.ts";

test("displays welcome message", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome to Learn Language", exact: true })).toBeVisible();
});
