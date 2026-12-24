import type { Page } from "@playwright/test";
import { answerUserInfo } from "../auth.ts";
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

test("profile menu button shows the learner's initials", async ({ page }) => {
  await page.goto("/");

  await expect(profileMenuButton(page)).toHaveText("TU");
});

test("profile menu shows the learner's full name", async ({ page }) => {
  await page.goto("/");

  await profileMenuButton(page).click();

  await expect(page.getByRole("menu")).toHaveText("Test User");
});

test("initials of a longer, lower-case name", async ({ context, page }) => {
  await answerUserInfo(context, {
    email: "anna@example.com",
    additionalClaims: { name: " anna maria Schmidt " },
  });
  await page.goto("/");

  await expect(profileMenuButton(page)).toHaveText("AMS");
  await profileMenuButton(page).click();
  await expect(page.getByRole("menu")).toHaveText("anna maria Schmidt");
});

test("without a full name the user name, then the email address is shown", async ({
  context,
  page,
}) => {
  await answerUserInfo(context, { preferredUsername: "lena.k", email: "lena@example.com" });
  await page.goto("/");

  await profileMenuButton(page).click();
  await expect(page.getByRole("menu")).toHaveText("lena.k");
  await expect(profileMenuButton(page)).toHaveText("L");

  await answerUserInfo(context, { email: "lena@example.com" });
  await page.reload();

  await profileMenuButton(page).click();
  await expect(page.getByRole("menu")).toHaveText("lena@example.com");
  await expect(profileMenuButton(page)).toHaveText("L");
});

test("a blank full name shows no name and no initials", async ({ context, page }) => {
  await answerUserInfo(context, {
    preferredUsername: "lena.k",
    email: "lena@example.com",
    additionalClaims: { name: "   " },
  });
  const profileAnswered = page.waitForResponse("**/oauth2/userinfo");
  await page.goto("/");
  await profileAnswered;

  await expect(profileMenuButton(page)).toHaveText("");
  await profileMenuButton(page).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await expect(page.getByRole("menu")).toHaveText("");
});

function profileMenuButton(page: Page) {
  return page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true });
}
