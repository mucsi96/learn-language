import { expect, test } from "../fixtures.ts";
import { expectNoSidewaysScrolling, tableData } from "../app.ts";
import { cleanupDbRecords, createSource } from "../db.ts";
import { whilePaused } from "../pod.ts";

/** The server answers 503 once its database pool gives up waiting (5 s). */
const untilGivenUp = { timeout: 15_000 };

test("displays sources", async ({ page }) => {
  await page.goto("/sources");
  await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A2" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe B1" })).toBeVisible();
});

test("displays sources @phone", async ({ page }) => {
  await page.goto("/sources");
  await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe A2" })).toBeVisible();
  await expect(page.getByRole("row", { name: "Goethe B1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();
  await expectNoSidewaysScrolling(page);
});

test("rows follow the source id order", async ({ page }) => {
  await page.goto("/sources");

  await expect
    .poll(() => tableData(page.getByRole("table", { name: "Ungrouped sources" })))
    .toEqual([
      { Name: "Goethe A1", Level: "A1" },
      { Name: "Goethe A2", Level: "A2" },
      { Name: "Goethe B1", Level: "B1" },
      { Name: "Grammar A1", Level: "A1" },
      { Name: "Speech A1", Level: "A1" },
    ]);
});

test("a source without a level has an empty level cell", async ({ page }) => {
  await cleanupDbRecords({ withSources: true });
  await createSource({
    id: "ohne-niveau",
    name: "Ohne Niveau",
    startPage: 1,
    languageLevel: null,
    cardTypes: ["VOCABULARY"],
    formatType: "WORD_LIST_WITH_EXAMPLES",
  });

  await page.goto("/sources");

  await expect
    .poll(() => tableData(page.getByRole("table", { name: "Ungrouped sources" })))
    .toEqual([{ Name: "Ohne Niveau", Level: "" }]);
});

test("add source is shown but disabled", async ({ page }) => {
  await page.goto("/sources");

  await expect(page.getByRole("row", { name: "Goethe A1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Source" })).toBeDisabled();
});

test("a source list that cannot load shows the loader, then the header only", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/sources");

    await expect(page.getByRole("status", { name: "Loading sources" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Sources" })).toHaveCount(0);

    await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible(untilGivenUp);
    await expect(page.getByText("Manage your learning sources", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();
    await expect(page.getByRole("table")).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "No sources yet" })).toHaveCount(0);
    await expect(page.getByRole("status", { name: "Loading sources" })).toHaveCount(0);
  });
});

test("displays empty state when no sources exist", async ({ page }) => {
  await cleanupDbRecords({ withSources: true });

  await page.goto("/sources");

  await expect(page.getByRole("heading", { name: "No sources yet", exact: true })).toBeVisible();
  await expect(page.getByText("Create your first source to start adding cards.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add Source" })).toBeVisible();

  await expect(page.getByRole("table", { name: "Sources" })).not.toBeVisible();
});
