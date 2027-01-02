// Capturing a photo of a grammar lesson in the page viewer of an image collection, and what becomes of it.
import type { Browser, Page } from "@playwright/test";
import {
  answerDrafts,
  answerExercises,
  answerLesson,
  findNoSpeakers,
  holdAnswers,
  photoRequests,
  releaseAnswers,
} from "../ai.ts";
import { expectNoSidewaysScrolling, expectWithinScreenWidth, holdBack, pictureColor } from "../app.ts";
import { notifications } from "../audio-making.ts";
import { anna, ben, signIn, signInAs } from "../auth.ts";
import { closeProgress } from "../cards.ts";
import {
  cardIds,
  createGrammarTopic,
  createImageCollection,
  enableForEveryTask,
  getCard,
  pageImages,
  pendingPhotos,
  rememberedCalls,
} from "../db.ts";
import { chips } from "../extracted-items.ts";
import { expect, test } from "../fixtures.ts";
import { createGrammarCards } from "../grammar-topic-choice.ts";
import { createButton, createGoetheA1 } from "../page-areas.ts";
import { createArbeitsblatt, createMixedArbeitsblatt, deleteImage, dropZone, picture } from "../page-images.ts";
import { createGrammatik } from "../page-sentences.ts";
import { pdfSaying } from "../pdf-making.ts";
import {
  banner,
  capturePhoto,
  capturePhotoButton,
  createCardsButton,
  createFromPhoto,
  createGrammarCollectionA1,
  createPhotoGrammarA1,
  discardPhoto,
  expectNoPhotoAt,
  failPhotoRequests,
  findInArea,
  generatingCards,
  hoursAgo,
  howManyCards,
  page1Of,
  photo,
  photoField,
  writeFromPhoto,
} from "../photo-grammar.ts";
import { bluePicture, encodedAs, largePicture, paddedTo, redPicture, yellowPicture } from "../pictures.ts";
import {
  cardTypeChoice,
  nextPage,
  openPages,
  pageContent,
  pageField,
  previousPage,
  viewAllCards,
} from "../source-pages.ts";

const grammarA1 = page1Of("grammar-a1");
const eins = { fileName: "eins.png", data: redPicture.png };
const lessonPhoto = { fileName: "photo-grammar-lesson.png", data: yellowPicture.png };
const rot = { fileName: "rot.png", data: redPicture.png };
const blau = { fileName: "blau.png", data: bluePicture.png };
const photoReady = "Photo ready - open this source on your computer to create cards";

/** Waits until the banner shows a picture of this colour. */
const expectPhotoColor = (page: Page, color: string) => expect.poll(() => pictureColor(photo(page))).toBe(color);

/** A page on the phone of the usual learner, who is signed in there too. */
async function openPhone(browser: Browser): Promise<Page> {
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 } });
  await signIn(phone);
  return phone.newPage();
}

test("other sources offer no photo", async ({ page }) => {
  await createGoetheA1();
  await createArbeitsblatt(eins);
  await createGrammatik(pdfSaying("Ich ___ müde."));

  for (const name of ["Goethe A1", "Arbeitsblatt", "Grammatik"]) {
    await openPages(page, name);

    // The heading has the name once the source is read, and so its card types.
    await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
    await expect(pageContent(page)).toBeVisible();
    await expect(capturePhotoButton(page)).toHaveCount(0);
  }
});

test("an image collection for grammar offers a photo", async ({ page }) => {
  await createGrammarCollectionA1();

  await openPages(page, "Grammar A1");

  await expect(capturePhotoButton(page)).toBeVisible();
  await expect(capturePhotoButton(page)).toHaveText("Capture photo");
  // Together these open the camera at the back of a phone.
  await expect(photoField(page)).toHaveAttribute("accept", "image/*");
  await expect(photoField(page)).toHaveAttribute("capture", "environment");
});

test("a photo is offered without choosing a card type", async ({ page }) => {
  await createMixedArbeitsblatt("VOCABULARY,GRAMMAR", eins);

  await page.goto(page1Of("arbeitsblatt"));

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(cardTypeChoice(page)).toHaveValue("");
  await expect(capturePhotoButton(page)).toBeEnabled();

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(cardTypeChoice(page)).toHaveValue("");
  await expect(capturePhotoButton(page)).toBeEnabled();
});

test("a captured photo waits and is no page image", async ({ page }) => {
  await createGrammarCollectionA1();
  await page.goto(grammarA1);
  await expect(dropZone(page)).toBeVisible();
  let loads = 0;
  page.on("load", () => loads++);

  await capturePhoto(page, lessonPhoto);

  const ready = notifications(page).getByRole("listitem");
  await expect(ready.getByText(photoReady, { exact: true })).toBeVisible();
  await expect(photo(page)).toBeVisible();
  expect(await pictureColor(photo(page))).toBe(yellowPicture.color);
  expect(await pendingPhotos("grammar-a1")).toMatchObject([{ contentType: "image/png", data: lessonPhoto.data }]);
  expect(await pageImages("grammar-a1")).toEqual([]);
  await expect(dropZone(page)).toBeVisible();
  expect(loads).toBe(0);

  await ready.getByRole("button", { name: "OK", exact: true }).click();

  await expect(ready).toHaveCount(0);
});

test("offers no other photo while one is uploaded", async ({ page }) => {
  await createGrammarCollectionA1();
  const lektion = { fileName: "lektion.jpg", data: await encodedAs(page, "image/jpeg", largePicture.png) };
  await page.goto(grammarA1);
  const finishUpload = await holdBack(page, "**/api/pending-photo?*");

  await capturePhoto(page, lektion);

  await expect(capturePhotoButton(page)).toBeDisabled();

  // The upload goes on while the learner turns the page.
  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await expect(dropZone(page)).toBeVisible();
  await expect(capturePhotoButton(page)).toBeDisabled();
  await expect(banner(page)).toHaveCount(0);

  finishUpload();

  await expect(capturePhotoButton(page)).toBeEnabled();
  await expect(photo(page)).toBeVisible();
});

test("shows a photo captured before the page knows which one waits", async ({ page }) => {
  await createGrammarCollectionA1();
  let answer = () => {};
  const captured = new Promise<void>((resolve) => (answer = resolve));
  // The first answer is from before the photo was captured, and arrives after it.
  await page.route(
    "**/api/pending-photo?*",
    async (route) => {
      await captured;
      await route.fulfill({ status: 404, json: { error: "Not found" } });
    },
    { times: 1 },
  );
  const asked = page.waitForRequest("**/api/pending-photo?*");
  await page.goto(grammarA1);
  await asked;

  await capturePhoto(page, lessonPhoto);
  await expect(notifications(page).getByText(photoReady, { exact: true })).toBeVisible();
  answer();

  await expect(photo(page)).toBeVisible();
});

test("rejects a file that is not a picture", async ({ page }) => {
  await createGrammarCollectionA1();
  await page.goto(grammarA1);
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT") uploads.push(request.url());
  });

  await capturePhoto(page, { fileName: "notes.txt", data: Buffer.from("Hausaufgaben") });

  // A failed request would be introduced by "An error occurred.".
  await expect(notifications(page).getByRole("listitem")).toHaveText(
    /^Only image files \(PNG, JPG, JPEG, GIF, WEBP\) are allowed\s*Dismiss$/,
  );
  await expect(capturePhotoButton(page)).toBeEnabled();
  await expect(banner(page)).toHaveCount(0);
  expect(uploads).toEqual([]);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);
});

test("refuses 11 MB and takes 9 MB", async ({ page }) => {
  await createGrammarCollectionA1();
  const jpeg = await encodedAs(page, "image/jpeg", largePicture.png);
  await page.goto(grammarA1);

  await capturePhoto(page, { fileName: "gross.jpg", data: paddedTo(11 * 1024 * 1024, jpeg) });

  await expect(notifications(page).getByRole("listitem")).toHaveText(
    /^An error occurred\.\s*Photo must be under 10 MB$/,
  );
  await expect(capturePhotoButton(page)).toBeEnabled();
  await expect(banner(page)).toHaveCount(0);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);

  await capturePhoto(page, { fileName: "foto.jpg", data: paddedTo(9 * 1024 * 1024, jpeg) });

  await expect(photo(page)).toBeVisible();
});

test("a failed upload keeps the photo before and can be tried again", async ({ page }) => {
  await createPhotoGrammarA1({ photo: rot });
  await page.goto(grammarA1);
  await expect(photo(page)).toBeVisible();
  const letUploadSucceed = await failPhotoRequests(page, "PUT");

  await capturePhoto(page, blau);

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(capturePhotoButton(page)).toBeEnabled();
  await expect(photo(page)).toBeVisible();
  expect(await pictureColor(photo(page))).toBe(redPicture.color);
  // Browsers report no choice of the file that the field already has.
  await expect(photoField(page)).toHaveValue("");

  await letUploadSucceed();
  await capturePhoto(page, blau);

  await expect(notifications(page).getByText(photoReady, { exact: true })).toBeVisible();
  // Available again once the banner follows.
  await expect(capturePhotoButton(page)).toBeEnabled();
  expect(await pictureColor(photo(page))).toBe(bluePicture.color);
});

test("a new photo replaces the one before", async ({ page }) => {
  await createPhotoGrammarA1({ photo: rot });
  await page.goto(grammarA1);
  await expectPhotoColor(page, redPicture.color);
  let loads = 0;
  page.on("load", () => loads++);

  await capturePhoto(page, blau);

  await expectPhotoColor(page, bluePicture.color);
  expect(loads).toBe(0);
  expect(await pendingPhotos("grammar-a1")).toMatchObject([{ userId: anna, data: blau.data }]);
});

test("photos at two sources are independent", async ({ page }) => {
  await createPhotoGrammarA1({ photo: rot });
  await createImageCollection({ id: "grammar-a2", name: "Grammar A2", cardTypes: "GRAMMAR", images: [] });

  await expectNoPhotoAt(page, "grammar-a2");

  await capturePhoto(page, blau);
  await expectPhotoColor(page, bluePicture.color);
  await discardPhoto(page).click();
  await expect(banner(page)).toHaveCount(0);
  expect(await pendingPhotos("grammar-a2")).toEqual([]);

  await page.goto(grammarA1);

  await expectPhotoColor(page, redPicture.color);
});

test("another learner neither sees nor changes the photo", async ({ browser, page: annasPage }) => {
  await createPhotoGrammarA1({ photo: { fileName: "lektion.jpg", data: redPicture.png } });
  const bensBrowser = await browser.newContext();
  await signInAs(bensBrowser, ben);
  const bensPage = await bensBrowser.newPage();

  await expectNoPhotoAt(bensPage, "grammar-a1");

  await capturePhoto(bensPage, { fileName: "andere.jpg", data: bluePicture.png });
  await expectPhotoColor(bensPage, bluePicture.color);
  expect((await pendingPhotos("grammar-a1")).map(({ userId }) => userId)).toEqual([anna, ben]);
  await discardPhoto(bensPage).click();
  await expect(banner(bensPage)).toHaveCount(0);

  await annasPage.goto(grammarA1);

  await expectPhotoColor(annasPage, redPicture.color);
  expect(await pendingPhotos("grammar-a1")).toMatchObject([{ userId: anna }]);
  await bensBrowser.close();
});

test("a new photo waits for 24 hours of its own", async ({ page }) => {
  await createPhotoGrammarA1({ photo: { ...rot, capturedAt: hoursAgo(23) } });
  await page.goto(grammarA1);
  await expectPhotoColor(page, redPicture.color);

  await capturePhoto(page, { fileName: "neu.jpg", data: bluePicture.png });

  await expectPhotoColor(page, bluePicture.color);
  const [{ data, expiresAt }, ...others] = await pendingPhotos("grammar-a1");
  expect(others).toEqual([]);
  expect(data).toEqual(bluePicture.png);
  expect(Math.abs(expiresAt.getTime() - hoursAgo(-24).getTime())).toBeLessThan(60_000);
});

test("a photo captured on the phone shows on the computer", async ({ browser, page: computer }) => {
  await createGrammarCollectionA1();
  const phone = await openPhone(browser);
  for (const device of [phone, computer]) {
    await device.clock.install();
    await expectNoPhotoAt(device, "grammar-a1");
    await previousPage(device).click();
    await expect(pageField(device)).toHaveValue("1");
  }

  await capturePhoto(phone, { fileName: "lektion.jpg", data: yellowPicture.png });
  await expectPhotoColor(phone, yellowPicture.color);
  await computer.clock.runFor(15_000);

  await expectPhotoColor(computer, yellowPicture.color);

  await discardPhoto(computer).click();
  await expect(banner(computer)).toHaveCount(0);
  await phone.clock.runFor(15_000);

  await expect(banner(phone)).toHaveCount(0);
  await phone.context().close();
});

test("a photo captured meanwhile stays", async ({ browser, page: computer }) => {
  await enableForEveryTask("gpt-5.6-sol");
  await answerLesson();
  await answerExercises([{ sentence: "Heute [bin] ich müde." }]);
  await holdAnswers("exercises");
  await createPhotoGrammarA1({ photo: rot });
  const phone = await openPhone(browser);
  await phone.goto(grammarA1);
  await expectPhotoColor(phone, redPicture.color);
  await computer.goto(grammarA1);

  await createFromPhoto(computer).click();
  await expect(generatingCards(computer)).toBeVisible();
  // The red photo has been read once its sentences are asked for.
  await expect.poll(async () => (await photoRequests()).length).toBe(2);
  await capturePhoto(phone, blau);
  await expectPhotoColor(phone, bluePicture.color);
  await releaseAnswers("exercises");

  await expect(createCardsButton(computer)).toHaveText("Create 1 Cards");
  await expectPhotoColor(computer, bluePicture.color);
  await expect(createFromPhoto(computer)).toBeEnabled();
  expect(await pendingPhotos("grammar-a1")).toMatchObject([{ data: blau.data }]);
  await phone.context().close();
});

test("the sentences of a second photo replace those of the first", async ({ page }) => {
  await enableForEveryTask("gpt-5.6-sol");
  await findInArea(page, "Das [ist] Paco.");
  await writeFromPhoto(page, { sentence: "Heute [bin] ich müde." });
  await expect(chips(page)).toHaveText(["Das [ist] Paco.", "Heute [bin] ich müde."]);

  await capturePhoto(page, blau);
  await writeFromPhoto(page, { sentence: "Der Hund läuft schnell durch den [Park]." });

  await expect(chips(page)).toHaveText(["Das [ist] Paco.", "Der Hund läuft schnell durch den [Park]."]);
  await expect(createCardsButton(page)).toHaveText("Create 2 Cards");
});

test("the controls fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createPhotoGrammarA1({ images: [eins] });

  await page.goto(grammarA1);

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(photo(page)).toBeVisible();
  await expectWithinScreenWidth(page, [
    previousPage(page),
    pageField(page),
    nextPage(page),
    viewAllCards(page),
    deleteImage(page),
    capturePhotoButton(page),
  ]);
  await expectNoSidewaysScrolling(page);
});

test("a captured photo can be discarded", async ({ page }) => {
  await createGrammarCollectionA1();
  await page.goto(grammarA1);
  await capturePhoto(page, lessonPhoto);
  await expect(banner(page)).toBeVisible();

  await discardPhoto(page).click();

  await expect(banner(page)).toHaveCount(0);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);
  expect(await cardIds("grammar-a1")).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("a captured photo becomes grammar cards", async ({ page }) => {
  const gemini = "gemini-3.1-pro-preview";
  const exercises = [
    { sentence: "Heute [bin] ich müde.", hint: "sein" },
    { sentence: "[Der] Mann gibt [dem] Kind das Buch.", hint: "der / der" },
    { sentence: "Im Sommer [machte] sie oft Sport im Park.", hint: "machen (3. Person Singular)" },
    { sentence: "Der Hund läuft schnell durch den [Park]." },
  ];
  await enableForEveryTask(gemini);
  await answerLesson();
  await answerExercises(exercises);
  await answerDrafts({
    hungarian: {
      "Heute bin ich müde.": "Ma fáradt vagyok.",
      "Der Mann gibt dem Kind das Buch.": "A férfi odaadja a gyereknek a könyvet.",
      "Im Sommer machte sie oft Sport im Park.": "Nyáron gyakran sportolt a parkban.",
      "Der Hund läuft schnell durch den Park.": "A kutya gyorsan fut át a parkon.",
    },
  });
  await findNoSpeakers();
  await createGrammarTopic("Sein conjugation");
  await createGrammarCollectionA1();
  await openPages(page, "Grammar A1");
  await capturePhoto(page, lessonPhoto);

  await howManyCards(page).selectOption("5 cards");
  await createFromPhoto(page).click();

  await expect(createCardsButton(page)).toHaveText("Create 4 Cards");
  await expect(banner(page)).toHaveCount(0);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);
  expect(await cardIds("grammar-a1")).toEqual([]);

  await createGrammarCards(page, "Sein conjugation", "4 / 4");
  await closeProgress(page);

  const cards = await Promise.all((await cardIds("grammar-a1")).map(getCard));
  expect(cards).toHaveLength(4);
  for (const { sentence, hint } of exercises) {
    const card = cards.find((card) => (card?.data as { examples: { de: string }[] }).examples[0].de === sentence);
    expect(card).toMatchObject({
      type: "GRAMMAR",
      readiness: "IN_REVIEW",
      data: { extractionModel: gemini, grammarTopic: "Sein conjugation" },
    });
    expect((card?.data as { hint?: string }).hint).toBe(hint);
  }
  await expect(banner(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
  const photoCalls = (await rememberedCalls()).filter(({ task }) =>
    ["LESSON_DESCRIPTION", "CARD_GENERATION"].includes(task),
  );
  expect(photoCalls).toEqual([
    { model: gemini, type: "CHAT", task: "LESSON_DESCRIPTION" },
    { model: gemini, type: "CHAT", task: "CARD_GENERATION" },
  ]);
});
