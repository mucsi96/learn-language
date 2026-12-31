import type { Locator, Page } from "@playwright/test";
import {
  chooseOption,
  edges,
  expectNoSidewaysScrolling,
  goWithinApp,
  sortDirections,
  tableColumns,
  tableData,
  timeZoneWhereItIs,
} from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardIds,
  createCard,
  createLearningPartner,
  createReviewLog,
  createSource,
  createStudySession,
  deleteCard,
  getCard,
  getReviewLogs,
  getStudySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const cardRow = (page: Page, id: string) => cardsTable(page).getByRole("row").filter({ hasText: id });
const rowCheckbox = (page: Page, id: string) =>
  cardRow(page, id).getByRole("checkbox", { name: "Select card", exact: true });
const selectedCheckboxes = (page: Page) =>
  cardsTable(page).getByRole("checkbox", { name: "Select card", exact: true, checked: true });
const selectAll = (page: Page, count: number) =>
  cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true });
const sortButton = (page: Page, header: string) =>
  cardsTable(page)
    .getByRole("columnheader", { name: header, exact: true })
    .getByRole("button", { name: header, exact: true });
const title = "Cards | Learn language";
const headers = ["ID", "Readiness", "State", "Stability", "Reps", "Lapses", "Streak", "Last review", "Score"];
const minute = 60 * 1000;
const day = 24 * 60 * minute;

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };

/** Adds a card ready to study to the source, by default new and due now. */
async function createReadyCard(
  sourceId: string,
  id: string,
  schedule: {
    state?: string;
    reps?: number;
    due?: Date;
    lastReview?: Date | null;
    stability?: number;
    lapses?: number;
  } = {},
): Promise<void> {
  await createCard({ id, sourceId, readiness: "READY", frontText: "Q", backText: "A", ...schedule });
}

/** The identifiers in the table's rows, from top to bottom. */
async function rowIds(page: Page): Promise<string[]> {
  return (await tableData(cardsTable(page))).map((row) => row.ID);
}

/** Waits for the table's headers, then checks that it has no rows. */
async function expectEmptyTable(page: Page): Promise<void> {
  // The selection column's header holds only its checkbox.
  await expect(cardsTable(page).getByRole("columnheader")).toHaveText(["", ...headers]);
  await expect.poll(() => tableData(cardsTable(page))).toEqual([]);
}

test("the Cards page opened by its address shows its title and table", async ({ page }) => {
  await createSource(goetheA1);

  await page.goto("/sources/goethe-a1/cards");

  await expect(page).toHaveTitle(title);
  await expect(cardsTable(page)).toBeVisible();
});

test("the Cards page survives a reload", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await page.goto("/sources/goethe-a1/cards");
  await expect(cardRow(page, "hund")).toBeVisible();

  await page.reload();

  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expect(page).toHaveTitle(title);
  await expect(cardRow(page, "hund")).toBeVisible();
});

test("lists each card's id, readiness, state and repetitions", async ({ page }) => {
  const now = new Date();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "test-card-1", { due: now });
  await createReadyCard("goethe-a1", "test-card-2", {
    state: "REVIEW",
    reps: 5,
    lastReview: now,
    due: new Date(now.getTime() + day),
  });

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "test-card-1",
        Readiness: "READY",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
      {
        ID: "test-card-2",
        Readiness: "READY",
        State: "REVIEW",
        Stability: "0d",
        Reps: "5",
        Lapses: "0",
        Streak: "",
        "Last review": "Today",
        Score: "",
      },
    ]);
  await expect(rowCheckbox(page, "test-card-1")).not.toBeChecked();
  await expect(rowCheckbox(page, "test-card-2")).not.toBeChecked();
});

test("shows each card's stability and lapses", async ({ page }) => {
  const start = Date.now();
  const lastReview = new Date(start - day);
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", {
    state: "REVIEW",
    reps: 6,
    stability: 12.4,
    lapses: 2,
    lastReview,
    due: new Date(start),
  });
  await createReadyCard("goethe-a1", "katze", {
    state: "REVIEW",
    reps: 3,
    stability: 12.5,
    lapses: 0,
    lastReview,
    due: new Date(start + 1000),
  });
  await createReadyCard("goethe-a1", "maus", {
    state: "LEARNING",
    reps: 1,
    stability: 0.4,
    lapses: 0,
    lastReview,
    due: new Date(start + 2000),
  });
  await createReadyCard("goethe-a1", "vogel", { due: new Date(start + 3000) });

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "hund",
        Readiness: "READY",
        State: "REVIEW",
        Stability: "12d",
        Reps: "6",
        Lapses: "2",
        Streak: "",
        "Last review": "Yesterday",
        Score: "",
      },
      {
        ID: "katze",
        Readiness: "READY",
        State: "REVIEW",
        Stability: "13d",
        Reps: "3",
        Lapses: "0",
        Streak: "",
        "Last review": "Yesterday",
        Score: "",
      },
      {
        ID: "maus",
        Readiness: "READY",
        State: "LEARNING",
        Stability: "0d",
        Reps: "1",
        Lapses: "0",
        Streak: "",
        "Last review": "Yesterday",
        Score: "",
      },
      {
        ID: "vogel",
        Readiness: "READY",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
    ]);
});

/** The words in the table's "Last review" column, by card identifier. */
async function lastReviews(page: Page): Promise<Record<string, string>> {
  const rows = await tableData(cardsTable(page));
  return Object.fromEntries(rows.map((row) => [row.ID, row["Last review"]]));
}

/** Adds Goethe A1 with a card tag-N for each N of `daysAgo`, last graded that many days ago, due in the given order. */
async function createCardsGradedDaysAgo(daysAgo: number[]): Promise<void> {
  const now = Date.now();
  await createSource(goetheA1);
  for (const [i, days] of daysAgo.entries()) {
    await createReadyCard("goethe-a1", `tag-${days}`, {
      state: "REVIEW",
      reps: 1,
      lastReview: new Date(now - days * day),
      due: new Date(now + i * minute),
    });
  }
}

test("tells recent reviews in days", async ({ page }) => {
  await createCardsGradedDaysAgo([0, 1, 2, 29]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => lastReviews(page))
    .toEqual({ "tag-0": "Today", "tag-1": "Yesterday", "tag-2": "2 days ago", "tag-29": "29 days ago" });
});

test("tells older reviews in months and years", async ({ page }) => {
  await createCardsGradedDaysAgo([30, 59, 60, 364, 365, 729, 730, 1095]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => lastReviews(page))
    .toEqual({
      "tag-30": "1 month ago",
      "tag-59": "1 month ago",
      "tag-60": "2 months ago",
      "tag-364": "12 months ago",
      "tag-365": "1 year ago",
      "tag-729": "1 year ago",
      "tag-730": "2 years ago",
      "tag-1095": "3 years ago",
    });
});

test.describe("in the time zone Europe/Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("counts the days since the last review in UTC", async ({ page }) => {
    const midnight = new Date().setUTCHours(0, 0, 0, 0);
    await createSource(goetheA1);
    // 23:59 UTC is already the next day in Budapest.
    await createReadyCard("goethe-a1", "spat", {
      state: "REVIEW",
      reps: 1,
      lastReview: new Date(midnight - 60_000),
    });
    await createReadyCard("goethe-a1", "fruh", { state: "REVIEW", reps: 1, lastReview: new Date(midnight) });

    await page.goto("/sources/goethe-a1/cards");

    await expect.poll(() => lastReviews(page)).toEqual({ spat: "Yesterday", fruh: "Today" });
  });
});

/** The numbers review logs store the ratings as. */
const again = 1;
const hard = 2;
const good = 3;
const easy = 4;

/**
 * Records a grading of the card at `review`, by default the learner's. The
 * schedule after it is the same for all, since the page does not show it.
 */
async function gradeOn(cardId: string, rating: number, review: Date, learningPartnerId?: number): Promise<void> {
  await createReviewLog({
    cardId,
    rating,
    review,
    learningPartnerId,
    state: "REVIEW",
    due: new Date(review.getTime() + 5 * day),
    stability: 10,
    difficulty: 5,
    elapsedDays: 1,
    scheduledDays: 5,
  });
}

/** Adds a card in review to Goethe A1, graded with `ratings`, earliest first, one a day, the latest today; by default due now. */
async function createCardGradedDaily(id: string, ratings: number[], due?: Date): Promise<void> {
  const now = Date.now();
  await createReadyCard("goethe-a1", id, { state: "REVIEW", reps: ratings.length, lastReview: new Date(now), due });
  for (const [i, rating] of ratings.entries()) {
    await gradeOn(id, rating, new Date(now - (ratings.length - 1 - i) * day));
  }
}

test("counts Hard as incorrect and Easy as correct", async ({ page }) => {
  await createSource(goetheA1);
  await createCardGradedDaily("leicht", [easy]);
  await createCardGradedDaily("schwer", [hard]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Streak", "Score"]))
    .toEqual([
      { ID: "leicht", Streak: "1", Score: "100%" },
      { ID: "schwer", Streak: "0", Score: "0%" },
    ]);
});

test("counts a learning partner's gradings too", async ({ page }) => {
  const now = Date.now();
  const alice = await createLearningPartner("Alice");
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { state: "REVIEW", reps: 2, lastReview: new Date(now - day) });
  await gradeOn("hund", again, new Date(now - 2 * day));
  await gradeOn("hund", good, new Date(now - day), alice);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Streak", "Score"]))
    .toEqual([{ ID: "hund", Streak: "1", Score: "50%" }]);
});

test("shows the repetitions and streak of a reviewed card", async ({ page }) => {
  const now = new Date();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "reviewed-card",
    sourcePageNumber: 9,
    word: "lernen",
    wordType: "VERB",
    english: "to learn",
    state: "REVIEW",
    reps: 3,
    lastReview: now,
  });
  await gradeOn("reviewed-card", good, now);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Reps", "Streak"]))
    .toEqual([{ ID: "reviewed-card", Reps: "3", Streak: "1" }]);
});

test("shows a streak of 0 after an incorrect grading", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "incorrect-streak-card",
    sourcePageNumber: 9,
    word: "schwer",
    wordType: "ADJECTIVE",
    english: "hard",
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
  });
  await gradeOn("incorrect-streak-card", good, new Date(now - minute));
  await gradeOn("incorrect-streak-card", again, new Date(now));

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Streak"]))
    .toEqual([{ ID: "incorrect-streak-card", Streak: "0" }]);
});

test("counts the latest correct gradings in a row", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "multi-streak-card",
    sourcePageNumber: 9,
    word: "gut",
    wordType: "ADJECTIVE",
    english: "good",
    state: "REVIEW",
    reps: 4,
    lastReview: new Date(now - minute),
  });
  await gradeOn("multi-streak-card", again, new Date(now - 4 * minute));
  await gradeOn("multi-streak-card", good, new Date(now - 3 * minute));
  await gradeOn("multi-streak-card", easy, new Date(now - 2 * minute));
  await gradeOn("multi-streak-card", good, new Date(now - minute));

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Streak"]))
    .toEqual([{ ID: "multi-streak-card", Streak: "3" }]);
});

test("shows a score of 100% when every grading was correct", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "score-card",
    sourcePageNumber: 9,
    word: "Punkt",
    wordType: "NOUN",
    english: "score",
    state: "REVIEW",
    reps: 3,
    lastReview: new Date(now),
  });
  await gradeOn("score-card", good, new Date(now - 2 * day));
  await gradeOn("score-card", easy, new Date(now - day));
  await gradeOn("score-card", good, new Date(now));

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Score"]))
    .toEqual([{ ID: "score-card", Score: "100%" }]);
});

test("weighs the latest grading as much as all earlier ones", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "mixed-score-card",
    sourcePageNumber: 9,
    word: "gemischt",
    wordType: "ADJECTIVE",
    english: "mixed",
    state: "REVIEW",
    reps: 3,
    lastReview: new Date(now),
  });
  await gradeOn("mixed-score-card", again, new Date(now - 2 * day));
  await gradeOn("mixed-score-card", good, new Date(now - day));
  await gradeOn("mixed-score-card", again, new Date(now));

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Score"]))
    .toEqual([{ ID: "mixed-score-card", Score: "25%" }]);
});

test("scores a card graded once by that grading alone", async ({ page }) => {
  await createSource(goetheA1);
  await createCardGradedDaily("hund", [good]);
  await createCardGradedDaily("katze", [again]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Score"]))
    .toEqual([
      { ID: "hund", Score: "100%" },
      { ID: "katze", Score: "0%" },
    ]);
});

test("rounds scores to a whole percentage", async ({ page }) => {
  await createSource(goetheA1);
  await createCardGradedDaily("hund", [good, again, again, good]);
  await createCardGradedDaily("katze", [good, again, again, again, good]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Score"]))
    .toEqual([
      { ID: "hund", Score: "67%" },
      { ID: "katze", Score: "63%" },
    ]);
});

test("leaves the history of a card never graded empty", async ({ page }) => {
  const history = ["ID", "Stability", "Reps", "Lapses", "Streak", "Last review", "Score"];
  const neverGraded = { Stability: "0d", Reps: "0", Lapses: "0", Streak: "", "Last review": "", Score: "" };
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "neu-karte");
  await createDraftCard("goethe-a1", "draft-card");

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => tableColumns(cardsTable(page), history)).toEqual([{ ID: "neu-karte", ...neverGraded }]);

  await page.goto("/sources/goethe-a1/cards?readiness=draft");

  await expect.poll(() => tableColumns(cardsTable(page), history)).toEqual([{ ID: "draft-card", ...neverGraded }]);
});

test("shows a grading in the table right away", async ({ page }) => {
  const lastReview = new Date(Date.now() - 5 * day);
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { state: "REVIEW", reps: 3, lapses: 0, stability: 5, lastReview });
  await gradeOn("hund", good, lastReview);
  const history = ["ID", "State", "Reps", "Lapses", "Streak", "Last review", "Score"];

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), history))
    .toEqual([
      { ID: "hund", State: "REVIEW", Reps: "3", Lapses: "0", Streak: "1", "Last review": "5 days ago", Score: "100%" },
    ]);

  // Only links in the app from here on: a reload would forget the list just shown.
  await page.getByRole("link", { name: "Learn language", exact: true }).click();
  await page
    .getByRole("list", { name: "Sources", exact: true })
    .getByRole("link", { name: "Goethe A1", exact: true })
    .click();
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await page.getByRole("region", { name: "Flashcard", exact: true }).click();
  const incorrect = page.getByRole("button", { name: "Incorrect", exact: true });
  await incorrect.click();
  // The button stays until the grading is saved.
  await expect(incorrect).toHaveCount(0);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/cards?*", async (route) => {
    await answering;
    await route.fallback();
  });
  await page.getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Cards", exact: true }).click();

  // Until the new history arrives, the outdated one is not shown.
  await expect(page.getByRole("status", { name: "Loading cards", exact: true })).toBeVisible();
  await expect(cardRow(page, "hund")).toHaveCount(0);

  answer();

  await expect
    .poll(() => tableColumns(cardsTable(page), history))
    .toEqual([
      { ID: "hund", State: "RELEARNING", Reps: "4", Lapses: "1", Streak: "0", "Last review": "Today", Score: "50%" },
    ]);
});

const explanations = [
  {
    header: "Stability",
    text: "Memory stability in days — how long until the recall probability drops to 90%. Higher means stronger memory.",
  },
  { header: "Reps", text: "Total number of successful reviews for this card." },
  {
    header: "Lapses",
    text: "Number of times this card was forgotten after previously being learned. High lapses indicate a leech card.",
  },
];

test("explains a column when its header is pointed at", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await page.goto("/sources/goethe-a1/cards");
  await expect(cardRow(page, "hund")).toBeVisible();

  for (const { header, text } of explanations) {
    await expect(page.getByText(text, { exact: true })).toHaveCount(0);
    await cardsTable(page).getByRole("columnheader", { name: header, exact: true }).hover();
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
});

test("explains a column when its header is focused with the keyboard", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await page.goto("/sources/goethe-a1/cards");
  await expect(cardRow(page, "hund")).toBeVisible();
  await sortButton(page, "State").focus();

  for (const { header, text } of explanations) {
    await page.keyboard.press("Tab");
    const explained = sortButton(page, header);
    await expect(explained).toBeFocused();
    await expect(explained).toHaveAccessibleDescription(text);
    await expect(page.getByText(text, { exact: true })).toBeVisible();
  }
});

test("lists only the source's own cards", async ({ page }) => {
  await createSource(goetheA1);
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createReadyCard("goethe-a1", "hund");
  await createReadyCard("goethe-a2", "katze");

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
});

test("a source without cards shows an empty table", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1" });

  await page.goto("/sources/ckad-prep/cards");

  await expectEmptyTable(page);
  await expect(selectAll(page, 0)).not.toBeChecked();
});

test("the Cards page of an unknown source shows an empty table", async ({ page }) => {
  await page.goto("/sources/no-such-source/cards");

  await expect(page).toHaveTitle(title);
  await expectEmptyTable(page);
});

test("every card of a large source can be reached without paging", async ({ page }) => {
  await createSource({ id: "big-deck", name: "Big Deck", languageLevel: "A1" });
  const ids = Array.from({ length: 250 }, (_, i) => `big-${String(i + 1).padStart(3, "0")}`);
  const start = Date.now() - day;
  // Inserted last-due first, so the order shown is not the order stored.
  for (const [i, id] of [...ids.entries()].reverse()) {
    await createReadyCard("big-deck", id, { due: new Date(start + i * 60_000) });
  }

  await page.goto("/sources/big-deck/cards");

  await expect.poll(() => rowIds(page)).toEqual(ids);
  const last = cardRow(page, "big-250");
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport();
  await expect(page.getByRole("navigation", { name: /pagination/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /next|previous|page \d/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /next|previous|page \d/i })).toHaveCount(0);
});

test("the Cards page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "test-card-1");

  await page.goto("/sources/goethe-a1/cards");

  const row = cardRow(page, "test-card-1");
  await expect(row).toBeVisible();
  await expectNoSidewaysScrolling(page);
  const reps = row.getByRole("cell").nth(5);
  await reps.scrollIntoViewIfNeeded();
  await expect(reps).toBeInViewport();
  await expect(reps).toHaveText("0");
  await expectNoSidewaysScrolling(page);
});

test("lists the earliest due card first", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "morgen", { due: new Date(now + day) });
  await createReadyCard("goethe-a1", "gestern", { due: new Date(now - day) });
  await createReadyCard("goethe-a1", "heute", { due: new Date(now) });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["gestern", "heute", "morgen"]);
});

test("cards due at the same moment are ordered by identifier", async ({ page }) => {
  const yesterday = new Date(Date.now() - day);
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "card-b", { due: yesterday });
  await createReadyCard("goethe-a1", "card-a", { due: yesterday });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["card-a", "card-b"]);
});

test("hides draft cards by default", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-card");
  await createReadyCard("goethe-a1", "ready-card");

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["ready-card"]);
});

test("the Cards page of a source with an empty identifier lists its cards", async ({ page }) => {
  await createSource({ id: "", name: "!?", languageLevel: "A1" });
  await createSource(goetheA1);
  await createReadyCard("", "empty-id-card");
  await createReadyCard("goethe-a1", "other-card");

  await page.goto("/sources//cards");

  await expect(page).toHaveTitle(title);
  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "empty-id-card",
        Readiness: "READY",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
    ]);
});

/** Adds a draft card to the source. */
async function createDraftCard(sourceId: string, id: string): Promise<void> {
  await createCard({ id, sourceId, readiness: "DRAFT", frontText: "Q", backText: "A" });
}

test("the draft view shows only draft cards", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-card");
  await createReadyCard("goethe-a1", "ready-card");

  await page.goto("/sources/goethe-a1/cards?readiness=draft");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "draft-card",
        Readiness: "DRAFT",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
    ]);
});

test("imported cards appear in the draft view", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await page.goto("/sources/ckad-prep/json");
  await page.getByRole("button", { name: "Import JSON", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import cards from JSON" });
  await dialog
    .getByRole("textbox", { name: "Cards JSON", exact: true })
    .fill('[{"id":"ckad-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]');
  await dialog.getByRole("button", { name: "Import 1 card", exact: true }).click();
  await expect(
    page
      .getByRole("region", { name: /^Notifications/ })
      .getByRole("listitem")
      .filter({ hasText: "Imported 1 cards as drafts" }),
  ).toBeVisible();

  await page.goto("/sources/ckad-prep/cards?readiness=draft");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "ckad-pod",
        Readiness: "DRAFT",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
    ]);

  await page.goto("/sources/ckad-prep/cards");

  await expectEmptyTable(page);
});

test("the draft view survives a reload", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-card");
  await createReadyCard("goethe-a1", "ready-card");
  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await expect.poll(() => rowIds(page)).toEqual(["draft-card"]);

  await page.reload();

  await expect(page).toHaveURL("/sources/goethe-a1/cards?readiness=draft");
  await expect(page).toHaveTitle(title);
  await expect.poll(() => rowIds(page)).toEqual(["draft-card"]);
});

test("clicking a draft card's row stays on the Cards page", async ({ page }) => {
  await createSource(goetheA1);
  await createDraftCard("goethe-a1", "draft-click-card");
  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await expect.poll(() => rowIds(page)).toEqual(["draft-click-card"]);

  await cardRow(page, "draft-click-card").click();

  await expect(page).toHaveTitle(title);
  await expect(page).toHaveURL("/sources/goethe-a1/cards?readiness=draft");
  await expect(cardRow(page, "draft-click-card")).toBeVisible();
  await expect.poll(() => rowIds(page)).toEqual(["draft-click-card"]);
});

/**
 * Adds Goethe A1 holding the ready vocabulary card click-card from page 9, for
 * the verb "klicken", and opens its Cards page.
 */
async function openClickCardSource(page: Page): Promise<void> {
  await createSource(goetheA1);
  await createCard({
    id: "click-card",
    sourceId: "goethe-a1",
    readiness: "READY",
    type: "VOCABULARY",
    sourcePageNumber: 9,
    data: {
      word: "klicken",
      wordType: "VERB",
      forms: [],
      translation: { hu: "kattintani", en: "to click", ch: "klicke" },
      examples: [],
    },
  });
  await page.goto("/sources/goethe-a1/cards");
  await expect.poll(async () => (await rowIds(page))[0]).toBe("click-card");
}

const editCardTitle = "Edit Card | Learn language";
const germanField = (page: Page) => page.getByRole("textbox", { name: "German translation", exact: true });

test("clicking a card's row opens its Edit Card page", async ({ page }) => {
  await openClickCardSource(page);

  await cardRow(page, "click-card").getByRole("cell", { name: "READY", exact: true }).click();

  await expect(page).toHaveTitle(editCardTitle);
  await expect(germanField(page)).toHaveValue("klicken");
});

test("pressing Enter on a card's row opens its Edit Card page", async ({ page }) => {
  await openClickCardSource(page);

  await cardRow(page, "click-card").focus();
  await page.keyboard.press("Enter");

  await expect(page).toHaveTitle(editCardTitle);
  await expect(germanField(page)).toHaveValue("klicken");
});

test("clicking a card's ID cell stays on the Cards page", async ({ page }) => {
  await openClickCardSource(page);

  await cardRow(page, "click-card").getByRole("cell", { name: "click-card", exact: true }).click();

  await expect(page).toHaveTitle(title);
  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expect(cardRow(page, "click-card")).toBeVisible();
});

test("clicking a card's checkbox only selects it", async ({ page }) => {
  await openClickCardSource(page);

  await rowCheckbox(page, "click-card").click();

  await expect(rowCheckbox(page, "click-card")).toBeChecked();
  await expect(page).toHaveTitle(title);
  await expect(page).toHaveURL("/sources/goethe-a1/cards");
});

test("going back from the Edit Card page returns to the Cards page", async ({ page }) => {
  await openClickCardSource(page);
  await cardRow(page, "click-card").getByRole("cell", { name: "READY", exact: true }).click();
  await expect(germanField(page)).toHaveValue("klicken");

  await page.goBack();

  await expect(page).toHaveTitle(title);
  await expect(cardRow(page, "click-card")).toBeVisible();
});

test("selects and deselects one card with its checkbox", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await createReadyCard("goethe-a1", "katze");
  await page.goto("/sources/goethe-a1/cards");

  await rowCheckbox(page, "hund").click();

  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(rowCheckbox(page, "katze")).not.toBeChecked();
  await expect(page).toHaveTitle(title);
  await expect(page).toHaveURL("/sources/goethe-a1/cards");

  await rowCheckbox(page, "hund").click();

  await expect(selectedCheckboxes(page)).toHaveCount(0);
});

test("the header checkbox selects every card", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "select-all-1");
  await createReadyCard("goethe-a1", "select-all-2");
  await createReadyCard("goethe-a1", "select-all-3");

  await page.goto("/sources/goethe-a1/cards");

  await expect(selectAll(page, 3)).toBeVisible();

  await selectAll(page, 3).click();

  await expect(selectAll(page, 3)).toBeChecked();
  await expect(rowCheckbox(page, "select-all-1")).toBeChecked();
  await expect(rowCheckbox(page, "select-all-2")).toBeChecked();
  await expect(rowCheckbox(page, "select-all-3")).toBeChecked();
  await expect(selectedCheckboxes(page)).toHaveCount(3);
});

test("the header checkbox deselects every card", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "deselect-1");
  await createReadyCard("goethe-a1", "deselect-2");

  await page.goto("/sources/goethe-a1/cards");

  await expect(selectAll(page, 2)).toBeVisible();

  await selectAll(page, 2).click();

  await expect(selectedCheckboxes(page)).toHaveCount(2);

  await selectAll(page, 2).click();

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(selectAll(page, 2)).not.toBeChecked();
});

test("a partly checked header checkbox clears the selection", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await createReadyCard("goethe-a1", "katze");
  await createReadyCard("goethe-a1", "maus");
  await page.goto("/sources/goethe-a1/cards");

  await rowCheckbox(page, "hund").click();

  await expect(selectAll(page, 3)).toBeChecked({ indeterminate: true });

  await selectAll(page, 3).click();

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(selectAll(page, 3)).not.toBeChecked();
});

const filterSelect = (page: Page, name: string) =>
  page
    .getByRole("group", { name: "Card filters", exact: true })
    .getByRole("combobox", { name, exact: true });
const stateFilter = (page: Page) => filterSelect(page, "Filter by state");
const lastReviewFilter = (page: Page) => filterSelect(page, "Filter by last review time");
const reviewScoreFilter = (page: Page) => filterSelect(page, "Filter by review score");
const readinessFilter = (page: Page) => filterSelect(page, "Filter by readiness");

test("filters the cards by learning state", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "filter-new", { due: new Date(now) });
  await createReadyCard("goethe-a1", "filter-review", { state: "REVIEW", reps: 3, due: new Date(now + day) });

  await page.goto("/sources/goethe-a1/cards");

  await expect(stateFilter(page)).toHaveText("All");
  await expect.poll(() => rowIds(page)).toEqual(["filter-new", "filter-review"]);

  await chooseOption(page, stateFilter(page), "NEW");

  await expect.poll(() => rowIds(page)).toEqual(["filter-new"]);

  await chooseOption(page, stateFilter(page), "All");

  await expect.poll(() => rowIds(page)).toEqual(["filter-new", "filter-review"]);
});

test("filters the cards by each learning state", async ({ page }) => {
  const start = Date.now() - day;
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "new-card",
    word: "neu",
    wordType: "ADJECTIVE",
    english: "new",
    state: "NEW",
    due: new Date(start),
  });
  await createVocabularyCard({
    id: "review-card",
    word: "alt",
    wordType: "ADJECTIVE",
    english: "old",
    state: "REVIEW",
    reps: 3,
    due: new Date(start + minute),
  });
  await createReadyCard("goethe-a1", "learning-card", { state: "LEARNING", due: new Date(start + 2 * minute) });
  await createReadyCard("goethe-a1", "relearning-card", { state: "RELEARNING", due: new Date(start + 3 * minute) });

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => rowIds(page))
    .toEqual(["new-card", "review-card", "learning-card", "relearning-card"]);

  for (const [state, id] of [
    ["NEW", "new-card"],
    ["LEARNING", "learning-card"],
    ["REVIEW", "review-card"],
    ["RELEARNING", "relearning-card"],
  ]) {
    await chooseOption(page, stateFilter(page), state);

    await expect.poll(() => rowIds(page)).toEqual([id]);
  }
});

test("coming back from a card resets the filters", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { due: new Date(now) });
  await createReadyCard("goethe-a1", "katze", { state: "REVIEW", reps: 1, due: new Date(now + day) });
  await page.goto("/sources/goethe-a1/cards");
  await chooseOption(page, stateFilter(page), "NEW");
  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
  await cardRow(page, "hund").getByRole("cell", { name: "READY", exact: true }).click();
  await expect(page).toHaveTitle(editCardTitle);

  await page.goBack();

  await expect(stateFilter(page)).toHaveText("All");
  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
});

/** Switches each of the options of the "Readiness" filter on or off, then closes its list. */
async function chooseReadiness(page: Page, ...options: string[]): Promise<void> {
  await readinessFilter(page).click();
  for (const option of options) {
    await page.getByRole("option", { name: option, exact: true }).click();
  }
  await closeReadinessFilter(page);
}

/** Checks which options of the "Readiness" filter are chosen, among all it offers. */
async function expectChosenReadiness(page: Page, chosen: string[]): Promise<void> {
  await readinessFilter(page).click();
  await expect(page.getByRole("option")).toHaveText(["DRAFT", "READY", "IN REVIEW", "REVIEWED", "KNOWN"]);
  await expect(page.getByRole("option", { selected: true })).toHaveText(chosen);
  await closeReadinessFilter(page);
}

/** The rest of the page is hidden from assistive technology until the list is closed. */
async function closeReadinessFilter(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
}

/** Adds Goethe A1 with a new card for each entry, by identifier, due a minute apart in the given order. */
async function createCardsByReadiness(
  readinessById: Record<string, string>,
  { flagged = false }: { flagged?: boolean } = {},
): Promise<void> {
  const start = Date.now() - day;
  await createSource(goetheA1);
  for (const [i, [id, readiness]] of Object.entries(readinessById).entries()) {
    await createCard({
      id,
      sourceId: "goethe-a1",
      readiness,
      frontText: "Q",
      backText: "A",
      due: new Date(start + i * minute),
      flagged,
    });
  }
}

test("shows each card's own readiness", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", katze: "IN_REVIEW", maus: "REVIEWED", vogel: "KNOWN" });

  await page.goto("/sources/goethe-a1/cards");
  await chooseReadiness(page, "KNOWN");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([
      { ID: "hund", Readiness: "READY" },
      { ID: "katze", Readiness: "IN REVIEW" },
      { ID: "maus", Readiness: "REVIEWED" },
      { ID: "vogel", Readiness: "KNOWN" },
    ]);
});

test("shows ready, in review and reviewed cards by default", async ({ page }) => {
  await createCardsByReadiness({
    entwurf: "DRAFT",
    hund: "READY",
    katze: "IN_REVIEW",
    maus: "REVIEWED",
    vogel: "KNOWN",
  });

  await page.goto("/sources/goethe-a1/cards");

  await expectChosenReadiness(page, ["READY", "IN REVIEW", "REVIEWED"]);
  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze", "maus"]);
});

test("an unknown view is the default view", async ({ page }) => {
  await createCardsByReadiness({ "draft-card": "DRAFT", "ready-card": "READY" });

  await page.goto("/sources/goethe-a1/cards?flag=nonsense");

  await expectChosenReadiness(page, ["READY", "IN REVIEW", "REVIEWED"]);
  await expect.poll(() => rowIds(page)).toEqual(["ready-card"]);
});

test("the draft view starts with only drafts chosen", async ({ page }) => {
  await createCardsByReadiness({ "draft-card": "DRAFT", "ready-card": "READY" });

  await page.goto("/sources/goethe-a1/cards?readiness=draft");

  await expectChosenReadiness(page, ["DRAFT"]);

  await chooseReadiness(page, "READY");

  await expect.poll(() => rowIds(page)).toEqual(["draft-card", "ready-card"]);
});

test("filters the cards by readiness", async ({ page }) => {
  const start = Date.now() - day;
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "ready-card",
    word: "bereit",
    wordType: "ADJECTIVE",
    english: "ready",
    due: new Date(start),
  });
  await createVocabularyCard({
    id: "known-card",
    readiness: "KNOWN",
    word: "bekannt",
    wordType: "ADJECTIVE",
    english: "known",
    due: new Date(start + minute),
  });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toEqual(["ready-card"]);

  await chooseReadiness(page, "KNOWN");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([
      { ID: "ready-card", Readiness: "READY" },
      { ID: "known-card", Readiness: "KNOWN" },
    ]);
});

test("narrows the cards down to one readiness", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", katze: "IN_REVIEW", maus: "REVIEWED" });

  await page.goto("/sources/goethe-a1/cards");
  await chooseReadiness(page, "READY", "REVIEWED");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([{ ID: "katze", Readiness: "IN REVIEW" }]);
});

test("shows every card with no or every readiness chosen", async ({ page }) => {
  const everyCard = ["entwurf", "hund", "katze", "maus", "vogel"];
  await createCardsByReadiness({
    entwurf: "DRAFT",
    hund: "READY",
    katze: "IN_REVIEW",
    maus: "REVIEWED",
    vogel: "KNOWN",
  });

  await page.goto("/sources/goethe-a1/cards");
  await chooseReadiness(page, "READY", "IN REVIEW", "REVIEWED");

  await expect(readinessFilter(page)).toHaveText("All");
  await expect.poll(() => rowIds(page)).toEqual(everyCard);

  await chooseReadiness(page, "DRAFT", "READY", "IN REVIEW", "REVIEWED", "KNOWN");

  await expectChosenReadiness(page, ["DRAFT", "READY", "IN REVIEW", "REVIEWED", "KNOWN"]);
  await expect.poll(() => rowIds(page)).toEqual(everyCard);
});

test.describe("where it is noon", () => {
  // A minute ago is then always today, and whole days ago never cross a midnight or a clock change.
  test.use({ timezoneId: timeZoneWhereItIs(12).timezoneId });

  test("filters the cards by last review time", async ({ page }) => {
    const now = Date.now();
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "recent-card",
      word: "heute",
      wordType: "ADVERB",
      english: "today",
      state: "REVIEW",
      reps: 2,
      lastReview: new Date(now - minute),
      due: new Date(now),
    });
    await createVocabularyCard({
      id: "old-card",
      word: "gestern",
      wordType: "ADVERB",
      english: "yesterday",
      state: "REVIEW",
      reps: 4,
      lastReview: new Date(now - 60 * day),
      due: new Date(now + minute),
    });

    await page.goto("/sources/goethe-a1/cards");

    await expect(lastReviewFilter(page)).toHaveText("All");
    await expect.poll(() => rowIds(page)).toEqual(["recent-card", "old-card"]);

    await lastReviewFilter(page).click();
    await expect(page.getByRole("option")).toHaveText([
      "All",
      "Today",
      "Last 3 days",
      "Last 7 days",
      "Last 30 days",
      "Last 90 days",
    ]);
    await page.getByRole("option", { name: "Today", exact: true }).click();

    await expect(lastReviewFilter(page)).toHaveText("Today");
    await expect.poll(() => rowIds(page)).toEqual(["recent-card"]);
  });

  test("each last review period includes its earliest day", async ({ page }) => {
    await createCardsGradedDaysAgo([0, 3, 4, 7, 8, 30, 31, 90, 91]);
    await createReadyCard("goethe-a1", "neu-karte", { due: new Date(Date.now() + day) });

    await page.goto("/sources/goethe-a1/cards");

    for (const [period, ids] of [
      ["Last 3 days", ["tag-0", "tag-3"]],
      ["Last 7 days", ["tag-0", "tag-3", "tag-4", "tag-7"]],
      ["Last 30 days", ["tag-0", "tag-3", "tag-4", "tag-7", "tag-8", "tag-30"]],
      ["Last 90 days", ["tag-0", "tag-3", "tag-4", "tag-7", "tag-8", "tag-30", "tag-31", "tag-90"]],
      [
        "All",
        ["tag-0", "tag-3", "tag-4", "tag-7", "tag-8", "tag-30", "tag-31", "tag-90", "tag-91", "neu-karte"],
      ],
    ] as const) {
      await chooseOption(page, lastReviewFilter(page), period);

      await expect.poll(() => rowIds(page)).toEqual(ids);
    }
  });

  test("changing any filter clears the selection", async ({ page }) => {
    const now = Date.now();
    await createSource(goetheA1);
    await createCardGradedDaily("hund", [good], new Date(now));
    await createCardGradedDaily("katze", [good], new Date(now + minute));

    await page.goto("/sources/goethe-a1/cards");

    for (const changeFilter of [
      () => chooseReadiness(page, "KNOWN"),
      () => chooseOption(page, lastReviewFilter(page), "Today"),
      () => chooseOption(page, reviewScoreFilter(page), "100%"),
    ]) {
      await selectAll(page, 2).click();
      await expect(selectedCheckboxes(page)).toHaveCount(2);

      await changeFilter();

      await expect(selectedCheckboxes(page)).toHaveCount(0);
      await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
    }

    await selectAll(page, 2).click();
    await expect(selectedCheckboxes(page)).toHaveCount(2);

    await idFilter(page).fill("hund");

    await expect.poll(() => rowIds(page)).toEqual(["hund"]);
    await expect(selectedCheckboxes(page)).toHaveCount(0);
  });
});

test.describe("at noon in Europe/Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("today starts at the learner's midnight in the last review filter", async ({ page }) => {
    await page.clock.setFixedTime("2026-03-05T12:00:00+01:00");
    await createSource(goetheA1);
    // Midnight in Budapest is 23:00 UTC of the day before.
    await createReadyCard("goethe-a1", "fruh", {
      state: "REVIEW",
      reps: 1,
      lastReview: new Date("2026-03-05T00:00:00+01:00"),
    });
    await createReadyCard("goethe-a1", "spat", {
      state: "REVIEW",
      reps: 1,
      lastReview: new Date("2026-03-04T23:59:00+01:00"),
    });

    await page.goto("/sources/goethe-a1/cards");
    await chooseOption(page, lastReviewFilter(page), "Today");

    await expect.poll(() => rowIds(page)).toEqual(["fruh"]);
  });
});

test("filters the cards by review score", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "high-score-card",
    word: "gut",
    wordType: "ADJECTIVE",
    english: "good",
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
    due: new Date(now),
  });
  await gradeOn("high-score-card", good, new Date(now - day));
  await gradeOn("high-score-card", easy, new Date(now));
  await createVocabularyCard({
    id: "low-score-card",
    word: "schlecht",
    wordType: "ADJECTIVE",
    english: "bad",
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
    due: new Date(now + minute),
  });
  await gradeOn("low-score-card", again, new Date(now - day));
  await gradeOn("low-score-card", again, new Date(now));

  await page.goto("/sources/goethe-a1/cards");

  await expect(reviewScoreFilter(page)).toHaveText("All");
  await expect.poll(() => rowIds(page)).toEqual(["high-score-card", "low-score-card"]);

  await reviewScoreFilter(page).click();
  await expect(page.getByRole("option")).toHaveText([
    "All",
    "0% - 50%",
    "51% - 75%",
    "76% - 90%",
    "91% - 95%",
    "96% - 99%",
    "100%",
  ]);
  await page.getByRole("option", { name: "100%", exact: true }).click();

  await expect(reviewScoreFilter(page)).toHaveText("100%");
  await expect.poll(() => rowIds(page)).toEqual(["high-score-card"]);
});

test("each review score band includes both its ends", async ({ page }) => {
  const start = Date.now();
  const goods = (count: number) => Array<number>(count).fill(good);
  await createSource(goetheA1);
  for (const [i, [id, ratings]] of Object.entries({
    "score-0": [again],
    "score-50": [good, again],
    "score-75": [good, again, good],
    "score-83": [good, good, again, good],
    "score-95": [again, ...goods(9), good],
    "score-98": [again, ...goods(24), good],
    "score-100": [good],
  }).entries()) {
    await createCardGradedDaily(id, ratings, new Date(start + i * minute));
  }
  await createReadyCard("goethe-a1", "neu-karte", { due: new Date(start + day) });

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Score"]))
    .toEqual([
      { ID: "score-0", Score: "0%" },
      { ID: "score-50", Score: "50%" },
      { ID: "score-75", Score: "75%" },
      { ID: "score-83", Score: "83%" },
      { ID: "score-95", Score: "95%" },
      { ID: "score-98", Score: "98%" },
      { ID: "score-100", Score: "100%" },
      { ID: "neu-karte", Score: "" },
    ]);

  for (const [band, ids] of [
    ["0% - 50%", ["score-0", "score-50"]],
    ["51% - 75%", ["score-75"]],
    ["76% - 90%", ["score-83"]],
    ["91% - 95%", ["score-95"]],
    ["96% - 99%", ["score-98"]],
    ["100%", ["score-100"]],
    ["All", ["score-0", "score-50", "score-75", "score-83", "score-95", "score-98", "score-100", "neu-karte"]],
  ] as const) {
    await chooseOption(page, reviewScoreFilter(page), band);

    await expect.poll(() => rowIds(page)).toEqual(ids);
  }
});

const idFilter = (page: Page) =>
  page
    .getByRole("group", { name: "Card filters", exact: true })
    .getByRole("textbox", { name: "Filter by ID", exact: true });

test("filters the cards by ID", async ({ page }) => {
  const start = Date.now() - day;
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abc-card",
    word: "Tisch",
    wordType: "NOUN",
    english: "table",
    due: new Date(start),
  });
  await createVocabularyCard({
    id: "xyz-card",
    word: "Stuhl",
    wordType: "NOUN",
    english: "chair",
    due: new Date(start + minute),
  });

  await page.goto("/sources/goethe-a1/cards");

  await expect(idFilter(page)).toHaveValue("");
  await expect.poll(() => rowIds(page)).toEqual(["abc-card", "xyz-card"]);

  await idFilter(page).fill("xyz");

  await expect.poll(() => rowIds(page)).toEqual(["xyz-card"]);

  await idFilter(page).clear();

  await expect.poll(() => rowIds(page)).toEqual(["abc-card", "xyz-card"]);
});

test("finds any part of an ID in any case", async ({ page }) => {
  await createCardsByReadiness({ "Hund-kutya": "READY", "wachhund-1": "READY", "katze-macska": "READY" });

  await page.goto("/sources/goethe-a1/cards");
  await idFilter(page).fill("HUND");

  await expect.poll(() => rowIds(page)).toEqual(["Hund-kutya", "wachhund-1"]);
});

test("takes special characters in the ID filter literally", async ({ page }) => {
  await createCardsByReadiness({ ckad_pod: "READY", "ckad-pod": "READY" });

  await page.goto("/sources/goethe-a1/cards");
  await idFilter(page).fill("ckad_");

  await expect.poll(() => rowIds(page)).toEqual(["ckad_pod"]);
});

test("only spaces in the ID filter show every card", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", katze: "READY" });

  await page.goto("/sources/goethe-a1/cards");
  await idFilter(page).fill("  ");

  await expect(idFilter(page)).toHaveValue("  ");
  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
});

test("narrows the table down with several filters together", async ({ page }) => {
  const start = Date.now();
  await createSource(goetheA1);
  await createCardGradedDaily("haus-1", [good], new Date(start));
  await createCardGradedDaily("haus-2", [again], new Date(start + minute));
  await createCardGradedDaily("baum-1", [good], new Date(start + 2 * minute));

  await page.goto("/sources/goethe-a1/cards");
  await idFilter(page).fill("haus");
  await chooseOption(page, reviewScoreFilter(page), "100%");

  await expect.poll(() => rowIds(page)).toEqual(["haus-1"]);

  await chooseOption(page, stateFilter(page), "NEW");

  await expectEmptyTable(page);
  await expect(selectAll(page, 0)).not.toBeChecked();
});

test("a reload resets the filters", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { due: new Date(now) });
  await createReadyCard("goethe-a1", "katze", { state: "REVIEW", reps: 1, due: new Date(now + day) });
  await page.goto("/sources/goethe-a1/cards");
  await chooseOption(page, stateFilter(page), "NEW");
  await idFilter(page).fill("hund");
  await expect.poll(() => rowIds(page)).toEqual(["hund"]);

  await page.reload();

  await expect(stateFilter(page)).toHaveText("All");
  await expect(lastReviewFilter(page)).toHaveText("All");
  await expect(reviewScoreFilter(page)).toHaveText("All");
  await expect(idFilter(page)).toHaveValue("");
  await expectChosenReadiness(page, ["READY", "IN REVIEW", "REVIEWED"]);
  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
});

test("a reload resets the filters of the unhealthy view", async ({ page }) => {
  const start = Date.now() - day;
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "hund",
    word: "Hund",
    wordType: "NOUN",
    hungarian: "kutya",
    english: "dog",
    swissGerman: "Hund",
    due: new Date(start),
  });
  await createVocabularyCard({
    id: "vogel",
    readiness: "KNOWN",
    word: "Vogel",
    wordType: "NOUN",
    hungarian: "madár",
    english: "bird",
    swissGerman: "Vogel",
    due: new Date(start + minute),
  });
  await page.goto("/sources/goethe-a1/cards?health=unhealthy");
  await chooseReadiness(page, "KNOWN");
  await expect.poll(() => rowIds(page)).toEqual(["vogel"]);

  await page.reload();

  await expectChosenReadiness(page, []);
  await expect.poll(() => rowIds(page)).toEqual(["hund", "vogel"]);
});

test("a reload resets the filters of the flagged view", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", vogel: "KNOWN" }, { flagged: true });
  await page.goto("/sources/goethe-a1/cards?flag=flagged");
  await chooseReadiness(page, "KNOWN");
  await expect.poll(() => rowIds(page)).toEqual(["vogel"]);

  await page.reload();

  await expectChosenReadiness(page, []);
  await expect.poll(() => rowIds(page)).toEqual(["hund", "vogel"]);
});

test("the filters fit a phone screen", async ({ page }) => {
  const now = Date.now();
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { due: new Date(now) });
  await createReadyCard("goethe-a1", "katze", { due: new Date(now + minute) });

  await page.goto("/sources/goethe-a1/cards");

  for (const filter of [
    readinessFilter(page),
    stateFilter(page),
    lastReviewFilter(page),
    reviewScoreFilter(page),
    idFilter(page),
  ]) {
    await expect(filter).toBeVisible();
    const { left, right } = await edges(filter);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(390);
  }
  await expectNoSidewaysScrolling(page);

  await idFilter(page).fill("katze");

  await expect.poll(() => rowIds(page)).toEqual(["katze"]);
});

test("filtered cards keep their order", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "haus-a", { due: new Date(now + day) });
  await createReadyCard("goethe-a1", "baum-1", { due: new Date(now) });
  await createReadyCard("goethe-a1", "haus-b", { due: new Date(now - day) });

  await page.goto("/sources/goethe-a1/cards");
  await idFilter(page).fill("haus");

  await expect.poll(() => rowIds(page)).toEqual(["haus-b", "haus-a"]);
});

test("filters every card of a large source without scrolling", async ({ page }) => {
  await createSource({ id: "big-deck", name: "Big Deck", languageLevel: "A1" });
  const start = Date.now() - day;
  for (let i = 1; i <= 250; i++) {
    await createReadyCard("big-deck", `big-${String(i).padStart(3, "0")}`, { due: new Date(start + i * minute) });
  }

  await page.goto("/sources/big-deck/cards");
  await idFilter(page).fill("big-25");

  await expect.poll(() => rowIds(page)).toEqual(["big-250"]);
  await expect(selectAll(page, 1)).toBeVisible();
});

test("select all covers only the cards matching every filter", async ({ page }) => {
  const start = Date.now() - day;
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "haus-1", { due: new Date(start) });
  await createReadyCard("goethe-a1", "haus-2", { due: new Date(start + minute) });
  await createReadyCard("goethe-a1", "haus-3", { state: "REVIEW", reps: 1, due: new Date(start + 2 * minute) });
  await createReadyCard("goethe-a1", "baum-1", { due: new Date(start + 3 * minute) });

  await page.goto("/sources/goethe-a1/cards");
  await chooseOption(page, stateFilter(page), "NEW");
  await idFilter(page).fill("haus");

  await expect(selectAll(page, 2)).toBeVisible();

  await selectAll(page, 2).click();

  await expect.poll(() => rowIds(page)).toEqual(["haus-1", "haus-2"]);
  await expect(rowCheckbox(page, "haus-1")).toBeChecked();
  await expect(rowCheckbox(page, "haus-2")).toBeChecked();
  await expect(selectedCheckboxes(page)).toHaveCount(2);
});

test("select all selects only the filtered cards", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "filter-select-new", { due: new Date(now) });
  await createReadyCard("goethe-a1", "filter-select-review", {
    state: "REVIEW",
    reps: 3,
    due: new Date(now + day),
  });

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => rowIds(page)).toHaveLength(2);

  await chooseOption(page, stateFilter(page), "NEW");

  await expect.poll(() => rowIds(page)).toEqual(["filter-select-new"]);
  await expect(selectAll(page, 1)).toBeVisible();

  await selectAll(page, 1).click();

  await expect(selectedCheckboxes(page)).toHaveCount(1);
  await expect(rowCheckbox(page, "filter-select-new")).toBeChecked();

  await chooseOption(page, stateFilter(page), "All");

  await expect(rowCheckbox(page, "filter-select-review")).not.toBeChecked();
});

test("changing the state filter clears the selection", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "reset-select-1", { due: new Date(now) });
  await createReadyCard("goethe-a1", "reset-select-2", { state: "REVIEW", reps: 2, due: new Date(now + day) });

  await page.goto("/sources/goethe-a1/cards");
  await selectAll(page, 2).click();

  await expect(selectedCheckboxes(page)).toHaveCount(2);

  await chooseOption(page, stateFilter(page), "NEW");

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "reset-select-1")).not.toBeChecked();
  await expect(selectAll(page, 1)).not.toBeChecked();
});

test("switching the view clears the selection", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus-luecke",
    word: "Haus",
    wordType: "NOUN",
    hungarian: "ház",
    english: "house",
    swissGerman: "Huus",
  });
  await page.goto("/sources/goethe-a1/cards");
  await expect.poll(() => rowIds(page)).toEqual(["haus-luecke"]);
  // Switches within the running app, so going back doesn't load the page
  // afresh, which would clear any selection.
  await goWithinApp(page, "/sources/goethe-a1/cards?health=unhealthy");
  await expectChosenReadiness(page, []);

  await rowCheckbox(page, "haus-luecke").click();

  await expect(selectedCheckboxes(page)).toHaveCount(1);

  await page.goBack();

  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expectChosenReadiness(page, ["READY", "IN REVIEW", "REVIEWED"]);
  await expect.poll(() => rowIds(page)).toEqual(["haus-luecke"]);
  await expect(selectedCheckboxes(page)).toHaveCount(0);
});

test("leaving the flagged view clears the selection", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY" }, { flagged: true });
  await page.goto("/sources/goethe-a1/cards");
  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
  // Within the running app, as in the test above.
  await goWithinApp(page, "/sources/goethe-a1/cards?flag=flagged");
  await expectChosenReadiness(page, []);

  await rowCheckbox(page, "hund").click();

  await expect(selectedCheckboxes(page)).toHaveCount(1);

  await page.goBack();

  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expectChosenReadiness(page, ["READY", "IN REVIEW", "REVIEWED"]);
  await expect.poll(() => rowIds(page)).toEqual(["hund"]);
  await expect(selectedCheckboxes(page)).toHaveCount(0);
});

const completeButton = (page: Page) => page.getByRole("button", { name: "Complete draft cards", exact: true });
const progressDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Cards", exact: true });
const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });

const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/** Adds the draft simple cards to the source, due a minute apart in the given order. */
async function createDrafts(
  sourceId: string,
  cards: { id: string; frontText?: string; backText?: string }[],
): Promise<void> {
  const start = Date.now() - day;
  for (const [i, { id, frontText = "Q", backText = "A" }] of cards.entries()) {
    await createCard({ id, sourceId, readiness: "DRAFT", frontText, backText, due: new Date(start + i * 60_000) });
  }
}

/** Closes the progress dialog, which hides the page behind it, once all cards are finished. */
async function closeProgress(page: Page): Promise<void> {
  await progressDialog(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect(progressDialog(page)).toHaveCount(0);
}

/** Opens the draft view of the source's Cards page and waits for its rows. */
async function openDraftView(page: Page, sourceId: string, ids: string[]): Promise<void> {
  await page.goto(`/sources/${sourceId}/cards?readiness=draft`);
  await expect.poll(() => rowIds(page)).toEqual(ids);
}

test("selecting a ready card offers no completion", async ({ page }) => {
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "non-draft-card");

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(async () => (await rowIds(page))[0]).toBe("non-draft-card");

  await rowCheckbox(page, "non-draft-card").click();

  await expect(rowCheckbox(page, "non-draft-card")).toBeChecked();
  await expect(completeButton(page)).toHaveCount(0);
});

test("selecting drafts offers completing them with their count", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }, { id: "ckad-service" }, { id: "ckad-deployment" }]);
  await openDraftView(page, "ckad-prep", ["ckad-pod", "ckad-service", "ckad-deployment"]);

  await expect(completeButton(page)).toHaveCount(0);

  await rowCheckbox(page, "ckad-pod").click();

  await expect(completeButton(page)).toHaveText("Complete 1 cards");

  await rowCheckbox(page, "ckad-service").click();

  await expect(completeButton(page)).toHaveText("Complete 2 cards");

  await rowCheckbox(page, "ckad-pod").click();
  await rowCheckbox(page, "ckad-service").click();

  await expect(completeButton(page)).toHaveCount(0);
});

test("select all includes cards not scrolled to yet", async ({ page }) => {
  await createSource({ id: "big-deck", name: "Big Deck", languageLevel: "A1" });
  const ids = Array.from({ length: 250 }, (_, i) => `big-${String(i + 1).padStart(3, "0")}`);
  await createDrafts(
    "big-deck",
    ids.map((id) => ({ id })),
  );
  await openDraftView(page, "big-deck", ids);
  await expect(cardRow(page, "big-250")).not.toBeInViewport();

  await selectAll(page, 250).click();

  await expect(completeButton(page)).toHaveText("Complete 250 cards");

  const last = cardRow(page, "big-250");
  await last.scrollIntoViewIfNeeded();

  await expect(last).toBeInViewport();
  await expect(rowCheckbox(page, "big-250")).toBeChecked();
});

test("changing the state filter in the draft view hides the completion button", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }, { id: "ckad-service" }]);
  await openDraftView(page, "ckad-prep", ["ckad-pod", "ckad-service"]);

  await selectAll(page, 2).click();

  await expect(completeButton(page)).toHaveText("Complete 2 cards");

  await chooseOption(page, stateFilter(page), "NEW");

  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(completeButton(page)).toHaveCount(0);
});

test("completing selected simple drafts makes them ready to study", async ({ page }) => {
  await createSource({ id: "ckad-complete", name: "CKAD Complete", languageLevel: "A1" });
  await createDrafts("ckad-complete", [
    { id: "ckad-complete-pod", frontText: "What is a Pod?", backText: "The smallest deployable unit." },
    {
      id: "ckad-complete-service",
      frontText: "What is a Service?",
      backText: "A stable endpoint for a set of pods.",
    },
  ]);
  await openDraftView(page, "ckad-complete", ["ckad-complete-pod", "ckad-complete-service"]);

  await selectAll(page, 2).click();
  await completeButton(page).click();

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  expect(await cardIds("ckad-complete")).toEqual(["ckad-complete-pod", "ckad-complete-service"]);
  expect(await getCard("ckad-complete-pod")).toMatchObject({
    readiness: "READY",
    data: { frontText: "What is a Pod?", backText: "The smallest deployable unit." },
  });
  expect(await getCard("ckad-complete-service")).toMatchObject({
    readiness: "READY",
    data: { frontText: "What is a Service?", backText: "A stable endpoint for a set of pods." },
  });
});

test("completed cards leave the draft view and become ready", async ({ page }) => {
  await createSource(ckadPrep);
  await page.goto("/sources/ckad-prep/json");
  await page.getByRole("button", { name: "Import JSON", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import cards from JSON" });
  await dialog.getByRole("textbox", { name: "Cards JSON", exact: true }).fill(
    JSON.stringify([
      {
        id: "ckad-pod",
        frontText: "What is a Pod?",
        backText: "The smallest deployable unit.",
        topic: "Pods",
        category: "Workloads",
      },
    ]),
  );
  await dialog.getByRole("button", { name: "Import 1 card", exact: true }).click();
  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  const imported = await getCard("ckad-pod");
  await openDraftView(page, "ckad-prep", ["ckad-pod"]);

  await rowCheckbox(page, "ckad-pod").click();
  await completeButton(page).click();

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expectEmptyTable(page);
  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(selectAll(page, 0)).not.toBeChecked();

  await page.goto("/sources/ckad-prep/cards");

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "ckad-pod",
        Readiness: "READY",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
    ]);
  expect(await getCard("ckad-pod")).toEqual({
    ...imported,
    readiness: "READY",
    data: {
      frontText: "What is a Pod?",
      backText: "The smallest deployable unit.",
      topic: "Pods",
      category: "Workloads",
    },
  });

  await page.goto("/sources/ckad-prep/json");

  await expect(
    page.getByRole("region", { name: "Cards", exact: true }).getByText("1 cards in this source", { exact: true }),
  ).toBeVisible();
});

test("completes only the selected drafts", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }, { id: "ckad-service" }]);
  await openDraftView(page, "ckad-prep", ["ckad-pod", "ckad-service"]);

  await rowCheckbox(page, "ckad-pod").click();
  await completeButton(page).click();

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "ckad-service",
        Readiness: "DRAFT",
        State: "NEW",
        Stability: "0d",
        Reps: "0",
        Lapses: "0",
        Streak: "",
        "Last review": "",
        Score: "",
      },
    ]);
  expect((await getCard("ckad-service"))?.readiness).toBe("DRAFT");
});

test("completes a draft shown among other cards", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }]);
  await createReadyCard("ckad-prep", "ckad-service");
  await page.goto("/sources/ckad-prep/cards");

  await chooseReadiness(page, "DRAFT");

  await expect.poll(() => rowIds(page)).toEqual(["ckad-pod", "ckad-service"]);

  await rowCheckbox(page, "ckad-pod").click();
  await expect(completeButton(page)).toHaveText("Complete 1 cards");
  await completeButton(page).click();

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([
      { ID: "ckad-pod", Readiness: "READY" },
      { ID: "ckad-service", Readiness: "READY" },
    ]);
});

test("a card that cannot be completed does not stop the others", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }, { id: "ckad-service" }]);
  await openDraftView(page, "ckad-prep", ["ckad-pod", "ckad-service"]);
  await rowCheckbox(page, "ckad-pod").click();
  await rowCheckbox(page, "ckad-service").click();
  await expect(completeButton(page)).toHaveText("Complete 2 cards");
  await deleteCard("ckad-service");

  await completeButton(page).click();

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("1 / 2", { exact: true })).toBeVisible();
  await expect(progressDialog(page).getByRole("log").getByRole("listitem")).toHaveText([
    "ckad-service: Error - The card no longer exists",
  ]);
  expect((await getCard("ckad-pod"))?.readiness).toBe("READY");
});

test("completing nothing shows no success message", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }]);
  await openDraftView(page, "ckad-prep", ["ckad-pod"]);
  await rowCheckbox(page, "ckad-pod").click();
  await expect(completeButton(page)).toHaveText("Complete 1 cards");
  await deleteCard("ckad-pod");

  await completeButton(page).click();

  await expect(progressDialog(page).getByText("0 / 1", { exact: true })).toBeVisible();
  await expect(progressDialog(page).getByRole("log").getByRole("listitem")).toHaveText([
    "ckad-pod: Error - The card no longer exists",
  ]);
  await closeProgress(page);
  await expectEmptyTable(page);
  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(completeButton(page)).toHaveCount(0);
  await expect(notification(page, "card(s) completed")).toHaveCount(0);
});

/** Clicks the column's header, which sorts by it: ascending, then descending, then not at all. */
async function sortBy(page: Page, header: string): Promise<void> {
  await sortButton(page, header).click();
}

/** Opens the Cards page of Goethe A1 and waits for its rows. */
async function openGoetheA1(page: Page, ids: string[]): Promise<void> {
  await page.goto("/sources/goethe-a1/cards");
  await expect.poll(() => rowIds(page)).toEqual(ids);
}

test("sorts the cards by repetitions", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "few-reviews",
    sourcePageNumber: 9,
    word: "wenig",
    wordType: "ADJECTIVE",
    english: "few",
    state: "REVIEW",
    reps: 1,
    due: new Date(now + minute),
  });
  await createVocabularyCard({
    id: "many-reviews",
    sourcePageNumber: 10,
    word: "viel",
    wordType: "ADJECTIVE",
    english: "many",
    state: "REVIEW",
    reps: 10,
    due: new Date(now),
  });
  await openGoetheA1(page, ["many-reviews", "few-reviews"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["few-reviews", "many-reviews"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["many-reviews", "few-reviews"]);
});

test("a third click on a header brings back the order by due date", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { reps: 5, due: new Date(now - day) });
  await createReadyCard("goethe-a1", "katze", { reps: 9, due: new Date(now) });
  await createReadyCard("goethe-a1", "maus", { reps: 2, due: new Date(now + day) });
  await openGoetheA1(page, ["hund", "katze", "maus"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["maus", "hund", "katze"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund", "maus"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze", "maus"]);
  expect(await sortDirections(cardsTable(page))).toEqual({});
});

test("another header takes over the sorting", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { state: "REVIEW", reps: 5, lapses: 1, due: new Date(now) });
  await createReadyCard("goethe-a1", "maus", { state: "REVIEW", reps: 2, lapses: 3, due: new Date(now + minute) });
  await createReadyCard("goethe-a1", "katze", {
    state: "REVIEW",
    reps: 9,
    lapses: 0,
    due: new Date(now + 2 * minute),
  });
  await openGoetheA1(page, ["hund", "maus", "katze"]);

  await sortBy(page, "Reps");
  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund", "maus"]);
  expect(await sortDirections(cardsTable(page))).toEqual({ Reps: "descending" });

  await sortBy(page, "Lapses");

  // The rows stay in place, so the header tells when the new sorting is shown.
  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ Lapses: "ascending" });
  expect(await rowIds(page)).toEqual(["katze", "hund", "maus"]);

  await sortBy(page, "Lapses");

  await expect.poll(() => rowIds(page)).toEqual(["maus", "hund", "katze"]);
});

/** Adds Goethe A1 with hund, due yesterday with 5 repetitions, and katze, due today with 2, and opens its Cards page. */
async function openHundAndKatze(page: Page): Promise<void> {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { reps: 5, due: new Date(now - day) });
  await createReadyCard("goethe-a1", "katze", { reps: 2, due: new Date(now) });
  await openGoetheA1(page, ["hund", "katze"]);
}

test("sorts the cards with the keyboard", async ({ page }) => {
  await openHundAndKatze(page);

  await sortButton(page, "Reps").focus();
  await page.keyboard.press("Enter");

  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund"]);
});

test("the readiness header does not sort", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  for (const [id, readiness, due] of [
    ["hund", "READY", now - day],
    ["katze", "IN_REVIEW", now],
    ["maus", "READY", now + day],
  ] as const) {
    await createCard({ id, sourceId: "goethe-a1", readiness, frontText: "Q", backText: "A", due: new Date(due) });
  }
  await openGoetheA1(page, ["hund", "katze", "maus"]);
  const readiness = cardsTable(page).getByRole("columnheader", { name: "Readiness", exact: true });

  await readiness.click();

  await expect(readiness.getByRole("button")).toHaveCount(0);
  expect(await rowIds(page)).toEqual(["hund", "katze", "maus"]);
  expect(await sortDirections(cardsTable(page))).toEqual({});
});

test("sorts the cards by state", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "new-state-card",
    sourcePageNumber: 9,
    word: "Anfang",
    wordType: "NOUN",
    english: "beginning",
    state: "NEW",
    due: new Date(now + minute),
  });
  await createVocabularyCard({
    id: "review-state-card",
    sourcePageNumber: 10,
    word: "Wiederholung",
    wordType: "NOUN",
    english: "review",
    state: "REVIEW",
    reps: 3,
    due: new Date(now),
  });
  await openGoetheA1(page, ["review-state-card", "new-state-card"]);

  await sortBy(page, "State");

  await expect.poll(() => rowIds(page)).toEqual(["new-state-card", "review-state-card"]);

  await sortBy(page, "State");

  await expect.poll(() => rowIds(page)).toEqual(["review-state-card", "new-state-card"]);
});

test("sorts all four states alphabetically", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { state: "NEW", due: new Date(now) });
  await createReadyCard("goethe-a1", "katze", { state: "LEARNING", due: new Date(now + minute) });
  await createReadyCard("goethe-a1", "maus", { state: "REVIEW", due: new Date(now + 2 * minute) });
  await createReadyCard("goethe-a1", "vogel", { state: "RELEARNING", due: new Date(now + 3 * minute) });
  await openGoetheA1(page, ["hund", "katze", "maus", "vogel"]);

  await sortBy(page, "State");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "State"]))
    .toEqual([
      { ID: "katze", State: "LEARNING" },
      { ID: "hund", State: "NEW" },
      { ID: "vogel", State: "RELEARNING" },
      { ID: "maus", State: "REVIEW" },
    ]);
});

test("sorts the cards by last review", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "reviewed-recently",
    sourcePageNumber: 9,
    word: "frisch",
    wordType: "ADJECTIVE",
    english: "fresh",
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
    due: new Date(now),
  });
  await createVocabularyCard({
    id: "reviewed-long-ago",
    sourcePageNumber: 10,
    word: "vergessen",
    wordType: "VERB",
    english: "to forget",
    state: "REVIEW",
    reps: 5,
    lastReview: new Date(now - 30 * day),
    due: new Date(now + minute),
  });
  await openGoetheA1(page, ["reviewed-recently", "reviewed-long-ago"]);

  await sortBy(page, "Last review");

  await expect.poll(() => rowIds(page)).toEqual(["reviewed-long-ago", "reviewed-recently"]);

  await sortBy(page, "Last review");

  await expect.poll(() => rowIds(page)).toEqual(["reviewed-recently", "reviewed-long-ago"]);
});

test("sorts cards graded on the same day by the moment", async ({ page }) => {
  const now = Date.now();
  const fiveDaysAgo = new Date(now).setUTCHours(0, 0, 0, 0) - 5 * day;
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", {
    lastReview: new Date(fiveDaysAgo + 15 * 60 * minute),
    due: new Date(now - day),
  });
  await createReadyCard("goethe-a1", "katze", {
    lastReview: new Date(fiveDaysAgo + 9 * 60 * minute),
    due: new Date(now),
  });
  await openGoetheA1(page, ["hund", "katze"]);

  await sortBy(page, "Last review");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Last review"]))
    .toEqual([
      { ID: "katze", "Last review": "5 days ago" },
      { ID: "hund", "Last review": "5 days ago" },
    ]);
});

test("sorts the cards by review score", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "sort-high-score",
    sourcePageNumber: 9,
    word: "stark",
    wordType: "ADJECTIVE",
    english: "strong",
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
    due: new Date(now),
  });
  await gradeOn("sort-high-score", easy, new Date(now - day));
  await gradeOn("sort-high-score", easy, new Date(now));
  await createVocabularyCard({
    id: "sort-low-score",
    sourcePageNumber: 10,
    word: "schwach",
    wordType: "ADJECTIVE",
    english: "weak",
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
    due: new Date(now + minute),
  });
  await gradeOn("sort-low-score", again, new Date(now - day));
  await gradeOn("sort-low-score", again, new Date(now));
  await openGoetheA1(page, ["sort-high-score", "sort-low-score"]);

  await sortBy(page, "Score");

  await expect.poll(() => rowIds(page)).toEqual(["sort-low-score", "sort-high-score"]);

  await sortBy(page, "Score");

  await expect.poll(() => rowIds(page)).toEqual(["sort-high-score", "sort-low-score"]);
});

test("sorts the cards by stability, lapses and streak", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  for (const { id, due, stability, lapses, ratings } of [
    { id: "maus", due: now - day, stability: 12.4, lapses: 10, ratings: [good] },
    { id: "hund", due: now, stability: 12.1, lapses: 2, ratings: [again] },
    { id: "katze", due: now + day, stability: 3, lapses: 0, ratings: [good, good] },
  ]) {
    await createReadyCard("goethe-a1", id, {
      state: "REVIEW",
      reps: ratings.length,
      lastReview: new Date(now),
      due: new Date(due),
      stability,
      lapses,
    });
    for (const [i, rating] of ratings.entries()) {
      await gradeOn(id, rating, new Date(now - (ratings.length - 1 - i) * day));
    }
  }
  await openGoetheA1(page, ["maus", "hund", "katze"]);

  await sortBy(page, "Stability");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Stability"]))
    .toEqual([
      { ID: "katze", Stability: "3d" },
      { ID: "hund", Stability: "12d" },
      { ID: "maus", Stability: "12d" },
    ]);

  await sortBy(page, "Lapses");

  // The rows stay in place, so the header tells when the new sorting is shown.
  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ Lapses: "ascending" });
  expect(await tableColumns(cardsTable(page), ["ID", "Lapses"])).toEqual([
    { ID: "katze", Lapses: "0" },
    { ID: "hund", Lapses: "2" },
    { ID: "maus", Lapses: "10" },
  ]);

  await sortBy(page, "Streak");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Streak"]))
    .toEqual([
      { ID: "hund", Streak: "0" },
      { ID: "maus", Streak: "1" },
      { ID: "katze", Streak: "2" },
    ]);
});

test("sorting by ID orders the cards by due date", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "maus", { due: new Date(now - day) });
  await createReadyCard("goethe-a1", "hund", { due: new Date(now) });
  await createReadyCard("goethe-a1", "katze", { due: new Date(now + day) });
  await openGoetheA1(page, ["maus", "hund", "katze"]);

  await sortBy(page, "ID");

  // The rows stay in place, so the header tells when the sorting is shown.
  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ ID: "ascending" });
  expect(await rowIds(page)).toEqual(["maus", "hund", "katze"]);

  await sortBy(page, "ID");

  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund", "maus"]);
  expect(await sortDirections(cardsTable(page))).toEqual({ ID: "descending" });
});

test("never graded cards come last ascending and first descending", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "neu-karte", { due: new Date(now - day) });
  await createCardGradedDaily("hund", [good], new Date(now));
  const threeDaysAgo = new Date(now - 3 * day);
  await createReadyCard("goethe-a1", "katze", {
    state: "REVIEW",
    reps: 1,
    lastReview: threeDaysAgo,
    due: new Date(now + day),
  });
  await gradeOn("katze", again, threeDaysAgo);
  await openGoetheA1(page, ["neu-karte", "hund", "katze"]);

  for (const header of ["Score", "Last review", "Streak"]) {
    await sortBy(page, header);

    await expect.poll(() => rowIds(page)).toEqual(["katze", "hund", "neu-karte"]);

    await sortBy(page, header);

    await expect.poll(() => rowIds(page)).toEqual(["neu-karte", "hund", "katze"]);
  }
});

test("the sorted header shows the direction", async ({ page }) => {
  await openHundAndKatze(page);

  expect(await sortDirections(cardsTable(page))).toEqual({});

  await sortBy(page, "Reps");

  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ Reps: "ascending" });
  await cardsTable(page).getByRole("columnheader", { name: "Reps", exact: true }).hover();
  await expect(page.getByText("Total number of successful reviews for this card.", { exact: true })).toBeVisible();

  await sortBy(page, "Reps");

  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ Reps: "descending" });

  await sortBy(page, "Score");

  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ Score: "ascending" });
});

test("cards with equal repetitions keep their order by due date", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "katze", { reps: 3, due: new Date(now - day) });
  await createReadyCard("goethe-a1", "hund", { reps: 3, due: new Date(now) });
  await createReadyCard("goethe-a1", "maus", { reps: 1, due: new Date(now + day) });
  await openGoetheA1(page, ["katze", "hund", "maus"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["maus", "katze", "hund"]);

  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund", "maus"]);
});

test("cards due at the same moment keep their order when sorted by ID", async ({ page }) => {
  const now = Date.now();
  const yesterday = new Date(now - day);
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "card-b", { due: yesterday });
  await createReadyCard("goethe-a1", "card-a", { due: yesterday });
  await createReadyCard("goethe-a1", "card-c", { due: new Date(now) });
  await openGoetheA1(page, ["card-a", "card-b", "card-c"]);

  await sortBy(page, "ID");

  // The rows stay in place, so the header tells when the sorting is shown.
  await expect.poll(() => sortDirections(cardsTable(page))).toEqual({ ID: "ascending" });
  expect(await rowIds(page)).toEqual(["card-a", "card-b", "card-c"]);

  await sortBy(page, "ID");

  await expect.poll(() => rowIds(page)).toEqual(["card-c", "card-a", "card-b"]);
});

test("sorts every card of a large source without scrolling", async ({ page }) => {
  await createSource({ id: "big-deck", name: "Big Deck", languageLevel: "A1" });
  const ids = Array.from({ length: 250 }, (_, i) => `big-${String(i + 1).padStart(3, "0")}`);
  const start = Date.now() - day;
  for (const [i, id] of ids.entries()) {
    await createReadyCard("big-deck", id, { reps: i + 1, due: new Date(start + i * minute) });
  }
  await page.goto("/sources/big-deck/cards");
  await expect.poll(() => rowIds(page)).toEqual(ids);

  await sortBy(page, "Reps");
  await sortBy(page, "Reps");

  await expect
    .poll(async () => (await tableColumns(cardsTable(page), ["ID", "Reps"])).slice(0, 2))
    .toEqual([
      { ID: "big-250", Reps: "250" },
      { ID: "big-249", Reps: "249" },
    ]);

  const last = cardsTable(page).getByRole("row").last();
  await last.scrollIntoViewIfNeeded();

  await expect(last).toBeInViewport();
  await expect(last.getByRole("cell", { name: "big-001", exact: true })).toBeVisible();
});

test("changing a filter keeps the sorting", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "haus-1", { reps: 2, due: new Date(now - day) });
  await createReadyCard("goethe-a1", "baum-1", { reps: 9, due: new Date(now) });
  await createReadyCard("goethe-a1", "haus-2", { reps: 5, due: new Date(now + day) });
  await openGoetheA1(page, ["haus-1", "baum-1", "haus-2"]);

  await sortBy(page, "Reps");
  await sortBy(page, "Reps");
  await idFilter(page).fill("haus");

  await expect.poll(() => rowIds(page)).toEqual(["haus-2", "haus-1"]);
  expect(await sortDirections(cardsTable(page))).toEqual({ Reps: "descending" });

  await sortBy(page, "Lapses");

  // Without lapses, both keep their order by due date.
  await expect.poll(() => rowIds(page)).toEqual(["haus-1", "haus-2"]);
  await expect(idFilter(page)).toHaveValue("haus");
});

test("sorting keeps the selection", async ({ page }) => {
  await openHundAndKatze(page);

  await rowCheckbox(page, "hund").click();
  await sortBy(page, "Reps");

  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund"]);
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(rowCheckbox(page, "katze")).not.toBeChecked();
  await expect(selectAll(page, 2)).toBeChecked({ indeterminate: true });
});

test("completing drafts keeps the sorting", async ({ page }) => {
  const now = Date.now();
  await createSource(ckadPrep);
  for (const [id, due] of [
    ["ckad-a", now - day],
    ["ckad-b", now],
    ["ckad-c", now + day],
  ] as const) {
    await createCard({
      id,
      sourceId: "ckad-prep",
      readiness: "DRAFT",
      frontText: "Q",
      backText: "A",
      due: new Date(due),
    });
  }
  await openDraftView(page, "ckad-prep", ["ckad-a", "ckad-b", "ckad-c"]);

  await sortBy(page, "ID");
  await sortBy(page, "ID");

  await expect.poll(() => rowIds(page)).toEqual(["ckad-c", "ckad-b", "ckad-a"]);

  await rowCheckbox(page, "ckad-b").click();
  await expect(completeButton(page)).toHaveText("Complete 1 cards");
  await completeButton(page).click();

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expect.poll(() => rowIds(page)).toEqual(["ckad-c", "ckad-a"]);
});

test("a reload ends the sorting", async ({ page }) => {
  await openHundAndKatze(page);
  await sortBy(page, "Reps");
  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund"]);

  await page.reload();

  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
  expect(await sortDirections(cardsTable(page))).toEqual({});
});

test("coming back from a card ends the sorting", async ({ page }) => {
  await openHundAndKatze(page);
  await sortBy(page, "Reps");
  await expect.poll(() => rowIds(page)).toEqual(["katze", "hund"]);
  await cardRow(page, "katze").getByRole("cell", { name: "READY", exact: true }).click();
  await expect(page).toHaveTitle(editCardTitle);

  await page.goBack();

  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
  expect(await sortDirections(cardsTable(page))).toEqual({});
});

const deleteButton = (page: Page, count: number) =>
  page.getByRole("button", { name: `Delete ${count}`, exact: true });
const deleteAudioButton = (page: Page, count: number) =>
  page.getByRole("button", { name: `Delete audio ${count}`, exact: true });
const knownButton = (page: Page, count: number) =>
  page.getByRole("button", { name: `Mark ${count} as known`, exact: true });
const draftButton = (page: Page, count: number) =>
  page.getByRole("button", { name: `Move ${count} to draft`, exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });

/** Answers the question of the open confirmation with "No" or "Yes". */
async function answer(page: Page, choice: "No" | "Yes"): Promise<void> {
  await confirmation(page).getByRole("button", { name: choice, exact: true }).click();
}

test("deletes the selected cards after confirmation", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  for (const [i, [id, word, english]] of [
    ["delete-card-1", "löschen", "to delete"],
    ["delete-card-2", "entfernen", "to remove"],
    ["keep-card", "behalten", "to keep"],
  ].entries()) {
    await createVocabularyCard({
      id,
      sourcePageNumber: 9,
      word,
      wordType: "VERB",
      english,
      due: new Date(now + i * minute),
    });
  }
  await createStudySession({
    id: "today",
    sourceId: "goethe-a1",
    createdAt: new Date(now),
    cardIds: ["delete-card-1", "delete-card-2", "keep-card"],
  });
  await openGoetheA1(page, ["delete-card-1", "delete-card-2", "keep-card"]);

  await rowCheckbox(page, "delete-card-1").click();
  await rowCheckbox(page, "delete-card-2").click();
  await deleteButton(page, 2).click();

  await expect(
    confirmation(page).getByText("Are you sure you want to delete 2 card(s)?", { exact: true }),
  ).toBeVisible();

  await answer(page, "Yes");

  await expect(notification(page, "2 card(s) deleted")).toBeVisible();
  await expect.poll(() => rowIds(page)).toEqual(["keep-card"]);
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(0);
  await expect(selectAll(page, 1)).not.toBeChecked();
  expect(await cardIds("goethe-a1")).toEqual(["keep-card"]);
  expect(await getStudySessionCards("today")).toEqual(["keep-card"]);
});

test("declining or dismissing the question deletes nothing", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "cancel-delete-card",
    sourcePageNumber: 9,
    word: "abbrechen",
    wordType: "VERB",
    english: "to cancel",
  });
  await openGoetheA1(page, ["cancel-delete-card"]);

  await rowCheckbox(page, "cancel-delete-card").click();
  await deleteButton(page, 1).click();

  await expect(
    confirmation(page).getByText("Are you sure you want to delete 1 card(s)?", { exact: true }),
  ).toBeVisible();

  await answer(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect.poll(() => rowIds(page)).toEqual(["cancel-delete-card"]);
  await expect(rowCheckbox(page, "cancel-delete-card")).toBeChecked();
  expect(await cardIds("goethe-a1")).toEqual(["cancel-delete-card"]);

  await deleteButton(page, 1).click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "cancel-delete-card")).toBeChecked();
  expect(await cardIds("goethe-a1")).toEqual(["cancel-delete-card"]);
});

test("deleting a card forgets its gradings", async ({ page }) => {
  const now = Date.now();
  const alice = await createLearningPartner("Alice");
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", {
    state: "REVIEW",
    reps: 2,
    lastReview: new Date(now),
    due: new Date(now),
  });
  await gradeOn("hund", good, new Date(now - day));
  await gradeOn("hund", again, new Date(now), alice);
  await createCardGradedDaily("katze", [good], new Date(now + minute));
  await openGoetheA1(page, ["hund", "katze"]);

  await rowCheckbox(page, "hund").click();
  await deleteButton(page, 1).click();
  await answer(page, "Yes");

  await expect(notification(page, "1 card(s) deleted")).toBeVisible();
  expect(await getCard("hund")).toBeUndefined();
  expect(await getReviewLogs("hund")).toEqual([]);
  expect(await getReviewLogs("katze")).toMatchObject([{ rating: good }]);
});

test("deletes drafts", async ({ page }) => {
  await createSource(ckadPrep);
  await createDrafts("ckad-prep", [{ id: "ckad-pod" }, { id: "ckad-service" }]);
  await openDraftView(page, "ckad-prep", ["ckad-pod", "ckad-service"]);

  await selectAll(page, 2).click();
  await deleteButton(page, 2).click();
  await answer(page, "Yes");

  await expect(notification(page, "2 card(s) deleted")).toBeVisible();
  await expectEmptyTable(page);
  expect(await cardIds("ckad-prep")).toEqual([]);
});

test("a failed deletion changes nothing", async ({ page }) => {
  await openHundAndKatze(page);
  await page.route("**/api/cards/delete", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await selectAll(page, 2).click();
  await deleteButton(page, 2).click();
  await answer(page, "Yes");

  await expect(notification(page, "An error occurred.")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(notification(page, "card(s) deleted")).toHaveCount(0);
  await expect.poll(() => rowIds(page)).toEqual(["hund", "katze"]);
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(rowCheckbox(page, "katze")).toBeChecked();
  await expect(deleteButton(page, 2)).toBeEnabled();
  expect(await cardIds("goethe-a1")).toEqual(["hund", "katze"]);
});

/** Adds Big Deck with the ready cards big-001 to big-250, due in that order, and opens its Cards page. */
async function openBigDeck(page: Page): Promise<void> {
  await createSource({ id: "big-deck", name: "Big Deck", languageLevel: "A1" });
  const ids = Array.from({ length: 250 }, (_, i) => `big-${String(i + 1).padStart(3, "0")}`);
  const start = Date.now() - day;
  for (const [i, id] of ids.entries()) {
    await createReadyCard("big-deck", id, { due: new Date(start + i * minute) });
  }
  await page.goto("/sources/big-deck/cards");
  await expect.poll(() => rowIds(page)).toEqual(ids);
}

test("the actions stay visible at the end of a large source", async ({ page }) => {
  await openBigDeck(page);

  await cardRow(page, "big-250").scrollIntoViewIfNeeded();
  await rowCheckbox(page, "big-250").click();

  for (const button of [
    deleteButton(page, 1),
    deleteAudioButton(page, 1),
    knownButton(page, 1),
    draftButton(page, 1),
  ]) {
    await expect(button).toBeInViewport({ ratio: 1 });
  }
  await expect(cardRow(page, "big-250")).toBeInViewport();
});

test("a card focused with the keyboard is not hidden behind the actions", async ({ page }) => {
  await openBigDeck(page);
  await cardRow(page, "big-250").scrollIntoViewIfNeeded();
  await rowCheckbox(page, "big-250").click();

  const { bottom } = await edges(deleteButton(page, 1));

  // Backwards through the rows and their checkboxes, past the top of the screen.
  await page.keyboard.press("Shift+Tab");
  for (let i = 249; i > 220; i--) {
    for (const focused of [rowCheckbox(page, `big-${i}`), cardRow(page, `big-${i}`)]) {
      await page.keyboard.press("Shift+Tab");
      await expect(focused).toBeFocused();
      expect((await edges(focused)).top).toBeGreaterThanOrEqual(bottom);
    }
  }
});

test("marks the selected cards as known", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "mark-known-card",
    sourcePageNumber: 9,
    word: "markieren",
    wordType: "VERB",
    english: "to mark",
  });
  await openGoetheA1(page, ["mark-known-card"]);

  await rowCheckbox(page, "mark-known-card").click();
  await knownButton(page, 1).click();

  await expect(notification(page, "1 card(s) marked as known")).toBeVisible();
  await expect(confirmation(page)).toHaveCount(0);
  await expectEmptyTable(page);

  await chooseReadiness(page, "KNOWN");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([{ ID: "mark-known-card", Readiness: "KNOWN" }]);
});

test("known cards keep their learning progress", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createCard({
    id: "hund",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "Q",
    backText: "A",
    flagged: true,
    state: "REVIEW",
    stability: 12.4,
    difficulty: 4.2,
    reps: 5,
    lapses: 1,
    elapsedDays: 1,
    scheduledDays: 12,
    lastReview: new Date(now),
    due: new Date(now + 12 * day),
  });
  await gradeOn("hund", good, new Date(now - day));
  await gradeOn("hund", good, new Date(now));
  const card = await getCard("hund");
  const gradings = await getReviewLogs("hund");
  await openGoetheA1(page, ["hund"]);

  await chooseReadiness(page, "KNOWN");
  await rowCheckbox(page, "hund").click();
  await knownButton(page, 1).click();

  await expect
    .poll(() => tableData(cardsTable(page)))
    .toEqual([
      {
        ID: "hund",
        Readiness: "KNOWN",
        State: "REVIEW",
        Stability: "12d",
        Reps: "5",
        Lapses: "1",
        Streak: "2",
        "Last review": "Today",
        Score: "100%",
      },
    ]);
  expect(await getCard("hund")).toEqual({ ...card, readiness: "KNOWN" });
  expect(gradings).toHaveLength(2);
  expect(await getReviewLogs("hund")).toEqual(gradings);
});

test("marks cards in review and reviewed cards as known", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", katze: "IN_REVIEW", maus: "REVIEWED" });
  await openGoetheA1(page, ["hund", "katze", "maus"]);

  await selectAll(page, 3).click();
  await knownButton(page, 3).click();

  await expect(notification(page, "3 card(s) marked as known")).toBeVisible();
  await expectEmptyTable(page);
  for (const id of ["hund", "katze", "maus"]) {
    expect((await getCard(id))?.readiness).toBe("KNOWN");
  }
});

test("selecting a draft outside the draft view offers completion", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "draft-in-mixed",
    readiness: "DRAFT",
    sourcePageNumber: 9,
    word: "Entwurf",
    wordType: "NOUN",
    english: "draft",
    due: new Date(now),
  });
  await createVocabularyCard({
    id: "ready-in-mixed",
    sourcePageNumber: 9,
    word: "fertig",
    wordType: "ADJECTIVE",
    english: "ready",
    due: new Date(now + minute),
  });
  await openGoetheA1(page, ["ready-in-mixed"]);

  await chooseReadiness(page, "DRAFT");

  await expect.poll(() => rowIds(page)).toEqual(["draft-in-mixed", "ready-in-mixed"]);

  await rowCheckbox(page, "draft-in-mixed").click();

  await expect(completeButton(page)).toBeVisible();
  await expect(deleteAudioButton(page, 1)).toHaveCount(0);
  await expect(knownButton(page, 1)).toHaveCount(0);
});

test("one draft in the selection limits the actions", async ({ page }) => {
  await createCardsByReadiness({ entwurf: "DRAFT", hund: "READY" });
  await openGoetheA1(page, ["hund"]);
  await chooseReadiness(page, "DRAFT");
  await expect.poll(() => rowIds(page)).toEqual(["entwurf", "hund"]);

  await rowCheckbox(page, "entwurf").click();
  await rowCheckbox(page, "hund").click();

  await expect(deleteButton(page, 2)).toBeVisible();
  await expect(completeButton(page)).toHaveText("Complete 2 cards");
  await expect(deleteAudioButton(page, 2)).toHaveCount(0);
  await expect(knownButton(page, 2)).toHaveCount(0);
  await expect(draftButton(page, 2)).toHaveCount(0);

  await rowCheckbox(page, "entwurf").click();

  await expect(deleteButton(page, 1)).toBeVisible();
  await expect(deleteAudioButton(page, 1)).toBeVisible();
  await expect(knownButton(page, 1)).toBeVisible();
  await expect(draftButton(page, 1)).toBeVisible();
  await expect(completeButton(page)).toHaveCount(0);
});

test("an action keeps the filters and the sorting", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "haus-1", { reps: 2, due: new Date(now - day) });
  await createReadyCard("goethe-a1", "haus-2", { reps: 5, due: new Date(now) });
  await createReadyCard("goethe-a1", "baum-1", { reps: 7, due: new Date(now + minute) });
  await createReadyCard("goethe-a1", "haus-3", { reps: 9, due: new Date(now + day) });
  await openGoetheA1(page, ["haus-1", "haus-2", "baum-1", "haus-3"]);

  await idFilter(page).fill("haus");
  await sortBy(page, "Reps");
  await sortBy(page, "Reps");
  await expect.poll(() => rowIds(page)).toEqual(["haus-3", "haus-2", "haus-1"]);
  await rowCheckbox(page, "haus-2").click();
  await knownButton(page, 1).click();

  await expect(notification(page, "1 card(s) marked as known")).toBeVisible();
  await expect.poll(() => rowIds(page)).toEqual(["haus-3", "haus-1"]);
  await expect(idFilter(page)).toHaveValue("haus");
  expect(await sortDirections(cardsTable(page))).toEqual({ Reps: "descending" });
  await expect(selectAll(page, 2)).toBeChecked({ checked: false });
  await expect(selectedCheckboxes(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: /^Delete/ })).toHaveCount(0);
});

test("a failed marking as known changes nothing", async ({ page }) => {
  await openHundAndKatze(page);
  await page.route("**/api/cards/mark-known", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await selectAll(page, 2).click();
  await knownButton(page, 2).click();

  await expect(notification(page, "An error occurred.")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(notification(page, "card(s) marked as known")).toHaveCount(0);
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([
      { ID: "hund", Readiness: "READY" },
      { ID: "katze", Readiness: "READY" },
    ]);
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(rowCheckbox(page, "katze")).toBeChecked();
  await expect(knownButton(page, 2)).toBeEnabled();
  expect((await getCard("hund"))?.readiness).toBe("READY");
  expect((await getCard("katze"))?.readiness).toBe("READY");
});

test("a card deleted meanwhile does not stop the others", async ({ page }) => {
  await openHundAndKatze(page);
  await selectAll(page, 2).click();
  await expect(knownButton(page, 2)).toBeVisible();
  await deleteCard("katze");

  await knownButton(page, 2).click();

  await expect(notification(page, "2 card(s) marked as known")).toBeVisible();
  await expect(notification(page, "An error occurred.")).toHaveCount(0);
  expect((await getCard("hund"))?.readiness).toBe("KNOWN");
  expect(await getCard("katze")).toBeUndefined();
});

test("selecting ready cards offers every action but completion", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", katze: "READY" });
  await openGoetheA1(page, ["hund", "katze"]);

  const actions = page.getByRole("button", { name: /^(Delete|Mark|Move)/ });
  await expect(actions).toHaveCount(0);

  await selectAll(page, 2).click();

  await expect(actions).toHaveText(["Delete 2", "Delete audio 2", "Mark 2 as known", "Move 2 to draft"]);
  await expect(completeButton(page)).toHaveCount(0);

  await rowCheckbox(page, "hund").click();

  await expect(actions).toHaveText(["Delete 1", "Delete audio 1", "Mark 1 as known", "Move 1 to draft"]);
});

test("selecting a draft offers only deletion and completion", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "draft-action-card",
    readiness: "DRAFT",
    sourcePageNumber: 9,
    word: "Entwurf",
    wordType: "NOUN",
    english: "draft",
  });
  await openDraftView(page, "goethe-a1", ["draft-action-card"]);

  await rowCheckbox(page, "draft-action-card").click();

  await expect(deleteButton(page, 1)).toBeVisible();
  await expect(completeButton(page)).toBeVisible();
  await expect(deleteAudioButton(page, 1)).toHaveCount(0);
  await expect(knownButton(page, 1)).toHaveCount(0);
  await expect(draftButton(page, 1)).toHaveCount(0);
});

test("the actions fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund");
  await openGoetheA1(page, ["hund"]);

  await rowCheckbox(page, "hund").click();

  for (const button of [
    deleteButton(page, 1),
    deleteAudioButton(page, 1),
    knownButton(page, 1),
    draftButton(page, 1),
  ]) {
    await expect(button).toBeVisible();
    const { left, right } = await edges(button);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(390);
  }
  await expectNoSidewaysScrolling(page);
});

for (const width of [390, 640, 768]) {
  test(`selecting a hundred cards leaves the table in place, ${width} pixels wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    await createSource(goetheA1);
    for (let i = 1; i <= 100; i++) {
      await createReadyCard("goethe-a1", `hund-${i}`);
    }
    await page.goto("/sources/goethe-a1/cards");
    await expect(selectAll(page, 100)).toBeVisible();
    const { top } = await edges(cardsTable(page));

    await selectAll(page, 100).click();

    await expect(deleteAudioButton(page, 100)).toBeVisible();
    await expect(draftButton(page, 100)).toBeVisible();
    expect((await edges(cardsTable(page))).top).toBe(top);
  });
}

/** The schedule of a card never studied, apart from when it is due. */
const neverStudied = {
  state: "NEW",
  stability: 0,
  difficulty: 0,
  elapsedDays: 0,
  scheduledDays: 0,
  learningSteps: 0,
  reps: 0,
  lapses: 0,
  lastReview: null,
};

test("moves the selected cards back to draft and resets their progress", async ({ page }) => {
  const now = Date.now();
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "move-draft-card",
    sourcePageNumber: 9,
    word: "zurück",
    wordType: "ADVERB",
    english: "back",
    state: "REVIEW",
    stability: 30.5,
    difficulty: 4.2,
    reps: 5,
    lapses: 1,
    learningSteps: 1,
    elapsedDays: 12,
    scheduledDays: 30,
    lastReview: new Date(now),
    due: new Date(now + 30 * day),
  });
  await gradeOn("move-draft-card", good, new Date(now));
  const card = await getCard("move-draft-card");
  await openGoetheA1(page, ["move-draft-card"]);

  await rowCheckbox(page, "move-draft-card").click();
  await draftButton(page, 1).click();

  await expect(
    confirmation(page).getByText("Are you sure you want to move 1 card(s) back to draft?", { exact: true }),
  ).toBeVisible();

  const confirmedAt = Date.now();
  await answer(page, "Yes");

  await expect(notification(page, "1 card(s) moved to draft")).toBeVisible();
  await expectEmptyTable(page);
  await expect(page.getByRole("button", { name: /^(Delete|Mark|Move)/ })).toHaveCount(0);
  const draft = await getCard("move-draft-card");
  expect(draft).toEqual({ ...card, ...neverStudied, readiness: "DRAFT", due: expect.any(Date) });
  expect(draft?.due.getTime()).toBeGreaterThanOrEqual(confirmedAt);
  expect(draft?.due.getTime()).toBeLessThanOrEqual(Date.now());
  expect(await getReviewLogs("move-draft-card")).toEqual([]);
});

test("declining to move a card to draft changes nothing", async ({ page }) => {
  const now = new Date();
  await createSource(goetheA1);
  await createReadyCard("goethe-a1", "hund", { state: "REVIEW", reps: 5, lastReview: now, due: now });
  await gradeOn("hund", good, now);
  const card = await getCard("hund");
  await openGoetheA1(page, ["hund"]);

  await rowCheckbox(page, "hund").click();
  await draftButton(page, 1).click();
  await answer(page, "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness", "State", "Reps"]))
    .toEqual([{ ID: "hund", Readiness: "READY", State: "REVIEW", Reps: "5" }]);

  await draftButton(page, 1).click();
  await expect(confirmation(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  expect(await getCard("hund")).toEqual(card);
  expect(await getReviewLogs("hund")).toMatchObject([{ rating: good }]);
});

test("moves a known card back to draft", async ({ page }) => {
  await createCardsByReadiness({ vogel: "KNOWN" });
  await openGoetheA1(page, []);
  await chooseReadiness(page, "KNOWN");

  await rowCheckbox(page, "vogel").click();
  await draftButton(page, 1).click();
  await answer(page, "Yes");

  await expect(notification(page, "1 card(s) moved to draft")).toBeVisible();

  await openDraftView(page, "goethe-a1", ["vogel"]);

  expect(await tableColumns(cardsTable(page), ["ID", "Readiness"])).toEqual([{ ID: "vogel", Readiness: "DRAFT" }]);
});

const homeLink = (page: Page) => page.getByRole("link", { name: "Learn language", exact: true });
/** The number of new cards on the home page tile of the source named `name`. */
const newCount = (page: Page, name: string) =>
  page
    .getByRole("list", { name: "Sources", exact: true })
    .getByRole("link", { name, exact: true })
    .getByRole("listitem", { name: "New", exact: true });

test("a card moved to draft keeps its content and can be completed again", async ({ page }) => {
  const now = Date.now();
  const alice = await createLearningPartner("Alice");
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    flagged: true,
    state: "REVIEW",
    stability: 21,
    difficulty: 5,
    reps: 4,
    lastReview: new Date(now - day),
    due: new Date(now + 20 * day),
  });
  await gradeOn("ckad-pod", good, new Date(now - 3 * day));
  await gradeOn("ckad-pod", good, new Date(now - day), alice);
  await page.goto("/sources/ckad-prep/cards");

  await rowCheckbox(page, "ckad-pod").click();
  await draftButton(page, 1).click();
  await answer(page, "Yes");
  await expect(notification(page, "1 card(s) moved to draft")).toBeVisible();
  await openDraftView(page, "ckad-prep", ["ckad-pod"]);

  expect(await tableData(cardsTable(page))).toEqual([
    {
      ID: "ckad-pod",
      Readiness: "DRAFT",
      State: "NEW",
      Stability: "0d",
      Reps: "0",
      Lapses: "0",
      Streak: "",
      "Last review": "",
      Score: "",
    },
  ]);
  const draft = await getCard("ckad-pod");
  expect(draft).toMatchObject({
    data: { frontText: "What is a Pod?", backText: "The smallest deployable unit." },
    flagged: true,
  });
  expect(draft?.due.getTime()).toBeLessThanOrEqual(Date.now());
  expect(await getReviewLogs("ckad-pod")).toEqual([]);

  await rowCheckbox(page, "ckad-pod").click();
  await expect(completeButton(page)).toHaveText("Complete 1 cards");
  await completeButton(page).click();

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("ckad-pod"))?.readiness).toBe("READY");

  await closeProgress(page);
  await homeLink(page).click();

  await expect(newCount(page, "CKAD Prep")).toHaveText("1");
});

/**
 * On the open Cards page, deletes the first card, marks the second as known
 * and moves the third to draft, one after the other.
 */
async function takeOutOfStudy(page: Page, [deleted, known, draft]: [string, string, string]): Promise<void> {
  await rowCheckbox(page, deleted).click();
  await deleteButton(page, 1).click();
  await answer(page, "Yes");
  await expect(cardRow(page, deleted)).toHaveCount(0);
  await rowCheckbox(page, known).click();
  await knownButton(page, 1).click();
  await expect(cardRow(page, known)).toHaveCount(0);
  await rowCheckbox(page, draft).click();
  await draftButton(page, 1).click();
  await answer(page, "Yes");
  await expect(cardRow(page, draft)).toHaveCount(0);
}

test("the home page no longer counts cards taken out of study", async ({ page }) => {
  await createCardsByReadiness({ hund: "READY", katze: "READY", maus: "READY", vogel: "READY" });
  await page.goto("/");
  await expect(newCount(page, "Goethe A1")).toHaveText("4");
  await openGoetheA1(page, ["hund", "katze", "maus", "vogel"]);

  await takeOutOfStudy(page, ["hund", "katze", "maus"]);
  await homeLink(page).click();

  await expect(newCount(page, "Goethe A1")).toHaveText("1");
});

test("a started session passes over cards taken out of study", async ({ page }) => {
  const now = Date.now();
  const fronts = {
    "ckad-a": "What is a Pod?",
    "ckad-b": "What is a Service?",
    "ckad-c": "What is a Node?",
    "ckad-d": "What is a Volume?",
  };
  await createSource(ckadPrep);
  for (const [i, [id, frontText]] of Object.entries(fronts).entries()) {
    await createCard({
      id,
      sourceId: "ckad-prep",
      readiness: "READY",
      frontText,
      backText: "A",
      due: new Date(now - (4 - i) * 60 * minute),
    });
  }
  await createStudySession({
    id: "today",
    sourceId: "ckad-prep",
    createdAt: new Date(now),
    cardIds: Object.keys(fronts),
  });
  await page.goto("/sources/ckad-prep/cards");

  await takeOutOfStudy(page, ["ckad-a", "ckad-b", "ckad-c"]);
  await page.goto("/sources/ckad-prep/study");
  await page.getByRole("button", { name: "Continue study session", exact: true }).click();

  await expect(page.getByRole("region", { name: "Flashcard", exact: true })).toContainText("What is a Volume?");
});

test("a failed move to draft changes nothing", async ({ page }) => {
  await openHundAndKatze(page);
  await page.route("**/api/cards/move-to-draft", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await selectAll(page, 2).click();
  await draftButton(page, 2).click();
  await answer(page, "Yes");

  await expect(notification(page, "An error occurred.")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(notification(page, "card(s) moved to draft")).toHaveCount(0);
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([
      { ID: "hund", Readiness: "READY" },
      { ID: "katze", Readiness: "READY" },
    ]);
  await expect(rowCheckbox(page, "hund")).toBeChecked();
  await expect(rowCheckbox(page, "katze")).toBeChecked();
  await expect(draftButton(page, 2)).toBeEnabled();
  expect((await getCard("hund"))?.readiness).toBe("READY");
  expect((await getCard("katze"))?.readiness).toBe("READY");
});
