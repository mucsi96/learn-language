import type { Page } from "@playwright/test";
import { tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources", exact: true });
const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" };
const day = 24 * 60 * 60 * 1000;

/** The counts under "Attention" in the source's row, from left to right. */
const attentionCounts = (page: Page, source: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("list", { name: "Reasons for attention", exact: true })
    .getByRole("listitem");

/** The link of the count `reason`, such as "2 flagged", in the source's row. */
const attentionLink = (page: Page, source: string, reason: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("link", { name: `${source}: ${reason} cards`, exact: true });

/** A vocabulary card that misses nothing. */
const hund = {
  id: "hund-kutya",
  word: "Hund",
  wordType: "NOUN",
  gender: "MASCULINE",
  hungarian: "kutya",
  english: "dog",
  swissGerman: "Hund",
} as const;

/** Another vocabulary card that misses nothing. */
const katze = {
  id: "katze-macska",
  word: "Katze",
  wordType: "NOUN",
  gender: "FEMININE",
  hungarian: "macska",
  english: "cat",
  swissGerman: "Chatz",
} as const;

/** Goes to the Sources page with the profile menu, without reloading the app. */
async function goToSources(page: Page): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
}

/** Holds back every change of a card's flag until the returned function is called. */
async function holdBackFlagging(page: Page): Promise<() => void> {
  let save = () => {};
  const saving = new Promise<void>((resolve) => (save = resolve));
  await page.route("**/api/card/flag?*", async (route) => {
    await saving;
    await route.fallback();
  });
  return save;
}

test("a count opens the cards it counts", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "flagged-link-card",
    sourcePageNumber: 9,
    word: "Hund",
    wordType: "NOUN",
    english: "dog",
    flagged: true,
  });
  await page.goto("/sources");
  const flagged = attentionLink(page, "Goethe A1", "1 flagged");
  await expect(flagged).toHaveText("1 flagged");

  await flagged.click();

  await expect(page).toHaveURL("/sources/goethe-a1/cards?flag=flagged");
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([{ ID: "flagged-link-card" }]);
});

test("every count opens its own view", async ({ page }) => {
  await createSource(ckadPrep);
  const complete = { sourceId: "ckad-prep", readiness: "READY", frontText: "What is a Pod?", backText: "A unit." };
  await createCard({ id: "ckad-flag", ...complete, flagged: true });
  await createCard({ id: "ckad-draft", ...complete, readiness: "DRAFT" });
  await createCard({ id: "ckad-known", ...complete, state: "REVIEW", stability: 50, reps: 8, lapses: 0 });
  await page.goto("/sources");
  await expect(attentionCounts(page, "CKAD Prep")).toHaveText(["1 flagged", "1 draft", "1 suggested known"]);

  for (const { reason, view, id } of [
    { reason: "1 flagged", view: "flag=flagged", id: "ckad-flag" },
    { reason: "1 draft", view: "readiness=draft", id: "ckad-draft" },
    { reason: "1 suggested known", view: "suggestion=known", id: "ckad-known" },
  ]) {
    await attentionLink(page, "CKAD Prep", reason).click();

    await expect(page).toHaveURL(`/sources/ckad-prep/cards?${view}`);
    await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([{ ID: id }]);

    await page.goBack();
  }
});

test("the flagged count follows a flag removed late", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ ...hund, flagged: true });
  await createVocabularyCard({ ...katze, flagged: true });
  const save = await holdBackFlagging(page);
  await page.goto("/sources");
  await attentionLink(page, "Goethe A1", "2 flagged").click();
  await cardsTable(page).getByRole("row").filter({ hasText: "hund-kutya" }).click();
  await page.getByRole("button", { name: "Remove flag", exact: true }).click();
  await goToSources(page);
  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["2 flagged"]);

  save();

  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["1 flagged"]);
});

test("the flagged count follows a card flagged late while studying", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(hund);
  await createVocabularyCard({ ...katze, flagged: true, due: new Date(Date.now() + 10 * day) });
  const save = await holdBackFlagging(page);
  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await page
    .getByRole("region", { name: "Flashcard", exact: true })
    .getByRole("heading", { name: "kutya", exact: true })
    .click();
  await page.getByRole("button", { name: "Card actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Flag Card", exact: true }).click();
  await goToSources(page);
  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["1 flagged"]);

  save();

  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["2 flagged"]);
});
