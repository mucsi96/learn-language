import type { Locator, Page } from "@playwright/test";
import { themeColor } from "../app.ts";
import { createCard, createReviewLog, createSource, createStudySession } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const hoursBehindUtc = new Date().getUTCHours() >= 23 ? 12 : 0;
test.use({ timezoneId: hoursBehindUtc === 12 ? "Etc/GMT+12" : "UTC" });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardHeading = (page: Page, name: string) =>
  page.getByRole("region", { name: "Flashcard", exact: true }).getByRole("heading", { name, exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
/** The confetti, which assistive technology doesn't find. */
const confetti = (page: Page) => page.getByRole("img", { name: "Confetti", exact: true, includeHidden: true });

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
const statistics = (page: Page) => page.getByRole("region", { name: "Session statistics", exact: true });
/** The figure `name` of the session statistics, such as "Good reviews". */
const figure = (page: Page, name: string) => statistics(page).getByRole("group", { name, exact: true });

const hour = 60 * 60 * 1000;
const day = 24 * hour;

/** When the learner's current day started, in the browser's time zone. */
const learnersMidnight = () => {
  const behind = hoursBehindUtc * hour;
  return new Date(Math.floor((Date.now() - behind) / day) * day + behind);
};

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" };

/** Adds the ready vocabulary card confetti-test-card for "feiern" to Goethe A1, by default new and due now. */
async function createFeiern(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createCard({
    id: "confetti-test-card",
    sourceId: "goethe-a1",
    readiness: "READY",
    type: "VOCABULARY",
    data: {
      word: "feiern",
      wordType: "VERB",
      translation: { hu: "ünnepelni", en: "to celebrate", ch: "fiire" },
      examples: [],
    },
    ...card,
  });
}

/** Adds the card for "feiern" in the review state, so that grading it Correct once finishes the session. */
async function createLearnedFeiern(): Promise<void> {
  await createFeiern({
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 10 * day),
  });
}

const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/** Adds a ready simple card with the front `frontText` to CKAD Prep, by default new and due now. */
async function createCkadCard(
  card: { id: string; frontText: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({ sourceId: "ckad-prep", readiness: "READY", backText: "See the Kubernetes docs.", ...card });
}

/** The schedule of a card in review, last graded 3 days ago. */
const inReview = () => ({
  state: "REVIEW",
  stability: 10,
  difficulty: 5,
  reps: 3,
  lastReview: new Date(Date.now() - 3 * day),
});

/**
 * Adds a session of the source `sourceId` that the learner finished today,
 * alone, with one simple card per grading, each graded once.
 */
async function createFinishedSession(
  session: { id: string; sourceId: string },
  gradings: { rating: number; reviewDuration: number }[],
): Promise<void> {
  const now = new Date();
  const schedule = { state: "REVIEW", due: new Date(now.getTime() + 5 * day), stability: 10, difficulty: 5 };
  const cards = gradings.map((grading, index) => ({ cardId: `${session.sourceId}-${index + 1}`, ...grading }));
  for (const { cardId, rating, reviewDuration } of cards) {
    await createCard({
      id: cardId,
      sourceId: session.sourceId,
      readiness: "READY",
      frontText: `Question ${cardId}`,
      backText: `Answer ${cardId}`,
      reps: 4,
      lastReview: now,
      ...schedule,
    });
    await createReviewLog({
      cardId,
      rating,
      reviewDuration,
      review: now,
      elapsedDays: 0,
      scheduledDays: 5,
      ...schedule,
    });
  }
  await createStudySession({ ...session, createdAt: now, cardIds: cards.map(({ cardId }) => cardId) });
}

/** Opens the study page of `sourceId` and continues today's study session. */
async function continueStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await continueButton(page).click();
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

/** Clicks the shown card's heading `front` and grades the card Correct. */
async function gradeCorrect(page: Page, front: string): Promise<void> {
  await cardHeading(page, front).click();
  await correctButton(page).click();
  await expect(correctButton(page)).toHaveCount(0);
}

/** Reveals the shown simple card with the front `front` and grades it. */
async function grade(page: Page, front: string, grade: "Correct" | "Incorrect"): Promise<void> {
  await page.getByRole("region", { name: "Flashcard", exact: true }).getByText(front, { exact: true }).click();
  await page.getByRole("button", { name: grade, exact: true }).click();
  await expect(correctButton(page)).toHaveCount(0);
}

/**
 * Reveals the shown simple card with the front `front` `seconds` after it was
 * shown, and grades it. Needs the browser's clock to stand still, so that no
 * other time passes on it.
 */
async function gradeAfter(page: Page, seconds: number, front: string, answer: "Correct" | "Incorrect"): Promise<void> {
  await expect(
    page.getByRole("region", { name: "Flashcard", exact: true }).getByText(front, { exact: true }),
  ).toBeVisible();
  const shown = await page.evaluate(() => Date.now());
  await page.clock.setFixedTime(shown + seconds * 1000);
  await grade(page, front, answer);
}

/** Checks the time all cards took, and one card on average, as they are written. */
async function expectTimes(page: Page, { total, average }: { total: string; average: string }): Promise<void> {
  await expect(figure(page, "Total time").getByText(total, { exact: true })).toBeVisible();
  await expect(figure(page, "Average per card").getByText(average, { exact: true })).toBeVisible();
}

/** Checks how many cards went well, with the accuracy in percent and its bar filled to it. */
async function expectResults(
  page: Page,
  { good, struggled, accuracy }: { good: number; struggled: number; accuracy: number },
): Promise<void> {
  await expect(figure(page, "Good reviews").getByText(String(good), { exact: true })).toBeVisible();
  await expect(figure(page, "Struggled reviews").getByText(String(struggled), { exact: true })).toBeVisible();
  await expect(figure(page, "Accuracy").getByText(`${accuracy}%`, { exact: true })).toBeVisible();
  const bar = figure(page, "Accuracy").getByRole("meter", { name: "Accuracy", exact: true });
  await expect(bar).toHaveAttribute("aria-valuenow", String(accuracy));
  const filled = await bar.evaluate(
    (meter) => meter.firstElementChild!.getBoundingClientRect().width / meter.getBoundingClientRect().width,
  );
  expect(filled * 100).toBeCloseTo(accuracy, 0);
}

/** Where each piece of the confetti is in the viewport, as its centre. */
async function piecePlaces(layer: Locator): Promise<{ x: number; y: number }[]> {
  return layer.evaluate((element) =>
    [...element.children].map((piece) => {
      const { x, y, width, height } = piece.getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    }),
  );
}

test("confetti falls once all cards are caught up", async ({ page }) => {
  await createSource(goetheA1);
  await createFeiern();

  await startStudying(page, "goethe-a1");

  await expect(cardHeading(page, "ünnepelni")).toBeVisible();
  await expect(confetti(page)).toHaveCount(0);

  await gradeCorrect(page, "ünnepelni");
  await expect(cardHeading(page, "ünnepelni")).toBeVisible();
  await expect(confetti(page)).toHaveCount(0);
  await gradeCorrect(page, "ünnepelni");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(confetti(page)).toBeVisible();
  const before = await piecePlaces(confetti(page));
  expect(await confetti(page).boundingBox()).toEqual({ x: 0, y: 0, ...page.viewportSize() });
  const colors = await confetti(page).evaluate((layer) =>
    [...layer.children].map((piece) => getComputedStyle(piece).backgroundColor),
  );
  // Every piece that moves falls: most have after a while, and none has risen.
  let now = before;
  await expect
    .poll(async () => {
      now = await piecePlaces(confetti(page));
      return now.filter(({ y }, piece) => y > before[piece].y).length;
    })
    .toBeGreaterThan(before.length / 2);
  expect(now.filter(({ y }, piece) => y < before[piece].y)).toEqual([]);
  await expect(page.getByRole("img", { name: "Confetti", exact: true })).toHaveCount(0);

  // It is gone after 5 seconds at the latest, and the page stays.
  await expect(confetti(page)).toHaveCount(0, { timeout: 10_000 });
  await expect(allCaughtUp(page)).toBeVisible();

  const themeColors = await Promise.all(
    ["--primary", "--success", "--warn", "--destructive"].map((name) => themeColor(page, name)),
  );
  expect([...new Set(colors)].sort()).toEqual(themeColors.sort());
});

test("the page can be used while the confetti falls", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createLearnedFeiern();
  await startStudying(page, "goethe-a1");
  await gradeCorrect(page, "ünnepelni");
  await expect(allCaughtUp(page)).toBeVisible();
  // Paused in mid-air, the confetti can't end by itself before the source is switched.
  await page.evaluate(() => document.getAnimations().forEach((animation) => animation.pause()));
  await expect(confetti(page)).toBeVisible();

  await page.getByRole("banner").getByRole("button", { name: "Goethe A1", exact: true }).click();
  await expect(confetti(page)).toBeVisible();
  await page.getByRole("menuitem", { name: "Goethe A2", exact: true }).click();

  await expect(page).toHaveURL("/sources/goethe-a2/study");
  await expect(startButton(page)).toBeVisible();
  await expect(confetti(page)).toHaveCount(0);
});

test("with reduced motion the confetti stands still", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await createSource(goetheA1);
  await createLearnedFeiern();
  await startStudying(page, "goethe-a1");
  await gradeCorrect(page, "ünnepelni");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(confetti(page)).toBeVisible();
  const before = await piecePlaces(confetti(page));
  await page.evaluate(async () => {
    for (let frame = 0; frame < 30; frame++) await new Promise(requestAnimationFrame);
  });
  expect(await piecePlaces(confetti(page))).toEqual(before);

  // Spread over the page: every quarter of the viewport has some.
  const { width, height } = page.viewportSize()!;
  const quarters = new Set(before.map(({ x, y }) => `${x < width / 2 ? "left" : "right"} ${y < height / 2 ? "top" : "bottom"}`));
  expect(before.every(({ x, y }) => x >= 0 && x <= width && y >= 0 && y <= height)).toBe(true);
  expect([...quarters].sort()).toEqual(["left bottom", "left top", "right bottom", "right top"]);

  await expect(confetti(page)).toHaveCount(0, { timeout: 10_000 });
});

test("the statistics are shown again when returning the same day", async ({ page }) => {
  await createSource(goetheA1);
  const now = new Date();
  for (const { id, word, hungarian, rating } of [
    { id: "statistik-statisztika", word: "Statistik", hungarian: "statisztika", rating: 3 },
    { id: "ergebnis-eredmeny", word: "Ergebnis", hungarian: "eredmény", rating: 1 },
  ]) {
    const schedule = { state: "REVIEW", due: new Date(now.getTime() + 5 * day), stability: 10, difficulty: 5 };
    await createCard({
      id,
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word, wordType: "NOUN", translation: { hu: hungarian }, examples: [] },
      reps: 4,
      lastReview: now,
      ...schedule,
    });
    await createReviewLog({ cardId: id, rating, review: now, elapsedDays: 0, scheduledDays: 5, ...schedule });
  }
  await createStudySession({
    id: "7c1e5a90-2b3d-4c6f-8e1a-5d4c3b2a1f0e",
    sourceId: "goethe-a1",
    createdAt: now,
    cardIds: ["statistik-statisztika", "ergebnis-eredmeny"],
  });
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();
  await expectResults(page, { good: 1, struggled: 1, accuracy: 50 });

  await page.reload();

  await expect(page.getByRole("heading", { name: "Welcome back!", exact: true })).toBeVisible();
  await expect(statistics(page)).toHaveCount(0);

  await continueButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(confetti(page)).toBeVisible();
  await expectResults(page, { good: 1, struggled: 1, accuracy: 50 });
});

test("a card graded several times counts once", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });

  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Pod?", "Correct");
  await grade(page, "What is a Pod?", "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
  await expectResults(page, { good: 1, struggled: 0, accuracy: 100 });
});

test("one wrong answer makes a card struggled", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });

  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Pod?", "Correct");
  await grade(page, "What is a Pod?", "Incorrect");
  await grade(page, "What is a Pod?", "Correct");
  await grade(page, "What is a Pod?", "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
  await expectResults(page, { good: 0, struggled: 1, accuracy: 0 });
});

test("the accuracy is rounded to a whole percent", async ({ page }) => {
  await createSource(ckadPrep);
  for (const { id, frontText, hoursAgo } of [
    { id: "ckad-pod", frontText: "What is a Pod?", hoursAgo: 3 },
    { id: "ckad-service", frontText: "What is a Service?", hoursAgo: 2 },
    { id: "ckad-job", frontText: "What is a Job?", hoursAgo: 1 },
  ]) {
    await createCkadCard({ id, frontText, due: new Date(Date.now() - hoursAgo * hour), ...inReview() });
  }

  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Pod?", "Correct");
  await grade(page, "What is a Service?", "Correct");
  await grade(page, "What is a Job?", "Incorrect");
  await grade(page, "What is a Job?", "Correct");

  await expectResults(page, { good: 2, struggled: 1, accuracy: 67 });
});

test("failed statistics leave the celebration in place", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?", ...inReview() });
  await page.route("**/api/study/sessions/*/statistics?*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Pod?", "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(confetti(page)).toBeVisible();
  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(allCaughtUp(page)).toBeVisible();
  await expect(statistics(page)).toHaveCount(0);
});

test("session statistics appear after the last card", async ({ page }) => {
  await createSource(goetheA1);
  for (const { id, word, gender, translation, hoursAgo } of [
    {
      id: "statistik-statisztika",
      word: "Statistik",
      gender: "FEMININE",
      translation: { hu: "statisztika", en: "statistics", ch: "Statistik" },
      hoursAgo: 2,
    },
    {
      id: "ergebnis-eredmeny",
      word: "Ergebnis",
      gender: "NEUTER",
      translation: { hu: "eredmény", en: "result", ch: "Ergebnis" },
      hoursAgo: 1,
    },
  ]) {
    await createCard({
      id,
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word, wordType: "NOUN", gender, translation, examples: [] },
      ...inReview(),
      due: new Date(Date.now() - hoursAgo * hour),
      lastReview: new Date(),
    });
  }

  await startStudying(page, "goethe-a1");

  await expect(cardHeading(page, "statisztika")).toBeVisible();
  await expect(statistics(page)).toHaveCount(0);

  await grade(page, "statisztika", "Correct");
  await grade(page, "eredmény", "Incorrect");
  await grade(page, "eredmény", "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(statistics(page)).toBeVisible();
  await expect(figure(page, "Total time").getByText(/^\d+s$/)).toBeVisible();
  await expect(figure(page, "Average per card").getByText(/^\d+s$/)).toBeVisible();
  await expectResults(page, { good: 1, struggled: 1, accuracy: 50 });
});

test("a session without gradings shows zeros", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    due: new Date(Date.now() + 5 * day),
    ...inReview(),
  });

  await startStudying(page, "ckad-prep");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(confetti(page)).toBeVisible();
  await expectTimes(page, { total: "0s", average: "0s" });
  await expectResults(page, { good: 0, struggled: 0, accuracy: 0 });
});

test("each figure has its label", async ({ page }) => {
  await createSource(ckadPrep);
  await createFinishedSession({ id: "1d2c3b4a-5f6e-4a7b-9c8d-0e1f2a3b4c5d", sourceId: "ckad-prep" }, [
    { rating: 3, reviewDuration: 5000 },
    { rating: 3, reviewDuration: 5000 },
    { rating: 3, reviewDuration: 5000 },
    { rating: 1, reviewDuration: 5000 },
  ]);

  await continueStudying(page, "ckad-prep");

  await expectTimes(page, { total: "20s", average: "5s" });
  await expectResults(page, { good: 3, struggled: 1, accuracy: 75 });
  for (const [name, label] of [
    ["Total time", "Total time"],
    ["Average per card", "Avg per card"],
    ["Good reviews", "Good"],
    ["Struggled reviews", "Struggled"],
    ["Accuracy", "Accuracy"],
  ]) {
    await expect(figure(page, name).getByText(label, { exact: true })).toBeVisible();
  }
});

test("only today's gradings of the session's cards count", async ({ page }) => {
  await createSource(ckadPrep);
  await createSource({ ...goetheA1, cardTypes: "SIMPLE" });
  const yesterday = new Date(learnersMidnight().getTime() - 60_000);
  const relearning = { state: "RELEARNING", due: new Date(), stability: 10, difficulty: 5, learningSteps: 0 };
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    reps: 3,
    lastReview: yesterday,
    ...relearning,
  });
  await createReviewLog({
    cardId: "ckad-pod",
    rating: 1,
    reviewDuration: 20_000,
    review: yesterday,
    elapsedDays: 0,
    scheduledDays: 0,
    ...relearning,
  });
  await createFinishedSession({ id: "2e3d4c5b-6a7f-4b8c-8d9e-1f2a3b4c5d6e", sourceId: "goethe-a1" }, [
    { rating: 1, reviewDuration: 7000 },
  ]);
  await page.clock.setFixedTime(Date.now());

  await startStudying(page, "ckad-prep");
  await gradeAfter(page, 4, "What is a Pod?", "Correct");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(figure(page, "Total time").getByText("4s", { exact: true })).toBeVisible();
  await expectResults(page, { good: 1, struggled: 0, accuracy: 100 });
});

test("only the first time a card is answered counts", async ({ page }) => {
  await createSource(ckadPrep);
  for (const { id, frontText, hoursAgo } of [
    { id: "ckad-pod", frontText: "What is a Pod?", hoursAgo: 2 },
    { id: "ckad-service", frontText: "What is a Service?", hoursAgo: 1 },
  ]) {
    await createCkadCard({ id, frontText, due: new Date(Date.now() - hoursAgo * hour), ...inReview() });
  }
  await page.clock.setFixedTime(Date.now());

  await startStudying(page, "ckad-prep");
  await gradeAfter(page, 4, "What is a Pod?", "Correct");
  await gradeAfter(page, 8, "What is a Service?", "Incorrect");
  await gradeAfter(page, 30, "What is a Service?", "Correct");

  await expectTimes(page, { total: "12s", average: "6s" });
});

test("times of a minute or more show minutes and seconds", async ({ page }) => {
  await createSource(ckadPrep);
  await createFinishedSession({ id: "3f4e5d6c-7b8a-4c9d-9e0f-2a3b4c5d6e7f", sourceId: "ckad-prep" }, [
    { rating: 3, reviewDuration: 95_000 },
    { rating: 3, reviewDuration: 30_000 },
  ]);

  await continueStudying(page, "ckad-prep");

  await expectTimes(page, { total: "2m 5s", average: "1m 3s" });
});

test("full minutes and more than an hour are written in minutes", async ({ page }) => {
  await createSource(ckadPrep);
  await createSource(goetheA1);
  await createFinishedSession({ id: "4a5f6e7d-8c9b-4d0e-8f1a-3b4c5d6e7f80", sourceId: "ckad-prep" }, [
    { rating: 3, reviewDuration: 59_600 },
  ]);
  await createFinishedSession({ id: "5b6a7f8e-9d0c-4e1f-9a2b-4c5d6e7f8091", sourceId: "goethe-a1" }, [
    { rating: 3, reviewDuration: 3_665_000 },
  ]);

  await continueStudying(page, "ckad-prep");
  await expect(figure(page, "Total time").getByText("1m 0s", { exact: true })).toBeVisible();

  await continueStudying(page, "goethe-a1");
  await expect(figure(page, "Total time").getByText("61m 5s", { exact: true })).toBeVisible();
});
