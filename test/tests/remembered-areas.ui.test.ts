// Areas that cards were created from, outlined again on later visits to their page.
import type { Page } from "@playwright/test";
import { refuseWork } from "../ai.ts";
import { expectNoSidewaysScrolling } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  addPdf,
  cardIds,
  createPdfSource,
  enableModels,
  getSource,
  rememberArea,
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
  createButton,
  createGoetheA1,
  dragAround,
  expectAround,
  expectMarked,
  extractedRegions,
  findTranslated,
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
import { documentChoice, openActions, pageContent, pageText } from "../source-pages.ts";

const model = "gpt-5.6-sol";

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Adds "Goethe A1" with the remembered area from "aber" to "Vor der Abfahrt rufe ich an." on page 9. */
async function createGoetheA1WithArea(): Promise<void> {
  await createGoetheA1();
  await rememberArea({ sourceId: "goethe-a1", fileName: "goethe-a1.pdf", page: 9, edges: abfahrtArea });
}

/** Adds the card for "aber", which came from page 9 of "Goethe A1". */
const createAberCard = () =>
  createVocabularyCard({ id: "aber-de", word: "aber", hungarian: "de", sourcePageNumber: 9 });

/** Checks that exactly one region is outlined, around "aber" and "Vor der Abfahrt rufe ich an.". */
async function expectOnlyAbfahrtArea(page: Page): Promise<void> {
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAround(extractedRegions(page), [pageText(page, "aber"), pageText(page, abfahrtExample)]);
}

/** Answers the question whether to delete something with "Yes". */
async function confirmDeleting(page: Page): Promise<void> {
  const confirmation = page.getByRole("dialog", { name: "Confirmation", exact: true });
  await confirmation.getByRole("button", { name: "Yes", exact: true }).click();
}

test.beforeEach(() =>
  enableModels([
    { model, task: "EXTRACTION", primary: true },
    { model, task: "TRANSLATION", primary: true },
  ]),
);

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
