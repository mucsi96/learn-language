// What is heard of the cards while they are studied.
import type { Page } from "@playwright/test";
import { createSpokenAudio, expectHeard, listen, type Reading } from "../audio.ts";
import { anna, signInAsReader } from "../auth.ts";
import { createGrammarCard, createSentenceCard, createVocabularyCard } from "../cards.ts";
import {
  createCard,
  createCardAudio,
  createSource,
  createVoices,
  getPomodoro,
  getReviewLogs,
  rememberedCalls,
  rememberedFrontAudio,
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
const continueToStudy = (page: Page) => page.getByRole("button", { name: "Continue to study", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const cardHeading = (page: Page, name: string) => flashcard(page).getByRole("heading", { name, exact: true });
const shownSentence = (page: Page) => flashcard(page).getByRole("paragraph");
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

const hour = 60 * 60 * 1000;
const day = 24 * hour;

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

/** The vocabulary card haus-haz without examples. */
const haus = { id: "haus-haz", word: "Haus", hungarian: "ház" };
const hausWithExample = {
  ...haus,
  examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
};

/**
 * Adds audio for the four texts of haus-haz with its example, of which "Haus" takes `wordSeconds` and "ház"
 * `translationSeconds`. Returns their ids, the German ones first.
 */
function createHausAudio({ wordSeconds = 0.2, translationSeconds = 0.2 } = {}): Promise<string[]> {
  return createSpokenAudio("haus-haz", [
    { text: "Haus", seconds: wordSeconds },
    { text: "Das Haus ist groß.", seconds: 1 },
    { text: "ház", language: "hu", seconds: translationSeconds },
    { text: "A ház nagy.", language: "hu" },
  ]);
}

/**
 * Adds Goethe A1 with the card haus-haz in review, with audio for its four texts, of which "Haus" takes
 * `seconds`. Front audio is off, so that only the German side is heard. Returns the ids of the audio, the
 * German ones first.
 */
async function createHaus(seconds: number): Promise<string[]> {
  await setFrontAudio(false);
  await createSource(goetheA1);
  await createVocabularyCard({ ...hausWithExample, ...inReview });
  return createHausAudio({ wordSeconds: seconds });
}

/**
 * Adds Goethe A1, which differs from the usual one by `source`, with the new card haus-haz without examples.
 * Returns the ids of its audio for "Haus" and "ház".
 */
async function createPlainHaus(source: Partial<Parameters<typeof createSource>[0]> = {}): Promise<string[]> {
  await createSource({ ...goetheA1, ...source });
  await createVocabularyCard(haus);
  return createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "ház", language: "hu" }]);
}

/** Where the study page asks whether front audio is on. */
const frontAudioChoice = "**/api/study/front-audio";

/** Starts studying Goethe A1 and waits until its card's front `heading` is shown and the front audio choice is known. */
async function studyFront(page: Page, heading: string): Promise<void> {
  await page.goto(studyPath);
  const choice = page.waitForResponse(frontAudioChoice);
  await startButton(page).click();
  await (await choice).finished();
  await expect(cardHeading(page, heading)).toBeVisible();
}

/** The ids of the audio the page asks for from now on, in that order. Audio is asked for before it can be heard. */
function requestedAudio(page: Page): string[] {
  const ids: string[] = [];
  page.on("request", (request) => {
    const id = /\/api\/card-audio\/([^/]+)$/.exec(request.url())?.[1];
    if (id) ids.push(id);
  });
  return ids;
}

/** Holds back what the page asks for at `address` until the returned function is called. */
async function holdBack(page: Page, address: string): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(address, async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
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

/** The vocabulary card test-audio-card with a chosen example. */
const hallo = {
  id: "test-audio-card",
  sourcePageNumber: 9,
  word: "Hallo",
  hungarian: "helló",
  examples: [{ german: "Hallo, wie geht es dir?", hungarian: "Helló, hogy vagy?", chosen: true }],
};

test("reads both sides of a vocabulary card", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(hallo);
  await createSpokenAudio("test-audio-card", [
    { text: "Hallo" },
    { text: "Hallo, wie geht es dir?" },
    { text: "helló", language: "hu" },
    { text: "Helló, hogy vagy?", language: "hu" },
  ]);
  const { heard } = await listen(page);
  await page.goto(studyPath);
  await expect(startButton(page)).toBeVisible();
  expect(heard()).toEqual([]);

  await startButton(page).click();

  await expect(cardHeading(page, "helló")).toBeVisible();
  const front = [
    { text: "helló", language: "hu", state: "ended" },
    { text: "Helló, hogy vagy?", language: "hu", state: "ended" },
  ] as const;
  await expectHeard(heard, [...front]);

  await cardHeading(page, "helló").click();

  await expect(cardHeading(page, "Hallo")).toBeVisible();
  await expectHeard(heard, [
    ...front,
    { text: "Hallo", language: "de", state: "ended" },
    { text: "Hallo, wie geht es dir?", language: "de", state: "ended" },
  ]);
  expect(await rememberedCalls()).toEqual([]);
});

test("reads the back when revealed with a key", async ({ page }) => {
  await createPlainHaus();
  const { heard } = await listen(page);
  await studyFront(page, "ház");
  await expectHeard(heard, [{ text: "ház", state: "ended" }]);

  await page.keyboard.press("Enter");

  await expectHeard(heard, [
    { text: "ház", state: "ended" },
    { text: "Haus", state: "ended" },
  ]);
});

test("the preview of new cards is silent", async ({ page }) => {
  await createPlainHaus({ newCardIntroduction: "TABLE" });
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(page.getByRole("heading", { name: "Meet your new cards", exact: true })).toBeVisible();
  expect(requested).toEqual([]);
  expect(heard()).toEqual([]);

  await continueToStudy(page).click();

  await expect(cardHeading(page, "ház")).toBeVisible();
  await expectHeard(heard, [{ text: "ház", state: "ended" }]);
});

test("reads only the chosen example", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    ...haus,
    forms: ["Häuser"],
    examples: [{ german: "Wir kaufen ein Haus.", hungarian: "Házat veszünk." }, ...hausWithExample.examples],
    ...inReview,
  });
  await createHausAudio();
  await createSpokenAudio("haus-haz", [
    { text: "Wir kaufen ein Haus." },
    { text: "Házat veszünk.", language: "hu" },
  ]);
  const { heard } = await listen(page);

  await studyFront(page, "ház");

  const front = [
    { text: "ház", state: "ended" },
    { text: "A ház nagy.", state: "ended" },
  ] as const;
  await expectHeard(heard, [...front]);

  await flashcard(page).click();

  const both = [...front, { text: "Haus", state: "ended" }, { text: "Das Haus ist groß.", state: "ended" }] as const;
  await expectHeard(heard, [...both]);
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [...both]);
});

test("the front is silent without a Hungarian translation", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "satz-nur", word: "Haus", examples: hausWithExample.examples });
  const [word, sentence] = await createSpokenAudio("satz-nur", [
    { text: "Haus" },
    { text: "Das Haus ist groß." },
    { text: "A ház nagy.", language: "hu" },
  ]);
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await page.goto(studyPath);
  const choice = page.waitForResponse(frontAudioChoice);
  await startButton(page).click();
  await (await choice).finished();
  await expect(shownSentence(page)).toHaveText("A ház nagy.");
  expect(heard()).toEqual([]);

  await flashcard(page).click();

  await expectHeard(heard, [
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ]);
  expect(requested).toEqual([word, sentence]);
});

test("leaves out texts without audio", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ ...hausWithExample, ...inReview });
  await createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "A ház nagy.", language: "hu" }]);
  const { heard } = await listen(page);

  await studyFront(page, "ház");

  await expectHeard(heard, [{ text: "A ház nagy.", state: "ended" }]);

  await flashcard(page).click();

  const both = [
    { text: "A ház nagy.", state: "ended" },
    { text: "Haus", state: "ended" },
  ] as const;
  await expectHeard(heard, [...both]);
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [...both]);
  await expect(errorNotification(page)).toHaveCount(0);
});

test("turning a card over silences the other side", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(hausWithExample);
  await createHausAudio({ wordSeconds: 3, translationSeconds: 3 });
  const { heard } = await listen(page);
  await studyFront(page, "ház");
  await expectHeard(heard, [{ text: "ház", state: "playing" }]);

  await flashcard(page).click();

  await expectHeard(heard, [
    { text: "ház", state: "stopped" },
    { text: "Haus", state: "playing" },
  ]);

  await flashcard(page).click();

  const interrupted = [
    { text: "ház", state: "stopped" },
    { text: "Haus", state: "stopped" },
  ] as const;
  await expectHeard(heard, [...interrupted, { text: "ház", state: "playing" }]);
  const front = [
    { text: "ház", state: "ended" },
    { text: "A ház nagy.", state: "ended" },
  ] as const;
  await expectHeard(heard, [...interrupted, ...front]);

  await flashcard(page).click();

  await expectHeard(heard, [...interrupted, ...front, { text: "Haus", state: "playing" }]);
  await expectHeard(heard, [
    ...interrupted,
    ...front,
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ]);
});

test("reads a card afresh when it comes back", async ({ page }) => {
  await createPlainHaus();
  const { heard } = await listen(page);
  const front = { text: "ház", state: "ended" } as const;
  const back = { text: "Haus", state: "ended" } as const;
  await studyFront(page, "ház");
  await expectHeard(heard, [front]);
  await flashcard(page).click();
  await expectHeard(heard, [front, back]);

  await correctButton(page).click();

  await expect(cardHeading(page, "ház")).toBeVisible();
  await expectHeard(heard, [front, back, front]);

  await flashcard(page).click();

  await expectHeard(heard, [front, back, front, back]);
});

const waysToMoveOn: Record<string, (page: Page) => Promise<void>> = {
  Correct: (page) => correctButton(page).click(),
  "Skip Card": async (page) => {
    await page.getByRole("button", { name: "Card actions", exact: true }).click();
    await menuEntry(page, "Skip Card").click();
  },
};
for (const [way, moveOn] of Object.entries(waysToMoveOn)) {
  test(`moving on silences the card: ${way}`, async ({ page }) => {
    await createSource(goetheA1);
    await createVocabularyCard({ ...hausWithExample, due: new Date(Date.now() - 2 * hour) });
    await createHausAudio({ wordSeconds: 5 });
    await createVocabularyCard({
      id: "baum-fa",
      word: "Baum",
      hungarian: "fa",
      due: new Date(Date.now() - hour),
    });
    await createSpokenAudio("baum-fa", [{ text: "Baum" }, { text: "fa", language: "hu" }]);
    const { heard } = await listen(page);
    await studyFront(page, "ház");
    const front = [
      { text: "ház", state: "ended" },
      { text: "A ház nagy.", state: "ended" },
    ] as const;
    await expectHeard(heard, [...front]);
    await flashcard(page).click();
    await expectHeard(heard, [...front, { text: "Haus", state: "playing" }]);

    await moveOn(page);

    await expect(cardHeading(page, "fa")).toBeVisible();
    await expectHeard(heard, [...front, { text: "Haus", state: "stopped" }, { text: "fa", state: "ended" }]);
  });
}

test("reads slow audio in order once it is there", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(hausWithExample);
  const [, , translation, sentence] = await createHausAudio();
  const answer = await holdBack(page, `**/api/card-audio/${translation}`);
  const { heard } = await listen(page);
  const sentenceAnswer = page.waitForResponse(`**/api/card-audio/${sentence}`);

  await studyFront(page, "ház");

  await (await sentenceAnswer).finished();
  expect(heard()).toEqual([]);

  answer();

  await expectHeard(heard, [
    { text: "ház", state: "ended" },
    { text: "A ház nagy.", state: "ended" },
  ]);
});

test("does not read a side that is gone", async ({ page }) => {
  const [, translation] = await createPlainHaus();
  const answer = await holdBack(page, "**/api/card-audio/*");
  const { heard } = await listen(page);
  const translationRequest = page.waitForRequest(`**/api/card-audio/${translation}`);
  const translationAnswer = page.waitForResponse(`**/api/card-audio/${translation}`);
  await studyFront(page, "ház");
  await translationRequest;

  await flashcard(page).click();

  await expect(cardHeading(page, "Haus")).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  expect(heard()).toEqual([]);

  answer();

  await (await translationAnswer).finished();
  await expectHeard(heard, [{ text: "Haus", state: "ended" }]);
});

test("reads only the back while front audio is off", async ({ page }) => {
  const [word, sentence] = await createHaus(3);
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await studyFront(page, "ház");
  expect(heard()).toEqual([]);

  await flashcard(page).click();
  await expectHeard(heard, [{ text: "Haus", state: "playing" }]);
  await flashcard(page).click();

  await expect(cardHeading(page, "ház")).toBeVisible();
  await expectHeard(heard, [{ text: "Haus", state: "playing" }]);
  const back = [
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ] as const;
  await expectHeard(heard, [...back]);

  await flashcard(page).click();

  await expect(cardHeading(page, "Haus")).toBeVisible();
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [...back]);
  expect(requested).toEqual([word, sentence]);
});

test("front audio turned on applies to the session continued", async ({ page }) => {
  await setFrontAudio(false);
  await createPlainHaus();
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await studyFront(page, "ház");
  expect(requested).toEqual([]);
  expect(heard()).toEqual([]);

  await profileMenu(page).click();
  await menuEntry(page, "Settings").click();
  await page.getByRole("switch", { name: "Front audio", exact: true }).click();
  await expect.poll(rememberedFrontAudio).toBe(0);
  await page.getByRole("link", { name: "Learn language", exact: true }).click();
  await page.getByRole("link", { name: /^Goethe A1/ }).click();
  await continueButton(page).click();

  await expect(cardHeading(page, "ház")).toBeVisible();
  await expectHeard(heard, [{ text: "ház", state: "ended" }]);
});

test("reads the front once the front audio choice has loaded", async ({ page }) => {
  await createPlainHaus();
  const answer = await holdBack(page, frontAudioChoice);
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(cardHeading(page, "ház")).toBeVisible();
  expect(requested).toEqual([]);
  expect(heard()).toEqual([]);

  answer();

  await expectHeard(heard, [{ text: "ház", state: "ended" }]);
});

test("the front stays silent when the front audio choice cannot be loaded", async ({ page }) => {
  const [word] = await createPlainHaus();
  await page.route(frontAudioChoice, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  const { heard } = await listen(page);
  const requested = requestedAudio(page);

  await studyFront(page, "ház");

  await expect(errorNotification(page)).toHaveText([/^An error occurred\.\s*Service unavailable$/]);
  await expect(cardHeading(page, "ház")).toBeVisible();
  expect(heard()).toEqual([]);

  await flashcard(page).click();

  await expectHeard(heard, [{ text: "Haus", state: "ended" }]);
  expect(requested).toEqual([word]);
});

test("permission to read decks is enough to hear cards", async ({ page, context }) => {
  await signInAsReader(context);
  await setFrontAudio(false);
  const [word] = await createPlainHaus();
  const { heard } = await listen(page);
  const requested = requestedAudio(page);

  await studyFront(page, "ház");

  expect(heard()).toEqual([]);
  await expect(errorNotification(page)).toHaveCount(0);

  await flashcard(page).click();

  await expectHeard(heard, [{ text: "Haus", state: "ended" }]);
  expect(requested).toEqual([word]);
  await expect(errorNotification(page)).toHaveCount(0);
});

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

/** The vocabulary card modern, whose word and Hungarian translation are the same, without examples. */
const modern = { id: "modern", word: "modern", hungarian: "modern" };

test("plays the audio in the language of the side", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    ...modern,
    examples: [{ german: "Das ist modern.", hungarian: "Ez modern.", chosen: true }],
  });
  await createSpokenAudio("modern", [
    { text: "modern" },
    { text: "modern", language: "hu" },
    { text: "Das ist modern." },
    { text: "Ez modern.", language: "hu" },
  ]);
  const { heard } = await listen(page);

  await studyFront(page, "modern");

  const front = [
    { text: "modern", language: "hu", state: "ended" },
    { text: "Ez modern.", language: "hu", state: "ended" },
  ] as const;
  await expectHeard(heard, [...front]);

  await flashcard(page).click();

  await expectHeard(heard, [
    ...front,
    { text: "modern", language: "de", state: "ended" },
    { text: "Das ist modern.", language: "de", state: "ended" },
  ]);
});

test("audio of the other language stands in", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(modern);
  await createSpokenAudio("modern", [{ text: "modern" }]);
  const { heard } = await listen(page);

  await studyFront(page, "modern");

  await expectHeard(heard, [{ text: "modern", language: "de", state: "ended" }]);
});

test("does not repeat a text that is on both sides", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ ...modern, ...inReview });
  await createSpokenAudio("modern", [{ text: "modern" }]);
  const { heard } = await listen(page);
  await studyFront(page, "modern");
  const once = [{ text: "modern", language: "de", state: "ended" }] as const;
  await expectHeard(heard, [...once]);

  await flashcard(page).click();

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
  await createVocabularyCard(hallo);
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
  await expect(shownSentence(page)).toHaveText(jedenTag);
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
  await expect(shownSentence(page)).toHaveText(jedenTag);

  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [{ text: jedenTag, state: "ended" }]);
});

/** Adds Speech A1 with the sentence card `card` in review. */
async function createSpeechCard(card: Parameters<typeof createSentenceCard>[0]): Promise<void> {
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({ ...card, ...inReview });
}

/** Starts studying Speech A1 and waits until its card's front is shown and the front audio choice is known. */
async function studySpeechFront(page: Page): Promise<void> {
  await page.goto("/sources/speech-a1/study");
  const choice = page.waitForResponse(frontAudioChoice);
  await startButton(page).click();
  await (await choice).finished();
  await expect(flashcard(page)).toBeVisible();
}

const gutenMorgen = {
  id: "speech-audio-test",
  german: "Guten Morgen, wie geht es Ihnen?",
  hungarian: "Jó reggelt, hogy van?",
  english: "Good morning, how are you?",
};

test("reads both sides of a sentence card", async ({ page }) => {
  await createSpeechCard(gutenMorgen);
  await createSpokenAudio("speech-audio-test", [
    { text: gutenMorgen.german },
    { text: gutenMorgen.hungarian, language: "hu" },
  ]);
  const { heard } = await listen(page);

  await studySpeechFront(page);

  await expect(shownSentence(page)).toHaveText(gutenMorgen.hungarian);
  const front = { text: gutenMorgen.hungarian, language: "hu", state: "ended" } as const;
  await expectHeard(heard, [front]);

  await flashcard(page).getByText(gutenMorgen.hungarian, { exact: true }).click();

  await expect(shownSentence(page)).toHaveText(gutenMorgen.german);
  const both = [front, { text: gutenMorgen.german, language: "de", state: "ended" }] as const;
  await expectHeard(heard, [...both]);
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectHeard(heard, [...both]);
});

test("does not read a sentence that is not chosen", async ({ page }) => {
  await createSpeechCard({ id: "saetze-abend", german: "Guten Abend!", hungarian: "Jó estét!", chosen: false });
  await createSpokenAudio("saetze-abend", [{ text: "Guten Abend!" }, { text: "Jó estét!", language: "hu" }]);
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await studySpeechFront(page);
  expect(heard()).toEqual([]);

  await flashcard(page).click();

  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  expect(requested).toEqual([]);
  expect(heard()).toEqual([]);
});

test("the front of a sentence card is silent while front audio is off", async ({ page }) => {
  await setFrontAudio(false);
  await createSpeechCard({ id: "guten-abend", german: "Guten Abend!", hungarian: "Jó estét!" });
  const [sentence] = await createSpokenAudio("guten-abend", [
    { text: "Guten Abend!" },
    { text: "Jó estét!", language: "hu" },
  ]);
  const { heard } = await listen(page);
  const requested = requestedAudio(page);
  await studySpeechFront(page);
  await expect(shownSentence(page)).toHaveText("Jó estét!");
  expect(heard()).toEqual([]);

  await flashcard(page).click();

  await expectHeard(heard, [{ text: "Guten Abend!", language: "de", state: "ended" }]);
  expect(requested).toEqual([sentence]);
});

test("studies a sentence card without audio", async ({ page }) => {
  await createSpeechCard(gutenMorgen);
  const { heard } = await listen(page);
  await studySpeechFront(page);

  await flashcard(page).getByText(gutenMorgen.hungarian, { exact: true }).click();

  await expect(shownSentence(page)).toHaveText(gutenMorgen.german);
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  expect(heard()).toEqual([]);
  await expect(errorNotification(page)).toHaveCount(0);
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
