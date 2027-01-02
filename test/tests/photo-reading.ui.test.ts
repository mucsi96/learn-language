// What the model that describes a lesson gets of the photo.
import type { Page } from "@playwright/test";
import { aiRequests, photoRequests, type PhotoRequest } from "../ai.ts";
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

/** The request in which the last lesson was described, the only kind that has pictures. */
const lastLessonRequest = async (): Promise<PhotoRequest> =>
  (await photoRequests()).filter(({ pictures }) => pictures.length > 0).at(-1)!;

/** Checks that the last lesson was described from one picture of this size, whose upper half is black and lower half white. */
async function expectReadAsBlackAboveWhite(page: Page, width: number, height: number): Promise<void> {
  const asked = await lastLessonRequest();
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

test("facing pages are two pictures", async ({ page }) => {
  /** A white photo with a black square in the upper left corner and, if asked for, a black line from top to bottom in the middle. */
  const photoOf = (width: number, height: number, { line }: { line: boolean }) =>
    greyPicture(width, height, (x, y) =>
      (x < 200 && y < 200) || (line && x >= width / 2 - 10 && x < width / 2 + 10) ? 0 : 255,
    );
  /** Within the square, if the picture has it, and in the middle of the picture. */
  const places = [
    { x: 0.05, y: 0.05 },
    { x: 0.5, y: 0.5 },
  ];
  const readPictures = async () => {
    const { model: asked, prompt, pictures } = await lastLessonRequest();
    expect(asked).toBe(model);
    return { prompt, pictures: await Promise.all(pictures.map((picture) => requestPicture(page, picture, places))) };
  };
  const facingPages = /two pictures show facing pages.*left one first.*Treat them as one lesson/;
  await createGrammarCollectionA1();
  await page.goto(grammarA1);

  await capturePhoto(page, { fileName: "buch.png", data: photoOf(2000, 1000, { line: true }) });
  await writeFromPhoto(page, muede);

  const book = await readPictures();
  expect(book.pictures).toEqual([
    { width: 1000, height: 1000, colors: ["rgb(0, 0, 0)", "rgb(255, 255, 255)"] },
    { width: 1000, height: 1000, colors: ["rgb(255, 255, 255)", "rgb(255, 255, 255)"] },
  ]);
  expect(book.prompt).toMatch(facingPages);

  await capturePhoto(page, { fileName: "breit.png", data: photoOf(2000, 1000, { line: false }) });
  await writeFromPhoto(page, muede);

  const wide = await readPictures();
  expect(wide.pictures).toEqual([{ width: 1024, height: 512, colors: ["rgb(0, 0, 0)", "rgb(255, 255, 255)"] }]);
  expect(wide.prompt).not.toMatch(facingPages);

  await capturePhoto(page, { fileName: "hoch.png", data: photoOf(1100, 1000, { line: true }) });
  await writeFromPhoto(page, muede);

  const high = await readPictures();
  expect(high.pictures).toHaveLength(1);
  expect(high.prompt).not.toMatch(facingPages);
  // Each of the three photos was described once, and sentences were written for it.
  expect(await photoRequests()).toHaveLength(6);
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
