import type { Page } from "@playwright/test";
import { tableColumns } from "../app.ts";
import { createCard, createSource, getCard } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const progressDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Cards", exact: true });

/** The mark of the card in the progress dialog. */
const mark = (page: Page, id: string) => progressDialog(page).getByRole("button", { name: id, exact: true });

/** Selects all `count` cards of the open Cards page and completes them. */
async function completeAll(page: Page, count: number): Promise<void> {
  await cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true }).click();
  await page.getByRole("button", { name: "Complete draft cards", exact: true }).click();
}

test("shows no failures when every card is completed", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "DRAFT",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });

  await page.goto("/sources/ckad-prep/cards?readiness=draft");
  await completeAll(page, 1);

  const dialog = progressDialog(page);
  await expect(dialog.getByRole("heading", { name: "Cards", exact: true })).toBeVisible();
  await expect(dialog.getByText("1 / 1", { exact: true })).toBeVisible();
  await expect(mark(page, "ckad-pod")).toHaveAccessibleDescription("Completed. What is a Pod?: Done");
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeVisible();
  await expect(dialog.getByText("Some cards could not be created")).toHaveCount(0);
  expect((await getCard("ckad-pod"))?.readiness).toBe("READY");

  await mark(page, "ckad-pod").hover();

  await expect(page.getByText("What is a Pod?: Done", { exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "Close", exact: true }).click();

  await expect(dialog).toHaveCount(0);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([]);
});

test("shows the cards in the order of the table", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  // The column "ID" sorts by the due date.
  for (const [id, due] of [
    ["ckad-node", "2026-01-01T10:00:00Z"],
    ["ckad-pod", "2026-01-02T10:00:00Z"],
    ["ckad-service", "2026-01-03T10:00:00Z"],
  ] as const) {
    await createCard({
      id,
      sourceId: "ckad-prep",
      readiness: "DRAFT",
      due: new Date(due),
      frontText: "Q",
      backText: "A",
    });
  }
  await page.goto("/sources/ckad-prep/cards?readiness=draft");
  const sortById = cardsTable(page).getByRole("button", { name: "ID", exact: true });
  await sortById.click();
  await sortById.click();
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID"]))
    .toEqual([{ ID: "ckad-service" }, { ID: "ckad-pod" }, { ID: "ckad-node" }]);

  await completeAll(page, 3);

  const marks = progressDialog(page).getByRole("list", { name: "Cards", exact: true }).getByRole("button");
  await expect(marks).toHaveCount(3);
  await expect(marks.nth(0)).toHaveAccessibleName("ckad-service");
  await expect(marks.nth(1)).toHaveAccessibleName("ckad-pod");
  await expect(marks.nth(2)).toHaveAccessibleName("ckad-node");
});
