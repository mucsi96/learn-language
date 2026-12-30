// Cards that become ready by having their audio made join today's session of their source.
import type { Page } from "@playwright/test";
import { aiRequests, answerSpeech, holdSpeech, offerVoices, refuseSpeech, releaseSpeech } from "../ai.ts";
import { goWithinApp } from "../app.ts";
import {
  closeDialog,
  createBothVoices,
  createReviewed,
  createWithAudio,
  expectSuccess,
  failures,
  generateAudio,
  generateButton,
  germanVoice,
  mark,
  notification,
  notifications,
  readiness,
  reviewAddress,
} from "../audio-making.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardAudio,
  createBookSource,
  createSource,
  createStudySession,
  createVoices,
  rememberedCalls,
  studySessionCount,
  todaySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createTodaySession } from "../study.ts";
import { accountVoices } from "../voices.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
test.use({ timezoneId: new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC" });

const studyAddress = "/sources/goethe-a1/study";

const readyToStudy = (page: Page) => page.getByRole("heading", { name: "Ready to study?", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const cardHeading = (page: Page, name: string) =>
  page.getByRole("region", { name: "Flashcard", exact: true }).getByRole("heading", { name, exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });

/** The moment `days` days ago, or to come when negative. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

const lesen = { id: "lesen", word: "lesen", hungarian: "olvasni", due: daysAgo(1) };
const laufen = { id: "laufen", word: "laufen", hungarian: "futni", due: daysAgo(4) };
const verstehen = { id: "verstehen", word: "verstehen", hungarian: "érteni", due: daysAgo(1) };
const sprechen = { id: "sprechen", word: "sprechen", hungarian: "beszélni", due: daysAgo(1) };
const haus = { id: "haus", word: "Haus", hungarian: "ház", due: daysAgo(1) };
const hausHaz = { ...haus, id: "haus-haz" };
const hundKutya = { id: "hund-kutya", word: "Hund", hungarian: "kutya", due: daysAgo(1) };

/** The progress of a card in the review state, last graded 3 days ago. */
const inReviewState = { state: "REVIEW", stability: 10, difficulty: 5, reps: 3, lastReview: daysAgo(3) };

/** Adds Goethe A1, without a learning partner and with room for 50 cards a day, all of which can be new. */
const createGoetheA1 = (limits: { cardLimit?: number; newCardLimit?: number } = {}) =>
  createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY", ...limits });

/** Starts today's session of Goethe A1 on its study page. */
async function startStudying(page: Page): Promise<void> {
  await page.goto(studyAddress);
  await startButton(page).click();
}

/** Reveals the shown card, whose front is `front`, and grades it. */
async function grade(page: Page, front: string, answer: "Correct" | "Incorrect"): Promise<void> {
  const button = page.getByRole("button", { name: answer, exact: true });
  await cardHeading(page, front).click();
  await button.click();
  // The buttons stay until the grading is saved and the next card is asked for.
  await expect(button).toHaveCount(0);
}

test.beforeEach(async () => {
  await offerVoices(accountVoices);
  await answerSpeech();
});

test("a new card joins the session of its source", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio({ ...lesen, id: "existing-card" });
  await createReviewed({
    ...verstehen,
    id: "new-card",
    examples: [{ german: "Ich verstehe Deutsch.", hungarian: "Értem a németet.", chosen: true }],
  });
  await createTodaySession("goethe-a1", ["existing-card"]);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await todaySessionCards("goethe-a1")).toEqual(["existing-card", "new-card"]);
});

test("without a session today none is started", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createReviewed({
    ...verstehen,
    id: "verstehen-erteni",
    examples: [{ german: "Ich verstehe Deutsch.", hungarian: "Értem a németet.", chosen: true }],
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(1);
  expect(await studySessionCount("goethe-a1")).toBe(0);

  await page.goto(studyAddress);

  await expect(readyToStudy(page)).toBeVisible();
});

test("studying goes on with the card that joined", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio({ ...lesen, id: "existing-card", ...inReviewState });
  await createReviewed({ ...verstehen, id: "new-card" });
  await startStudying(page);
  await grade(page, "olvasni", "Correct");
  await expect(allCaughtUp(page)).toBeVisible();

  // Without loading the app afresh, which would forget that nothing was left.
  await goWithinApp(page, reviewAddress);
  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await generateButton(page).click();
  await expectSuccess(page, 1);
  await goWithinApp(page, studyAddress);
  await continueButton(page).click();

  await expect(cardHeading(page, "érteni")).toBeVisible();
});

test("every card joins the session of its own source", async ({ page }) => {
  await createBothVoices();
  const due = daysAgo(2);
  for (const { id, name, languageLevel, ready, reviewed } of [
    {
      id: "goethe-a1",
      name: "Goethe A1",
      languageLevel: "A1",
      ready: { id: "lesen", word: "lesen" },
      reviewed: { id: "verstehen", word: "verstehen", hungarian: "érteni" },
    },
    {
      id: "goethe-a2",
      name: "Goethe A2",
      languageLevel: "A2",
      ready: { id: "laufen", word: "laufen" },
      reviewed: { id: "sprechen", word: "sprechen", hungarian: "beszélni" },
    },
    {
      id: "goethe-b1",
      name: "Goethe B1",
      languageLevel: "B1",
      ready: { id: "gehen", word: "gehen" },
      reviewed: { id: "hoeren", word: "hören", hungarian: "hallani" },
    },
  ]) {
    await createSource({ id, name, languageLevel, cardTypes: "VOCABULARY" });
    await createWithAudio({ ...ready, sourceId: id, due });
    await createReviewed({ ...reviewed, sourceId: id, due });
  }
  await createTodaySession("goethe-a1", ["lesen"]);
  await createTodaySession("goethe-a2", ["laufen"]);
  await createStudySession({ id: "yesterday", sourceId: "goethe-b1", createdAt: daysAgo(1), cardIds: ["gehen"] });

  await generateAudio(page, 3);

  await expectSuccess(page, 3);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "verstehen"]);
  expect(await todaySessionCards("goethe-a2")).toEqual(["laufen", "sprechen"]);

  await page.goto("/sources/goethe-b1/study");

  await expect(readyToStudy(page)).toBeVisible();
});

test("a reviewed card that fails joins only when its audio is made", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio(lesen);
  await createReviewed(hausHaz);
  await createReviewed(hundKutya);
  await createTodaySession("goethe-a1", ["lesen"]);
  await refuseSpeech(["kutya"]);

  await generateAudio(page, 2);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "haus-haz"]);

  await closeDialog(page);
  await refuseSpeech([]);
  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await generateButton(page).click();

  // The message of the first click may still be shown, so it does not tell when the card has joined.
  await expect.poll(() => todaySessionCards("goethe-a1")).toEqual(["lesen", "haus-haz", "hund-kutya"]);
});

test("a ready card that fails joins beside one that succeeds", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio(lesen);
  await createReviewed(hausHaz);
  await createVocabularyCard(hundKutya);
  await createTodaySession("goethe-a1", ["lesen"]);
  await refuseSpeech(["kutya"]);

  await generateAudio(page, 2);

  await expectSuccess(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  expect(await readiness("hund-kutya")).toBe("READY");
  expect(await cardAudio("hund-kutya")).toEqual([]);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "haus-haz", "hund-kutya"]);
});

test("no card joins when none got its audio", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio(lesen);
  await createVocabularyCard(hundKutya);
  await createTodaySession("goethe-a1", ["lesen"]);
  await refuseSpeech(["kutya"]);

  await generateAudio(page, 1);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  await expect(notification(page, "Audio generated successfully")).toHaveCount(0);
  expect(await readiness("hund-kutya")).toBe("READY");
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen"]);
});

test("a card due later joins but is neither counted nor shown", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createVocabularyCard(hausHaz);
  await createWithAudio(lesen);
  await createVocabularyCard({ ...hundKutya, ...inReviewState, due: daysAgo(-3) });
  await createTodaySession("goethe-a1", ["haus-haz", "lesen"]);

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await todaySessionCards("goethe-a1")).toEqual(["haus-haz", "lesen", "hund-kutya"]);

  await closeDialog(page);
  await page.getByRole("link", { name: "Learn language", exact: true }).click();

  const counts = page.getByRole("link", { name: "Goethe A1", exact: true }).getByRole("listitem");
  await expect(counts).toHaveCount(1);
  await expect(counts).toHaveAccessibleName("New");
  await expect(counts).toHaveText("2");

  await page.goto(studyAddress);
  await continueButton(page).click();
  // A new card comes back once after its first "Correct". Each card is graded by its
  // front, so "kutya" in between would stop the test.
  for (const front of ["ház", "olvasni", "ház", "olvasni"]) await grade(page, front, "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
});

test("joining cards come last, in the order of their identifiers", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio({ ...lesen, due: daysAgo(5) });
  await createWithAudio(laufen);
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await createReviewed(sprechen);
  await startStudying(page);
  await grade(page, "olvasni", "Incorrect");
  await expect(cardHeading(page, "futni")).toBeVisible();

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await todaySessionCards("goethe-a1")).toEqual(["laufen", "lesen", "sprechen", "verstehen"]);
});

test("joining cards that are not new come before new ones", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 50, newCardLimit: 50 });
  await createWithAudio({ ...lesen, due: daysAgo(4) });
  await createReviewed({ ...haus, due: daysAgo(3) });
  await createVocabularyCard({ ...sprechen, ...inReviewState });
  await createTodaySession("goethe-a1", ["lesen"]);

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "sprechen", "haus"]);
});

test("only one card joins when one place is left", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 50, newCardLimit: 50 });
  const words = Array.from({ length: 49 }, (_, index) => `wort${index}`);
  for (const word of words) await createWithAudio({ id: word, word, due: daysAgo(3) });
  await createReviewed({ ...verstehen, id: "new-card-1" });
  await createReviewed({ ...sprechen, id: "new-card-2", due: daysAgo(2) });
  await createTodaySession("goethe-a1", words);

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(1);
  expect(await todaySessionCards("goethe-a1")).toEqual([...words, "new-card-1"]);
  expect(await readiness("new-card-2")).toBe("READY");
});

test("every card joins the session of a source without limits", async ({ page }) => {
  await createBothVoices();
  await createBookSource({ id: "level-book", name: "Level Book" });
  const words = Array.from({ length: 50 }, (_, index) => `wort${index}`);
  for (const word of words) {
    await createWithAudio({ id: word, sourceId: "level-book", word, hungarian: `${word} magyarul`, due: daysAgo(3) });
  }
  await createReviewed({ ...hausHaz, sourceId: "level-book" });
  await createReviewed({ ...hundKutya, sourceId: "level-book" });
  await createTodaySession("level-book", words);

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await todaySessionCards("level-book")).toEqual([...words, "haus-haz", "hund-kutya"]);
});

test("cards already done today keep their places", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 1, newCardLimit: 50 });
  await createWithAudio({ ...lesen, ...inReviewState });
  await createReviewed(verstehen);
  await startStudying(page);
  await grade(page, "olvasni", "Correct");
  await expect(allCaughtUp(page)).toBeVisible();

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readiness("verstehen")).toBe("READY");
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen"]);
});

test("only cards still new count for the new-card limit", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 50, newCardLimit: 2 });
  await createWithAudio({ ...lesen, due: daysAgo(5) });
  await createWithAudio(laufen);
  await createReviewed(sprechen);
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await startStudying(page);
  await grade(page, "olvasni", "Correct");
  await expect(cardHeading(page, "futni")).toBeVisible();

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await todaySessionCards("goethe-a1")).toEqual(["laufen", "lesen", "sprechen"]);
  expect(await readiness("verstehen")).toBe("READY");
});

test("the card limit is applied before the new-card limit", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 3, newCardLimit: 1 });
  await createWithAudio({ ...lesen, ...inReviewState, due: daysAgo(4) });
  await createReviewed({ ...haus, due: daysAgo(2) });
  await createReviewed({ ...sprechen, due: daysAgo(3) });
  await createVocabularyCard({ ...verstehen, ...inReviewState });
  await createTodaySession("goethe-a1", ["lesen"]);

  await generateAudio(page, 3);

  await expectSuccess(page, 3);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "haus"]);
  expect(await readiness("sprechen")).toBe("READY");
  expect(await readiness("verstehen")).toBe("READY");
});

test("a card due later takes the last place", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 2, newCardLimit: 50 });
  await createWithAudio(lesen);
  await createVocabularyCard({ ...haus, ...inReviewState, due: daysAgo(-3) });
  await createReviewed(sprechen);
  await createTodaySession("goethe-a1", ["lesen"]);

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "haus"]);
  expect(await readiness("sprechen")).toBe("READY");
});

test("a limit raised since the session started counts", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1({ cardLimit: 1, newCardLimit: 50 });
  await createWithAudio(lesen);
  await createReviewed(verstehen);
  await createTodaySession("goethe-a1", ["lesen"]);

  await page.goto("/sources");
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await dialog.getByRole("spinbutton", { name: "Card Limit", exact: true }).fill("2");
  await dialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen", "verstehen"]);
});

test("a failure to join is not reported and keeps the audio", async ({ page }) => {
  await createBothVoices();
  await createGoetheA1();
  await createWithAudio(lesen);
  await createReviewed(verstehen);
  await createTodaySession("goethe-a1", ["lesen"]);
  let refused = 0;
  await page.route("**/api/study/sessions/today/cards", (route) => {
    refused++;
    return route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(refused).toBe(1);
  await expect(failures(page)).toHaveCount(0);
  await expect(notification(page, "An error occurred.")).toHaveCount(0);
  expect(await readiness("verstehen")).toBe("READY");
  expect(await cardAudio("verstehen")).toMatchObject([
    { text: "verstehen", language: "de" },
    { text: "érteni", language: "hu" },
  ]);
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen"]);
});

test("no card joins when the page is reloaded before all are finished", async ({ page }) => {
  await createVoices([germanVoice]);
  await createGoetheA1();
  await createWithAudio({ id: "lesen", word: "lesen", due: daysAgo(3) });
  await createReviewed({ id: "haus", word: "Haus", due: daysAgo(2) });
  await createReviewed({ id: "hund", word: "Hund", due: daysAgo(1) });
  await createTodaySession("goethe-a1", ["lesen"]);
  await holdSpeech("Hund");
  await generateAudio(page, 2);
  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Completed. Haus: Done");
  await expect.poll(aiRequests).toHaveLength(2);

  await page.reload();

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await releaseSpeech("Hund");
  // The call goes on without the learner and is logged once it is answered.
  await expect.poll(rememberedCalls).toHaveLength(2);
  expect(await readiness("haus")).toBe("READY");
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen"]);
});
