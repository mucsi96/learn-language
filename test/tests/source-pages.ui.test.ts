import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectWithinScreenWidth, goWithinApp } from "../app.ts";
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

/** Loads the Sources page and opens the actions menu of the source named `name`. */
async function openActions(page: Page, name: string): Promise<Locator> {
  await page.goto("/sources");
  return openActionsMenu(page, name);
}

/** Opens the actions menu of the source named `name` on the Sources page shown. */
async function openActionsMenu(page: Page, name: string): Promise<Locator> {
  await page.getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  return page.getByRole("menu");
}

/** Loads the Sources page and chooses "Pages" in the actions menu of the source named `name`. */
async function openPages(page: Page, name: string): Promise<void> {
  await choosePages(await openActions(page, name));
}

const choosePages = (menu: Locator) => menu.getByRole("menuitem", { name: "Pages", exact: true }).click();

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

/** How far down the window is scrolled, in pixels. */
const scrolledDown = (page: Page) => page.evaluate(() => window.scrollY);

/** Scrolls down by 400 pixels, as with the mouse wheel. */
async function scrollDown(page: Page): Promise<void> {
  await page.mouse.wheel(0, 400);
  await expect.poll(() => scrolledDown(page)).toBe(400);
}

/** Follows `link` with the keyboard after scrolling down by 400 pixels, which may leave it out of view. */
async function scrollDownAndFollow(page: Page, link: Locator): Promise<void> {
  await link.focus();
  await scrollDown(page);
  // Pressed on the page: pressing it on the link would scroll back to it.
  await page.keyboard.press("Enter");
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

test("Pages opens the last visited page with its controls", async ({ page }) => {
  await createGoetheA1();

  const menu = await openActions(page, "Goethe A1");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Pages", "Edit", "Delete"]);

  await choosePages(menu);

  await expect(page).toHaveURL("/sources/goethe-a1/pages/9");
  await expect(heading(page, "Goethe A1")).toBeVisible();
  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expect(pageField(page)).toHaveValue("9");
  const main = page.getByRole("main");
  const controls = main.getByRole("link").or(main.getByRole("spinbutton"));
  await expect(controls).toHaveCount(4);
  for (const [index, name] of ["Previous page", "Page", "Next page", "View all cards"].entries()) {
    await expect(controls.nth(index)).toBeVisible();
    await expect(controls.nth(index)).toHaveAccessibleName(name);
  }
});

test("a source that was never opened starts at its start page", async ({ page }) => {
  await createPdfSource({ id: "goethe-b1", name: "Goethe B1", pdf: textbook(104), startPage: 16 });

  await openPages(page, "Goethe B1");

  await expect(pageText(page, "Seite 16")).toBeVisible();
  await expect(pageField(page)).toHaveValue("16");
});

test("View all cards opens the source's cards", async ({ page }) => {
  await createGoetheA1();
  await openPages(page, "Goethe A1");
  await expect(viewAllCards(page)).toHaveText("Cards");

  await viewAllCards(page).click();

  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expect(page).toHaveTitle("Cards | Learn language");
  await expect(heading(page, "Cards")).toBeVisible();
});

test("shows each piece of text where it is printed", async ({ page }) => {
  await createGoetheA1();

  await openPages(page, "Goethe A1");

  const word = pageText(page, "die Abfahrt");
  const example = pageText(page, "Vor der Abfahrt rufe ich an.");
  const footer = pageText(page, "Seite 9");
  await expect(word).toBeVisible();
  await expect(example).toBeVisible();
  await expect(footer).toBeVisible();
  const [wordAt, exampleAt, footerAt] = await Promise.all([word, example, footer].map(edges));
  expect(exampleAt.left).toBeGreaterThan(wordAt.right);
  expect(exampleAt.top).toBeCloseTo(wordAt.top, 0);
  expect(footerAt.top).toBeGreaterThan(Math.max(wordAt.bottom, exampleAt.bottom));
});

test("turns to the previous page", async ({ page }) => {
  await createGoetheA1();
  await openPages(page, "Goethe A1");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await previousPage(page).click();

  await expect(pageText(page, "Seite 8")).toBeVisible();
  await expect(pageField(page)).toHaveValue("8");
});

test("remembers the last visited page", async ({ page }) => {
  await createGoetheA1();
  await openPages(page, "Goethe A1");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(pageField(page)).toHaveValue("10");

  await nextPage(page).click();

  await expect(pageText(page, "Seite 11")).toBeVisible();

  await openPages(page, "Goethe A1");

  await expect(pageText(page, "Seite 11")).toBeVisible();
});

test("sources remember their pages separately", async ({ page }) => {
  await createGoetheA1();
  await createPdfSource({ id: "goethe-a2", name: "Goethe A2", pdf: textbook(29), lastVisitedPage: 8 });
  await page.goto("/sources/goethe-a1/pages/11");
  await expect(pageText(page, "Seite 11")).toBeVisible();

  await openPages(page, "Goethe A2");

  await expect(pageText(page, "Seite 8")).toBeVisible();
  await expect(pageField(page)).toHaveValue("8");
});

test("a file that is not a readable PDF is reported", async ({ page }) => {
  await createPdfSource({
    id: "test-source",
    name: "Test Source",
    fileName: "test-file.pdf",
    pdf: Buffer.from("PDF content"),
  });

  await openPages(page, "Test Source");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(page).toHaveURL("/sources/test-source/pages/1");
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(pageContent(page)).toHaveCount(0);
  expect(await pdfSettings("test-source")).toMatchObject({ lastVisitedPage: null });
});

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

  await scrollDown(page);
  await page.reload();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  expect(await scrolledDown(page)).toBe(0);
});

test("turning the page keeps the scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await scrollDownAndFollow(page, nextPage(page));

  await expect(pageText(page, "Seite 10")).toBeVisible();
  expect(await scrolledDown(page)).toBe(400);
});

test("coming back from the cards keeps the scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await createGoetheA1();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await scrollDownAndFollow(page, viewAllCards(page));
  await expect(heading(page, "Cards")).toBeVisible();
  await page.goBack();

  await expect(pageText(page, "Seite 9")).toBeVisible();
  expect(await scrolledDown(page)).toBe(400);

  // Going back, the browser may scroll by itself; a page opened from the menu it leaves at the top.
  await goWithinApp(page, "/sources");
  await choosePages(await openActionsMenu(page, "Goethe A1"));

  await expect(pageText(page, "Seite 9")).toBeVisible();
  expect(await scrolledDown(page)).toBe(400);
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
