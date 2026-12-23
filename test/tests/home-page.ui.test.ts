import { randomUUID } from "node:crypto";
import type { Page } from "@playwright/test";
import { expect, test } from "../fixtures.ts";
import { expectNoSidewaysScrolling } from "../app.ts";
import { createCard, createCardsWithStates, createStudySession } from "../db.ts";
import { whilePaused } from "../pod.ts";

/** The server answers 503 once its database pool gives up waiting (5 s). */
const untilGivenUp = { timeout: 15_000 };

const tile = (page: Page, name: string) => page.getByRole("group", { name, exact: true });

/** The titles of the state chips in a source's heading, in order. */
const chipTitles = (page: Page, name: string) =>
  page
    .getByRole("heading", { name })
    .getByTitle(/^(New|Learning|Review|Relearning)$/)
    .evaluateAll((chips) => chips.map((chip) => chip.getAttribute("title")));

test("displays welcome message", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Welcome to Learn Language", exact: true })).toBeVisible();
});

test("displays source list", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Goethe A1", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Goethe A2", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Goethe B1", exact: true })).toBeVisible();
});

test("due cards count by state", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);
  const tomorrow = new Date(now.getTime() + 86400000);

  const cardsToCreate = [
    { state: "NEW", count: 2, due_date: yesterday },
    { state: "REVIEW", count: 2, due_date: yesterday },
    { state: "LEARNING", count: 1, due_date: tomorrow },
    { state: "RELEARNING", count: 1, due_date: tomorrow },
  ];

  await createCardsWithStates("goethe-a1", cardsToCreate);

  await page.goto("/");
  await expect(page.getByTitle("New", { exact: true })).toContainText("2");
  await expect(page.getByTitle("Learning", { exact: true })).not.toBeVisible();
  await expect(page.getByTitle("Review", { exact: true })).toContainText("2");
  await expect(page.getByTitle("Relearning", { exact: true })).not.toBeVisible();
});

test("due cards limited to max 50", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);

  const cardsToCreate = [{ state: "NEW", count: 60, due_date: yesterday }];

  await createCardsWithStates("goethe-a1", cardsToCreate);

  await page.goto("/");
  await expect(page.getByTitle("New", { exact: true })).toContainText("50");
});

async function dueCardsLimitedToMax50MixedStates(page: Page) {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);

  const cardsToCreate = [
    { state: "NEW", count: 20, due_date: yesterday },
    { state: "LEARNING", count: 15, due_date: yesterday },
    { state: "REVIEW", count: 10, due_date: yesterday },
    { state: "RELEARNING", count: 25, due_date: yesterday },
  ];

  await new Promise((resolve) => setTimeout(resolve, 300));

  await createCardsWithStates("goethe-a1", cardsToCreate);

  await page.goto("/");

  const goetheA1Card = page.getByRole("heading", { name: "Goethe A1" });
  await expect(goetheA1Card).toBeVisible();

  await expect(goetheA1Card.getByTitle("New", { exact: true })).toContainText("20");
  await expect(goetheA1Card.getByTitle("Learning", { exact: true })).toContainText("15");
  await expect(goetheA1Card.getByTitle("Review", { exact: true })).toContainText("10");
  await expect(goetheA1Card.getByTitle("Relearning", { exact: true })).toContainText("5");
}

test("due cards limited to max 50 mixed states", async ({ page }) => {
  await dueCardsLimitedToMax50MixedStates(page);
});

test("due cards limited to max 50 mixed states @phone", async ({ page }) => {
  await dueCardsLimitedToMax50MixedStates(page);
  await expectNoSidewaysScrolling(page);
});

test("due card counts are independent per source when study session exists", async ({ page }) => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 86400000);

  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 3, due_date: yesterday }]);

  await createCardsWithStates("goethe-a2", [
    { state: "NEW", count: 2, due_date: yesterday },
    { state: "REVIEW", count: 1, due_date: yesterday },
  ]);

  const a1CardIds = Array.from({ length: 3 }, (_, i) => `goethe-a1_new_${i}`);
  await createStudySession({ sourceId: "goethe-a1", cardIds: a1CardIds });

  await page.goto("/");

  const goetheA1Card = page.getByRole("heading", { name: "Goethe A1" });
  await expect(goetheA1Card.getByTitle("New", { exact: true })).toContainText("3");

  const goetheA2Card = page.getByRole("heading", { name: "Goethe A2" });
  await expect(goetheA2Card.getByTitle("New", { exact: true })).toContainText("2");
  await expect(goetheA2Card.getByTitle("Review", { exact: true })).toContainText("1");
});

// Legacy's "today" is the test code's local day, which the browser shares on
// the legacy suite's UTC runners; the test code runs in UTC (playwright.config.ts).
test.describe(() => {
  test.use({ timezoneId: "UTC" });

  test("cards due later today are counted regardless of time of day", async ({ page }) => {
    const now = new Date();
    const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 0, 0);
    const startOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 1, 0, 0);

    await createCardsWithStates("goethe-a1", [
      { state: "NEW", count: 1, due_date: endOfToday },
      { state: "REVIEW", count: 1, due_date: startOfTomorrow },
    ]);

    await page.goto("/");

    const goetheA1Card = page.getByRole("heading", { name: "Goethe A1" });
    await expect(goetheA1Card.getByTitle("New", { exact: true })).toContainText("1");
    await expect(goetheA1Card.getByTitle("Review", { exact: true })).not.toBeVisible();
  });
});

test("in review cards not on home page", async ({ page }) => {
  await createCard({
    cardId: randomUUID(),
    sourceId: "goethe-a1",
    data: { word: "test", type: "NOUN", translation: { en: "test", hu: "teszt", ch: "test" } },
    readiness: "IN_REVIEW",
  });

  await createCard({
    cardId: randomUUID(),
    sourceId: "goethe-a1",
    data: { word: "test2", type: "NOUN", translation: { en: "test2", hu: "teszt2", ch: "test2" } },
    readiness: "READY",
  });

  await page.goto("/");
  await expect(page.getByTitle("New", { exact: true })).toContainText("1");
});

test("tiles follow the source list order", async ({ page }) => {
  await page.goto("/");

  const region = page.getByRole("region", { name: "Ungrouped sources" });
  const tiles = region.getByRole("group");
  const names = ["Goethe A1", "Goethe A2", "Goethe B1", "Grammar A1", "Speech A1"];
  await expect(tiles).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(tiles.nth(index)).toHaveAccessibleName(name);
    await expect(tiles.nth(index).getByRole("heading", { level: 2 })).toHaveText(name);
  }
  await expect(page.getByRole("heading", { name: "Ungrouped" })).toHaveCount(0);
});

const oneOfEachState = (due: Date) => [
  { state: "REVIEW", count: 1, due_date: due },
  { state: "NEW", count: 1, due_date: due },
  { state: "RELEARNING", count: 1, due_date: due },
  { state: "LEARNING", count: 1, due_date: due },
];

test("chips of a source without a session", async ({ page }) => {
  await createCardsWithStates("goethe-a1", oneOfEachState(new Date(Date.now() - 86400000)));

  await page.goto("/");

  await expect.poll(() => chipTitles(page, "Goethe A1")).toEqual(["Learning", "New", "Relearning", "Review"]);
});

test("chips of a source with a session", async ({ page }) => {
  await createCardsWithStates("goethe-a1", oneOfEachState(new Date(Date.now() - 86400000)));
  await createStudySession({
    sourceId: "goethe-a1",
    cardIds: ["goethe-a1_review_0", "goethe-a1_new_0", "goethe-a1_relearning_0", "goethe-a1_learning_0"],
  });

  await page.goto("/");

  await expect.poll(() => chipTitles(page, "Goethe A1")).toEqual(["New", "Relearning", "Learning", "Review"]);
});

test("tile with due cards opens the study page", async ({ page }) => {
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 1, due_date: new Date(Date.now() - 86400000) }]);

  await page.goto("/");
  await tile(page, "Goethe A1").getByRole("link").click();

  await expect(page).toHaveURL("/sources/goethe-a1/study");
  await expect(page.getByRole("button", { name: "Start study session" })).toBeVisible();
});

test("tile without due cards is disabled", async ({ page }) => {
  await page.goto("/");

  const link = tile(page, "Goethe A2").getByRole("link");
  await expect(link).toHaveAttribute("aria-disabled", "true");
  await expect(link).not.toHaveAttribute("href");
});

test("grading lowers the count", async ({ page }) => {
  await createCardsWithStates("goethe-a1", [{ state: "NEW", count: 2, due_date: new Date(Date.now() - 86400000) }]);

  await page.goto("/");
  await tile(page, "Goethe A1").getByRole("link").click();
  await page.getByRole("button", { name: "Start study session" }).click();

  const flashcard = page.getByRole("article", { name: "Flashcard" });
  await flashcard.getByRole("heading", { name: "teszt_new_0" }).click();
  await page.getByRole("button", { name: "Correct", exact: true }).click();
  await expect(flashcard.getByRole("heading", { name: "teszt_new_1" })).toBeVisible();

  await page.getByRole("link", { name: "Learn language" }).click();

  const goetheA1Card = page.getByRole("heading", { name: "Goethe A1" });
  await expect(goetheA1Card.getByTitle("New", { exact: true })).toHaveText("1");
  await expect(goetheA1Card.getByTitle("Learning", { exact: true })).toHaveText("1");
});

test("an overview that cannot load shows the welcome only", async ({ page }) => {
  await whilePaused("db", async () => {
    await page.goto("/");

    await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language" })).toBeVisible(untilGivenUp);
    await expect(page.getByText("Select a source to start learning:", { exact: true })).toBeVisible();
    await expect(page.getByText(/^An error occurred\. Http failure response for /)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Goethe A1" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Ungrouped sources" })).toHaveCount(0);
    await expect(page.getByRole("status", { name: "Loading study overview" })).toHaveCount(0);
  });
});

test("an overview that cannot reload hides the tiles it showed before", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Goethe A1", exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Profile menu" }).click();
  await page.getByRole("menuitem", { name: "Sources" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sources" })).toBeVisible();

  await whilePaused("db", async () => {
    await page.getByRole("link", { name: "Learn language" }).click();

    await expect(page.getByText(/^An error occurred\. Http failure response for /).first()).toBeVisible(untilGivenUp);
    await expect(page.getByRole("heading", { level: 1, name: "Welcome to Learn Language" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Goethe A1" })).toHaveCount(0);
    await expect(page.getByRole("region", { name: "Ungrouped sources" })).toHaveCount(0);
  });
});
