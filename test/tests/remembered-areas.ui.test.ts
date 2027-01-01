// Areas that cards were created from, outlined again on later visits to their page.
import type { Page } from "@playwright/test";
import { answerDrafts, type DraftAnswers, holdAnswers, refuseWork, releaseAnswers } from "../ai.ts";
import { edges, expectNoSidewaysScrolling } from "../app.ts";
import { closeProgress, createVocabularyCard, mark } from "../cards.ts";
import { closeButton, completions, createCards, findNewWords, progressCount } from "../creating-cards.ts";
import {
  addPdf,
  type AreaEdges,
  cardIds,
  createPdfSource,
  enableModels,
  getCard,
  getSource,
  rememberArea,
  rememberedAreas,
  rememberedCalls,
  sourceIds,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  abfahrtArea,
  abfahrtExample,
  cancelSelection,
  confirmAround,
  confirmSelection,
  cornersAround,
  createButton,
  createGoetheA1,
  createKursbuch,
  dragAround,
  expectAround,
  expectMarked,
  extractedRegions,
  findTranslated,
  findWordsOfPage9,
  highlighted,
  loadingRegions,
  noCard,
  openPage,
  openPage9,
  removeSelection,
  selectedArea,
} from "../page-areas.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { addPdfSource, cardType, openEdit, update } from "../pdf-sources.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { documentChoice, nextPage, openActions, pageContent, pageText, pickPdf, previousPage } from "../source-pages.ts";

const model = "gpt-5.6-sol";

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Adds "Goethe A1" with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9. */
async function createGoetheA1WithArea(): Promise<void> {
  await createGoetheA1();
  await rememberArea({ sourceId: "goethe-a1", fileName: "goethe-a1.pdf", page: 9, edges: abfahrtArea });
}

/** The area around the first text of a page made by `pdfSaying` or of page 1 of either PDF of "Kursbuch". */
const firstTextArea = { left: 50.5, top: 80.25, right: 130, bottom: 110 };

/** Adds "Kursbuch" with a remembered area around the text on page 1 of each of the PDFs `fileNames`. */
async function createKursbuchWithAreas(...fileNames: string[]): Promise<void> {
  await createKursbuch();
  for (const fileName of fileNames) {
    await rememberArea({ sourceId: "kursbuch", fileName, page: 1, edges: firstTextArea });
  }
}

/** Opens page 1 of "Teil 1.pdf" of "Kursbuch", where the remembered area is around "der Apfel". */
async function openApfel(page: Page): Promise<void> {
  await openPage(page, "/sources/kursbuch/pages/1?pdf=Teil+1.pdf", "Kursbuch");
  await expectOnlyAreaAround(page, "der Apfel");
}

/** Adds the card for "aber", which came from page 9 of "Goethe A1". */
const createAberCard = () =>
  createVocabularyCard({ id: "aber-de", word: "aber", hungarian: "de", sourcePageNumber: 9 });

/** Checks that exactly these regions are outlined, each around its texts, in the order they were selected. */
async function expectAreasAround(page: Page, ...areas: string[][]): Promise<void> {
  await expect(extractedRegions(page)).toHaveCount(areas.length);
  for (const [index, texts] of areas.entries()) {
    await expectAround(
      extractedRegions(page).nth(index),
      texts.map((text) => pageText(page, text)),
    );
  }
}

/** Checks that exactly one region is outlined, around `texts`. */
const expectOnlyAreaAround = (page: Page, ...texts: string[]) => expectAreasAround(page, texts);

/** Checks that exactly one region is outlined, around "aber" and "Vor der Abfahrt rufe ich an.". */
const expectOnlyAbfahrtArea = (page: Page) => expectOnlyAreaAround(page, "aber", abfahrtExample);

/** Answers the question whether to delete something with "Yes". */
async function confirmDeleting(page: Page): Promise<void> {
  const confirmation = page.getByRole("dialog", { name: "Confirmation", exact: true });
  await confirmation.getByRole("button", { name: "Yes", exact: true }).click();
}

/** What models answer about the words of the other areas when their cards are completed. */
const otherCompletions = {
  wordType: { "der Absender": "NOUN", ankommen: "VERB", "der Apfel": "NOUN", "die Birne": "NOUN" },
  gender: { "der Absender": "MASCULINE", "der Apfel": "MASCULINE", "die Birne": "FEMININE" },
  english: { "der Absender": "sender", ankommen: "to arrive", "der Apfel": "apple", "die Birne": "pear" },
  swissGerman: { "der Absender": "Absänder", ankommen: "aacho", "der Apfel": "Öpfel", "die Birne": "Bire" },
} satisfies DraftAnswers;

/** Has the area from "aber" to "Vor der Abfahrt rufe ich an." confirmed, in which three words without a card are found. */
async function confirmAbfahrtArea(page: Page): Promise<void> {
  await createGoetheA1();
  await findNewWords(page, 3, "elindulni");
}

/** Has the area around `word` confirmed, which is found there and translated as `hungarian`. */
async function confirmWord(page: Page, word: string, hungarian: string): Promise<void> {
  await answerDrafts(otherCompletions);
  await findTranslated({ [word]: hungarian });
  await confirmAround(page, word);
}

/** Creates the cards of the confirmed areas, of which `completed` are, such as "3 / 3", and closes the dialog. */
async function createAndClose(page: Page, completed: string): Promise<void> {
  await createCards(page, completed);
  await closeProgress(page);
}

/** The corners of a drag around the pieces from `first` to `last`, in points of the page shown. */
async function draggedArea(page: Page, first: string, last: string) {
  const { start, end } = await cornersAround(page, first, last);
  const shown = await edges(pageContent(page));
  // The page is 595 points wide.
  const points = (pixels: number) => (pixels * 595) / shown.width;
  return {
    left: points(start.x - shown.left),
    top: points(start.y - shown.top),
    right: points(end.x - shown.left),
    bottom: points(end.y - shown.top),
  };
}

test.beforeEach(() =>
  enableModels(
    ["EXTRACTION", "TRANSLATION", "CLASSIFICATION", "IMAGE_DESCRIPTION"].map((task) => ({
      model,
      task,
      primary: true,
    })),
  ),
);

test("creating cards remembers the area", async ({ page }) => {
  await confirmAbfahrtArea(page);
  await createCards(page, "3 / 3");

  // Not polled: the area is remembered by the time "Close" is offered.
  const remembered = await rememberedAreas("goethe-a1");
  expect(remembered).toMatchObject([{ fileName: "goethe-a1.pdf", page: 9 }]);

  await closeProgress(page);

  for (const [edge, place] of Object.entries(await draggedArea(page, "aber", abfahrtExample))) {
    // Nearly the same, as the mouse moves by whole pixels and the page has a border.
    expect(Math.abs(remembered[0].edges[edge as keyof AreaEdges] - place)).toBeLessThan(1.5);
  }
  await expectOnlyAbfahrtArea(page);

  await nextPage(page).click();

  await expect(pageText(page, "ankommen")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await previousPage(page).click();

  await expectOnlyAbfahrtArea(page);

  await page.reload();

  await expectOnlyAbfahrtArea(page);
});

test("remembers the areas of several pages", async ({ page }) => {
  await confirmAbfahrtArea(page);
  await nextPage(page).click();
  await confirmWord(page, "ankommen", "megérkezni");
  await expect(createButton(page)).toHaveText("Create 4 Cards");
  await createAndClose(page, "4 / 4");

  await page.reload();

  await expectOnlyAreaAround(page, "ankommen");

  await previousPage(page).click();

  await expectOnlyAbfahrtArea(page);
});

test("remembers an area whose words all had cards", async ({ page }) => {
  await createGoetheA1();
  await createAberCard();
  await openPage9(page);
  await confirmWord(page, "aber", "de");
  await expectMarked(page, { linked: ["aber"], others: [] });
  await confirmWord(page, "der Absender", "feladó");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await createAndClose(page, "1 / 1");

  await page.reload();

  await expectAreasAround(page, ["aber"], ["der Absender"]);
});

test("remembers the area when some cards fail", async ({ page }) => {
  await createGoetheA1();
  // Without an arranged answer, the word type of "aber" is refused.
  const { aber: _, ...otherTypes } = completions.wordType;
  await answerDrafts({ ...completions, wordType: otherTypes });
  await findWordsOfPage9(page);
  await expect(createButton(page)).toHaveText("Create 3 Cards");
  await createAndClose(page, "2 / 3");

  await page.reload();

  await expectOnlyAbfahrtArea(page);
});

test("remembers nothing when every card fails", async ({ page }) => {
  await confirmAbfahrtArea(page);
  await refuseWork("wordType", openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
  await createAndClose(page, "0 / 3");

  await expect(extractedRegions(page)).toHaveCount(1);

  await page.reload();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
});

test("remembers nothing when the learner leaves before the end", async ({ page }) => {
  await confirmAbfahrtArea(page);
  await holdAnswers("wordType");
  await createButton(page).click();
  await expect(progressCount(page, "0 / 3")).toBeVisible();
  await expect(mark(page, "aber")).toHaveAccessibleDescription("In progress. aber: Detecting word type...");

  await page.reload();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await releaseAnswers("wordType");
  // The calls go on without the learner and are logged once they are answered.
  await expect
    .poll(async () => (await rememberedCalls()).filter(({ task }) => task === "CLASSIFICATION").length)
    .toBeGreaterThan(0);

  expect(await rememberedAreas("goethe-a1")).toEqual([]);
});

test("an area is outlined once however often cards are created", async ({ page }) => {
  await confirmAbfahrtArea(page);
  await createAndClose(page, "3 / 3");
  await confirmWord(page, "der Absender", "feladó");
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await createAndClose(page, "1 / 1");

  await expect(extractedRegions(page)).toHaveCount(2);

  await page.reload();

  await expectAreasAround(page, ["aber", abfahrtExample], ["der Absender"]);
});

test("remembers the areas of two PDFs", async ({ page }) => {
  await createKursbuch();
  await openPage(page, "/sources/kursbuch/pages/1?pdf=Teil+1.pdf", "Kursbuch");
  await confirmWord(page, "der Apfel", "alma");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await documentChoice(page).selectOption("Teil 2.pdf");
  await confirmWord(page, "die Birne", "körte");
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await createAndClose(page, "2 / 2");

  await page.reload();

  await expectOnlyAreaAround(page, "die Birne");

  await documentChoice(page).selectOption("Teil 1.pdf");

  await expectOnlyAreaAround(page, "der Apfel");
});

test("cancelling keeps the remembered areas", async ({ page }) => {
  await confirmAbfahrtArea(page);
  await createAndClose(page, "3 / 3");
  await dragAround(page, "der Absender");
  await expect(selectedArea(page, 1)).toBeVisible();

  await cancelSelection(page).click();

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expectOnlyAbfahrtArea(page);
  await expectMarked(page, { linked: [], others: [] });
  await expect(pageText(page, "aber")).toHaveAccessibleDescription("");
});

test("areas that cannot be remembered are remembered with the next cards", async ({ page }) => {
  await confirmAbfahrtArea(page);
  let answer = () => {};
  const answered = new Promise<void>((resolve) => (answer = resolve));
  await page.route(
    "**/api/source-page/areas",
    async (route) => {
      await answered;
      await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
    },
    { times: 1 },
  );
  const asked = page.waitForRequest("**/api/source-page/areas");
  await createButton(page).click();
  await asked;
  await expect(progressCount(page, "3 / 3")).toBeVisible();
  // Only once it is known whether the areas are remembered.
  await expect(closeButton(page)).toHaveCount(0);

  answer();

  await expect(closeButton(page)).toBeVisible();
  await expect(progressCount(page, "3 / 3")).toBeVisible();
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  for (const id of ["aber-de", "abfahren-elindulni", "abfahrt-indulas"]) {
    expect((await getCard(id))?.readiness).toBe("IN_REVIEW");
  }

  await closeProgress(page);

  await expectOnlyAbfahrtArea(page);
  await expectMarked(page, { linked: ["aber", "abfahren", "die Abfahrt"], others: [] });

  await confirmWord(page, "der Absender", "feladó");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await createAndClose(page, "1 / 1");
  await page.reload();

  await expectAreasAround(page, ["aber", abfahrtExample], ["der Absender"]);
});

test("only the outline comes back", async ({ page }) => {
  await createGoetheA1WithArea();
  await createAberCard();

  await openPage9(page);

  await expectOnlyAbfahrtArea(page);
  await expect(extractedRegions(page)).toHaveText("");
  await expect(pageText(page, "aber")).toBeVisible();
  await expect(pageText(page, abfahrtExample)).toBeVisible();
  await expectMarked(page, { linked: [], others: [] });
  await expect(pageText(page, "aber")).toHaveAccessibleDescription("");
  await expect(pageContent(page).getByRole("button")).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
  expect(await rememberedCalls()).toEqual([]);
});

test("the outline follows the page on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createGoetheA1WithArea();

  await openPage9(page);

  await expectOnlyAbfahrtArea(page);
  await expectNoSidewaysScrolling(page);
});

test("another PDF of the source has none", async ({ page }) => {
  const [a1, a2] = ["A1_SD1_Wortliste_02.pdf", "Goethe-Zertifikat_A2_Wortliste.pdf"];
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", fileName: a1, pdf: pdfSaying("Wortliste A1") });
  await addPdf({ sourceId: "goethe-a1", fileName: a2, pdf: pdfSaying("Wortliste A2") });
  await rememberArea({ sourceId: "goethe-a1", fileName: a1, page: 1, edges: abfahrtArea });

  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");

  await expect(pageText(page, "Wortliste A1")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);

  await documentChoice(page).selectOption(a2);

  await expect(pageText(page, "Wortliste A2")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await documentChoice(page).selectOption(a1);

  await expect(pageText(page, "Wortliste A1")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);
});

test("another source with the same PDF has none", async ({ page }) => {
  const file = { fileName: "Wortliste.pdf", pdf: pdfSaying("Wortliste") };
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", ...file });
  await createPdfSource({ id: "goethe-a1-neu", name: "Goethe A1 neu", ...file });
  await rememberArea({ sourceId: "goethe-a1", fileName: file.fileName, page: 1, edges: abfahrtArea });

  await openPage(page, "/sources/goethe-a1-neu/pages/1", "Goethe A1 neu");

  await expect(pageText(page, "Wortliste")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");

  await expect(extractedRegions(page)).toHaveCount(1);
});

test("finds words again inside a remembered area", async ({ page }) => {
  await createGoetheA1WithArea();
  await createAberCard();
  await findTranslated({ aber: "de" });
  await openPage9(page);

  await dragAround(page, "aber");

  await expectAround(selectedArea(page, 1), [pageText(page, "aber")]);
  await expect(removeSelection(page, 1)).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);

  await confirmSelection(page).click();

  await expectMarked(page, { linked: ["aber"], others: [] });
  await expect(extractedRegions(page)).toHaveCount(2);
  await expect(pageText(page, "abfahren")).toHaveAccessibleDescription("");
});

test("a failure keeps the remembered area", async ({ page }) => {
  await createGoetheA1WithArea();
  await refuseWork(model, openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
  await openPage9(page);

  await confirmAround(page, "aber");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expectOnlyAbfahrtArea(page);
});

test("reloading keeps only the remembered areas", async ({ page }) => {
  await createGoetheA1WithArea();
  await findTranslated({ "der Absender": "feladó" });
  await openPage9(page);
  await confirmAround(page, "der Absender");
  await expect(pageText(page, "der Absender")).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(2);

  await page.reload();

  await expectOnlyAbfahrtArea(page);
  await expect(pageText(page, "der Absender")).toHaveAccessibleDescription("");
  await expect(highlighted(page)).toHaveCount(0);
});

test("stays when its cards are deleted", async ({ page }) => {
  await createGoetheA1WithArea();
  await createAberCard();
  await page.goto("/sources/goethe-a1/cards");
  await page
    .getByRole("table", { name: "Cards", exact: true })
    .getByRole("checkbox", { name: "Select card", exact: true })
    .check();
  await page.getByRole("button", { name: "Delete 1", exact: true }).click();
  await confirmDeleting(page);
  await expect.poll(() => cardIds("goethe-a1")).toEqual([]);

  await openPage9(page);

  await expectOnlyAbfahrtArea(page);
});

test("stays when the source gets another card type", async ({ page }) => {
  await createGoetheA1WithArea();
  await openEdit(page, "Goethe A1");
  await cardType(page, "Speech").check();
  await update(page);
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ cardTypes: "VOCABULARY,SPEECH" });

  await openPage9(page);

  await expectOnlyAbfahrtArea(page);
});

test("a source added again starts without areas", async ({ page }) => {
  const file = { fileName: "Wortliste.pdf", pdf: textbook(29) };
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", ...file });
  await rememberArea({ sourceId: "goethe-a1", fileName: file.fileName, page: 9, edges: abfahrtArea });
  await openPage9(page);
  await expectOnlyAbfahrtArea(page);
  const menu = await openActions(page, "Goethe A1");
  await menu.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await confirmDeleting(page);
  await expect.poll(sourceIds).toEqual([]);

  await addPdfSource(page, {
    name: "Goethe A1",
    cardType: "Vocabulary",
    formatType: "Word list with examples",
    ...file,
  });
  await openPage9(page);

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
});

test("a newer edition forgets the areas on it", async ({ page }) => {
  await createKursbuchWithAreas("Teil 1.pdf", "Teil 2.pdf");
  await openApfel(page);

  await pickPdf(page, "Teil 1.pdf", pdfSaying("Ausgabe 2026"));

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await page.reload();

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await documentChoice(page).selectOption("Teil 2.pdf");

  await expectOnlyAreaAround(page, "die Birne");
});

test("replacing a PDF while adding a source forgets its areas", async ({ page }) => {
  const file = { fileName: "Wortliste.pdf", pdf: pdfSaying("Ausgabe 2012") };
  const vocabulary = { cardType: "Vocabulary", formatType: "Word list with examples" };
  const openGoetheA1 = () => openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", ...file });
  await rememberArea({ sourceId: "goethe-a1", fileName: file.fileName, page: 1, edges: firstTextArea });

  // The same file replaces nothing.
  await addPdfSource(page, { name: "Goethe A1 Kopie", ...vocabulary, ...file });
  await openGoetheA1();

  await expect(pageText(page, "Ausgabe 2012")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);

  await addPdfSource(page, {
    name: "Goethe A1 neu",
    ...vocabulary,
    fileName: file.fileName,
    pdf: pdfSaying("Ausgabe 2026"),
  });
  await openGoetheA1();

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
});

test("a failed upload keeps the areas", async ({ page }) => {
  await createKursbuchWithAreas("Teil 1.pdf");
  await openApfel(page);
  await page.route("**/api/source-document?*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await pickPdf(page, "Teil 1.pdf", pdfSaying("Ausgabe 2026"));

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await page.reload();

  await expectOnlyAreaAround(page, "der Apfel");
});
