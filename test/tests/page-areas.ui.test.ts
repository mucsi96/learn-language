import type { Page } from "@playwright/test";
import { aiRequests } from "../ai.ts";
import { edges, expectWithinScreenWidth } from "../app.ts";
import { createImageCollection, createPdfSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  abfahrtExample,
  cancelSelection,
  confirmSelection,
  cornersAround,
  createGoetheA1,
  drag,
  dragAround,
  expectAround,
  openPage,
  openPage9,
  removeSelection,
  selectedArea,
  startDrag,
} from "../page-areas.ts";
import { createDialoge, createGrammatik } from "../page-sentences.ts";
import { pdfSaying } from "../pdf-making.ts";
import { largePicture } from "../pictures.ts";
import { cardTypeChoice, nextPage, pageContent, pageText, scrollDown, scrolledDown } from "../source-pages.ts";

const aber = "aber";
const absender = "der Absender";
const adresseExample = "Können Sie mir seine Adresse sagen?";

/** Where rectangles with a dashed outline are shown on the page. They are only for the eye, so no role finds them. */
const dashedRectangles = (page: Page) =>
  pageContent(page).evaluate((content) =>
    [...content.querySelectorAll("*")]
      .filter((element) => getComputedStyle(element).borderTopStyle === "dashed")
      .map((element) => element.getBoundingClientRect())
      .map(({ left, top, right, bottom }) => ({ left, top, right, bottom })),
  );

test("dragging selects an area", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  const { start, end } = await cornersAround(page, aber, abfahrtExample);

  await startDrag(page, start, end);

  await expect
    .poll(() => dashedRectangles(page))
    .toEqual([
      {
        left: expect.closeTo(start.x, 0),
        top: expect.closeTo(start.y, 0),
        right: expect.closeTo(end.x, 0),
        bottom: expect.closeTo(end.y, 0),
      },
    ]);
  await expect(selectedArea(page, 1)).toHaveCount(0);

  await page.mouse.up();

  await expect(selectedArea(page, 1)).toHaveText("1");
  await expectAround(selectedArea(page, 1), [pageText(page, aber), pageText(page, abfahrtExample)]);
  await expect(pageText(page, aber)).toBeVisible();
  await expect(pageText(page, abfahrtExample)).toBeVisible();
  expect(await dashedRectangles(page)).toEqual([]);
  // Nor did the drag select text, as it does elsewhere.
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe("");
  expect(await aiRequests()).toEqual([]);
});

test("dragging upwards selects the same area", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  const { start, end } = await cornersAround(page, aber, abfahrtExample);

  await drag(page, end, start);

  await expectAround(selectedArea(page, 1), [pageText(page, aber), pageText(page, abfahrtExample)]);
});

test("a drag from text and a flat one select nothing", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  const { start, end } = await cornersAround(page, aber, abfahrtExample);
  const word = await edges(pageText(page, aber));

  await drag(page, { x: (word.left + word.right) / 2, y: (word.top + word.bottom) / 2 }, end);

  await expect(selectedArea(page, 1)).toHaveCount(0);

  for (const height of [4, 5]) {
    await drag(page, start, { x: start.x + 100, y: start.y + height });

    await expect(selectedArea(page, 1)).toHaveCount(0);
    await expect(confirmSelection(page)).toHaveCount(0);
  }

  await drag(page, start, { x: start.x + 100, y: start.y + 6 });

  await expect(selectedArea(page, 1)).toBeVisible();
});

test("an overlapping area is not added", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, aber, abfahrtExample);
  await expect(selectedArea(page, 1)).toBeVisible();
  const before = await edges(selectedArea(page, 1));
  const word = await edges(pageText(page, aber));
  const example = await edges(pageText(page, "Ab morgen muss ich arbeiten."));
  const { end } = await cornersAround(page, adresseExample);

  await drag(page, { x: (word.right + example.left) / 2, y: word.bottom }, end);

  await expect(selectedArea(page, 2)).toHaveCount(0);
  expect(await edges(selectedArea(page, 1))).toEqual(before);
});

test("a drag released outside the page ends at its edge", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  const { start } = await cornersAround(page, aber);
  const control = await edges(nextPage(page));

  await drag(page, start, { x: start.x + 200, y: (control.top + control.bottom) / 2 });

  await expect(selectedArea(page, 1)).toBeVisible();
  const area = await edges(selectedArea(page, 1));
  const content = await edges(pageContent(page));
  // The page starts inside its own outline, which is one pixel wide.
  expect(area.top).toBeCloseTo(content.top + 1, 0);
  expect(area.bottom).toBeCloseTo(start.y, 0);
});

test("an area follows the size of the page", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, aber, abfahrtExample);
  await expect(selectedArea(page, 1)).toBeVisible();
  const before = await edges(selectedArea(page, 1));

  await page.setViewportSize({ width: 900, height: 900 });

  await expect.poll(async () => (await edges(selectedArea(page, 1))).width).toBeLessThan(before.width);
  await expectAround(selectedArea(page, 1), [pageText(page, aber), pageText(page, abfahrtExample)]);
});

test("selects several areas before confirming", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);

  await dragAround(page, aber, abfahrtExample);

  await expect(confirmSelection(page)).toContainText("1");
  await expect(cancelSelection(page)).toBeVisible();

  await dragAround(page, absender, adresseExample);

  await expectAround(selectedArea(page, 1), [pageText(page, aber), pageText(page, abfahrtExample)]);
  await expectAround(selectedArea(page, 2), [pageText(page, absender), pageText(page, adresseExample)]);
  await expect(confirmSelection(page)).toContainText("2");
  await expect(cancelSelection(page)).toBeVisible();
  expect(await aiRequests()).toEqual([]);
});

test("the buttons stay in view while scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, aber);
  await expect(selectedArea(page, 1)).toBeVisible();

  await scrollDown(page);

  await expect(confirmSelection(page)).toBeInViewport({ ratio: 1 });
  await expect(cancelSelection(page)).toBeInViewport({ ratio: 1 });
});

test("the buttons leave the end of the page readable on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 500 });
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, aber);
  await expectWithinScreenWidth(page, [cancelSelection(page), confirmSelection(page)]);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect
    .poll(async () => (await edges(cancelSelection(page))).top - (await edges(pageContent(page))).bottom)
    .toBeGreaterThan(0);
});

test("removing an area renumbers the others", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, aber);
  await dragAround(page, absender);
  await expect(selectedArea(page, 2)).toBeVisible();

  await removeSelection(page, 1).click();

  await expect(selectedArea(page, 2)).toHaveCount(0);
  await expect(selectedArea(page, 1)).toHaveText("1");
  await expectAround(selectedArea(page, 1), [pageText(page, absender)]);
  await expect(confirmSelection(page)).toContainText("1");

  await removeSelection(page, 1).click();

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);
});

test("cancelling removes the areas", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, aber, abfahrtExample);
  await expect(confirmSelection(page)).toBeVisible();

  await cancelSelection(page).click();

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);
  expect(await aiRequests()).toEqual([]);
});

test("a source for sentences offers selecting", async ({ page }) => {
  await createDialoge(pdfSaying(["Guten Tag!", "Wie geht es Ihnen?"]));
  await openPage(page, "/sources/dialoge/pages/1", "Dialoge");

  await dragAround(page, "Guten Tag!", "Wie geht es Ihnen?");

  await expectAround(selectedArea(page, 1), [pageText(page, "Guten Tag!"), pageText(page, "Wie geht es Ihnen?")]);
  await expect(confirmSelection(page)).toBeEnabled();
});

test("a source for grammar offers selecting", async ({ page }) => {
  await createGrammatik(pdfSaying(["Guten Tag!", "Wie geht es Ihnen?"]));
  await openPage(page, "/sources/grammatik/pages/1", "Grammatik");

  await dragAround(page, "Guten Tag!", "Wie geht es Ihnen?");

  await expectAround(selectedArea(page, 1), [pageText(page, "Guten Tag!"), pageText(page, "Wie geht es Ihnen?")]);
  await expect(confirmSelection(page)).toBeEnabled();
});

test("a source for simple cards offers no selecting", async ({ page }) => {
  await createPdfSource({
    id: "fragen",
    name: "Fragen",
    pdf: pdfSaying(["Guten Tag!", "Wie geht es Ihnen?"]),
    cardTypes: "SIMPLE",
    formatType: null,
  });
  await openPage(page, "/sources/fragen/pages/1", "Fragen");
  await expect(cardTypeChoice(page)).toHaveCount(0);

  await dragAround(page, "Guten Tag!", "Wie geht es Ihnen?");

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
});

test("an image collection offers no selecting", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    cardTypes: "VOCABULARY,GRAMMAR",
    images: [{ fileName: "eins.png", data: largePicture.png }],
  });
  await openPage(page, "/sources/arbeitsblatt/pages/1", "Arbeitsblatt");
  await expect(cardTypeChoice(page)).toHaveCount(0);
  const { left, top, right, bottom } = await edges(pageContent(page).getByRole("img", { name: "eins.png", exact: true }));
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };

  await drag(page, middle, { x: middle.x + 200, y: middle.y + 100 });

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
});

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 500 }, hasTouch: true });

  test("a finger scrolls the page", async ({ page }) => {
    await createGoetheA1();
    await openPage9(page);
    expect(await scrolledDown(page)).toBe(0);
    const devTools = await page.context().newCDPSession(page);
    // In the margin of the page.
    const x = (await edges(pageContent(page))).left + 10;
    const touch = (type: "touchStart" | "touchMove" | "touchEnd", y?: number) =>
      devTools.send("Input.dispatchTouchEvent", { type, touchPoints: y === undefined ? [] : [{ x, y }] });

    await touch("touchStart", 450);
    for (const y of [400, 350, 300, 250]) await touch("touchMove", y);
    await touch("touchEnd");

    // The browser takes the first pixels to tell a drag from a tap.
    await expect.poll(() => scrolledDown(page)).toBeGreaterThan(150);
    await expect(selectedArea(page, 1)).toHaveCount(0);
  });
});
