import type { Locator, Page } from "@playwright/test";
import { themeColor } from "../app.ts";
import { createCard, createLearningPartner, createSource, deleteStudySessions, setReadiness } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const cardHeading = (page: Page, name: string) => flashcard(page).getByRole("heading", { name, exact: true });
const loadingCard = (page: Page) => page.getByRole("status", { name: "Loading card", exact: true });
const turnIndicator = (page: Page) => page.getByRole("status", { name: "Current turn", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const dueCards = (page: Page) => page.getByRole("group", { name: "Due cards", exact: true });
const dots = (page: Page) =>
  dueCards(page).getByRole("list", { name: "Study queue", exact: true }).getByRole("listitem");
/** The dots labelled with the learning state `state`. */
const dotsOf = (page: Page, state: string) =>
  dueCards(page).getByRole("listitem", { name: `State: ${state}`, exact: true });

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * hour);
const daysAgo = (days: number) => new Date(Date.now() - days * day);

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/** A review card's schedule, last graded three days ago. */
const reviewed = { state: "REVIEW", stability: 10, difficulty: 5, reps: 3, lastReview: daysAgo(3) };

/** Adds a ready simple card with the front `frontText`, new unless told otherwise. */
async function createSimpleCard(
  card: { id: string; sourceId: string; frontText: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({ readiness: "READY", backText: "The answer.", ...card });
}

/** Adds one ready vocabulary card to `sourceId` for each of `states`, all due yesterday. */
async function createVocabularyCards(sourceId: string, states: string[]): Promise<void> {
  const due = daysAgo(1);
  for (const [index, state] of states.entries()) {
    await createCard({
      id: `${sourceId}-${index}`,
      sourceId,
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: `Wort ${index}`, wordType: "NOUN", translation: { hu: `Szó ${index}` } },
      state,
      due,
    });
  }
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

/** Waits until the dots have `labels` in this order, the first dot and no other marked as current. */
async function expectQueue(page: Page, labels: string[]): Promise<void> {
  await expect
    .poll(() =>
      dots(page).evaluateAll((items) =>
        items.map((item) => ({ label: item.getAttribute("aria-label"), current: item.getAttribute("aria-current") })),
      ),
    )
    .toEqual(labels.map((label, index) => ({ label, current: index === 0 ? "step" : null })));
}

/** Where `locator` is on the page, with its right and bottom edges. */
async function edges(locator: Locator) {
  const { x, y, width, height } = (await locator.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height, width };
}

test("shows one labelled dot per due card in each state", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCards("goethe-a1", [
    ...["NEW", "NEW", "NEW"],
    ...["LEARNING", "LEARNING"],
    "REVIEW",
    ...["RELEARNING", "RELEARNING", "RELEARNING", "RELEARNING"],
  ]);

  await startStudying(page, "goethe-a1");

  await expect(dots(page)).toHaveCount(10);
  await expect(dotsOf(page, "New")).toHaveCount(3);
  await expect(dotsOf(page, "Learning")).toHaveCount(2);
  await expect(dotsOf(page, "Review")).toHaveCount(1);
  await expect(dotsOf(page, "Relearning")).toHaveCount(4);
  await expect(dueCards(page)).toHaveText("");
});

for (const { screen, viewport } of [
  { screen: "desktop", viewport: { width: 1400, height: 900 } },
  { screen: "phone", viewport: { width: 390, height: 844 } },
]) {
  test(`the dots stay in place when the answer is revealed: ${screen}`, async ({ page }) => {
    await createSource(ckadPrep);
    await createSimpleCard({
      id: "ckad-pod",
      sourceId: "ckad-prep",
      frontText: "What is a Pod?",
      due: hoursAgo(2),
    });
    await createSimpleCard({
      id: "ckad-service",
      sourceId: "ckad-prep",
      frontText: "What is a Service?",
      due: hoursAgo(1),
    });
    await page.setViewportSize(viewport);

    await startStudying(page, "ckad-prep");

    await expect(flashcard(page)).toHaveText("What is a Pod?");
    await expect(dots(page)).toHaveCount(2);
    await expect(incorrectButton(page)).toHaveCount(0);
    await expect(correctButton(page)).toHaveCount(0);
    const places = () => Promise.all([0, 1].map((index) => dots(page).nth(index).boundingBox()));
    const hidden = await places();

    await flashcard(page).click();

    await expect(incorrectButton(page)).toBeVisible();
    await expect(correctButton(page)).toBeVisible();
    await expect(dots(page)).toHaveCount(2);
    expect(await places()).toEqual(hidden);
  });
}

test("cards left out of the session or no longer ready have no dot", async ({ page }) => {
  await createSource({ ...ckadPrep, cardLimit: 3 });
  for (const [id, frontText, hours] of [
    ["ckad-pod", "What is a Pod?", 4],
    ["ckad-service", "What is a Service?", 3],
    ["ckad-job", "What is a Job?", 2],
    ["ckad-node", "What is a Node?", 1],
  ] as const) {
    await createSimpleCard({ id, sourceId: "ckad-prep", frontText, due: hoursAgo(hours) });
  }

  await startStudying(page, "ckad-prep");

  await expect(dots(page)).toHaveCount(3);

  await setReadiness("ckad-service", "DRAFT");
  await page.reload();
  await continueButton(page).click();

  await expect(dots(page)).toHaveCount(2);
});

test("each state has its own colour", async ({ page }) => {
  await createSource(goetheA1);
  for (const [id, state, days] of [
    ["lern", "LEARNING", 4],
    ["wiederholt", "REVIEW", 3],
    ["vergessen", "RELEARNING", 2],
    ["neu", "NEW", 1],
  ] as const) {
    await createSimpleCard({ id, sourceId: "goethe-a1", frontText: id, state, due: daysAgo(days) });
  }

  await startStudying(page, "goethe-a1");

  await expect(dots(page)).toHaveCount(4);
  const expected = [
    { label: "State: Learning", color: await themeColor(page, "--success") },
    { label: "State: Review", color: await themeColor(page, "--warn") },
    { label: "State: Relearning", color: await themeColor(page, "--destructive") },
    { label: "State: New", color: await themeColor(page, "--primary") },
  ];
  // Green, amber, red and blue are four different colours.
  expect(new Set(expected.map(({ color }) => color)).size).toBe(4);
  for (const [index, { label, color }] of expected.entries()) {
    await expect(dots(page).nth(index)).toHaveAccessibleName(label);
    await expect(dots(page).nth(index)).toHaveCSS("background-color", color);
  }
});

test("pointing at a dot names its state", async ({ page }) => {
  await createSource(goetheA1);
  await createSimpleCard({
    id: "lern",
    sourceId: "goethe-a1",
    frontText: "tanul",
    state: "LEARNING",
    due: daysAgo(2),
  });
  await createSimpleCard({ id: "neu", sourceId: "goethe-a1", frontText: "új", due: daysAgo(1) });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toHaveText("tanul");
  await expect(dots(page)).toHaveCount(2);

  // The browser draws a title outside the page, so the test reads the title itself.
  await dots(page).first().hover();
  await expect(dots(page).first()).toHaveAttribute("title", "Learning — Current card");

  await dots(page).last().hover();
  await expect(dots(page).last()).toHaveAttribute("title", "New");
});

test("the dots are in the order of the session", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 50 });
  await createSimpleCard({ id: "neu-uj", sourceId: "goethe-a1", frontText: "új", due: daysAgo(3) });
  await createSimpleCard({
    id: "alt-regi",
    sourceId: "goethe-a1",
    frontText: "régi",
    ...reviewed,
    due: daysAgo(1),
  });
  await createSimpleCard({
    id: "lern-tanul",
    sourceId: "goethe-a1",
    frontText: "tanul",
    state: "LEARNING",
    due: daysAgo(2),
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toHaveText("tanul");
  await expect
    .poll(() => dots(page).evaluateAll((items) => items.map((item) => item.getAttribute("aria-label"))))
    .toEqual(["State: Learning", "State: Review", "State: New"]);
});

test("only the current card's dot is larger and marked", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  for (const [index, days] of [2, 1].entries()) {
    await createCard({
      id: `szo-${index}`,
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: `Wort ${index}`, wordType: "NOUN", translation: { hu: `Szó ${index}` } },
      ...reviewed,
      due: daysAgo(days),
    });
  }

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page).getByRole("heading", { name: "Szó 0", exact: true })).toBeVisible();
  await expect(dots(page)).toHaveCount(2);
  const current = dots(page).first();
  const other = dots(page).last();
  await expect(current).toHaveAttribute("aria-current", "step");
  await expect(current).toHaveCSS("outline-style", "solid");
  await expect(current).toHaveCSS("outline-width", "2px");
  await expect(current).toHaveCSS("outline-offset", "-2px");
  await expect(current).toHaveCSS("outline-color", await themeColor(page, "--strong-foreground"));
  await expect(other).not.toHaveAttribute("aria-current");
  await expect(other).toHaveCSS("outline-style", "none");
  const [currentSize, otherSize] = [(await current.boundingBox())!, (await other.boundingBox())!];
  expect(currentSize.width).toBeCloseTo(otherSize.width * 1.5);
  expect(currentSize.height).toBeCloseTo(otherSize.height * 1.5);
  await expect(flashcard(page).getByLabel(/^State:/)).toHaveCount(0);
  await expect(flashcard(page).getByText(/^State:/)).toHaveCount(0);
});

test("no dots before the session starts", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCards("goethe-a1", ["NEW", "NEW", "NEW"]);

  await page.goto("/sources/goethe-a1/study");

  await expect(startButton(page)).toBeVisible();
  await expect(dueCards(page)).toHaveCount(0);
  await expect(dots(page)).toHaveCount(0);
});

test("the dots disappear when the last card is completed", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createCard({
    id: "dot-progress-review",
    sourceId: "goethe-a1",
    readiness: "READY",
    type: "VOCABULARY",
    data: { word: "lernen", wordType: "VERB", translation: { hu: "tanulni", en: "learn", ch: "lerne" } },
    ...reviewed,
  });

  await startStudying(page, "goethe-a1");

  await expect(dots(page)).toHaveCount(1);
  await expect(dots(page)).toHaveAccessibleName("State: Review");

  await flashcard(page).getByRole("heading", { name: "tanulni", exact: true }).click();
  await correctButton(page).click();

  await expect(page.getByRole("heading", { name: "All caught up!", exact: true })).toBeVisible();
  await expect(dueCards(page)).toHaveCount(0);
  await expect(dots(page)).toHaveCount(0);
});

test("the dots change with the source", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createSource({ ...goetheA2, cardTypes: "VOCABULARY" });
  await createVocabularyCards("goethe-a1", ["NEW", "NEW", "NEW", "LEARNING", "LEARNING"]);
  await createVocabularyCards("goethe-a2", ["NEW", "LEARNING", "LEARNING", "LEARNING", "LEARNING"]);

  await startStudying(page, "goethe-a1");

  await expect(dots(page)).toHaveCount(5);
  await expect(dotsOf(page, "New")).toHaveCount(3);
  await expect(dotsOf(page, "Learning")).toHaveCount(2);

  await page.getByRole("button", { name: "Goethe A1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Goethe A2", exact: true }).click();

  await expect(startButton(page)).toBeVisible();
  await expect(dueCards(page)).toHaveCount(0);
  await expect(dots(page)).toHaveCount(0);

  await startButton(page).click();

  await expect(dots(page)).toHaveCount(5);
  await expect(dotsOf(page, "New")).toHaveCount(1);
  await expect(dotsOf(page, "Learning")).toHaveCount(4);
});

test("the dots are beside the buttons on a tablet and a desktop", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCards("goethe-a1", ["NEW", "NEW", "NEW"]);
  await page.setViewportSize({ width: 768, height: 1024 });
  await startStudying(page, "goethe-a1");
  await flashcard(page).click();
  await expect(incorrectButton(page)).toBeVisible();
  await expect(dots(page)).toHaveCount(3);

  for (const viewport of [
    { width: 768, height: 1024 },
    { width: 1400, height: 900 },
  ]) {
    await page.setViewportSize(viewport);

    // The page takes a moment to lay itself out for another size.
    await expect(async () => {
      const button = await edges(incorrectButton(page));
      for (const index of [0, 1, 2]) {
        const dot = await edges(dots(page).nth(index));
        expect(dot.top).toBeGreaterThanOrEqual(button.top);
        expect(dot.bottom).toBeLessThanOrEqual(button.bottom);
        expect(dot.right).toBeLessThanOrEqual(button.left);
      }
      expect((await edges(dueCards(page))).right).toBeLessThanOrEqual(button.left);
      // The flashcard spans the grading area below it.
      const gradingArea = await edges(flashcard(page));
      expect((await edges(dots(page).first())).left).toBeCloseTo(gradingArea.left);
      expect((await edges(correctButton(page))).right).toBeLessThanOrEqual(gradingArea.right);
    }).toPass({ timeout: 5000 });
  }
});

test("the dots are below the buttons on a phone", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCards("goethe-a1", ["NEW", "NEW", "NEW"]);
  await page.setViewportSize({ width: 390, height: 844 });

  await startStudying(page, "goethe-a1");
  await flashcard(page).click();

  await expect(incorrectButton(page)).toBeVisible();
  await expect(dots(page)).toHaveCount(3);
  const area = await edges(dueCards(page));
  expect(area.top).toBeGreaterThanOrEqual((await edges(incorrectButton(page))).bottom);
  expect(area.top).toBeGreaterThanOrEqual((await edges(correctButton(page))).bottom);
  for (const index of [0, 1, 2]) {
    expect((await edges(dots(page).nth(index))).top).toBeGreaterThanOrEqual(area.top);
  }
  // The flashcard spans the grading area below it.
  const gradingArea = await edges(flashcard(page));
  expect(area.left).toBeCloseTo(gradingArea.left);
  expect(area.width).toBeCloseTo(gradingArea.width);
});

/** Checks that the area of the dots is at most 60 px high and has nothing to scroll to sideways. */
async function expectBoundedArea(page: Page): Promise<void> {
  expect((await dueCards(page).boundingBox())!.height).toBeLessThanOrEqual(60);
  expect(await dueCards(page).evaluate((area) => area.scrollWidth - area.clientWidth)).toBe(0);
}

test("fifty dots stay within a bounded area", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY", cardLimit: 50, newCardLimit: 50 });
  await createVocabularyCards("goethe-a1", Array(100).fill("NEW"));
  await page.setViewportSize({ width: 768, height: 1024 });

  await startStudying(page, "goethe-a1");

  await expect(dots(page)).toHaveCount(50);
  await expect(dotsOf(page, "New")).toHaveCount(50);
  await expectBoundedArea(page);
  const area = (await dueCards(page).boundingBox())!;
  expect(area.width).toBeGreaterThan(200);
  expect(area.height).toBeGreaterThan(8);
  await expect(page.getByRole("button", { name: "Goethe A1", exact: true })).toBeInViewport({ ratio: 1 });
});

test("more dots than fit are reached by scrolling", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY", cardLimit: 100, newCardLimit: 100 });
  await createVocabularyCards("goethe-a1", Array(100).fill("NEW"));
  await page.setViewportSize({ width: 390, height: 844 });

  await startStudying(page, "goethe-a1");

  await expect(dots(page)).toHaveCount(100);
  await expectBoundedArea(page);
  await expect(dots(page).last()).not.toBeInViewport();

  await dueCards(page).hover();
  await page.mouse.wheel(0, 1000);

  await expect(dots(page).last()).toBeInViewport({ ratio: 1 });
  await expectBoundedArea(page);
});

/**
 * Adds the source "Dot queue" with four ready nouns in review, "Szó 0" to
 * "Szó 3" in the order they are due, of which a session holds three.
 */
async function createDotQueue(learningPartnerId: number | null = null): Promise<void> {
  await createSource({
    id: "dot-queue",
    name: "Dot queue",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    cardLimit: 3,
    learningPartnerId,
  });
  for (const index of [0, 1, 2, 3]) {
    await createCard({
      id: `dot-queue-${index}`,
      sourceId: "dot-queue",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: `Wort ${index}`, wordType: "NOUN", translation: { hu: `Szó ${index}` } },
      ...reviewed,
      lastReview: daysAgo(5),
      due: daysAgo(4 - index),
    });
  }
}

/** Reveals the shown card, whose heading is `front`, with the h key. */
async function revealWithKey(page: Page, front: string): Promise<void> {
  await expect(cardHeading(page, front)).toBeVisible();
  await page.keyboard.press("h");
  await expect(correctButton(page)).toBeVisible();
}

/** Skips the revealed card from "Card actions". */
async function skipCard(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Card actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Skip Card", exact: true }).click();
}

test("the dots follow a session studied alone", async ({ page }) => {
  await createDotQueue();

  await startStudying(page, "dot-queue");

  await expect(cardHeading(page, "Szó 0")).toBeVisible();
  await expectQueue(page, ["State: Review", "State: Review", "State: Review"]);

  await revealWithKey(page, "Szó 0");
  await incorrectButton(page).click();

  await expect(cardHeading(page, "Szó 1")).toBeVisible();
  await expectQueue(page, ["State: Review", "State: Review", "State: Relearning"]);

  await revealWithKey(page, "Szó 1");
  await correctButton(page).click();

  await expect(cardHeading(page, "Szó 2")).toBeVisible();
  await expectQueue(page, ["State: Review", "State: Relearning"]);

  await revealWithKey(page, "Szó 2");
  await skipCard(page);

  await expect(cardHeading(page, "Szó 0")).toBeVisible();
  await expectQueue(page, ["State: Relearning", "State: Review"]);

  await page.reload();
  await continueButton(page).click();

  await expect(cardHeading(page, "Szó 0")).toBeVisible();
  await expectQueue(page, ["State: Relearning", "State: Review"]);
});

/**
 * Starts the session of dot-queue with `starter` taking the first card. Who
 * starts is drawn at random, so while it is someone else the session is
 * removed and started again.
 */
async function startDotQueueWith(page: Page, starter: string): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt++) {
    await deleteStudySessions("dot-queue");
    await startStudying(page, "dot-queue");
    await expect(turnIndicator(page)).toHaveText(/\S/);
    if ((await turnIndicator(page).innerText()) === starter) return;
  }
  throw new Error(`${starter} started none of 20 sessions`);
}

for (const { starter, other, order } of [
  { starter: "Test", other: "Dot partner", order: ["Szó 0", "Szó 2", "Szó 1"] },
  { starter: "Dot partner", other: "Test", order: ["Szó 2", "Szó 0", "Szó 1"] },
]) {
  test(`the dots follow a session studied together: ${starter} starting`, async ({ page }) => {
    await createDotQueue(await createLearningPartner("Dot partner"));
    const [first, second, third] = order;

    await startDotQueueWith(page, starter);

    await expect(cardHeading(page, first)).toBeVisible();
    await expectQueue(page, ["State: Review", "State: Review", "State: Review"]);

    await revealWithKey(page, first);
    await incorrectButton(page).click();

    await expect(cardHeading(page, second)).toBeVisible();
    await expect(turnIndicator(page)).toHaveText(other);
    await expectQueue(page, ["State: Review", "State: Review", "State: Relearning"]);

    await revealWithKey(page, second);
    await correctButton(page).click();

    await expect(cardHeading(page, third)).toBeVisible();
    await expectQueue(page, ["State: Review", "State: Relearning"]);

    await revealWithKey(page, third);
    await skipCard(page);

    await expect(cardHeading(page, first)).toBeVisible();
    await expectQueue(page, ["State: Relearning", "State: Review"]);

    await page.reload();
    await continueButton(page).click();

    await expect(cardHeading(page, first)).toBeVisible();
    await expectQueue(page, ["State: Relearning", "State: Review"]);
  });
}

test("a failed grading leaves the dots unchanged", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", sourceId: "ckad-prep", frontText: "What is a Pod?", due: hoursAgo(2) });
  await createSimpleCard({
    id: "ckad-service",
    sourceId: "ckad-prep",
    frontText: "What is a Service?",
    due: hoursAgo(1),
  });
  await page.route("**/api/study/sessions/*/grades", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toHaveText("What is a Pod?");
  await flashcard(page).click();

  await correctButton(page).click();

  await expect(notifications(page).getByRole("listitem")).toContainText("Service unavailable");
  await expect(correctButton(page)).toBeEnabled();
  await expectQueue(page, ["State: New", "State: New"]);
});

test("the dots stay while the next card is fetched", async ({ page }) => {
  await createSource({ id: "slow-queue", name: "Slow queue", languageLevel: "A1", cardTypes: "VOCABULARY" });
  for (const [word, hours] of [
    ["first", 2],
    ["second", 1],
  ] as const) {
    await createCard({
      id: `slow-${word}`,
      sourceId: "slow-queue",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word, wordType: "NOUN", translation: { hu: word } },
      due: hoursAgo(hours),
    });
  }
  await startStudying(page, "slow-queue");
  await expect(cardHeading(page, "first")).toBeVisible();
  await expectQueue(page, ["State: New", "State: New"]);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/sessions/*/next-card?*", async (route) => {
    await answering;
    await route.fallback();
  });
  await revealWithKey(page, "first");
  const places = () => Promise.all([0, 1].map((index) => dots(page).nth(index).boundingBox()));
  const before = await places();
  // Whether both dots are visible, on every frame from here on.
  const frames = await dueCards(page)
    .getByRole("list", { name: "Study queue", exact: true })
    .evaluateHandle((list) => {
      const items = [...list.children];
      const visible: boolean[] = [];
      const record = () => {
        visible.push(items.every((item) => item.checkVisibility()));
        requestAnimationFrame(record);
      };
      record();
      return visible;
    });

  await incorrectButton(page).click();

  await expect(loadingCard(page)).toBeVisible();
  await expectQueue(page, ["State: New", "State: New"]);
  expect(await places()).toEqual(before);

  answer();

  await expect(cardHeading(page, "second")).toBeVisible();
  await expectQueue(page, ["State: New", "State: Learning"]);
  const visible = await frames.jsonValue();
  expect(visible.length).toBeGreaterThan(1);
  expect(visible).not.toContain(false);
});

/** How a dot looks on one frame. */
type DotFrame = { label: string | null; left: number; width: number; color: string; opacity: number };

/**
 * Records how each dot shown now looks on every frame from here on, in the
 * order they have now. A dot is followed wherever it goes in the list.
 */
async function recordDots(page: Page) {
  return dueCards(page)
    .getByRole("list", { name: "Study queue", exact: true })
    .evaluateHandle((list) => {
      const items = [...list.children];
      const frames: DotFrame[][] = [];
      const record = () => {
        frames.push(
          items.map((item) => {
            const { left, width } = item.getBoundingClientRect();
            const { backgroundColor, opacity } = getComputedStyle(item);
            return {
              label: item.getAttribute("aria-label"),
              left,
              width,
              color: backgroundColor,
              opacity: Number(opacity),
            };
          }),
        );
        requestAnimationFrame(record);
      };
      record();
      return frames;
    });
}

/** The recorded frames, once the dots have changed and then stood still for twenty frames. */
async function settledFrames(recording: Awaited<ReturnType<typeof recordDots>>): Promise<DotFrame[][]> {
  await expect
    .poll(() =>
      recording.evaluate((frames) => {
        const looks = frames.map((frame) => JSON.stringify(frame));
        const last = looks.at(-1);
        return last !== looks[0] && looks.slice(-20).every((look) => look === last);
      }),
    )
    .toBe(true);
  return recording.jsonValue();
}

/** Whether `values` takes at least one value strictly between its first and its last. */
function passesBetween(values: number[]): boolean {
  const [from, to] = [values[0], values.at(-1)!];
  return values.some((value) => value > Math.min(from, to) + 0.1 && value < Math.max(from, to) - 0.1);
}

/** Starts a session of dot-queue and reveals its first card; waits for the three dots. */
async function revealFirstOfDotQueue(page: Page): Promise<void> {
  await createDotQueue();
  await startStudying(page, "dot-queue");
  await revealWithKey(page, "Szó 0");
  await expectQueue(page, ["State: Review", "State: Review", "State: Review"]);
}

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("a graded card's dot glides to the end", async ({ page }) => {
    await revealFirstOfDotQueue(page);
    const amber = await themeColor(page, "--warn");
    const red = await themeColor(page, "--destructive");
    const recording = await recordDots(page);

    await incorrectButton(page).click();

    await expect(cardHeading(page, "Szó 1")).toBeVisible();
    await expectQueue(page, ["State: Review", "State: Review", "State: Relearning"]);
    const frames = await settledFrames(recording);
    const [graded, second, third] = [0, 1, 2].map((index) => frames.map((frame) => frame[index]));
    const lefts = (dot: DotFrame[]) => dot.map(({ left }) => left);
    const widths = (dot: DotFrame[]) => dot.map(({ width }) => width);

    // The graded dot goes from the first place to the last, the others one place forward.
    expect(second.at(-1)!.left).toBeCloseTo(graded[0].left);
    expect(third.at(-1)!.left).toBeLessThan(third[0].left);
    expect(third.at(-1)!.left).toBeGreaterThan(second.at(-1)!.left);
    expect(graded.at(-1)!.left).toBeGreaterThan(third.at(-1)!.left);
    for (const dot of [graded, second, third]) {
      expect(passesBetween(lefts(dot))).toBe(true);
    }

    expect(graded[0].color).toBe(amber);
    expect(graded.at(-1)!.color).toBe(red);
    expect(graded.some(({ color }) => color !== amber && color !== red)).toBe(true);

    // The graded dot shrinks while the new current one grows.
    expect(graded.at(-1)!.width).toBeLessThan(graded[0].width);
    expect(second.at(-1)!.width).toBeGreaterThan(second[0].width);
    expect(passesBetween(widths(graded))).toBe(true);
    expect(passesBetween(widths(second))).toBe(true);
  });

  test("the dot of a card that leaves the session fades away", async ({ page }) => {
    await revealFirstOfDotQueue(page);
    const recording = await recordDots(page);

    await correctButton(page).click();

    await expect(cardHeading(page, "Szó 1")).toBeVisible();
    await expectQueue(page, ["State: Review", "State: Review"]);
    const opacities = (await settledFrames(recording)).map(([graded]) => graded.opacity);
    expect(opacities[0]).toBe(1);
    expect(opacities.some((opacity) => opacity > 0 && opacity < 1)).toBe(true);
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("reduced motion changes the dots at once", async ({ page }) => {
    await revealFirstOfDotQueue(page);
    const recording = await recordDots(page);

    await incorrectButton(page).click();

    await expect(cardHeading(page, "Szó 1")).toBeVisible();
    await expectQueue(page, ["State: Review", "State: Review", "State: Relearning"]);
    const frames = await settledFrames(recording);
    // Every frame shows the dots either as they were or as they end up.
    const looks = new Set(frames.map((frame) => JSON.stringify(frame)));
    expect(looks).toEqual(new Set([JSON.stringify(frames[0]), JSON.stringify(frames.at(-1))]));
  });

  test("the dot of a card that leaves the session is gone at once", async ({ page }) => {
    await revealFirstOfDotQueue(page);
    const recording = await recordDots(page);

    await correctButton(page).click();

    await expect(cardHeading(page, "Szó 1")).toBeVisible();
    await expectQueue(page, ["State: Review", "State: Review"]);
    const looks = new Set((await settledFrames(recording)).map((frame) => JSON.stringify(frame)));
    expect(looks.size).toBe(2);
  });
});
