import type { Page } from "@playwright/test";
import {
  aiRequests,
  answerSpeech,
  failVoices,
  holdSpeech,
  offerVoices,
  refuseWork,
  releaseSpeech,
} from "../ai.ts";
import { timeZoneWhereItIs } from "../app.ts";
import { createSpokenAudio, expectHeard, listen } from "../audio.ts";
import { createGrammarCard, createVocabularyCard, type CardExample } from "../cards.ts";
import {
  createCard,
  createSource,
  createVoices,
  getReviewLogs,
  rememberedCalls,
  setFrontAudio,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { billingReason, billingRefusals } from "../provider-billing.ts";
import { accountVoices, geminiModel, kore, multilingualVoice, testVoiceDe, testVoiceHu } from "../voices.ts";

// The cards due now are then always due on the learner's today.
test.use({ timezoneId: timeZoneWhereItIs(12).timezoneId });

const loadingFailure = "Failed to load voice configurations. Please try again.";

const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const menuEntry = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });

const dialog = (page: Page) => page.getByRole("dialog", { name: "Voice Selection", exact: true });
/** The dialog's own heading and those of its languages, from top to bottom. */
const headings = (page: Page) => dialog(page).getByRole("heading");
/** Every voice the dialog lists, or only those under the heading `language`. */
const voices = (page: Page, language?: "Hungarian" | "German") =>
  dialog(page)
    .getByRole("list", language && { name: language, exact: true })
    .getByRole("listitem");
const voice = (page: Page, name: string) => dialog(page).getByText(name, { exact: true });
/** The button that has the voice read the card. */
const voiceButton = (page: Page, name: string) =>
  dialog(page).getByRole("button", { name: `Voice: ${name}`, exact: true });
const placeholders = (page: Page) => dialog(page).getByRole("status", { name: "Loading voices", exact: true });
const failure = (page: Page) => dialog(page).getByText(loadingFailure, { exact: true });
const cancelButton = (page: Page) => dialog(page).getByRole("button", { name: "Cancel", exact: true });

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };

/** The ids of "Voice A" and "Voice B", the first voices added after the reset. */
const [voiceA, voiceB] = [1, 2];

/** Adds the German voice "Voice A", which is Test Voice DE. */
function createVoiceA(): Promise<void> {
  return createVoices([{ voiceId: testVoiceDe.id, displayName: "Voice A" }]);
}

/** Adds the German voices "Voice A", which is Test Voice DE, and "Voice B", which is Multilingual Voice. */
async function createVoicesAAndB(): Promise<void> {
  await createVoiceA();
  await createVoices([{ voiceId: multilingualVoice.id, displayName: "Voice B" }]);
}

const hausSentence = { german: "Das Haus ist groß.", chosen: true };

/** Adds Goethe A1 with only the vocabulary card haus, due now, without translations and by default without examples. */
async function createHaus(...examples: CardExample[]): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "haus", word: "Haus", examples });
}

/** Adds Goethe A1 with only the vocabulary card haus-haz, due now. */
async function createHausHaz(): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "haus-haz", word: "Haus", hungarian: "ház" });
}

/** Studies the source and reveals its only card, whose front shows `front`. */
async function revealCard(page: Page, sourceId: string, front: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await flashcard(page).getByRole("heading", { name: front, exact: true }).click();
  await expect(correctButton(page)).toBeVisible();
}

/** Studies the card haus and reveals it. */
async function revealHaus(page: Page): Promise<void> {
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
}

/** Opens the dialog of the revealed card. */
async function openVoiceSelection(page: Page): Promise<void> {
  await cardActions(page).click();
  await menuEntry(page, "Voice Selection").click();
  await expect(dialog(page)).toBeVisible();
}

/** Holds back the voices for a card until the returned function is called. */
async function holdBackCardVoices(page: Page): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/card/voices?*", async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

test("a simple card has no voice to choose", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1" });
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await page.goto("/sources/ckad-prep/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await flashcard(page).click();

  await cardActions(page).click();

  await expect(menuEntry(page, "Skip Card")).toBeVisible();
  await expect(menuEntry(page, "Ask AI")).toBeVisible();
  await expect(menuEntry(page, "Voice Selection")).toHaveCount(0);
});

test("offers only enabled voices, grouped by language", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "Enabled German Voice" },
    { voiceId: testVoiceHu.id, language: "hu", displayName: "Enabled Hungarian Voice" },
    {
      voiceId: multilingualVoice.id,
      model: "eleven_turbo_v2_5",
      displayName: "Disabled German Voice",
      isEnabled: false,
    },
  ]);
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "voice-selection-test",
    sourcePageNumber: 9,
    word: "Haus",
    hungarian: "ház",
    english: "house",
    examples: [{ german: "Das ist ein Haus.", hungarian: "Ez egy ház.", chosen: true }],
  });
  await revealCard(page, "goethe-a1", "ház");

  await openVoiceSelection(page);

  await expect(headings(page)).toHaveText(["Voice Selection", "Hungarian", "German"]);
  await expect(voices(page, "Hungarian")).toHaveText([/Enabled Hungarian Voice/]);
  await expect(voices(page, "Hungarian")).toContainText("eleven_v3");
  await expect(voices(page, "German")).toHaveText([/Enabled German Voice/]);
  await expect(voices(page, "German")).toContainText("eleven_v3");
  await expect(voice(page, "Disabled German Voice")).toHaveCount(0);
});

test("orders voices by name and leaves out those without a gender", async ({ page }) => {
  await offerVoices(accountVoices);
  await setFrontAudio(false);
  await createVoices([
    { voiceId: "voice-1", displayName: "Zora", gender: "female" },
    { voiceId: "voice-2", displayName: "Anna", gender: "male" },
    { voiceId: "voice-3", displayName: "Mia", gender: null },
    { voiceId: "voice-4", language: "hu", displayName: "Bea", gender: "female" },
  ]);
  await createHausHaz();
  await revealCard(page, "goethe-a1", "ház");

  await openVoiceSelection(page);

  await expect(voices(page, "Hungarian")).toHaveText([/Bea/]);
  await expect(voices(page, "German")).toHaveText([/Anna/, /Zora/]);
});

test("offers only German voices for a grammar card", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "German Voice" },
    { voiceId: testVoiceHu.id, language: "hu", displayName: "Hungarian Voice" },
  ]);
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({
    id: "hund-laeuft",
    german: "Der Hund [läuft] schnell.",
    hungarian: "A kutya gyorsan fut.",
  });
  await page.goto("/sources/grammar-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await expect(flashcard(page)).toContainText("Der Hund");
  await flashcard(page).click();

  await openVoiceSelection(page);

  await expect(voices(page, "German")).toHaveText([/German Voice/]);
  await expect(headings(page)).toHaveText(["Voice Selection", "German"]);
  await expect(voice(page, "Hungarian Voice")).toHaveCount(0);
});

test("lists nothing without voices", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "voice-selection-empty-test",
    sourcePageNumber: 9,
    word: "Auto",
    hungarian: "autó",
    examples: [{ german: "Das ist ein Auto.", hungarian: "Ez egy autó.", chosen: true }],
  });
  await revealCard(page, "goethe-a1", "autó");

  // Until they are loaded, there is no voice to see either.
  const loaded = page.waitForResponse("**/api/card/voices?*");
  await openVoiceSelection(page);
  expect((await loaded).ok()).toBe(true);

  await expect(placeholders(page)).toHaveCount(0);
  await expect(headings(page)).toHaveText(["Voice Selection"]);
  await expect(cancelButton(page)).toBeVisible();
  await expect(voices(page)).toHaveCount(0);
  await expect(failure(page)).toHaveCount(0);
});

test("placeholders stand in while the voices load", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id, displayName: "German Voice" }]);
  await createHausHaz();
  const answer = await holdBackCardVoices(page);
  await revealCard(page, "goethe-a1", "ház");

  await openVoiceSelection(page);

  await expect(placeholders(page)).toBeVisible();
  await expect(cancelButton(page)).toBeEnabled();

  answer();

  await expect(voice(page, "German Voice")).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
});

test("tells that the voices cannot be loaded and tries again", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, displayName: "German Voice" }]);
  await createHausHaz();
  await failVoices();
  await revealCard(page, "goethe-a1", "ház");

  await openVoiceSelection(page);

  await expect(failure(page)).toBeVisible();
  await expect(errorNotification(page)).toHaveText(/^An error occurred\./);
  await expect(voice(page, "German Voice")).toHaveCount(0);

  await cancelButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
  await offerVoices(accountVoices);
  await openVoiceSelection(page);

  await expect(voice(page, "German Voice")).toBeVisible();
  await expect(failure(page)).toHaveCount(0);
});

test("shows the model of each voice", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "German V2 Voice" },
    { voiceId: multilingualVoice.id, model: "eleven_turbo_v2_5", displayName: "German Turbo Voice" },
  ]);
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "model-display-test",
    sourcePageNumber: 9,
    word: "Test",
    hungarian: "teszt",
    examples: [{ german: "Ein Test.", hungarian: "Egy teszt.", chosen: true }],
  });
  await revealCard(page, "goethe-a1", "teszt");

  await openVoiceSelection(page);

  await expect(voiceButton(page, "German V2 Voice")).toHaveAccessibleDescription("eleven_v3 Click to preview");
  await expect(voiceButton(page, "German Turbo Voice")).toHaveAccessibleDescription(
    "eleven_turbo_v2_5 Click to preview",
  );
});

test("names voices without a display name and tells which have audio", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id, model: "eleven_v4" },
    { voiceId: kore.id, model: geminiModel.name, gender: "female" },
  ]);
  await createHaus();
  await createSpokenAudio("haus", [{ text: "Haus", voiceId: testVoiceDe.id, model: "eleven_v4" }]);
  await revealHaus(page);

  await openVoiceSelection(page);

  await expect(voice(page, "Test Voice DE")).toBeVisible();
  await expect(voiceButton(page, "Test Voice DE")).toHaveAccessibleDescription("eleven_v4 Click to play");
  await expect(voice(page, "Kore (Firm)")).toBeVisible();
  await expect(voiceButton(page, "Kore (Firm)")).toHaveAccessibleDescription(
    "gemini-3.1-flash-tts-preview Click to preview",
  );
});

test("a voice that has not read the card is heard", async ({ page }) => {
  await createVoicesAAndB();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    hungarian: "ház",
    examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
  });
  await createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "Das Haus ist groß." }]);
  await answerSpeech();
  const { heard } = await listen(page);
  await revealCard(page, "goethe-a1", "ház");
  const card = [
    { text: "Haus", voice: testVoiceDe.id, state: "ended" },
    { text: "Das Haus ist groß.", voice: testVoiceDe.id, state: "ended" },
  ] as const;
  await expectHeard(heard, [...card]);
  await openVoiceSelection(page);

  await voiceButton(page, "Voice B").click();

  await expectHeard(heard, [
    ...card,
    { text: "Haus", voiceId: voiceB, state: "ended" },
    { text: "Das Haus ist groß.", voiceId: voiceB, state: "ended" },
  ]);
  await expect(voiceButton(page, "Voice B")).toContainText("Click to play");
  const call = { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION" };
  expect(await rememberedCalls()).toEqual([call, call]);
  await expect(errorNotification(page)).toHaveCount(0);
});

test("a voice silences the card still being read", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus(hausSentence);
  await createSpokenAudio("haus", [{ text: "Haus", seconds: 10 }, { text: "Das Haus ist groß." }]);
  await answerSpeech();
  const { heard } = await listen(page);
  await revealHaus(page);
  await expectHeard(heard, [{ text: "Haus", voice: testVoiceDe.id, state: "playing" }]);
  await openVoiceSelection(page);

  await voiceButton(page, "Voice B").click();

  await expectHeard(heard, [
    { text: "Haus", voice: testVoiceDe.id, state: "stopped" },
    { text: "Haus", voiceId: voiceB, state: "ended" },
    { text: "Das Haus ist groß.", voiceId: voiceB, state: "ended" },
  ]);
});

test("the card's own voice is heard without an AI call", async ({ page }) => {
  await createVoiceA();
  await createHaus(hausSentence);
  await createSpokenAudio("haus", [{ text: "Haus" }, { text: "Das Haus ist groß." }]);
  const { heard } = await listen(page);
  await revealHaus(page);
  const bothTexts = [
    { text: "Haus", voice: testVoiceDe.id, state: "ended" },
    { text: "Das Haus ist groß.", voice: testVoiceDe.id, state: "ended" },
  ] as const;
  await expectHeard(heard, [...bothTexts]);
  await openVoiceSelection(page);

  await voiceButton(page, "Voice A").focus();
  await page.keyboard.press("Enter");

  await expectHeard(heard, [...bothTexts, ...bothTexts]);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("makes only the audio that the voice is missing", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v4", displayName: "Voice A" }]);
  await createHaus(hausSentence);
  await createSpokenAudio("haus", [{ text: "Das Haus ist groß.", model: "eleven_v4" }]);
  await answerSpeech();
  const { heard } = await listen(page);
  await revealHaus(page);
  const sentence = { text: "Das Haus ist groß.", voice: testVoiceDe.id, state: "ended" } as const;
  await expectHeard(heard, [sentence]);
  await openVoiceSelection(page);
  await expect(voiceButton(page, "Voice A")).toContainText("Click to preview");

  await voiceButton(page, "Voice A").click();

  await expectHeard(heard, [sentence, { text: "Haus", voiceId: voiceA, state: "ended" }, sentence]);
  await expect(voiceButton(page, "Voice A")).toContainText("Click to play");
  // The word is pronounced as in its sentence, as in all audio made for cards.
  expect((await aiRequests()).map(({ body }) => body)).toMatchObject([
    { text: "Haus", previous_text: "Das Haus ist groß." },
  ]);
});

test("reads a grammar card without brackets", async ({ page }) => {
  await createVoiceA();
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({ id: "hund-laeuft", german: "Der Hund [läuft] schnell." });
  await answerSpeech();
  const { heard } = await listen(page);
  await page.goto("/sources/grammar-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await flashcard(page).click();
  await openVoiceSelection(page);

  await voiceButton(page, "Voice A").click();

  await expectHeard(heard, [{ text: "Der Hund läuft schnell.", voiceId: voiceA, state: "ended" }]);
  await expect(voiceButton(page, "Voice A")).toContainText("Click to play");
  expect(heard()).toHaveLength(1);
});

test("waits for all texts and stops at once", async ({ page }) => {
  await createVoiceA();
  await createHaus(hausSentence);
  await answerSpeech({ sound: 3 });
  await holdSpeech("Das Haus ist groß.");
  const { heard } = await listen(page);
  await revealHaus(page);
  await openVoiceSelection(page);

  const wordRead = page.waitForResponse("**/api/voices/*/speech");
  await voiceButton(page, "Voice A").click();
  await voiceButton(page, "Voice A").click();

  await expect(voiceButton(page, "Voice A")).toContainText("Making audio…");
  await (await wordRead).finished();
  await expect.poll(aiRequests).toHaveLength(2);
  expect(heard()).toEqual([]);

  await releaseSpeech("Das Haus ist groß.");

  await expectHeard(heard, [{ text: "Haus", voiceId: voiceA, state: "playing" }]);
  await expect(voiceButton(page, "Voice A")).toContainText("Playing");

  await voiceButton(page, "Voice A").click();

  await expectHeard(heard, [{ text: "Haus", state: "stopped" }]);
  await expect(voiceButton(page, "Voice A")).toContainText("Click to play");

  // Whatever the stopped voice still read would be heard before it reads anew.
  await voiceButton(page, "Voice A").click();
  await expectHeard(heard, [
    { text: "Haus", state: "stopped" },
    { text: "Haus", state: "playing" },
  ]);
  expect(await aiRequests()).toHaveLength(2);
});

test("another voice takes over", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus(hausSentence);
  await answerSpeech({ sound: 3 });
  const { heard } = await listen(page);
  await revealHaus(page);
  await openVoiceSelection(page);
  await voiceButton(page, "Voice A").click();
  await expectHeard(heard, [{ text: "Haus", voiceId: voiceA, state: "playing" }]);

  await answerSpeech();
  await voiceButton(page, "Voice B").click();

  await expect(voiceButton(page, "Voice A")).toContainText("Click to play");
  await expectHeard(heard, [
    { text: "Haus", voiceId: voiceA, state: "stopped" },
    { text: "Haus", voiceId: voiceB, state: "ended" },
    { text: "Das Haus ist groß.", voiceId: voiceB, state: "ended" },
  ]);
});

test("a voice replaced while its audio is made is ready later", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus();
  await answerSpeech();
  await holdSpeech(testVoiceDe.id);
  const { heard } = await listen(page);
  await revealHaus(page);
  await openVoiceSelection(page);
  await voiceButton(page, "Voice A").click();
  await expect(voiceButton(page, "Voice A")).toContainText("Making audio…");

  await voiceButton(page, "Voice B").click();

  const second = { text: "Haus", voiceId: voiceB, state: "ended" } as const;
  await expectHeard(heard, [second]);
  await expect(voiceButton(page, "Voice A")).toContainText("Making audio…");

  await releaseSpeech(testVoiceDe.id);

  await expect(voiceButton(page, "Voice A")).toContainText("Click to play");
  await voiceButton(page, "Voice A").click();
  await expectHeard(heard, [second, { text: "Haus", voiceId: voiceA, state: "ended" }]);
  expect(await aiRequests()).toHaveLength(2);
});

test("closing silences the voice", async ({ page }) => {
  await createVoiceA();
  await createHaus(hausSentence);
  await answerSpeech({ sound: 10 });
  const { heard } = await listen(page);
  await revealHaus(page);
  await openVoiceSelection(page);
  await voiceButton(page, "Voice A").click();
  await expectHeard(heard, [{ text: "Haus", voiceId: voiceA, state: "playing" }]);

  await cancelButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expectHeard(heard, [{ text: "Haus", state: "stopped" }]);

  // Closed once more, now while the audio is still being made.
  await answerSpeech();
  await holdSpeech("Das Haus ist groß.");
  await openVoiceSelection(page);
  await voiceButton(page, "Voice A").click();
  await expect.poll(aiRequests).toHaveLength(4);
  await cancelButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
  const answered = page.waitForResponse(
    (response) => response.request().postDataJSON()?.text === "Das Haus ist groß.",
  );
  await releaseSpeech("Das Haus ist groß.");
  await (await answered).finished();

  // Whatever a closed dialog still read would be heard before the voice reads anew.
  await openVoiceSelection(page);
  await voiceButton(page, "Voice A").click();
  await expectHeard(heard, [
    { text: "Haus", state: "stopped" },
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ]);
});

test("names billing as the reason", async ({ page }) => {
  await createVoiceA();
  await createHaus();
  await answerSpeech();
  await refuseWork(testVoiceDe.id, billingRefusals.ElevenLabs.quota_exceeded);
  const { heard } = await listen(page);
  await revealHaus(page);
  await openVoiceSelection(page);

  await voiceButton(page, "Voice A").click();

  await expect(errorNotification(page)).toHaveText([
    new RegExp(`^An error occurred\\.\\s*${billingReason("ElevenLabs")}$`),
  ]);
  await expect(voiceButton(page, "Voice A")).toContainText("Click to preview");
  expect(heard()).toEqual([]);
});

test("study keys do nothing in the dialog", async ({ page }) => {
  await createVoiceA();
  await createHaus();
  await revealHaus(page);
  await openVoiceSelection(page);
  await voiceButton(page, "Voice A").focus();

  for (const key of ["h", "j", "k"]) await page.keyboard.press(key);

  await expect(dialog(page)).toBeVisible();
  await cancelButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
  await expect(flashcard(page).getByRole("heading", { name: "Haus", exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  expect(await getReviewLogs("haus")).toEqual([]);
});
