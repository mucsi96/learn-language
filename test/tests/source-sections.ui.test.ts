import type { Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, tableColumns } from "../app.ts";
import { createCard, createSource, createSourceGroup } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const goethe = { id: "goethe", name: "Goethe" };
const menschen = { id: "menschen", name: "Menschen" };
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" };
const goetheB1 = { id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" };

const table = (page: Page, name: string) => page.getByRole("table", { name, exact: true });
const sectionHeadings = (page: Page) => page.getByRole("main").getByRole("heading", { level: 2 });
const sectionHeading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 2, name, exact: true });
const attentionSwitch = (page: Page) => page.getByRole("switch", { name: "Needs attention only", exact: true });

/** The source names in the table `name`, from top to bottom. */
const listedNames = async (page: Page, name: string) =>
  (await tableColumns(table(page, name), ["Name"])).map((row) => row.Name);

test("shows a table per source group", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createSource({ ...goetheA2, groupId: "goethe" });
  await createSource(goetheB1);

  await page.goto("/sources");

  await expect(sectionHeading(page, "Goethe")).toBeVisible();
  await expect.poll(() => listedNames(page, "Goethe sources")).toEqual(["Goethe A1", "Goethe A2"]);
});

test("shows ungrouped sources in a table below the groups", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createSource(goetheA2);
  await createSource(goetheB1);

  await page.goto("/sources");

  await expect.poll(() => listedNames(page, "Ungrouped sources")).toEqual(["Goethe A2", "Goethe B1"]);
  await expect(sectionHeading(page, "Ungrouped")).toBeVisible();
  const goetheTable = await edges(table(page, "Goethe sources"));
  const ungrouped = await edges(sectionHeading(page, "Ungrouped"));
  expect(ungrouped.top).toBeGreaterThanOrEqual(goetheTable.bottom);
});

test("orders the groups by name with Ungrouped last", async ({ page }) => {
  await createSourceGroup({ id: "zertifikat", name: "Zertifikat" });
  await createSourceGroup(menschen);
  await createSourceGroup({ id: "deutsch-aktuell", name: "deutsch aktuell" });
  await createSourceGroup({ id: "leer", name: "Leer" });
  await createSource({ id: "alltag", name: "Alltag", languageLevel: "A1", groupId: "zertifikat" });
  await createSource({ id: "beruf", name: "Beruf", languageLevel: "A1", groupId: "menschen" });
  await createSource({ id: "chor", name: "Chor", languageLevel: "A1", groupId: "deutsch-aktuell" });
  await createSource({ id: "dialoge", name: "Dialoge", languageLevel: "A1" });

  await page.goto("/sources");

  // The whole list, so the group "Leer" without a source has no heading.
  await expect(sectionHeadings(page)).toHaveText(["deutsch aktuell", "Menschen", "Zertifikat", "Ungrouped"]);
});

test("shows no Ungrouped section when every source is grouped", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });

  await page.goto("/sources");

  await expect(sectionHeadings(page)).toHaveText(["Goethe"]);
  await expect.poll(() => listedNames(page, "Goethe sources")).toEqual(["Goethe A1"]);
  await expect(table(page, "Ungrouped sources")).toHaveCount(0);
});

test("a source moves to its new section without reloading", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createSource(goetheB1);
  await page.goto("/sources");
  await expect(sectionHeadings(page)).toHaveText(["Goethe", "Ungrouped"]);
  let loads = 0;
  page.on("load", () => loads++);

  await page.getByRole("button", { name: "Actions for Goethe B1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await dialog.getByRole("combobox", { name: "Group", exact: true }).click();
  await page.getByRole("option", { name: "Goethe", exact: true }).click();
  await dialog.getByRole("button", { name: "Update", exact: true }).click();

  await expect(sectionHeadings(page)).toHaveText(["Goethe"]);
  await expect.poll(() => listedNames(page, "Goethe sources")).toEqual(["Goethe A1", "Goethe B1"]);
  expect(loads).toBe(0);
});

test("the switch hides groups that are all clear", async ({ page }) => {
  await createSourceGroup(goethe);
  await createSourceGroup(menschen);
  await createSource({ ...goetheA1, groupId: "goethe" });
  await createSource({ id: "menschen-a1", name: "Menschen A1", languageLevel: "A1", groupId: "menschen" });
  await createSource(goetheB1);
  await createCard({
    id: "goethe-pod",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    flagged: true,
  });
  await page.goto("/sources");

  await attentionSwitch(page).click();

  await expect(sectionHeadings(page)).toHaveText(["Goethe"]);
  await expect.poll(() => listedNames(page, "Goethe sources")).toEqual(["Goethe A1"]);

  await attentionSwitch(page).click();

  await expect(sectionHeadings(page)).toHaveText(["Goethe", "Menschen", "Ungrouped"]);
});

test("grouped sources fit a phone screen", async ({ page }) => {
  const name = "Goethe-Zertifikat Prüfungsvorbereitung und Wortschatz";
  await page.setViewportSize({ width: 390, height: 844 });
  await createSourceGroup({ id: "goethe-zertifikat", name });
  await createSource({ ...goetheA1, groupId: "goethe-zertifikat" });
  await createSource(goetheB1);

  await page.goto("/sources");

  await expect(sectionHeadings(page)).toHaveText([name, "Ungrouped"]);
  await expectNoSidewaysScrolling(page);
  for (const heading of [name, "Ungrouped"]) {
    await expect(sectionHeading(page, heading)).toBeInViewport({ ratio: 1 });
  }
});

test("shows one table without headings when no source is grouped", async ({ page }) => {
  await createSourceGroup(menschen);
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createSource(goetheB1);

  await page.goto("/sources");

  await expect.poll(() => listedNames(page, "Sources")).toEqual(["Goethe A1", "Goethe A2", "Goethe B1"]);
  await expect(page.getByRole("table")).toHaveCount(1);
  await expect(sectionHeadings(page)).toHaveCount(0);
});
