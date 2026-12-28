import type { Page } from "@playwright/test";
import { expectLeftToRight, tableColumns, themeColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources", exact: true });
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" };
const goetheB1 = { id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" };
const onePod = '[{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]';
const day = 24 * 60 * 60 * 1000;

/** The counts under "Readiness" in the source's row, from left to right. */
const readinessCounts = (page: Page, source: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("list", { name: "Cards by readiness", exact: true })
    .getByRole("listitem");

/** The counts under "States" in the source's row, from left to right. */
const stateCounts = (page: Page, source: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("list", { name: "Ready cards by learning state", exact: true })
    .getByRole("listitem");

/** Checks that the source's state counts are exactly `counts`, from left to right. */
async function expectStateCounts(page: Page, source: string, counts: [state: string, count: string][]): Promise<void> {
  const shown = stateCounts(page, source);
  await expect(shown).toHaveText(counts.map(([, count]) => count));
  for (const [i, [state]] of counts.entries()) {
    await expect(shown.nth(i)).toHaveAccessibleName(state);
  }
}

/** The draft count under "Attention" in the source's row. */
const draftCount = (page: Page, source: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("list", { name: "Reasons for attention", exact: true })
    .getByRole("listitem")
    .filter({ hasText: "draft" });

/** Opens the JSON page of CKAD Prep from its actions on the Sources page and starts importing one card. */
async function startImport(page: Page): Promise<void> {
  await sourcesTable(page).getByRole("button", { name: "Actions for CKAD Prep", exact: true }).click();
  await page.getByRole("menuitem", { name: "Pages", exact: true }).click();
  await page.getByRole("button", { name: "Import JSON", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import cards from JSON" });
  await dialog.getByRole("textbox", { name: "Cards JSON", exact: true }).fill(onePod);
  await dialog.getByRole("button", { name: "Import 1 card", exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

/** Waits until the Sources table's only row is CKAD Prep with these counts. */
async function expectCkadPrep(page: Page, counts: { Cards: string; Attention: string }): Promise<void> {
  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "Attention"]))
    .toEqual([{ Name: "CKAD Prep", ...counts }]);
}

test("shows how many cards each source holds", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createSource(goetheB1);
  await createVocabularyCard({ id: "test-card-1", word: "lernen", english: "to learn", sourcePageNumber: 9 });
  await createVocabularyCard({ id: "test-card-2", word: "sprechen", english: "to speak", sourcePageNumber: 10 });
  await createVocabularyCard({
    id: "test-card-3",
    sourceId: "goethe-a2",
    word: "hören",
    english: "to hear",
    sourcePageNumber: 8,
  });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "Readiness"]))
    .toEqual([
      { Name: "Goethe A1", Cards: "2", Readiness: "Ready 2" },
      { Name: "Goethe A2", Cards: "1", Readiness: "Ready 1" },
      { Name: "Goethe B1", Cards: "0", Readiness: "" },
    ]);
});

test("counts drafts apart from the other cards", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "test-card-1", word: "test1", sourcePageNumber: 9 });
  await createVocabularyCard({ id: "test-card-2", word: "test2", sourcePageNumber: 9 });
  await createVocabularyCard({ id: "test-card-draft", word: "draft1", sourcePageNumber: 9, readiness: "DRAFT" });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "Readiness"]))
    .toEqual([{ Name: "Goethe A1", Cards: "2", Readiness: "Ready 2" }]);
  await expect(draftCount(page, "Goethe A1")).toHaveText("1 draft");
});

test("counts cards of every readiness except drafts", async ({ page }) => {
  await createSource(goetheA1);
  await createCard({
    id: "hund",
    sourceId: "goethe-a1",
    readiness: "READY",
    due: new Date(Date.now() + 10 * day),
  });
  await createCard({ id: "katze", sourceId: "goethe-a1", readiness: "IN_REVIEW" });
  await createCard({ id: "maus", sourceId: "goethe-a1", readiness: "REVIEWED" });
  await createCard({ id: "vogel", sourceId: "goethe-a1", readiness: "KNOWN" });
  await createCard({ id: "entwurf", sourceId: "goethe-a1", readiness: "DRAFT" });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards"]))
    .toEqual([{ Name: "Goethe A1", Cards: "4" }]);
});

test("shows how many drafts a source holds", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  for (const id of ["entwurf-1", "entwurf-2", "entwurf-3"]) {
    await createCard({ id, sourceId: "goethe-a1", readiness: "DRAFT" });
  }
  await createCard({ id: "hund", sourceId: "goethe-a2", readiness: "READY" });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards"]))
    .toEqual([
      { Name: "Goethe A1", Cards: "0" },
      { Name: "Goethe A2", Cards: "1" },
    ]);
  await expect(draftCount(page, "Goethe A1")).toHaveText("3 draft");
  await expect(draftCount(page, "Goethe A2")).toHaveCount(0);
});

test("shows only the readiness its cards have", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "test-ready-1", word: "ready1", sourcePageNumber: 9 });
  await createVocabularyCard({ id: "test-known-1", word: "known1", sourcePageNumber: 9, readiness: "KNOWN" });

  await page.goto("/sources");

  await expect(readinessCounts(page, "Goethe A1")).toHaveText(["Ready 1", "Known 1"]);
});

test("shows all four kinds of readiness in order", async ({ page }) => {
  await createSource(goetheA1);
  const cards = {
    REVIEWED: ["maus"],
    IN_REVIEW: ["katze", "pferd"],
    KNOWN: ["vogel", "fisch", "biene"],
    READY: ["hund", "kuh", "schaf", "ziege"],
    DRAFT: ["entwurf"],
  };
  for (const [readiness, ids] of Object.entries(cards)) {
    for (const id of ids) {
      await createCard({ id, sourceId: "goethe-a1", readiness });
    }
  }

  await page.goto("/sources");

  const counts = readinessCounts(page, "Goethe A1");
  await expect(counts).toHaveText(["Ready 4", "Known 3", "In Review 2", "Reviewed 1"]);
  await expectLeftToRight(counts);
  expect(await tableColumns(sourcesTable(page), ["Name", "Cards"])).toEqual([{ Name: "Goethe A1", Cards: "10" }]);
});

test("counts learning states of ready cards only", async ({ page }) => {
  await createSource(goetheA1);
  const onPage9 = { sourcePageNumber: 9 };
  await createVocabularyCard({ id: "test-new-1", word: "neu1", state: "NEW", ...onPage9 });
  await createVocabularyCard({ id: "test-new-2", word: "neu2", state: "NEW", ...onPage9 });
  await createVocabularyCard({ id: "test-review-1", word: "review1", state: "REVIEW", ...onPage9 });
  await createVocabularyCard({ id: "test-known-new", word: "known1", state: "NEW", readiness: "KNOWN", ...onPage9 });
  await createVocabularyCard({
    id: "test-in-review-new",
    word: "inreview1",
    state: "NEW",
    readiness: "IN_REVIEW",
    ...onPage9,
  });

  await page.goto("/sources");

  await expect(readinessCounts(page, "Goethe A1")).toHaveText(["Ready 3", "Known 1", "In Review 1"]);
  await expectStateCounts(page, "Goethe A1", [
    ["New", "2"],
    ["Review", "1"],
  ]);
});

test("shows the state counts in order and in their colours", async ({ page }) => {
  await createSource(goetheA1);
  for (const [state, count] of [
    ["RELEARNING", 1],
    ["REVIEW", 2],
    ["LEARNING", 3],
    ["NEW", 4],
  ] as const) {
    for (let i = 1; i <= count; i++) {
      await createCard({ id: `${state.toLowerCase()}-${i}`, sourceId: "goethe-a1", readiness: "READY", state });
    }
  }

  await page.goto("/sources");

  await expectStateCounts(page, "Goethe A1", [
    ["New", "4"],
    ["Learning", "3"],
    ["Review", "2"],
    ["Relearning", "1"],
  ]);
  const counts = stateCounts(page, "Goethe A1");
  await expectLeftToRight(counts);
  // The theme's blue, green, amber and red.
  for (const [i, name] of ["--primary", "--success", "--warn", "--destructive"].entries()) {
    await expect(counts.nth(i)).toHaveCSS("background-color", await themeColor(page, name));
  }
});

test("state counts ignore due dates and session limits", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 2, newCardLimit: 1 });
  const yesterday = new Date(Date.now() - day);
  const inTenDays = new Date(Date.now() + 10 * day);
  for (const id of ["hund", "katze", "maus"]) {
    await createCard({ id, sourceId: "goethe-a1", readiness: "READY", state: "NEW", due: yesterday });
  }
  for (const id of ["vogel", "fisch"]) {
    await createCard({ id, sourceId: "goethe-a1", readiness: "READY", state: "REVIEW", due: inTenDays });
  }

  await page.goto("/sources");

  await expectStateCounts(page, "Goethe A1", [
    ["New", "3"],
    ["Review", "2"],
  ]);
});

test("shows no state counts without ready cards", async ({ page }) => {
  await createSource(goetheA1);
  await createCard({ id: "vogel", sourceId: "goethe-a1", readiness: "KNOWN", state: "REVIEW" });
  await createCard({ id: "entwurf", sourceId: "goethe-a1", readiness: "DRAFT", state: "NEW" });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "States"]))
    .toEqual([{ Name: "Goethe A1", Cards: "1", States: "" }]);
});

test("a source without cards shows only 0 cards", async ({ page }) => {
  await createSource(goetheB1);

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "States", "Readiness", "Attention"]))
    .toEqual([{ Name: "Goethe B1", Cards: "0", States: "", Readiness: "", Attention: "" }]);
});

test("the counts follow an import", async ({ page }) => {
  await createSource(ckadPrep);
  await page.goto("/sources");
  await expectCkadPrep(page, { Cards: "0", Attention: "" });

  await startImport(page);
  await expect(page.getByText("Imported 1 cards as drafts", { exact: true })).toBeVisible();
  await page.getByRole("link", { name: "Back to sources", exact: true }).click();

  await expectCkadPrep(page, { Cards: "0", Attention: "1 draft" });
});

test("the counts follow an import that finishes on the Sources page", async ({ page }) => {
  await createSource(ckadPrep);
  let finishImport = () => {};
  const finishing = new Promise<void>((resolve) => (finishImport = resolve));
  await page.route("**/api/cards", async (route) => {
    await finishing;
    await route.fallback();
  });
  await page.goto("/sources");
  await expectCkadPrep(page, { Cards: "0", Attention: "" });

  await startImport(page);
  await page.getByRole("link", { name: "Back to sources", exact: true }).click();
  await expectCkadPrep(page, { Cards: "0", Attention: "" });

  finishImport();

  await expectCkadPrep(page, { Cards: "0", Attention: "1 draft" });
});

test("the counts follow a card marked as known", async ({ page }) => {
  await createSource(goetheA1);
  await createCard({ id: "hund", sourceId: "goethe-a1", readiness: "READY", state: "NEW" });
  await createCard({ id: "katze", sourceId: "goethe-a1", readiness: "READY", state: "NEW" });
  await page.goto("/sources");
  await expect(readinessCounts(page, "Goethe A1")).toHaveText(["Ready 2"]);

  await sourcesTable(page).getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Cards", exact: true }).click();
  await page
    .getByRole("table", { name: "Cards", exact: true })
    .getByRole("row")
    .filter({ hasText: "hund" })
    .getByRole("checkbox", { name: "Select card", exact: true })
    .click();
  await page.getByRole("button", { name: "Mark 1 as known", exact: true }).click();
  await expect(page.getByText("1 card(s) marked as known", { exact: true })).toBeVisible();
  await page.goBack();

  await expect(readinessCounts(page, "Goethe A1")).toHaveText(["Ready 1", "Known 1"]);
  await expectStateCounts(page, "Goethe A1", [["New", "1"]]);
  expect(await tableColumns(sourcesTable(page), ["Name", "Cards"])).toEqual([{ Name: "Goethe A1", Cards: "2" }]);
});

test("the counts follow a grading", async ({ page }) => {
  await createSource(goetheA1);
  await createCard({ id: "hund", sourceId: "goethe-a1", readiness: "READY", frontText: "kutya", backText: "Hund" });
  await page.goto("/sources");
  await expectStateCounts(page, "Goethe A1", [["New", "1"]]);

  const header = page.getByRole("banner");
  await header.getByRole("link", { name: "Learn language", exact: true }).click();
  await page
    .getByRole("list", { name: "Sources", exact: true })
    .getByRole("link", { name: "Goethe A1", exact: true })
    .click();
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  const flashcard = page.getByRole("region", { name: "Flashcard", exact: true });
  await expect(flashcard).toContainText("kutya");
  await flashcard.click();
  const correct = page.getByRole("button", { name: "Correct", exact: true });
  await correct.click();
  // The button stays until the grading is saved.
  await expect(correct).toHaveCount(0);
  await header.getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();

  await expectStateCounts(page, "Goethe A1", [["Learning", "1"]]);
});
