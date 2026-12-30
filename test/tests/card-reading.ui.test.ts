// What is heard of the cards while they are studied.
import type { Page } from "@playwright/test";
import { createSpokenAudio, expectHeard, listen, type Reading } from "../audio.ts";
import { anna } from "../auth.ts";
import { createGrammarCard, createVocabularyCard } from "../cards.ts";
import {
  createCard,
  createCardAudio,
  createSource,
  createVoices,
  getPomodoro,
  getReviewLogs,
  setDue,
  setFrontAudio,
  todaySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { multilingualVoice, testVoiceDe } from "../voices.ts";

// A session belongs to the learner's day, which must not end during a test:
// UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const cardHeading = (page: Page, name: string) => flashcard(page).getByRole("heading", { name, exact: true });
const germanSentence = (page: Page) => flashcard(page).getByRole("paragraph");
const gaps = (page: Page) => flashcard(page).getByRole("img", { name: "Gap", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });
const profileMenu = (page: Page) => page.getByRole("button", { name: "Profile menu", exact: true });
const menuEntry = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });

const day = 24 * 60 * 60 * 1000;

const studyPath = "/sources/goethe-a1/study";
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" };

/** The schedule of a card in review, which "Correct" puts off to a later day. */
const inReview = {
  state: "REVIEW",
  stability: 10,
  difficulty: 5,
  reps: 3,
  lastReview: new Date(Date.now() - 10 * day),
};

/**
 * Adds Goethe A1 with the card haus-haz in review, with audio for its four texts, of which "Haus" takes
 * `seconds`. Front audio is off, so that only the German side is heard.
 */
async function createHaus(seconds: number): Promise<void> {
  await setFrontAudio(false);
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    hungarian: "ház",
    examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
    ...inReview,
  });
  await createSpokenAudio("haus-haz", [
    { text: "Haus", seconds },
    { text: "Das Haus ist groß.", seconds: 1 },
    { text: "ház", language: "hu" },
    { text: "A ház nagy.", language: "hu" },
  ]);
}

/** Starts studying Goethe A1 and reveals its card, which then has the heading `word`. */
async function studyRevealed(page: Page, word: string): Promise<void> {
  await page.goto(studyPath);
  await startButton(page).click();
  await flashcard(page).click();
  await expect(cardHeading(page, word)).toBeVisible();
}

/** Studies haus-haz until "Haus", which takes `seconds`, is heard, with "Das Haus ist groß." to follow. */
async function hearHaus(page: Page, seconds = 5): Promise<{ heard: () => Reading[] }> {
  await createHaus(seconds);
  const { heard } = await listen(page);
  await studyRevealed(page, "Haus");
  await expectHeard(heard, [{ text: "Haus", state: "playing" }]);
  return { heard };
}

/**
 * Checks that "Haus" is silent before its end and nothing was heard after it: whatever still played would be
 * heard before haus-haz is, which is revealed once more for that.
 */
async function expectSilenced(page: Page, heard: () => Reading[]): Promise<void> {
  await expectHeard(heard, [{ text: "Haus", state: "stopped" }]);
  await setDue("haus-haz", new Date());
  await page.goto(studyPath);
  await continueButton(page).click();
  await flashcard(page).click();
  await expectHeard(heard, [
    { text: "Haus", state: "stopped" },
    { text: "Haus", state: "playing" },
  ]);
}

test("the sentence waits for the word", async ({ page }) => {
  // Longer than the sentence, which would end first if both were heard at the same time.
  await createHaus(2);
  const { heard } = await listen(page);
  await page.goto(studyPath);
  await startButton(page).click();
  await expect(cardHeading(page, "ház")).toBeVisible();

  await flashcard(page).click();

  await expectHeard(heard, [{ text: "Haus", language: "de", state: "playing" }]);
  await expectHeard(heard, [
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", language: "de", state: "playing" },
  ]);
  await expectHeard(heard, [
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ]);
});

test("plays only the chosen audio, also of a disabled voice", async ({ page }) => {
  await createVoices([
    { voiceId: testVoiceDe.id },
    { voiceId: multilingualVoice.id, isEnabled: false },
  ]);
  await createSource(goetheA1);
  await createVocabularyCard({ id: "haus", word: "Haus", ...inReview });
  await createSpokenAudio("haus", [
    { text: "Haus", voiceId: multilingualVoice.id },
    { text: "Haus", voiceId: testVoiceDe.id, isSelected: false },
  ]);
  const { heard } = await listen(page);

  await studyRevealed(page, "Haus");

  const once = [{ text: "Haus", voice: multilingualVoice.id, state: "ended" }] as const;
  await expectHeard(heard, [...once]);
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [...once]);
});

test("nothing is heard after the last card", async ({ page }) => {
  const { heard } = await hearHaus(page);

  await correctButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expectSilenced(page, heard);
});

test("reads on when saving the grade fails", async ({ page }) => {
  const { heard } = await hearHaus(page, 3);
  await page.route("**/api/study/sessions/*/grades", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await correctButton(page).click();

  await expect(errorNotification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expectHeard(heard, [{ text: "Haus", state: "playing" }]);
  await expectHeard(heard, [
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "playing" },
  ]);
  await expectHeard(heard, [
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ]);
});

test("going home silences the card", async ({ page }) => {
  const { heard } = await hearHaus(page);

  await page.getByRole("link", { name: "Learn language", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Welcome to Learn Language", exact: true })).toBeVisible();
  await expectSilenced(page, heard);
});

test("switching to another source silences the card", async ({ page }) => {
  await createSource(goetheA2);
  const { heard } = await hearHaus(page);

  await page.getByRole("button", { name: "Goethe A1", exact: true }).click();
  await menuEntry(page, "Goethe A2").click();

  await expect(page.getByRole("heading", { name: "Ready to study?", exact: true })).toBeVisible();
  await expectSilenced(page, heard);
});

test("studies a vocabulary card without audio", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "test-audio-card",
    sourcePageNumber: 9,
    word: "Hallo",
    hungarian: "helló",
    examples: [{ german: "Hallo, wie geht es dir?", hungarian: "Helló, hogy vagy?", chosen: true }],
  });
  const { heard } = await listen(page);
  await page.goto(studyPath);

  await startButton(page).click();
  await cardHeading(page, "helló").click();

  await expect(cardHeading(page, "Hallo")).toBeVisible();

  await cardHeading(page, "Hallo").click();

  await expect(cardHeading(page, "helló")).toBeVisible();
  expect(heard()).toEqual([]);
  await expect(errorNotification(page)).toHaveCount(0);
});

const jedenTag = "Ich gehe jeden Tag in die Schule.";

/**
 * Starts studying Grammar A1 with front audio on and its card grammar-test-card in review, which has audio of
 * `seconds` for its sentence, until the front is shown.
 */
async function studyJedenTag(page: Page, seconds: number): Promise<{ heard: () => Reading[] }> {
  await setFrontAudio(true);
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({
    id: "grammar-test-card",
    german: "Ich gehe [jeden] Tag in die Schule.",
    hungarian: "Minden nap iskolába megyek.",
    ...inReview,
  });
  await createSpokenAudio("grammar-test-card", [{ text: jedenTag, seconds }]);
  const { heard } = await listen(page);
  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();
  await expect(gaps(page)).toHaveCount(1);
  return { heard };
}

test("reads a grammar card only after the reveal", async ({ page }) => {
  const { heard } = await studyJedenTag(page, 0.2);
  expect(heard()).toEqual([]);

  // A sound is fetched once, so a front that was read would leave nothing to fetch for the back.
  const fetched = page.waitForRequest("**/api/card-audio/*");
  await flashcard(page).click();

  await fetched;
  await expect(germanSentence(page)).toHaveText(jedenTag);
  await expectHeard(heard, [{ text: jedenTag, language: "de", state: "ended" }]);
});

test("hiding the answer of a grammar card does not interrupt it", async ({ page }) => {
  const { heard } = await studyJedenTag(page, 3);
  await flashcard(page).click();
  await expectHeard(heard, [{ text: jedenTag, state: "playing" }]);

  await flashcard(page).click();

  await expect(gaps(page)).toHaveCount(1);
  await expectHeard(heard, [{ text: jedenTag, state: "playing" }]);
  await expectHeard(heard, [{ text: jedenTag, state: "ended" }]);
});

test("does not read a grammar card twice", async ({ page }) => {
  const { heard } = await studyJedenTag(page, 0.2);
  await flashcard(page).click();
  await expectHeard(heard, [{ text: jedenTag, state: "ended" }]);

  await flashcard(page).click();
  await expect(gaps(page)).toHaveCount(1);
  await flashcard(page).click();
  await expect(germanSentence(page)).toHaveText(jedenTag);

  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [{ text: jedenTag, state: "ended" }]);
});

test("simple cards are silent", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" });
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    ...inReview,
  });
  const { heard } = await listen(page);
  await page.goto("/sources/ckad-prep/study");
  await startButton(page).click();
  await expect(flashcard(page)).toHaveText("What is a Pod?");
  expect(heard()).toEqual([]);

  await flashcard(page).click();

  await expect(flashcard(page).getByText("The smallest deployable unit.", { exact: true })).toBeVisible();
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  expect(heard()).toEqual([]);
  await expect(errorNotification(page)).toHaveCount(0);
});

/** Adds Goethe A1 with the new card haus, which has no translations but a chosen example. */
async function createUntranslatedHaus(): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus",
    word: "Haus",
    examples: [{ german: "Das Haus ist groß.", chosen: true }],
  });
}

test("leaves out audio that cannot be fetched", async ({ page }) => {
  await createUntranslatedHaus();
  const [word] = await createSpokenAudio("haus", [{ text: "Haus" }, { text: "Das Haus ist groß." }]);
  await page.route(`**/api/card-audio/${word}`, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  const { heard } = await listen(page);

  await studyRevealed(page, "Haus");

  await expect(errorNotification(page)).toHaveText([/^An error occurred\.\s*Service unavailable$/]);
  await expectHeard(heard, [{ text: "Das Haus ist groß.", state: "ended" }]);

  await correctButton(page).click();

  await expect.poll(() => getReviewLogs("haus")).toMatchObject([{ rating: 3 }]);
});

test("leaves out audio that cannot be played", async ({ page }) => {
  await createUntranslatedHaus();
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de", sound: Buffer.from("damaged") });
  await createSpokenAudio("haus", [{ text: "Das Haus ist groß." }]);
  const { heard } = await listen(page);

  await studyRevealed(page, "Haus");

  await expectHeard(heard, [{ text: "Das Haus ist groß.", state: "ended" }]);
  await expect(errorNotification(page)).toHaveCount(0);
});

/** Studies the revealed card audio-card, which has audio only for "lernen", until that is heard. */
async function hearLernen(page: Page): Promise<{ heard: () => Reading[] }> {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "audio-card",
    sourcePageNumber: 1,
    word: "lernen",
    wordType: "VERB",
    hungarian: "tanulni",
    english: "learn",
  });
  await createSpokenAudio("audio-card", [{ text: "lernen", seconds: 15 }]);
  const { heard } = await listen(page);
  await page.goto(studyPath);
  await startButton(page).click();
  await cardHeading(page, "tanulni").click();
  await expectHeard(heard, [{ text: "lernen", state: "playing" }]);
  await expect.poll(() => getPomodoro(anna)).toMatchObject({ version: 1 });
  return { heard };
}

/** Chooses the entry `name` in the profile menu. */
async function chooseInProfileMenu(page: Page, name: string): Promise<void> {
  await profileMenu(page).click();
  await menuEntry(page, name).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

test("resetting the Pomodoro does not interrupt the card", async ({ page }) => {
  const { heard } = await hearLernen(page);
  const started = (await getPomodoro(anna))!;
  await setDue("audio-card", new Date(Date.now() + 7 * day));

  await chooseInProfileMenu(page, "Reset Pomodoro");

  await expect.poll(() => getPomodoro(anna)).toEqual({ endsAt: expect.any(Number), version: 2 });
  expect((await getPomodoro(anna))!.endsAt).toBeGreaterThan(started.endsAt!);
  await expect(correctButton(page)).toBeVisible();
  await expect(cardHeading(page, "lernen")).toBeVisible();
  expect(await todaySessionCards("goethe-a1")).toEqual(["audio-card"]);
  expect(heard()).toMatchObject([{ text: "lernen", state: "playing" }]);
});

test("pausing and resuming the Pomodoro does not interrupt the card", async ({ page }) => {
  const { heard } = await hearLernen(page);

  await chooseInProfileMenu(page, "Pause Pomodoro");

  await expect.poll(() => getPomodoro(anna)).toEqual({ remainingMs: expect.any(Number), version: 2 });
  expect(heard()).toMatchObject([{ text: "lernen", state: "playing" }]);

  await chooseInProfileMenu(page, "Resume Pomodoro");

  await expect.poll(() => getPomodoro(anna)).toEqual({ endsAt: expect.any(Number), version: 3 });
  expect(heard()).toMatchObject([{ text: "lernen", state: "playing" }]);
});
