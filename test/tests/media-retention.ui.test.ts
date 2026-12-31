// Which audio and pictures are kept, and which are removed, each time the service starts.
import type { Page } from "@playwright/test";
import { answerScenes, drawPicture } from "../ai.ts";
import { pictureColor } from "../app.ts";
import { createSpokenAudio, expectHeard, listen } from "../audio.ts";
import { notification, reviewAddress } from "../audio-making.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardAudio,
  createExampleImage,
  createSource,
  enableModels,
  exampleImageIds,
  findCardAudio,
  getCard,
  setImageCounts,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { greenPicture, redPicture, yellowPicture } from "../pictures.ts";
import { restart } from "../pod.ts";
import { multilingualVoice, testVoiceDe } from "../voices.ts";

const minute = 60 * 1000;

const cardsPath = "/sources/goethe-a1/cards";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
/** The pictures of cards on the page. */
const pictures = (page: Page) => page.getByRole("main").getByRole("figure").getByRole("img");

const startService = () => restart("server");

/** Checks the colours of the pictures on the page, in their order. */
async function expectPictures(page: Page, colors: string[]): Promise<void> {
  await expect(pictures(page)).toHaveCount(colors.length);
  for (const [i, color] of colors.entries()) {
    expect(await pictureColor(pictures(page).nth(i))).toBe(color);
  }
}

/** Deletes the cards `ids` on the Cards page of Goethe A1. */
async function deleteCards(page: Page, ids: string[]): Promise<void> {
  await page.goto(cardsPath);
  for (const id of ids) {
    await page
      .getByRole("table", { name: "Cards", exact: true })
      .getByRole("row")
      .filter({ hasText: id })
      .getByRole("checkbox", { name: "Select card", exact: true })
      .click();
  }
  await button(page, `Delete ${ids.length}`).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(notification(page, `${ids.length} card(s) deleted`)).toBeVisible();
}

test.beforeEach(async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
});

test("removes a picture no card has and keeps what cards have", async ({ page }) => {
  const kept = await createExampleImage({ png: yellowPicture.png });
  await createExampleImage({ png: yellowPicture.png });
  await createVocabularyCard({
    id: "baum",
    word: "Baum",
    wordType: "NOUN",
    hungarian: "fa",
    english: "tree",
    examples: [
      {
        german: "Der Baum ist groß.",
        hungarian: "A fa nagy.",
        english: "The tree is big.",
        chosen: true,
        pictures: [{ id: kept, favourite: true }],
      },
    ],
  });
  await createVocabularyCard({ id: "haus", word: "Haus", readiness: "READY" });
  await createSpokenAudio("haus", [
    { text: "Haus", voiceId: multilingualVoice.id },
    { text: "Haus", voiceId: testVoiceDe.id, isSelected: false },
  ]);
  for (const [id, word, readiness] of [
    ["maus", "Maus", "REVIEWED"],
    ["vogel", "Vogel", "KNOWN"],
    ["katze", "Katze", "DRAFT"],
  ]) {
    await createVocabularyCard({ id, word, readiness });
    await createSpokenAudio(id, [{ text: word }]);
  }
  const allAudio = () => Promise.all(["haus", "maus", "vogel", "katze"].map(cardAudio));
  const audioBefore = await allAudio();
  const baumBefore = await getCard("baum");

  await startService();

  expect(await exampleImageIds()).toEqual([kept]);
  expect(await getCard("baum")).toEqual(baumBefore);
  await page.goto(`${cardsPath}/baum`);
  await expectPictures(page, [yellowPicture.color]);
  const audio = await allAudio();
  expect(audio).toEqual(audioBefore);
  expect(audio.map((ofCard) => ofCard.length)).toEqual([2, 1, 1, 1]);
  expect(audio[0].find(({ isSelected }) => isSelected)?.voiceId).toBe(multilingualVoice.id);
});

test("removes the audio and pictures of deleted cards", async ({ page }) => {
  const yellow = await createExampleImage({ png: yellowPicture.png });
  const red = await createExampleImage({ png: redPicture.png });
  await createVocabularyCard({
    id: "haus",
    word: "Haus",
    wordType: "NOUN",
    hungarian: "ház",
    english: "house",
    due: new Date(Date.now() - minute),
  });
  await createVocabularyCard({ id: "hund", word: "Hund" });
  await createVocabularyCard({
    id: "baum",
    word: "Baum",
    examples: [{ german: "Der Baum ist groß.", chosen: true, pictures: [{ id: yellow, favourite: true }] }],
  });
  await createVocabularyCard({
    id: "schule",
    word: "Schule",
    examples: [{ german: "Die Schule ist groß.", chosen: true, pictures: [{ id: red, favourite: true }] }],
  });
  await createSpokenAudio("haus", [{ text: "Haus" }]);
  const [hundAudio] = await createSpokenAudio("hund", [{ text: "Hund" }]);
  const { heard } = await listen(page);

  await deleteCards(page, ["hund", "schule"]);
  await startService();

  expect(await findCardAudio(hundAudio)).toBeUndefined();
  expect(await exampleImageIds()).toEqual([yellow]);
  await page.goto(`${cardsPath}/baum`);
  await expectPictures(page, [yellowPicture.color]);

  await page.goto("/sources/goethe-a1/study");
  await button(page, "Start study session").click();
  await page
    .getByRole("region", { name: "Flashcard", exact: true })
    .getByRole("heading", { name: "ház", exact: true })
    .click();

  await expectHeard(heard, [{ text: "Haus", state: "ended" }]);
});

test("removes a picture that was never saved", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A student reads a thick book under a tree"]);
  await drawPicture("gpt-image-2.6-flare", greenPicture);
  const yellow = await createExampleImage({ png: yellowPicture.png });
  await createVocabularyCard({
    id: "buch",
    word: "Buch",
    readiness: "IN_REVIEW",
    examples: [{ german: "Das Buch ist interessant.", chosen: true, pictures: [{ id: yellow, favourite: false }] }],
  });
  await page.goto(reviewAddress);
  await button(page, "Add example image").click();
  await expectPictures(page, [yellowPicture.color, greenPicture.color]);
  expect(await exampleImageIds()).toHaveLength(2);

  await page.goto(cardsPath);
  await startService();

  expect(await exampleImageIds()).toEqual([yellow]);
  await page.goto(reviewAddress);
  await expectPictures(page, [yellowPicture.color]);
});

test("removes nothing while there are no cards", async () => {
  const yellow = await createExampleImage({ png: yellowPicture.png });

  await startService();

  expect(await exampleImageIds()).toEqual([yellow]);

  await createVocabularyCard({ id: "baum", word: "Baum" });
  await startService();

  expect(await exampleImageIds()).toEqual([]);
});
