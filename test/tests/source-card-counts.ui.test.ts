import type { Page } from "@playwright/test";
import { tableColumns } from "../app.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources", exact: true });
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" };
const onePod = '[{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]';
const day = 24 * 60 * 60 * 1000;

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
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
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
