import type { Page } from "@playwright/test";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createGoetheA1 } from "../page-areas.ts";
import { createTwoPageArbeitsblatt, picture } from "../page-images.ts";
import { pageField, pageText } from "../source-pages.ts";
import { entry, switcher, switchTo } from "../source-switcher.ts";
import { collectionHeading, createOtherStories, storeGutesHaus, storyLink } from "../stories.ts";
import { createWordTriageA1, dropHeading, sourceName } from "../word-triage.ts";

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });

/** Adds the JSON source "CKAD Prep" without cards. */
const createCkadPrep = () => createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1" });

test("goes from a JSON source to a PDF source", async ({ page }) => {
  await createCkadPrep();
  await createGoetheA1();
  await page.goto("/sources/ckad-prep/json");

  await switcher(page, "CKAD Prep").click();

  await expect(page.getByRole("menuitem")).toHaveText(["CKAD Prep", "Goethe A1"]);
  await expect(page.getByRole("menuitem").getByRole("listitem")).toHaveCount(0);

  await entry(page, "Goethe A1").click();

  await expect(pageText(page, "die Abfahrt")).toBeVisible();
  await expect(pageField(page)).toHaveValue("9");
  await expect(switcher(page, "Goethe A1")).toBeVisible();
});

test("goes from one JSON source to another", async ({ page }) => {
  await createCkadPrep();
  await createSource({ id: "ckad-count", name: "CKAD Count", languageLevel: "B1" });
  for (const id of ["ckad-count-pod", "ckad-count-service", "ckad-count-job"]) {
    await createCard({ id, sourceId: "ckad-count", readiness: "READY", frontText: "Q", backText: "A" });
  }
  await page.goto("/sources/ckad-prep/json");

  await switchTo(page, "CKAD Prep", "CKAD Count");

  await expect(heading(page, "CKAD Count")).toBeVisible();
  await expect(page.getByText("3 cards in this source", { exact: true })).toBeVisible();
  await expect(page).toHaveTitle("JSON / ckad-count | Learn language");
  await expect(switcher(page, "CKAD Count")).toBeVisible();
});

test("goes from a JSON source to an image collection", async ({ page }) => {
  await createCkadPrep();
  await createTwoPageArbeitsblatt(2);
  await page.goto("/sources/ckad-prep/json");

  await switchTo(page, "CKAD Prep", "Arbeitsblatt");

  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
});

test("goes from a JSON source to a word triage source", async ({ page }) => {
  await createCkadPrep();
  await createWordTriageA1();
  await page.goto("/sources/ckad-prep/json");

  await switchTo(page, "CKAD Prep", "Word Triage A1");

  await expect(sourceName(page, "Word Triage A1")).toBeVisible();
  await expect(dropHeading(page)).toBeVisible();
});

test("goes from a JSON source to an audio collection", async ({ page }) => {
  await createCkadPrep();
  await createOtherStories();
  await storeGutesHaus();
  await page.goto("/sources/ckad-prep/json");

  await switchTo(page, "CKAD Prep", "Other stories");

  await expect(collectionHeading(page, "Other stories")).toBeVisible();
  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();
});

test("choosing the source shown keeps its JSON page", async ({ page }) => {
  await createCkadPrep();
  await page.goto("/sources/ckad-prep/json");

  await switchTo(page, "CKAD Prep", "CKAD Prep");

  await expect(entry(page, "CKAD Prep")).toHaveCount(0);
  await expect(heading(page, "CKAD Prep")).toBeVisible();
  await expect(page.getByRole("button", { name: "Import JSON", exact: true })).toBeVisible();
});

test("an unknown source reads Select source", async ({ page }) => {
  await createCkadPrep();

  await page.goto("/sources/no-such-source/json");

  await expect(switcher(page, "Select source")).toBeVisible();
});
