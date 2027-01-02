// Finding words in areas of page images: what the models get, and what the page then offers.
import type { Page } from "@playwright/test";
import { findWords, refuseWork, wordRequests } from "../ai.ts";
import { hueOf } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createKnownWords, enableForEveryTask } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  confirmSelection,
  createButton,
  extractedRegions,
  findTranslated,
  loadingRegions,
  selectedArea,
} from "../page-areas.ts";
import { confirmOnPicture, dragOnPicture, expectAreaAt, openArbeitsblatt } from "../page-image-areas.ts";
import { createArbeitsblatt, dropZone, picture, pickImage } from "../page-images.ts";
import {
  bluePicture,
  encodedAs,
  greenGif,
  greenPicture,
  hugeRedAboveBlue,
  red,
  redPicture,
  requestPicture,
  sidewaysPhoto,
} from "../pictures.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { nextPage, pageContent, previousPage } from "../source-pages.ts";

const model = "gpt-5.6-sol";
const eins = { fileName: "eins.png", data: redPicture.png };

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** The corners of a picture, in shares of its width and height: upper left, upper right, lower left and lower right. */
const corners = [
  { x: 0, y: 0 },
  { x: 1, y: 0 },
  { x: 0, y: 1 },
  { x: 1, y: 1 },
];

/** The size and the colours in the corners of each picture sent with the only question for words that was asked. */
async function askedPictures(page: Page) {
  await expect.poll(async () => (await wordRequests()).length).toBe(1);
  const [request] = await wordRequests();
  expect(request.model).toBe(model);
  return Promise.all(request.pictures.map((sent) => requestPicture(page, sent, corners)));
}

/** Checks that `colors` are about the colour `expected`, as a JPEG keeps colours only roughly. */
function expectHue(colors: string[], expected: string): void {
  for (const color of colors) expect(Math.abs(hueOf(color) - hueOf(expected))).toBeLessThan(5);
}

/** Adds to "Arbeitsblatt" the card horen-hallani for "hören". */
const createHoeren = () =>
  createVocabularyCard({ sourceId: "arbeitsblatt", id: "horen-hallani", word: "hören", hungarian: "hallani" });

test.beforeEach(() => enableForEveryTask(model));

test("a failure leaves the picture without areas", async ({ page }) => {
  await refuseWork(model, openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
  await createArbeitsblatt(eins);
  await openArbeitsblatt(page);

  await confirmOnPicture(page);

  await expect(notifications(page)).toHaveText(
    /^An error occurred\.\s*Primary model gpt-5\.6-sol failed and no other models succeeded/,
  );
  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
});

test("areas of two page images are one request", async ({ page }) => {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await createArbeitsblatt(
    { fileName: "rot.png", data: redPicture.png },
    { fileName: "blau.png", data: bluePicture.png },
  );
  await openArbeitsblatt(page);
  await nextPage(page).click();
  await expect(picture(page, "blau.png")).toBeVisible();
  await dragOnPicture(page);
  await expect(selectedArea(page, 1)).toBeVisible();
  await previousPage(page).click();
  await expect(picture(page, "rot.png")).toBeVisible();
  await dragOnPicture(page);
  await expect(selectedArea(page, 2)).toBeVisible();

  await confirmSelection(page).click();

  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await expect(extractedRegions(page)).toHaveCount(1);
  expect((await askedPictures(page)).map(({ colors }) => [...new Set(colors)])).toEqual([
    [bluePicture.color],
    [redPicture.color],
  ]);

  await nextPage(page).click();

  await expect(picture(page, "blau.png")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
});

test("the model gets the selected part in full sharpness", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await findWords();
  await createArbeitsblatt({ fileName: "eins.png", data: hugeRedAboveBlue() });
  await openArbeitsblatt(page);

  await confirmOnPicture(page, { left: 0.25, top: 0.25, right: 0.75, bottom: 0.45 });

  const [{ width, height, colors }] = await askedPictures(page);
  // All of it, as each row of the picture has a single colour.
  expect(new Set(colors)).toEqual(new Set([redPicture.color]));
  expect(Math.abs(width - 1600)).toBeLessThanOrEqual(20);
  expect(Math.abs(height - 960)).toBeLessThanOrEqual(20);
});

test("a photo taken sideways is read upright", async ({ page }) => {
  await findWords();
  await createArbeitsblatt({ fileName: "foto.jpg", data: await sidewaysPhoto(page, { upper: red }) });
  await openArbeitsblatt(page);
  const area = { left: 0.1, top: 0.4, right: 0.9, bottom: 0.6 };

  await confirmOnPicture(page, area);

  const [{ width, height, colors }] = await askedPictures(page);
  expect(width).toBeGreaterThan(height);
  expectHue(colors.slice(0, 2), redPicture.color);
  expectHue(colors.slice(2), bluePicture.color);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAreaAt(page, extractedRegions(page), area);
});

test("the lowest part of a photo taken sideways can be read", async ({ page }) => {
  await findWords();
  await createArbeitsblatt({ fileName: "foto.jpg", data: await sidewaysPhoto(page, { upper: red }) });
  await openArbeitsblatt(page);
  const area = { left: 0.1, top: 0.91, right: 0.6, bottom: 0.99 };

  await confirmOnPicture(page, area);

  const [{ colors }] = await askedPictures(page);
  expectHue(colors, bluePicture.color);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAreaAt(page, extractedRegions(page), area);
  await expect(notifications(page)).toHaveCount(0);
});

test("every accepted kind of picture is read", async ({ page }) => {
  await findTranslated({ hören: "hallani" });
  const jpeg = await encodedAs(page, "image/jpeg", greenPicture.png);
  const files = [
    { fileName: "a.png", data: greenPicture.png },
    { fileName: "b.jpg", data: jpeg },
    { fileName: "c.jpeg", data: jpeg },
    { fileName: "d.gif", data: greenGif },
    { fileName: "E.WEBP", data: await encodedAs(page, "image/webp", greenPicture.png) },
  ];
  await createArbeitsblatt(...files);
  await openArbeitsblatt(page);
  for (const [index, { fileName }] of files.entries()) {
    if (index > 0) await nextPage(page).click();
    await expect(picture(page, fileName)).toBeVisible();
    await dragOnPicture(page);
    await expect(selectedArea(page, index + 1)).toBeVisible();
  }

  await confirmSelection(page).click();

  await expect(createButton(page)).toHaveText("Create 1 Cards");
  const pictures = await askedPictures(page);
  expect(pictures).toHaveLength(5);
  for (const { colors } of pictures) expectHue(colors, greenPicture.color);
});

test("only new words are counted", async ({ page }) => {
  await createKnownWords([{ word: "und" }]);
  // Without an arranged answer, the model refuses to translate "heißen".
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await findWords("hören", "und", "das Lied", "heißen");
  await createArbeitsblatt(eins);
  await createHoeren();
  await openArbeitsblatt(page);

  await confirmOnPicture(page);

  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(pageContent(page).getByRole("link")).toHaveCount(0);
  await expect(notifications(page)).toHaveCount(0);
});

test("nothing is offered when every word has a card", async ({ page }) => {
  await findTranslated({ hören: "hallani" });
  await createArbeitsblatt(eins);
  await createHoeren();
  await openArbeitsblatt(page);

  const answered = page.waitForResponse("**/api/source-page/words");
  await confirmOnPicture(page);
  await answered;

  await expect(loadingRegions(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(createButton(page)).toHaveCount(0);
});

test("creating is offered on an empty page", async ({ page }) => {
  await findTranslated({ hören: "hallani" });
  await createArbeitsblatt(eins);
  await openArbeitsblatt(page);
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await pickImage(page, { fileName: "zwei.png", data: bluePicture.png });

  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});
