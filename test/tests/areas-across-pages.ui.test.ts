import type { Page } from "@playwright/test";
import { aiRequests, findWords, holdAnswers, refuseWork, releaseAnswers, wordRequests } from "../ai.ts";
import { chooseOption, edges } from "../app.ts";
import { createPdfSource, enableModels } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmAround,
  confirmSelection,
  cornersAround,
  createGoetheA1,
  createKursbuch,
  drag,
  dragAround,
  expectAround,
  expectPageOf,
  extractedRegions,
  findAberAndSelectAbsender,
  highlighted,
  loadingRegions,
  noCard,
  openPage,
  openPage9,
  pictureColors,
  removeSelection,
  selectedArea,
} from "../page-areas.ts";
import { makePdf, type PdfText, pdfSaying, textbook } from "../pdf-making.ts";
import { openAiRefusal } from "../provider-billing.ts";
import {
  choosePages,
  documentChoice,
  goToPage,
  nextPage,
  openActionsMenu,
  openPages,
  pageContent,
  pageField,
  pageText,
  pickPdf,
  previousPage,
  viewAllCards,
} from "../source-pages.ts";

const model = "gpt-5.6-sol";
const abfahrtExample = "Vor der Abfahrt rufe ich an.";

/**
 * Adds the PDF source "Lesebuch" of flowing text. Its pages have these texts, those of the first page in red and those of
 * any other in blue, and end with their number in black.
 */
const createLesebuch = (...texts: string[]) =>
  createPdfSource({
    id: "lesebuch",
    name: "Lesebuch",
    formatType: "FLOWING_TEXT",
    pdf: makePdf(
      texts.map((text, index): { texts: PdfText[] } => ({
        texts: [
          { text, x: 60, y: 100, color: index === 0 ? "red" : "blue" },
          { text: `Seite ${index + 1}`, x: 280, y: 800 },
        ],
      })),
    ),
  });

/** Opens page 1 of "Teil 1.pdf" of "Kursbuch" and selects an area around "der Apfel" there. */
async function selectApfel(page: Page): Promise<void> {
  await createKursbuch();
  await openPage(page, "/sources/kursbuch/pages/1?pdf=Teil+1.pdf", "Kursbuch");
  await dragAround(page, "der Apfel");
  await expectAround(selectedArea(page, 1), [pageText(page, "der Apfel")]);
}

/** Opens page 9 of "Goethe A1" and selects the area from "aber" to `last` there. */
async function selectAber(page: Page, last = "aber"): Promise<void> {
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, "aber", last);
  await expectAround(selectedArea(page, 1), [pageText(page, "aber"), pageText(page, last)]);
}

/** Goes to the Sources page without loading the app anew. */
async function goToSources(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
}

/** Goes to the Sources page without loading the app anew and chooses "Pages" for the source named `name`. */
async function goToPagesOf(page: Page, name: string): Promise<void> {
  await goToSources(page);
  await choosePages(await openActionsMenu(page, name));
  await expectPageOf(page, name);
}

/** Goes to the Sources page without loading the app anew and adds the source `name` with the file `pdf` named `fileName`. */
async function goToSourcesAndAdd(page: Page, name: string, fileName: string, pdf: Buffer): Promise<void> {
  await goToSources(page);
  await page.getByRole("button", { name: "Add Source", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Add New Source", exact: true });
  await dialog.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await dialog.getByRole("checkbox", { name: "Speech", exact: true }).check();
  await dialog.getByRole("radio", { name: "PDF Document", exact: true }).check();
  const choosing = page.waitForEvent("filechooser");
  await dialog.getByRole("button", { name: "browse", exact: true }).click();
  await (await choosing).setFiles({ name: fileName, mimeType: "application/pdf", buffer: pdf });
  await chooseOption(page, dialog.getByRole("combobox", { name: "Language Level", exact: true }), "A1 - Beginner");
  await dialog.getByRole("button", { name: "Create", exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

/** The model asked by each request for words, with the colours of each picture it got. */
const askedWithColors = async (page: Page) =>
  Promise.all(
    (await wordRequests()).map(async (request) => ({
      model: request.model,
      colors: await pictureColors(page, request),
    })),
  );

test.beforeEach(() => enableModels([{ model, task: "EXTRACTION", primary: true }]));

test("words found stay on their page while more are found on the next", async ({ page }) => {
  await findWords("aber", "abfahren", "die Abfahrt");
  await createGoetheA1();
  await openPage9(page);

  await confirmAround(page, "aber", abfahrtExample);

  await expect(highlighted(page)).toHaveText(["aber", "abfahren", "die Abfahrt"]);
  await expect(extractedRegions(page)).toHaveCount(1);

  await nextPage(page).click();

  await expect(pageText(page, "ankommen")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await findWords("ankommen", "die Ankunft");
  await dragAround(page, "ankommen", "die Ankunft");

  await expectAround(selectedArea(page, 1), [pageText(page, "ankommen"), pageText(page, "die Ankunft")]);

  await confirmSelection(page).click();

  await expect(highlighted(page)).toHaveText(["ankommen", "die Ankunft"]);
  for (const piece of await highlighted(page).all()) await expect(piece).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);

  await previousPage(page).click();

  await expect(highlighted(page)).toHaveText(["aber", "abfahren", "die Abfahrt"]);
  for (const piece of await highlighted(page).all()) await expect(piece).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAround(extractedRegions(page), [pageText(page, "aber"), pageText(page, abfahrtExample)]);
  const requests = await wordRequests();
  expect(requests.map((request) => request.model)).toEqual([model, model]);
  // The words of page 9 are printed in red there, and those of page 10 in blue.
  const colors = await Promise.all(requests.map((request) => pictureColors(page, request)));
  expect(colors).toEqual([[["red"]], [["blue"]]]);
});

test("areas fit pages of different sizes", async ({ page }) => {
  await findWords("aber", "die Adresse");
  await createPdfSource({
    id: "selection-test",
    name: "Selection Test",
    pdf: makePdf([
      {
        width: 600,
        height: 800,
        texts: [
          { text: "aber", x: 60, y: 100 },
          { text: "Adresse", x: 60, y: 250 },
        ],
      },
      {
        width: 800,
        height: 800,
        texts: [
          { text: "ankommen", x: 60, y: 100 },
          { text: "Ankunft", x: 90, y: 130 },
        ],
      },
    ]),
  });
  await openPage(page, "/sources/selection-test/pages/1", "Selection Test");
  await confirmAround(page, "aber", "Adresse");
  await expect(highlighted(page)).toHaveText(["aber", "Adresse"]);

  await findWords("ankommen", "die Ankunft");
  await nextPage(page).click();
  await confirmAround(page, "ankommen", "Ankunft");

  await expect(pageText(page, "ankommen")).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);
  const [region, word] = [await edges(extractedRegions(page)), await edges(pageText(page, "ankommen"))];
  expect(region.left).toBeLessThan(word.left);
  expect(region.top).toBeLessThan(word.top);
  expect(region.right).toBeGreaterThan(word.right);

  await previousPage(page).click();

  await expectAround(extractedRegions(page), [pageText(page, "aber"), pageText(page, "Adresse")]);
});

test("words found while another page is shown are there on return", async ({ page }) => {
  await findWords("aber");
  await holdAnswers(model);
  await createGoetheA1();
  await openPage9(page);

  await confirmAround(page, "aber");
  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(loadingRegions(page)).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await releaseAnswers(model);

  await expect(loadingRegions(page)).toHaveCount(0);

  await previousPage(page).click();

  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);
  expect(await wordRequests()).toHaveLength(1);
});

test("cancelling clears all pages", async ({ page }) => {
  await findAberAndSelectAbsender(page);

  await nextPage(page).click();
  await dragAround(page, "ankommen");
  await expectAround(selectedArea(page, 2), [pageText(page, "ankommen")]);
  await cancelSelection(page).click();

  await expect(pageText(page, "ankommen")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(selectedArea(page, 2)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);

  await previousPage(page).click();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(pageText(page, "aber")).toHaveAccessibleDescription("");
});

test("a newer edition starts without the words found before", async ({ page }) => {
  await createKursbuch();
  await openPage(page, "/sources/kursbuch/pages/1?pdf=Teil+1.pdf", "Kursbuch");
  await findWords("der Apfel");
  await confirmAround(page, "der Apfel");
  await expect(highlighted(page)).toHaveText(["der Apfel"]);
  await documentChoice(page).selectOption("Teil 2.pdf");
  await findWords("die Birne");
  await confirmAround(page, "die Birne");
  await expect(highlighted(page)).toHaveText(["die Birne"]);

  // The newer edition has the same word at the same place.
  await pickPdf(page, "Teil 1.pdf", pdfSaying(["der Apfel", "Ausgabe 2026"]));

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(pageText(page, "der Apfel")).toHaveAccessibleDescription("");

  await documentChoice(page).selectOption("Teil 2.pdf");

  await expect(pageText(page, "die Birne")).toHaveAccessibleDescription(noCard);
  await expectAround(extractedRegions(page), [pageText(page, "die Birne")]);
});

test("a selected area is kept while turning pages", async ({ page }) => {
  await createGoetheA1();
  await openPages(page, "Goethe A1");
  await expectPageOf(page, "Goethe A1");
  await dragAround(page, "aber", abfahrtExample);

  await expect(confirmSelection(page)).toBeVisible();

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(confirmSelection(page)).toBeVisible();

  await previousPage(page).click();

  await expectAround(selectedArea(page, 1), [pageText(page, "aber"), pageText(page, abfahrtExample)]);
});

test("a selected area is there again when going to its page by number", async ({ page }) => {
  await selectAber(page);

  await goToPage(page, "20");
  await expect(pageText(page, "Seite 20")).toBeVisible();
  await goToPage(page, "9");

  await expectAround(selectedArea(page, 1), [pageText(page, "aber")]);
});

test("each PDF of a source shows its own areas", async ({ page }) => {
  await selectApfel(page);

  await documentChoice(page).selectOption("Teil 2.pdf");

  await expect(pageText(page, "die Birne")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toContainText("1");

  await documentChoice(page).selectOption("Teil 1.pdf");

  await expectAround(selectedArea(page, 1), [pageText(page, "der Apfel")]);
});

test("areas and words are there again after visiting the cards", async ({ page }) => {
  await findAberAndSelectAbsender(page);

  await viewAllCards(page).click();

  await expect(page.getByRole("heading", { level: 1, name: "Cards", exact: true })).toBeVisible();
  await expect(confirmSelection(page)).toHaveCount(0);

  await page.goBack();

  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await expectAround(selectedArea(page, 1), [pageText(page, "der Absender")]);
});

test("another source has its own areas", async ({ page }) => {
  await createPdfSource({ id: "goethe-a2", name: "Goethe A2", pdf: textbook(29), lastVisitedPage: 9 });
  await selectAber(page);

  await goToPagesOf(page, "Goethe A2");

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);

  await goToPagesOf(page, "Goethe A1");

  await expect(pageField(page)).toHaveValue("9");
  await expectAround(selectedArea(page, 1), [pageText(page, "aber")]);
  await expect(confirmSelection(page)).toContainText("1");
});

test("a word found once is highlighted in the areas of both pages", async ({ page }) => {
  await findWords("das Lied");
  await createLesebuch("das Lied", "das Lied", "das Lied");
  await openPage(page, "/sources/lesebuch/pages/1", "Lesebuch");
  await dragAround(page, "das Lied");
  await nextPage(page).click();
  await expect(pageText(page, "Seite 2")).toBeVisible();
  await confirmAround(page, "das Lied");

  await expect(pageText(page, "das Lied")).toHaveAccessibleDescription(noCard);

  await previousPage(page).click();

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(pageText(page, "das Lied")).toHaveAccessibleDescription(noCard);

  await goToPage(page, "3");

  await expect(pageText(page, "Seite 3")).toBeVisible();
  await expect(pageText(page, "das Lied")).toHaveAccessibleDescription("");
  await expect(highlighted(page)).toHaveCount(0);
});

test("a newer edition of a PDF starts without areas", async ({ page }) => {
  await selectApfel(page);
  await documentChoice(page).selectOption("Teil 2.pdf");
  await dragAround(page, "die Birne");
  await expectAround(selectedArea(page, 2), [pageText(page, "die Birne")]);

  await pickPdf(page, "Teil 1.pdf", pdfSaying("Ausgabe 2026"));

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(selectedArea(page, 2)).toHaveCount(0);
  await expect(confirmSelection(page)).toContainText("1");

  await documentChoice(page).selectOption("Teil 2.pdf");

  await expectAround(selectedArea(page, 1), [pageText(page, "die Birne")]);
});

test("a PDF replaced by adding a source loses its areas", async ({ page }) => {
  await selectApfel(page);
  await documentChoice(page).selectOption("Teil 2.pdf");
  await dragAround(page, "die Birne");
  await expectAround(selectedArea(page, 2), [pageText(page, "die Birne")]);

  await goToSourcesAndAdd(page, "Neues Kursbuch", "Teil 1.pdf", pdfSaying("Ausgabe 2026"));
  await goToPagesOf(page, "Kursbuch");

  await expectAround(selectedArea(page, 1), [pageText(page, "die Birne")]);
  await expect(confirmSelection(page)).toContainText("1");

  await documentChoice(page).selectOption("Teil 1.pdf");

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toContainText("1");
});

test("the same place can be selected on another page", async ({ page }) => {
  await selectAber(page, abfahrtExample);
  const { start, end } = await cornersAround(page, "aber", abfahrtExample);
  const area = await edges(selectedArea(page, 1));

  await nextPage(page).click();
  await expect(pageText(page, "Seite 10")).toBeVisible();
  await drag(page, start, end);

  await expect(selectedArea(page, 2)).toBeVisible();
  expect(await edges(selectedArea(page, 2))).toEqual(area);
  await expect(confirmSelection(page)).toContainText("2");
});

test("numbers continue on the next page", async ({ page }) => {
  await selectAber(page, abfahrtExample);

  await nextPage(page).click();

  await expect(pageText(page, "ankommen")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toContainText("1");
  await expect(cancelSelection(page)).toBeVisible();

  await dragAround(page, "ankommen", "die Ankunft");

  await expect(selectedArea(page, 2)).toHaveText("2");
  await expectAround(selectedArea(page, 2), [pageText(page, "ankommen"), pageText(page, "die Ankunft")]);
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toContainText("2");
  expect(await aiRequests()).toEqual([]);
});

test("removing an area renumbers those on other pages", async ({ page }) => {
  await selectAber(page);
  await nextPage(page).click();
  await dragAround(page, "ankommen");
  await expectAround(selectedArea(page, 2), [pageText(page, "ankommen")]);

  await goToPage(page, "9");
  await removeSelection(page, 1).click();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(pageContent(page).getByRole("region", { name: /^Selected area/ })).toHaveCount(0);
  await expect(confirmSelection(page)).toContainText("1");

  await nextPage(page).click();

  await expectAround(selectedArea(page, 1), [pageText(page, "ankommen")]);
});

test("areas of two pages are one request", async ({ page }) => {
  await findWords("hören", "das Lied");
  await createLesebuch("hören", "das Lied");
  await openPage(page, "/sources/lesebuch/pages/1", "Lesebuch");
  await dragAround(page, "hören");
  await nextPage(page).click();
  await confirmAround(page, "das Lied");

  await expect(pageText(page, "das Lied")).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAround(extractedRegions(page), [pageText(page, "das Lied")]);
  expect(await askedWithColors(page)).toEqual([{ model, colors: [["red"], ["blue"]] }]);

  await previousPage(page).click();

  await expect(pageText(page, "hören")).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAround(extractedRegions(page), [pageText(page, "hören")]);
});

test("pictures are in the order of selecting", async ({ page }) => {
  await findWords();
  await createGoetheA1();
  await openPage(page, "/sources/goethe-a1/pages/10", "Goethe A1");
  await dragAround(page, "ankommen");
  await previousPage(page).click();
  await dragAround(page, "aber");
  await expectAround(selectedArea(page, 2), [pageText(page, "aber")]);

  await goToPage(page, "11");
  await expect(pageText(page, "Seite 11")).toBeVisible();
  await confirmSelection(page).click();

  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
  // "ankommen" is printed in blue and "aber" in red.
  expect(await askedWithColors(page)).toEqual([{ model, colors: [["blue"], ["red"]] }]);
});

test("areas of two PDFs are one request", async ({ page }) => {
  await findWords();
  await selectApfel(page);
  await documentChoice(page).selectOption("Teil 2.pdf");
  await confirmAround(page, "die Birne");

  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(loadingRegions(page)).toHaveCount(0);
  expect(await askedWithColors(page)).toEqual([{ model, colors: [["red"], ["blue"]] }]);
});

test("a failed request leaves no areas on any page", async ({ page }) => {
  await refuseWork(model, openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
  await selectAber(page);
  await nextPage(page).click();
  await dragAround(page, "ankommen");
  await expectAround(selectedArea(page, 2), [pageText(page, "ankommen")]);

  await confirmSelection(page).click();

  await expect(page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem")).toHaveText(
    /^An error occurred\./,
  );
  await expect(pageText(page, "ankommen")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);

  await previousPage(page).click();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(pageText(page, "aber")).toHaveAccessibleDescription("");
});

test("reloading clears the areas of other pages", async ({ page }) => {
  await selectAber(page);
  await nextPage(page).click();
  await expect(pageText(page, "Seite 10")).toBeVisible();

  await page.reload();
  await previousPage(page).click();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
});
