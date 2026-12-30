// What the learner does on a page decides about the next lookup of an e-reader.
import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { aiRequests, answerDrafts, findNoSpeakers, refuseWork } from "../ai.ts";
import { tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardIds,
  createApiToken,
  createBookSource,
  createSource,
  enableModels,
  getCard,
  getSource,
  sourceIds,
} from "../db.ts";
import { answerLookup, lookUp, type LookupFields } from "../ebook-dictionary.ts";
import { expect, test } from "../fixtures.ts";
import { billingAlert, billingAlertHeadings, billingRefusals } from "../provider-billing.ts";

test("refuses a dictionary token as soon as it is deleted", async ({ page }) => {
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true }]);
  await answerLookup({
    baseForm: "abfahren",
    translation: "elindulni, elhagyni",
    example: "Wir fahren ab.",
    exampleTranslation: "Elindulunk.",
    forms: ["fährt ab", "fuhr ab", "ist abgefahren"],
  });
  await page.goto("/settings/api-tokens");
  await page.getByRole("textbox", { name: "Token name", exact: true }).fill("Token To Delete");
  await page.getByRole("combobox", { name: "Purpose", exact: true }).click();
  await page.getByRole("option", { name: "Dictionary (e-book reader)", exact: true }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Generate token", exact: true }).click();
  const lookup = {
    token: await readFile(await (await downloading).path(), "utf8"),
    bookTitle: "Goethe A1",
    targetLanguage: "hu",
    sentence: "Wir fahren um zwölf Uhr ab.",
    highlightedWord: "fahren",
  };
  const tokens = page.getByRole("list", { name: "API tokens", exact: true });
  await expect(tokens).toBeVisible();

  expect((await lookUp(lookup)).status).toBe(200);

  await page.getByRole("button", { name: "Delete Token To Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(tokens).toHaveCount(0);

  expect((await lookUp(lookup)).status).toBe(401);
});

test("a lookup refused for billing reasons raises the alert", async ({ page }) => {
  const token = "dictionary-token-of-the-kindle";
  await createApiToken({ name: "Kindle", scope: "DICTIONARY", token });
  await enableModels([{ model: "gpt-5.5", task: "TRANSLATION", primary: true }]);
  await refuseWork("gpt-5.5", billingRefusals.OpenAI.insufficient_quota);

  const response = await lookUp({
    token,
    bookTitle: "Level Book",
    targetLanguage: "hu",
    sentence: "Wir sehen ein Haus.",
    highlightedWord: "Haus",
  });
  expect(response.status).toBe(503);

  await page.goto("/");
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(1);
});

test("a source without a level refuses lookups until it has one", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: null });
  const token = "dictionary-token-of-the-kindle";
  await createApiToken({ name: "Missing level", scope: "DICTIONARY", token });
  await enableModels([{ model: "gpt-5.5", task: "TRANSLATION", primary: true }]);
  await answerLookup({
    baseForm: "abfahren",
    translation: "elindulni, elhagyni",
    example: "Wir fahren ab.",
    exampleTranslation: "Elindulunk.",
    forms: ["fährt ab", "fuhr ab", "ist abgefahren"],
  });
  const lookup = {
    token,
    bookTitle: "Goethe A1",
    targetLanguage: "hu",
    sentence: "Wir fahren um zwölf Uhr ab.",
    highlightedWord: "fahren",
  };

  const refused = await lookUp(lookup);
  expect(refused.status).toBe(400);
  expect(await refused.json()).toEqual({
    error: "Select a language level in the source settings before looking up words",
  });
  expect(await aiRequests()).toEqual([]);
  expect(await getSource("goethe-a1")).toMatchObject({ languageLevel: null });

  await page.goto("/sources");
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  const level = dialog.getByRole("combobox", { name: "Language Level", exact: true });
  const update = dialog.getByRole("button", { name: "Update", exact: true });
  await expect(level).toHaveText("Select a level");
  await expect(update).toBeDisabled();
  await level.click();
  await page.getByRole("option", { name: "A1 - Beginner", exact: true }).click();
  await expect(level).toHaveText("A1 - Beginner");
  await update.click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.languageLevel).toBe("A1");

  const explained = await lookUp(lookup);
  expect(explained.status).toBe(200);
  expect(await explained.text()).toBe(
    "\uFFF1\uFFF2elindulni, elhagyni\uFFF3\n\nWir fahren ab.\nElindulunk.\n\nfährt ab, fuhr ab, ist abgefahren",
  );
  expect(await aiRequests()).toEqual([
    {
      path: "/openai/v1/responses",
      body: expect.objectContaining({ input: expect.stringContaining("CEFR level A1") }),
    },
  ]);
});

const dictionaryToken = "dictionary-token-of-the-kindle";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources", exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });
const editDialog = (page: Page) => page.getByRole("dialog", { name: "Edit Source", exact: true });
const levelSelect = (page: Page) => editDialog(page).getByRole("combobox", { name: "Language Level", exact: true });
const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });

/** Adds the dictionary token `name` and makes `model` the only enabled and primary model of these tasks. */
async function arrangeReader(name: string, model = "gpt-5.5", tasks = ["TRANSLATION"]): Promise<void> {
  await createApiToken({ name, scope: "DICTIONARY", token: dictionaryToken });
  await enableModels(tasks.map((task) => ({ model, task, primary: true })));
}

/** Looks up a word in "Level Book" into Hungarian, unless told otherwise. The text the reader gets. */
async function explain(fields: LookupFields): Promise<string> {
  const response = await lookUp({
    token: dictionaryToken,
    bookTitle: "Level Book",
    targetLanguage: "hu",
    ...fields,
  });
  expect(response.status).toBe(200);
  return response.text();
}

const haus = { highlightedWord: "Haus", sentence: "Wir sehen ein Haus." };

const answerHaus = () =>
  answerLookup({
    baseForm: "das Haus",
    translation: "a ház",
    example: "Das Haus ist klein.",
    exampleTranslation: "A ház kicsi.",
    forms: ["die Häuser"],
  });

/** Adds the source "Level Book" as a lookup does, holding only the draft haus-haz. */
async function createLevelBookWithHaus(): Promise<void> {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await createVocabularyCard({
    id: "haus-haz",
    sourceId: "level-book",
    readiness: "DRAFT",
    word: "das Haus",
    hungarian: "a ház",
  });
}

/** Chooses `action` for "Level Book" on the Sources page. */
async function chooseAction(page: Page, action: string): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Actions for Level Book", exact: true }).click();
  await page.getByRole("menuitem", { name: action, exact: true }).click();
}

/** Saves the open Edit Source dialog. */
async function update(page: Page): Promise<void> {
  await editDialog(page).getByRole("button", { name: "Update", exact: true }).click();
  await expect(editDialog(page)).toHaveCount(0);
}

test("the first lookup adds the book's source with a draft", async ({ page }) => {
  await arrangeReader("Configurable level");
  await answerHaus();

  expect(await explain(haus)).toBe(
    "\uFFF1\uFFF2a ház\uFFF3\n\nDas Haus ist klein.\nA ház kicsi.\n\ndie Häuser",
  );

  expect(await getSource("level-book")).toMatchObject({
    name: "Level Book",
    sourceType: "EBOOK_DICTIONARY",
    cardTypes: "VOCABULARY",
    languageLevel: "A2",
  });
  await page.goto("/sources");
  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Level", "Cards", "Attention"]))
    .toEqual([{ Name: "Level Book", Level: "A2", Cards: "0", Attention: "1 draft" }]);
});

test("a looked-up word is a draft on the Cards page", async ({ page }) => {
  await arrangeReader("Test Token", "gemini-3.1-pro-preview");
  await answerLookup({
    baseForm: "abfahren",
    translation: "elindulni, elhagyni",
    example: "Wir fahren ab.",
    exampleTranslation: "Elindulunk.",
    forms: ["fährt ab", "fuhr ab", "ist abgefahren"],
  });
  const before = Date.now();

  await explain({
    bookTitle: "Mein erstes Buch",
    author: "Test Author",
    highlightedWord: "fahren",
    sentence: "Wir fahren um zwölf Uhr ab.",
  });
  await page.goto("/sources/mein-erstes-buch/cards?readiness=draft");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness", "State", "Reps"]))
    .toEqual([{ ID: "abfahren-elindulni", Readiness: "DRAFT", State: "NEW", Reps: "0" }]);
  const card = await getCard("abfahren-elindulni");
  expect(card?.type).toBe("VOCABULARY");
  expect(card?.data).toEqual({
    word: "abfahren",
    translation: { hu: "elindulni, elhagyni" },
    forms: ["fährt ab", "fuhr ab", "ist abgefahren"],
    examples: [{ de: "Wir fahren ab.", translation: {} }],
  });
  // Due at once. The pod's clock is the test's, as it runs on the same machine.
  expect(card?.due.getTime()).toBeGreaterThanOrEqual(before);
  expect(card?.due.getTime()).toBeLessThanOrEqual(Date.now());
});

test("the learner sets the level of a book", async ({ page }) => {
  await arrangeReader("Configurable level");
  await answerHaus();
  await explain(haus);

  await chooseAction(page, "Edit");
  await expect(levelSelect(page)).toHaveText("A2 - Elementary");
  await levelSelect(page).click();
  await page.getByRole("option", { name: "B1 - Intermediate", exact: true }).click();
  await update(page);

  await answerLookup({
    baseForm: "die Bank",
    translation: "a pad",
    example: "Nach dem Spaziergang ruhe ich mich auf einer Bank aus.",
    exampleTranslation: "A séta után megpihenek egy padon.",
    forms: ["die Bänke"],
  });
  const text = await explain({
    highlightedWord: "Bank",
    sentence: "Nach dem langen Spaziergang setzt sie sich auf eine Bank im Park.",
  });

  expect(text).toContain("Nach dem Spaziergang ruhe ich mich auf einer Bank aus.");
  expect((await aiRequests()).map(({ body }) => body.input)).toEqual([
    expect.stringContaining("CEFR level A2"),
    expect.stringContaining("CEFR level B1"),
  ]);
  expect(await getSource("level-book")).toMatchObject({ languageLevel: "B1" });
  expect(await cardIds("level-book")).toEqual(["bank-pad", "haus-haz"]);
  for (const id of ["bank-pad", "haus-haz"]) {
    expect(await getCard(id)).toMatchObject({ readiness: "DRAFT" });
  }
});

test("a renamed source stays the book's source", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await arrangeReader("Kindle");
  await answerLookup({
    baseForm: "die Bank",
    translation: "a pad",
    example: "Die Bank ist frei.",
    exampleTranslation: "A pad szabad.",
    forms: ["die Bänke"],
  });

  await chooseAction(page, "Edit");
  const name = editDialog(page).getByRole("textbox", { name: "Name", exact: true });
  await expect(name).toHaveValue("Level Book");
  await name.fill("Mein Roman");
  await update(page);
  await explain({ highlightedWord: "Bank", sentence: "Er sitzt auf der Bank." });

  expect(await sourceIds()).toEqual(["level-book"]);
  expect(await getSource("level-book")).toMatchObject({ name: "Mein Roman" });
  expect(await cardIds("level-book")).toEqual(["bank-pad"]);
  expect(await getCard("bank-pad")).toMatchObject({ readiness: "DRAFT", data: { word: "die Bank" } });
});

test("a lookup adds a deleted source again", async ({ page }) => {
  await createLevelBookWithHaus();
  await arrangeReader("Kindle");
  await answerHaus();
  await chooseAction(page, "Edit");
  await levelSelect(page).click();
  await page.getByRole("option", { name: "B1 - Intermediate", exact: true }).click();
  await update(page);
  expect(await getSource("level-book")).toMatchObject({ languageLevel: "B1" });

  await chooseAction(page, "Delete");
  await confirmation(page).getByRole("button", { name: "Yes", exact: true }).click();
  await expect(confirmation(page)).toHaveCount(0);
  await expect.poll(sourceIds).toEqual([]);
  await explain(haus);

  expect(await getSource("level-book")).toMatchObject({ name: "Level Book", languageLevel: "A2" });
  expect(await cardIds("level-book")).toEqual(["haus-haz"]);
  expect(await getCard("haus-haz")).toMatchObject({ readiness: "DRAFT" });
});

test("a word whose card was deleted gets a new one", async ({ page }) => {
  await createLevelBookWithHaus();
  await arrangeReader("Kindle");
  await answerHaus();

  await page.goto("/sources/level-book/cards?readiness=draft");
  await cardsTable(page).getByRole("checkbox", { name: "Select all 1 cards", exact: true }).click();
  await page.getByRole("button", { name: "Delete 1", exact: true }).click();
  await confirmation(page).getByRole("button", { name: "Yes", exact: true }).click();
  await expect(notification(page, "1 card(s) deleted")).toBeVisible();
  expect(await cardIds("level-book")).toEqual([]);
  await explain(haus);

  expect(await cardIds("level-book")).toEqual(["haus-haz"]);
  expect(await getCard("haus-haz")).toMatchObject({
    readiness: "DRAFT",
    data: { word: "das Haus", examples: [{ de: "Das Haus ist klein." }] },
  });
});

test("completes two looked-up words", async ({ page }) => {
  await arrangeReader("Test Token", "gemini-3.1-pro-preview", ["TRANSLATION", "CLASSIFICATION"]);
  await findNoSpeakers();
  await answerDrafts({
    wordType: { "der Hund": "NOUN", "die Katze": "NOUN" },
    gender: { "der Hund": "MASCULINE", "die Katze": "FEMININE" },
    hungarian: {
      "Der Hund rennt im Park.": "A kutya a parkban szalad.",
      "Die Katze liegt im Bett.": "A macska az ágyban fekszik.",
    },
    swissGerman: {
      "der Hund": "de Hund",
      "Der Hund rennt im Park.": "De Hund rännt im Park.",
      "die Katze": "d Chatz",
      "Die Katze liegt im Bett.": "D Chatz liit im Bett.",
    },
    english: {
      "der Hund": "the dog",
      "Der Hund rennt im Park.": "The dog runs in the park.",
      "die Katze": "the cat",
      "Die Katze liegt im Bett.": "The cat lies in bed.",
    },
  });
  const testBuch = { bookTitle: "Test Buch", author: "Test Author" };
  const selectAll = (count: number) =>
    cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true });

  await answerLookup({
    baseForm: "der Hund",
    translation: "kutya",
    example: "Der Hund rennt im Park.",
    exampleTranslation: "A kutya a parkban szalad.",
    forms: ["die Hunde"],
  });
  await explain({ ...testBuch, highlightedWord: "Hund", sentence: "Der Hund läuft schnell." });
  await page.goto("/sources/test-buch/cards?readiness=draft");
  await expect(selectAll(1)).toBeVisible();

  await answerLookup({
    baseForm: "die Katze",
    translation: "macska",
    example: "Die Katze liegt im Bett.",
    exampleTranslation: "A macska az ágyban fekszik.",
    forms: ["die Katzen"],
  });
  await explain({ ...testBuch, highlightedWord: "Katze", sentence: "Die Katze schläft gern." });
  await page.reload();
  await selectAll(2).click();
  const complete = page.getByRole("button", { name: "Complete draft cards", exact: true });
  await expect(complete).toHaveText("Complete 2 cards");
  await complete.click();

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  expect(await cardIds("test-buch")).toEqual(["hund-kutya", "katze-macska"]);
  expect(await getCard("hund-kutya")).toMatchObject({
    readiness: "IN_REVIEW",
    data: {
      word: "der Hund",
      wordType: "NOUN",
      gender: "MASCULINE",
      forms: ["die Hunde"],
      translation: { hu: "kutya", en: "the dog", ch: "de Hund" },
      examples: [
        {
          de: "Der Hund rennt im Park.",
          translation: {
            hu: "A kutya a parkban szalad.",
            en: "The dog runs in the park.",
            ch: "De Hund rännt im Park.",
          },
        },
      ],
    },
  });
  expect(await getCard("katze-macska")).toMatchObject({
    readiness: "IN_REVIEW",
    data: {
      word: "die Katze",
      wordType: "NOUN",
      gender: "FEMININE",
      forms: ["die Katzen"],
      translation: { hu: "macska", en: "the cat", ch: "d Chatz" },
      examples: [
        {
          de: "Die Katze liegt im Bett.",
          translation: {
            hu: "A macska az ágyban fekszik.",
            en: "The cat lies in bed.",
            ch: "D Chatz liit im Bett.",
          },
        },
      ],
    },
  });
});
