import type { Page } from "@playwright/test";
import { chooseOption } from "../app.ts";
import { createPdfSource, getSource, pdfSettings } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { textbook } from "../pdf-making.ts";
import { openActions, openPages, pageText } from "../source-pages.ts";

const editDialog = (page: Page) => page.getByRole("dialog", { name: "Edit Source", exact: true });
const nameField = (page: Page) => editDialog(page).getByRole("textbox", { name: "Name", exact: true });
const cardType = (page: Page, name: string) => editDialog(page).getByRole("checkbox", { name, exact: true });
const sourceTypes = (page: Page) =>
  editDialog(page).getByRole("radiogroup", { name: "Source Type", exact: true }).getByRole("radio");
const formatType = (page: Page) => editDialog(page).getByRole("combobox", { name: "Format Type", exact: true });
const startPage = (page: Page) =>
  editDialog(page)
    .getByRole("group", { name: "Content", exact: true })
    .getByRole("spinbutton", { name: "Start Page", exact: true });
const updateButton = (page: Page) => editDialog(page).getByRole("button", { name: "Update", exact: true });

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
