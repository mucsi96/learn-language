import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import { addPdf, createPdfSource, lastVisited, pdfSettings } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import {
  addPdfButton,
  cardTypeChoice,
  documentChoice,
  goToPage,
  loadingPage,
  nextPage,
  openPages,
  openPdfChoice,
  pageContent,
  pageField,
  pageText,
  pickPdf,
  previousPage,
  scrollDownAndPress,
  scrolledDown,
  viewAllCards,
} from "../source-pages.ts";

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
const uploading = (page: Page) => page.getByRole("status", { name: "Uploading", exact: true });

const notAPdf = (page: Page) => page.getByRole("main").getByRole("alert");

const megabyte = 1024 * 1024;

const teil2 = pdfSaying("Teil 2, Seite 1", "Teil 2, Seite 2", "Teil 2, Seite 3");

const a1 = "A1_SD1_Wortliste_02.pdf";
const a2 = "Goethe-Zertifikat_A2_Wortliste.pdf";

/** Adds the PDF source "Goethe A1", last visited at page 9 of its first PDF, with a second one named `secondPdf`. */
async function createGoetheA1({ secondPdf = a2 } = {}): Promise<void> {
  await createGoetheA1WithOnePdf();
  await addPdf({
    sourceId: "goethe-a1",
    fileName: secondPdf,
    pdf: pdfSaying(["GOETHE-ZERTIFIKAT A2", "DEUTSCHPRÜFUNG FÜR"], "Wortliste"),
  });
}

/** Adds the PDF source "Kursbuch" with "Teil 1.pdf" of 29 pages and "Teil 2.pdf" of 3 pages. */
async function createKursbuch(cardTypes = "VOCABULARY"): Promise<void> {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(29), cardTypes });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: teil2 });
}

/** Adds the PDF source "Goethe A1", last visited at page 9 of its only PDF. */
const createGoetheA1WithOnePdf = () =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", fileName: a1, pdf: textbook(29), lastVisitedPage: 9 });

/** Opens page 9 of "Teil 1.pdf" by an address that names no PDF, and waits for the choice of the PDFs too. */
async function openTeil1(page: Page): Promise<void> {
  await page.goto("/sources/kursbuch/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 1.pdf");
}

test("Document offers the PDFs in the order they were added", async ({ page }) => {
  await createGoetheA1();

  await openPages(page, "Goethe A1");

  await expect(documentChoice(page)).toHaveValue(a1);
  const main = page.getByRole("main");
  const controls = main.getByRole("combobox").or(main.getByRole("link")).or(main.getByRole("spinbutton"));
  await expect(controls).toHaveCount(5);
  for (const [index, name] of ["Document", "Previous page", "Page", "Next page", "View all cards"].entries()) {
    await expect(controls.nth(index)).toBeVisible();
    await expect(controls.nth(index)).toHaveAccessibleName(name);
  }
  await expect(documentChoice(page).getByRole("option")).toHaveText([a1, a2]);
});

test("Pages opens the PDF shown last", async ({ page }) => {
  await createGoetheA1();
  await openPages(page, "Goethe A1");
  await documentChoice(page).selectOption(a2);
  await expect(pageText(page, "GOETHE-ZERTIFIKAT A2")).toBeVisible();

  await openPages(page, "Goethe A1");

  await expect(pageText(page, "DEUTSCHPRÜFUNG FÜR")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue(a2);
  expect(await lastVisited("goethe-a1")).toEqual({ page: 1, fileName: a2 });
});

test("a source that was never opened starts with its first PDF", async ({ page }) => {
  await createPdfSource({
    id: "kursbuch",
    name: "Kursbuch",
    fileName: "Teil 2.pdf",
    pdf: textbook(10),
    startPage: 3,
  });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 1.pdf", pdf: textbook(10) });

  await openPages(page, "Kursbuch");

  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");
  await expect(pageField(page)).toHaveValue("3");
});

test("switching opens page 1 of the other PDF", async ({ page }) => {
  await createGoetheA1();
  await openPages(page, "Goethe A1");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await nextPage(page).click();
  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(pageField(page)).toHaveValue("10");

  await documentChoice(page).selectOption(a2);

  await expect(pageText(page, "GOETHE-ZERTIFIKAT A2")).toBeVisible();
  await expect(pageText(page, "die Abfahrt")).toHaveCount(0);
  await expect(documentChoice(page)).toHaveValue(a2);
  await expect(pageField(page)).toHaveValue("1");
  await expect(page).toHaveURL(`/sources/goethe-a1/pages/1?pdf=${a2}`);
  await expect(previousPage(page)).toBeDisabled();
  await expect(page).toHaveTitle("1 / goethe-a1 | Learn language");
  expect(await lastVisited("goethe-a1")).toEqual({ page: 1, fileName: a2 });
});

test("turning pages stays in the chosen PDF", async ({ page }) => {
  await createKursbuch();
  await openTeil1(page);

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(page).toHaveURL("/sources/kursbuch/pages/10?pdf=Teil+1.pdf");

  await documentChoice(page).selectOption("Teil 2.pdf");
  await nextPage(page).click();

  await expect(pageText(page, "Teil 2, Seite 2")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");

  await goToPage(page, "20");

  await expect(pageField(page)).toHaveValue("3");
  await expect(nextPage(page)).toBeDisabled();
});

test("going back to the first PDF starts at its page 1", async ({ page }) => {
  await createKursbuch();
  await openTeil1(page);
  await documentChoice(page).selectOption("Teil 2.pdf");
  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();

  await documentChoice(page).selectOption("Teil 1.pdf");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(documentChoice(page)).toHaveValue("Teil 1.pdf");
});

test("switching keeps the scroll position", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await createKursbuch();
  await openTeil1(page);

  await scrollDownAndPress(page, documentChoice(page), "ArrowDown");

  await expect(pageText(page, "Teil 2, Seite 1")).toBeAttached();
  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");
  await expect(pageField(page)).toHaveValue("1");
  expect(await scrolledDown(page)).toBe(400);
});

test("the address after switching leads to the same PDF", async ({ page }) => {
  await createKursbuch();
  await openTeil1(page);
  await documentChoice(page).selectOption("Teil 2.pdf");
  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();

  await page.reload();

  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();

  const address = page.url();
  await documentChoice(page).selectOption("Teil 1.pdf");
  await expect(pageText(page, "Seite 1")).toBeVisible();
  await page.goto(address);

  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");
});

test("the controls fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const secondPdf = "Goethe-Zertifikat_A2_Wortliste_mit_Beispielen_und_Formen_2016.pdf";
  await createGoetheA1({ secondPdf });
  await page.goto("/sources/goethe-a1/pages/9");

  await documentChoice(page).selectOption(secondPdf);

  await expect(pageText(page, "GOETHE-ZERTIFIKAT A2")).toBeVisible();
  await expectNoSidewaysScrolling(page);
  await expectWithinScreenWidth(page, [
    documentChoice(page),
    previousPage(page),
    pageField(page),
    nextPage(page),
    viewAllCards(page),
    addPdfButton(page),
  ]);
});

test("Card type comes before Document", async ({ page }) => {
  await createKursbuch("VOCABULARY,GRAMMAR");

  await page.goto("/sources/kursbuch/pages/1");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  const main = page.getByRole("main");
  const controls = main
    .getByRole("combobox")
    .or(main.getByRole("link"))
    .or(main.getByRole("spinbutton"))
    .or(main.getByRole("button"));
  const names = ["Card type", "Document", "Previous page", "Page", "Next page", "View all cards", "Add PDF document"];
  await expect(controls).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(controls.nth(index)).toBeVisible();
    await expect(controls.nth(index)).toHaveAccessibleName(name);
  }
});

test("both choices fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createKursbuch("VOCABULARY,GRAMMAR");

  await page.goto("/sources/kursbuch/pages/1");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expectWithinScreenWidth(page, [
    cardTypeChoice(page),
    documentChoice(page),
    previousPage(page),
    pageField(page),
    nextPage(page),
    viewAllCards(page),
    addPdfButton(page),
  ]);
  await expectNoSidewaysScrolling(page);
});

test("an address without a PDF opens the PDF shown last", async ({ page }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(29) });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: teil2, lastVisitedPage: 1 });

  await page.goto("/sources/kursbuch/pages/2");

  await expect(pageText(page, "Teil 2, Seite 2")).toBeVisible();
  expect(await lastVisited("kursbuch")).toEqual({ page: 2, fileName: "Teil 2.pdf" });
});

test("turning pages stays in the PDF the address names, whatever another window shows", async ({ page, context }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(29) });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: teil2, lastVisitedPage: 1 });
  await page.goto("/sources/kursbuch/pages/9?pdf=Teil+1.pdf");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  expect(await lastVisited("kursbuch")).toEqual({ page: 9, fileName: "Teil 1.pdf" });

  const otherWindow = await context.newPage();
  await otherWindow.goto("/sources/kursbuch/pages/1?pdf=Teil+2.pdf");
  await expect(pageText(otherWindow, "Teil 2, Seite 1")).toBeVisible();
  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expect(page).toHaveURL("/sources/kursbuch/pages/10?pdf=Teil+1.pdf");

  await previousPage(page).click();

  await expect(pageText(page, "Seite 9")).toBeVisible();
  await expect(page).toHaveURL("/sources/kursbuch/pages/9?pdf=Teil+1.pdf");

  await goToPage(page, "20");

  await expect(pageText(page, "Seite 20")).toBeVisible();
  await expect(pageField(page)).toHaveValue("20");
  await expect(page).toHaveURL("/sources/kursbuch/pages/20?pdf=Teil+1.pdf");
});

test("a PDF of another source is reported", async ({ page }) => {
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    fileName: "A1_SD1_Wortliste_02.pdf",
    pdf: textbook(29),
    lastVisitedPage: 9,
  });
  await createPdfSource({
    id: "goethe-b1",
    name: "Goethe B1",
    fileName: "Goethe-Zertifikat_B1_Wortliste.pdf",
    pdf: textbook(29),
  });

  await page.goto("/sources/goethe-a1/pages/1?pdf=Goethe-Zertifikat_B1_Wortliste.pdf");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(pageContent(page)).toHaveCount(0);
  expect(await lastVisited("goethe-a1")).toEqual({ page: 9, fileName: "A1_SD1_Wortliste_02.pdf" });
});

test("a PDF can be chosen when the address names one the source does not have", async ({ page }) => {
  await createKursbuch();

  await page.goto("/sources/kursbuch/pages/1?pdf=Teil+3.pdf");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(documentChoice(page).getByRole("option")).toHaveText(["Teil 1.pdf", "Teil 2.pdf"]);
  await expect(documentChoice(page)).toHaveValue("");

  await documentChoice(page).selectOption("Teil 1.pdf");

  await expect(pageText(page, "Seite 1")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 1.pdf");
});

test("adds a PDF and opens it", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await openPages(page, "Goethe A1");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await expect(pageField(page)).toHaveValue("9");
  await expect(documentChoice(page)).toHaveCount(0);

  await pickPdf(page, a2, pdfSaying("GOETHE-ZERTIFIKAT A2", "Wortliste"));

  await expect(documentChoice(page)).toHaveValue(a2);
  await expect(pageText(page, "GOETHE-ZERTIFIKAT A2")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(page).toHaveURL(`/sources/goethe-a1/pages/1?pdf=${a2}`);
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: [a1, a2] });
});

test("the added PDF is remembered", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await page.goto("/sources/goethe-a1/pages/9");
  await pickPdf(page, "Teil 2.pdf", teil2);
  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();

  await openPages(page, "Goethe A1");

  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");
});

test("the page stays readable while a PDF is uploaded", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  let finishUpload = () => {};
  const finishing = new Promise<void>((resolve) => (finishUpload = resolve));
  await page.route("**/api/source-document?*", async (route) => {
    await finishing;
    await route.fallback();
  });

  await pickPdf(page, "Teil 2.pdf", teil2);

  await expect(uploading(page)).toBeVisible();
  await expect(addPdfButton(page)).toBeDisabled();
  await expect(pageText(page, "Seite 9")).toBeVisible();

  finishUpload();

  await expect(pageText(page, "Teil 2, Seite 1")).toBeVisible();
  await expect(uploading(page)).toHaveCount(0);
  await expect(addPdfButton(page)).toBeEnabled();
  await expect(addPdfButton(page)).toBeFocused();
});

test("a newer edition takes the place of the PDF of its name", async ({ page }) => {
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: pdfSaying("Ausgabe 2012") });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: teil2 });
  await page.goto("/sources/kursbuch/pages/2?pdf=Teil+2.pdf");
  await expect(pageText(page, "Teil 2, Seite 2")).toBeVisible();

  await pickPdf(page, "Teil 1.pdf", pdfSaying("Ausgabe 2026"));

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  await expect(documentChoice(page)).toHaveValue("Teil 1.pdf");
  await expect(documentChoice(page).getByRole("option")).toHaveText(["Teil 1.pdf", "Teil 2.pdf"]);

  // Its page 1 is already open, so the address stays the same.
  await pickPdf(page, "Teil 1.pdf", pdfSaying("Ausgabe 2027"));

  await expect(pageText(page, "Ausgabe 2027")).toBeVisible();
  await expect(pageText(page, "Ausgabe 2026")).toHaveCount(0);
});

test("replaces the only PDF, also for another source", async ({ page }) => {
  const wortliste = { fileName: "Wortliste.pdf", pdf: textbook(29) };
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", ...wortliste });
  await createPdfSource({ id: "goethe-a1-neu", name: "Goethe A1 neu", ...wortliste });
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await pickPdf(page, "Wortliste.pdf", pdfSaying("Ausgabe 2026"));

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  await expect(documentChoice(page)).toHaveCount(0);

  await page.goto("/sources/goethe-a1-neu/pages/1");

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
});

test("a file that is not a readable PDF leaves the others usable", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await pickPdf(page, "test-file.pdf", Buffer.from("PDF content"));

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(pageContent(page)).toHaveCount(0);
  await expect(documentChoice(page)).toHaveValue("test-file.pdf");
  await expect(documentChoice(page).getByRole("option")).toHaveText([a1, "test-file.pdf"]);
  await expect(addPdfButton(page)).toBeEnabled();
  expect(await lastVisited("goethe-a1")).toEqual({ page: 9, fileName: a1 });

  await documentChoice(page).selectOption(a1);

  await expect(pageText(page, "Seite 1")).toBeVisible();
});

test("rejects a file that is not a PDF", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  const uploads: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/source-document")) uploads.push(request.url());
  });

  await pickPdf(page, "notes.txt", Buffer.from("Notizen"));

  await expect(notAPdf(page)).toHaveText("Only PDF files are allowed");
  await expect(pageField(page)).toHaveValue("9");
  await expect(documentChoice(page)).toHaveCount(0);
  expect(uploads).toEqual([]);
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: [a1] });

  await pickPdf(page, "WORTLISTE.PDF", teil2);

  await expect(documentChoice(page)).toHaveValue("WORTLISTE.PDF");
  await expect(notAPdf(page)).toHaveCount(0);
});

test("a failed upload can be tried again", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
  await page.route(
    "**/api/source-document?*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );

  await pickPdf(page, "Teil 2.pdf", teil2);

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(pageField(page)).toHaveValue("9");
  await expect(documentChoice(page)).toHaveCount(0);
  await expect(addPdfButton(page)).toBeEnabled();

  const choice = await openPdfChoice(page);
  // A browser ignores the choice of a file that is still chosen, which `setFiles` does not imitate.
  expect(await choice.element().evaluate((input: HTMLInputElement) => input.files?.length)).toBe(0);
  await choice.setFiles({ name: "Teil 2.pdf", mimeType: "application/pdf", buffer: teil2 });

  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");
  await expect(pageField(page)).toHaveValue("1");
});

test("a PDF that is too large is refused", async ({ page }) => {
  await createGoetheA1WithOnePdf();
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();

  await pickPdf(page, "big.pdf", Buffer.alloc(11 * megabyte));

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(pageField(page)).toHaveValue("9");
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: [a1] });
});
