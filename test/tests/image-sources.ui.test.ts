// Image collections in the Sources page's dialogs.
import type { Page } from "@playwright/test";
import { chooseOption } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardIds,
  createImageCollection,
  createSource,
  getSource,
  pageImages,
  pdfSettings,
  sourceIds,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createArbeitsblatt, createTwoPageArbeitsblatt, dropZone, picture } from "../page-images.ts";
import {
  cardType,
  create,
  createButton,
  editDialog,
  fillInPdfSource,
  formatType,
  languageLevel,
  listedSources,
  nameField,
  openAdd,
  openEdit,
  pdfHint,
  sourceDialog,
  sourceType,
  sourceTypes,
  startPage,
  typingPractice,
  update,
  updateButton,
} from "../pdf-sources.ts";
import { redPicture } from "../pictures.ts";
import { nextPage, openActions, openPages, pageField, previousPage } from "../source-pages.ts";

const contentText = (page: Page) =>
  sourceDialog(page).getByText("Images will be added from the page view after creating the source.", { exact: true });

type NewImageCollection = {
  name: string;
  cardTypes: string[];
  /** "A1 - Beginner" by default. */
  level?: string;
  /** Not chosen by default. */
  formatType?: string;
};

/** Loads the Sources page and fills in the Add Source dialog for an image collection. */
async function fillInImageCollection(page: Page, source: NewImageCollection): Promise<void> {
  await openAdd(page);
  await nameField(page).fill(source.name);
  for (const name of source.cardTypes) await cardType(page, name).check();
  await chooseOption(page, languageLevel(page), source.level ?? "A1 - Beginner");
  await sourceType(page, "Image Collection").check();
  if (source.formatType !== undefined) await chooseOption(page, formatType(page), source.formatType);
}

/** Adds an image collection through the dialog. */
async function addImageCollection(page: Page, source: NewImageCollection): Promise<void> {
  await fillInImageCollection(page, source);
  await create(page);
}

test("creates an image collection", async ({ page }) => {
  await openAdd(page);
  await nameField(page).fill("Test Image Source");
  await cardType(page, "Vocabulary").check();
  await sourceType(page, "Image Collection").check();

  await expect(contentText(page)).toBeVisible();
  await expect(startPage(page)).toHaveCount(0);
  await expect(pdfHint(page)).toHaveCount(0);
  await expect(typingPractice(page)).toHaveCount(0);

  await chooseOption(page, languageLevel(page), "A1 - Beginner");
  await chooseOption(page, formatType(page), "Word list with examples");
  await create(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Test Image Source", Level: "A1" }]);
  expect(await getSource("test-image-source")).toMatchObject({
    name: "Test Image Source",
    sourceType: "IMAGES",
    cardTypes: "VOCABULARY",
    languageLevel: "A1",
    typingPractice: false,
  });
  expect(await pdfSettings("test-image-source")).toEqual({
    startPage: 1,
    formatType: "WORD_LIST_WITH_EXAMPLES",
    lastVisitedPage: null,
    fileNames: [],
  });
  expect(await pageImages("test-image-source")).toEqual([]);
});

test("a PDF chosen before is not added", async ({ page }) => {
  await fillInPdfSource(page, { name: "Arbeitsblatt", fileName: "test-file.pdf", cardType: "Speech" });
  await sourceType(page, "Image Collection").check();
  await create(page);

  expect(await getSource("arbeitsblatt")).toMatchObject({ sourceType: "IMAGES" });
  expect(await pdfSettings("arbeitsblatt")).toMatchObject({ fileNames: [] });
  expect(await pageImages("arbeitsblatt")).toEqual([]);
});

test("sentences and grammar are flowing text", async ({ page }) => {
  await fillInImageCollection(page, { name: "Test Speech Source", cardTypes: ["Speech"] });

  await expect(contentText(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);

  await create(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Test Speech Source", Level: "A1" }]);
  expect(await getSource("test-speech-source")).toMatchObject({ sourceType: "IMAGES", cardTypes: "SPEECH" });
  expect(await pdfSettings("test-speech-source")).toMatchObject({ formatType: "FLOWING_TEXT" });

  await fillInImageCollection(page, { name: "Test Grammar Source", cardTypes: ["Grammar"] });

  await expect(contentText(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);

  await create(page);

  await expect
    .poll(() => listedSources(page))
    .toEqual([
      { Name: "Test Grammar Source", Level: "A1" },
      { Name: "Test Speech Source", Level: "A1" },
    ]);
  expect(await getSource("test-grammar-source")).toMatchObject({ sourceType: "IMAGES", cardTypes: "GRAMMAR" });
  expect(await pdfSettings("test-grammar-source")).toMatchObject({ formatType: "FLOWING_TEXT" });
});

test("creates an image collection with several card types", async ({ page }) => {
  await addImageCollection(page, {
    name: "Test Multi Type Source",
    cardTypes: ["Vocabulary", "Grammar"],
    formatType: "Word list with examples",
  });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Test Multi Type Source", Level: "A1" }]);
  expect(await getSource("test-multi-type-source")).toMatchObject({
    sourceType: "IMAGES",
    cardTypes: "VOCABULARY,GRAMMAR",
  });
  expect(await pdfSettings("test-multi-type-source")).toMatchObject({ formatType: "WORD_LIST_WITH_EXAMPLES" });
});

test("an image collection for simple cards has no format type", async ({ page }) => {
  await addImageCollection(page, { name: "Test Simple Source", cardTypes: ["Simple"] });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Test Simple Source", Level: "A1" }]);
  expect(await getSource("test-simple-source")).toMatchObject({ sourceType: "IMAGES", cardTypes: "SIMPLE" });
  expect(await pdfSettings("test-simple-source")).toMatchObject({ formatType: null });
});

test("Create needs a format type for vocabulary", async ({ page }) => {
  await fillInImageCollection(page, { name: "Arbeitsblatt", cardTypes: ["Vocabulary"] });

  await expect(languageLevel(page)).toHaveText("A1 - Beginner");
  await expect(createButton(page)).toBeDisabled();

  await chooseOption(page, formatType(page), "Flowing text");

  await expect(createButton(page)).toBeEnabled();
});

test("a JSON source becomes an image collection and keeps its cards", async ({ page }) => {
  await createSource({ id: "arbeitsblatt", name: "Arbeitsblatt", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "lernen-tanulni", sourceId: "arbeitsblatt", word: "lernen" });

  await addImageCollection(page, {
    name: "arbeitsblatt",
    cardTypes: ["Vocabulary"],
    formatType: "Flowing text",
  });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "arbeitsblatt", Level: "A1" }]);
  expect(await sourceIds()).toEqual(["arbeitsblatt"]);
  expect(await cardIds("arbeitsblatt")).toEqual(["lernen-tanulni"]);

  await openPages(page, "arbeitsblatt");

  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/1");
  await expect(dropZone(page)).toBeVisible();
});

test("an image collection added again keeps its page images and forgets its page", async ({ page }) => {
  await createTwoPageArbeitsblatt(2);

  await addImageCollection(page, { name: "Arbeitsblatt", cardTypes: ["Speech"], level: "A2 - Elementary" });

  // Its format type is replaced too.
  expect(await pdfSettings("arbeitsblatt")).toMatchObject({ startPage: 1, formatType: "FLOWING_TEXT" });

  await openPages(page, "Arbeitsblatt");

  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/1");
  await expect(picture(page, "eins.png")).toBeVisible();

  await nextPage(page).click();

  await expect(picture(page, "zwei.png")).toBeVisible();
});

test("a deleted image collection takes its page images with it", async ({ page }) => {
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });

  const menu = await openActions(page, "Arbeitsblatt");
  await menu.getByRole("menuitem", { name: "Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect.poll(() => sourceIds()).toEqual([]);

  await addImageCollection(page, { name: "Arbeitsblatt", cardTypes: ["Speech"] });
  await openPages(page, "Arbeitsblatt");

  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/1");
  await expect(dropZone(page)).toBeVisible();
  expect(await pageImages("arbeitsblatt")).toEqual([]);
});

test("the Edit Source dialog shows an image collection with a fixed source type", async ({ page }) => {
  await createImageCollection({ id: "edit-image-source", name: "Edit Image Source", images: [] });

  await openEdit(page, "Edit Image Source");

  await expect(editDialog(page)).toBeVisible();
  await expect(sourceTypes(page)).toHaveAccessibleName("Image Collection");
  await expect(sourceTypes(page)).toBeChecked();
  await expect(sourceTypes(page)).toBeDisabled();
  await expect(formatType(page)).toHaveText("Flowing text");
  await expect(contentText(page)).toBeVisible();
  await expect(startPage(page)).toHaveCount(0);
  await expect(typingPractice(page)).toHaveCount(0);
});

test("adding vocabulary asks for a format type", async ({ page }) => {
  await createImageCollection({ id: "notizen", name: "Notizen", cardTypes: "SIMPLE", formatType: null, images: [] });

  await openEdit(page, "Notizen");

  await expect(formatType(page)).toHaveCount(0);
  await expect(updateButton(page)).toBeEnabled();

  await cardType(page, "Vocabulary").check();

  await expect(formatType(page)).toHaveText("Select a format type");
  await expect(updateButton(page)).toBeDisabled();

  await chooseOption(page, formatType(page), "Word list with examples");

  await expect(updateButton(page)).toBeEnabled();

  await update(page);

  await expect.poll(() => getSource("notizen")).toMatchObject({ cardTypes: "VOCABULARY,SIMPLE" });
  expect(await pdfSettings("notizen")).toMatchObject({ formatType: "WORD_LIST_WITH_EXAMPLES" });
});

test("renaming keeps the page images and the page", async ({ page }) => {
  await createTwoPageArbeitsblatt(2);

  await openEdit(page, "Arbeitsblatt");
  await nameField(page).fill("Arbeitsblatt neu");
  await update(page);

  await expect.poll(() => getSource("arbeitsblatt")).toMatchObject({ name: "Arbeitsblatt neu", sourceType: "IMAGES" });
  await openPages(page, "Arbeitsblatt neu");

  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");

  await previousPage(page).click();

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("1");
  expect(await pageImages("arbeitsblatt")).toEqual([
    { page: 1, fileName: "eins.png" },
    { page: 2, fileName: "zwei.png" },
  ]);
});
