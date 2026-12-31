import type { Page } from "@playwright/test";
import { chooseOption, tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { addPdf, cardIds, createPdfSource, createSource, getSource, pdfSettings, sourceIds } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { choosePages, documentChoice, openActions, openActionsMenu, openPages, pageText } from "../source-pages.ts";

const addDialog = (page: Page) => page.getByRole("dialog", { name: "Add New Source", exact: true });
const editDialog = (page: Page) => page.getByRole("dialog", { name: "Edit Source", exact: true });
/** Whichever of the two dialogs is open: they show the same fields. */
const sourceDialog = (page: Page) => addDialog(page).or(editDialog(page));
const nameField = (page: Page) => sourceDialog(page).getByRole("textbox", { name: "Name", exact: true });
const cardType = (page: Page, name: string) => sourceDialog(page).getByRole("checkbox", { name, exact: true });
const languageLevel = (page: Page) =>
  sourceDialog(page).getByRole("combobox", { name: "Language Level", exact: true });
const sourceTypes = (page: Page) =>
  sourceDialog(page).getByRole("radiogroup", { name: "Source Type", exact: true }).getByRole("radio");
const sourceType = (page: Page, name: string) => sourceDialog(page).getByRole("radio", { name, exact: true });
const formatType = (page: Page) => sourceDialog(page).getByRole("combobox", { name: "Format Type", exact: true });
const content = (page: Page) => sourceDialog(page).getByRole("group", { name: "Content", exact: true });
const pdfHint = (page: Page) => sourceDialog(page).getByText("PDF files only", { exact: true });
const dropText = (page: Page) =>
  sourceDialog(page).getByText("Drag and drop a PDF file here or browse", { exact: true });
const pdfArea = (page: Page) => content(page).getByRole("group", { name: "PDF", exact: true });
const chosenFile = (page: Page, fileName: string) => pdfArea(page).getByText(fileName, { exact: true });
const notAPdf = (page: Page) => pdfArea(page).getByRole("alert");
const removeFile = (page: Page) => pdfArea(page).getByRole("button", { name: "Remove file", exact: true });
const startPage = (page: Page) => content(page).getByRole("spinbutton", { name: "Start Page", exact: true });
const typingPractice = (page: Page) =>
  sourceDialog(page).getByRole("checkbox", { name: "Practice typing the answer", exact: true });
const createButton = (page: Page) => addDialog(page).getByRole("button", { name: "Create", exact: true });
const updateButton = (page: Page) => editDialog(page).getByRole("button", { name: "Update", exact: true });
const listedSources = (page: Page) => tableColumns(page.getByRole("table", { name: "Sources" }), ["Name", "Level"]);

const uploadingPdf = (page: Page) => addDialog(page).getByRole("status", { name: "Uploading PDF", exact: true });
const uploadFailed = (page: Page) => addDialog(page).getByRole("alert").filter({ hasText: /^Upload failed$/ });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

const megabyte = 1024 * 1024;

/** Loads the Sources page and opens the Add Source dialog. */
async function openAdd(page: Page): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Add Source", exact: true }).click();
  await expect(addDialog(page)).toBeVisible();
}

/** Picks a file with "browse", whether or not the dialog takes it. */
async function pickFile(page: Page, fileName: string, data: Buffer): Promise<void> {
  const choosing = page.waitForEvent("filechooser");
  await pdfArea(page).getByRole("button", { name: "browse", exact: true }).click();
  await (await choosing).setFiles({ name: fileName, mimeType: "application/pdf", buffer: data });
}

/** Chooses a PDF with "browse". */
async function browse(page: Page, fileName: string, pdf: Buffer): Promise<void> {
  await pickFile(page, fileName, pdf);
  await expect(chosenFile(page, fileName)).toBeVisible();
}

/** Drops a file on the area for the PDF. */
async function dropFile(page: Page, fileName: string): Promise<void> {
  await pdfArea(page).drop({ files: { name: fileName, mimeType: "application/pdf", buffer: textbook(2) } });
}

type NewPdfSource = {
  name: string;
  /** "test.pdf" by default. */
  fileName?: string;
  /** Two pages by default. */
  pdf?: Buffer;
  /** Left as preset by default. */
  startPage?: string;
  /** "Speech" by default. */
  cardType?: string;
  /** "A1 - Beginner" by default. */
  level?: string;
  /** Not chosen by default. */
  formatType?: string;
};

/** Loads the Sources page and fills in the Add Source dialog for a PDF source. */
async function fillInPdfSource(page: Page, source: NewPdfSource): Promise<void> {
  await openAdd(page);
  await nameField(page).fill(source.name);
  await cardType(page, source.cardType ?? "Speech").check();
  await sourceType(page, "PDF Document").check();
  await browse(page, source.fileName ?? "test.pdf", source.pdf ?? textbook(2));
  if (source.startPage !== undefined) await startPage(page).fill(source.startPage);
  await chooseOption(page, languageLevel(page), source.level ?? "A1 - Beginner");
  if (source.formatType !== undefined) await chooseOption(page, formatType(page), source.formatType);
}

/** Creates the source filled in; the dialog closes once it is stored. */
async function create(page: Page): Promise<void> {
  await createButton(page).click();
  await expect(addDialog(page)).toHaveCount(0);
}

/** Adds a PDF source through the dialog. */
async function addPdfSource(page: Page, source: NewPdfSource): Promise<void> {
  await fillInPdfSource(page, source);
  await create(page);
}

/** Holds back the uploads from now on, until the returned function is called. */
async function holdBackUploads(page: Page): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/documents?*", async (route) => {
    await released;
    await route.fallback();
  });
  return release;
}

/** Loads the Sources page and opens the Edit Source dialog of the source named `name`, once it shows its settings. */
async function openEdit(page: Page, name: string): Promise<void> {
  const menu = await openActions(page, name);
  await menu.getByRole("menuitem", { name: "Edit", exact: true }).click();
  await expect(nameField(page)).toHaveValue(name);
}

/** Saves the Edit Source dialog, which closes before the changes are stored. */
async function update(page: Page): Promise<void> {
  await updateButton(page).click();
  await expect(editDialog(page)).toHaveCount(0);
}

test("creates a PDF source", async ({ page }) => {
  await fillInPdfSource(page, {
    name: "Test Source",
    fileName: "test-file.pdf",
    startPage: "1",
    cardType: "Vocabulary",
    level: "B2 - Upper Intermediate",
    formatType: "Word list with examples",
  });
  await create(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Test Source", Level: "B2" }]);
  expect(await getSource("test-source")).toMatchObject({
    name: "Test Source",
    sourceType: "PDF",
    cardTypes: "VOCABULARY",
    languageLevel: "B2",
    typingPractice: false,
    aiLanguage: "HUNGARIAN",
  });
  expect(await pdfSettings("test-source")).toEqual({
    startPage: 1,
    formatType: "WORD_LIST_WITH_EXAMPLES",
    lastVisitedPage: null,
    fileNames: ["test-file.pdf"],
  });
});

test("the options follow the source type", async ({ page }) => {
  await openAdd(page);

  await expect(sourceTypes(page)).toHaveCount(2);
  await expect(sourceTypes(page).nth(0)).toHaveAccessibleName("PDF Document");
  await expect(sourceTypes(page).nth(1)).toHaveAccessibleName("JSON");

  await sourceType(page, "PDF Document").check();

  await expect(pdfHint(page)).toBeVisible();
  await expect(startPage(page)).toHaveValue("1");
  await expect(typingPractice(page)).toHaveCount(0);

  await sourceType(page, "JSON").check();

  await expect(typingPractice(page)).toBeVisible();
  await expect(pdfHint(page)).toHaveCount(0);
  await expect(startPage(page)).toHaveCount(0);
});

test("a new source opens at its start page", async ({ page }) => {
  await addPdfSource(page, { name: "Goethe A1", pdf: textbook(29), startPage: "9" });

  await choosePages(await openActionsMenu(page, "Goethe A1"));

  await expect(page).toHaveURL("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
});

test("chooses and removes a file", async ({ page }) => {
  await openAdd(page);
  await sourceType(page, "PDF Document").check();

  await expect(dropText(page)).toBeVisible();
  await expect(pdfHint(page)).toBeVisible();

  await browse(page, "Wortliste.pdf", Buffer.alloc(524_288));

  await expect(pdfArea(page).getByText("0.50 MB", { exact: true })).toBeVisible();
  await expect(removeFile(page)).toBeVisible();

  await removeFile(page).click();

  await expect(chosenFile(page, "Wortliste.pdf")).toHaveCount(0);
  await expect(dropText(page)).toBeVisible();
});

test("drops a file and replaces it with another", async ({ page }) => {
  await openAdd(page);
  await sourceType(page, "PDF Document").check();
  await dropFile(page, "Wortliste.pdf");

  await expect(chosenFile(page, "Wortliste.pdf")).toBeVisible();

  await dropFile(page, "Grammatik.pdf");

  await expect(chosenFile(page, "Grammatik.pdf")).toBeVisible();
  await expect(chosenFile(page, "Wortliste.pdf")).toHaveCount(0);
});

test("rejects a file that is not a PDF", async ({ page }) => {
  await openAdd(page);
  await sourceType(page, "PDF Document").check();
  await dropFile(page, "notes.txt");

  await expect(notAPdf(page)).toHaveText("Only PDF files are allowed");
  await expect(chosenFile(page, "notes.txt")).toHaveCount(0);

  await dropFile(page, "WORTLISTE.PDF");

  await expect(chosenFile(page, "WORTLISTE.PDF")).toBeVisible();
  await expect(notAPdf(page)).toHaveCount(0);

  // The file chosen before stays.
  await dropFile(page, "notes.txt");

  await expect(notAPdf(page)).toHaveText("Only PDF files are allowed");
  await expect(chosenFile(page, "WORTLISTE.PDF")).toBeVisible();

  await dropFile(page, "Grammatik.pdf");

  await expect(notAPdf(page)).toHaveCount(0);

  // A browser's file chooser can offer other files too.
  await removeFile(page).click();
  await pickFile(page, "notes.txt", Buffer.from("Notizen"));

  await expect(notAPdf(page)).toHaveText("Only PDF files are allowed");
  await expect(chosenFile(page, "notes.txt")).toHaveCount(0);
});

test("format types are offered for vocabulary only", async ({ page }) => {
  await openAdd(page);
  await sourceType(page, "PDF Document").check();
  await cardType(page, "Speech").check();

  await expect(startPage(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);

  await cardType(page, "Vocabulary").check();

  await expect(formatType(page)).toHaveText("Select a format type");
  // The last choice of its group, so it comes after "Source Type".
  await expect(
    addDialog(page)
      .getByRole("group", { name: "Classification", exact: true })
      .getByRole("radio")
      .or(formatType(page))
      .last(),
  ).toHaveAccessibleName("Format Type");

  await formatType(page).click();

  await expect(page.getByRole("option")).toHaveText([
    "Word list with examples",
    "Word list with forms and examples",
    "Flowing text",
  ]);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await sourceType(page, "JSON").check();

  await expect(typingPractice(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);
});

test("a source for grammar cards is flowing text", async ({ page }) => {
  await addPdfSource(page, { name: "Grammatik A1", fileName: "Grammatik.pdf", cardType: "Grammar" });

  expect(await getSource("grammatik-a1")).toMatchObject({ sourceType: "PDF", cardTypes: "GRAMMAR" });
  expect(await pdfSettings("grammatik-a1")).toMatchObject({
    formatType: "FLOWING_TEXT",
    fileNames: ["Grammatik.pdf"],
  });
});

test("a source for simple cards has no format type", async ({ page }) => {
  await addPdfSource(page, { name: "Notizen", fileName: "Notizen.pdf", cardType: "Simple" });

  expect(await getSource("notizen")).toMatchObject({ sourceType: "PDF", cardTypes: "SIMPLE" });
  expect(await pdfSettings("notizen")).toMatchObject({ formatType: null, fileNames: ["Notizen.pdf"] });
});

test("Create needs every field of a PDF source", async ({ page }) => {
  await openAdd(page);

  await expect(createButton(page)).toBeDisabled();

  await cardType(page, "Vocabulary").check();
  await sourceType(page, "PDF Document").check();

  await expect(createButton(page)).toBeDisabled();

  await nameField(page).fill("Test Name");
  await browse(page, "test.pdf", textbook(2));
  await startPage(page).fill("1");
  await chooseOption(page, languageLevel(page), "A1 - Beginner");

  await expect(languageLevel(page)).toHaveText("A1 - Beginner");
  await expect(createButton(page)).toBeDisabled();

  await chooseOption(page, formatType(page), "Word list with forms and examples");

  await expect(createButton(page)).toBeEnabled();
});

test("Create needs a PDF and a valid start page", async ({ page }) => {
  await fillInPdfSource(page, { name: "Test Name", fileName: "test.pdf" });

  await expect(createButton(page)).toBeEnabled();

  await startPage(page).fill("0");

  await expect(createButton(page)).toBeDisabled();

  await startPage(page).fill("3");

  await expect(createButton(page)).toBeEnabled();

  await removeFile(page).click();

  await expect(chosenFile(page, "test.pdf")).toHaveCount(0);
  await expect(createButton(page)).toBeDisabled();
});

test("an empty start page means page 1", async ({ page }) => {
  await fillInPdfSource(page, { name: "Test Name", fileName: "test.pdf" });
  await startPage(page).clear();
  await create(page);

  expect(await pdfSettings("test-name")).toMatchObject({ startPage: 1 });
});

test("a failed upload can be tried again", async ({ page }) => {
  await page.route(
    "**/api/documents?*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );
  await fillInPdfSource(page, { name: "Test Source", fileName: "test-file.pdf" });
  await createButton(page).click();

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(uploadFailed(page)).toBeVisible();
  await expect(uploadingPdf(page)).toHaveCount(0);
  await expect(nameField(page)).toHaveValue("Test Source");
  await expect(chosenFile(page, "test-file.pdf")).toBeVisible();
  expect(await sourceIds()).toEqual([]);

  const upload = await holdBackUploads(page);
  await createButton(page).click();

  // The next try takes the place of the failed one.
  await expect(uploadingPdf(page)).toBeVisible();
  await expect(uploadFailed(page)).toHaveCount(0);

  upload();

  await expect(addDialog(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Test Source", Level: "A1" }]);
});

test("a PDF that is too large is refused", async ({ page }) => {
  await fillInPdfSource(page, { name: "Big Book", fileName: "big.pdf", pdf: Buffer.alloc(11 * megabyte) });
  await createButton(page).click();

  await expect(uploadFailed(page)).toBeVisible();
  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  expect(await sourceIds()).toEqual([]);
});

test("adds a textbook of 9 MB", async ({ page }) => {
  await fillInPdfSource(page, { name: "Kursbuch", fileName: "kursbuch.pdf", pdf: Buffer.alloc(9 * megabyte) });
  const upload = await holdBackUploads(page);
  await createButton(page).click();

  await expect(uploadingPdf(page)).toBeVisible();
  await expect(createButton(page)).toBeDisabled();
  expect(await sourceIds()).toEqual([]);

  upload();

  await expect(addDialog(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Kursbuch", Level: "A1" }]);
});

test("a newer edition replaces the PDF of the same name", async ({ page }) => {
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: pdfSaying("Ausgabe 2012"),
    fileName: "Wortliste.pdf",
  });

  await addPdfSource(page, { name: "Goethe A1 neu", fileName: "Wortliste.pdf", pdf: pdfSaying("Ausgabe 2026") });

  for (const id of ["goethe-a1", "goethe-a1-neu"]) {
    await page.goto(`/sources/${id}/pages/1`);

    await expect(pageText(page, "Ausgabe 2026")).toBeVisible();
  }
});

test("a JSON source becomes a PDF source and keeps its cards", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen" });

  await addPdfSource(page, {
    name: "goethe a1",
    pdf: textbook(29),
    startPage: "9",
    cardType: "Vocabulary",
    formatType: "Flowing text",
  });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "goethe a1", Level: "A1" }]);
  expect(await sourceIds()).toEqual(["goethe-a1"]);
  expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);

  await choosePages(await openActionsMenu(page, "goethe a1"));

  await expect(page).toHaveURL("/sources/goethe-a1/pages/9");
  await expect(pageText(page, "Seite 9")).toBeVisible();
});

test("a source added again keeps its first PDF and forgets its page", async ({ page }) => {
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: pdfSaying("Umschlag", "Buch A"),
    fileName: "A.pdf",
    startPage: 9,
    lastVisitedPage: 11,
  });

  await addPdfSource(page, {
    name: "Goethe A1",
    fileName: "B.pdf",
    pdf: pdfSaying("Umschlag", "Buch B"),
    startPage: "2",
  });
  await openPages(page, "Goethe A1");

  await expect(page).toHaveURL("/sources/goethe-a1/pages/2");
  await expect(pageText(page, "Buch A")).toBeVisible();
  await expect(documentChoice(page)).toHaveValue("A.pdf");
  await expect(documentChoice(page).getByRole("option")).toHaveText(["A.pdf", "B.pdf"]);
});

test("a source added again forgets the PDF shown last", async ({ page }) => {
  const pdfB = pdfSaying("Umschlag", "Buch B", "Lektion 1", "Lektion 2", "Lektion 3");
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: pdfSaying("Umschlag", "Buch A"),
    fileName: "A.pdf",
  });
  await addPdf({ sourceId: "goethe-a1", fileName: "B.pdf", pdf: pdfB, lastVisitedPage: 5 });

  await addPdfSource(page, { name: "Goethe A1", fileName: "B.pdf", pdf: pdfB, startPage: "2" });
  await openPages(page, "Goethe A1");

  await expect(page).toHaveURL("/sources/goethe-a1/pages/2");
  await expect(pageText(page, "Buch A")).toBeVisible();
  await expect(documentChoice(page).getByRole("option")).toHaveText(["A.pdf", "B.pdf"]);
});

test("edits the start page and the format type", async ({ page }) => {
  await createPdfSource({
    id: "goethe-b1",
    name: "Goethe B1",
    pdf: textbook(29),
    startPage: 16,
    languageLevel: "B1",
    formatType: "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
  });

  await openEdit(page, "Goethe B1");

  await expect(sourceTypes(page)).toHaveAccessibleName("PDF Document");
  await expect(sourceTypes(page)).toBeChecked();
  await expect(sourceTypes(page)).toBeDisabled();
  await expect(formatType(page)).toHaveText("Word list with forms and examples");
  await expect(startPage(page)).toHaveValue("16");
  await expect(editDialog(page).getByText("PDF files only")).toHaveCount(0);
  await expect(editDialog(page).getByRole("checkbox", { name: "Practice typing the answer" })).toHaveCount(0);

  await startPage(page).fill("0");

  await expect(updateButton(page)).toBeDisabled();

  await startPage(page).fill("20");
  await chooseOption(page, formatType(page), "Flowing text");
  await expect(formatType(page)).toHaveText("Flowing text");
  await update(page);

  await expect
    .poll(() => pdfSettings("goethe-b1"))
    .toMatchObject({ startPage: 20, formatType: "FLOWING_TEXT" });

  // An empty start page keeps the stored one.
  await openEdit(page, "Goethe B1");
  await startPage(page).clear();
  await chooseOption(page, formatType(page), "Word list with examples");
  await update(page);

  await expect
    .poll(() => pdfSettings("goethe-b1"))
    .toMatchObject({ startPage: 20, formatType: "WORD_LIST_WITH_EXAMPLES" });

  await openPages(page, "Goethe B1");

  await expect(pageText(page, "Seite 20")).toBeVisible();
});

test("adding vocabulary asks for a format type", async ({ page }) => {
  await createPdfSource({
    id: "notizen",
    name: "Notizen",
    pdf: textbook(2),
    cardTypes: "SIMPLE",
    formatType: null,
  });

  await openEdit(page, "Notizen");

  await expect(formatType(page)).toHaveCount(0);
  await expect(updateButton(page)).toBeEnabled();

  await cardType(page, "Vocabulary").check();

  await expect(formatType(page)).toHaveText("Select a format type");
  await expect(updateButton(page)).toBeDisabled();

  await chooseOption(page, formatType(page), "Word list with examples");

  await expect(formatType(page)).toHaveText("Word list with examples");
  await expect(updateButton(page)).toBeEnabled();
});

test("renaming keeps the PDF and the page", async ({ page }) => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), lastVisitedPage: 11 });

  await openEdit(page, "Goethe A1");
  await nameField(page).fill("Goethe A1 Updated");
  await update(page);

  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ name: "Goethe A1 Updated", sourceType: "PDF" });
  await openPages(page, "Goethe A1 Updated");

  await expect(page).toHaveURL("/sources/goethe-a1/pages/11");
  await expect(pageText(page, "Seite 11")).toBeVisible();
  expect(await pdfSettings("goethe-a1")).toMatchObject({
    formatType: "WORD_LIST_WITH_EXAMPLES",
    fileNames: ["goethe-a1.pdf"],
  });
});

test("the last visited page wins over the start page", async ({ page }) => {
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: textbook(29),
    startPage: 9,
    lastVisitedPage: 11,
  });

  await openEdit(page, "Goethe A1");

  await expect(startPage(page)).toHaveValue("11");

  await startPage(page).fill("5");
  await update(page);

  await expect.poll(() => pdfSettings("goethe-a1")).toMatchObject({ startPage: 5, lastVisitedPage: 11 });
  await openPages(page, "Goethe A1");

  await expect(pageText(page, "Seite 11")).toBeVisible();
});
