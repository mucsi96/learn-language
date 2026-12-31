import type { Page } from "@playwright/test";
import { failVoices, offerVoices } from "../ai.ts";
import { timeZoneWhereItIs } from "../app.ts";
import { createGrammarCard, createVocabularyCard } from "../cards.ts";
import { createCard, createSource, createVoices, setFrontAudio } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { accountVoices, multilingualVoice, testVoiceDe, testVoiceHu } from "../voices.ts";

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
const placeholders = (page: Page) => dialog(page).getByRole("status", { name: "Loading voices", exact: true });
const failure = (page: Page) => dialog(page).getByText(loadingFailure, { exact: true });
const cancelButton = (page: Page) => dialog(page).getByRole("button", { name: "Cancel", exact: true });

/** Adds Goethe A1 with only the vocabulary card haus-haz, due now. */
async function createHausHaz(): Promise<void> {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "haus-haz", word: "Haus", hungarian: "ház" });
}

/** Studies the source and reveals its only card, whose front shows `front`. */
async function revealCard(page: Page, sourceId: string, front: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await flashcard(page).getByRole("heading", { name: front, exact: true }).click();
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
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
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
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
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
