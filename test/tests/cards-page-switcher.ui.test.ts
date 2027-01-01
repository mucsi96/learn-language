import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, expectWithinScreenWidth, tableColumns } from "../app.ts";
import { createBookSource, createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createGoetheA1 } from "../page-areas.ts";
import { entry, switcher, switchTo } from "../source-switcher.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const rowCheckbox = (page: Page, id: string) =>
  cardsTable(page)
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name: id, exact: true }) })
    .getByRole("checkbox", { name: "Select card", exact: true });
const idFilter = (page: Page) => page.getByRole("textbox", { name: "Filter by ID", exact: true });
const readinessFilter = (page: Page) => page.getByRole("combobox", { name: "Filter by readiness", exact: true });

/** Adds the JSON source "CKAD Prep". */
const createCkadPrep = () => createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1" });

/** Adds a simple card, by default ready to study. */
const createSimpleCard = (sourceId: string, id: string, readiness = "READY") =>
  createCard({ id, sourceId, readiness, frontText: "Q", backText: "A" });

/** Waits until the table has exactly the rows with these identifiers, from top to bottom. */
async function expectRows(page: Page, ...ids: string[]): Promise<void> {
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual(ids.map((ID) => ({ ID })));
}

test("goes from the cards of one source to those of another", async ({ page }) => {
  await createGoetheA1();
  await createSimpleCard("goethe-a1", "hund");
  await createCkadPrep();
  await createSimpleCard("ckad-prep", "ckad-pod");
  await page.goto("/sources/goethe-a1/cards");

  await switcher(page, "Goethe A1").click();

  await expect(page.getByRole("menuitem")).toHaveText(["CKAD Prep", "Goethe A1"]);
  await expect(page.getByRole("menuitem").getByRole("listitem")).toHaveCount(0);

  await entry(page, "CKAD Prep").click();

  await expect(page).toHaveURL("/sources/ckad-prep/cards");
  await expectRows(page, "ckad-pod");
  await expect(switcher(page, "CKAD Prep")).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toHaveCount(0);
});

test("an unknown source reads Select source", async ({ page }) => {
  await createCkadPrep();

  await page.goto("/sources/no-such-source/cards");

  await expect(switcher(page, "Select source")).toBeVisible();
});

test("the switcher fits a phone-sized screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createCkadPrep();

  await page.goto("/sources/ckad-prep/cards");

  await expectWithinScreenWidth(page, [
    switcher(page, "CKAD Prep"),
    page.getByRole("link", { name: "Learn language", exact: true }),
    page.getByRole("button", { name: "Profile menu", exact: true }),
  ]);
  await expectNoSidewaysScrolling(page);
});

test("goes from an e-book's drafts to another source's default view", async ({ page }) => {
  await createBookSource({ id: "level-book", name: "Level Book" });
  await createSimpleCard("level-book", "haus-haz", "DRAFT");
  await createGoetheA1();
  await createSimpleCard("goethe-a1", "katze", "DRAFT");
  await createSimpleCard("goethe-a1", "hund");
  await page.goto("/sources/level-book/cards?readiness=draft");
  await rowCheckbox(page, "haus-haz").click();
  await expect(rowCheckbox(page, "haus-haz")).toBeChecked();

  await switchTo(page, "Level Book", "Goethe A1");

  await expectRows(page, "hund");
  await expect(rowCheckbox(page, "hund")).not.toBeChecked();
  await readinessFilter(page).click();
  await expect(page.getByRole("option", { selected: true })).toHaveText(["READY", "IN REVIEW", "REVIEWED"]);
});

test("filters are not taken along", async ({ page }) => {
  await createGoetheA1();
  await createSimpleCard("goethe-a1", "hund");
  await createCkadPrep();
  await createSimpleCard("ckad-prep", "ckad-pod");
  await page.goto("/sources/goethe-a1/cards");
  await idFilter(page).fill("hund");

  await switchTo(page, "Goethe A1", "CKAD Prep");

  await expectRows(page, "ckad-pod");
  await expect(idFilter(page)).toHaveValue("");
});

test("choosing the source shown opens its default view", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createSimpleCard("goethe-a1", "draft-card", "DRAFT");
  await createSimpleCard("goethe-a1", "ready-card");
  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await expectRows(page, "draft-card");

  await switchTo(page, "Goethe A1", "Goethe A1");

  await expectRows(page, "ready-card");

  // Once more, now from the very address the entry leads to.
  await idFilter(page).fill("ready");
  await rowCheckbox(page, "ready-card").click();
  await expect(rowCheckbox(page, "ready-card")).toBeChecked();
  await switchTo(page, "Goethe A1", "Goethe A1");

  await expect(idFilter(page)).toHaveValue("");
  await expectRows(page, "ready-card");
  await expect(rowCheckbox(page, "ready-card")).not.toBeChecked();
});
