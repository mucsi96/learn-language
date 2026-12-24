import { expect, test } from "../fixtures.ts";
import { expectNoSidewaysScrolling, tableData } from "../app.ts";
import fs from "node:fs";
import path from "node:path";
import type { Page } from "@playwright/test";
import { cleanupDbRecords, createSource, getDocuments, getSource, query } from "../db.ts";
import { STORAGE_DIR, storedFile } from "../storage.ts";
import { whilePaused } from "../pod.ts";

/** The server answers 503 once its database pool gives up waiting (5 s). */
const untilGivenUp = { timeout: 15_000 };

test("displays sources", async ({ page }) => {
  await page.goto("/sources");
  await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A2" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe B1" })).toBeVisible();
});

test("displays sources @phone", async ({ page }) => {
  await page.goto("/sources");
  await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A2" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe B1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();
  await expectNoSidewaysScrolling(page);
});

test("rows follow the source id order", async ({ page }) => {
  await page.goto("/sources");

  await expect
    .poll(() => tableData(page.getByRole("table", { name: "Ungrouped sources" })))
    .toEqual([
      { Name: "Goethe A1", Level: "A1" },
      { Name: "Goethe A2", Level: "A2" },
      { Name: "Goethe B1", Level: "B1" },
      { Name: "Grammar A1", Level: "A1" },
      { Name: "Speech A1", Level: "A1" },
    ]);
});

test("a source without a level has an empty level cell", async ({ page }) => {
  await cleanupDbRecords({ withSources: true });
  await createSource({
    id: "ohne-niveau",
    name: "Ohne Niveau",
    startPage: 1,
    languageLevel: null,
    cardTypes: ["VOCABULARY"],
    formatType: "WORD_LIST_WITH_EXAMPLES",
  });

  await page.goto("/sources");

  await expect
    .poll(() => tableData(page.getByRole("table", { name: "Ungrouped sources" })))
    .toEqual([{ Name: "Ohne Niveau", Level: "" }]);
});

test("add source opens the dialog", async ({ page }) => {
  await page.goto("/sources");

  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await page.getByRole("button", { name: "Add Source" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("heading", { level: 2, name: "Add New Source" })).toBeVisible();

  await cleanupDbRecords({ withSources: true });
  await page.goto("/sources");

  await expect(page.getByRole("heading", { name: "No sources yet", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Add Source" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Add New Source" })).toBeVisible();
});

test("a source list that cannot load shows the loader, then the header only", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources");

    await expect(page.getByRole("status", { name: "Loading sources" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sources" })).toHaveCount(0);

    await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible(untilGivenUp);
    await expect(page.getByText("Manage your learning sources", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "No sources yet" })).toHaveCount(0);
    await expect(page.getByRole("status", { name: "Loading sources" })).toHaveCount(0);
  });
});

test("displays empty state when no sources exist", async ({ page }) => {
  await cleanupDbRecords({ withSources: true });

  await page.goto("/sources");

  await expect(page.getByRole("heading", { name: "No sources yet", exact: true })).toBeVisible();
  await expect(page.getByText("Create your first source to start adding cards.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();

  await expect(page.getByRole("table", { name: "Sources" })).not.toBeVisible();
});

test("can create a new source", async ({ page }) => {
  await page.goto("/sources");

  await page.getByRole("button", { name: "Add Source" }).click();

  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Test Source");

  await page.getByLabel("Card Type").click();
  await page.getByRole("option", { name: "Vocabulary" }).click();
  await page.keyboard.press("Escape");

  await page.getByLabel("Source Type").click();
  await page.getByRole("option", { name: "PDF Document" }).click();

  await page.getByLabel("Upload PDF file").setInputFiles({
    name: "test-file.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("PDF content"),
  });

  await page.getByLabel("Start Page").fill("1");
  await page.getByLabel("Language Level").click();
  await page.getByRole("option", { name: "B2" }).click();
  await page.getByLabel("Format Type").click();
  await page.getByRole("option", { name: "Word list with examples" }).click();

  await page.getByRole("button", { name: "Create" }).click();

  await expect(page.getByRole("heading", { name: "Add New Source" })).not.toBeVisible();

  await expect(page.getByText("Test Source")).toBeVisible();

  const createdSource = await getSource("test-source");
  expect(createdSource).not.toBeNull();
  expect(createdSource?.name).toBe("Test Source");
  expect(createdSource?.startPage).toBe(1);
  expect(createdSource?.languageLevel).toBe("B2");
  expect(createdSource?.cardTypes).toEqual(["VOCABULARY"]);
  expect(createdSource?.formatType).toBe("WORD_LIST_WITH_EXAMPLES");
  expect(createdSource?.typingPractice).toBe(false);
  expect(createdSource?.aiLanguage).toBe("HUNGARIAN");

  const documents = await getDocuments("test-source");
  expect(documents).toHaveLength(1);
  expect(documents[0].fileName).toBe("test-file.pdf");
  expect(documents[0].pageNumber).toBeNull();
});

test("can cancel source creation", async ({ page }) => {
  await page.goto("/sources");

  await page.getByRole("button", { name: "Add Source" }).click();

  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Test Cancelled");

  await page.getByRole("button", { name: "Cancel" }).click();

  await expect(page.getByRole("heading", { name: "Add New Source" })).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "Confirmation" })).not.toBeVisible();

  await expect(page.getByText("Test Cancelled")).not.toBeVisible();

  const cancelledSource = await getSource("test-cancelled");
  expect(cancelledSource).toBeNull();
});

test("validates required fields when creating source", async ({ page }) => {
  await page.goto("/sources");

  await page.getByRole("button", { name: "Add Source" }).click();

  const createButton = page.getByRole("button", { name: "Create" });
  await expect(createButton).toBeDisabled();

  await page.getByLabel("Card Type").click();
  await page.getByRole("option", { name: "Vocabulary" }).click();
  await page.keyboard.press("Escape");

  await page.getByLabel("Source Type").click();
  await page.getByRole("option", { name: "PDF Document" }).click();

  await expect(createButton).toBeDisabled();

  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Test Name");

  await page.getByLabel("Upload PDF file").setInputFiles({
    name: "test.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("PDF content"),
  });

  await page.getByLabel("Start Page").fill("1");
  await page.getByLabel("Language Level").click();
  await page.getByRole("option", { name: "A1" }).click();
  await page.getByLabel("Format Type").click();
  await page.getByRole("option", { name: "Word list with forms and examples" }).click();

  await expect(createButton).toBeEnabled();
});

/** Opens the new source dialog from the Sources page. */
async function openNewSourceDialog(page: Page): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Add Source" }).click();
  await expect(page.getByRole("heading", { level: 2, name: "Add New Source" })).toBeVisible();
}

/** Fills every field "can create a new source" fills, with `name` and the PDF `test-file.pdf`. */
async function fillPdfSource(page: Page, name: string): Promise<void> {
  await page.getByRole("textbox", { name: "Name", exact: true }).fill(name);
  await page.getByLabel("Card Type").click();
  await page.getByRole("option", { name: "Vocabulary" }).click();
  await page.keyboard.press("Escape");
  await page.getByLabel("Source Type").click();
  await page.getByRole("option", { name: "PDF Document" }).click();
  await page.getByLabel("Upload PDF file").setInputFiles({
    name: "test-file.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("PDF content"),
  });
  await page.getByLabel("Start Page").fill("1");
  await page.getByLabel("Language Level").click();
  await page.getByRole("option", { name: "B2" }).click();
  await page.getByLabel("Format Type").click();
  await page.getByRole("option", { name: "Word list with examples" }).click();
}

test("a fresh new source dialog", async ({ page }) => {
  await openNewSourceDialog(page);
  const dialog = page.getByRole("dialog");

  await expect(dialog.getByRole("heading", { level: 3 })).toHaveText(["General", "Classification", "Content"]);
  await expect(dialog.getByRole("textbox", { name: "Name", exact: true })).toHaveValue("");
  await expect(dialog.getByRole("combobox", { name: "Card Types" })).toHaveText("");
  await expect(dialog.getByRole("combobox", { name: "Language Level" })).toHaveText("");
  await expect(dialog.getByRole("combobox", { name: "Source Type" })).toHaveText("");
  await expect(dialog.getByRole("combobox", { name: "Format Type" })).toHaveCount(0);
  await expect(
    dialog.getByText("Images will be added from the page view after creating the source.", { exact: true }),
  ).toBeVisible();
  await expect(dialog.getByLabel("Start Page")).toHaveCount(0);
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Create" })).toBeVisible();
});

test("the dialog offers the legacy options in order", async ({ page }) => {
  await openNewSourceDialog(page);

  await page.getByLabel("Card Types").click();
  await expect(page.getByRole("option")).toHaveText(["Vocabulary"]);
  await page.getByRole("option", { name: "Vocabulary" }).click();
  await page.keyboard.press("Escape");

  await expect(page.getByRole("combobox", { name: "Format Type" })).toHaveText("");

  await page.getByLabel("Language Level").click();
  await expect(page.getByRole("option")).toHaveText([
    "A1 - Beginner",
    "A2 - Elementary",
    "B1 - Intermediate",
    "B2 - Upper Intermediate",
    "C1 - Advanced",
    "C2 - Proficient",
  ]);
  await page.keyboard.press("Escape");

  await page.getByLabel("Source Type").click();
  await expect(page.getByRole("option")).toHaveText(["PDF Document"]);
  await page.keyboard.press("Escape");

  await page.getByLabel("Format Type").click();
  await expect(page.getByRole("option")).toHaveText([
    "Word list with examples",
    "Word list with forms and examples",
    "Flowing text",
  ]);
});

test("escape closes only the card type list", async ({ page }) => {
  await openNewSourceDialog(page);

  await page.getByLabel("Card Types").click();
  await page.getByRole("option", { name: "Vocabulary" }).click();
  await page.keyboard.press("Escape");

  await expect(page.getByRole("listbox")).toHaveCount(0);
  await expect(page.getByRole("combobox", { name: "Card Types" })).toHaveText("Vocabulary");
  await expect(page.getByRole("heading", { name: "Add New Source" })).toBeVisible();
});

test("the pdf drop zone shows the chosen file and removes it", async ({ page }) => {
  await openNewSourceDialog(page);

  await page.getByLabel("Source Type").click();
  await page.getByRole("option", { name: "PDF Document" }).click();

  await expect(page.getByText("Drag and drop a PDF file here or browse")).toBeVisible();
  await expect(page.getByText("PDF files only", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Upload PDF file")).toBeAttached();
  await expect(page.getByLabel("Start Page")).toHaveValue("1");

  await page.getByLabel("Upload PDF file").setInputFiles({
    name: "test-file.pdf",
    mimeType: "application/pdf",
    buffer: Buffer.from("PDF content"),
  });

  await expect(page.getByText("test-file.pdf", { exact: true })).toBeVisible();
  await expect(page.getByText("0.00 MB", { exact: true })).toBeVisible();
  await expect(page.getByText("Drag and drop a PDF file here or browse")).toHaveCount(0);

  await page.getByRole("button", { name: "Remove file" }).click();

  await expect(page.getByText("Drag and drop a PDF file here or browse")).toBeVisible();
  await expect(page.getByText("test-file.pdf", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Remove file" })).toHaveCount(0);
});

test("a file that is not a pdf is refused", async ({ page }) => {
  await openNewSourceDialog(page);

  await page.getByLabel("Source Type").click();
  await page.getByRole("option", { name: "PDF Document" }).click();

  const dataTransfer = await page.evaluateHandle(() => {
    const transfer = new DataTransfer();
    transfer.items.add(new File(["Notizen"], "notes.txt", { type: "text/plain" }));
    return transfer;
  });
  await page.getByText("Drag and drop a PDF file here or browse").dispatchEvent("drop", { dataTransfer });

  await expect(page.getByText("Only PDF files are allowed", { exact: true })).toBeVisible();
  await expect(page.getByText("notes.txt", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Remove file" })).toHaveCount(0);
});

test("a start page below 1 disables create", async ({ page }) => {
  await openNewSourceDialog(page);
  await fillPdfSource(page, "Test Source");

  await expect(page.getByRole("button", { name: "Create" })).toBeEnabled();

  await page.getByLabel("Start Page").fill("0");
  await expect(page.getByRole("button", { name: "Create" })).toBeDisabled();

  await page.getByLabel("Start Page").fill("");
  await expect(page.getByRole("button", { name: "Create" })).toBeEnabled();

  await page.getByRole("button", { name: "Remove file" }).click();
  await expect(page.getByRole("button", { name: "Create" })).toBeDisabled();
});

test("create stores the defaults and the file", async ({ page }) => {
  await openNewSourceDialog(page);
  await fillPdfSource(page, "Test Source");

  await page.getByRole("button", { name: "Create" }).click();

  await expect(page.getByRole("heading", { name: "Add New Source" })).not.toBeVisible();
  await expect(page.getByRole("row", { name: "Test Source" })).toBeVisible();

  const source = await getSource("test-source");
  expect(source?.sourceType).toBe("PDF");
  expect(source?.cardLimit).toBe(50);
  expect(source?.newCardLimit).toBe(50);
  expect(source?.bookmarkedPage).toBeNull();
  expect(source?.learningPartnerId).toBeNull();
  expect(source?.groupId).toBeNull();
  const [{ new_card_introduction }] = await query<{ new_card_introduction: string }>(
    "SELECT new_card_introduction FROM learn_language.sources WHERE id = $1",
    ["test-source"],
  );
  expect(new_card_introduction).toBe("DIRECT");
  expect(storedFile("sources/test-file.pdf")?.toString()).toBe("PDF content");
});

test("the source id is the slugified name", async ({ page }) => {
  for (const [name, id] of [
    ["Straße der Wörter: Übungen A2", "strasse-der-worter-ubungen-a2"],
    ["Goethe Zertifikat B1 Wortliste mit Beispielsätzen und Formen", "goethe-zertifikat-b1-wortliste-mit-beispielsatzen"],
  ]) {
    await openNewSourceDialog(page);
    await fillPdfSource(page, name);
    await page.getByRole("button", { name: "Create" }).click();

    await expect(page.getByRole("row", { name })).toBeVisible();
    expect((await getSource(id))?.name).toBe(name);
  }
});

test("a failed upload keeps the dialog open", async ({ page }) => {
  // A directory where the file should go: the server cannot store it.
  fs.mkdirSync(path.join(STORAGE_DIR, "sources", "test-file.pdf"), { recursive: true });
  await openNewSourceDialog(page);
  await fillPdfSource(page, "Test Source");

  await page.getByRole("button", { name: "Create" }).click();

  await expect(page.getByText("Upload failed", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Add New Source" })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Name", exact: true })).toHaveValue("Test Source");
  await expect(page.getByText("test-file.pdf", { exact: true })).toBeVisible();
  expect(await getSource("test-source")).toBeNull();
});

test("escape cancels source creation", async ({ page }) => {
  await openNewSourceDialog(page);
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Test Cancelled");

  await page.keyboard.press("Escape");

  await expect(page.getByRole("heading", { name: "Add New Source" })).not.toBeVisible();
  expect(await getSource("test-cancelled")).toBeNull();
});

test("an outside click cancels source creation", async ({ page }) => {
  await openNewSourceDialog(page);
  await page.getByRole("textbox", { name: "Name", exact: true }).fill("Test Cancelled");

  await page.mouse.click(5, 5);

  await expect(page.getByRole("heading", { name: "Add New Source" })).not.toBeVisible();
  await expect(page.getByRole("heading", { name: "Confirmation" })).not.toBeVisible();
  expect(await getSource("test-cancelled")).toBeNull();
});

test("can create a new source @phone", async ({ page }) => {
  await openNewSourceDialog(page);
  await expectNoSidewaysScrolling(page);

  await fillPdfSource(page, "Test Source");
  await expectNoSidewaysScrolling(page);

  await page.getByRole("button", { name: "Create" }).click();

  await expect(page.getByRole("heading", { name: "Add New Source" })).not.toBeVisible();
  await expect(page.getByText("Test Source")).toBeVisible();
  expect((await getSource("test-source"))?.languageLevel).toBe("B2");
});
