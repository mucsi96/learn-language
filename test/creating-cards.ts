// Creating cards from the words found on page 9 of "Goethe A1", and what the dialog "Creating Cards" shows meanwhile.
import { expect, type Page } from "@playwright/test";
import { answerDrafts, type DraftAnswers } from "./ai.ts";
import { progressDialog } from "./cards.ts";
import { createButton, findWordsOfPage9 } from "./page-areas.ts";

/** What models answer about the words of page 9 when their cards are completed. Their Hungarian is known by then. */
export const completions = {
  wordType: { aber: "CONJUNCTION", abfahren: "VERB", "die Abfahrt": "NOUN" },
  gender: { "die Abfahrt": "FEMININE" },
  english: { aber: "but", abfahren: "to depart, to leave", "die Abfahrt": "departure" },
  swissGerman: { aber: "aber", abfahren: "abfahra, verlah", "die Abfahrt": "Abfahrt" },
} satisfies DraftAnswers;

/** The number of completed cards and of all cards in the progress dialog, such as "2 / 3". */
export const progressCount = (page: Page, count: string) => progressDialog(page).getByText(count, { exact: true });
export const closeButton = (page: Page) => progressDialog(page).getByRole("button", { name: "Close", exact: true });

/**
 * Opens page 9 of "Goethe A1" and has "aber", "abfahren" and "die Abfahrt" found there, without examples, the second
 * translated as `abfahren`. `count` of them have no card. The models know all that completing their cards asks for.
 */
export async function findNewWords(page: Page, count = 3, abfahren = "elindulni, elhagyni"): Promise<void> {
  await answerDrafts(completions);
  await findWordsOfPage9(page, abfahren);
  await expect(createButton(page)).toHaveText(`Create ${count} Cards`);
}

/** Has the cards made and waits until the dialog tells that `completed`, such as "3 / 3", are completed. */
export async function createCards(page: Page, completed: string): Promise<void> {
  await createButton(page).click();
  await expect(progressCount(page, completed)).toBeVisible();
  await expect(closeButton(page)).toBeVisible();
}
