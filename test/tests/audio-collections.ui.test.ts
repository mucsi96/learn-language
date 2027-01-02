import type { Page } from "@playwright/test";
import { chooseOption, expectNoSidewaysScrollingIn, tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { cardIds, createSource, getSource, sourceIds } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  cardType,
  create,
  createButton,
  deleteSource,
  expectOnlyVocabulary,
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
} from "../pdf-sources.ts";
import { openActions, openActionsMenu } from "../source-pages.ts";
import {
  addCollection,
  chooseStories,
  collectionFolder,
  collectionHeading,
  createDeutschLernen,
  createOtherStories,
  createPreparedStory,
  deutschLernen,
  storeGutesHaus,
  storyLink,
  storyTable,
} from "../stories.ts";
import { storageRequests } from "../story-storage.ts";

const contentText = (page: Page) =>
  sourceDialog(page)
    .getByRole("group", { name: "Content", exact: true })
    .getByText(
      "Each numbered story folder contains audio.mp3 and text.txt. Vocabulary is prepared when you open a story.",
      { exact: true },
    );

const folderHint = "Folder in ibari/learn-language, ending with /";
const folderMessage = "Use lowercase slug folders ending with /";
const levelHelp = "Used for AI-generated vocabulary examples.";

test("adds a collection of stories", async ({ page }) => {
  await openAdd(page);
  await sourceType(page, "Audio Collection").check();

  await expect(collectionFolder(page)).toBeVisible();
  await expect(collectionFolder(page)).toHaveAttribute("placeholder", "my-audio-collection/");
  await expect(languageLevel(page)).toHaveAccessibleDescription(levelHelp);
  await expect(contentText(page)).toBeVisible();
  await expect(formatType(page)).toHaveCount(0);
  await expect(pdfHint(page)).toHaveCount(0);
  await expect(startPage(page)).toHaveCount(0);
  await expect(typingPractice(page)).toHaveCount(0);

  await nameField(page).fill("Deutsch lernen durch Hören A1–A2");
  await collectionFolder(page).fill("stories/deutsch-lernen-durch-hoeren-a1-a2/");
  await chooseOption(page, languageLevel(page), "A2 - Elementary");
  await create(page);

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Deutsch lernen durch Hören A1–A2", Level: "A2" }]);
  expect(await getSource("deutsch-lernen-durch-horen-a1-a2")).toMatchObject({
    name: "Deutsch lernen durch Hören A1–A2",
    sourceType: "AUDIO_COLLECTION",
    cardTypes: "VOCABULARY",
    languageLevel: "A2",
    typingPractice: false,
    collectionPath: "stories/deutsch-lernen-durch-hoeren-a1-a2/",
  });
  expect(await storageRequests()).toEqual([]);
});

test("typing practice chosen before is not kept", async ({ page }) => {
  await openAdd(page);
  await nameField(page).fill("Hören");
  await sourceType(page, "JSON").check();
  await cardType(page, "Vocabulary").check();
  await chooseOption(page, languageLevel(page), "A2 - Elementary");
  await typingPractice(page).check();

  await sourceType(page, "Audio Collection").check();
  await collectionFolder(page).fill("other-stories/");
  await create(page);

  expect(await getSource("horen")).toMatchObject({
    sourceType: "AUDIO_COLLECTION",
    collectionPath: "other-stories/",
    typingPractice: false,
  });
});

test("Create needs a valid folder", async ({ page }) => {
  await openAdd(page);
  await nameField(page).fill("Hören");
  await sourceType(page, "Audio Collection").check();
  await chooseOption(page, languageLevel(page), "A2 - Elementary");

  await expect(collectionFolder(page)).toHaveAccessibleDescription(folderHint);
  await expect(createButton(page)).toBeDisabled();

  await collectionFolder(page).fill("Meine Geschichten");
  await collectionFolder(page).blur();

  await expect(collectionFolder(page)).toHaveAccessibleDescription(folderMessage);
  await expect(sourceDialog(page).getByText(folderMessage, { exact: true })).toBeVisible();
  await expect(createButton(page)).toBeDisabled();

  await collectionFolder(page).fill("stories/teil-2/");

  await expect(sourceDialog(page).getByText(folderMessage, { exact: true })).toHaveCount(0);
  await expect(collectionFolder(page)).toHaveAccessibleDescription(folderHint);
  await expect(createButton(page)).toBeEnabled();

  // A folder that is left empty is not valid either.
  await collectionFolder(page).clear();
  await collectionFolder(page).blur();

  await expect(collectionFolder(page)).toHaveAccessibleDescription(folderMessage);
  await expect(createButton(page)).toBeDisabled();
});

test("the source type decides the card type", async ({ page }) => {
  await openAdd(page);
  await cardType(page, "Speech").check();
  await cardType(page, "Simple").check();

  await sourceType(page, "Audio Collection").check();

  await expectOnlyVocabulary(page, { changeable: false });

  await sourceType(page, "JSON").check();

  await expectOnlyVocabulary(page, { changeable: true });
});

test("a JSON source becomes an audio collection and keeps its cards", async ({ page }) => {
  await createSource({ id: "geschichten", name: "Geschichten", languageLevel: "A1", cardTypes: "VOCABULARY,SIMPLE" });
  await createVocabularyCard({ id: "lernen-tanulni", sourceId: "geschichten", word: "lernen" });

  await addCollection(page, "geschichten", "other-stories/");

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "geschichten", Level: "A2" }]);
  expect(await sourceIds()).toEqual(["geschichten"]);
  expect(await cardIds("geschichten")).toEqual(["lernen-tanulni"]);
  expect(await getSource("geschichten")).toMatchObject({
    sourceType: "AUDIO_COLLECTION",
    collectionPath: "other-stories/",
    cardTypes: "VOCABULARY",
  });

  const menu = await openActionsMenu(page, "geschichten");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Stories", "Edit", "Delete"]);
});

test("a source added again has its prepared stories", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await createPreparedStory({ collectionPath: "other-stories/", folder: "209-brezel", title: "Ein gutes Haus" });

  await deleteSource(page, "Other stories");
  await addCollection(page, "Other stories", "other-stories/");
  await chooseStories(await openActionsMenu(page, "Other stories"));

  await expect
    .poll(() => tableColumns(storyTable(page), ["Title", "Status"]))
    .toEqual([{ Title: "Ein gutes Haus", Status: "Prepared" }]);
});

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
  await expect(collectionFolder(page)).toHaveAccessibleDescription(folderHint);
  await expect(sourceTypes(page)).toHaveAccessibleName("Audio Collection");
  await expect(sourceTypes(page)).toBeChecked();
  await expect(sourceTypes(page)).toBeDisabled();
  await expectOnlyVocabulary(page, { changeable: false });
  await expect(languageLevel(page)).toHaveAccessibleDescription(levelHelp);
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
