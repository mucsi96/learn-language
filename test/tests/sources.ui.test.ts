import type { Locator, Page } from "@playwright/test";
import { expectNoSidewaysScrolling, tableColumns } from "../app.ts";
import { signInAsReader, signInWithoutRoles } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardIds,
  createBookSource,
  createCard,
  createLearningPartner,
  createReviewLog,
  createSource,
  createSourceGroup,
  createStudySession,
  deleteSource,
  getCard,
  getReviewLogs,
  getSource,
  sourceIds,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { whilePaused } from "../pod.ts";

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Sources", exact: true });
const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources" });
/** The name and level in each row of the Sources table, from top to bottom. */
const listedSources = (page: Page) => tableColumns(sourcesTable(page), ["Name", "Level"]);
const addSourceButton = (page: Page) => page.getByRole("button", { name: "Add Source" });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Add New Source" });
const nameInput = (page: Page) => dialog(page).getByRole("textbox", { name: "Name" });
const cardTypesGroup = (page: Page) => dialog(page).getByRole("group", { name: "Card Types", exact: true });
const cardTypeCheckbox = (page: Page, name: string) =>
  cardTypesGroup(page).getByRole("checkbox", { name, exact: true });
const simpleCheckbox = (page: Page) => cardTypeCheckbox(page, "Simple");
const jsonRadio = (page: Page) => dialog(page).getByRole("radio", { name: "JSON" });
const levelSelect = (page: Page) => dialog(page).getByRole("combobox", { name: "Language Level" });
const aiLanguageSelect = (page: Page) => dialog(page).getByRole("combobox", { name: "AI Interaction Language" });
const typingCheckbox = (page: Page) =>
  dialog(page).getByRole("checkbox", { name: "Practice typing the answer" });
const cardLimitInput = (page: Page) => dialog(page).getByRole("spinbutton", { name: "Card Limit", exact: true });
const newCardLimitInput = (page: Page) =>
  dialog(page).getByRole("spinbutton", { name: "New Card Limit", exact: true });
const studySettings = (page: Page) => dialog(page).getByRole("group", { name: "Study Settings", exact: true });
const createButton = (page: Page) => dialog(page).getByRole("button", { name: "Create" });
const cancelButton = (page: Page) => dialog(page).getByRole("button", { name: "Cancel" });
const editDialog = (page: Page) => page.getByRole("dialog", { name: "Edit Source" });
const editNameInput = (page: Page) => editDialog(page).getByRole("textbox", { name: "Name" });
const editCardTypeCheckbox = (page: Page, name: string) =>
  editDialog(page).getByRole("group", { name: "Card Types", exact: true }).getByRole("checkbox", { name, exact: true });
const editJsonRadio = (page: Page) => editDialog(page).getByRole("radio", { name: "JSON" });
const editSourceTypeRadios = (page: Page) =>
  editDialog(page).getByRole("radiogroup", { name: "Source Type", exact: true }).getByRole("radio");
const editLevelSelect = (page: Page) => editDialog(page).getByRole("combobox", { name: "Language Level" });
const editAiLanguageSelect = (page: Page) =>
  editDialog(page).getByRole("combobox", { name: "AI Interaction Language" });
const editTypingCheckbox = (page: Page) =>
  editDialog(page).getByRole("checkbox", { name: "Practice typing the answer" });
const editCardLimitInput = (page: Page) =>
  editDialog(page).getByRole("spinbutton", { name: "Card Limit", exact: true });
const editNewCardLimitInput = (page: Page) =>
  editDialog(page).getByRole("spinbutton", { name: "New Card Limit", exact: true });
const introductionSelect = (page: Page) =>
  dialog(page).getByRole("combobox", { name: "New card introduction", exact: true });
const editIntroductionSelect = (page: Page) =>
  editDialog(page).getByRole("combobox", { name: "New card introduction", exact: true });
const partnerSelect = (page: Page) => dialog(page).getByRole("combobox", { name: "Learning Partner", exact: true });
const editPartnerSelect = (page: Page) =>
  editDialog(page).getByRole("combobox", { name: "Learning Partner", exact: true });
const groupSelect = (page: Page) => dialog(page).getByRole("combobox", { name: "Group", exact: true });
const editGroupSelect = (page: Page) => editDialog(page).getByRole("combobox", { name: "Group", exact: true });
const updateButton = (page: Page) => editDialog(page).getByRole("button", { name: "Update" });
const editCancelButton = (page: Page) => editDialog(page).getByRole("button", { name: "Cancel" });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation" });
const noButton = (page: Page) => confirmation(page).getByRole("button", { name: "No", exact: true });
const yesButton = (page: Page) => confirmation(page).getByRole("button", { name: "Yes", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
const contentText = "Cards are added by importing a JSON array after creating the source.";

const levels = [
  "A1 - Beginner",
  "A2 - Elementary",
  "B1 - Intermediate",
  "B2 - Upper Intermediate",
  "C1 - Advanced",
  "C2 - Proficient",
];

async function chooseLevel(page: Page, level: string): Promise<void> {
  await levelSelect(page).click();
  await page.getByRole("option", { name: level, exact: true }).click();
  await expect(levelSelect(page)).toHaveText(level);
}

/** Opens the dialog on the Sources page and fills it in as a JSON source with simple cards. */
async function fillInSource(page: Page, { name, level }: { name: string; level: string }): Promise<void> {
  await addSourceButton(page).click();
  await nameInput(page).fill(name);
  await jsonRadio(page).check();
  await simpleCheckbox(page).check();
  await chooseLevel(page, level);
}

/** Adds a JSON source with simple cards through the dialog, from the Sources page. */
async function addSource(page: Page, source: { name: string; level: string }): Promise<void> {
  await fillInSource(page, source);
  await createButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
}

async function openSourcesPage(page: Page): Promise<void> {
  await page.goto("/sources");
  await expect(addSourceButton(page)).toBeVisible();
}

/** Opens the Edit Source dialog of the source named `name` from the Sources page, once it shows its settings. */
async function openEdit(page: Page, name: string): Promise<void> {
  await sourcesTable(page).getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();
  await expect(editDialog(page)).toBeVisible();
  await expect(editNameInput(page)).toHaveValue(name);
}

test("lists every source with its level", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" });

  await page.goto("/sources");

  await expect(heading(page)).toBeVisible();
  await expect
    .poll(() => listedSources(page))
    .toEqual([
      { Name: "Goethe A1", Level: "A1" },
      { Name: "Goethe A2", Level: "A2" },
      { Name: "Goethe B1", Level: "B1" },
    ]);
});

test("lists sources in order of their identifiers", async ({ page }) => {
  await createSource({ id: "zahlen-und-farben", name: "Zahlen und Farben", languageLevel: "A1" });
  await createSource({ id: "alltag-deutsch", name: "Alltag Deutsch", languageLevel: "B2" });
  await createSource({ id: "beruf", name: "Beruf", languageLevel: "C1" });

  await page.goto("/sources");

  await expect
    .poll(() => listedSources(page))
    .toEqual([
      { Name: "Alltag Deutsch", Level: "B2" },
      { Name: "Beruf", Level: "C1" },
      { Name: "Zahlen und Farben", Level: "A1" },
    ]);
});

test("a source list that could not be read is reported, not shown as empty", async ({ context, page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await signInWithoutRoles(context);

  await page.goto("/sources");

  // One each for the source list, the learner's Pomodoro and the billing alerts, which every page asks for.
  await expect(
    page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem"),
  ).toHaveText(Array(3).fill(/^An error occurred\.\s*Forbidden$/));
  await expect(heading(page)).toBeVisible();
  await expect(page.getByText("No sources yet", { exact: true })).toHaveCount(0);
  await expect(sourcesTable(page)).toHaveCount(0);
});

test("the Sources page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource({
    id: "deutsch-lernen-mit-spass-und-freude-im-alltag-und",
    name: "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1",
    languageLevel: "B1",
  });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createSource({ id: "zahlen-und-farben", name: "Zahlen und Farben", languageLevel: "C2" });

  await page.goto("/sources");

  await expect(heading(page)).toBeVisible();
  await expect(page.getByText("Manage your learning sources", { exact: true })).toBeVisible();
  await expect
    .poll(() => listedSources(page))
    .toEqual([
      { Name: "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1", Level: "B1" },
      { Name: "Goethe A1", Level: "A1" },
      { Name: "Zahlen und Farben", Level: "C2" },
    ]);
  await expectNoSidewaysScrolling(page);
});

test("the Sources table has its columns in order, with the actions last", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });

  await page.goto("/sources");

  await expect(sourcesTable(page).getByRole("columnheader")).toHaveText([
    "Name",
    "Level",
    "Cards",
    "States",
    "Readiness",
    "Attention",
    "Actions",
  ]);
  await expect(
    sourcesTable(page)
      .getByRole("row", { name: "Goethe A1" })
      .getByRole("cell")
      .last()
      .getByRole("button", { name: "Actions for Goethe A1", exact: true }),
  ).toBeVisible();
});

test("every count of a source can be reached on a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "hund", word: "Hund", state: "NEW" });
  await createVocabularyCard({ id: "katze", word: "Katze", state: "LEARNING" });
  await createVocabularyCard({ id: "maus", word: "Maus", state: "REVIEW" });
  await createVocabularyCard({ id: "vogel", word: "Vogel", state: "RELEARNING" });
  await createVocabularyCard({ id: "fisch", word: "Fisch", readiness: "KNOWN" });
  await createVocabularyCard({ id: "pferd", word: "Pferd", readiness: "IN_REVIEW" });
  await createVocabularyCard({ id: "kuh", word: "Kuh", readiness: "REVIEWED" });
  await createVocabularyCard({ id: "entwurf", word: "Entwurf", readiness: "DRAFT" });

  await page.goto("/sources");

  const row = sourcesTable(page).getByRole("row", { name: "Goethe A1" });
  await expect(row).toBeVisible();
  await expectNoSidewaysScrolling(page);
  await expect(heading(page)).toBeInViewport({ ratio: 1 });
  await expect(addSourceButton(page)).toBeInViewport({ ratio: 1 });

  const states = row.getByRole("list", { name: "Ready cards by learning state", exact: true });
  const fromLeftToRight = [
    row.getByRole("cell", { name: "7", exact: true }),
    ...["New", "Learning", "Review", "Relearning"].map((name) => states.getByRole("listitem", { name, exact: true })),
    ...["Ready 4", "Known 1", "In Review 1", "Reviewed 1", "1 draft", "6 unhealthy"].map((text) =>
      row.getByText(text, { exact: true }),
    ),
    row.getByRole("button", { name: "Actions for Goethe A1", exact: true }),
  ];
  await row.hover({ position: { x: 20, y: 20 } });
  for (const target of fromLeftToRight) {
    // Scrolls as a learner does, so what the table cut off without scrolling would not be reached.
    await expect(async () => {
      try {
        await expect(target).toBeInViewport({ ratio: 1, timeout: 200 });
      } catch (outOfView) {
        await page.mouse.wheel(60, 0);
        throw outOfView;
      }
    }).toPass({ timeout: 10_000 });
  }
  for (const count of await states.getByRole("listitem").all()) {
    await expect(count).toHaveText("1");
  }
  await expectNoSidewaysScrolling(page);
});

test("opening the Sources page by its address shows its title, heading and Add Source button", async ({ page }) => {
  await page.goto("/sources");

  await expect(page).toHaveTitle("Sources | Learn language");
  await expect(heading(page)).toBeVisible();
  await expect(page.getByText("Manage your learning sources", { exact: true })).toBeVisible();
  await expect(addSourceButton(page)).toBeVisible();

  await page.reload();

  await expect(page).toHaveTitle("Sources | Learn language");
  await expect(heading(page)).toBeVisible();
  await expect(page.getByText("Manage your learning sources", { exact: true })).toBeVisible();
  await expect(addSourceButton(page)).toBeVisible();
});

test("shows the empty state without sources", async ({ page }) => {
  await page.goto("/sources");

  await expect(page.getByRole("heading", { name: "No sources yet" })).toBeVisible();
  await expect(
    page.getByText("Create your first source to start adding cards.", { exact: true }),
  ).toBeVisible();
  await expect(addSourceButton(page)).toBeVisible();
  await expect(sourcesTable(page)).toHaveCount(0);
});

test("creates a JSON source with simple cards", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();
  await nameInput(page).fill("CKAD Prep");
  await jsonRadio(page).check();
  await simpleCheckbox(page).check();
  await chooseLevel(page, "A1 - Beginner");

  await expect(dialog(page).getByText(contentText, { exact: true })).toBeVisible();

  await typingCheckbox(page).check();
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "CKAD Prep", Level: "A1" }]);
  expect(await getSource("ckad-prep")).toMatchObject({
    id: "ckad-prep",
    name: "CKAD Prep",
    sourceType: "JSON",
    cardTypes: "SIMPLE",
    languageLevel: "A1",
    typingPractice: true,
  });
});

test("the Add Source dialog offers all four card types in order", async ({ page }) => {
  await openSourcesPage(page);
  await addSourceButton(page).click();

  const cardTypes = cardTypesGroup(page).getByRole("checkbox");

  await expect(cardTypes).toHaveCount(4);
  for (const [index, name] of ["Vocabulary", "Speech", "Grammar", "Simple"].entries()) {
    await expect(cardTypes.nth(index)).toHaveAccessibleName(name);
  }
});

test("creates a JSON source with vocabulary cards", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();
  await nameInput(page).fill("JSON Vocabulary");
  await jsonRadio(page).check();
  await cardTypeCheckbox(page, "Vocabulary").check();
  await chooseLevel(page, "A1 - Beginner");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "JSON Vocabulary", Level: "A1" }]);
  expect(await getSource("json-vocabulary")).toMatchObject({ cardTypes: "VOCABULARY" });
});

test("remembers several card types in the offered order", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();
  await nameInput(page).fill("Mixed Deutsch");
  await jsonRadio(page).check();
  await cardTypeCheckbox(page, "Grammar").check();
  await cardTypeCheckbox(page, "Simple").check();
  await cardTypeCheckbox(page, "Vocabulary").check();
  await chooseLevel(page, "B1 - Intermediate");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Mixed Deutsch", Level: "B1" }]);
  expect(await getSource("mixed-deutsch")).toMatchObject({ cardTypes: "VOCABULARY,GRAMMAR,SIMPLE" });
});

test("offers all six language levels", async ({ page }) => {
  await openSourcesPage(page);
  await addSourceButton(page).click();

  await levelSelect(page).click();

  await expect(page.getByRole("option")).toHaveText(levels);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await nameInput(page).fill("Profi Deutsch");
  await jsonRadio(page).check();
  await simpleCheckbox(page).check();
  await chooseLevel(page, "C2 - Proficient");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Profi Deutsch", Level: "C2" }]);
});

test("typing practice is off unless chosen", async ({ page }) => {
  await openSourcesPage(page);

  await fillInSource(page, { name: "Kubernetes Basics", level: "B2 - Upper Intermediate" });
  await expect(typingCheckbox(page)).not.toBeChecked();
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Kubernetes Basics", Level: "B2" }]);
  expect(await getSource("kubernetes-basics")).toMatchObject({ typingPractice: false });
});

test("typing practice is offered only once JSON is chosen", async ({ page }) => {
  await openSourcesPage(page);
  await addSourceButton(page).click();

  await expect(dialog(page)).toBeVisible();
  await expect(typingCheckbox(page)).toHaveCount(0);
  await expect(dialog(page).getByText(contentText, { exact: true })).toHaveCount(0);

  await jsonRadio(page).check();

  await expect(typingCheckbox(page)).toBeVisible();
  await expect(dialog(page).getByText(contentText, { exact: true })).toBeVisible();
});

test("Create is enabled only when the required fields are filled", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();

  await expect(createButton(page)).toBeDisabled();

  await simpleCheckbox(page).check();
  await jsonRadio(page).check();

  await expect(createButton(page)).toBeDisabled();

  await nameInput(page).fill("Test Name");
  await chooseLevel(page, "A1 - Beginner");

  await expect(createButton(page)).toBeEnabled();
});

test("each required field is needed", async ({ page }) => {
  await openSourcesPage(page);
  await fillInSource(page, { name: "Test Name", level: "A1 - Beginner" });
  await expect(createButton(page)).toBeEnabled();

  await nameInput(page).clear();

  await expect(createButton(page)).toBeDisabled();

  await nameInput(page).fill("Test Name");
  await simpleCheckbox(page).uncheck();

  await expect(createButton(page)).toBeDisabled();

  await simpleCheckbox(page).check();

  await expect(createButton(page)).toBeEnabled();
});

test("cancelling creates nothing", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();
  await nameInput(page).fill("Test Cancelled");
  await cancelButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText("Test Cancelled")).toHaveCount(0);
  expect(await getSource("test-cancelled")).toBeUndefined();
});

test("identifier from a simple name", async ({ page }) => {
  await openSourcesPage(page);

  await addSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "CKAD Prep", Level: "A1" }]);
  expect(await sourceIds()).toEqual(["ckad-prep"]);
});

test("the actions menu opens a new JSON source's page", async ({ page }) => {
  await openSourcesPage(page);
  await addSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "CKAD Prep", Level: "A1" }]);

  await sourcesTable(page).getByRole("button", { name: "Actions for CKAD Prep", exact: true }).click();

  const pagesEntry = page.getByRole("menu").getByRole("menuitem", { name: "Pages", exact: true });
  await expect(pagesEntry).toBeVisible();

  await pagesEntry.click();

  await expect(page).toHaveURL("/sources/ckad-prep/json");
  await expect(page.getByRole("heading", { level: 1, name: "CKAD Prep", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Import JSON", exact: true })).toBeVisible();
});

test("the actions menu offers Cards before Pages and opens the Cards page", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await sourcesTable(page).getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();

  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Pages", "Edit", "Delete"]);

  await menu.getByRole("menuitem", { name: "Cards", exact: true }).click();

  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expect(page).toHaveTitle("Cards | Learn language");
  await expect(page.getByRole("table", { name: "Cards", exact: true })).toBeVisible();
});

test("identifier from a name with umlauts, ß and punctuation", async ({ page }) => {
  await openSourcesPage(page);

  await addSource(page, { name: "Größe & Übung: A1!", level: "A1 - Beginner" });

  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Größe & Übung: A1!", Level: "A1" }]);
  expect(await sourceIds()).toEqual(["grosse-ubung-a1"]);
});

test("identifier of a long name is shortened", async ({ page }) => {
  const name = "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1";
  await openSourcesPage(page);

  await addSource(page, { name, level: "A1 - Beginner" });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: name, Level: "A1" }]);
  expect(await sourceIds()).toEqual(["deutsch-lernen-mit-spass-und-freude-im-alltag-und"]);
});

test("a name without letters or digits gets an empty identifier", async ({ page }) => {
  await openSourcesPage(page);

  await addSource(page, { name: "!?", level: "A1 - Beginner" });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "!?", Level: "A1" }]);
  expect(await sourceIds()).toEqual([""]);
});

test("a name whose identifier is taken replaces the existing source", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await openSourcesPage(page);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "CKAD Prep", Level: "A1" }]);

  await addSource(page, { name: "ckad prep!", level: "C1 - Advanced" });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "ckad prep!", Level: "C1" }]);
  await expect(notifications(page).getByText("An error occurred.")).toHaveCount(0);
  expect(await sourceIds()).toEqual(["ckad-prep"]);
});

test("a source that could not be created is reported and the dialog keeps its values", async ({
  context,
  page,
}) => {
  await signInAsReader(context);
  await openSourcesPage(page);

  await fillInSource(page, { name: "CKAD Prep", level: "B1 - Intermediate" });
  await typingCheckbox(page).check();
  await createButton(page).click();

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Forbidden$/);
  await expect(dialog(page)).toBeVisible();
  await expect(nameInput(page)).toHaveValue("CKAD Prep");
  await expect(simpleCheckbox(page)).toBeChecked();
  await expect(jsonRadio(page)).toBeChecked();
  await expect(levelSelect(page)).toHaveText("B1 - Intermediate");
  await expect(typingCheckbox(page)).toBeChecked();
  await expect(createButton(page)).toBeEnabled();
  expect(await sourceIds()).toEqual([]);
});

test("a new source gets the default study settings", async ({ page }) => {
  await openSourcesPage(page);

  await addSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "CKAD Prep", Level: "A1" }]);
  expect(await getSource("ckad-prep")).toMatchObject({
    cardLimit: 50,
    newCardLimit: 50,
    newCardIntroduction: "DIRECT",
    aiLanguage: "HUNGARIAN",
  });
});

test("a new source can talk to the learner in English", async ({ page }) => {
  await openSourcesPage(page);
  await addSourceButton(page).click();

  await expect(aiLanguageSelect(page)).toHaveText("Hungarian");

  await aiLanguageSelect(page).click();

  await expect(page.getByRole("option")).toHaveText(["Hungarian", "English"]);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await nameInput(page).fill("English Talk");
  await jsonRadio(page).check();
  await simpleCheckbox(page).check();
  await chooseLevel(page, "B1 - Intermediate");
  await aiLanguageSelect(page).click();
  await page.getByRole("option", { name: "English", exact: true }).click();
  await expect(aiLanguageSelect(page)).toHaveText("English");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "English Talk", Level: "B1" }]);
  expect(await getSource("english-talk")).toMatchObject({ id: "english-talk", aiLanguage: "ENGLISH" });
});

test("a new source talks Hungarian unless chosen otherwise", async ({ page }) => {
  await openSourcesPage(page);

  await addSource(page, { name: "Magyar Talk", level: "A2 - Elementary" });

  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Magyar Talk", Level: "A2" }]);
  expect(await getSource("magyar-talk")).toMatchObject({ id: "magyar-talk", aiLanguage: "HUNGARIAN" });
});

test("the Add Source dialog fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await openSourcesPage(page);

  await addSourceButton(page).click();
  await jsonRadio(page).check();

  await expectNoSidewaysScrolling(page);
  await expect(cancelButton(page)).toBeInViewport();
  await expect(createButton(page)).toBeInViewport();

  // The last field is reached by scrolling inside the dialog; its buttons stay in view.
  await typingCheckbox(page).scrollIntoViewIfNeeded();
  await expect(typingCheckbox(page)).toBeInViewport();
  await expect(cancelButton(page)).toBeInViewport();
  await expect(createButton(page)).toBeInViewport();
  await expect(nameInput(page)).not.toBeInViewport();
});

test("edits an existing source's name and AI interaction language", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expect(editDialog(page).getByRole("textbox")).toHaveCount(1);
  await expect(editDialog(page).getByText(/identifier/i)).toHaveCount(0);
  await expect(editNameInput(page)).toHaveValue("Goethe A1");

  await editNameInput(page).fill("Goethe A1 Updated");
  await editAiLanguageSelect(page).click();
  await page.getByRole("option", { name: "English", exact: true }).click();
  await expect(editAiLanguageSelect(page)).toHaveText("English");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Goethe A1 Updated", Level: "A1" }]);
  expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1 Updated", aiLanguage: "ENGLISH" });
});

test("editing a source again starts from its updated settings", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Goethe A1 Updated");
  await updateButton(page).click();
  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Goethe A1 Updated", Level: "A1" }]);

  await openEdit(page, "Goethe A1 Updated");
  await expect(editNameInput(page)).toHaveValue("Goethe A1 Updated");
});

test("editing a source that no longer exists says so", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe A1", Level: "A1" }]);
  await deleteSource("goethe-a1");

  await sourcesTable(page).getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();

  await expect(editDialog(page).getByRole("alert")).toHaveText("This source no longer exists.");
  await expect(updateButton(page)).toHaveCount(0);
});

test("adds a card type to an existing source", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editCardTypeCheckbox(page, "Grammar").check();
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.cardTypes).toBe("VOCABULARY,GRAMMAR");
});

test("typing practice can be turned off when editing", async ({ page }) => {
  await createSource({ id: "ckad-toggle", name: "CKAD Toggle", languageLevel: "A1", typingPractice: true });
  await openSourcesPage(page);

  await openEdit(page, "CKAD Toggle");

  await expect(editTypingCheckbox(page)).toBeChecked();

  await editTypingCheckbox(page).uncheck();
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(async () => (await getSource("ckad-toggle"))?.typingPractice).toBe(false);
});

test("the Edit Source dialog shows the current settings with a fixed source type", async ({ page }) => {
  await createSource({
    id: "mixed-deutsch",
    name: "Mixed Deutsch",
    languageLevel: "B1",
    cardTypes: "VOCABULARY,GRAMMAR,SIMPLE",
    aiLanguage: "ENGLISH",
    typingPractice: true,
  });
  await openSourcesPage(page);

  await openEdit(page, "Mixed Deutsch");

  await expect(editNameInput(page)).toHaveValue("Mixed Deutsch");
  await expect(editCardTypeCheckbox(page, "Vocabulary")).toBeChecked();
  await expect(editCardTypeCheckbox(page, "Speech")).not.toBeChecked();
  await expect(editCardTypeCheckbox(page, "Grammar")).toBeChecked();
  await expect(editCardTypeCheckbox(page, "Simple")).toBeChecked();
  await expect(editLevelSelect(page)).toHaveText("B1 - Intermediate");
  await expect(editJsonRadio(page)).toBeChecked();
  await expect(editAiLanguageSelect(page)).toHaveText("English");
  await expect(editTypingCheckbox(page)).toBeChecked();
  await expect(editJsonRadio(page)).toBeDisabled();
});

test("the Edit Source dialog shows a book's settings", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await openSourcesPage(page);

  await openEdit(page, "Level Book");

  await expect(editNameInput(page)).toHaveValue("Level Book");
  await expect(editCardTypeCheckbox(page, "Vocabulary")).toBeChecked();
  for (const name of ["Speech", "Grammar", "Simple"]) {
    await expect(editCardTypeCheckbox(page, name)).not.toBeChecked();
  }
  await expect(editLevelSelect(page)).toHaveText("A2 - Elementary");
  await expect(editSourceTypeRadios(page)).toHaveCount(1);
  await expect(editSourceTypeRadios(page)).toHaveAccessibleName("Ebook Dictionary");
  await expect(editSourceTypeRadios(page)).toBeChecked();
  await expect(editSourceTypeRadios(page)).toBeDisabled();
  await expect(
    editDialog(page)
      .getByRole("group", { name: "Content", exact: true })
      .getByText("Cards are added when you look up words in this book on your e-reader.", { exact: true }),
  ).toBeVisible();
  await expect(editDialog(page).getByText(contentText, { exact: true })).toHaveCount(0);
  await expect(editTypingCheckbox(page)).toHaveCount(0);
});

test("the Edit Source dialog asks for a level in place of an unknown one", async ({ page }) => {
  await createSource({ id: "old-notes", name: "Old Notes", languageLevel: "A0" });
  await openSourcesPage(page);

  await openEdit(page, "Old Notes");

  await expect(editLevelSelect(page)).toHaveText("Select a level");
  await expect(updateButton(page)).toBeDisabled();
});

test("the Edit Source dialog shows a source without a stored type as JSON", async ({ page }) => {
  await createSource({ id: "untyped-notes", name: "Untyped Notes", languageLevel: "B1", sourceType: null });
  await openSourcesPage(page);

  await openEdit(page, "Untyped Notes");

  await expect(editNameInput(page)).toHaveValue("Untyped Notes");
  await expect(editSourceTypeRadios(page)).toHaveCount(1);
  await expect(editSourceTypeRadios(page)).toHaveAccessibleName("JSON");
  await expect(editSourceTypeRadios(page)).toBeChecked();
  await expect(editSourceTypeRadios(page)).toBeDisabled();
});

test("renaming keeps the identifier and the cards", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await createCard({ id: "ckad-pod", sourceId: "ckad-prep", readiness: "READY", frontText: "Pod", backText: "Smallest unit" });
  await openSourcesPage(page);

  await openEdit(page, "CKAD Prep");
  await editNameInput(page).fill("Kubernetes Prep");
  await editLevelSelect(page).click();
  await page.getByRole("option", { name: "B2 - Upper Intermediate", exact: true }).click();
  await expect(editLevelSelect(page)).toHaveText("B2 - Upper Intermediate");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Kubernetes Prep", Level: "B2" }]);
  expect(await sourceIds()).toEqual(["ckad-prep"]);
  expect(await getSource("ckad-prep")).toMatchObject({ name: "Kubernetes Prep", languageLevel: "B2" });
  expect(await getCard("ckad-pod")).toMatchObject({ sourceId: "ckad-prep" });
  expect(await getSource("kubernetes-prep")).toBeUndefined();
});

test("Update is enabled only with a name and a card type", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await openSourcesPage(page);
  await openEdit(page, "Goethe A1");

  await expect(updateButton(page)).toBeEnabled();

  await editNameInput(page).clear();

  await expect(updateButton(page)).toBeDisabled();

  await editNameInput(page).fill("Goethe A1");
  await editCardTypeCheckbox(page, "Vocabulary").uncheck();

  await expect(updateButton(page)).toBeDisabled();

  await editCardTypeCheckbox(page, "Vocabulary").check();

  await expect(updateButton(page)).toBeEnabled();
});

test("cancelling an edit changes nothing", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Something Else");
  await editCancelButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe A1", Level: "A1" }]);
  await expect(page.getByText("Something Else")).toHaveCount(0);
  expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1" });
});

test("a failed update is reported and the source stays", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);
  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Goethe A1 Updated");

  await whilePaused("db", async () => {
    await updateButton(page).click();

    await expect(editDialog(page)).toHaveCount(0);
    // The server gives up waiting for the database after a few seconds.
    await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/, {
      timeout: 15_000,
    });
  });

  expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1" });
  await page.reload();
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe A1", Level: "A1" }]);
});

test("the Edit Source dialog fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 500 });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expectNoSidewaysScrolling(page);
  await expect(editCancelButton(page)).toBeInViewport();
  await expect(updateButton(page)).toBeInViewport();

  // The last field is reached by scrolling inside the dialog; its buttons stay in view.
  await editTypingCheckbox(page).scrollIntoViewIfNeeded();
  await expect(editTypingCheckbox(page)).toBeInViewport();
  await expect(editCancelButton(page)).toBeInViewport();
  await expect(updateButton(page)).toBeInViewport();
  await expect(editNameInput(page)).not.toBeInViewport();
});

test("the Edit Source dialog shows the card limit and the new-card limit", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardLimit: 50, newCardLimit: 50 });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expect(editDialog(page)).toBeVisible();
  await expect(editCardLimitInput(page)).toHaveValue("50");
  await expect(editNewCardLimitInput(page)).toHaveValue("50");
});

test("the Edit Source dialog shows 50 for a limit the source lacks", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardLimit: 20, newCardLimit: null });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expect(editCardLimitInput(page)).toHaveValue("20");
  await expect(editNewCardLimitInput(page)).toHaveValue("50");
});

test("edits the card limit and the new-card limit", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardLimit: 50, newCardLimit: 50 });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editCardLimitInput(page).fill("30");
  await editNewCardLimitInput(page).fill("10");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", cardLimit: 30, newCardLimit: 10 });

  await openEdit(page, "Goethe A1");

  await expect(editCardLimitInput(page)).toHaveValue("30");
  await expect(editNewCardLimitInput(page)).toHaveValue("10");
});

test("a book's source gets limits only when they are saved", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await openSourcesPage(page);

  await openEdit(page, "Level Book");

  await expect(editCardLimitInput(page)).toHaveValue("50");
  await expect(editNewCardLimitInput(page)).toHaveValue("50");

  await editCancelButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  expect(await getSource("level-book")).toMatchObject({ cardLimit: null, newCardLimit: null });

  await openEdit(page, "Level Book");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => getSource("level-book"))
    .toMatchObject({ sourceType: "EBOOK_DICTIONARY", cardLimit: 50, newCardLimit: 50 });
});

test("creates a source with its own limits", async ({ page }) => {
  await openSourcesPage(page);
  await addSourceButton(page).click();

  await expect(cardLimitInput(page)).toHaveValue("50");
  await expect(newCardLimitInput(page)).toHaveValue("50");
  // Under "Study Settings", in this order.
  const studyFields = studySettings(page).getByRole("spinbutton").or(studySettings(page).getByRole("combobox"));
  await expect(studyFields).toHaveCount(6);
  await expect(studyFields.nth(0)).toHaveAccessibleName("New card introduction");
  await expect(studyFields.nth(1)).toHaveAccessibleName("Card Limit");
  await expect(studyFields.nth(2)).toHaveAccessibleName("New Card Limit");
  await expect(studyFields.nth(3)).toHaveAccessibleName("Learning Partner");
  await expect(studyFields.nth(4)).toHaveAccessibleName("Group");
  await expect(studyFields.nth(5)).toHaveAccessibleName("AI Interaction Language");

  await nameInput(page).fill("CKAD Prep");
  await jsonRadio(page).check();
  await simpleCheckbox(page).check();
  await chooseLevel(page, "A1 - Beginner");
  await cardLimitInput(page).fill("20");
  await newCardLimitInput(page).fill("5");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("ckad-prep")).toMatchObject({ id: "ckad-prep", cardLimit: 20, newCardLimit: 5 });
});

test("Update is disabled while a limit is below 1", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardLimit: 50, newCardLimit: 50 });
  await openSourcesPage(page);
  await openEdit(page, "Goethe A1");

  await expect(updateButton(page)).toBeEnabled();

  await editCardLimitInput(page).fill("0");

  await expect(updateButton(page)).toBeDisabled();

  await editCardLimitInput(page).fill("1");
  await editNewCardLimitInput(page).fill("0");

  await expect(updateButton(page)).toBeDisabled();

  await editNewCardLimitInput(page).fill("1");

  await expect(updateButton(page)).toBeEnabled();
});

test("Create is disabled while a limit is below 1", async ({ page }) => {
  await openSourcesPage(page);
  await fillInSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });

  await expect(createButton(page)).toBeEnabled();

  await newCardLimitInput(page).fill("0");

  await expect(createButton(page)).toBeDisabled();

  await newCardLimitInput(page).fill("5");

  await expect(createButton(page)).toBeEnabled();
});

test("a limit that is not a whole number disables Create", async ({ page }) => {
  await openSourcesPage(page);
  await fillInSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });

  await cardLimitInput(page).fill("2.5");

  await expect(createButton(page)).toBeDisabled();

  await cardLimitInput(page).fill("2");

  await expect(createButton(page)).toBeEnabled();
});

test("saving other changes keeps the limits", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardLimit: 30, newCardLimit: 10 });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Goethe A1 Updated");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => listedSources(page))
    .toEqual([{ Name: "Goethe A1 Updated", Level: "A1" }]);
  expect(await getSource("goethe-a1")).toMatchObject({
    id: "goethe-a1",
    name: "Goethe A1 Updated",
    cardLimit: 30,
    newCardLimit: 10,
  });
});

test("creating with an empty limit leaves the source without it", async ({ page }) => {
  await openSourcesPage(page);
  await fillInSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });

  await cardLimitInput(page).clear();

  await expect(createButton(page)).toBeEnabled();

  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("ckad-prep")).toMatchObject({ cardLimit: null, newCardLimit: 50 });
});

test("updating with an empty limit keeps the stored one", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardLimit: 30, newCardLimit: 10 });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNewCardLimitInput(page).clear();
  await editCardLimitInput(page).fill("40");

  await expect(updateButton(page)).toBeEnabled();

  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ cardLimit: 40, newCardLimit: 10 });
});

/** Opens the Confirmation dialog for deleting the source named `name` from the Sources page. */
async function openDelete(page: Page, name: string): Promise<void> {
  await sourcesTable(page).getByRole("button", { name: `Actions for ${name}`, exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Delete", exact: true }).click();
  await expect(confirmation(page)).toBeVisible();
}

test("the actions menu offers Cards, Pages, Edit and Delete in order", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await sourcesTable(page).getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();

  const items = page.getByRole("menu").getByRole("menuitem");
  for (const name of ["Pages", "Cards", "Edit", "Delete"]) {
    await expect(page.getByRole("menu").getByRole("menuitem", { name, exact: true })).toBeVisible();
  }
  await expect(items).toHaveText(["Cards", "Pages", "Edit", "Delete"]);
});

test("the actions menu of a book offers no Pages", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await openSourcesPage(page);

  await sourcesTable(page).getByRole("button", { name: "Actions for Level Book", exact: true }).click();

  const menu = page.getByRole("menu");
  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Edit", "Delete"]);

  await menu.getByRole("menuitem", { name: "Cards", exact: true }).click();

  await expect(page).toHaveURL("/sources/level-book/cards");
  await expect(page.getByRole("table", { name: "Cards", exact: true })).toBeVisible();
});

test("deletes a source with its cards after confirmation", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "lernen-tanulni", sourceId: "goethe-a1", word: "lernen" });
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "test-card-b1-1", sourceId: "goethe-b1", word: "test1" });
  await createVocabularyCard({ id: "test-card-b1-2", sourceId: "goethe-b1", word: "test2" });
  await openSourcesPage(page);

  await openDelete(page, "Goethe B1");

  await expect(confirmation(page).getByText(
    'Are you sure you want to delete "Goethe B1"? All associated cards will also be deleted. This action cannot be undone.',
    { exact: true },
  )).toBeVisible();

  await yesButton(page).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe A1", Level: "A1" }]);
  expect(await getSource("goethe-b1")).toBeUndefined();
  expect(await getCard("test-card-b1-1")).toBeUndefined();
  expect(await getCard("test-card-b1-2")).toBeUndefined();
  expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);
});

test("declining the confirmation keeps the source", async ({ page }) => {
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "test-card-b1-1", sourceId: "goethe-b1", word: "test1" });
  await openSourcesPage(page);

  await openDelete(page, "Goethe B1");
  await noButton(page).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe B1", Level: "B1" }]);
  expect(await cardIds("goethe-b1")).toEqual(["test-card-b1-1"]);
});

test("a failed deletion is reported and the source stays", async ({ page }) => {
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "test-card-b1-1", sourceId: "goethe-b1", word: "test1" });
  await openSourcesPage(page);
  await openDelete(page, "Goethe B1");

  await whilePaused("db", async () => {
    await yesButton(page).click();

    await expect(confirmation(page)).toHaveCount(0);
    // The server gives up waiting for the database after a few seconds.
    await expect(notifications(page).getByRole("listitem").first()).toHaveText(
      /^An error occurred\.\s*Service unavailable$/,
      { timeout: 15_000 },
    );
  });

  expect(await cardIds("goethe-b1")).toEqual(["test-card-b1-1"]);
  await page.reload();
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe B1", Level: "B1" }]);
});

test("a deleted source's cards are no longer due", async ({ page }) => {
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "test-card-b1-1",
    sourceId: "goethe-b1",
    word: "test1",
    due: new Date(Date.now() - 24 * 60 * 60 * 1000),
  });
  await createStudySession({
    id: "b1-today",
    sourceId: "goethe-b1",
    createdAt: new Date(),
    cardIds: ["test-card-b1-1"],
  });
  await page.goto("/");
  await expect(
    page.getByRole("list", { name: "Sources", exact: true }).getByRole("link", { name: "Goethe B1", exact: true }),
  ).toBeVisible();
  await openSourcesPage(page);

  await openDelete(page, "Goethe B1");
  await yesButton(page).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect(sourcesTable(page)).toHaveCount(0);
  expect(await getCard("test-card-b1-1")).toBeUndefined();
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true })).toBeVisible();
  await expect(page.getByRole("link", { name: "Goethe B1", exact: true })).toHaveCount(0);
});

test("a source with graded cards cannot be deleted", async ({ page }) => {
  const reviewed = new Date(Date.now() - 2 * 24 * 60 * 60 * 1000);
  const due = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "test-card-b1-1", sourceId: "goethe-b1", word: "test1", due });
  await createReviewLog({
    cardId: "test-card-b1-1",
    rating: 3,
    review: reviewed,
    state: "REVIEW",
    due,
    stability: 1,
    difficulty: 5,
    elapsedDays: 0,
    scheduledDays: 1,
  });
  await openSourcesPage(page);

  await openDelete(page, "Goethe B1");
  await yesButton(page).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\./);
  await expect.poll(() => listedSources(page)).toEqual([{ Name: "Goethe B1", Level: "B1" }]);
  expect(await cardIds("goethe-b1")).toEqual(["test-card-b1-1"]);
  expect(await getReviewLogs("test-card-b1-1")).toMatchObject([{ rating: 3, state: "REVIEW" }]);
});

test("the profile menu leads to the Sources page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true })).toBeVisible();

  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();

  const sourcesEntry = page.getByRole("menu").getByRole("menuitem", { name: "Sources", exact: true });
  await expect(sourcesEntry).toHaveAttribute("href", "/sources");

  await sourcesEntry.click();

  await expect(page).toHaveURL("/sources");
  await expect(heading(page)).toBeVisible();
});

test("header link returns home from the Sources page", async ({ page }) => {
  await openSourcesPage(page);

  await page.getByRole("banner").getByRole("link", { name: "Learn language", exact: true }).click();

  await expect(page).toHaveURL("/");
  await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true })).toBeVisible();
  await expect(heading(page)).toHaveCount(0);
});

/** Chooses `option` in the choice `select` of an open source dialog. */
async function chooseOption(page: Page, select: Locator, option: string): Promise<void> {
  await select.click();
  await page.getByRole("option", { name: option, exact: true }).click();
  await expect(select).toHaveText(option);
}

test("assigns a learning partner to a source", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await chooseOption(page, editPartnerSelect(page), "Alice");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.learningPartnerId).toBe(alice);
});

test("removes a source's learning partner with None", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await chooseOption(page, editPartnerSelect(page), "Alice");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.learningPartnerId).toBe(alice);

  await openSourcesPage(page);
  await openEdit(page, "Goethe A1");
  await expect(editPartnerSelect(page)).toHaveText("Alice");
  await chooseOption(page, editPartnerSelect(page), "None");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.learningPartnerId).toBeNull();
});

test("the Learning Partner choice offers None and every partner in order", async ({ page }) => {
  await createLearningPartner("Bob");
  const alice = await createLearningPartner("Alice");
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", learningPartnerId: alice });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expect(editPartnerSelect(page)).toHaveText("Alice");
  // Under "Study Settings", after "New Card Limit" and before "Group".
  const studySettingsGroup = editDialog(page).getByRole("group", { name: "Study Settings", exact: true });
  const studyFields = studySettingsGroup.getByRole("spinbutton").or(studySettingsGroup.getByRole("combobox"));
  await expect(studyFields.nth(2)).toHaveAccessibleName("New Card Limit");
  await expect(studyFields.nth(3)).toHaveAccessibleName("Learning Partner");
  await expect(studyFields.nth(4)).toHaveAccessibleName("Group");
  await expect(studyFields.nth(5)).toHaveAccessibleName("AI Interaction Language");

  await editPartnerSelect(page).click();

  await expect(page.getByRole("option")).toHaveText(["None", "Bob", "Alice"]);
});

test("creates a source with a learning partner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await openSourcesPage(page);
  await addSourceButton(page).click();

  await expect(partnerSelect(page)).toHaveText("");

  await nameInput(page).fill("CKAD Prep");
  await jsonRadio(page).check();
  await simpleCheckbox(page).check();
  await chooseLevel(page, "A1 - Beginner");
  await chooseOption(page, partnerSelect(page), "Alice");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("ckad-prep")).toMatchObject({ id: "ckad-prep", learningPartnerId: alice });
});

test("a new source has no learning partner unless chosen", async ({ page }) => {
  await createLearningPartner("Alice");
  await openSourcesPage(page);

  await addSource(page, { name: "Magyar Talk", level: "A2 - Elementary" });

  await expect.poll(() => getSource("magyar-talk")).toMatchObject({ id: "magyar-talk", learningPartnerId: null });
});

test("saving other changes keeps the learning partner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", learningPartnerId: alice });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Goethe A1 Updated");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => getSource("goethe-a1"))
    .toMatchObject({ id: "goethe-a1", name: "Goethe A1 Updated", learningPartnerId: alice });
});

test("the Group choice offers None and every group by name", async ({ page }) => {
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSourceGroup({ id: "deutsch-aktuell", name: "deutsch aktuell" });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", groupId: "goethe" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expect(editGroupSelect(page)).toHaveText("Goethe");
  const studyChoices = editDialog(page)
    .getByRole("group", { name: "Study Settings", exact: true })
    .getByRole("combobox");
  await expect(studyChoices).toHaveCount(4);
  await expect(studyChoices.nth(1)).toHaveAccessibleName("Learning Partner");
  await expect(studyChoices.nth(2)).toHaveAccessibleName("Group");
  await expect(studyChoices.nth(3)).toHaveAccessibleName("AI Interaction Language");

  await editGroupSelect(page).click();

  await expect(page.getByRole("option")).toHaveText(["None", "deutsch aktuell", "Goethe", "Menschen"]);
});

test("the Group choice offers only None without groups", async ({ page }) => {
  await openSourcesPage(page);
  await addSourceButton(page).click();

  await expect(groupSelect(page)).toHaveText("");

  await groupSelect(page).click();

  await expect(page.getByRole("option")).toHaveText(["None"]);
});

test("assigns a source to a group", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await expect(editGroupSelect(page)).toHaveText("");
  await chooseOption(page, editGroupSelect(page), "Goethe");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", groupId: "goethe" });
});

test("removes a source from its group with None", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", groupId: "goethe" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await chooseOption(page, editGroupSelect(page), "None");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", groupId: null });
});

test("creates a source in a group", async ({ page }) => {
  await createSourceGroup({ id: "kubernetes", name: "Kubernetes" });
  await openSourcesPage(page);

  await fillInSource(page, { name: "CKAD Prep", level: "A1 - Beginner" });
  await chooseOption(page, groupSelect(page), "Kubernetes");
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("ckad-prep")).toMatchObject({ id: "ckad-prep", groupId: "kubernetes" });
});

test("a group named None can be chosen", async ({ page }) => {
  await createSourceGroup({ id: "none", name: "None" });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editGroupSelect(page).click();
  await expect(page.getByRole("option")).toHaveText(["None", "None"]);
  // The first one leaves the source without a group.
  await page.getByRole("option").last().click();
  await expect(editGroupSelect(page)).toHaveText("None");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", groupId: "none" });
});

test("a long group name fits the Edit Source dialog on a phone screen", async ({ page }) => {
  const name = "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz";
  await page.setViewportSize({ width: 390, height: 844 });
  await createSourceGroup({ id: "goethe-zertifikat", name });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", groupId: "goethe-zertifikat" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editGroupSelect(page).scrollIntoViewIfNeeded();

  await expect(editGroupSelect(page)).toHaveText(name);
  await expect(editGroupSelect(page)).toBeInViewport({ ratio: 1 });

  await editGroupSelect(page).click();

  await expect(page.getByRole("option").getByText(name, { exact: true })).toBeInViewport({ ratio: 1 });
});

test("a new source has no group unless chosen", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await openSourcesPage(page);

  await addSource(page, { name: "Magyar Talk", level: "A2 - Elementary" });

  await expect.poll(() => getSource("magyar-talk")).toMatchObject({ id: "magyar-talk", groupId: null });
});

test("saving other changes keeps the group and the cards", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "goethe",
  });
  await createVocabularyCard({ id: "lernen-tanulni", sourceId: "goethe-a1", word: "lernen" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Goethe A1 Updated");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => getSource("goethe-a1"))
    .toMatchObject({ id: "goethe-a1", name: "Goethe A1 Updated", groupId: "goethe" });
  expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);
});

test("a source is not changed when its chosen group was deleted in another tab", async ({ page, context }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);
  await openEdit(page, "Goethe A1");
  await chooseOption(page, editGroupSelect(page), "Goethe");

  const otherTab = await context.newPage();
  await otherTab.goto("/settings/source-groups");
  await otherTab.getByRole("button", { name: "Delete Goethe", exact: true }).click();
  await yesButton(otherTab).click();
  await expect(otherTab.getByText("No source groups yet", { exact: true })).toBeVisible();

  await editNameInput(page).fill("Goethe A1 Updated");
  await updateButton(page).click();

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Not found$/);
  expect(await getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", name: "Goethe A1", groupId: null });
});

const startImmediately = "Start studying immediately";
const previewInTable = "Preview new cards in a table";

for (const screen of [
  { width: 1280, height: 1000 },
  { width: 390, height: 844 },
]) {
  test(`adding a source offers the new card introduction: ${screen.width} by ${screen.height}`, async ({ page }) => {
    await page.setViewportSize(screen);
    await openSourcesPage(page);
    await addSourceButton(page).click();
    await jsonRadio(page).check();
    await introductionSelect(page).scrollIntoViewIfNeeded();

    await expect(introductionSelect(page)).toBeInViewport({ ratio: 1 });
    await expect(introductionSelect(page)).toHaveText(startImmediately);
    await expect(introductionSelect(page)).toHaveAccessibleDescription(
      "Choose how learners meet new cards before studying.",
    );
    await expect(
      studySettings(page).getByText("Choose how learners meet new cards before studying.", { exact: true }),
    ).toBeVisible();
    const studyFields = studySettings(page)
      .getByRole("combobox")
      .or(studySettings(page).getByRole("spinbutton"))
      .or(studySettings(page).getByRole("checkbox"));
    await expect(studyFields.first()).toHaveAccessibleName("New card introduction");

    await introductionSelect(page).click();

    await expect(page.getByRole("option")).toHaveText([startImmediately, previewInTable]);
    const preview = page.getByRole("option", { name: previewInTable, exact: true });
    await expect(preview).toBeInViewport({ ratio: 1 });

    await preview.click();

    await expect(introductionSelect(page)).toHaveText(previewInTable);
    await expectNoSidewaysScrolling(page);
  });

  test(`the preview can be turned off again: ${screen.width} by ${screen.height}`, async ({ page }) => {
    await page.setViewportSize(screen);
    await createSource({
      id: "introduction-settings",
      name: "Introduction settings",
      languageLevel: "A1",
      cardTypes: "VOCABULARY",
      newCardIntroduction: "TABLE",
    });
    await openSourcesPage(page);
    await openEdit(page, "Introduction settings");
    await editIntroductionSelect(page).scrollIntoViewIfNeeded();

    await expect(editIntroductionSelect(page)).toBeInViewport({ ratio: 1 });
    await expect(editIntroductionSelect(page)).toHaveText(previewInTable);

    await chooseOption(page, editIntroductionSelect(page), startImmediately);
    await updateButton(page).click();

    await expect(editDialog(page)).toHaveCount(0);
    // The dialog closes before the change is saved; reloading earlier could cancel it.
    await expect
      .poll(() => getSource("introduction-settings"))
      .toMatchObject({ id: "introduction-settings", newCardIntroduction: "DIRECT" });

    await page.reload();
    await openEdit(page, "Introduction settings");

    await expect(editIntroductionSelect(page)).toHaveText(startImmediately);
  });
}

test("the new card introduction is offered before a source type is chosen", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();

  await expect(introductionSelect(page)).toHaveText(startImmediately);
  await expect(jsonRadio(page)).not.toBeChecked();
});

test("the preview setting persists", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");

  await expect(editIntroductionSelect(page)).toHaveText(startImmediately);

  await chooseOption(page, editIntroductionSelect(page), previewInTable);
  await editNewCardLimitInput(page).fill("1");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  // The dialog closes before the change is saved; reloading earlier could cancel it.
  await expect
    .poll(() => getSource("goethe-a1"))
    .toMatchObject({ id: "goethe-a1", newCardIntroduction: "TABLE", newCardLimit: 1 });

  await page.reload();
  await openEdit(page, "Goethe A1");

  await expect(editIntroductionSelect(page)).toHaveText(previewInTable);
});

test("a book can preview its new cards", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await openSourcesPage(page);

  await openEdit(page, "Level Book");

  const studySettingsGroup = editDialog(page).getByRole("group", { name: "Study Settings", exact: true });
  const studyFields = studySettingsGroup.getByRole("combobox").or(studySettingsGroup.getByRole("spinbutton"));
  await expect(studyFields.first()).toHaveAccessibleName("New card introduction");
  await expect(editIntroductionSelect(page)).toHaveText(startImmediately);

  await chooseOption(page, editIntroductionSelect(page), previewInTable);
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  // The dialog closes before the change is saved; reloading earlier could cancel it.
  await expect.poll(() => getSource("level-book")).toMatchObject({ newCardIntroduction: "TABLE" });

  await page.reload();
  await openEdit(page, "Level Book");

  await expect(editIntroductionSelect(page)).toHaveText(previewInTable);
  await expect(editSourceTypeRadios(page)).toHaveAccessibleName("Ebook Dictionary");
  await expect(editSourceTypeRadios(page)).toBeChecked();
});

test("creates a source that previews its new cards", async ({ page }) => {
  await openSourcesPage(page);

  await addSourceButton(page).click();
  await nameInput(page).fill("Preview on creation");
  await jsonRadio(page).check();
  await cardTypeCheckbox(page, "Vocabulary").check();
  await chooseLevel(page, "A1 - Beginner");
  await chooseOption(page, introductionSelect(page), previewInTable);
  await createButton(page).click();

  await expect(dialog(page)).toHaveCount(0);

  await page.reload();
  await openEdit(page, "Preview on creation");

  await expect(editIntroductionSelect(page)).toHaveText(previewInTable);
});

test("saving other changes keeps the introduction", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", newCardIntroduction: "TABLE" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await editNameInput(page).fill("Goethe A1 Updated");
  await updateButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  await expect
    .poll(() => getSource("goethe-a1"))
    .toMatchObject({ id: "goethe-a1", name: "Goethe A1 Updated", newCardIntroduction: "TABLE" });
});

test("cancelling keeps the introduction", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", newCardIntroduction: "DIRECT" });
  await openSourcesPage(page);

  await openEdit(page, "Goethe A1");
  await chooseOption(page, editIntroductionSelect(page), previewInTable);
  await editCancelButton(page).click();

  await expect(editDialog(page)).toHaveCount(0);
  expect(await getSource("goethe-a1")).toMatchObject({ id: "goethe-a1", newCardIntroduction: "DIRECT" });
});
