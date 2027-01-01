// Words found on a page that have no card but begin like one.
import { answerDrafts } from "../ai.ts";
import { themeColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createPdfSource, createSource, createSourceGroup, enableModels } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  confirmAround,
  confirmSelection,
  createButton,
  createGoetheA1,
  dragAround,
  expectMarked,
  findTranslated,
  findWordsOfFahren,
  findWordsOfPage9,
  highlighted,
  noCard,
  openPage,
  openPage9,
  possibleDuplicate,
} from "../page-areas.ts";
import { pdfSaying } from "../pdf-making.ts";
import { nextPage, pageField, pageText } from "../source-pages.ts";

const model = "gpt-5.6-sol";

/** A card of "abfahren" in another meaning than the one found on the page. */
const tavozniCard = { id: "abfahren-tavozni", word: "abfahren", hungarian: "távozni" };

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
  const { piece, words, links } = await findWordsOfFahren(page, [tavozniCard]);
  const duplicateColor = await themeColor(page, "--warn-foreground");
  await expect(piece).toHaveAccessibleDescription(possibleDuplicate);
  await expect(pageText(page, "fahren")).toHaveCSS("fill", duplicateColor);

  await piece.click();

  await expect(words).toHaveText(["fahren", "abfahren"]);
  await expect(words.first()).toHaveAccessibleDescription(noCard);
  await expect(words.last()).toHaveAccessibleDescription(possibleDuplicate);
  await expect(words.last()).toHaveCSS("color", duplicateColor);
  await expect(links).toHaveCount(0);
});

test("a possible duplicate counts on every page", async ({ page }) => {
  await enableModels([
    { model, task: "CLASSIFICATION", primary: true },
    { model, task: "DUPLICATE_DETECTION", primary: true },
  ]);
  await createGoetheA1();
  await createVocabularyCard({ ...tavozniCard, sourcePageNumber: 9 });
  await findWordsOfPage9(page);
  await expectMarked(page, { linked: [], others: ["aber", "die Abfahrt"], duplicates: ["abfahren"] });

  await nextPage(page).click();

  await expect(pageField(page)).toHaveValue("10");
  await expect(highlighted(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveText("Create 3 Cards");
});
