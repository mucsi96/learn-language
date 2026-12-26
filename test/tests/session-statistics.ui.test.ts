import type { Locator, Page } from "@playwright/test";
import { themeColor } from "../app.ts";
import { createCard, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
test.use({ timezoneId: new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC" });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardHeading = (page: Page, name: string) =>
  page.getByRole("region", { name: "Flashcard", exact: true }).getByRole("heading", { name, exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
/** The confetti, which assistive technology doesn't find. */
const confetti = (page: Page) => page.getByRole("img", { name: "Confetti", exact: true, includeHidden: true });

const day = 24 * 60 * 60 * 1000;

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
