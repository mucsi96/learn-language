import type { Page } from "@playwright/test";
import { createWaitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createGoetheA1 } from "../page-areas.ts";
import {
  cardType,
  editDialog,
  formatType,
  nameField,
  openEdit,
  sourceDialog,
  sourceTypes,
  startPage,
  typingPractice,
  update,
} from "../pdf-sources.ts";
import { openActions, openActionsMenu } from "../source-pages.ts";
import {
  chooseImportWords,
  createWordTriageA1,
  dropHeading,
  mainHeading,
  remaining,
  sourceName,
  subheading,
  wordsPage,
} from "../word-triage.ts";

const contentText = (page: Page) =>
  sourceDialog(page).getByText("Cards are added by importing a word list JSON after creating the source.", {
    exact: true,
  });

test("Import Words is only offered for word triage sources", async ({ page }) => {
  await createGoetheA1();
  await createWordTriageA1();

  const menu = await openActions(page, "Goethe A1");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Pages", "Edit", "Delete"]);

  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await openActionsMenu(page, "Word Triage A1");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Import Words", "Edit", "Delete"]);

  await chooseImportWords(menu);

  await expect(mainHeading(page, "Word triage")).toBeVisible();
  await expect(sourceName(page, "Word Triage A1")).toBeVisible();

  await page.goto(wordsPage("goethe-a1"));

  await expect(subheading(page, "Word triage is not available here")).toBeVisible();
  await expect(dropHeading(page)).toHaveCount(0);
});

test("the Edit Source dialog fixes the types, and renaming keeps the words", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }]);

  await openEdit(page, "Word Triage A1");

  await expect(editDialog(page)).toBeVisible();
  await expect(sourceTypes(page)).toHaveAccessibleName("Word Triage");
  await expect(sourceTypes(page)).toBeChecked();
  await expect(sourceTypes(page)).toBeDisabled();
  await expect(cardType(page, "Vocabulary")).toBeChecked();
  await expect(cardType(page, "Vocabulary")).toBeDisabled();
  for (const other of ["Speech", "Grammar", "Simple"]) {
    await expect(cardType(page, other)).not.toBeChecked();
    await expect(cardType(page, other)).toBeDisabled();
  }
  await expect(contentText(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);
  await expect(startPage(page)).toHaveCount(0);
  await expect(typingPractice(page)).toHaveCount(0);

  await nameField(page).fill("Roman A1");
  await update(page);
  await chooseImportWords(await openActionsMenu(page, "Roman A1"));

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});
