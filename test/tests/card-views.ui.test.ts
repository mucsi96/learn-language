import type { Page } from "@playwright/test";
import { expectNoOutdatedList, goWithinApp, holdBackCards, tableData } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource, getCard } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const cardRow = (page: Page, id: string) => cardsTable(page).getByRole("row").filter({ hasText: id });
const rowCheckbox = (page: Page, id: string) =>
  cardRow(page, id).getByRole("checkbox", { name: "Select card", exact: true });
const selectAll = (page: Page, count: number) =>
  cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true });
const filters = (page: Page) => page.getByRole("group", { name: "Card filters", exact: true });
const idFilter = (page: Page) => filters(page).getByRole("textbox", { name: "Filter by ID", exact: true });
const readinessFilter = (page: Page) =>
  filters(page).getByRole("combobox", { name: "Filter by readiness", exact: true });
const action = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });

const headers = ["ID", "Readiness", "State", "Stability", "Reps", "Lapses", "Streak", "Last review", "Score"];
const minute = 60 * 1000;
const day = 24 * 60 * minute;

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const flaggedView = "/sources/goethe-a1/cards?flag=flagged";
const suggestedKnownView = "/sources/goethe-a1/cards?suggestion=known";

/** The learning progress of a card the learner has long mastered. */
const mastered = { state: "REVIEW", stability: 50, reps: 8, lapses: 0 };

/** What the learner knows about "Hund". */
const hund = {
  word: "Hund",
  wordType: "NOUN",
  gender: "MASCULINE",
  hungarian: "kutya",
  english: "dog",
  swissGerman: "Hund",
} as const;

/** What the learner knows about "Katze". */
const katze = {
  word: "Katze",
  wordType: "NOUN",
  gender: "FEMININE",
  hungarian: "macska",
  english: "cat",
  swissGerman: "Chatz",
} as const;

/** Adds Goethe A1 with simple cards, by default ready and new, due a minute apart in the given order. */
async function createGoetheA1(
  ...cards: ({ id: string } & Partial<Parameters<typeof createCard>[0]>)[]
): Promise<void> {
  const start = Date.now() - day;
  await createSource(goetheA1);
  for (const [i, card] of cards.entries()) {
    await createCard({
      sourceId: "goethe-a1",
      readiness: "READY",
      frontText: "Q",
      backText: "A",
      due: new Date(start + i * minute),
      ...card,
    });
  }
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

/** Chooses one more readiness in the "Readiness" filter. */
async function chooseReadiness(page: Page, readiness: string): Promise<void> {
  await readinessFilter(page).click();
  await page.getByRole("option", { name: readiness, exact: true }).click();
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

test("the draft view leaves out a ready vocabulary card", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "draft-card",
    readiness: "DRAFT",
    sourcePageNumber: 9,
    word: "Haus",
    wordType: "NOUN",
    english: "house",
  });
  await createVocabularyCard({ id: "ready-card", sourcePageNumber: 9, ...katze });

  await page.goto("/sources/goethe-a1/cards?readiness=draft");

  await expect.poll(() => rowReadiness(page)).toEqual([["draft-card", "DRAFT"]]);
});

test("the flagged view survives a reload", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "flagged-reload", sourcePageNumber: 9, ...hund, flagged: true });
  await createVocabularyCard({ id: "katze-macska", ...katze });
  await page.goto(flaggedView);
  await expect.poll(() => rowIds(page)).toEqual(["flagged-reload"]);

  await page.reload();

  await expect(page).toHaveURL(flaggedView);
  await expect.poll(() => rowIds(page)).toEqual(["flagged-reload"]);
});

test("the flagged view shows only flagged cards", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "flagged-card", sourcePageNumber: 9, ...hund, flagged: true });
  await createVocabularyCard({ id: "normal-card", sourcePageNumber: 9, ...katze });

  await page.goto(flaggedView);

  await expect.poll(() => rowIds(page)).toEqual(["flagged-card"]);
});

test("the flagged view lists the source's flagged cards of every readiness", async ({ page }) => {
  await createGoetheA1(
    { id: "entwurf", readiness: "DRAFT", flagged: true },
    { id: "hund", readiness: "READY", flagged: true },
    { id: "katze", readiness: "IN_REVIEW", flagged: true },
    { id: "maus", readiness: "REVIEWED", flagged: true },
    { id: "vogel", readiness: "KNOWN", flagged: true },
  );
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createCard({
    id: "baum",
    sourceId: "goethe-a2",
    readiness: "READY",
    frontText: "Q",
    backText: "A",
    flagged: true,
  });

  await page.goto(flaggedView);

  await expectNoReadinessChosen(page);
  await expect.poll(() => rowIds(page)).toEqual(["entwurf", "hund", "katze", "maus", "vogel"]);
});

test("the flagged view without flagged cards is an empty table", async ({ page }) => {
  await createGoetheA1({ id: "hund" });

  await page.goto(flaggedView);

  await expectEmptyTable(page);
  await expect(selectAll(page, 0)).not.toBeChecked();
});

test("a card without its flag leaves the flagged view", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "hund-kutya", ...hund, flagged: true });
  await page.goto(flaggedView);
  await cardRow(page, "hund-kutya").getByRole("cell", { name: "READY", exact: true }).click();
  await expect(page).toHaveTitle("Edit Card | Learn language");

  await action(page, "Remove flag").click();
  await expect(notification(page, "Flag removed successfully")).toBeVisible();
  await page.goBack();

  await expect(page).toHaveURL(flaggedView);
  await expectEmptyTable(page);
});

test("a card flagged while studying is in the flagged view", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "hund-kutya", ...hund });
  await page.goto(flaggedView);
  await expectEmptyTable(page);
  await goWithinApp(page, "/sources/goethe-a1/study");
  await action(page, "Start study session").click();
  await page.getByRole("heading", { name: "kutya", exact: true }).click();

  await action(page, "Card actions").click();
  await page.getByRole("menuitem", { name: "Flag Card", exact: true }).click();
  await expect.poll(async () => (await getCard("hund-kutya"))?.flagged).toBe(true);
  // The menu offers this once the page knows that the card is flagged.
  await action(page, "Card actions").click();
  await expect(page.getByRole("menuitem", { name: "Remove Flag", exact: true })).toBeVisible();
  const answer = await holdBackCards(page);
  await goWithinApp(page, flaggedView);

  await expectNoOutdatedList(page);

  answer();

  await expect.poll(() => rowIds(page)).toEqual(["hund-kutya"]);
});

test("known and draft cards stay in the flagged view", async ({ page }) => {
  await createGoetheA1({ id: "hund", flagged: true }, { id: "katze", flagged: true });
  await page.goto(flaggedView);

  await rowCheckbox(page, "hund").click();
  await action(page, "Mark 1 as known").click();

  await expect(notification(page, "1 card(s) marked as known")).toBeVisible();
  await expect
    .poll(() => rowReadiness(page))
    .toEqual([
      ["hund", "KNOWN"],
      ["katze", "READY"],
    ]);

  await rowCheckbox(page, "katze").click();
  await action(page, "Move 1 to draft").click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();

  await expect(notification(page, "1 card(s) moved to draft")).toBeVisible();
  await expect
    .poll(() => rowReadiness(page))
    .toEqual([
      ["hund", "KNOWN"],
      ["katze", "DRAFT"],
    ]);
  await expect(page).toHaveURL(flaggedView);
});

test("filters and sorting work within the flagged cards", async ({ page }) => {
  await createGoetheA1(
    { id: "haus-1", flagged: true, reps: 2 },
    { id: "haus-2", readiness: "KNOWN", flagged: true, reps: 5 },
    { id: "baum-1", flagged: true, reps: 9 },
    { id: "haus-3", reps: 7 },
  );
  await page.goto(flaggedView);

  await idFilter(page).fill("haus");
  const reps = cardsTable(page).getByRole("columnheader", { name: "Reps", exact: true }).getByRole("button");
  await reps.click();
  await reps.click();

  await expect.poll(() => rowIds(page)).toEqual(["haus-2", "haus-1"]);
  await expect(selectAll(page, 2)).toBeVisible();

  await chooseReadiness(page, "READY");

  await expect.poll(() => rowIds(page)).toEqual(["haus-1"]);
});

test("the suggested known view survives a reload", async ({ page }) => {
  await createGoetheA1({ id: "hund", ...mastered }, { id: "katze" });
  await page.goto(suggestedKnownView);
  await expect.poll(() => rowIds(page)).toEqual(["hund"]);

  await page.reload();

  await expect(page).toHaveURL(suggestedKnownView);
  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
});

test("the suggested known view shows only cards meeting the criteria", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "suggested-known-card", sourcePageNumber: 9, ...hund, ...mastered });
  await createVocabularyCard({
    id: "not-suggested-card",
    sourcePageNumber: 9,
    ...katze,
    state: "LEARNING",
    stability: 2,
    reps: 1,
    lapses: 0,
  });

  await page.goto(suggestedKnownView);

  await expect.poll(() => rowIds(page)).toEqual(["suggested-known-card"]);
});

test("a card is suggested only when it meets every condition", async ({ page }) => {
  const grenze = { state: "REVIEW", stability: 30, reps: 5, lapses: 1 };
  await createGoetheA1(
    { id: "grenze", ...grenze },
    { id: "stabil", ...grenze, stability: 29.9 },
    { id: "wenig", ...grenze, reps: 4 },
    { id: "vergessen", ...grenze, lapses: 2 },
    { id: "lernend", ...grenze, state: "LEARNING" },
    { id: "wieder", ...grenze, state: "RELEARNING" },
  );

  await page.goto(suggestedKnownView);

  await expect.poll(() => rowIds(page)).toEqual(["grenze"]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(async () => (await tableData(cardsTable(page))).slice(0, 2).map((row) => [row.ID, row.Stability]))
    .toEqual([
      ["grenze", "30d"],
      ["stabil", "30d"],
    ]);
});

test("only cards ready to study are suggested", async ({ page }) => {
  await createGoetheA1(
    { id: "entwurf", readiness: "DRAFT", ...mastered },
    { id: "hund", readiness: "READY", ...mastered },
    { id: "katze", readiness: "IN_REVIEW", ...mastered },
    { id: "maus", readiness: "REVIEWED", ...mastered },
    { id: "vogel", readiness: "KNOWN", ...mastered },
  );

  await page.goto(suggestedKnownView);

  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
});

test("marking the suggested cards as known empties the view", async ({ page }) => {
  await createGoetheA1({ id: "hund", ...mastered }, { id: "katze", ...mastered }, { id: "maus" });
  await page.goto(suggestedKnownView);
  await expectNoReadinessChosen(page);
  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);

  await selectAll(page, 2).click();
  await action(page, "Mark 2 as known").click();

  await expect(notification(page, "2 card(s) marked as known")).toBeVisible();
  await expectEmptyTable(page);
  await expect(page).toHaveURL(suggestedKnownView);
});

test("filters work within the suggested cards", async ({ page }) => {
  await createGoetheA1(
    { id: "hund", ...mastered },
    { id: "katze", ...mastered },
    { id: "vogel", readiness: "KNOWN", ...mastered },
  );
  await page.goto(suggestedKnownView);

  await idFilter(page).fill("hund");

  await expect.poll(() => rowIds(page)).toEqual(["hund"]);

  await idFilter(page).clear();
  await chooseReadiness(page, "KNOWN");

  await expectEmptyTable(page);
});
