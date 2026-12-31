import type { Page } from "@playwright/test";
import { createPdfSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { textbook } from "../pdf-making.ts";

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const nextPage = (page: Page) => page.getByRole("link", { name: "Next page", exact: true });
const pageContent = (page: Page) => page.getByRole("region", { name: "Page content", exact: true });
const pageText = (page: Page, text: string) => pageContent(page).getByText(text, { exact: true });
const loadingPage = (page: Page) => page.getByRole("status", { name: "Loading page", exact: true });
const notifications = (page: Page) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Adds the PDF source "Goethe A1" with 29 pages, last visited at page 9. */
const createGoetheA1 = () =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), startPage: 9, lastVisitedPage: 9 });

/** Holds back the pages asked for from now on, until the returned function is called. */
async function holdBackPages(page: Page): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/source-page?*", async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

test("the tab title follows the page shown", async ({ page }) => {
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/9");

  await expect(heading(page, "Goethe A1")).toBeVisible();
  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expect(page).toHaveTitle("9 / goethe-a1 | Learn language");

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(page).toHaveTitle("10 / goethe-a1 | Learn language");
});

test("a page being loaded replaces the one before", async ({ page }) => {
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  const answer = await holdBackPages(page);

  await nextPage(page).click();

  await expect(loadingPage(page)).toBeVisible();
  await expect(page.getByText("Seite 9", { exact: true })).toHaveCount(0);

  answer();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(loadingPage(page)).toHaveCount(0);
});

test("a source that does not exist is reported", async ({ page }) => {
  await page.goto("/sources/no-such-source/pages/1");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(pageContent(page)).toHaveCount(0);
});
