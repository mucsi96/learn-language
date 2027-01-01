// Words found on a page that have no card but begin like one, and removing them.
import type { Page } from "@playwright/test";
import { aiRequests, answerDrafts, answerDuplicates, translationRequests } from "../ai.ts";
import { themeColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCards, findNewWords } from "../creating-cards.ts";
import { cardIds, createPdfSource, createSource, createSourceGroup, enableModels } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmAround,
  confirmSelection,
  createButton,
  createGoetheA1,
  dragAround,
  duplicateButton,
  expectMarked,
  extractedRegions,
  findTranslated,
  findWordsOfFahren,
  findWordsOfPage9,
  highlighted,
  loadingRegions,
  look,
  noCard,
  openPage,
  openPage9,
  possibleDuplicate,
  selectedArea,
} from "../page-areas.ts";
import { pdfSaying } from "../pdf-making.ts";
import { expectPageOf, goToPagesOf, nextPage, pageContent, pageField, pageText, viewAllCards } from "../source-pages.ts";

const model = "gpt-5.6-sol";

/** A card of "abfahren" in another meaning than the one found on the page. */
const tavozniCard = { id: "abfahren-tavozni", word: "abfahren", hungarian: "távozni" };

const removeButton = (page: Page) => page.getByRole("button", { name: "Remove", exact: true });

/** Adds "Goethe A1" with only the card abfahren-tavozni, from page 9, for a learner with a model for every task. */
async function createGoetheA1WithTavozni(): Promise<void> {
  await enableModels([
    { model, task: "CLASSIFICATION", primary: true },
    { model, task: "DUPLICATE_DETECTION", primary: true },
  ]);
  await createGoetheA1();
  await createVocabularyCard({ ...tavozniCard, sourcePageNumber: 9 });
}

/** Has the three words of page 9 found there, of which "abfahren" is a possible duplicate. */
async function findDuplicateOnPage9(page: Page): Promise<void> {
  await createGoetheA1WithTavozni();
  await findNewWords(page, 3, "elindulni");
  await expectMarked(page, { linked: [], others: ["aber", "die Abfahrt"], duplicates: ["abfahren"] });
}

/** Removes "abfahren" from the words found on the page shown. */
async function removeAbfahren(page: Page): Promise<void> {
  await duplicateButton(page, "abfahren").click();
  await removeButton(page).click();
  await expect(duplicateButton(page, "abfahren")).toHaveCount(0);
}

/** Has "abfahren" found on the page shown and translated as `hungarian`, and waits until that is done. */
async function findAbfahrenAs(page: Page, hungarian: string): Promise<void> {
  const asked = (await translationRequests()).length;
  await findTranslated({ abfahren: hungarian });
  await confirmAround(page, "abfahren");
  await expect.poll(async () => (await translationRequests()).length).toBe(asked + 1);
  await expect(loadingRegions(page)).toHaveCount(0);
}

test.beforeEach(() =>
  enableModels([
    { model, task: "EXTRACTION", primary: true },
    { model, task: "TRANSLATION", primary: true },
  ]),
);

test("a phrase that begins with the word resembles it", async ({ page }) => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying(["auf", "Haus"]) });
  await createVocabularyCard({ id: "auf-jeden-fall-mindenkeppen", word: "auf jeden Fall", hungarian: "mindenképpen" });
  await createVocabularyCard({ id: "haustur-bejarat", word: "die Haustür", hungarian: "bejárat" });
  await findTranslated({ auf: "rajta", "das Haus": "ház" });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");

  await confirmAround(page, "auf", "Haus");

  await expectMarked(page, { linked: [], others: ["Haus"], duplicates: ["auf"] });
  await expect(pageText(page, "auf")).toHaveCSS("fill", await themeColor(page, "--warn-foreground"));
  await expect(pageText(page, "Haus")).toHaveCSS("fill", await themeColor(page, "--warn-soft"));
});

test("new words are not compared with each other", async ({ page }) => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying(["die Bank", "die Bank"]) });
  await findTranslated({ "die Bank": "pad" });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  await dragAround(page, pageText(page, "die Bank").first());
  await confirmSelection(page).click();
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await answerDrafts({ hungarian: { "die Bank": "bank" } });
  await dragAround(page, pageText(page, "die Bank").last());
  await confirmSelection(page).click();

  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await expectMarked(page, { linked: [], others: ["die Bank", "die Bank"] });
});

for (const { place, groupId, marked } of [
  { place: "in the group", groupId: "goethe", marked: { others: [], duplicates: ["abfahren"] } },
  { place: "outside a group", groupId: null, marked: { others: ["abfahren"], duplicates: [] } },
]) {
  test(`only cards of the source's group make a possible duplicate: a card ${place}`, async ({ page }) => {
    await createSourceGroup({ id: "goethe", name: "Goethe" });
    await createGoetheA1(groupId);
    await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY", groupId });
    await createVocabularyCard({ ...tavozniCard, sourceId: "goethe-a2", readiness: "DRAFT", sourcePageNumber: 8 });
    await findTranslated({ abfahren: "elindulni" });
    await openPage9(page);

    await confirmAround(page, "abfahren");

    await expectMarked(page, { linked: [], ...marked });
  });
}

test("a word with a card stays linked", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ id: "abfahren-elindulni", word: "abfahren", hungarian: "elindulni" });
  await createVocabularyCard(tavozniCard);
  await findTranslated({ abfahren: "elindulni" });
  await openPage9(page);

  await confirmAround(page, "abfahren");

  await expectMarked(page, { linked: ["abfahren"], others: [] });
});

test("a piece says when one of its words is a possible duplicate", async ({ page }) => {
  const { piece, words, links, buttons } = await findWordsOfFahren(page, [tavozniCard]);
  const duplicateColor = await themeColor(page, "--warn-foreground");
  await expect(piece).toHaveAccessibleDescription(possibleDuplicate);
  await expect(pageText(page, "fahren")).toHaveCSS("fill", duplicateColor);

  await piece.click();

  await expect(words).toHaveText(["fahren", "abfahren"]);
  await expect(words.first()).toHaveAccessibleDescription(noCard);
  await expect(buttons).toHaveText(["abfahren"]);
  await expect(buttons).toHaveAccessibleDescription(possibleDuplicate);
  await expect(buttons).toHaveCSS("color", duplicateColor);
  await expect(links).toHaveCount(0);
});

test("a possible duplicate counts on every page", async ({ page }) => {
  await findDuplicateOnPage9(page);

  await nextPage(page).click();

  await expect(pageField(page)).toHaveValue("10");
  await expect(highlighted(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveText("Create 3 Cards");
});

test("a possible duplicate is a button that looks as it is printed", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ ...tavozniCard, sourcePageNumber: 9 });
  await openPage9(page);
  const printed = await look(pageText(page, "abfahren"));

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: [], others: ["aber", "die Abfahrt"], duplicates: ["abfahren"] });
  expect(await look(pageText(page, "abfahren"))).toEqual(printed);
});

test("deleting the card takes the mark away", async ({ page }) => {
  await findDuplicateOnPage9(page);

  await viewAllCards(page).click();
  await page
    .getByRole("row", { name: /abfahren-tavozni/ })
    .getByRole("checkbox", { name: "Select card", exact: true })
    .click();
  await page.getByRole("button", { name: "Delete 1", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Confirmation", exact: true });
  await confirmation.getByRole("button", { name: "Yes", exact: true }).click();
  await expect(page.getByText("1 card(s) deleted", { exact: true })).toBeVisible();
  await page.goBack();

  await expect(pageField(page)).toHaveValue("9");
  await expectMarked(page, { linked: [], others: ["aber", "abfahren", "die Abfahrt"] });
});

test("a removed word gets no card", async ({ page }) => {
  await findDuplicateOnPage9(page);
  const asked = (await aiRequests()).length;

  await duplicateButton(page, "abfahren").click();
  await removeButton(page).click();

  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await expect(removeButton(page)).toHaveCount(0);
  await expectMarked(page, { linked: [], others: ["aber", "die Abfahrt"] });
  await expect(pageText(page, "abfahren")).toHaveCSS("fill", await themeColor(page, "--foreground"));
  await expect(extractedRegions(page)).toHaveCount(1);
  expect(await aiRequests()).toHaveLength(asked);

  await answerDuplicates([]);
  await createCards(page, "2 / 2");

  expect((await cardIds("goethe-a1")).toSorted()).toEqual(["aber-de", "abfahren-tavozni", "abfahrt-indulas"]);
});

test("Escape keeps the word", async ({ page }) => {
  await findDuplicateOnPage9(page);
  await duplicateButton(page, "abfahren").click();
  await expect(removeButton(page)).toBeFocused();

  await page.keyboard.press("Escape");

  await expect(removeButton(page)).toHaveCount(0);
  await expect(duplicateButton(page, "abfahren")).toBeFocused();
  await expectMarked(page, { linked: [], others: ["aber", "die Abfahrt"], duplicates: ["abfahren"] });
  await expect(createButton(page)).toHaveText("Create 3 Cards");
});

test("removes one of several words", async ({ page }) => {
  await enableModels([
    { model, task: "CLASSIFICATION", primary: true },
    { model, task: "DUPLICATE_DETECTION", primary: true },
  ]);
  const { piece, words, links, buttons } = await findWordsOfFahren(page, [tavozniCard]);
  await piece.click();
  await expect(words.last().getByRole("img", { name: "Remove", exact: true })).toBeVisible();
  await expect(buttons).toHaveAccessibleName("abfahren");

  await buttons.click();

  await expectMarked(page, { linked: [], others: ["fahren"] });
  await expect(piece).toHaveCount(0);
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  // With the keyboard, beside a link and a word that stay in the list.
  await createVocabularyCard({ id: "mitfahren-utazni", word: "mitfahren", hungarian: "utazni" });
  await page.reload();
  await expectPageOf(page, "Goethe A1");
  await findTranslated({ mitfahren: "utazni", abfahren: "elindulni", fahren: "menni" });
  await confirmAround(page, "fahren");
  await piece.press("Enter");
  await expect(words).toHaveText(["mitfahren", "abfahren", "fahren"]);
  await expect(links).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(buttons).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(words).toHaveCount(0);
  await expect(pageContent(page)).toBeFocused();
  await expect(piece).toHaveAccessibleDescription(noCard);
  await piece.click();
  await expect(words).toHaveText(["mitfahren", "fahren"]);
  await expect(buttons).toHaveCount(0);
});

test("nothing is left to create without the only new word", async ({ page }) => {
  await createGoetheA1WithTavozni();
  await findTranslated({ abfahren: "elindulni" });
  await openPage9(page);
  await confirmAround(page, "abfahren");
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  // With the keyboard, which goes on from the page afterwards.
  await duplicateButton(page, "abfahren").press("Enter");
  await expect(removeButton(page)).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(createButton(page)).toHaveCount(0);
  await expect(pageContent(page)).toBeFocused();
  await expect(extractedRegions(page)).toHaveCount(1);
});

test("a removed word stays removed when it is found again", async ({ page }) => {
  await findDuplicateOnPage9(page);
  await removeAbfahren(page);
  await dragAround(page, "der Absender");
  await expect(selectedArea(page, 1)).toBeVisible();
  await cancelSelection(page).click();
  await expect(extractedRegions(page)).toHaveCount(0);

  await findAbfahrenAs(page, "elindulni");

  await expect(extractedRegions(page)).toHaveCount(1);
  await expectMarked(page, { linked: [], others: [] });
  await expect(createButton(page)).toHaveCount(0);

  await findAbfahrenAs(page, "leválni");

  await expectMarked(page, { linked: [], others: [], duplicates: ["abfahren"] });
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("reloading brings a removed word back", async ({ page }) => {
  await findDuplicateOnPage9(page);
  await removeAbfahren(page);

  await page.reload();
  await expectPageOf(page, "Goethe A1");
  await findAbfahrenAs(page, "elindulni");

  await expectMarked(page, { linked: [], others: [], duplicates: ["abfahren"] });
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("a word stays in other sources", async ({ page }) => {
  await createPdfSource({ id: "goethe-a2", name: "Goethe A2", pdf: pdfSaying("abfahren") });
  await findDuplicateOnPage9(page);
  await removeAbfahren(page);

  await goToPagesOf(page, "Goethe A2");
  await findAbfahrenAs(page, "elindulni");

  await expectMarked(page, { linked: [], others: ["abfahren"] });
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});
