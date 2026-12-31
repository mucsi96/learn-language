import type { Page } from "@playwright/test";
import {
  aiRequests,
  answerSpeech,
  failVoices,
  holdSpeech,
  offerVoices,
  refuseSpeech,
  refuseWork,
  releaseSpeech,
} from "../ai.ts";
import { expectNoSidewaysScrolling, expectNoSidewaysScrollingIn, timeZoneWhereItIs } from "../app.ts";
import { createSpokenAudio, expectHeard, listen, playableSeconds } from "../audio.ts";
import { createGrammarCard, createVocabularyCard, type CardExample } from "../cards.ts";
import {
  cardAudio,
  createCard,
  createSource,
  createVoices,
  findCardAudio,
  getCard,
  getReviewLogs,
  rememberAudioCalls,
  rememberedCalls,
  setAudioLimits,
  setFrontAudio,
  todaySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { billingReason, billingRefusals } from "../provider-billing.ts";
import {
  accountVoices,
  geminiModel,
  kore,
  labelVoice,
  multilingualVoice,
  testVoiceDe,
  testVoiceHu,
} from "../voices.ts";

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
/** The voices marked as selected, from top to bottom. */
const selectedVoices = (page: Page) =>
  voices(page).filter({ has: page.getByRole("button", { name: "Selected", exact: true }) });
/** The button that chooses the voice, by its hint: "Selected" when it is chosen already. */
const choiceButton = (page: Page, name: string, hint: "Selected" | "Select this voice" = "Select this voice") =>
  voices(page)
    .filter({ has: page.getByRole("button", { name: `Voice: ${name}`, exact: true }) })
    .getByRole("button", { name: hint, exact: true });
const placeholders = (page: Page) => dialog(page).getByRole("status", { name: "Loading voices", exact: true });
const failure = (page: Page) => dialog(page).getByText(loadingFailure, { exact: true });
const cancelButton = (page: Page) => dialog(page).getByRole("button", { name: "Cancel", exact: true });
const saveButton = (page: Page) => dialog(page).getByRole("button", { name: "Save", exact: true });

const hour = 60 * 60 * 1000;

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

/** Adds "Voice A" and "Voice B" for German and then "Voice H", which is Test Voice HU, for Hungarian. */
async function createVoicesABAndH(): Promise<void> {
  await createVoicesAAndB();
  await createVoices([{ voiceId: testVoiceHu.id, language: "hu", displayName: "Voice H" }]);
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

/** Studies Goethe A1 and reveals its only card, whose front may show nothing. */
async function revealOnlyCard(page: Page): Promise<void> {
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

/** Chooses the voice and waits until it is selected, which its audio may have to be made for. */
async function chooseVoice(page: Page, name: string): Promise<void> {
  await choiceButton(page, name).click();
  await expect(choiceButton(page, name, "Selected")).toBeVisible();
}

/** Clicks "Save" and waits until the choice is saved. */
async function save(page: Page): Promise<void> {
  const saved = page.waitForResponse(
    (response) => response.url().includes("/api/card/voices?") && response.request().method() === "PUT",
  );
  await saveButton(page).click();
  expect((await saved).ok()).toBe(true);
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

test("opens from the card actions, which offer Ask AI before Edit Card", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, displayName: "German Voice" }]);
  await createHausHaz();
  await revealCard(page, "goethe-a1", "ház");

  await cardActions(page).click();

  await expect(page.getByRole("menuitem")).toHaveText([
    "Skip Card",
    "Voice Selection",
    "Flag Card",
    "Ask AI",
    "Edit Card",
  ]);

  await menuEntry(page, "Voice Selection").click();

  await expect(dialog(page).getByRole("heading", { name: "Voice Selection", exact: true })).toBeVisible();
  await expect(cancelButton(page)).toBeVisible();
  await expect(saveButton(page)).toBeVisible();
});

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
  await expect(saveButton(page)).toBeDisabled();
  await expect(cancelButton(page)).toBeEnabled();

  answer();

  await expect(voice(page, "German Voice")).toBeVisible();
  await expect(placeholders(page)).toHaveCount(0);
  await expect(saveButton(page)).toBeEnabled();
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
  await expect(saveButton(page)).toBeDisabled();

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
  await revealOnlyCard(page);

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
  await expect(selectedVoices(page)).toHaveText([/Voice A/]);
  await expect(errorNotification(page)).toHaveCount(0);
});

test("a voice silences the card still being read", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus(hausSentence);
  await createSpokenAudio("haus", [{ text: "Haus", seconds: 10 }, { text: "Das Haus ist groß." }]);
  await answerSpeech();
  const { heard } = await listen(page);
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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
  await revealOnlyCard(page);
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

test("choosing a voice leaves the other language", async ({ page }) => {
  await createVoicesABAndH();
  await createHausHaz();
  await createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "ház", language: "hu", voiceId: testVoiceHu.id }]);
  await answerSpeech();
  await revealCard(page, "goethe-a1", "ház");

  await openVoiceSelection(page);

  await expect(selectedVoices(page)).toHaveText([/Voice H/, /Voice A/]);

  await choiceButton(page, "Voice B").click();

  await expect(selectedVoices(page)).toHaveText([/Voice H/, /Voice B/]);

  await choiceButton(page, "Voice B", "Selected").click();

  await expect(selectedVoices(page)).toHaveText([/Voice H/, /Voice B/]);
  expect(await aiRequests()).toHaveLength(1);
});

test("marks the voice with the model that read the card", async ({ page }) => {
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "Model three" },
    { voiceId: testVoiceDe.id, model: "eleven_v4", displayName: "Model four" },
  ]);
  await createHaus();
  await createSpokenAudio("haus", [{ text: "Haus", model: "eleven_v4" }]);
  await revealOnlyCard(page);

  await openVoiceSelection(page);

  await expect(selectedVoices(page)).toHaveText([/Model four/]);
  await expect(choiceButton(page, "Model three")).toBeVisible();
});

test("marks every voice that reads the card", async ({ page }) => {
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "Voice A", gender: "male" },
    { voiceId: multilingualVoice.id, displayName: "Voice B", gender: "female" },
    { voiceId: labelVoice.id, displayName: "Voice C", gender: "female" },
  ]);
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "mutter",
    word: "Mutter",
    examples: [{ german: "Ich bin Mutter.", chosen: true, speaker: "FEMALE" }],
  });
  await createSpokenAudio("mutter", [
    { text: "Mutter" },
    { text: "Ich bin Mutter.", voiceId: multilingualVoice.id },
  ]);
  await answerSpeech();
  await revealOnlyCard(page);

  await openVoiceSelection(page);

  await expect(selectedVoices(page)).toHaveText([/Voice A/, /Voice B/]);

  await choiceButton(page, "Voice C").click();

  await expect(selectedVoices(page)).toHaveText([/Voice C/]);
});

test("makes the audio of the chosen voice without playing it", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus(hausSentence);
  await createSpokenAudio("haus", [{ text: "Haus" }, { text: "Das Haus ist groß." }]);
  await answerSpeech();
  await holdSpeech(multilingualVoice.id);
  const { heard } = await listen(page);
  await revealOnlyCard(page);
  const card = [
    { text: "Haus", voice: testVoiceDe.id, state: "ended" },
    { text: "Das Haus ist groß.", voice: testVoiceDe.id, state: "ended" },
  ] as const;
  await expectHeard(heard, [...card]);
  await openVoiceSelection(page);

  await choiceButton(page, "Voice B").click();

  await expect(voiceButton(page, "Voice B")).toContainText("Making audio…");
  await expect(selectedVoices(page)).toHaveText([/Voice A/]);
  await expect(saveButton(page)).toBeDisabled();

  await releaseSpeech(multilingualVoice.id);

  await expect(selectedVoices(page)).toHaveText([/Voice B/]);
  await expect(saveButton(page)).toBeEnabled();
  const call = { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION" };
  expect(await rememberedCalls()).toEqual([call, call]);

  await voiceButton(page, "Voice B").click();

  // Anything played for the choice would be heard before.
  await expectHeard(heard, [
    ...card,
    { text: "Haus", voiceId: voiceB, state: "ended" },
    { text: "Das Haus ist groß.", voiceId: voiceB, state: "ended" },
  ]);
  expect(await rememberedCalls()).toEqual([call, call]);
});

test("the voice chosen last wins", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus();
  await answerSpeech();
  await holdSpeech(testVoiceDe.id);
  await revealOnlyCard(page);
  await openVoiceSelection(page);

  await choiceButton(page, "Voice A").click();
  await choiceButton(page, "Voice B").click();

  await expect(selectedVoices(page)).toHaveText([/Voice B/]);
  await expect(voiceButton(page, "Voice A")).toContainText("Making audio…");

  await releaseSpeech(testVoiceDe.id);

  await expect(voiceButton(page, "Voice A")).toContainText("Click to play");
  await expect(selectedVoices(page)).toHaveText([/Voice B/]);
});

test("a refused voice is not chosen", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus();
  await createSpokenAudio("haus", [{ text: "Haus" }]);
  await answerSpeech();
  await refuseSpeech([multilingualVoice.id]);
  const { heard } = await listen(page);
  await revealOnlyCard(page);
  const card = { text: "Haus", voice: testVoiceDe.id, state: "ended" } as const;
  await expectHeard(heard, [card]);
  await openVoiceSelection(page);
  const refusal = /^An error occurred\.\s*Audio generation failed$/;

  await voiceButton(page, "Voice B").click();

  await expect(errorNotification(page)).toHaveText([refusal]);

  await choiceButton(page, "Voice B").click();

  await expect(errorNotification(page)).toHaveText([refusal, refusal]);
  await expect(selectedVoices(page)).toHaveText([/Voice A/]);
  await expect(voiceButton(page, "Voice B")).toContainText("Click to preview");
  await expect(saveButton(page)).toBeEnabled();
  await expectHeard(heard, [card]);

  await refuseSpeech([]);
  await choiceButton(page, "Voice B").click();

  await expect(selectedVoices(page)).toHaveText([/Voice B/]);
});

test("another voice past the daily limit is refused", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus();
  await createSpokenAudio("haus", [{ text: "Haus" }]);
  await setAudioLimits({ daily: 2 });
  await rememberAudioCalls(2);
  await answerSpeech();
  const { heard } = await listen(page);
  await revealOnlyCard(page);
  const card = { text: "Haus", voice: testVoiceDe.id, state: "ended" } as const;
  await expectHeard(heard, [card]);
  await openVoiceSelection(page);
  const refusal = /^An error occurred\.\s*Daily audio generation limit of 2 reached$/;

  await voiceButton(page, "Voice B").click();

  await expect(errorNotification(page)).toHaveText([refusal]);

  await choiceButton(page, "Voice B").click();

  await expect(errorNotification(page)).toHaveText([refusal, refusal]);
  await expect(selectedVoices(page)).toHaveText([/Voice A/]);
  expect(await rememberedCalls()).toHaveLength(2);

  await voiceButton(page, "Voice A").click();

  // Anything of "Voice B" would be heard before.
  await expectHeard(heard, [card, card]);
});

test("saving replaces the voice of one language of this card", async ({ page }) => {
  await createVoicesABAndH();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    hungarian: "ház",
    examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
    due: new Date(Date.now() - 2 * hour),
  });
  await createVocabularyCard({
    id: "hund-kutya",
    word: "Hund",
    hungarian: "kutya",
    due: new Date(Date.now() - hour),
  });
  const byVoiceA = await createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "Das Haus ist groß." }]);
  await createSpokenAudio("haus-haz", [
    { text: "ház", language: "hu" },
    { text: "A ház nagy.", language: "hu" },
  ]);
  await createSpokenAudio("hund-kutya", [{ text: "Hund" }, { text: "kutya", language: "hu" }]);
  const hungarian = (await cardAudio("haus-haz")).filter(({ language }) => language === "hu");
  const hund = await cardAudio("hund-kutya");
  await answerSpeech();
  await revealCard(page, "goethe-a1", "ház");
  await openVoiceSelection(page);
  await chooseVoice(page, "Voice B");

  await save(page);

  await expect(dialog(page)).toHaveCount(0);
  const byVoiceB = { language: "de", voiceId: multilingualVoice.id, model: "eleven_v3", isSelected: true };
  const audio = await cardAudio("haus-haz");
  expect(audio).toHaveLength(4);
  expect(audio.filter(({ language }) => language === "de")).toMatchObject([
    { ...byVoiceB, text: "Das Haus ist groß." },
    { ...byVoiceB, text: "Haus" },
  ]);
  expect(audio.filter(({ language }) => language === "hu")).toEqual(hungarian);
  for (const id of byVoiceA) expect(await findCardAudio(id)).toBeUndefined();
  expect(await cardAudio("hund-kutya")).toEqual(hund);
});

test("chooses a voice for a card without audio", async ({ page }) => {
  await createVoiceA();
  await createHausHaz();
  await answerSpeech();
  await revealCard(page, "goethe-a1", "ház");
  await openVoiceSelection(page);
  await expect(selectedVoices(page)).toHaveCount(0);
  await chooseVoice(page, "Voice A");

  await save(page);

  const audio = await cardAudio("haus-haz");
  expect(audio).toMatchObject([{ text: "Haus", language: "de", voiceId: testVoiceDe.id, isSelected: true }]);
  expect(await playableSeconds(page, audio[0].sound)).toBeCloseTo(0.2);
});

test("the noted speaker does not limit the choice", async ({ page }) => {
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "Voice A", gender: "male" },
    { voiceId: multilingualVoice.id, displayName: "Voice B", gender: "female" },
  ]);
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "mutter",
    word: "Mutter",
    examples: [{ german: "Ich bin Mutter.", chosen: true, speaker: "FEMALE" }],
  });
  await createSpokenAudio("mutter", [
    { text: "Mutter", voiceId: multilingualVoice.id },
    { text: "Ich bin Mutter.", voiceId: multilingualVoice.id },
  ]);
  await answerSpeech();
  await revealOnlyCard(page);
  await openVoiceSelection(page);
  await chooseVoice(page, "Voice A");

  await save(page);

  const byVoiceA = { voiceId: testVoiceDe.id, isSelected: true };
  expect(await cardAudio("mutter")).toMatchObject([
    { ...byVoiceA, text: "Ich bin Mutter." },
    { ...byVoiceA, text: "Mutter" },
  ]);
});

const waysToClose = {
  Cancel: (page: Page) => cancelButton(page).click(),
  Escape: (page: Page) => page.keyboard.press("Escape"),
  "click outside": (page: Page) => page.mouse.click(5, 5),
};

for (const [way, close] of Object.entries(waysToClose)) {
  test(`closing without saving keeps the voice: ${way}`, async ({ page }) => {
    await createVoicesAAndB();
    await createHaus();
    await createSpokenAudio("haus", [{ text: "Haus" }]);
    const audio = await cardAudio("haus");
    await answerSpeech();
    await revealOnlyCard(page);
    await openVoiceSelection(page);
    await chooseVoice(page, "Voice B");

    await close(page);

    await expect(dialog(page)).toHaveCount(0);
    await expect(flashcard(page).getByRole("heading", { name: "Haus", exact: true })).toBeVisible();
    await expect(correctButton(page)).toBeVisible();
    expect(await cardAudio("haus")).toEqual(audio);

    await openVoiceSelection(page);

    await expect(selectedVoices(page)).toHaveText([/Voice A/]);
  });
}

test("Escape closes the dialog also while a hint is shown", async ({ page }) => {
  await createVoiceA();
  await createHaus();
  await revealOnlyCard(page);
  await openVoiceSelection(page);
  await expect(voiceButton(page, "Voice A")).toBeVisible();
  await choiceButton(page, "Voice A").hover();
  await expect(page.getByText("Select this voice", { exact: true })).toBeVisible();

  await page.keyboard.press("Escape");

  await expect(dialog(page)).toHaveCount(0);
});

for (const { id, word, texts } of [
  { id: "haus", word: "Haus", texts: [{ text: "Haus" }] },
  { id: "hund", word: "Hund", texts: [] },
]) {
  test(`saving after only listening changes nothing: ${id}`, async ({ page }) => {
    await createVoicesAAndB();
    await createSource(goetheA1);
    await createVocabularyCard({ id, word });
    await createSpokenAudio(id, texts);
    const audio = await cardAudio(id);
    expect(audio).toHaveLength(texts.length);
    await answerSpeech();
    const { heard } = await listen(page);
    await revealOnlyCard(page);
    const card = texts.map(({ text }) => ({ text, voice: testVoiceDe.id, state: "ended" as const }));
    await expectHeard(heard, card);
    await openVoiceSelection(page);
    await voiceButton(page, "Voice B").click();
    await expectHeard(heard, [...card, { text: word, voiceId: voiceB, state: "ended" }]);

    await save(page);

    await expect(dialog(page)).toHaveCount(0);
    expect(await cardAudio(id)).toEqual(audio);
  });
}

test("going back to the first voice changes nothing", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus();
  // Audio by "Voice B" that is not chosen, which another choice would delete.
  await createSpokenAudio("haus", [{ text: "Haus" }, { text: "Haus", voiceId: multilingualVoice.id, isSelected: false }]);
  const audio = await cardAudio("haus");
  await revealOnlyCard(page);
  await openVoiceSelection(page);
  await chooseVoice(page, "Voice B");
  await chooseVoice(page, "Voice A");

  await save(page);

  expect(await cardAudio("haus")).toEqual(audio);
});

test("the card starts anew with the chosen voice", async ({ page }) => {
  await createVoicesABAndH();
  await createSource(goetheA1);
  const due = new Date(Date.now() - 2 * hour);
  await createVocabularyCard({ id: "haus-haz", word: "Haus", hungarian: "ház", flagged: true, due });
  await createVocabularyCard({
    id: "hund-kutya",
    word: "Hund",
    hungarian: "kutya",
    due: new Date(Date.now() - hour),
  });
  await createSpokenAudio("haus-haz", [{ text: "Haus" }, { text: "ház", language: "hu" }]);
  await createSpokenAudio("hund-kutya", [{ text: "Hund" }, { text: "kutya", language: "hu" }]);
  const before = await getCard("haus-haz");
  await answerSpeech();
  const { heard } = await listen(page);
  await revealCard(page, "goethe-a1", "ház");
  const front = { text: "ház", voice: testVoiceHu.id } as const;
  await expectHeard(heard, [front, { text: "Haus", voice: testVoiceDe.id, state: "ended" }]);
  await openVoiceSelection(page);
  await chooseVoice(page, "Voice B");

  await save(page);

  await expect(flashcard(page).getByRole("heading", { name: "ház", exact: true })).toBeVisible();
  await expect(correctButton(page)).toHaveCount(0);
  await expectHeard(heard, [front, { voice: testVoiceDe.id }, { ...front, state: "ended" }]);

  await flashcard(page).click();

  await expectHeard(heard, [
    front,
    { voice: testVoiceDe.id },
    front,
    { text: "Haus", voice: multilingualVoice.id, state: "ended" },
  ]);
  expect(await getCard("haus-haz")).toEqual(before);
  expect(before).toMatchObject({ readiness: "READY", flagged: true, due, state: "NEW", reps: 0 });
  expect(await getReviewLogs("haus-haz")).toEqual([]);
  expect(await todaySessionCards("goethe-a1")).toEqual(["haus-haz", "hund-kutya"]);
});

test("keeps the voice when saving fails", async ({ page }) => {
  await createVoicesAAndB();
  await createHaus();
  await createSpokenAudio("haus", [{ text: "Haus" }]);
  const audio = await cardAudio("haus");
  await answerSpeech();
  await page.route("**/api/card/voices?*", (route) =>
    route.request().method() === "PUT"
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  await revealOnlyCard(page);
  await openVoiceSelection(page);
  await chooseVoice(page, "Voice B");

  await saveButton(page).click();

  await expect(errorNotification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(dialog(page)).toHaveCount(0);
  await expect(flashcard(page).getByRole("heading", { name: "Haus", exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeEnabled();
  expect(await cardAudio("haus")).toEqual(audio);
  expect(await playableSeconds(page, audio[0].sound)).toBeCloseTo(0.2);
});

test("many voices scroll inside the dialog on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createVoices(
    Array.from({ length: 12 }, (_, index) => ({
      voiceId: `voice-${index + 1}`,
      displayName: `Voice ${String(index + 1).padStart(2, "0")}`,
    })),
  );
  await createHaus();
  await revealOnlyCard(page);

  await openVoiceSelection(page);

  await expect(voices(page)).toHaveCount(12);
  const alwaysInView = [
    dialog(page).getByRole("heading", { name: "Voice Selection", exact: true }),
    cancelButton(page),
    saveButton(page),
  ];
  for (const part of alwaysInView) await expect(part).toBeInViewport({ ratio: 1 });
  await expect(voiceButton(page, "Voice 12")).not.toBeInViewport();
  await expectNoSidewaysScrolling(page);
  await expectNoSidewaysScrollingIn(dialog(page));

  await voiceButton(page, "Voice 01").hover();
  await page.mouse.wheel(0, 5000);

  await expect(voiceButton(page, "Voice 12")).toBeInViewport({ ratio: 1 });
  await expect(choiceButton(page, "Voice 12")).toBeInViewport({ ratio: 1 });
  for (const part of alwaysInView) await expect(part).toBeInViewport({ ratio: 1 });
});
