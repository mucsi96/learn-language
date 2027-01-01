// Looking for duplicates of the words found on page 9 of "Goethe A1" before their cards are created, and the dialog
// "Potential Duplicates" that lists them.
import { expect, type Page } from "@playwright/test";
import type { DuplicatePair } from "./ai.ts";
import { createVocabularyCard } from "./cards.ts";
import { findNewWords } from "./creating-cards.ts";
import { enableModels, rememberedCalls } from "./db.ts";
import { createButton, createGoetheA1 } from "./page-areas.ts";

/** The model that answers every task unless a test says otherwise. */
export const sol = "gpt-5.6-sol";

/** What a model answers when it takes the new word "abfahren" for a duplicate of the card of `createElhagyni`. */
export const leavePair: DuplicatePair = {
  newWord: "abfahren-elindulni",
  card: "abfahren-elhagyni",
  reason: "Both mean to leave.",
};

export const duplicatesDialog = (page: Page) =>
  page.getByRole("dialog", { name: "Potential Duplicates", exact: true });
/** The checkboxes of all new cards the dialog lists. */
export const skipBoxes = (page: Page) => duplicatesDialog(page).getByRole("checkbox");
export const skipBox = (page: Page, cardId: string) =>
  duplicatesDialog(page).getByRole("checkbox", { name: `Skip new card ${cardId}`, exact: true });
export const continueButton = (page: Page) => duplicatesDialog(page).getByRole("button", { name: /^Continue/ });
export const cancelButton = (page: Page) =>
  duplicatesDialog(page).getByRole("button", { name: "Cancel", exact: true });

/** Makes `model` the only enabled and primary one of all that finding words and creating their cards asks for, without duplicates. */
export const enableForCreating = (model: string) =>
  enableModels(["EXTRACTION", "TRANSLATION", "CLASSIFICATION"].map((task) => ({ model, task, primary: true })));

/** Makes `model` the only enabled and primary one that looks for duplicates. */
export const enableForDuplicates = (model: string) =>
  enableModels([{ model, task: "DUPLICATE_DETECTION", primary: true }]);

/** Adds "Goethe A1" with only the card abfahren-elhagyni, from page 9. */
export async function createGoetheA1WithElhagyni(): Promise<void> {
  await createGoetheA1();
  await createVocabularyCard({
    id: "abfahren-elhagyni",
    word: "abfahren",
    hungarian: "elhagyni",
    sourcePageNumber: 9,
  });
}

/** Has the words of page 9 found, `count` of them without a card, and clicks "Create N Cards". */
export async function findAndCreate(page: Page, count = 3): Promise<void> {
  await findNewWords(page, count, "elindulni");
  await createButton(page).click();
}

/** Checks that the dialog lists exactly these new cards, by their identifiers. */
export async function expectListed(page: Page, ...cardIds: string[]): Promise<void> {
  await expect(duplicatesDialog(page)).toBeVisible();
  await expect(skipBoxes(page)).toHaveCount(cardIds.length);
  for (const [index, cardId] of cardIds.entries()) {
    await expect(skipBoxes(page).nth(index)).toHaveAccessibleName(`Skip new card ${cardId}`);
  }
}

/** The models that were asked for duplicates, by the calls the product remembers. */
export const duplicateCalls = async () =>
  (await rememberedCalls()).filter(({ task }) => task === "DUPLICATE_DETECTION").map(({ model }) => model);
