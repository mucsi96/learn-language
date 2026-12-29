// Has audio made for cards on the Cards In Review page, and arranges the voices and cards for it.
import { expect, type Page } from "@playwright/test";
import { createVocabularyCard } from "./cards.ts";
import { createCardAudio, createVoices, getCard } from "./db.ts";
import { testVoiceDe, testVoiceHu } from "./voices.ts";

export const reviewAddress = "/cards-in-review";

/** The button that generates audio, by its name for assistive technology. */
export const generateButton = (page: Page) => page.getByRole("button", { name: "Generate audio for cards", exact: true });
export const audioDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Audio", exact: true });
export const closeButton = (page: Page) => audioDialog(page).getByRole("button", { name: "Close", exact: true });
/** The mark of the card for the German `word`. */
export const mark = (page: Page, word: string) => audioDialog(page).getByRole("button", { name: word, exact: true });
export const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
export const notification = (page: Page, text: string) =>
  notifications(page).getByRole("listitem").filter({ hasText: text });
/** Any message that cards failed. */
export const failures = (page: Page) => notification(page, "Failed to generate audio");

/** Opens the Cards In Review page and has the missing audio of `count` cards made. */
export async function generateAudio(page: Page, count: number): Promise<void> {
  await page.goto(reviewAddress);
  await expect(generateButton(page)).toHaveText(`Generate audio for ${count} cards`);
  await generateButton(page).click();
}

/** Waits for the message that `count` cards got their audio. */
export async function expectSuccess(page: Page, count: number): Promise<void> {
  await expect(
    notification(page, `Audio generated successfully for ${count} ${count === 1 ? "card" : "cards"}!`),
  ).toBeVisible();
}

/** Closes the progress dialog, which hides the page behind it. */
export async function closeDialog(page: Page): Promise<void> {
  await closeButton(page).click();
  await expect(audioDialog(page)).toHaveCount(0);
}

export const germanVoice = { voiceId: testVoiceDe.id, language: "de" };

/** Adds Test Voice DE for German and Test Voice HU for Hungarian, both enabled, male and of the model Eleven v3. */
export const createBothVoices = () => createVoices([germanVoice, { voiceId: testVoiceHu.id, language: "hu" }]);

/** Adds a vocabulary card that is reviewed unless told otherwise. */
export const createReviewed = (card: Parameters<typeof createVocabularyCard>[0]) =>
  createVocabularyCard({ readiness: "REVIEWED", ...card });

/** Adds a vocabulary card without examples that is ready unless told otherwise, with audio for all its texts. */
export async function createWithAudio(
  card: Omit<Parameters<typeof createVocabularyCard>[0], "examples"> & { word: string },
): Promise<void> {
  await createVocabularyCard(card);
  await createCardAudio({ cardId: card.id, text: card.word, language: "de" });
  if (card.hungarian) await createCardAudio({ cardId: card.id, text: card.hungarian, language: "hu" });
}

/** How ready the card is, as stored, such as `READY`. */
export const readiness = async (cardId: string) => (await getCard(cardId))?.readiness;
