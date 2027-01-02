import type { Page } from "@playwright/test";
import { chooseOption } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { cardIds, createSource, createWaitingWords, getSource, pdfSettings, sourceIds } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createGoetheA1 } from "../page-areas.ts";
import {
  cardType,
  create,
  createButton,
  editDialog,
  formatType,
  languageLevel,
  listedSources,
  nameField,
  openAdd,
  openEdit,
  pdfHint,
  sourceDialog,
  sourceType,
  sourceTypes,
  startPage,
  typingPractice,
  update,
} from "../pdf-sources.ts";
import { openActions, openActionsMenu } from "../source-pages.ts";
import {
  chooseImportWords,
  createWordTriage,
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

/** Checks that of the card types exactly "Vocabulary" is chosen, and whether the choice can be changed. */
async function expectOnlyVocabulary(page: Page, { changeable }: { changeable: boolean }): Promise<void> {
  for (const name of ["Vocabulary", "Speech", "Grammar", "Simple"]) {
    await expect(cardType(page, name)).toBeChecked({ checked: name === "Vocabulary" });
    await expect(cardType(page, name)).toBeEnabled({ enabled: changeable });
  }
}

/** Loads the Sources page and fills in the Add Source dialog for a word triage source at the level B1. */
async function fillInWordTriage(page: Page, name: string): Promise<void> {
  await openAdd(page);
  await nameField(page).fill(name);
  await sourceType(page, "Word Triage").check();
  await chooseOption(page, languageLevel(page), "B1 - Intermediate");
}

test("creates a word triage source for vocabulary", async ({ page }) => {
  await fillInWordTriage(page, "Roman B1");

  await expect(contentText(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);
  await expect(pdfHint(page)).toHaveCount(0);
  await expect(startPage(page)).toHaveCount(0);
  await expect(typingPractice(page)).toHaveCount(0);

  await create(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Roman B1", Level: "B1" }]);
  expect(await sourceIds()).toEqual(["roman-b1"]);
  expect(await getSource("roman-b1")).toMatchObject({
    name: "Roman B1",
    sourceType: "WORD_TRIAGE",
    cardTypes: "VOCABULARY",
    languageLevel: "B1",
    typingPractice: false,
  });
  expect(await pdfSettings("roman-b1")).toMatchObject({ startPage: 1, formatType: null });

  await chooseImportWords(await openActionsMenu(page, "Roman B1"));

  await expect(page).toHaveURL(wordsPage("roman-b1"));
  await expect(dropHeading(page)).toBeVisible();
});

test("typing practice chosen before is not kept", async ({ page }) => {
  await openAdd(page);
  await nameField(page).fill("Roman B1");
  await sourceType(page, "JSON").check();
  await cardType(page, "Vocabulary").check();
  await chooseOption(page, languageLevel(page), "B1 - Intermediate");
  await typingPractice(page).check();

  await sourceType(page, "Word Triage").check();
  await create(page);

  expect(await getSource("roman-b1")).toMatchObject({ sourceType: "WORD_TRIAGE", typingPractice: false });
});

test("the source type decides the card type", async ({ page }) => {
  await openAdd(page);
  await cardType(page, "Speech").check();
  await cardType(page, "Simple").check();

  await sourceType(page, "Word Triage").check();

  await expectOnlyVocabulary(page, { changeable: false });

  await sourceType(page, "JSON").check();

  await expectOnlyVocabulary(page, { changeable: true });
});

test("Create needs no choice of a card type", async ({ page }) => {
  await openAdd(page);
  await nameField(page).fill("Roman B1");
  await sourceType(page, "Word Triage").check();

  await expect(createButton(page)).toBeDisabled();

  await chooseOption(page, languageLevel(page), "B1 - Intermediate");

  await expect(createButton(page)).toBeEnabled();
});

test("a JSON source becomes a word triage source and keeps its cards", async ({ page }) => {
  await createSource({ id: "roman", name: "Roman", languageLevel: "A1", cardTypes: "VOCABULARY,SIMPLE" });
  await createVocabularyCard({ id: "lernen-tanulni", sourceId: "roman", word: "lernen" });

  await fillInWordTriage(page, "roman");
  await create(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "roman", Level: "B1" }]);
  expect(await sourceIds()).toEqual(["roman"]);
  expect(await cardIds("roman")).toEqual(["lernen-tanulni"]);
  expect(await getSource("roman")).toMatchObject({ sourceType: "WORD_TRIAGE", cardTypes: "VOCABULARY" });

  const menu = await openActionsMenu(page, "roman");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Import Words", "Edit", "Delete"]);
});

test("a source added again keeps its waiting words", async ({ page }) => {
  await createSource({
    id: "roman",
    name: "Roman",
    languageLevel: "A2",
    sourceType: "WORD_TRIAGE",
    cardTypes: "VOCABULARY",
  });
  await createWaitingWords("roman", [{ word: "sehen" }]);

  await fillInWordTriage(page, "Roman");
  await create(page);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Roman", Level: "B1" }]);
  await chooseImportWords(await openActionsMenu(page, "Roman"));

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("a deleted source takes its words with it", async ({ page }) => {
  await createWordTriage("roman", "Roman");
  await createWaitingWords("roman", [{ word: "sehen" }]);

  const menu = await openActions(page, "Roman");
  await menu.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect.poll(() => sourceIds()).toEqual([]);

  await fillInWordTriage(page, "Roman");
  await create(page);
  await chooseImportWords(await openActionsMenu(page, "Roman"));

  await expect(dropHeading(page)).toBeVisible();
  await expect(subheading(page, "sehen")).toHaveCount(0);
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
  await expectOnlyVocabulary(page, { changeable: false });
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
