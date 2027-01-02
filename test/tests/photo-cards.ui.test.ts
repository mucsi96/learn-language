// Sentences written for the lesson on a photo on their way to grammar cards.
import type { Page } from "@playwright/test";
import {
  answerDrafts,
  answerExercises,
  answerLesson,
  answerSentences,
  type Exercise,
  findNoSpeakers,
  holdAnswers,
  refuseWork,
  releaseAnswers,
} from "../ai.ts";
import { closeProgress, createGrammarCard } from "../cards.ts";
import {
  cardIds,
  createGrammarTopic,
  createImageCollection,
  createPendingPhoto,
  createSource,
  createSourceGroup,
  enableForEveryTask,
  getCard,
  type PageImageFile,
} from "../db.ts";
import { chips, chooseFor, extractedItems } from "../extracted-items.ts";
import { expect, test } from "../fixtures.ts";
import { createGrammarCards } from "../grammar-topic-choice.ts";
import { cancelSelection, createButton, extractedRegions, findTranslated, selectedArea } from "../page-areas.ts";
import { confirmOnPicture, dragOnPicture, openArbeitsblatt } from "../page-image-areas.ts";
import { deleteImage, dropZone } from "../page-images.ts";
import {
  banner,
  createCardsButton,
  createFromPhoto,
  createPhotoGrammarA1,
  discardPhoto,
  generatingCards,
  lektion,
  otherCardTypeConfirmed,
  page1Of,
  photoError,
} from "../photo-grammar.ts";
import { redPicture } from "../pictures.ts";
import { openAiRefusal } from "../provider-billing.ts";
import {
  cardTypeChoice,
  expectLocked,
  expectUnlocked,
  nextPage,
  pageField,
  previousPage,
} from "../source-pages.ts";

const grammarA1 = page1Of("grammar-a1");
const muede = { sentence: "Heute [bin] ich müde." };
const hund = { sentence: "Der Hund läuft schnell durch den [Park]." };
const paco = { sentence: "Das [ist] Paco." };
/** The identifiers that the sentences give their cards. */
const muedeId = "fb1cdc010b0b33fb";
const hundId = "6d5c1bddb35bee17";
const pacoId = "2e0cf999eb6089b8";

const eins: PageImageFile = { fileName: "eins.png", data: redPicture.png };

/** Has `exercises` written from the photo that waits at "Grammar A1", whose page 1 is open. */
async function writeFromPhoto(page: Page, ...exercises: Exercise[]): Promise<void> {
  await answerLesson();
  await answerExercises(exercises);
  await createFromPhoto(page).click();
  await expect(banner(page)).toHaveCount(0);
}

/** Opens page 1 of "Grammar A1" with "eins.png" and has "Das [ist] Paco." found in an area of it. */
async function findPacoInArea(page: Page): Promise<void> {
  await answerSentences([paco.sentence]);
  await createPhotoGrammarA1({ images: [eins] });
  await page.goto(grammarA1);
  await confirmOnPicture(page);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
}

/** Adds "Arbeitsblatt" for vocabulary and grammar, with `images` as its pages, at which a photo waits. */
async function createPhotoArbeitsblatt(...images: PageImageFile[]): Promise<void> {
  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    cardTypes: "VOCABULARY,GRAMMAR",
    images,
    groupId: null,
  });
  await createPendingPhoto({ sourceId: "arbeitsblatt", ...lektion });
}

/** Lets models complete grammar cards for the sentences above, and adds the topic "Verbs" for them. */
async function prepareCompleting(): Promise<void> {
  await answerDrafts({
    hungarian: {
      "Heute bin ich müde.": "Ma fáradt vagyok.",
      "Der Hund läuft schnell durch den Park.": "A kutya gyorsan fut át a parkon.",
      "Das ist Paco.": "Ez Paco.",
    },
  });
  await findNoSpeakers();
  await createGrammarTopic("Verbs");
}

test.beforeEach(() => enableForEveryTask("gpt-5.6-sol"));

test("reloading forgets the sentences", async ({ page }) => {
  await createPhotoGrammarA1();
  await page.goto(grammarA1);
  await writeFromPhoto(page, muede);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
  await expect(chips(page)).toHaveText([muede.sentence]);
  const answered = page.waitForResponse("**/api/pending-photo?*");

  await page.reload();

  await (await answered).finished();
  // Turning the page takes longer than showing what has been answered.
  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await expect(dropZone(page)).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await expect(extractedItems(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
});

test("a blank hint is none", async ({ page }) => {
  await prepareCompleting();
  await createPhotoGrammarA1();
  await page.goto(grammarA1);
  await writeFromPhoto(page, { ...muede, hint: " sein " }, { ...paco, hint: "  " });
  await expect(createCardsButton(page)).toHaveText("Create 2 Cards");

  await createGrammarCards(page, "Verbs", "2 / 2");

  expect(await cardIds("grammar-a1")).toEqual([pacoId, muedeId]);
  const pacoCard = await getCard(pacoId);
  expect(pacoCard?.data).toMatchObject({ examples: [{ de: paco.sentence }] });
  expect(pacoCard?.data).not.toHaveProperty("hint");
  expect((await getCard(muedeId))?.data).toMatchObject({
    examples: [{ de: muede.sentence }],
    hint: "sein",
  });
});

test.describe("the cards of the source group count", () => {
  for (const { title, groupId, found } of [
    { title: "a card in the same group counts", groupId: "grammatik", found: [hund.sentence] },
    { title: "a card outside the group does not count", groupId: null, found: [muede.sentence, hund.sentence] },
  ]) {
    test(title, async ({ page }) => {
      await createSourceGroup({ id: "grammatik", name: "Grammatik" });
      await createSource({ id: "grammar-a2", name: "Grammar A2", languageLevel: "A2", cardTypes: "GRAMMAR", groupId });
      await createGrammarCard({ id: muedeId, sourceId: "grammar-a2", german: muede.sentence });
      await createPhotoGrammarA1({ groupId });
      await page.goto(grammarA1);

      await writeFromPhoto(page, muede, hund);

      await expect(createCardsButton(page)).toHaveText(`Create ${found.length} Cards`);
      await expect(chips(page)).toHaveText(found);
    });
  }
});

test("nothing is left when every sentence has a card", async ({ page }) => {
  await createPhotoGrammarA1();
  await createGrammarCard({ id: muedeId, german: muede.sentence });
  await page.goto(grammarA1);

  await writeFromPhoto(page, muede);

  // Turning the page takes longer than showing what has been written.
  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await expect(extractedItems(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
});

test("an ignored sentence gets no card", async ({ page }) => {
  await prepareCompleting();
  await createPhotoGrammarA1();
  await page.goto(grammarA1);
  await writeFromPhoto(page, muede, hund);
  await expect(chips(page)).toHaveText([muede.sentence, hund.sentence]);

  await chooseFor(page, muede.sentence, "Ignore once");
  await nextPage(page).click();

  await expect(pageField(page)).toHaveValue("2");
  await expect(chips(page)).toHaveText([hund.sentence]);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");

  await createGrammarCards(page, "Verbs", "1 / 1");

  expect(await cardIds("grammar-a1")).toEqual([hundId]);
});

test("counts together with sentences found in an area", async ({ page }) => {
  await findPacoInArea(page);

  await writeFromPhoto(page, muede, paco);

  await expect(chips(page)).toHaveText([paco.sentence, muede.sentence]);
  await expect(createCardsButton(page)).toHaveText("Create 2 Cards");
});

test("cancelling a selection keeps the sentences", async ({ page }) => {
  await createPhotoGrammarA1({ images: [eins] });
  await page.goto(grammarA1);
  await writeFromPhoto(page, muede);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");

  await dragOnPicture(page);

  await expect(selectedArea(page, 1)).toBeVisible();
  await expect(createCardsButton(page)).toHaveCount(0);
  await expect(chips(page)).toHaveText([muede.sentence]);

  await cancelSelection(page).click();

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(chips(page)).toHaveText([muede.sentence]);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
});

test("deleting an image keeps the sentences of the photo", async ({ page }) => {
  await findPacoInArea(page);
  await writeFromPhoto(page, muede);
  await expect(chips(page)).toHaveText([paco.sentence, muede.sentence]);
  await expect(extractedRegions(page)).toHaveCount(1);

  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(chips(page)).toHaveText([muede.sentence]);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
});

test("a card is from the page shown", async ({ page }) => {
  await prepareCompleting();
  await findPacoInArea(page);
  await writeFromPhoto(page, { ...paco, hint: "sein" }, { ...muede, hint: "sein" });
  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await expect(dropZone(page)).toBeVisible();
  await expect(createCardsButton(page)).toHaveText("Create 2 Cards");

  await createGrammarCards(page, "Verbs", "2 / 2");

  expect(await cardIds("grammar-a1")).toEqual([pacoId, muedeId]);
  const pacoCard = await getCard(pacoId);
  expect(pacoCard).toMatchObject({ sourcePageNumber: 1, data: { examples: [{ de: paco.sentence }] } });
  expect(pacoCard?.data).not.toHaveProperty("hint");
  expect(await getCard(muedeId)).toMatchObject({
    sourcePageNumber: 2,
    data: { examples: [{ de: muede.sentence }], hint: "sein" },
  });
});

test("Grammar is chosen and locked until the cards are there", async ({ page }) => {
  await prepareCompleting();
  await answerLesson();
  await answerExercises([muede]);
  await holdAnswers("exercises");
  await createPhotoArbeitsblatt();
  await page.goto(page1Of("arbeitsblatt"));
  await cardTypeChoice(page).selectOption("Vocabulary");
  await expectUnlocked(page, "Vocabulary");

  await createFromPhoto(page).click();

  await expect(generatingCards(page)).toBeVisible();
  await expectLocked(page, "Grammar");

  await nextPage(page).click();

  await expect(pageField(page)).toHaveValue("2");
  await expectLocked(page, "Grammar");
  await previousPage(page).click();
  await expect(pageField(page)).toHaveValue("1");

  await releaseAnswers("exercises");

  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
  await expectLocked(page, "Grammar");

  await createGrammarCards(page, "Verbs", "1 / 1");
  await closeProgress(page);

  expect(await cardIds("arbeitsblatt")).toEqual([muedeId]);
  expect((await getCard(muedeId))?.type).toBe("GRAMMAR");
  await expectUnlocked(page, "Grammar");
});

test("a failure unlocks the card type", async ({ page }) => {
  await refuseWork("lesson", openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
  await createPhotoArbeitsblatt();
  await page.goto(page1Of("arbeitsblatt"));
  await expect(cardTypeChoice(page)).toHaveValue("");

  await createFromPhoto(page).click();

  await expect(photoError(page)).toBeVisible();
  await expectUnlocked(page, "Grammar");
});

test("areas confirmed for vocabulary keep the photo waiting", async ({ page }) => {
  await findTranslated({ "das Lied": "dal" });
  await createPhotoArbeitsblatt(eins);
  await openArbeitsblatt(page);
  await cardTypeChoice(page).selectOption("Vocabulary");

  await confirmOnPicture(page);

  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
  await expect(otherCardTypeConfirmed(page)).toBeVisible();
  await expect(createFromPhoto(page)).toBeDisabled();
  await expect(createFromPhoto(page)).toHaveAccessibleDescription(
    "Areas are confirmed for another card type. Reload the page to create grammar cards.",
  );
  await expect(discardPhoto(page)).toBeEnabled();

  await page.reload();

  await expect(createFromPhoto(page)).toBeEnabled();
  await expect(otherCardTypeConfirmed(page)).toHaveCount(0);
});
