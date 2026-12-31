import type { Page } from "@playwright/test";
import { acceptWork, answerWords, holdAnswers, refuseWork, releaseAnswers, wordRequests } from "../ai.ts";
import { edges, themeColor } from "../app.ts";
import { addPdf, createPdfSource, enableModels, rememberedCalls } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmSelection,
  createGoetheA1,
  dragAround,
  expectAround,
  extractedRegions,
  openPage,
  openPage9,
  selectedArea,
} from "../page-areas.ts";
import { makePdf, pdfSaying } from "../pdf-making.ts";
import { pictureContent } from "../pictures.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { addPdfButton, nextPage, pageContent, pageText } from "../source-pages.ts";

const model = "gpt-5.6-sol";
const noCard = "Card does not exist";
const abfahrtExample = "Vor der Abfahrt rufe ich an.";
const adresseExample = "Können Sie mir seine Adresse sagen?";

const loadingRegions = (page: Page) => page.getByRole("status", { name: "Loading regions", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
/** The highlighted pieces of text, line by line. Playwright knows their role `mark`, but its types leave it out. */
const highlighted = (page: Page) => pageContent(page).getByRole("mark" as Parameters<Page["getByRole"]>[0]);

/** Makes every model find exactly `words`. */
const findWords = (...words: string[]) => answerWords(words.map((word) => ({ word })));

/** Selects the area around the pieces from `first` to `last` and has the words in it found. */
async function confirmAround(page: Page, first: string, last = first): Promise<void> {
  await dragAround(page, first, last);
  await confirmSelection(page).click();
}

/** Has "aber" found on page 9 and selects another area around "der Absender". */
async function findAberAndSelectAbsender(page: Page): Promise<void> {
  await findWords("aber");
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, "aber");
  await expect(highlighted(page)).toHaveText(["aber"]);
  await dragAround(page, "der Absender");
  await expect(selectedArea(page, 1)).toBeVisible();
}

test.beforeEach(() => enableModels([{ model, task: "EXTRACTION", primary: true }]));

test("two areas are one request with their pictures", async ({ page }) => {
  await findWords();
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, "aber", abfahrtExample);
  await dragAround(page, "der Absender", adresseExample);
  await expect(selectedArea(page, 2)).toBeVisible();
  await expect(confirmSelection(page)).toContainText("2");
  const areas = [await edges(selectedArea(page, 1)), await edges(selectedArea(page, 2))];

  await confirmSelection(page).click();

  await expect(extractedRegions(page)).toHaveCount(2);
  expect(await Promise.all((await extractedRegions(page).all()).map(edges))).toEqual(areas);
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toHaveCount(0);
  await expect(loadingRegions(page)).toHaveCount(0);
  const requests = await wordRequests();
  expect(requests.map((request) => request.model)).toEqual([model]);
  const pictures = await Promise.all(requests[0].pictures.map(({ data }) => pictureContent(page, data)));
  // The words of the first area are printed in red, those of the second in blue and the page's number in black.
  expect(pictures.map(({ colors }) => colors)).toEqual([["red"], ["blue"]]);
  for (const [index, { width, height }] of pictures.entries()) {
    const { top, bottom, width: areaWidth } = areas[index];
    expect(width / height).toBeCloseTo(areaWidth / (bottom - top), 1);
  }
  expect(await rememberedCalls()).toEqual([{ model, type: "CHAT", task: "EXTRACTION" }]);
});

test("reads the PDF shown, not the one opened last", async ({ page, context }) => {
  await findWords();
  const place = { x: 60, y: 100 };
  await createPdfSource({
    id: "kursbuch",
    name: "Kursbuch",
    fileName: "Teil 1.pdf",
    pdf: makePdf([[{ text: "der Apfel", color: "red", ...place }]]),
  });
  await addPdf({
    sourceId: "kursbuch",
    fileName: "Teil 2.pdf",
    pdf: makePdf([[{ text: "die Birne", color: "blue", ...place }]]),
  });
  await openPage(page, "/sources/kursbuch/pages/1?pdf=Teil+1.pdf", "Kursbuch");
  await expect(pageText(page, "der Apfel")).toBeVisible();
  const otherTab = await context.newPage();
  await openPage(otherTab, "/sources/kursbuch/pages/1?pdf=Teil+2.pdf", "Kursbuch");
  await expect(pageText(otherTab, "die Birne")).toBeVisible();
  await page.bringToFront();

  await confirmAround(page, "der Apfel");

  await expect.poll(async () => (await wordRequests()).length).toBe(1);
  const [{ pictures }] = await wordRequests();
  expect(pictures).toHaveLength(1);
  expect((await pictureContent(page, pictures[0].data)).colors).toEqual(["red"]);
});

test("the page stays usable while words are being found", async ({ page }) => {
  await findWords("aber");
  await holdAnswers(model);
  await createGoetheA1();
  await openPage9(page);

  await confirmAround(page, "aber", abfahrtExample);

  await expect(loadingRegions(page)).toBeVisible();
  await expect(pageText(page, "aber")).toBeVisible();
  await expect(pageText(page, "aber")).not.toHaveAccessibleDescription(noCard);

  await dragAround(page, "der Absender");

  await expectAround(selectedArea(page, 1), [pageText(page, "der Absender")]);

  await releaseAnswers(model);

  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expect(selectedArea(page, 1)).toBeVisible();
});

test("highlights the words found", async ({ page }) => {
  await findWords("aber", "abfahren", "die Abfahrt");
  await createGoetheA1();
  await openPage9(page);

  await confirmAround(page, "aber", abfahrtExample);

  await expect(highlighted(page)).toHaveText(["aber", "abfahren", "die Abfahrt"]);
  const highlight = await themeColor(page, "--warn-soft");
  for (const word of ["aber", "abfahren", "die Abfahrt"]) {
    await expect(pageText(page, word)).toHaveAccessibleDescription(noCard);
    await expect(pageText(page, word)).toHaveCSS("fill", highlight);
  }
  for (const other of ["Ab morgen muss ich arbeiten.", abfahrtExample, "der Absender"]) {
    await expect(pageText(page, other)).toHaveAccessibleDescription("");
    await expect(pageText(page, other)).not.toHaveCSS("fill", highlight);
  }
});

test("a word printed elsewhere is not highlighted there", async ({ page }) => {
  await findWords("aber");
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying(["aber", "Seite 1", "aber"]) });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  const [upper, lower] = [pageText(page, "aber").first(), pageText(page, "aber").last()];
  await expect(pageText(page, "aber")).toHaveCount(2);

  await dragAround(page, upper);
  await confirmSelection(page).click();

  await expect(upper).toHaveAccessibleDescription(noCard);
  await expect(highlighted(page)).toHaveCount(1);
  await expect(lower).toHaveAccessibleDescription("");
});

test("ignores printed hints and case", async ({ page }) => {
  await findWords("das Angebot", "der Aufzug", "ankommen", "der Kollege");
  await createPdfSource({
    id: "goethe-b1",
    name: "Goethe B1",
    languageLevel: "B1",
    pdf: pdfSaying(["das Angebot, -e", "Aufzug (Lift)", "ANKOMMEN", "Kollege/Kollegin", "-e"]),
  });
  await openPage(page, "/sources/goethe-b1/pages/1", "Goethe B1");

  await dragAround(page, "das Angebot, -e", "-e");
  await confirmSelection(page).click();

  await expect(highlighted(page)).toHaveText(["das Angebot, -e", "Aufzug (Lift)", "ANKOMMEN", "Kollege/Kollegin"]);
  for (const piece of await highlighted(page).all()) await expect(piece).toHaveAccessibleDescription(noCard);
  await expect(pageText(page, "-e")).toHaveAccessibleDescription("");
});

test("a piece for several words lists them", async ({ page }) => {
  await findWords("fahren", "abfahren", "der Zug");
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("fahren") });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  const piece = pageContent(page).getByRole("button", { name: "fahren", exact: true });
  const words = page.getByRole("dialog", { name: "Words for fahren", exact: true }).getByRole("listitem");

  await confirmAround(page, "fahren");

  await expect(piece).toHaveAccessibleDescription(noCard);
  await expect(pageText(page, "fahren")).toHaveCSS("fill", await themeColor(page, "--warn-soft"));

  await piece.click();

  await expect(words).toHaveText(["fahren", "abfahren"]);
  for (const word of await words.all()) await expect(word).toHaveAccessibleDescription(noCard);

  // The same piece in another confirmed area also stands for the words found there, and with the keyboard it lists them too.
  await page.keyboard.press("Escape");
  await expect(words).toHaveCount(0);
  await expect(piece).toBeFocused();
  await findWords("fahren", "losfahren");
  await confirmAround(page, "fahren");
  await expect(extractedRegions(page)).toHaveCount(2);
  await expect(loadingRegions(page)).toHaveCount(0);
  await piece.press("Enter");

  await expect(words).toHaveText(["fahren", "abfahren", "losfahren"]);

  await page.keyboard.press("Shift+Tab");
  await expect(words).toHaveCount(0);
  await expect(addPdfButton(page)).toBeFocused();
});

test("finds the words of further areas", async ({ page }) => {
  await findWords("aber", "abfahren", "die Abfahrt");
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, "aber", abfahrtExample);
  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await findWords("der Absender", "Achtung", "die Adresse");

  await dragAround(page, "der Absender", adresseExample);

  await expectAround(selectedArea(page, 1), [pageText(page, "der Absender"), pageText(page, adresseExample)]);

  await confirmSelection(page).click();

  await expect(highlighted(page)).toHaveText([
    "aber",
    "abfahren",
    "die Abfahrt",
    "der Absender",
    "Achtung",
    "die Adresse",
  ]);
  for (const piece of await highlighted(page).all()) await expect(piece).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(2);
  const requests = await wordRequests();
  expect(requests.map((request) => request.model)).toEqual([model, model]);
  const colors = await Promise.all(
    requests.map(({ pictures }) =>
      Promise.all(pictures.map(async ({ data }) => (await pictureContent(page, data)).colors)),
    ),
  );
  // The first area is printed in red and the second in blue.
  expect(colors).toEqual([[["red"]], [["blue"]]]);
});

test("an area without vocabulary highlights nothing", async ({ page }) => {
  await findWords();
  await createGoetheA1();
  await openPage9(page);

  await confirmAround(page, "Seite 9");

  await expect.poll(rememberedCalls).toHaveLength(1);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(highlighted(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveCount(0);
});

test("an area can be selected again after a failure", async ({ page }) => {
  await findAberAndSelectAbsender(page);
  await refuseWork(model, openAiRefusal(400, "invalid_request_error", null, "Invalid input"));

  await confirmSelection(page).click();

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAround(extractedRegions(page), [pageText(page, "aber")]);
  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await expect(pageText(page, "der Absender")).toHaveAccessibleDescription("");

  await acceptWork(model);
  await findWords("der Absender");
  await dragAround(page, "der Absender");
  // With the keyboard, as the notification covers the button for some seconds.
  await confirmSelection(page).press("Enter");

  await expect(pageText(page, "der Absender")).toHaveAccessibleDescription(noCard);
  await expect(highlighted(page)).toHaveText(["aber", "der Absender"]);
});

test("cancelling also clears the words found before", async ({ page }) => {
  await findAberAndSelectAbsender(page);

  await cancelSelection(page).click();

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(pageText(page, "aber")).toBeVisible();
  await expect(pageText(page, "aber")).toHaveAccessibleDescription("");
});

test("another page starts without areas", async ({ page }) => {
  await findAberAndSelectAbsender(page);

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(highlighted(page)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
});

test("reloading clears the areas", async ({ page }) => {
  await findAberAndSelectAbsender(page);

  await page.reload();

  await expect(pageText(page, "aber")).toBeVisible();
  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(pageText(page, "aber")).toHaveAccessibleDescription("");
});
