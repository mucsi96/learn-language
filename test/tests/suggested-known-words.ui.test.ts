import type { Page } from "@playwright/test";
import { edges, timeZoneWhereItIs } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createLearningPartner, createSource, getCard, setReadiness, setReps } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { startSessionWith } from "../study.ts";

// Cards graded today come back before the learner's midnight, and were last graded
// earlier the same day, so the learner's day needs hours on both sides of now.
test.use({ timezoneId: timeZoneWhereItIs(10).timezoneId });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const markButton = (page: Page, words: string) =>
  page.getByRole("button", { name: `Mark ${words} as known`, exact: true });
const anyMarkButton = (page: Page) => page.getByRole("button", { name: /as known$/ });
const exportButton = (page: Page) => page.getByRole("button", { name: "Export struggled cards as PDF", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
const statistics = (page: Page) => page.getByRole("region", { name: "Session statistics", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

const countRequest = "**/api/cards/suggested-known?*";
const markRequest = "**/api/cards/mark-suggested-known";

const hour = 60 * 60 * 1000;
const day = 24 * hour;

const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };
const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };

/** The learning progress of a card the learner has long mastered. */
const mastered = { state: "REVIEW", stability: 50, reps: 8, lapses: 0 };

/** The schedule of such a card, which is not due today. */
const suggested = () => ({ ...mastered, difficulty: 5, due: new Date(Date.now() + 2 * day) });

/** Adds a ready simple card to CKAD Prep, by default new and due now. */
async function createSimpleCard(card: { id: string } & Partial<Parameters<typeof createCard>[0]>): Promise<void> {
  await createCard({
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: `What is ${card.id}?`,
    backText: "See the Kubernetes docs.",
    ...card,
  });
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

/** Reveals the shown card by clicking its `front` and grades it. */
async function grade(page: Page, front: string, answer: "Correct" | "Incorrect"): Promise<void> {
  const answerButton = page.getByRole("button", { name: answer, exact: true });
  await flashcard(page).getByText(front, { exact: true }).click();
  await answerButton.click();
  await expect(answerButton).toHaveCount(0);
}

test("offers to mark only this source's suggested cards", async ({ page }) => {
  await createSource(ckadPrep);
  await createSource(goetheA1);
  await createSimpleCard({ id: "ckad-pod", ...suggested() });
  await createSimpleCard({ id: "hund", sourceId: "goethe-a1", ...suggested() });
  await createSimpleCard({ id: "katze", sourceId: "goethe-a1", ...suggested() });

  await page.goto("/sources/ckad-prep/study");

  await expect(page.getByRole("heading", { name: "Ready to study?", exact: true })).toBeVisible();
  await expect(anyMarkButton(page)).toHaveCount(0);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(markButton(page, "1 word")).toBeVisible();
  await expect(statistics(page)).toBeVisible();
  const praise = page.getByText("Great job keeping up with your studies! 🎉", { exact: true });
  const { top, bottom } = await edges(markButton(page, "1 word"));
  expect(top).toBeGreaterThanOrEqual((await edges(praise)).bottom);
  expect(bottom).toBeLessThanOrEqual((await edges(statistics(page))).top);

  await page.reload();

  await expect(page.getByRole("heading", { name: "Welcome back!", exact: true })).toBeVisible();
  await expect(anyMarkButton(page)).toHaveCount(0);
});

test("offers nothing without suggested cards", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({
    id: "ckad-pod",
    state: "REVIEW",
    stability: 20,
    reps: 8,
    lapses: 0,
    due: new Date(Date.now() + 5 * day),
  });

  const count = page.waitForResponse(countRequest);
  await startStudying(page, "ckad-prep");
  await (await count).finished();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(anyMarkButton(page)).toHaveCount(0);
});

test("the session's gradings change the suggestions", async ({ page }) => {
  await createSource(ckadPrep);
  const learned = {
    state: "REVIEW",
    stability: 40,
    difficulty: 5,
    lastReview: new Date(Date.now() - 40 * day),
  };
  await createSimpleCard({
    id: "ckad-node",
    frontText: "What is a Node?",
    ...learned,
    reps: 8,
    lapses: 1,
    due: new Date(Date.now() - 2 * hour),
  });
  await createSimpleCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    ...learned,
    reps: 4,
    lapses: 0,
    due: new Date(Date.now() - hour),
  });

  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Node?", "Incorrect");
  await grade(page, "What is a Pod?", "Correct");
  await grade(page, "What is a Node?", "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(markButton(page, "1 word")).toBeVisible();
  expect(await getCard("ckad-pod")).toMatchObject({ state: "REVIEW", reps: 5, lapses: 0 });
  expect(await getCard("ckad-node")).toMatchObject({ lapses: 2 });

  await markButton(page, "1 word").click();

  await expect(notifications(page).getByText("1 word marked as known", { exact: true })).toBeVisible();
  expect((await getCard("ckad-pod"))?.readiness).toBe("KNOWN");
  expect((await getCard("ckad-node"))?.readiness).toBe("READY");
});

test("marks every suggested word as known after a session", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "celebration-completion-card",
    sourcePageNumber: 51,
    word: "lernen",
    wordType: "VERB",
    hungarian: "tanulni",
    english: "to learn",
    swissGerman: "lerne",
  });
  await createVocabularyCard({
    id: "known-suggestion-hund",
    sourcePageNumber: 52,
    word: "Hund",
    wordType: "NOUN",
    hungarian: "kutya",
    ...suggested(),
  });
  await createVocabularyCard({
    id: "known-suggestion-katze",
    sourcePageNumber: 52,
    word: "Katze",
    wordType: "NOUN",
    hungarian: "macska",
    ...suggested(),
  });

  await startStudying(page, "goethe-a1");
  await grade(page, "tanulni", "Correct");
  await grade(page, "tanulni", "Correct");
  await markButton(page, "2 words").click();

  await expect(notifications(page).getByText("2 words marked as known", { exact: true })).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(anyMarkButton(page)).toHaveCount(0);
  await expect(allCaughtUp(page)).toBeVisible();
  await expect(statistics(page)).toBeVisible();
  for (const id of ["known-suggestion-hund", "known-suggestion-katze"]) {
    expect(await getCard(id)).toMatchObject({ readiness: "KNOWN", ...mastered });
  }
  expect((await getCard("celebration-completion-card"))?.readiness).toBe("READY");
});

test("marks words suggested since the page was shown too", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", ...suggested() });
  await createSimpleCard({ id: "ckad-node", ...suggested(), reps: 4 });
  await startStudying(page, "ckad-prep");
  await expect(markButton(page, "1 word")).toBeVisible();

  await setReps("ckad-node", 5);
  await markButton(page, "1 word").click();

  await expect(notifications(page).getByText("2 words marked as known", { exact: true })).toBeVisible();
  expect((await getCard("ckad-pod"))?.readiness).toBe("KNOWN");
  expect((await getCard("ckad-node"))?.readiness).toBe("KNOWN");
});

test("says nothing when no suggested word is left", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", ...suggested() });
  await startStudying(page, "ckad-prep");
  await expect(markButton(page, "1 word")).toBeVisible();

  await setReadiness("ckad-pod", "KNOWN");
  await markButton(page, "1 word").click();

  await expect(anyMarkButton(page)).toHaveCount(0);
  await expect(allCaughtUp(page)).toBeVisible();
  await expect(notifications(page)).toHaveCount(0);
});

for (const { width, height } of [
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 375, height: 667 },
  { width: 844, height: 390 },
]) {
  test(`both buttons are usable after studying together: ${width} by ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await createSource({
      ...goetheA1,
      cardTypes: "VOCABULARY",
      learningPartnerId: await createLearningPartner("Alice"),
    });
    await createVocabularyCard({
      id: "summary-known-suggestion",
      sourcePageNumber: 98,
      word: "Hund",
      wordType: "NOUN",
      hungarian: "kutya",
      english: "dog",
      swissGerman: "Hund",
      ...suggested(),
    });
    for (const { id, word, hungarian, hoursAgo } of [
      { id: "zusammen", word: "Zusammen", hungarian: "együtt", hoursAgo: 2 },
      { id: "allein", word: "Allein", hungarian: "egyedül", hoursAgo: 1 },
    ]) {
      await createVocabularyCard({
        id,
        word,
        wordType: "ADVERB",
        hungarian,
        state: "REVIEW",
        stability: 10,
        difficulty: 5,
        reps: 3,
        lastReview: new Date(Date.now() - 3 * hour),
        due: new Date(Date.now() - hoursAgo * hour),
      });
    }

    // Who starts decides which card comes first.
    await startSessionWith(page, "goethe-a1", "Test");
    await grade(page, "együtt", "Incorrect");
    await grade(page, "egyedül", "Incorrect");
    await grade(page, "együtt", "Correct");
    await grade(page, "egyedül", "Correct");

    await expect(allCaughtUp(page)).toBeVisible();
    await expect(statistics(page)).toBeVisible();
    for (const button of [markButton(page, "1 word"), exportButton(page)]) {
      await expect(button).toBeVisible();
      const { left, right, top, bottom } = await edges(button);
      expect(bottom - top).toBeGreaterThanOrEqual(48);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width);
      await button.scrollIntoViewIfNeeded();
      await expect(button).toBeInViewport({ ratio: 1 });
    }

    await markButton(page, "1 word").click();

    await expect(anyMarkButton(page)).toHaveCount(0);

    const downloading = page.waitForEvent("download");
    await exportButton(page).click();
    expect((await downloading).suggestedFilename()).toBe("struggled-cards.pdf");
  });
}

test("a failed marking changes nothing and can be tried again", async ({ page }) => {
  await createSource(goetheA1);
  await createSimpleCard({ id: "hund", sourceId: "goethe-a1", ...suggested() });
  await createSimpleCard({ id: "katze", sourceId: "goethe-a1", ...suggested() });
  let fail = () => {};
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route(
    markRequest,
    async (route) => {
      await failing;
      await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
    },
    { times: 1 },
  );
  await startStudying(page, "goethe-a1");
  await markButton(page, "2 words").click();
  await expect(markButton(page, "2 words")).toBeDisabled();

  fail();

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(allCaughtUp(page)).toBeVisible();
  await expect(markButton(page, "2 words")).toBeEnabled();
  expect((await getCard("hund"))?.readiness).toBe("READY");
  expect((await getCard("katze"))?.readiness).toBe("READY");

  await markButton(page, "2 words").click();

  await expect(notifications(page).getByText("2 words marked as known", { exact: true })).toBeVisible();
  expect((await getCard("hund"))?.readiness).toBe("KNOWN");
  expect((await getCard("katze"))?.readiness).toBe("KNOWN");
});

test("offers nothing when the suggested words cannot be counted", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 10 * day),
    due: new Date(Date.now() - hour),
  });
  await createSimpleCard({ id: "ckad-node", ...suggested() });
  await page.route(countRequest, (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }));

  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Pod?", "Correct");

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(allCaughtUp(page)).toBeVisible();
  await expect(anyMarkButton(page)).toHaveCount(0);
});
