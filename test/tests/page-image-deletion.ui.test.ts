// What "Delete image" does to the areas on the picture, and areas on a picture that was deleted elsewhere.
import type { Page } from "@playwright/test";
import { createVocabularyCard } from "../cards.ts";
import { cardIds, createImageCollection, enableForEveryTask, rememberArea, rememberedAreas, rememberedCalls } from "../db.ts";
import { sol } from "../duplicates.ts";
import { expect, test } from "../fixtures.ts";
import {
  confirmSelection,
  createButton,
  extractedRegions,
  findTranslated,
  openPage,
  selectedArea,
} from "../page-areas.ts";
import { confirmOnPicture, dragOnPicture, expectAreaAt, openArbeitsblatt, quarterToHalf } from "../page-image-areas.ts";
import {
  createArbeitsblatt,
  createTwoPageArbeitsblatt,
  deleteImage,
  dropZone,
  failNextChange,
  picture,
  pickImage,
} from "../page-images.ts";
import { bluePicture, greenPicture, redPicture } from "../pictures.ts";
import { cardTypeChoice, nextPage, previousPage } from "../source-pages.ts";

const eins = { fileName: "eins.png", data: redPicture.png };
const zwei = { fileName: "zwei.png", data: bluePicture.png };
const besser = { fileName: "besser.png", data: greenPicture.png };

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Makes the product remember the area `quarterToHalf` of a page image of "Arbeitsblatt". */
const rememberOn = (fileName: string, page: number) =>
  rememberArea({ sourceId: "arbeitsblatt", fileName, page, edges: quarterToHalf });

/** Goes on to page 2 of "Arbeitsblatt" with its picture "zwei.png". */
async function goToZwei(page: Page): Promise<void> {
  await nextPage(page).click();
  await expect(picture(page, "zwei.png")).toBeVisible();
}

/** Goes back to page 1 of "Arbeitsblatt" with its picture "eins.png". */
async function goBackToEins(page: Page): Promise<void> {
  await previousPage(page).click();
  await expect(picture(page, "eins.png")).toBeVisible();
}

test.beforeEach(() => enableForEveryTask(sol));

test("a new picture on the same page has no areas", async ({ page }) => {
  await createTwoPageArbeitsblatt(2);
  await rememberOn("eins.png", 1);
  await rememberOn("zwei.png", 2);
  await createVocabularyCard({
    sourceId: "arbeitsblatt",
    id: "lied-dal",
    word: "das Lied",
    hungarian: "dal",
    sourcePageNumber: 2,
  });
  await openPage(page, "/sources/arbeitsblatt/pages/2", "Arbeitsblatt");
  await expect(extractedRegions(page)).toHaveCount(1);

  await deleteImage(page).click();
  await pickImage(page, besser);

  await expect(picture(page, "besser.png")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
  expect(await rememberedAreas("arbeitsblatt")).toEqual([{ fileName: "eins.png", page: 1, edges: quarterToHalf }]);

  await page.reload();

  await expect(picture(page, "besser.png")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await goBackToEins(page);

  await expect(extractedRegions(page)).toHaveCount(1);
  expect(await cardIds("arbeitsblatt")).toEqual(["lied-dal"]);
});

test("selected areas on other pages are numbered again", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await openArbeitsblatt(page);
  await dragOnPicture(page);
  await expect(selectedArea(page, 1)).toBeVisible();
  await goToZwei(page);
  await dragOnPicture(page);
  await expect(selectedArea(page, 2)).toBeVisible();
  await goBackToEins(page);

  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(confirmSelection(page)).toContainText("1");

  await goToZwei(page);

  await expectAreaAt(page, selectedArea(page, 1));
  await expect(selectedArea(page, 2)).toHaveCount(0);
});

test("words found only on the deleted picture are gone", async ({ page }) => {
  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    cardTypes: "VOCABULARY,SPEECH",
    images: [eins, zwei],
  });
  await openArbeitsblatt(page);
  await cardTypeChoice(page).selectOption("Vocabulary");
  await findTranslated({ hören: "hallani" });
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await goToZwei(page);
  await findTranslated({ "das Lied": "dal" });
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 2 Cards");

  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await goBackToEins(page);
  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(createButton(page)).toHaveCount(0);
  await expect(cardTypeChoice(page).getByRole("option", { selected: true })).toHaveText("Vocabulary");
  await expect(cardTypeChoice(page)).toBeEnabled();
});

test("words also found on another picture stay", async ({ page }) => {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await createTwoPageArbeitsblatt(1);
  await openArbeitsblatt(page);
  await dragOnPicture(page);
  await expect(selectedArea(page, 1)).toBeVisible();
  await goToZwei(page);
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 2 Cards");

  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(createButton(page)).toHaveText("Create 2 Cards");

  await goBackToEins(page);

  await expect(extractedRegions(page)).toHaveCount(1);
});

test("a failed deletion keeps all areas", async ({ page }) => {
  await createArbeitsblatt(eins);
  await rememberOn("eins.png", 1);
  await openArbeitsblatt(page);
  await dragOnPicture(page, { left: 0.6, top: 0.25, right: 0.8, bottom: 0.5 });
  await expect(selectedArea(page, 1)).toBeVisible();
  await failNextChange(page);

  await deleteImage(page).click();

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(selectedArea(page, 1)).toBeVisible();

  await page.reload();

  await expect(extractedRegions(page)).toHaveCount(1);
});

test("an area is never read from another picture", async ({ page, context }) => {
  await findTranslated({ hören: "hallani" });
  await createArbeitsblatt(eins);
  await openArbeitsblatt(page);
  await dragOnPicture(page);
  await expect(selectedArea(page, 1)).toBeVisible();
  const otherTab = await context.newPage();
  await openArbeitsblatt(otherTab);
  await deleteImage(otherTab).click();
  await pickImage(otherTab, besser);
  await expect(picture(otherTab, "besser.png")).toBeVisible();

  await confirmSelection(page).click();

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
  expect(await rememberedCalls()).toEqual([]);

  await page.reload();

  await expect(picture(page, "besser.png")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
});
