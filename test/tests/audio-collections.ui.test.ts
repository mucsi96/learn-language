import type { Page } from "@playwright/test";
import { chooseOption, expectNoSidewaysScrollingIn } from "../app.ts";
import { getSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  expectOnlyVocabulary,
  formatType,
  languageLevel,
  listedSources,
  nameField,
  openEdit,
  pdfHint,
  sourceDialog,
  sourceTypes,
  startPage,
  typingPractice,
  update,
} from "../pdf-sources.ts";
import { openActions } from "../source-pages.ts";
import {
  chooseStories,
  collectionHeading,
  createDeutschLernen,
  createOtherStories,
  deutschLernen,
  storeGutesHaus,
  storyLink,
} from "../stories.ts";

const collectionFolder = (page: Page) =>
  sourceDialog(page).getByRole("textbox", { name: "Collection folder", exact: true });
const contentText = (page: Page) =>
  sourceDialog(page)
    .getByRole("group", { name: "Content", exact: true })
    .getByText(
      "Each numbered story folder contains audio.mp3 and text.txt. Vocabulary is prepared when you open a story.",
      { exact: true },
    );

test("the actions menu offers Stories", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();

  const menu = await openActions(page, "Other stories");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Stories", "Edit", "Delete"]);

  await chooseStories(menu);

  await expect(collectionHeading(page, "Other stories")).toBeVisible();
  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();
});

test("the Edit Source dialog fixes folder and types", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createDeutschLernen();

  await openEdit(page, deutschLernen.name);

  await expect(collectionFolder(page)).toHaveValue("stories/deutsch-lernen-durch-hoeren-a1-a2/");
  await expect(collectionFolder(page)).toBeDisabled();
  await expect(collectionFolder(page)).toHaveAccessibleDescription("Folder in ibari/learn-language, ending with /");
  await expect(sourceTypes(page)).toHaveAccessibleName("Audio Collection");
  await expect(sourceTypes(page)).toBeChecked();
  await expect(sourceTypes(page)).toBeDisabled();
  await expectOnlyVocabulary(page, { changeable: false });
  await expect(languageLevel(page)).toHaveAccessibleDescription("Used for AI-generated vocabulary examples.");
  await expect(contentText(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);
  await expect(pdfHint(page)).toHaveCount(0);
  await expect(startPage(page)).toHaveCount(0);
  await expect(typingPractice(page)).toHaveCount(0);
  // All of it can be read, also on a phone.
  await expectNoSidewaysScrollingIn(collectionFolder(page));
});

test("saving other changes keeps the folder", async ({ page }) => {
  await createOtherStories();

  await openEdit(page, "Other stories");
  await nameField(page).fill("Mehr Geschichten");
  await chooseOption(page, languageLevel(page), "B1 - Intermediate");
  await update(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Mehr Geschichten", Level: "B1" }]);
  expect(await getSource("other-stories")).toMatchObject({
    name: "Mehr Geschichten",
    sourceType: "AUDIO_COLLECTION",
    languageLevel: "B1",
    collectionPath: "other-stories/",
  });
});
