// Image collections in the Sources page's dialogs.
import { chooseOption } from "../app.ts";
import { createImageCollection, getSource, pageImages, pdfSettings } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createTwoPageArbeitsblatt, picture } from "../page-images.ts";
import {
  cardType,
  editDialog,
  formatType,
  nameField,
  openEdit,
  sourceTypes,
  startPage,
  typingPractice,
  update,
  updateButton,
} from "../pdf-sources.ts";
import { openPages, pageField, previousPage } from "../source-pages.ts";

test("the Edit Source dialog shows an image collection with a fixed source type", async ({ page }) => {
  await createImageCollection({ id: "edit-image-source", name: "Edit Image Source", images: [] });

  await openEdit(page, "Edit Image Source");

  await expect(editDialog(page)).toBeVisible();
  await expect(sourceTypes(page)).toHaveAccessibleName("Image Collection");
  await expect(sourceTypes(page)).toBeChecked();
  await expect(sourceTypes(page)).toBeDisabled();
  await expect(formatType(page)).toHaveText("Flowing text");
  await expect(
    editDialog(page).getByText("Images will be added from the page view after creating the source.", { exact: true }),
  ).toBeVisible();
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
