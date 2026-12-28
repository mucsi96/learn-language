import type { Page } from "@playwright/test";
import { expectLeftToRight, tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const sourcesTable = (page: Page) => page.getByRole("table", { name: "Sources", exact: true });
const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const updateButton = (page: Page) => page.getByRole("button", { name: "Update", exact: true });
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" };
const dockerBasics = { id: "docker-basics", name: "Docker Basics", languageLevel: "A1", cardTypes: "SIMPLE" };
const day = 24 * 60 * 60 * 1000;

/** The counts under "Attention" in the source's row, from left to right. */
const attentionCounts = (page: Page, source: string) =>
  sourcesTable(page)
    .getByRole("row", { name: source })
    .getByRole("list", { name: "Reasons for attention", exact: true })
    .getByRole("listitem");

/** Checks that the source's "Attention" cell says only "All clear", as plain text. */
async function expectAllClear(page: Page, source: string): Promise<void> {
  const row = sourcesTable(page).getByRole("row", { name: source });
  await expect(row.getByRole("cell", { name: "All clear", exact: true })).toHaveText("All clear");
  await expect(attentionCounts(page, source)).toHaveCount(0);
  await expect(row.getByRole("link")).toHaveCount(0);
}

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

/** A vocabulary card that misses only its gender. */
const haus = {
  id: "haus-luecke",
  word: "Haus",
  wordType: "NOUN",
  hungarian: "ház",
  english: "house",
  swissGerman: "Huus",
} as const;

/** Another vocabulary card that misses only its gender. */
const baum = {
  id: "baum-luecke",
  word: "Baum",
  wordType: "NOUN",
  hungarian: "fa",
  english: "tree",
  swissGerman: "Baum",
} as const;

/** The texts of a simple card that misses nothing. */
const pod = { frontText: "What is a Pod?", backText: "The smallest deployable unit." };

/** The schedule of a card the learner seems to know by heart. */
const knownByHeart = { state: "REVIEW", stability: 50, reps: 8, lapses: 0 };

/** Goes to the Sources page with the profile menu, without reloading the app. */
async function goToSources(page: Page): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
}

/** Holds back every request to `url` until the returned function is called. */
async function holdBack(page: Page, url: string): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(url, async (route) => {
    await released;
    await route.fallback();
  });
  return release;
}

/** Opens the source's unhealthy cards by their count, then the card, and chooses "Neuter" as its gender. */
async function chooseMissingGender(page: Page, source: string, reason: string, id: string): Promise<void> {
  await attentionLink(page, source, reason).click();
  await cardsTable(page).getByRole("row").filter({ hasText: id }).click();
  await page.getByRole("combobox", { name: "Gender", exact: true }).click();
  await page.getByRole("option", { name: "Neuter", exact: true }).click();
}

test("shows how many cards are flagged and unhealthy", async ({ page }) => {
  await createSource(goetheA1);
  const flaggedNoun = { sourcePageNumber: 9, wordType: "NOUN", flagged: true } as const;
  await createVocabularyCard({ id: "test-flagged-1", word: "flagged1", english: "flagged1", ...flaggedNoun });
  await createVocabularyCard({ id: "test-flagged-2", word: "flagged2", english: "flagged2", ...flaggedNoun });

  await page.goto("/sources");

  // Neither a draft count nor a suggested known count.
  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["2 flagged", "2 unhealthy"]);
  await expect(sourcesTable(page).getByText("All clear")).toHaveCount(0);
});

test("shows all four reasons in order, counting a card under each that applies", async ({ page }) => {
  await createSource(ckadPrep);
  const card = { sourceId: "ckad-prep", readiness: "READY", ...pod };
  await createCard({ id: "ckad-a", ...card, readiness: "DRAFT", flagged: true });
  await createCard({ id: "ckad-b", ...card, readiness: "DRAFT" });
  await createCard({ id: "ckad-c", ...card, backText: undefined, flagged: true, ...knownByHeart });
  await createCard({ id: "ckad-d", ...card });

  await page.goto("/sources");

  const counts = attentionCounts(page, "CKAD Prep");
  await expect(counts).toHaveText(["2 flagged", "2 draft", "1 suggested known", "1 unhealthy"]);
  await expectLeftToRight(counts);
});

test("counts only the source's own cards", async ({ page }) => {
  await createSource(ckadPrep);
  await createSource(dockerBasics);
  await createCard({ id: "ckad-pod", sourceId: "ckad-prep", readiness: "READY", ...pod, flagged: true });
  await createCard({
    id: "docker-image",
    sourceId: "docker-basics",
    readiness: "READY",
    frontText: "What is an image?",
  });

  await page.goto("/sources");

  await expect(attentionCounts(page, "CKAD Prep")).toHaveText(["1 flagged"]);
  await expect(attentionCounts(page, "Docker Basics")).toHaveText(["1 unhealthy"]);
});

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
  const complete = { sourceId: "ckad-prep", readiness: "READY", ...pod };
  await createCard({ id: "ckad-flag", ...complete, flagged: true });
  await createCard({ id: "ckad-draft", ...complete, readiness: "DRAFT" });
  await createCard({ id: "ckad-known", ...complete, ...knownByHeart });
  await createCard({ id: "ckad-gap", ...complete, backText: undefined });
  await page.goto("/sources");
  await expect(attentionCounts(page, "CKAD Prep")).toHaveText([
    "1 flagged",
    "1 draft",
    "1 suggested known",
    "1 unhealthy",
  ]);

  for (const { reason, view, id } of [
    { reason: "1 flagged", view: "flag=flagged", id: "ckad-flag" },
    { reason: "1 draft", view: "readiness=draft", id: "ckad-draft" },
    { reason: "1 suggested known", view: "suggestion=known", id: "ckad-known" },
    { reason: "1 unhealthy", view: "health=unhealthy", id: "ckad-gap" },
  ]) {
    await attentionLink(page, "CKAD Prep", reason).click();

    await expect(page).toHaveURL(`/sources/ckad-prep/cards?${view}`);
    await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([{ ID: id }]);

    await page.goBack();
  }
});

test("a source without cards is all clear", async ({ page }) => {
  await createSource(goetheA1);

  await page.goto("/sources");

  await expectAllClear(page, "Goethe A1");
});

test("cards that need nothing leave a source all clear", async ({ page }) => {
  await createSource(ckadPrep);
  const card = { sourceId: "ckad-prep", ...pod };
  await createCard({ id: "ckad-pod", ...card, readiness: "READY", state: "NEW" });
  await createCard({ id: "ckad-node", ...card, readiness: "KNOWN", ...knownByHeart });
  await createCard({ id: "ckad-volume", ...card, readiness: "IN_REVIEW", backText: undefined });

  await page.goto("/sources");

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Cards", "Attention"]))
    .toEqual([{ Name: "CKAD Prep", Cards: "3", Attention: "All clear" }]);
  await expectAllClear(page, "CKAD Prep");
});

test("removing the last flag makes a source all clear", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ ...hund, flagged: true });
  await page.goto("/sources");

  await attentionLink(page, "Goethe A1", "1 flagged").click();
  await cardsTable(page).getByRole("row").filter({ hasText: "hund-kutya" }).click();
  await page.getByRole("button", { name: "Remove flag", exact: true }).click();
  await expect(page.getByText("Flag removed successfully", { exact: true })).toBeVisible();
  await goToSources(page);

  await expectAllClear(page, "Goethe A1");
});

test("marking the suggested cards as known makes a source all clear", async ({ page }) => {
  await createSource(ckadPrep);
  const card = { sourceId: "ckad-prep", readiness: "READY", ...pod, ...knownByHeart };
  await createCard({ id: "ckad-pod", ...card });
  await createCard({ id: "ckad-node", ...card });
  await page.goto("/sources");

  await attentionLink(page, "CKAD Prep", "2 suggested known").click();
  await cardsTable(page).getByRole("checkbox", { name: "Select all 2 cards", exact: true }).click();
  await page.getByRole("button", { name: "Mark 2 as known", exact: true }).click();
  await goToSources(page);

  await expect
    .poll(() => tableColumns(sourcesTable(page), ["Name", "Readiness", "Attention"]))
    .toEqual([{ Name: "CKAD Prep", Readiness: "Known 2", Attention: "All clear" }]);
  await expectAllClear(page, "CKAD Prep");
});

test("repairing a card lowers the unhealthy count", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(haus);
  await createVocabularyCard(baum);
  await page.goto("/sources");

  await chooseMissingGender(page, "Goethe A1", "2 unhealthy", "haus-luecke");
  await updateButton(page).click();
  await expect(page.getByText("Card updated successfully", { exact: true })).toBeVisible();
  await goToSources(page);

  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["1 unhealthy"]);
});

test("the unhealthy count follows a card repaired late", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard(haus);
  await createVocabularyCard(baum);
  await page.goto("/sources");
  await chooseMissingGender(page, "Goethe A1", "2 unhealthy", "haus-luecke");
  const save = await holdBack(page, "**/api/card?*");
  await updateButton(page).click();
  await goToSources(page);
  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["2 unhealthy"]);

  save();

  await expect(attentionCounts(page, "Goethe A1")).toHaveText(["1 unhealthy"]);
});

test("the flagged count follows a flag removed late", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ ...hund, flagged: true });
  await createVocabularyCard({ ...katze, flagged: true });
  const save = await holdBack(page, "**/api/card/flag?*");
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
  const save = await holdBack(page, "**/api/card/flag?*");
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
