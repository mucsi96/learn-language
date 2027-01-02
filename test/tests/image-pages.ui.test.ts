// The pages of image collections in the page viewer.
import type { Page } from "@playwright/test";
import {
  edges,
  expectNoSidewaysScrolling,
  expectWithinScreenWidth,
  heightToWidth,
  holdBack,
  hueOf,
  pictureColor,
} from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  addPageImage,
  createExampleImage,
  createImageCollection,
  createPdfSource,
  createSource,
  exampleImageIds,
  lastVisited,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  createArbeitsblatt,
  createMixedArbeitsblatt,
  createTwoPageArbeitsblatt,
  deleteImage,
  dropText,
  dropZone,
  picture,
} from "../page-images.ts";
import { pdfSaying } from "../pdf-making.ts";
import { createGrammarCollectionA1 } from "../photo-grammar.ts";
import { bluePicture, hugePicture, redAboveBlue, redPicture, sidewaysPhoto, yellowPicture } from "../pictures.ts";
import { restart } from "../pod.ts";
import {
  cardTypeChoice,
  documentChoice,
  goToPage,
  goToPagesOf,
  loadingPage,
  nextPage,
  openPages,
  pageContent,
  pageField,
  pageText,
  previousPage,
  viewAllCards,
} from "../source-pages.ts";

const page1 = "/sources/arbeitsblatt/pages/1";

/** The colours in the middle of the upper and of the lower half of a picture. */
const colorsOfHalves = (page: Page, fileName: string) =>
  Promise.all([0.25, 0.75].map((y) => pictureColor(picture(page, fileName), { x: 0.5, y })));

/** Checks that the page viewer has exactly these controls, in this order. */
async function expectControls(page: Page, names: string[]): Promise<void> {
  const main = page.getByRole("main");
  const controls = main
    .getByRole("link")
    .or(main.getByRole("spinbutton"))
    .or(main.getByRole("button"))
    .or(main.getByRole("combobox"));
  await expect(controls).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(controls.nth(index)).toBeVisible();
    await expect(controls.nth(index)).toHaveAccessibleName(name);
  }
}

test("Pages opens a page image with its controls", async ({ page }) => {
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });

  await openPages(page, "Arbeitsblatt");

  await expect(page.getByRole("heading", { level: 1, name: "Arbeitsblatt", exact: true })).toBeVisible();
  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(page).toHaveTitle("1 / arbeitsblatt | Learn language");
  // So neither "Document" nor "Add PDF document" is among them.
  await expectControls(page, ["Previous page", "Page", "Next page", "View all cards", "Delete image"]);
  await expect(viewAllCards(page)).toHaveText("Cards");
});

test("Card type comes first, also on an empty page", async ({ page }) => {
  await createMixedArbeitsblatt("VOCABULARY,SPEECH", { fileName: "eins.png", data: redPicture.png });

  await openPages(page, "Arbeitsblatt");

  await expect(picture(page, "eins.png")).toBeVisible();
  const shared = ["Card type", "Previous page", "Page", "Next page", "View all cards"];
  await expectControls(page, [...shared, "Delete image"]);

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expectControls(page, [...shared, "browse"]);
});

test("Capture photo comes last for grammar", async ({ page }) => {
  await createGrammarCollectionA1({ images: [{ fileName: "eins.png", data: redPicture.png }], lastVisitedPage: 1 });

  await openPages(page, "Grammar A1");

  await expect(picture(page, "eins.png")).toBeVisible();
  const shared = ["Previous page", "Page", "Next page", "View all cards"];
  await expectControls(page, [...shared, "Delete image", "Capture photo for grammar cards"]);

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expectControls(page, [...shared, "Capture photo for grammar cards", "browse"]);
});

test("a page without an image cannot be deleted", async ({ page }) => {
  await createArbeitsblatt();

  await openPages(page, "Arbeitsblatt");

  await expect(dropZone(page)).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(viewAllCards(page)).toBeVisible();
  await expect(deleteImage(page)).toHaveCount(0);
});

test("pages with and without an image fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createArbeitsblatt({ fileName: "eins.png", data: hugePicture().png });

  await page.goto(page1);

  await expectWithinScreenWidth(page, [
    picture(page, "eins.png"),
    previousPage(page),
    pageField(page),
    nextPage(page),
    viewAllCards(page),
    deleteImage(page),
  ]);
  await expectNoSidewaysScrolling(page);

  await nextPage(page).click();

  await expectWithinScreenWidth(page, [dropZone(page)]);
  await expectNoSidewaysScrolling(page);
});

test("the choice of a card type fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createMixedArbeitsblatt("VOCABULARY,SPEECH", { fileName: "eins.png", data: hugePicture().png });

  await page.goto(page1);

  await expect(picture(page, "eins.png")).toBeVisible();
  await expectWithinScreenWidth(page, [cardTypeChoice(page)]);
  await expectNoSidewaysScrolling(page);
});

test("shows the whole picture in its proportions", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await createArbeitsblatt({ fileName: "eins.png", data: redAboveBlue.png });

  await page.goto(page1);

  await expect(picture(page, "eins.png")).toBeVisible();
  expect(await heightToWidth(pageContent(page))).toBeCloseTo(1.5, 2);
  expect(await edges(picture(page, "eins.png"))).toEqual(await edges(pageContent(page)));
  expect(await colorsOfHalves(page, "eins.png")).toEqual([redAboveBlue.upper, redAboveBlue.lower]);
});

test("shows a photo taken sideways upright", async ({ page }) => {
  await createArbeitsblatt({ fileName: "foto.jpg", data: await sidewaysPhoto(page) });

  await page.goto(page1);

  await expect(picture(page, "foto.jpg")).toBeVisible();
  expect(await heightToWidth(pageContent(page))).toBeCloseTo(1.5, 2);
  // Green above blue. A JPEG keeps colours only roughly.
  const [upper, lower] = (await colorsOfHalves(page, "foto.jpg")).map(hueOf);
  expect(Math.abs(upper - 120)).toBeLessThan(5);
  expect(Math.abs(lower - 240)).toBeLessThan(5);
});

test("a picture being loaded replaces the one before", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await page.goto(page1);
  await expect(picture(page, "eins.png")).toBeVisible();
  const answerPage = await holdBack(page, "**/api/source-page?*");
  const answerPicture = await holdBack(page, "**/api/page-images/*");
  const expectOnlyLoading = async () => {
    await expect(loadingPage(page)).toBeVisible();
    await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
    await expect(dropZone(page)).toHaveCount(0);
  };

  await nextPage(page).click();

  await expectOnlyLoading();

  const askingForPicture = page.waitForRequest("**/api/page-images/*");
  answerPage();
  await askingForPicture;

  await expectOnlyLoading();

  answerPicture();

  await expect(picture(page, "zwei.png")).toBeVisible();
  expect(await pictureColor(picture(page, "zwei.png"))).toBe(bluePicture.color);
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(pageField(page)).toHaveValue("2");
  expect(await lastVisited("arbeitsblatt")).toEqual({ page: 2, fileName: null });
});

test("remembers the last visited page", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await openPages(page, "Arbeitsblatt");
  await expect(picture(page, "eins.png")).toBeVisible();
  await nextPage(page).click();
  await expect(picture(page, "zwei.png")).toBeVisible();

  await goToPagesOf(page, "Arbeitsblatt");

  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
});

test("an empty page shows the drop zone", async ({ page }) => {
  await createImageCollection({ id: "empty-image-source", name: "Empty Image Source", images: [] });

  await page.goto("/sources/empty-image-source/pages/1");

  await expect(dropText(page)).toBeVisible();
  await expect(dropZone(page).getByText("PNG, JPG, JPEG, GIF, WEBP", { exact: true })).toBeVisible();
  await expect(pageContent(page)).toHaveCount(0);
  await expect(loadingPage(page)).toHaveCount(0);
});

test("goes on to an empty page after the last image", async ({ page }) => {
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });
  await page.goto(page1);
  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(dropZone(page)).toHaveCount(0);
  await expect(previousPage(page)).toBeDisabled();
  await expect(nextPage(page)).toBeEnabled();

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
  await expect(previousPage(page)).toBeEnabled();
  await expect(nextPage(page)).toBeEnabled();

  await previousPage(page).click();

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
});

test("goes to any page by its number", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await page.goto(page1);
  await expect(picture(page, "eins.png")).toBeVisible();

  await goToPage(page, "7");

  await expect(dropZone(page)).toBeVisible();
  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/7");
  expect(await lastVisited("arbeitsblatt")).toEqual({ page: 7, fileName: null });

  await goToPage(page, "2");

  await expect(picture(page, "zwei.png")).toBeVisible();

  await goToPage(page, "0");

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
});

test("page images survive a start of the service", async ({ page }) => {
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "hund", word: "Hund" });
  await createExampleImage({ png: yellowPicture.png });

  await restart("server");

  // The start has removed the pictures that no card uses.
  expect(await exampleImageIds()).toEqual([]);
  await page.goto(page1);
  await expect(picture(page, "eins.png")).toBeVisible();
  expect(await pictureColor(picture(page, "eins.png"))).toBe(redPicture.color);
});

test("page images are no PDFs of their source", async ({ page }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", pdf: pdfSaying("der Apfel") });
  await addPageImage({ sourceId: "kursbuch", page: 1, fileName: "eins.png", data: redPicture.png });

  await page.goto("/sources/kursbuch/pages/1");

  await expect(page.getByRole("heading", { level: 1, name: "Kursbuch", exact: true })).toBeVisible();
  await expect(pageText(page, "der Apfel")).toBeVisible();
  await expect(documentChoice(page)).toHaveCount(0);
});
