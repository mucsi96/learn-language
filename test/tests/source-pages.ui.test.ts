import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import { createPdfSource, pdfSettings } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { textbook } from "../pdf-making.ts";

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const previousPage = (page: Page) => page.getByRole("link", { name: "Previous page", exact: true });
const pageField = (page: Page) => page.getByRole("spinbutton", { name: "Page", exact: true });
const nextPage = (page: Page) => page.getByRole("link", { name: "Next page", exact: true });
const viewAllCards = (page: Page) => page.getByRole("link", { name: "View all cards", exact: true });
const pageContent = (page: Page) => page.getByRole("region", { name: "Page content", exact: true });
const pageText = (page: Page, text: string) => pageContent(page).getByText(text, { exact: true });
const loadingPage = (page: Page) => page.getByRole("status", { name: "Loading page", exact: true });
const notifications = (page: Page) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Adds the PDF source "Goethe A1" with 29 pages, last visited at page 9. */
const createGoetheA1 = () =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), startPage: 9, lastVisitedPage: 9 });

/** How high `locator` is in proportion to its width. */
async function heightToWidth(locator: Locator): Promise<number> {
  const { top, bottom, width } = await edges(locator);
  return (bottom - top) / width;
}

/** Enters `number` in the field "Page" and confirms it with Enter. */
async function goToPage(page: Page, number: string): Promise<void> {
  await pageField(page).fill(number);
  await pageField(page).press("Enter");
}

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

test("a page opened by its address survives a reload", async ({ page }) => {
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/10");

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(pageField(page)).toHaveValue("10");

  await page.reload();

  await expect(pageText(page, "Seite 10")).toBeVisible();
});

test("a page without text is an empty page", async ({ page }) => {
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/29");

  await expect(pageContent(page)).toBeVisible();
  await expect(pageContent(page)).toHaveText("");
  expect(await heightToWidth(pageContent(page))).toBeCloseTo(842 / 595, 1);
  await expect(pageField(page)).toHaveValue("29");
  await expect(nextPage(page)).toBeDisabled();
  await expect(previousPage(page)).toBeEnabled();
});

test("the page and its controls fit a phone screen", async ({ page }) => {
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/9");
  const word = pageText(page, "die Abfahrt");
  const shareOfPage = async () => (await edges(word)).width / (await edges(pageContent(page))).width;
  await expect(word).toBeVisible();
  const shareOnDesktop = await shareOfPage();

  await page.setViewportSize({ width: 390, height: 844 });

  await expectNoSidewaysScrolling(page);
  await expectWithinScreenWidth(page, [
    previousPage(page),
    pageField(page),
    nextPage(page),
    viewAllCards(page),
    pageContent(page),
  ]);
  expect(await heightToWidth(pageContent(page))).toBeCloseTo(1.41, 1);
  // The text shrinks with the page.
  expect(await shareOfPage()).toBeCloseTo(shareOnDesktop, 2);
});

test("Previous page is disabled on page 1", async ({ page }) => {
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/1");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(previousPage(page)).toBeDisabled();
  await expect(nextPage(page)).toBeEnabled();
});

test("goes to a page by its number", async ({ page }) => {
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await goToPage(page, "11");

  await expect(pageText(page, "Seite 11")).toBeVisible();
  await expect(page).toHaveURL("/sources/goethe-a1/pages/11");

  // Leaving the field confirms the number too.
  await pageField(page).fill("12");
  await pageField(page).press("Tab");

  await expect(pageText(page, "Seite 12")).toBeVisible();
  await expect(page).toHaveURL("/sources/goethe-a1/pages/12");
});

test("numbers outside the PDF open its first or last page", async ({ page }) => {
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await goToPage(page, "500");

  await expect(pageField(page)).toHaveValue("29");
  await expect(nextPage(page)).toBeDisabled();

  await goToPage(page, "0");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(previousPage(page)).toBeDisabled();

  await goToPage(page, "9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  await goToPage(page, "");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
});

test("an address beyond the end shows the last page", async ({ page }) => {
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/999");

  await expect(pageField(page)).toHaveValue("29");
  await expect(nextPage(page)).toBeDisabled();
  await expect(page).toHaveTitle("29 / goethe-a1 | Learn language");
  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 29 });

  await previousPage(page).click();

  await expect(pageText(page, "Seite 28")).toBeVisible();
});

test("an address with page 0 shows page 1", async ({ page }) => {
  await createGoetheA1();

  await page.goto("/sources/goethe-a1/pages/0");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(previousPage(page)).toBeDisabled();
  await expect(page).toHaveTitle("1 / goethe-a1 | Learn language");
  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 1 });
});
