import { findWords, holdAnswers, releaseAnswers, wordRequests } from "../ai.ts";
import { edges } from "../app.ts";
import { createPdfSource, enableModels } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmAround,
  confirmSelection,
  createGoetheA1,
  createKursbuch,
  dragAround,
  expectAround,
  extractedRegions,
  highlighted,
  loadingRegions,
  noCard,
  openPage,
  openPage9,
  pictureColors,
  selectedArea,
} from "../page-areas.ts";
import { makePdf, pdfSaying } from "../pdf-making.ts";
import { documentChoice, nextPage, pageText, pickPdf, previousPage } from "../source-pages.ts";

const model = "gpt-5.6-sol";
const abfahrtExample = "Vor der Abfahrt rufe ich an.";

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
  await findWords("aber");
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, "aber");
  await expect(highlighted(page)).toHaveText(["aber"]);
  await dragAround(page, "der Absender");
  await expect(selectedArea(page, 1)).toBeVisible();

  await nextPage(page).click();
  await dragAround(page, "ankommen");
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
