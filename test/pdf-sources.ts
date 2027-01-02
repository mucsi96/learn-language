// The Sources page's dialogs for adding and editing a source, with what they show for a source with pages.
import { expect, type Locator, type Page } from "@playwright/test";
import { chooseOption, tableColumns } from "./app.ts";
import { textbook } from "./pdf-making.ts";
import { goToSources, openActions, openActionsMenu } from "./source-pages.ts";

export const addDialog = (page: Page) => page.getByRole("dialog", { name: "Add New Source", exact: true });
export const editDialog = (page: Page) => page.getByRole("dialog", { name: "Edit Source", exact: true });
/** Whichever of the two dialogs is open: they show the same fields. */
export const sourceDialog = (page: Page) => addDialog(page).or(editDialog(page));
export const nameField = (page: Page) => sourceDialog(page).getByRole("textbox", { name: "Name", exact: true });
export const cardType = (page: Page, name: string) => sourceDialog(page).getByRole("checkbox", { name, exact: true });
export const languageLevel = (page: Page) =>
  sourceDialog(page).getByRole("combobox", { name: "Language Level", exact: true });
export const sourceType = (page: Page, name: string) => sourceDialog(page).getByRole("radio", { name, exact: true });
/** Every source type the dialog offers. */
export const sourceTypes = (page: Page) =>
  sourceDialog(page).getByRole("radiogroup", { name: "Source Type", exact: true }).getByRole("radio");
export const formatType = (page: Page) => sourceDialog(page).getByRole("combobox", { name: "Format Type", exact: true });
const content = (page: Page) => sourceDialog(page).getByRole("group", { name: "Content", exact: true });
export const pdfArea = (page: Page) => content(page).getByRole("group", { name: "PDF", exact: true });
/** Which files the place to choose the PDF takes. */
export const pdfHint = (page: Page) => sourceDialog(page).getByText("PDF files only", { exact: true });
export const chosenFile = (page: Page, fileName: string) => pdfArea(page).getByText(fileName, { exact: true });
export const startPage = (page: Page) => content(page).getByRole("spinbutton", { name: "Start Page", exact: true });
export const typingPractice = (page: Page) =>
  sourceDialog(page).getByRole("checkbox", { name: "Practice typing the answer", exact: true });
export const createButton = (page: Page) => addDialog(page).getByRole("button", { name: "Create", exact: true });
export const updateButton = (page: Page) => editDialog(page).getByRole("button", { name: "Update", exact: true });

/** Checks that of the card types exactly "Vocabulary" is chosen, and whether the choice can be changed. */
export async function expectOnlyVocabulary(page: Page, { changeable }: { changeable: boolean }): Promise<void> {
  for (const name of ["Vocabulary", "Speech", "Grammar", "Simple"]) {
    await expect(cardType(page, name)).toBeChecked({ checked: name === "Vocabulary" });
    await expect(cardType(page, name)).toBeEnabled({ enabled: changeable });
  }
}

/** What the Sources page lists, without the card counts. */
export const listedSources = (page: Page) =>
  tableColumns(page.getByRole("table", { name: "Sources" }), ["Name", "Level"]);

/** Loads the Sources page and opens the Add Source dialog. */
export async function openAdd(page: Page): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Add Source", exact: true }).click();
  await expect(addDialog(page)).toBeVisible();
}

/** Picks a file with "browse", whether or not the dialog takes it. */
export async function pickFile(page: Page, fileName: string, data: Buffer): Promise<void> {
  const choosing = page.waitForEvent("filechooser");
  await pdfArea(page).getByRole("button", { name: "browse", exact: true }).click();
  await (await choosing).setFiles({ name: fileName, mimeType: "application/pdf", buffer: data });
}

/** Chooses a PDF with "browse". */
export async function browse(page: Page, fileName: string, pdf: Buffer): Promise<void> {
  await pickFile(page, fileName, pdf);
  await expect(chosenFile(page, fileName)).toBeVisible();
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
export async function fillInPdfSource(page: Page, source: NewPdfSource): Promise<void> {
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
export async function create(page: Page): Promise<void> {
  await createButton(page).click();
  await expect(addDialog(page)).toHaveCount(0);
}

/** Adds a PDF source through the dialog. */
export async function addPdfSource(page: Page, source: NewPdfSource): Promise<void> {
  await fillInPdfSource(page, source);
  await create(page);
}

type NewImageCollection = {
  name: string;
  cardTypes: string[];
  /** "A1 - Beginner" by default. */
  level?: string;
  /** Not chosen by default. */
  formatType?: string;
};

/** Loads the Sources page and fills in the Add Source dialog for an image collection. */
export async function fillInImageCollection(page: Page, source: NewImageCollection): Promise<void> {
  await openAdd(page);
  await nameField(page).fill(source.name);
  for (const name of source.cardTypes) await cardType(page, name).check();
  await chooseOption(page, languageLevel(page), source.level ?? "A1 - Beginner");
  await sourceType(page, "Image Collection").check();
  if (source.formatType !== undefined) await chooseOption(page, formatType(page), source.formatType);
}

/** Adds an image collection through the dialog. */
export async function addImageCollection(page: Page, source: NewImageCollection): Promise<void> {
  await fillInImageCollection(page, source);
  await create(page);
}

/** Loads the Sources page and deletes the source named `name`. Waits until it is no longer listed. */
export async function deleteSource(page: Page, name: string): Promise<void> {
  const menu = await openActions(page, name);
  await menu.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(page.getByRole("button", { name: `Actions for ${name}`, exact: true })).toHaveCount(0);
}

/** Chooses "Edit" in the actions menu of the source named `name` and waits until the dialog shows its settings. */
async function chooseEdit(page: Page, menu: Locator, name: string): Promise<void> {
  await menu.getByRole("menuitem", { name: "Edit", exact: true }).click();
  await expect(nameField(page)).toHaveValue(name);
}

/** Loads the Sources page and opens the Edit Source dialog of the source named `name`, once it shows its settings. */
export async function openEdit(page: Page, name: string): Promise<void> {
  await chooseEdit(page, await openActions(page, name), name);
}

/** Goes to the Sources page without loading the app anew and opens the Edit Source dialog of the source named `name`. */
export async function goToEdit(page: Page, name: string): Promise<void> {
  await goToSources(page);
  await chooseEdit(page, await openActionsMenu(page, name), name);
}

/** Saves the Edit Source dialog, which closes before the changes are stored. */
export async function update(page: Page): Promise<void> {
  await updateButton(page).click();
  await expect(editDialog(page)).toHaveCount(0);
}
