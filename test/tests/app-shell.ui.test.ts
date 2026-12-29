import type { Page } from "@playwright/test";
import { answerUserInfo } from "../auth.ts";
import { createSource } from "../db.ts";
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
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true })).toBeVisible();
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

  await expect(menuGroups(page)).toHaveText(["Test User", menuEntries]);
});

test("initials of a longer, lower-case name", async ({ context, page }) => {
  await answerUserInfo(context, {
    email: "anna@example.com",
    additionalClaims: { name: " anna maria Schmidt " },
  });
  await page.goto("/");

  await expect(profileMenuButton(page)).toHaveText("AMS");
  await profileMenuButton(page).click();
  await expect(menuGroups(page)).toHaveText(["anna maria Schmidt", menuEntries]);
});

test("without a full name the user name, then the email address is shown", async ({
  context,
  page,
}) => {
  await answerUserInfo(context, { preferredUsername: "lena.k", email: "lena@example.com" });
  await page.goto("/");

  await profileMenuButton(page).click();
  await expect(menuGroups(page)).toHaveText(["lena.k", menuEntries]);
  await expect(profileMenuButton(page)).toHaveText("L");

  await answerUserInfo(context, { email: "lena@example.com" });
  await page.reload();

  await profileMenuButton(page).click();
  await expect(menuGroups(page)).toHaveText(["lena@example.com", menuEntries]);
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
  await expect(menuGroups(page)).toHaveText([menuEntries]);
});

test("removes stored sign-in entries and holds no sign-in in the browser", async ({ page }) => {
  await arrangeStoredEntries(page, {
    "oidc.user:learner": JSON.stringify({ access_token: "old-token" }),
    "oidc.state": "old-state",
    "unrelated-preference": "keep",
  });
  const requests = await recordRequests(page);

  await page.goto("/");

  await expect(homeHeading(page)).toBeVisible();
  await expect(profileMenuButton(page)).toHaveText("TU");
  expect(await storedEntriesOf(page)).toEqual({
    local: { "unrelated-preference": "keep" },
    session: { "unrelated-preference": "keep" },
  });

  await page.reload();

  await expect(homeHeading(page)).toBeVisible();
  await expect(profileMenuButton(page)).toHaveText("TU");

  // Every request stays on the app's own site, so none reached the sign-in provider.
  const appOrigin = new URL(page.url()).origin;
  const urls = requests.map((request) => request.url);
  expect(urls.filter((url) => !url.startsWith(`${appOrigin}/`))).toEqual([]);
  expect(urls).toContainEqual(expect.stringContaining("/oauth2/userinfo"));
  expect(requests.filter((request) => "authorization" in request.headers)).toEqual([]);
});

test("a nested page opens by its address and on reload without browser-held sign-in tokens", async ({
  page,
}) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await arrangeStoredEntries(page, {
    "oidc.user:learner": JSON.stringify({ access_token: "old-token" }),
    "oidc.state": "old-state",
    "unrelated-preference": "keep",
  });
  const requests = await recordRequests(page);

  await page.goto("/sources/ckad-import/json");

  await expect(sourceHeading(page)).toBeVisible();
  await expect(profileMenuButton(page)).toHaveText("TU");
  expect(await storedEntriesOf(page)).toEqual({
    local: { "unrelated-preference": "keep" },
    session: { "unrelated-preference": "keep" },
  });

  await page.reload();

  await expect(page).toHaveURL("/sources/ckad-import/json");
  await expect(sourceHeading(page)).toBeVisible();

  // Every request stays on the app's own site, so none reached the sign-in provider.
  const appOrigin = new URL(page.url()).origin;
  const urls = requests.map((request) => request.url);
  expect(urls.filter((url) => !url.startsWith(`${appOrigin}/`))).toEqual([]);
  expect(urls).toContainEqual(expect.stringContaining("/api/source?id=ckad-import"));
  expect(requests.filter((request) => "authorization" in request.headers)).toEqual([]);
});

function sourceHeading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "CKAD Import", exact: true });
}

/** Stores `entries` in local and session storage before the app first starts. */
async function arrangeStoredEntries(page: Page, entries: Record<string, string>) {
  // An empty page on the app's site, so the entries are stored before the app first starts.
  await page.route("**/arrange-storage", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>arrange</title>" }),
  );
  await page.goto("/arrange-storage");
  await page.evaluate((entries) => {
    for (const storage of [localStorage, sessionStorage]) {
      for (const [key, value] of Object.entries(entries)) storage.setItem(key, value);
    }
  }, entries);
}

/**
 * Each request's URL and the headers the page itself sent, taken before the
 * gateway stand-in adds its token.
 */
async function recordRequests(page: Page) {
  const requests: { url: string; headers: Record<string, string> }[] = [];
  await page.route("**/*", (route) => {
    const request = route.request();
    requests.push({ url: request.url(), headers: { ...request.headers() } });
    return route.fallback();
  });
  return requests;
}

function homeHeading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true });
}

/** Every entry of the page's local and session storage. */
function storedEntriesOf(page: Page) {
  return page.evaluate(() => ({ local: { ...localStorage }, session: { ...sessionStorage } }));
}

/** The profile menu's entries after the learner's name, as one text. */
const menuEntries = "SourcesReview cardsSettingsModel usage";

/** The profile menu's sections: the learner's name, when known, then the entries. */
function menuGroups(page: Page) {
  return page.getByRole("menu").getByRole("group");
}

function profileMenuButton(page: Page) {
  return page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true });
}
