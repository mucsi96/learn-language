// Which uploaded PDFs and page images are kept, and which are removed, each time the service starts.
import type { Page } from "@playwright/test";
import { chooseOption, pictureColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  addPdf,
  createExampleImage,
  createImageCollection,
  createPdfSource,
  createSource,
  exampleImageIds,
  getSource,
  lastVisited,
  pageImages,
  pdfSettings,
  type PlacedArea,
  rememberArea,
  rememberedAreas,
  sourceIds,
  storedFiles,
  storeFile,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { extractedRegions } from "../page-areas.ts";
import { createArbeitsblatt, picture } from "../page-images.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import {
  addDialog,
  addImageCollection,
  addPdfSource,
  cardType,
  create,
  createButton,
  fillInPdfSource,
  languageLevel,
  nameField,
  openAdd,
  sourceType,
} from "../pdf-sources.ts";
import { bluePicture, redPicture, yellowPicture } from "../pictures.ts";
import { restart } from "../pod.ts";
import { documentChoice, openActions, openPages, pageText } from "../source-pages.ts";

const a1 = "A1_SD1_Wortliste_02.pdf";
const a2 = "Goethe-Zertifikat_A2_Wortliste.pdf";
const b1 = "Goethe-Zertifikat_B1_Wortliste.pdf";
const orphan = "orphan-document.pdf";

const eins = { fileName: "eins.png", data: redPicture.png };

const startService = () => restart("server");

/** Adds the PDF source "Goethe A1" with `a1` as its only PDF. */
const createGoetheA1 = () =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", fileName: a1, pdf: textbook(29) });

/** Stores the uploaded file `orphan`, which belongs to no source and is not a readable PDF. */
const storeOrphan = () => storeFile(orphan, Buffer.from("PDF content"));

/** Deletes the source with the identifier `id` and the name `name` on the Sources page. */
async function deleteOnSourcesPage(page: Page, id: string, name: string): Promise<void> {
  const menu = await openActions(page, name);
  await menu.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect.poll(() => sourceIds()).not.toContain(id);
}

test("removes the documents of deleted sources at the next start, not before", async ({ page }) => {
  await createGoetheA1();
  await createPdfSource({ id: "goethe-b1", name: "Goethe B1", fileName: b1, pdf: textbook(2) });
  await createPdfSource({ id: "kursbuch", name: "Kursbuch", fileName: "Teil 1.pdf", pdf: textbook(2) });
  await addPdf({ sourceId: "kursbuch", fileName: "Teil 2.pdf", pdf: textbook(2) });
  await createArbeitsblatt(eins);
  await createImageCollection({
    id: "lesetext",
    name: "Lesetext",
    images: [{ fileName: "text.png", data: bluePicture.png }],
  });

  await deleteOnSourcesPage(page, "goethe-b1", "Goethe B1");
  await deleteOnSourcesPage(page, "kursbuch", "Kursbuch");
  await deleteOnSourcesPage(page, "arbeitsblatt", "Arbeitsblatt");

  expect(await storedFiles()).toEqual([a1, b1, "Teil 1.pdf", "Teil 2.pdf"]);

  await startService();

  expect(await storedFiles()).toEqual([a1]);
  expect(await pageImages("arbeitsblatt")).toEqual([]);
  await page.goto("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await page.goto("/sources/lesetext/pages/1");
  await expect(picture(page, "text.png")).toBeVisible();
  expect(await pictureColor(picture(page, "text.png"))).toBe(bluePicture.color);
});

test("removes a document no source has, also without any cards", async () => {
  await createGoetheA1();
  await createPdfSource({ id: "goethe-a2", name: "Goethe A2", fileName: a2, pdf: textbook(2) });
  await createPdfSource({ id: "goethe-b1", name: "Goethe B1", fileName: b1, pdf: textbook(2) });
  await createPdfSource({
    id: "test-source",
    name: "Test Source",
    fileName: "test-file.pdf",
    pdf: Buffer.from("PDF content"),
  });
  await storeOrphan();
  const yellow = await createExampleImage({ png: yellowPicture.png });

  await startService();

  expect(await storedFiles()).toEqual([a1, a2, b1, "test-file.pdf"]);
  expect(await pdfSettings("test-source")).toMatchObject({ fileNames: ["test-file.pdf"] });
  expect(await exampleImageIds()).toEqual([yellow]);
});

test("removes a PDF whose source could not be added", async ({ page }) => {
  await createGoetheA1();
  await fillInPdfSource(page, {
    name: "Test Source",
    fileName: "test-file.pdf",
    cardType: "Speech",
    level: "A1 - Beginner",
  });
  await page.route("**/api/sources", (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  await createButton(page).click();

  await expect(
    page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem"),
  ).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(addDialog(page)).toBeVisible();
  expect(await sourceIds()).toEqual(["goethe-a1"]);
  expect(await storedFiles()).toEqual([a1, "test-file.pdf"]);

  await startService();

  expect(await storedFiles()).toEqual([a1]);
});

test("sources keep all their PDFs, also one shared with a deleted source", async ({ page }) => {
  await createPdfSource({
    id: "kursbuch",
    name: "Kursbuch",
    cardTypes: "VOCABULARY",
    fileName: "Teil 1.pdf",
    pdf: pdfSaying("Teil 1, Seite 1"),
  });
  await addPdf({
    sourceId: "kursbuch",
    fileName: "Teil 2.pdf",
    pdf: pdfSaying("Teil 2, Seite 1", "Teil 2, Seite 2"),
    lastVisitedPage: 2,
  });
  const area: PlacedArea = {
    fileName: "Teil 2.pdf",
    page: 2,
    edges: { left: 50, top: 80, right: 200, bottom: 120 },
  };
  await rememberArea({ sourceId: "kursbuch", ...area });
  const wortliste = { fileName: "Wortliste.pdf", pdf: pdfSaying("Ausgabe 2026") };
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", ...wortliste });
  await createPdfSource({ id: "goethe-a1-neu", name: "Goethe A1 neu", ...wortliste });

  await deleteOnSourcesPage(page, "goethe-a1", "Goethe A1");
  await startService();

  expect(await storedFiles()).toEqual(["Teil 1.pdf", "Teil 2.pdf", "Wortliste.pdf"]);
  expect(await lastVisited("kursbuch")).toEqual({ page: 2, fileName: "Teil 2.pdf" });
  expect(await rememberedAreas("kursbuch")).toEqual([area]);

  await openPages(page, "Kursbuch");

  await expect(pageText(page, "Teil 2, Seite 2")).toBeVisible();
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(extractedRegions(page)).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("Teil 2.pdf");

  await documentChoice(page).selectOption("Teil 1.pdf");

  await expect(pageText(page, "Teil 1, Seite 1")).toBeVisible();

  await page.goto("/sources/goethe-a1-neu/pages/1");

  await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
});

test("keeps the page images of a source that became another type", async ({ page }) => {
  await createArbeitsblatt(eins);
  await openAdd(page);
  await nameField(page).fill("Arbeitsblatt");
  await sourceType(page, "JSON").check();
  await cardType(page, "Speech").check();
  await chooseOption(page, languageLevel(page), "A1 - Beginner");
  await create(page);
  expect(await getSource("arbeitsblatt")).toMatchObject({ sourceType: "JSON" });

  await startService();
  await addImageCollection(page, { name: "Arbeitsblatt", cardTypes: ["Speech"], level: "A1 - Beginner" });
  await openPages(page, "Arbeitsblatt");

  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/1");
  await expect(picture(page, "eins.png")).toBeVisible();
  expect(await pictureColor(picture(page, "eins.png"))).toBe(redPicture.color);
});

test("removes no document until a source has one", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await storeOrphan();

  await startService();

  expect(await storedFiles()).toEqual([orphan]);

  await addPdfSource(page, { name: "Goethe A1", fileName: a1, cardType: "Speech", level: "A1 - Beginner" });
  await startService();

  expect(await storedFiles()).toEqual([a1]);
});

test("keeps the PDF of the only source with one after its deletion", async ({ page }) => {
  await createGoetheA1();

  await deleteOnSourcesPage(page, "goethe-a1", "Goethe A1");
  await startService();

  expect(await storedFiles()).toEqual([a1]);
});

test("a page image of a source is enough to remove unused documents", async () => {
  await createArbeitsblatt(eins);
  await storeOrphan();

  await startService();

  expect(await storedFiles()).toEqual([]);
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: "eins.png" }]);
});

test("removes unused pictures while no source has a document", async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "baum", word: "Baum" });
  await createExampleImage({ png: yellowPicture.png });
  await storeOrphan();

  await startService();

  expect(await exampleImageIds()).toEqual([]);
  expect(await storedFiles()).toEqual([orphan]);
});
