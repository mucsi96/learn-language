import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, tableData } from "../app.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const cardRow = (page: Page, id: string) => cardsTable(page).getByRole("row").filter({ hasText: id });
const rowCheckbox = (page: Page, id: string) =>
  cardRow(page, id).getByRole("checkbox", { name: "Select card", exact: true });
const selectedCheckboxes = (page: Page) =>
  cardsTable(page).getByRole("checkbox", { name: "Select card", exact: true, checked: true });
const selectAll = (page: Page, count: number) =>
  cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true });
const title = "Cards | Learn language";
const headers = ["ID", "Readiness", "State", "Reps"];
const day = 24 * 60 * 60 * 1000;

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };

/** Adds a card ready to study to the source, by default new and due now. */
async function createReadyCard(
  sourceId: string,
  id: string,
  schedule: { state?: string; reps?: number; due?: Date; lastReview?: Date | null } = {},
): Promise<void> {
  await createCard({ id, sourceId, readiness: "READY", frontText: "Q", backText: "A", ...schedule });
}

/** The identifiers in the table's rows, from top to bottom. */
async function rowIds(page: Page): Promise<string[]> {
  return (await tableData(cardsTable(page))).map((row) => row.ID);
}

/** Waits for the table's headers, then checks that it has no rows. */
async function expectEmptyTable(page: Page): Promise<void> {
  // The selection column's header holds only its checkbox.
  await expect(cardsTable(page).getByRole("columnheader")).toHaveText(["", ...headers]);
  await expect.poll(() => tableData(cardsTable(page))).toEqual([]);
}

test("the Cards page opened by its address shows its title and table", async ({ page }) => {
  await createSource(goetheA1);

  await page.goto("/sources/goethe-a1/cards");

  await expect(page).toHaveTitle(title);
  await expect(cardsTable(page)).toBeVisible();
});

test("the Cards page survives a reload", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await page.goto("/sources/goethe-a1/cards");
  await expect(cardRow(page, "hund")).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expect(page).toHaveTitle(title);
  await expect(cardRow(page, "hund")).toBeVisible();
});

test("lists each card's id, readiness, state and repetitions", async ({ page }) => {
  const now = new Date();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "test-card-1", { due: now });
  await createReadyCard("goethe-a1", "test-card-2", {
    state: "REVIEW",
    reps: 5,
    lastReview: now,
    due: new Date(now.getTime() + day),
  });

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      { ID: "test-card-1", Readiness: "READY", State: "NEW", Reps: "0" },
      { ID: "test-card-2", Readiness: "READY", State: "REVIEW", Reps: "5" },
    ]);
  await expect(rowCheckbox(page, "test-card-1")).not.toBeChecked();
  await expect(rowCheckbox(page, "test-card-2")).not.toBeChecked();
});

test("lists only the source's own cards", async ({ page }) => {
  await createSource(goetheA1);
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createReadyCard("goethe-a1", "hund");
  await createReadyCard("goethe-a2", "katze");

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
});

test("a source without cards shows an empty table", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1" });

  await page.goto("/sources/ckad-prep/cards");

  await expectEmptyTable(page);
  await expect(selectAll(page, 0)).not.toBeChecked();
});

test("the Cards page of an unknown source shows an empty table", async ({ page }) => {
  await page.goto("/sources/no-such-source/cards");

  await expect(page).toHaveTitle(title);
  await expectEmptyTable(page);
});

test("every card of a large source can be reached without paging", async ({ page }) => {
  await createSource({ id: "big-deck", name: "Big Deck", languageLevel: "A1" });
  const ids = Array.from({ length: 250 }, (_, i) => `big-${String(i + 1).padStart(3, "0")}`);
  const start = Date.now() - day;
  // Inserted last-due first, so the order shown is not the order stored.
  for (const [i, id] of [...ids.entries()].reverse()) {
    await createReadyCard("big-deck", id, { due: new Date(start + i * 60_000) });
  }

  await page.goto("/sources/big-deck/cards");

  await expect.poll(() => rowIds(page)).toEqual(ids);
  const last = cardRow(page, "big-250");
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page.getByRole("navigation", { name: /pagination/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /next|previous|page \d/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /next|previous|page \d/i })).toHaveCount(0);
});

test("the Cards page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "test-card-1");

  await page.goto("/sources/goethe-a1/cards");

  const row = cardRow(page, "test-card-1");
  await expect(row).toBeVisible();
  await expectNoSidewaysScrolling(page);
  const reps = row.getByRole("cell").nth(4);
  await reps.scrollIntoViewIfNeeded();
  await expect(reps).toBeInViewport();
  await expect(reps).toHaveText("0");
  await expectNoSidewaysScrolling(page);
});

test("lists the earliest due card first", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "morgen", { due: new Date(now + day) });
  await createReadyCard("goethe-a1", "gestern", { due: new Date(now - day) });
  await createReadyCard("goethe-a1", "heute", { due: new Date(now) });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["gestern", "heute", "morgen"]);
});

test("cards due at the same moment are ordered by identifier", async ({ page }) => {
  const yesterday = new Date(Date.now() - day);
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "card-b", { due: yesterday });
  await createReadyCard("goethe-a1", "card-a", { due: yesterday });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["card-a", "card-b"]);
});

test("hides draft cards by default", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-card");
  await createReadyCard("goethe-a1", "ready-card");

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["ready-card"]);
});

test("the Cards page of a source with an empty identifier lists its cards", async ({ page }) => {
  await createSource({ id: "", name: "!?", languageLevel: "A1" });
  await createSource(goetheA1);
  await createReadyCard("", "empty-id-card");
  await createReadyCard("goethe-a1", "other-card");

  await page.goto("/sources//cards");

  await expect(page).toHaveTitle(title);
  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([{ ID: "empty-id-card", Readiness: "READY", State: "NEW", Reps: "0" }]);
});

/** Adds a draft card to the source. */
async function createDraftCard(sourceId: string, id: string): Promise<void> {
  await createCard({ id, sourceId, readiness: "DRAFT", frontText: "Q", backText: "A" });
}

test("the draft view shows only draft cards", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-card");
  await createReadyCard("goethe-a1", "ready-card");

  await page.goto("/sources/goethe-a1/cards?readiness=draft");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([{ ID: "draft-card", Readiness: "DRAFT", State: "NEW", Reps: "0" }]);
});

test("imported cards appear in the draft view", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await page.goto("/sources/ckad-prep/json");
  await page.getByRole("button", { name: "Import JSON", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import cards from JSON" });
  await dialog
    .getByRole("textbox", { name: "Cards JSON", exact: true })
    .fill('[{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]');
  await dialog.getByRole("button", { name: "Import 1 card", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: /^Notifications/ })
      .getByRole("listitem")
      .filter({ hasText: "Imported 1 cards as drafts" }),
  ).toBeVisible();

  await page.goto("/sources/ckad-prep/cards?readiness=draft");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([{ ID: "ckad-pod", Readiness: "DRAFT", State: "NEW", Reps: "0" }]);

  await page.goto("/sources/ckad-prep/cards");

  await expectEmptyTable(page);
});

test("the draft view survives a reload", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-card");
  await createReadyCard("goethe-a1", "ready-card");
  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await expect.poll(() => rowIds(page)).toEqual(["draft-card"]);

  await page.reload();

  await expect(page).toHaveURL("/sources/goethe-a1/cards?readiness=draft");
  await expect(page).toHaveTitle(title);
  await expect.poll(() => rowIds(page)).toEqual(["draft-card"]);
});

test("clicking a draft card's row stays on the Cards page", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-click-card");
  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await expect.poll(() => rowIds(page)).toEqual(["draft-click-card"]);

  await cardRow(page, "draft-click-card").click();

  await expect(page).toHaveTitle(title);
  await expect(page).toHaveURL("/sources/goethe-a1/cards?readiness=draft");
  await expect(cardRow(page, "draft-click-card")).toBeVisible();
  await expect.poll(() => rowIds(page)).toEqual(["draft-click-card"]);
});

test("selects and deselects one card with its checkbox", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await createReadyCard("goethe-a1", "katze");
  await page.goto("/sources/goethe-a1/cards");

  await rowCheckbox(page, "hund").click();

  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(rowCheckbox(page, "katze")).not.toBeChecked();
  await expect(page).toHaveTitle(title);
  await expect(page).toHaveURL("/sources/goethe-a1/cards");

  await rowCheckbox(page, "hund").click();

  await expect(selectedCheckboxes(page)).toHaveCount(0);
});

test("the header checkbox selects every card", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "select-all-1");
  await createReadyCard("goethe-a1", "select-all-2");
  await createReadyCard("goethe-a1", "select-all-3");

  await page.goto("/sources/goethe-a1/cards");

  await expect(selectAll(page, 3)).toBeVisible();

  await selectAll(page, 3).click();

  await expect(selectAll(page, 3)).toBeChecked();
  await expect(rowCheckbox(page, "select-all-1")).toBeChecked();
  await expect(rowCheckbox(page, "select-all-2")).toBeChecked();
  await expect(rowCheckbox(page, "select-all-3")).toBeChecked();
  await expect(selectedCheckboxes(page)).toHaveCount(3);
});

test("the header checkbox deselects every card", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "deselect-1");
  await createReadyCard("goethe-a1", "deselect-2");

  await page.goto("/sources/goethe-a1/cards");

  await expect(selectAll(page, 2)).toBeVisible();

  await selectAll(page, 2).click();

  await expect(selectedCheckboxes(page)).toHaveCount(2);

  await selectAll(page, 2).click();

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(selectAll(page, 2)).not.toBeChecked();
});

test("a partly checked header checkbox clears the selection", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await createReadyCard("goethe-a1", "katze");
  await createReadyCard("goethe-a1", "maus");
  await page.goto("/sources/goethe-a1/cards");

  await rowCheckbox(page, "hund").click();

  await expect(selectAll(page, 3)).toBeChecked({ indeterminate: true });

  await selectAll(page, 3).click();

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(selectAll(page, 3)).not.toBeChecked();
});

const stateFilter = (page: Page) => page.getByRole("combobox", { name: "Filter by state", exact: true });

/** Chooses the option in the "State" filter. */
async function filterByState(page: Page, state: string): Promise<void> {
  await stateFilter(page).click();
  await page.getByRole("option", { name: state, exact: true }).click();
}

test("filters the cards by learning state", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "filter-new", { due: new Date(now) });
  await createReadyCard("goethe-a1", "filter-review", { state: "REVIEW", reps: 3, due: new Date(now + day) });

  await page.goto("/sources/goethe-a1/cards");

  await expect(stateFilter(page)).toHaveText("All");
  await expect.poll(() => rowIds(page)).toEqual(["filter-new", "filter-review"]);

  await filterByState(page, "NEW");

  await expect.poll(() => rowIds(page)).toEqual(["filter-new"]);

  await filterByState(page, "All");

  await expect.poll(() => rowIds(page)).toEqual(["filter-new", "filter-review"]);
});

test("select all selects only the filtered cards", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "filter-select-new", { due: new Date(now) });
  await createReadyCard("goethe-a1", "filter-select-review", {
    state: "REVIEW",
    reps: 3,
    due: new Date(now + day),
  });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toHaveLength(2);

  await filterByState(page, "NEW");

  await expect.poll(() => rowIds(page)).toEqual(["filter-select-new"]);
  await expect(selectAll(page, 1)).toBeVisible();

  await selectAll(page, 1).click();

  await expect(selectedCheckboxes(page)).toHaveCount(1);
  await expect(rowCheckbox(page, "filter-select-new")).toBeChecked();

  await filterByState(page, "All");

  await expect(rowCheckbox(page, "filter-select-review")).not.toBeChecked();
});

test("changing the state filter clears the selection", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "reset-select-1", { due: new Date(now) });
  await createReadyCard("goethe-a1", "reset-select-2", { state: "REVIEW", reps: 2, due: new Date(now + day) });

  await page.goto("/sources/goethe-a1/cards");
  await selectAll(page, 2).click();

  await expect(selectedCheckboxes(page)).toHaveCount(2);

  await filterByState(page, "NEW");

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "reset-select-1")).not.toBeChecked();
  await expect(selectAll(page, 1)).not.toBeChecked();
});
