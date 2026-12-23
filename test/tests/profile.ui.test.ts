import { expect, test } from "../fixtures.ts";

test("title", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Learn language" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Learn language" })).toHaveAttribute("href", "/");
});

test("shows user initials in header", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button", { name: "Profile menu" })).toHaveText("TU");
});

test("shows user name in popup", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Profile menu" }).click();
  await expect(page.getByText("Test User")).toBeVisible();
});
