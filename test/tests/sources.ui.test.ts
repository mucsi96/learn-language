import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, tableData } from "../app.ts";
import { signInWithoutRoles } from "../auth.ts";
import { createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Sources", exact: true });
const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources" });

test("lists every source with its level", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" });

  await page.goto("/sources");

  await expect(heading(page)).toBeVisible();
  await expect
    .poll(() => tableData(sourcesTable(page)))
    .toEqual([
      { Name: "Goethe A1", Level: "A1" },
      { Name: "Goethe A2", Level: "A2" },
      { Name: "Goethe B1", Level: "B1" },
    ]);
});

test("lists sources in order of their identifiers", async ({ page }) => {
  await createSource({ id: "zahlen-und-farben", name: "Zahlen und Farben", languageLevel: "A1" });
  await createSource({ id: "alltag-deutsch", name: "Alltag Deutsch", languageLevel: "B2" });
  await createSource({ id: "beruf", name: "Beruf", languageLevel: "C1" });

  await page.goto("/sources");

  await expect
    .poll(() => tableData(sourcesTable(page)))
    .toEqual([
      { Name: "Alltag Deutsch", Level: "B2" },
      { Name: "Beruf", Level: "C1" },
      { Name: "Zahlen und Farben", Level: "A1" },
    ]);
});

test("a source list that could not be read is reported, not shown as empty", async ({ context, page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await signInWithoutRoles(context);

  await page.goto("/sources");

  await expect(
    page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem"),
  ).toHaveText(/^An error occurred\.\s*Forbidden$/);
  await expect(heading(page)).toBeVisible();
  await expect(page.getByText("No sources yet", { exact: true })).toHaveCount(0);
  await expect(sourcesTable(page)).toHaveCount(0);
});

test("the Sources page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource({
    id: "deutsch-lernen-mit-spass-und-freude-im-alltag-und",
    name: "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1",
    languageLevel: "B1",
  });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createSource({ id: "zahlen-und-farben", name: "Zahlen und Farben", languageLevel: "C2" });

  await page.goto("/sources");

  await expect(heading(page)).toBeVisible();
  await expect(page.getByText("Manage your learning sources", { exact: true })).toBeVisible();
  await expect
    .poll(() => tableData(sourcesTable(page)))
    .toEqual([
      { Name: "Deutsch lernen mit Spaß und Freude im Alltag und Beruf Teil 1", Level: "B1" },
      { Name: "Goethe A1", Level: "A1" },
      { Name: "Zahlen und Farben", Level: "C2" },
    ]);
  await expectNoSidewaysScrolling(page);
});
