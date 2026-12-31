// Deleting the audio of the cards selected on the Cards page, and what becomes of the cards.
import type { Page } from "@playwright/test";
import { answerSpeech, offerVoices } from "../ai.ts";
import { goWithinApp, sortDirections, tableColumns, tableData } from "../app.ts";
import { createSpokenAudio, expectHeard, listen } from "../audio.ts";
import { createWithAudio, expectSuccess, generateButton, notification, reviewAddress } from "../audio-making.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  audioCallTimes,
  cardAudio,
  cardIds,
  createCardAudio,
  createReviewLog,
  createSource,
  createVoices,
  deleteCard,
  findCardAudio,
  getCard,
  getReviewLogs,
  rememberAudioCalls,
  setAudioLimits,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { accountVoices, multilingualVoice, testVoiceDe } from "../voices.ts";

// A session belongs to the learner's day, which must not end during a test:
// UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const rowCheckbox = (page: Page, id: string) =>
  cardsTable(page)
    .getByRole("row")
    .filter({ hasText: id })
    .getByRole("checkbox", { name: "Select card", exact: true });
const selectAll = (page: Page, count: number) =>
  cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true });
const deleteAudioButton = (page: Page, count: number) =>
  page.getByRole("button", { name: `Delete audio ${count}`, exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });
const errorNotification = (page: Page) => notification(page, "An error occurred.");

const minute = 60 * 1000;
const day = 24 * 60 * minute;

const cardsPath = "/sources/goethe-a1/cards";
const studyPath = "/sources/goethe-a1/study";

/** The identifiers in the table's rows, from top to bottom. */
async function rowIds(page: Page): Promise<string[]> {
  return (await tableData(cardsTable(page))).map((row) => row.ID);
}

/** Opens the Cards page of Goethe A1 and waits for its rows. */
async function openCards(page: Page, ids: string[]): Promise<void> {
  await page.goto(cardsPath);
  await expect.poll(() => rowIds(page)).toEqual(ids);
}

/** Answers the question of the open confirmation with "No" or "Yes". */
async function answer(page: Page, choice: "No" | "Yes"): Promise<void> {
  await confirmation(page).getByRole("button", { name: choice, exact: true }).click();
}

/** Clicks "Delete audio" for the `count` selected cards, confirms it and waits for the message. */
async function deleteAudio(page: Page, count: number): Promise<void> {
  await deleteAudioButton(page, count).click();
  await answer(page, "Yes");
  await expect(notification(page, `Audio deleted for ${count} card(s)`)).toBeVisible();
}

/** Goes to the Cards page of Goethe A1 within the running app and deletes the audio of the card `id`. */
async function deleteAudioOf(page: Page, id: string): Promise<void> {
  await goWithinApp(page, cardsPath);
  await rowCheckbox(page, id).click();
  await deleteAudio(page, 1);
}

/** What the audio of the card `cardId` reads. */
const readTexts = async (cardId: string) => (await cardAudio(cardId)).map(({ text }) => text);

/** Adds the ready cards haus for "Haus" and hund for "Hund", both with audio, haus due first. */
async function createHausAndHund(): Promise<void> {
  await createWithAudio({ id: "haus", word: "Haus", due: new Date(Date.now() - minute) });
  await createWithAudio({ id: "hund", word: "Hund" });
}

test.beforeEach(async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
});

test("deletes the audio of the selected cards after confirmation", async ({ page }) => {
  await createVocabularyCard({
    id: "audio-card-1",
    sourcePageNumber: 9,
    word: "Musik",
    wordType: "NOUN",
    english: "music",
    due: new Date(Date.now() - minute),
  });
  await createVocabularyCard({
    id: "audio-card-2",
    sourcePageNumber: 9,
    word: "Klang",
    wordType: "NOUN",
    english: "sound",
  });
  const audioIds = [
    await createCardAudio({ cardId: "audio-card-1", text: "Musik", language: "de" }),
    await createCardAudio({ cardId: "audio-card-2", text: "Klang", language: "de" }),
    await createCardAudio({ cardId: "audio-card-2", text: "Klang", language: "hu" }),
  ];
  await openCards(page, ["audio-card-1", "audio-card-2"]);

  await rowCheckbox(page, "audio-card-1").click();
  await rowCheckbox(page, "audio-card-2").click();
  await deleteAudioButton(page, 2).click();

  await expect(
    confirmation(page).getByText("Are you sure you want to delete audio for 2 card(s)?", { exact: true }),
  ).toBeVisible();

  await answer(page, "Yes");

  await expect(notification(page, "Audio deleted for 2 card(s)")).toBeVisible();
  expect(await cardIds("goethe-a1")).toEqual(["audio-card-1", "audio-card-2"]);
  expect(await cardAudio("audio-card-1")).toEqual([]);
  expect(await cardAudio("audio-card-2")).toEqual([]);
  expect(await Promise.all(audioIds.map(findCardAudio))).toEqual([undefined, undefined, undefined]);
});

test("declining or dismissing the question keeps the audio", async ({ page }) => {
  await createWithAudio({ id: "haus", word: "Haus" });
  await openCards(page, ["haus"]);

  await rowCheckbox(page, "haus").click();
  await deleteAudioButton(page, 1).click();
  await answer(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "haus")).toBeChecked();
  await expect(notification(page, "Audio deleted for")).toHaveCount(0);

  await deleteAudioButton(page, 1).click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "haus")).toBeChecked();
  expect(await readTexts("haus")).toEqual(["Haus"]);
});

test("deletes chosen and other audio of the selected card only", async ({ page }) => {
  await createVocabularyCard({ id: "haus", word: "Haus", due: new Date(Date.now() - minute) });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de", isSelected: false });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de", voiceId: multilingualVoice.id });
  await createWithAudio({ id: "hund", word: "Hund" });
  await openCards(page, ["haus", "hund"]);

  await rowCheckbox(page, "haus").click();
  await deleteAudio(page, 1);

  expect(await cardAudio("haus")).toEqual([]);
  expect(await readTexts("hund")).toEqual(["Hund"]);
});

test("counts selected cards without audio too", async ({ page }) => {
  await createWithAudio({ id: "haus", word: "Haus", due: new Date(Date.now() - minute) });
  await createVocabularyCard({ id: "hund", word: "Hund" });
  await openCards(page, ["haus", "hund"]);

  await selectAll(page, 2).click();
  await deleteAudio(page, 2);

  await expect(errorNotification(page)).toHaveCount(0);
  expect(await cardAudio("haus")).toEqual([]);
  expect(await cardAudio("hund")).toEqual([]);
});

test("cards keep their readiness and learning progress", async ({ page }) => {
  const now = Date.now();
  const inReview = {
    state: "REVIEW",
    stability: 12.4,
    difficulty: 5,
    due: new Date(now + 3 * day),
  };
  await createWithAudio({ id: "maus", word: "Maus", readiness: "REVIEWED", due: new Date(now) });
  await createWithAudio({ id: "vogel", word: "Vogel", readiness: "KNOWN", due: new Date(now + minute) });
  await createWithAudio({
    id: "haus",
    word: "Haus",
    flagged: true,
    reps: 5,
    lapses: 1,
    lastReview: new Date(now),
    ...inReview,
  });
  for (const review of [new Date(now - day), new Date(now)]) {
    await createReviewLog({ cardId: "haus", rating: 3, review, elapsedDays: 1, scheduledDays: 3, ...inReview });
  }
  const remembered = async () => ({
    cards: await Promise.all(["haus", "maus", "vogel"].map(getCard)),
    gradings: await getReviewLogs("haus"),
  });
  const before = await remembered();
  await openCards(page, ["maus", "haus"]);
  await page.getByRole("combobox", { name: "Filter by readiness", exact: true }).click();
  await page.getByRole("option", { name: "KNOWN", exact: true }).click();
  await page.keyboard.press("Escape");

  await selectAll(page, 3).click();
  await deleteAudio(page, 3);

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([
      { ID: "maus", Readiness: "REVIEWED" },
      { ID: "vogel", Readiness: "KNOWN" },
      { ID: "haus", Readiness: "READY" },
    ]);
  expect((await tableData(cardsTable(page))).at(-1)).toEqual({
    ID: "haus",
    Readiness: "READY",
    State: "REVIEW",
    Stability: "12d",
    Reps: "5",
    Lapses: "1",
    Streak: "2",
    "Last review": "Today",
    Score: "100%",
  });
  expect(await remembered()).toEqual(before);
  expect(before.cards[0]).toMatchObject({ flagged: true, due: inReview.due });
  for (const id of ["haus", "maus", "vogel"]) {
    expect(await cardAudio(id)).toEqual([]);
  }
});

test("deleting audio does not free the daily limit", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id }]);
  await setAudioLimits({ daily: 2 });
  await rememberAudioCalls(2);
  await createWithAudio({ id: "haus", word: "Haus" });
  await openCards(page, ["haus"]);

  await rowCheckbox(page, "haus").click();
  await deleteAudio(page, 1);
  await goWithinApp(page, reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await expect(generateButton(page)).toBeDisabled();
  await expect(page.getByText("Daily audio limit reached (2/2 used, 1 needed)", { exact: true })).toBeVisible();
  expect(await audioCallTimes()).toHaveLength(2);
});

test("audio is made anew with another voice", async ({ page }) => {
  await offerVoices(accountVoices);
  await answerSpeech();
  await createVoices([{ voiceId: testVoiceDe.id, isEnabled: false }, { voiceId: multilingualVoice.id }]);
  await createVocabularyCard({
    id: "haus",
    word: "Haus",
    examples: [{ german: "Das Haus ist groß.", chosen: true }],
  });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de" });
  await createCardAudio({ cardId: "haus", text: "Das Haus ist groß.", language: "de" });
  const counting = page.waitForResponse("**/api/cards/missing-audio");
  await page.goto(reviewAddress);
  await (await counting).finished();
  await expect(page.getByRole("heading", { level: 1, name: "Cards In Review", exact: true })).toBeVisible();
  await expect(generateButton(page)).toHaveCount(0);

  await deleteAudioOf(page, "haus");
  await goWithinApp(page, reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");

  await generateButton(page).click();

  await expectSuccess(page, 1);
  expect((await cardAudio("haus")).map(({ text, voiceId }) => [text, voiceId])).toEqual([
    ["Das Haus ist groß.", multilingualVoice.id],
    ["Haus", multilingualVoice.id],
  ]);
  expect((await getCard("haus"))?.readiness).toBe("READY");
});

test("a started session goes on in silence", async ({ page }) => {
  await createVocabularyCard({ id: "haus-haz", word: "Haus", hungarian: "ház" });
  await createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "ház", language: "hu" }]);
  const { heard } = await listen(page);
  const cardHeading = (name: string) =>
    page.getByRole("region", { name: "Flashcard", exact: true }).getByRole("heading", { name, exact: true });
  await page.goto(studyPath);
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  const heardBefore = [{ text: "ház", state: "ended" }] as const;
  await expectHeard(heard, [...heardBefore]);

  await deleteAudioOf(page, "haus-haz");
  const requested: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/card-audio/")) requested.push(request.url());
  });
  await goWithinApp(page, studyPath);
  await page.getByRole("button", { name: "Continue study session", exact: true }).click();

  await expect(cardHeading("ház")).toBeVisible();
  await expectHeard(heard, [...heardBefore]);

  await cardHeading("ház").click();

  await expect(cardHeading("Haus")).toBeVisible();
  await expectHeard(heard, [...heardBefore]);
  expect(requested).toEqual([]);
  await expect(errorNotification(page)).toHaveCount(0);
});

test("cards stay in the table with its filters and sorting", async ({ page }) => {
  const now = Date.now();
  await createWithAudio({ id: "haus-1", word: "Haus", reps: 2, due: new Date(now - day) });
  await createWithAudio({ id: "haus-2", word: "Hausboot", reps: 5, due: new Date(now) });
  await createWithAudio({ id: "baum-1", word: "Baum", reps: 7, due: new Date(now + minute) });
  await openCards(page, ["haus-1", "haus-2", "baum-1"]);
  const idFilter = page.getByRole("textbox", { name: "Filter by ID", exact: true });
  const reps = cardsTable(page).getByRole("columnheader", { name: "Reps", exact: true }).getByRole("button");
  await idFilter.fill("haus");
  await reps.click();
  await reps.click();
  await expect.poll(() => rowIds(page)).toEqual(["haus-2", "haus-1"]);

  await selectAll(page, 2).click();
  await deleteAudio(page, 2);

  await expect(page.getByRole("button", { name: /^Delete audio/ })).toHaveCount(0);
  await expect.poll(() => rowIds(page)).toEqual(["haus-2", "haus-1"]);
  await expect(rowCheckbox(page, "haus-1")).toBeChecked({ checked: false });
  await expect(rowCheckbox(page, "haus-2")).toBeChecked({ checked: false });
  await expect(selectAll(page, 2)).toBeChecked({ checked: false });
  await expect(idFilter).toHaveValue("haus");
  expect(await sortDirections(cardsTable(page))).toEqual({ Reps: "descending" });
  expect(await readTexts("baum-1")).toEqual(["Baum"]);
});

test("a failed deletion of audio changes nothing", async ({ page }) => {
  await createHausAndHund();
  const before = [await cardAudio("haus"), await cardAudio("hund")];
  await openCards(page, ["haus", "hund"]);
  await page.route("**/api/cards/delete-audio", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await selectAll(page, 2).click();
  await deleteAudioButton(page, 2).click();
  await answer(page, "Yes");

  await expect(errorNotification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(notification(page, "Audio deleted for")).toHaveCount(0);
  await expect(rowCheckbox(page, "haus")).toBeChecked();
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(deleteAudioButton(page, 2)).toBeEnabled();
  expect(before.map((audio) => audio.length)).toEqual([1, 1]);
  expect([await cardAudio("haus"), await cardAudio("hund")]).toEqual(before);
});

test("deletes the other audio when a card was deleted meanwhile", async ({ page }) => {
  await createHausAndHund();
  await openCards(page, ["haus", "hund"]);
  await selectAll(page, 2).click();
  await expect(deleteAudioButton(page, 2)).toBeVisible();
  await deleteCard("hund");

  await deleteAudio(page, 2);

  await expect(errorNotification(page)).toHaveCount(0);
  expect(await cardAudio("haus")).toEqual([]);
  expect(await getCard("hund")).toBeUndefined();
});
