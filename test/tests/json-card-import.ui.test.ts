import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling } from "../app.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });
const cardsSection = (page: Page) => page.getByRole("region", { name: "Cards", exact: true });
const backLink = (page: Page) => page.getByRole("link", { name: "Back to sources", exact: true });
const explanation =
  "Cards are added to this source by importing a JSON array matching one of its card types. Imported cards are created as drafts.";

test("the JSON page title names the source identifier", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

  await page.goto("/sources/ckad-import/json");

  await expect(heading(page, "CKAD Import")).toBeVisible();
  await expect(page).toHaveTitle("JSON / ckad-import | Learn language");
});

test("draft cards are not counted", async ({ page }) => {
  await createSource({ id: "ckad-count", name: "CKAD Count", languageLevel: "A1" });
  for (const [id, readiness] of [
    ["ckad-count-pod", "READY"],
    ["ckad-count-service", "READY"],
    ["ckad-count-deployment", "READY"],
    ["ckad-count-job", "DRAFT"],
    ["ckad-count-volume", "DRAFT"],
  ]) {
    await createCard({ id, sourceId: "ckad-count", readiness, frontText: "Q", backText: "A" });
  }

  await page.goto("/sources/ckad-count/json");

  await expect(heading(page, "CKAD Count")).toBeVisible();
  await expect(cardsSection(page).getByText("3 cards in this source", { exact: true })).toBeVisible();
});

test("a source without cards has 0 cards", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

  await page.goto("/sources/ckad-import/json");

  await expect(heading(page, "CKAD Import")).toBeVisible();
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
  await expect(cardsSection(page).getByText(explanation, { exact: true })).toBeVisible();
  await expect(backLink(page)).toHaveAttribute("href", "/sources");
});

test("the JSON page of an unknown source shows its identifier and 0 cards", async ({ page }) => {
  await page.goto("/sources/no-such-source/json");

  await expect(heading(page, "no-such-source")).toBeVisible();
  await expect(page).toHaveTitle("JSON / no-such-source | Learn language");
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
  await expect(backLink(page)).toHaveAttribute("href", "/sources");
});

test("the JSON page fits a phone screen", async ({ page }) => {
  const name = "Certified Kubernetes Application Developer Preparation With A Very Long Name";
  await createSource({
    id: "certified-kubernetes-application-developer-preparation-with-a-very-long-name",
    name,
    languageLevel: "A1",
  });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/sources/certified-kubernetes-application-developer-preparation-with-a-very-long-name/json");

  await expect(heading(page, name)).toBeVisible();
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
  await expectNoSidewaysScrolling(page);
});

test("the JSON page of a source with an empty identifier shows the source", async ({ page }) => {
  await createSource({ id: "", name: "!?", languageLevel: "A1" });

  await page.goto("/sources//json");

  await expect(heading(page, "!?")).toBeVisible();
  await expect(page).toHaveTitle("JSON /  | Learn language");
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
});
