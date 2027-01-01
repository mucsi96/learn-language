// The dialog "Choose Grammar Topic", which asks for the topic of grammar cards before they are created.
import { expect, type Page } from "@playwright/test";
import { closeButton, progressCount } from "./creating-cards.ts";
import { createButton } from "./page-areas.ts";

export const topicDialog = (page: Page) => page.getByRole("dialog", { name: "Choose Grammar Topic", exact: true });
/** The choice between the topics, whose value is empty while none is chosen. */
export const topicChoice = (page: Page) =>
  topicDialog(page).getByRole("combobox", { name: "Grammar topic", exact: true });
export const cancelButton = (page: Page) => topicDialog(page).getByRole("button", { name: "Cancel", exact: true });
export const continueButton = (page: Page) => topicDialog(page).getByRole("button", { name: "Continue", exact: true });
/** What the dialog says instead of offering the choice to a learner without topics. */
export const noTopics = (page: Page) => topicDialog(page).getByText("No grammar topics defined yet.", { exact: true });
export const loadingTopics = (page: Page) =>
  topicDialog(page).getByRole("status").filter({ hasText: /^Loading topics\.\.\.$/ });

/** Chooses the topic `name` in the open dialog and continues with it. */
export async function chooseTopic(page: Page, name: string): Promise<void> {
  await topicChoice(page).selectOption(name);
  await continueButton(page).click();
}

/** Has grammar cards with the topic `name` made and waits until `completed` of them, such as "2 / 2", are completed. */
export async function createGrammarCards(page: Page, name: string, completed: string): Promise<void> {
  await createButton(page).click();
  await chooseTopic(page, name);
  await expect(progressCount(page, completed)).toBeVisible();
  await expect(closeButton(page)).toBeVisible();
}
