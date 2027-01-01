// The banner for a photo of a grammar lesson that waits at an image collection.
import type { Locator, Page } from "@playwright/test";
import {
  edges,
  expectNoSidewaysScrolling,
  expectWithinScreenWidth,
  heightToWidth,
  hueOf,
  pictureColor,
} from "../app.ts";
import { createImageCollection, createPendingPhoto, pendingPhotos, sourceIds } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { browseButton, dropZone, picture } from "../page-images.ts";
import { addImageCollection } from "../pdf-sources.ts";
import {
  banner,
  createFromPhoto,
  createPhotoGrammarA1,
  discardPhoto,
  expectNoPhotoAt,
  howManyCards,
  lektion,
  page1Of,
  photo,
  photoError,
} from "../photo-grammar.ts";
import { phonePhoto, redPicture, sidewaysPhoto, yellowPicture } from "../pictures.ts";
import { nextPage, openActions, pageContent } from "../source-pages.ts";

const grammarA1 = page1Of("grammar-a1");
const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000);

/** Checks that `upper` ends before `lower` begins. */
async function expectAbove(upper: Locator, lower: Locator): Promise<void> {
  await expect(upper).toBeVisible();
  await expect(lower).toBeVisible();
  await expect.poll(async () => (await edges(upper)).bottom <= (await edges(lower)).top).toBe(true);
}

/** Lets requests to discard a photo fail until the returned function is called. */
async function failDiscarding(page: Page): Promise<() => Promise<void>> {
  const url = "**/api/pending-photo?*";
  await page.route(url, (route) =>
    route.request().method() === "DELETE"
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  return () => page.unroute(url);
}

test("shows the photo on every page", async ({ page }) => {
  await createPhotoGrammarA1({
    images: [{ fileName: "eins.png", data: redPicture.png }],
    photo: { fileName: "photo-grammar-lesson.png", data: yellowPicture.png },
  });

  await page.goto(grammarA1);

  await expect(picture(page, "eins.png")).toBeVisible();
  await expectAbove(banner(page), pageContent(page));
  await expect(
    banner(page).getByRole("heading", { level: 2, name: "Photo ready for grammar cards", exact: true }),
  ).toBeVisible();
  await expect(
    banner(page).getByText("A photo of a grammar lesson is waiting. Choose how many cards to generate.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(photo(page)).toBeVisible();
  expect(await pictureColor(photo(page))).toBe(yellowPicture.color);
  await expect(howManyCards(page)).toBeEnabled();
  await expect(banner(page).getByText("How many cards?", { exact: true })).toBeVisible();
  await expect(createFromPhoto(page)).toBeEnabled();
  await expect(createFromPhoto(page)).toHaveText("Create grammar cards");
  await expect(discardPhoto(page)).toBeEnabled();
  await expect(discardPhoto(page)).toHaveText("Discard photo");

  await nextPage(page).click();

  await expectAbove(banner(page), dropZone(page));
  await expect(photo(page)).toBeVisible();
});

test("a photo waits for 24 hours", async ({ page }) => {
  await createPhotoGrammarA1({ photo: { ...lektion, capturedAt: hoursAgo(23) } });
  await createImageCollection({ id: "grammar-a2", name: "Grammar A2", cardTypes: "GRAMMAR", images: [] });
  await createPendingPhoto({ sourceId: "grammar-a2", ...lektion, capturedAt: hoursAgo(25) });

  await page.goto(grammarA1);

  await expect(banner(page)).toBeVisible();

  await expectNoPhotoAt(page, "grammar-a2");
});

test("a deleted source takes its photo with it", async ({ page }) => {
  await createPhotoGrammarA1();

  const menu = await openActions(page, "Grammar A1");
  await menu.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect.poll(sourceIds).toEqual([]);
  await addImageCollection(page, { name: "Grammar A1", cardTypes: ["Grammar"], level: "A1 - Beginner" });

  await expectNoPhotoAt(page, "grammar-a1");
  expect(await pendingPhotos("grammar-a1")).toEqual([]);
});

test("shows a photo taken sideways upright", async ({ page }) => {
  await createPhotoGrammarA1({ photo: { fileName: "foto.jpg", data: await sidewaysPhoto(page) } });

  await page.goto(grammarA1);

  await expect.poll(() => heightToWidth(photo(page))).toBeCloseTo(1.5, 2);
  // Green above blue. A JPEG keeps colours only roughly.
  expect(Math.abs(hueOf(await pictureColor(photo(page), { x: 0.5, y: 0.25 })) - 120)).toBeLessThan(5);
  expect(Math.abs(hueOf(await pictureColor(photo(page), { x: 0.5, y: 0.75 })) - 240)).toBeLessThan(5);
});

test("fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createPhotoGrammarA1({ photo: { fileName: "foto.jpg", data: await phonePhoto(page) } });

  await page.goto(grammarA1);

  await expect.poll(() => heightToWidth(photo(page))).toBeCloseTo(4 / 3, 2);
  await expectWithinScreenWidth(page, [
    banner(page),
    photo(page),
    howManyCards(page),
    createFromPhoto(page),
    discardPhoto(page),
  ]);
  await expectNoSidewaysScrolling(page);
});

test("a failed discarding can be tried again", async ({ page }) => {
  await createPhotoGrammarA1();
  await page.goto(grammarA1);
  await expect(photo(page)).toBeVisible();
  const letDiscardingSucceed = await failDiscarding(page);

  await discardPhoto(page).click();

  await expect(photoError(page)).toHaveText("Service unavailable");
  await expect(photo(page)).toBeVisible();
  expect(await pendingPhotos("grammar-a1")).toHaveLength(1);

  await letDiscardingSucceed();
  await discardPhoto(page).click();

  await expect(banner(page)).toHaveCount(0);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);

  // The keyboard goes on at the page, not at the top.
  await page.keyboard.press("Tab");

  await expect(browseButton(page)).toBeFocused();
});
