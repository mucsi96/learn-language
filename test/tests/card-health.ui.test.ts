import type { Page } from "@playwright/test";
import { tableData } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const cardRow = (page: Page, id: string) => cardsTable(page).getByRole("row").filter({ hasText: id });
const rowCheckbox = (page: Page, id: string) =>
  cardRow(page, id).getByRole("checkbox", { name: "Select card", exact: true });
const selectedCheckboxes = (page: Page) =>
  cardsTable(page).getByRole("checkbox", { name: "Select card", exact: true, checked: true });
const selectAll = (page: Page, count: number) =>
  cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true });
const filters = (page: Page) => page.getByRole("group", { name: "Card filters", exact: true });
const readinessFilter = (page: Page) =>
  filters(page).getByRole("combobox", { name: "Filter by readiness", exact: true });
const action = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });

const headers = ["ID", "Readiness", "State", "Stability", "Reps", "Lapses", "Streak", "Last review", "Score"];
const minute = 60 * 1000;
const day = 24 * 60 * minute;

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };

/** What the learner knows about "aber": a complete vocabulary card, since a conjunction needs no gender. */
const aber = {
  word: "aber",
  wordType: "CONJUNCTION",
  hungarian: "de",
  english: "but",
  swissGerman: "aber",
} as const;

/** What the learner knows about "Haus", except for its gender. */
const hausWithoutGender = {
  word: "Haus",
  wordType: "NOUN",
  hungarian: "ház",
  english: "house",
  swissGerman: "Huus",
} as const;

/** What the learner knows about "spielen": a complete vocabulary card, since a verb needs no gender. */
const spielen = {
  word: "spielen",
  wordType: "VERB",
  hungarian: "játszani",
  english: "to play",
  swissGerman: "spile",
} as const;

/** Adds Goethe A1 with the vocabulary cards, by default ready, due a minute apart in the given order. */
async function createGoetheA1(...cards: Parameters<typeof createVocabularyCard>[0][]): Promise<void> {
  const start = Date.now() - day;
  await createSource(goetheA1);
  for (const [i, card] of cards.entries()) {
    await createVocabularyCard({ due: new Date(start + i * minute), ...card });
  }
}

/** Opens the unhealthy view of Goethe A1's Cards page by its address. */
async function openUnhealthyView(page: Page): Promise<void> {
  await page.goto("/sources/goethe-a1/cards?health=unhealthy");
}

/** The identifiers in the table's rows, from top to bottom. */
async function rowIds(page: Page): Promise<string[]> {
  return (await tableData(cardsTable(page))).map((row) => row.ID);
}

/** The identifier and readiness in each of the table's rows, from top to bottom. */
async function rowReadiness(page: Page): Promise<string[][]> {
  return (await tableData(cardsTable(page))).map((row) => [row.ID, row.Readiness]);
}

/** Waits for the table's headers, then checks that it has no rows. */
async function expectEmptyTable(page: Page): Promise<void> {
  // The selection column's header holds only its checkbox.
  await expect(cardsTable(page).getByRole("columnheader")).toHaveText(["", ...headers]);
  await expect.poll(() => rowIds(page)).toEqual([]);
}

/** Switches each of the options of the "Readiness" filter on or off, then closes its list. */
async function chooseReadiness(page: Page, ...options: string[]): Promise<void> {
  await readinessFilter(page).click();
  for (const option of options) {
    await page.getByRole("option", { name: option, exact: true }).click();
  }
  await closeReadinessFilter(page);
}

/** Checks that no option of the "Readiness" filter is chosen. */
async function expectNoReadinessChosen(page: Page): Promise<void> {
  await readinessFilter(page).click();
  await expect(page.getByRole("option")).toHaveText(["DRAFT", "READY", "IN REVIEW", "REVIEWED", "KNOWN"]);
  await expect(page.getByRole("option", { selected: true })).toHaveCount(0);
  await closeReadinessFilter(page);
}

/** The rest of the page is hidden from assistive technology until the list is closed. */
async function closeReadinessFilter(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
}

/** Answers the open confirmation with "Yes". */
async function confirm(page: Page): Promise<void> {
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
}

test("the unhealthy view lists only the source's incomplete cards", async ({ page }) => {
  await createGoetheA1({ id: "aber-de", ...aber }, { id: "haus-luecke", ...hausWithoutGender });
  await createSource({ ...goetheA1, id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createVocabularyCard({
    id: "baum-luecke",
    sourceId: "goethe-a2",
    word: "Baum",
    wordType: "NOUN",
    gender: "MASCULINE",
  });

  await openUnhealthyView(page);

  await expect(page).toHaveTitle("Cards | Learn language");
  await expect.poll(() => rowIds(page)).toEqual(["haus-luecke"]);

  await page.reload();

  await expect.poll(() => rowIds(page)).toEqual(["haus-luecke"]);
});

test("does not list a complete vocabulary card", async ({ page }) => {
  await createGoetheA1({ id: "healthy-card", sourcePageNumber: 9, ...aber });

  await openUnhealthyView(page);

  await expectEmptyTable(page);
  await expect(selectAll(page, 0)).not.toBeChecked();
});

test("leaves out drafts and cards in review", async ({ page }) => {
  await createGoetheA1(
    { id: "entwurf", readiness: "DRAFT", word: "Entwurf", wordType: "NOUN", gender: "MASCULINE", english: "draft" },
    { id: "hund", readiness: "READY", word: "Hund", wordType: "NOUN", gender: "MASCULINE", english: "dog" },
    { id: "katze", readiness: "IN_REVIEW", word: "Katze", wordType: "NOUN", gender: "FEMININE", english: "cat" },
    { id: "maus", readiness: "REVIEWED", word: "Maus", wordType: "NOUN", gender: "FEMININE", english: "mouse" },
    { id: "vogel", readiness: "KNOWN", word: "Vogel", wordType: "NOUN", gender: "MASCULINE", english: "bird" },
  );

  await openUnhealthyView(page);

  await expect
    .poll(() => rowReadiness(page))
    .toEqual([
      ["hund", "READY"],
      ["maus", "REVIEWED"],
      ["vogel", "KNOWN"],
    ]);
});

test("takes empty and blank translations as missing", async ({ page }) => {
  await createGoetheA1(
    { id: "hu-keine", ...aber, hungarian: undefined },
    { id: "hu-leer", ...aber, hungarian: "" },
    { id: "hu-blank", ...aber, hungarian: "   " },
  );

  await openUnhealthyView(page);

  await expect.poll(() => rowIds(page)).toEqual(["hu-keine", "hu-leer", "hu-blank"]);
});

test("does not list a card that misses only extras", async ({ page }) => {
  await createGoetheA1({ id: "beispiel-karte", ...spielen, examples: [{ german: "Wir spielen Karten." }] });

  await openUnhealthyView(page);

  await expectEmptyTable(page);
});

test("lists a vocabulary card without a Hungarian translation", async ({ page }) => {
  await createGoetheA1({ id: "missing-hu", sourcePageNumber: 9, ...aber, hungarian: undefined });

  await openUnhealthyView(page);

  await expect.poll(() => rowIds(page)).toEqual(["missing-hu"]);
});

test("lists vocabulary cards without an English or Swiss German translation", async ({ page }) => {
  await createGoetheA1(
    { id: "missing-en", ...aber, english: undefined },
    { id: "missing-ch", ...aber, swissGerman: undefined },
  );

  await openUnhealthyView(page);

  await expect.poll(() => rowIds(page)).toEqual(["missing-en", "missing-ch"]);
});

test("lists a noun without a gender", async ({ page }) => {
  await createGoetheA1({ id: "missing-gender", sourcePageNumber: 9, ...hausWithoutGender });

  await openUnhealthyView(page);

  await expect.poll(() => rowIds(page)).toEqual(["missing-gender"]);
});

test("lists a vocabulary card without a word type", async ({ page }) => {
  await createGoetheA1({
    id: "missing-type",
    sourcePageNumber: 9,
    ...hausWithoutGender,
    wordType: undefined,
    gender: "NEUTER",
  });

  await openUnhealthyView(page);

  await expect.poll(() => rowIds(page)).toEqual(["missing-type"]);
});

test("does not list a verb without a gender", async ({ page }) => {
  await createGoetheA1({ id: "verb-no-gender", sourcePageNumber: 9, ...spielen });

  await openUnhealthyView(page);

  await expectEmptyTable(page);
});

test("filters and sorting work within the unhealthy cards", async ({ page }) => {
  await createGoetheA1(
    { id: "haus-1", ...hausWithoutGender, reps: 2 },
    { id: "haus-2", ...hausWithoutGender, readiness: "KNOWN", reps: 5 },
    {
      id: "baum-1",
      word: "Baum",
      wordType: "NOUN",
      hungarian: "fa",
      english: "tree",
      swissGerman: "Baum",
      reps: 9,
    },
    { id: "haus-3", ...hausWithoutGender, gender: "NEUTER" },
    { id: "haus-4", ...hausWithoutGender, readiness: "DRAFT" },
  );

  await openUnhealthyView(page);

  await expectNoReadinessChosen(page);
  await expect.poll(() => rowIds(page)).toEqual(["haus-1", "haus-2", "baum-1"]);

  await filters(page).getByRole("textbox", { name: "Filter by ID", exact: true }).fill("haus");
  const reps = cardsTable(page).getByRole("columnheader", { name: "Reps", exact: true }).getByRole("button");
  await reps.click();
  await reps.click();

  await expect.poll(() => rowIds(page)).toEqual(["haus-2", "haus-1"]);

  await chooseReadiness(page, "KNOWN");

  await expect.poll(() => rowIds(page)).toEqual(["haus-2"]);

  // Switches "KNOWN" off again, so only "DRAFT" is chosen.
  await chooseReadiness(page, "KNOWN", "DRAFT");

  await expectEmptyTable(page);
});

test("known cards stay in the unhealthy view, drafts and deleted cards leave it", async ({ page }) => {
  await createGoetheA1(
    { id: "hund", word: "Hund", wordType: "NOUN", hungarian: "kutya", english: "dog", swissGerman: "Hund" },
    { id: "katze", word: "Katze", wordType: "NOUN", hungarian: "macska", english: "cat", swissGerman: "Chatz" },
    {
      id: "maus",
      word: "Maus",
      wordType: "NOUN",
      gender: "FEMININE",
      hungarian: "egér",
      english: "mouse",
      swissGerman: "Muus",
    },
  );
  await openUnhealthyView(page);

  await selectAll(page, 2).click();
  await action(page, "Mark 2 as known").click();

  await expect(notification(page, "2 card(s) marked as known")).toBeVisible();
  await expect
    .poll(() => rowReadiness(page))
    .toEqual([
      ["hund", "KNOWN"],
      ["katze", "KNOWN"],
    ]);
  await expect(selectedCheckboxes(page)).toHaveCount(0);

  await rowCheckbox(page, "hund").click();
  await action(page, "Move 1 to draft").click();
  await confirm(page);

  await expect(notification(page, "1 card(s) moved to draft")).toBeVisible();
  await expect.poll(() => rowIds(page)).toEqual(["katze"]);

  await rowCheckbox(page, "katze").click();
  await action(page, "Delete 1").click();
  await confirm(page);

  await expect(notification(page, "1 card(s) deleted")).toBeVisible();
  await expectEmptyTable(page);
  await expect(page).toHaveURL("/sources/goethe-a1/cards?health=unhealthy");
});
