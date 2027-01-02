// Capturing a photo of a grammar lesson in the page viewer of an image collection, and what becomes of it.
import { answerDrafts, answerExercises, answerLesson, findNoSpeakers } from "../ai.ts";
import { expectNoSidewaysScrolling, expectWithinScreenWidth, holdBack, pictureColor } from "../app.ts";
import { notifications } from "../audio-making.ts";
import { closeProgress } from "../cards.ts";
import {
  cardIds,
  createGrammarTopic,
  enableForEveryTask,
  getCard,
  pageImages,
  pendingPhotos,
  rememberedCalls,
} from "../db.ts";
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
  howManyCards,
  page1Of,
  photo,
  photoField,
} from "../photo-grammar.ts";
import { encodedAs, largePicture, redPicture, yellowPicture } from "../pictures.ts";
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
  await expect(
    ready.getByText("Photo ready - open this source on your computer to create cards", { exact: true }),
  ).toBeVisible();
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
