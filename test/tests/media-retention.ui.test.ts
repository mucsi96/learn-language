// Which audio and pictures are kept, and which are removed, each time the service starts.
import type { Locator, Page } from "@playwright/test";
import { answerScenes, drawPicture } from "../ai.ts";
import { pictureColor, tableData } from "../app.ts";
import { createSpokenAudio, expectHeard, listen } from "../audio.ts";
import { notification, reviewAddress } from "../audio-making.ts";
import { createSentenceCard, createVocabularyCard } from "../cards.ts";
import {
  cardAudio,
  createExampleImage,
  createReviewLog,
  createSource,
  deleteCard,
  enableModels,
  exampleImageIds,
  findCardAudio,
  getCard,
  getReviewLogs,
  imageCallTimes,
  rememberPictures,
  setImageCounts,
  setImageLimits,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { greenPicture, redPicture, yellowPicture } from "../pictures.ts";
import { restart } from "../pod.ts";
import { multilingualVoice, testVoiceDe } from "../voices.ts";

const minute = 60 * 1000;
const day = 24 * 60 * minute;

const cardsPath = "/sources/goethe-a1/cards";

const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
/** The pictures of cards on the page, or in one of its examples. */
const pictures = (scope: Page | Locator) => scope.getByRole("figure").getByRole("img");
const example = (page: Page, number: number) => page.getByRole("group", { name: `Example ${number}`, exact: true });

const startService = () => restart("server");

/** Checks the colours of the pictures on the page, or in one of its examples, in their order. */
async function expectPictures(scope: Page | Locator, colors: string[]): Promise<void> {
  await expect(pictures(scope)).toHaveCount(colors.length);
  for (const [i, color] of colors.entries()) {
    expect(await pictureColor(pictures(scope).nth(i))).toBe(color);
  }
}

/** Checks which of the pictures on the page, or in one of its examples, are favourites, in their order. */
async function expectFavourites(scope: Page | Locator, favourites: boolean[]): Promise<void> {
  const marks = scope.getByRole("button", { name: "Toggle favorite", exact: true });
  await expect(marks).toHaveCount(favourites.length);
  for (const [i, favourite] of favourites.entries()) {
    await expect(marks.nth(i)).toHaveAttribute("aria-pressed", String(favourite));
  }
}

/** Stores a yellow and a red picture. An example's pictures with only the yellow one as a favourite, and their ids. */
async function createYellowFavouriteAndRed() {
  const yellow = await createExampleImage({ png: yellowPicture.png });
  const red = await createExampleImage({ png: redPicture.png });
  return {
    yellow,
    red,
    pictures: [
      { id: yellow, favourite: true },
      { id: red, favourite: false },
    ],
  };
}

/** Selects the card `id` on the open Cards page. */
async function selectCard(page: Page, id: string): Promise<void> {
  await cardsTable(page)
    .getByRole("row")
    .filter({ hasText: id })
    .getByRole("checkbox", { name: "Select card", exact: true })
    .click();
}

/** Answers the question of the open confirmation with "Yes". */
async function confirm(page: Page): Promise<void> {
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
}

/** Deletes the cards `ids` on the Cards page of Goethe A1. */
async function deleteCards(page: Page, ids: string[]): Promise<void> {
  await page.goto(cardsPath);
  for (const id of ids) {
    await selectCard(page, id);
  }
  await button(page, `Delete ${ids.length}`).click();
  await confirm(page);
  await expect(notification(page, `${ids.length} card(s) deleted`)).toBeVisible();
}

/** Creates the card tisch, whose chosen example has a yellow favourite and a red picture, and returns their ids. */
async function createTisch(readiness: "READY" | "KNOWN"): Promise<string[]> {
  const { yellow, red, pictures } = await createYellowFavouriteAndRed();
  await createVocabularyCard({
    id: "tisch",
    word: "Tisch",
    wordType: "NOUN",
    hungarian: "asztal",
    english: "table",
    readiness,
    examples: [
      {
        german: "Der Tisch ist rund.",
        hungarian: "Az asztal kerek.",
        english: "The table is round.",
        chosen: true,
        pictures,
      },
    ],
  });
  return [yellow, red];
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

test("reviewed and ready cards keep only their favourites", async ({ page }) => {
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  const schule = await createYellowFavouriteAndRed();
  await createVocabularyCard({
    id: "schule",
    word: "Schule",
    wordType: "NOUN",
    hungarian: "iskola",
    english: "school",
    readiness: "REVIEWED",
    examples: [
      {
        german: "Die Schule ist groß.",
        hungarian: "Az iskola nagy.",
        english: "The school is big.",
        chosen: true,
        pictures: schule.pictures,
      },
    ],
  });
  const firstRed = await createExampleImage({ png: redPicture.png });
  const firstYellow = await createExampleImage({ png: yellowPicture.png });
  const firstGreen = await createExampleImage({ png: greenPicture.png });
  const second = await createYellowFavouriteAndRed();
  const thirdRed = await createExampleImage({ png: redPicture.png });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    examples: [
      {
        german: "Wir fahren um zwölf Uhr ab.",
        chosen: true,
        pictures: [
          { id: firstRed, favourite: false },
          { id: firstYellow, favourite: true },
          { id: firstGreen, favourite: true },
        ],
      },
      { german: "Wann fährt der Zug ab?", pictures: second.pictures },
      { german: "Der Bus fährt ab.", pictures: [{ id: thirdRed, favourite: false }] },
    ],
  });
  const wetterGreen = await createExampleImage({ png: greenPicture.png });
  const wetterYellow = await createExampleImage({ png: yellowPicture.png });
  await createSentenceCard({
    id: "wetter-heute",
    german: "Das Wetter ist heute sehr schön.",
    pictures: [
      { id: wetterGreen, favourite: true },
      { id: wetterYellow, favourite: false },
    ],
  });

  await startService();

  expect((await exampleImageIds()).sort()).toEqual(
    [schule.yellow, firstYellow, firstGreen, second.yellow, wetterGreen].sort(),
  );

  await page.goto(`${cardsPath}/schule`);
  await expectPictures(page, [yellowPicture.color]);
  await expectFavourites(page, [true]);

  await page.goto(`${cardsPath}/abfahren-elindulni`);
  await expectPictures(example(page, 1), [yellowPicture.color, greenPicture.color]);
  await expectFavourites(example(page, 1), [true, true]);
  await expectPictures(example(page, 2), [yellowPicture.color]);
  await expectFavourites(example(page, 2), [true]);
  await expect(example(page, 3)).toBeVisible();
  await expectPictures(example(page, 3), []);

  await page.goto("/sources/speech-a1/cards/wetter-heute");
  await expectPictures(page, [greenPicture.color]);
  await expectFavourites(page, [true]);
});

test("a known card loses all its pictures at the next start, not before", async ({ page }) => {
  const stored = await createTisch("READY");
  await page.goto(cardsPath);
  await selectCard(page, "tisch");
  await button(page, "Mark 1 as known").click();
  await expect(notification(page, "1 card(s) marked as known")).toBeVisible();

  await page.goto(`${cardsPath}/tisch`);

  await expectPictures(page, [yellowPicture.color, redPicture.color]);
  expect((await exampleImageIds()).sort()).toEqual(stored.sort());

  await startService();
  await page.reload();

  await expect(example(page, 1)).toBeVisible();
  await expectPictures(page, []);
  expect(await exampleImageIds()).toEqual([]);
});

test("a known card moved back to draft in time keeps its pictures", async ({ page }) => {
  await createTisch("KNOWN");
  await page.goto(cardsPath);
  await page.getByRole("combobox", { name: "Filter by readiness", exact: true }).click();
  await page.getByRole("option", { name: "KNOWN", exact: true }).click();
  await page.keyboard.press("Escape");
  await selectCard(page, "tisch");
  await button(page, "Move 1 to draft").click();
  await confirm(page);
  await expect(notification(page, "1 card(s) moved to draft")).toBeVisible();

  await startService();
  await page.goto(`${cardsPath}/tisch`);

  await expectPictures(page, [yellowPicture.color, redPicture.color]);
  await expectFavourites(page, [true, false]);
});

test("cards in review and drafts keep every picture", async ({ page }) => {
  const buch = await createYellowFavouriteAndRed();
  await createVocabularyCard({
    id: "buch",
    word: "Buch",
    wordType: "NOUN",
    hungarian: "könyv",
    english: "book",
    readiness: "IN_REVIEW",
    examples: [
      {
        german: "Das Buch ist interessant.",
        hungarian: "A könyv érdekes.",
        english: "The book is interesting.",
        chosen: true,
        pictures: buch.pictures,
      },
    ],
  });
  const lampe = await createYellowFavouriteAndRed();
  await createVocabularyCard({
    id: "lampe",
    word: "Lampe",
    readiness: "DRAFT",
    examples: [{ german: "Die Lampe ist hell.", chosen: true, pictures: lampe.pictures }],
  });

  await startService();

  for (const id of ["buch", "lampe"]) {
    await page.goto(`${cardsPath}/${id}`);
    await expectPictures(page, [yellowPicture.color, redPicture.color]);
    await expectFavourites(page, [true, false]);
  }
});

test("a studied card changes only in its pictures", async ({ page }) => {
  const now = Date.now();
  const { yellow, pictures } = await createYellowFavouriteAndRed();
  const schedule = { state: "REVIEW", due: new Date(now + 3 * day), stability: 12.4, difficulty: 5 };
  const firstExample = { german: "Ich gehe in die Schule." };
  const chosenExample = { german: "Die Schule ist groß.", chosen: true };
  const schule = {
    word: "Schule",
    hungarian: "iskola",
    flagged: true,
    ...schedule,
    reps: 5,
    lapses: 1,
    lastReview: new Date(now),
    elapsedDays: 1,
    scheduledDays: 3,
  };
  await createVocabularyCard({
    id: "schule",
    ...schule,
    examples: [firstExample, { ...chosenExample, pictures }],
  });
  for (const review of [new Date(now - day), new Date(now)]) {
    await createReviewLog({ cardId: "schule", rating: 3, review, ...schedule, elapsedDays: 1, scheduledDays: 3 });
  }
  await createSpokenAudio("schule", [{ text: "Schule" }]);
  // The same card as it should be afterwards, with only its favourite picture.
  await createVocabularyCard({
    id: "schule-expected",
    ...schule,
    examples: [firstExample, { ...chosenExample, pictures: [{ id: yellow, favourite: true }] }],
  });
  const expected = { ...(await getCard("schule-expected")), id: "schule" };
  await deleteCard("schule-expected");
  const gradingsBefore = await getReviewLogs("schule");
  const audioBefore = await cardAudio("schule");

  await startService();
  await page.goto(cardsPath);

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "schule",
        Readiness: "READY",
        State: "REVIEW",
        Stability: "12d",
        Reps: "5",
        Lapses: "1",
        Streak: "2",
        "Last review": "Today",
        Score: "100%",
      },
    ]);
  expect(await getCard("schule")).toEqual(expected);
  expect(await getReviewLogs("schule")).toEqual(gradingsBefore);
  expect(await cardAudio("schule")).toEqual(audioBefore);
});

test("removed pictures still count for the daily limit", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await setImageLimits({ daily: 2 });
  await rememberPictures(2);
  const { yellow, pictures } = await createYellowFavouriteAndRed();
  await createVocabularyCard({
    id: "schule",
    word: "Schule",
    readiness: "REVIEWED",
    examples: [{ german: "Die Schule ist groß.", chosen: true, pictures }],
  });

  await startService();

  expect(await exampleImageIds()).toEqual([yellow]);
  expect(await imageCallTimes()).toHaveLength(2);
  await page.goto(`${cardsPath}/schule`);
  await expect(page.getByText("Daily image limit reached (2/2)", { exact: true })).toBeVisible();
});
