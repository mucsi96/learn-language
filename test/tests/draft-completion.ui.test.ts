import type { Page } from "@playwright/test";
import { tableColumns } from "../app.ts";
import { createSentenceCard } from "../cards.ts";
import { createCard, createSource, deleteCard, getCard, rememberedCalls } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { whilePaused } from "../pod.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const progressDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Cards", exact: true });

/** The mark of the card in the progress dialog. */
const mark = (page: Page, id: string) => progressDialog(page).getByRole("button", { name: id, exact: true });

/** The failures the progress dialog lists. */
const failures = (page: Page) => progressDialog(page).getByRole("log").getByRole("listitem");

const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });

/** Closes the progress dialog, which hides the page behind it, once all cards are finished. */
async function closeProgress(page: Page): Promise<void> {
  await progressDialog(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect(progressDialog(page)).toHaveCount(0);
}

const saetze = { id: "saetze", name: "Sätze", languageLevel: "A1", cardTypes: "SPEECH" };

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

test("completes a translated sentence without any model", async ({ page }) => {
  await createSource(saetze);
  await createSentenceCard({
    id: "tag",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });
  const draft = await getCard("tag");

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 1);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(mark(page, "tag")).toHaveAccessibleDescription("Completed. Guten Tag!: Done");
  expect(await getCard("tag")).toEqual({ ...draft, readiness: "IN_REVIEW" });
  expect(await rememberedCalls()).toEqual([]);
});

test("keeps only the first sentence", async ({ page }) => {
  await createSource(saetze);
  await createSentenceCard({
    id: "gruesse",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Morgen!",
    hungarian: "Jó reggelt!",
    english: "Good morning!",
    chosen: false,
    furtherSentences: [
      { german: "Guten Abend!", hungarian: "Jó estét!", english: "Good evening!", chosen: true },
    ],
  });

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 1);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect(await getCard("gruesse")).toMatchObject({
    readiness: "IN_REVIEW",
    data: {
      examples: [
        { de: "Guten Morgen!", translation: { hu: "Jó reggelt!", en: "Good morning!" }, isSelected: true },
      ],
    },
  });
});

test("lists cards that cannot be saved or no longer exist", async ({ page }) => {
  await createSource(saetze);
  await createSentenceCard({
    id: "tag",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });
  await createSentenceCard({
    id: "abend",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    english: "Good evening!",
  });
  const tag = await getCard("tag");
  await page.goto("/sources/saetze/cards?readiness=draft");
  await expect(cardsTable(page).getByRole("checkbox", { name: "Select all 2 cards", exact: true })).toBeVisible();
  await deleteCard("abend");
  // Holds back tag's request until abend has failed, so only tag finds the
  // database unreachable.
  let letTagGo = () => {};
  const abendFailed = new Promise<void>((resolve) => (letTagGo = resolve));
  await page.route("**/api/cards/complete", async (route) => {
    if (route.request().postDataJSON().id === "tag") await abendFailed;
    await route.fallback();
  });

  await completeAll(page, 2);

  await expect(failures(page)).toHaveText(["abend: Error - The card no longer exists"]);

  await whilePaused("db", async () => {
    letTagGo();

    // The server waits 5 seconds for the database before it gives up.
    await expect(mark(page, "tag")).toHaveAccessibleDescription("Failed. tag: Error - Service unavailable", {
      timeout: 15_000,
    });
  });

  await expect(
    progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
  ).toBeVisible();
  await expect(failures(page)).toHaveCount(2);
  await expect(failures(page).filter({ hasText: "tag: Error - Service unavailable" })).toBeVisible();
  await expect(failures(page).filter({ hasText: "abend: Error - The card no longer exists" })).toBeVisible();
  await closeProgress(page);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"])).toEqual([
    { ID: "tag", Readiness: "DRAFT" },
  ]);
  await expect(notification(page, "card(s) completed")).toHaveCount(0);
  expect(await getCard("tag")).toEqual(tag);
});

test("completes drafts of several card types together", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "SIMPLE,SPEECH" });
  await createCard({
    id: "pod",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    due: new Date("2026-01-01T10:00:00Z"),
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await createSentenceCard({
    id: "tag",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    due: new Date("2026-01-02T10:00:00Z"),
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([]);

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"])).toEqual([
    { ID: "pod", Readiness: "READY" },
    { ID: "tag", Readiness: "IN REVIEW" },
  ]);
});
