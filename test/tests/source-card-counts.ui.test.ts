import type { Page } from "@playwright/test";
import { edges, tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources", exact: true });
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" };
const onePod = '[{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]';
const day = 24 * 60 * 60 * 1000;

/** The counts under "Readiness" in the source's row, from left to right. */
const readinessCounts = (page: Page, source: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("list", { name: "Cards by readiness", exact: true })
    .getByRole("listitem");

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
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" });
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
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "Readiness", "Attention"]))
    .toEqual([{ Name: "Goethe A1", Cards: "2", Readiness: "Ready 2", Attention: "1 draft" }]);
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
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "Attention"]))
    .toEqual([
      { Name: "Goethe A1", Cards: "0", Attention: "3 draft" },
      { Name: "Goethe A2", Cards: "1", Attention: "" },
    ]);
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
  const places = await Promise.all((await counts.all()).map(edges));
  for (const [i, place] of places.slice(1).entries()) {
    expect(place.top).toBe(places[i].top);
    expect(place.left).toBeGreaterThanOrEqual(places[i].right);
  }
  expect(await tableColumns(sourcesTable(page), ["Name", "Cards"])).toEqual([{ Name: "Goethe A1", Cards: "10" }]);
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
