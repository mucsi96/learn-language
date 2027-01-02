// What the model that describes a lesson gets of the photo.
import type { Page } from "@playwright/test";
import { aiRequests, photoRequests } from "../ai.ts";
import { enableForEveryTask, rememberedCalls } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  banner,
  capturePhoto,
  createFromPhoto,
  createGrammarCollectionA1,
  createPhotoGrammarA1,
  discardPhoto,
  page1Of,
  photoError,
  writeFromPhoto,
} from "../photo-grammar.ts";
import { black, encodedAs, gifHalves, greyPicture, requestPicture, sidewaysPhoto, white } from "../pictures.ts";

const model = "gpt-5.6-sol";
const grammarA1 = page1Of("grammar-a1");
const muede = { sentence: "Heute [bin] ich müde." };

/** Places at both sides of a picture, from its top to just above its middle, and from just below it to its bottom. */
const inUpperHalf = [0, 0.25, 0.49].flatMap((y) => [0, 1].map((x) => ({ x, y })));
const inLowerHalf = [0.51, 0.75, 1].flatMap((y) => [0, 1].map((x) => ({ x, y })));

/** Checks that the last lesson was described from one picture of this size, whose upper half is black and lower half white. */
async function expectReadAsBlackAboveWhite(page: Page, width: number, height: number): Promise<void> {
  const asked = (await photoRequests()).filter(({ pictures }) => pictures.length > 0).at(-1)!;
  expect(asked.model).toBe(model);
  expect(asked.pictures).toHaveLength(1);
  // A PNG of the product, which has no note to turn it, unlike the photo as it was captured.
  expect(asked.pictures[0].mimeType).toBe("image/png");
  expect(await requestPicture(page, asked.pictures[0], [...inUpperHalf, ...inLowerHalf])).toEqual({
    width,
    height,
    colors: [...inUpperHalf.map(() => "rgb(0, 0, 0)"), ...inLowerHalf.map(() => "rgb(255, 255, 255)")],
  });
}

test.beforeEach(() => enableForEveryTask(model));

test("a large photo is made smaller and black and white", async ({ page }) => {
  const darkAboveLight = greyPicture(3000, 4000, (_, y) => (y < 2000 ? 90 : 200));
  await createPhotoGrammarA1({ photo: { fileName: "foto.png", data: darkAboveLight } });
  await page.goto(grammarA1);

  await writeFromPhoto(page, muede);

  await expectReadAsBlackAboveWhite(page, 768, 1024);
});

test("every accepted kind of photo is read upright", async ({ page }) => {
  const png = greyPicture(600, 900, (_, y) => (y < 450 ? 0 : 255));
  const photos = [
    { fileName: "a.png", data: png },
    { fileName: "b.gif", data: gifHalves(black, white, 600, 900) },
    { fileName: "c.webp", data: await encodedAs(page, "image/webp", png) },
    { fileName: "d.jpg", data: await sidewaysPhoto(page, { upper: black, lower: white, width: 600, height: 900 }) },
  ];
  await createGrammarCollectionA1();
  await page.goto(grammarA1);

  for (const [index, photo] of photos.entries()) {
    await capturePhoto(page, photo);
    await writeFromPhoto(page, muede);

    // Each time the lesson is described and sentences are written.
    expect(await photoRequests()).toHaveLength(2 * (index + 1));
    await expectReadAsBlackAboveWhite(page, 600, 900);
  }
});

test("a file that is no picture can be discarded", async ({ page }) => {
  await createGrammarCollectionA1();
  await page.goto(grammarA1);
  await capturePhoto(page, { fileName: "kaputt.png", data: Buffer.from("no picture") });

  await createFromPhoto(page).click();

  await expect(photoError(page)).toHaveText("The photo cannot be read");
  expect(await rememberedCalls()).toEqual([]);
  expect(await aiRequests()).toEqual([]);

  await discardPhoto(page).click();

  await expect(banner(page)).toHaveCount(0);
});
