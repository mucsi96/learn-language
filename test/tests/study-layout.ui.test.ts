import type { Page } from "@playwright/test";
import { edges, keepScreenAreas } from "../app.ts";
import { createSentenceCard } from "../cards.ts";
import { createLearningPartner, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createFinishedSession } from "../study.ts";

// A session is continued on the learner's day it was started, so the browser
// has the day the test arranges it on.
test.use({ timezoneId: "UTC" });

const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const dueCards = (page: Page) => page.getByRole("group", { name: "Due cards", exact: true });
const profileMenu = (page: Page) => page.getByRole("button", { name: "Profile menu", exact: true });

/**
 * Starts studying the source Speech A1, which holds only a sentence card with
 * the front "Könyvet olvasok." and the back "Ich lese ein Buch.".
 */
async function studySentence(page: Page): Promise<void> {
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({ id: "buch-lesen", german: "Ich lese ein Buch.", hungarian: "Könyvet olvasok." });
  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();
  await expect(flashcard(page)).toHaveText("Könyvet olvasok.");
  await expect(correctButton(page)).toHaveCount(0);
}

/** Reveals the sentence card of `studySentence`. */
async function revealSentence(page: Page): Promise<void> {
  await flashcard(page).click();
  await expect(flashcard(page)).toHaveText("Ich lese ein Buch.");
  await expect(correctButton(page)).toBeVisible();
}

/** Where the lowest of the grading controls ends, the area of the dots included. */
async function controlsBottom(page: Page): Promise<number> {
  const controls = [incorrectButton(page), correctButton(page), cardActions(page), dueCards(page)];
  const places = await Promise.all(controls.map(edges));
  return Math.max(...places.map(({ bottom }) => bottom));
}

test("long statistics scroll below the header on a small phone", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    learningPartnerId: alice,
  });
  await createFinishedSession(
    { id: "8e9f0a1b-2c3d-4e5f-8a6b-7c8d9e0f1a2b", sourceId: "goethe-a1", studyMode: "WITH_PARTNER" },
    [
      { rating: 3, reviewDuration: 4000 },
      { rating: 1, reviewDuration: 7000, learningPartnerId: alice },
    ],
  );
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();
  const accuracy = page
    .getByRole("group", { name: "Alice statistics", exact: true })
    .getByRole("group", { name: "Accuracy", exact: true });
  await expect(accuracy).toBeVisible();
  await expect(accuracy).not.toBeInViewport();
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  const before = await profileMenu(page).boundingBox();

  await page.getByRole("main").hover();
  await page.mouse.wheel(0, 5000);

  await expect(accuracy).toBeInViewport({ ratio: 1 });
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  expect(await profileMenu(page).boundingBox()).toEqual(before);
});

test("revealing a card does not change the flashcard's size", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await studySentence(page);
  const hidden = await edges(flashcard(page));

  await revealSentence(page);

  expect(await edges(flashcard(page))).toEqual(hidden);
});

test("the flashcard keeps its margins on each screen", async ({ page }) => {
  const screens = [
    { width: 1440, height: 900, margin: 136 },
    { width: 1024, height: 768, margin: 16 },
    { width: 768, height: 1024, margin: 16 },
    { width: 767, height: 1024, margin: 16 },
    { width: 390, height: 844, margin: 16 },
  ];
  await studySentence(page);

  for (const { width, height, margin } of screens) {
    await page.setViewportSize({ width, height });
    // The page takes a moment to lay itself out for another size.
    await expect(async () => {
      const card = await edges(flashcard(page));
      expect(card.left).toBeCloseTo(margin);
      expect(card.right).toBeCloseTo(width - margin);
      expect(card.top).toBeCloseTo((await edges(page.getByRole("banner"))).bottom + 16);
    }).toPass({ timeout: 5000 });
  }

  await revealSentence(page);

  for (const { width, height } of screens) {
    await page.setViewportSize({ width, height });
    await expect(async () => {
      expect(await controlsBottom(page)).toBeCloseTo(height - 16);
      const { top } = await edges(incorrectButton(page));
      expect(top).toBeCloseTo((await edges(flashcard(page))).bottom + 16);
    }).toPass({ timeout: 5000 });
  }
});

test("everything is clear of the cutout on a phone held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await keepScreenAreas(page, { left: 47, right: 47, bottom: 21 });
  await studySentence(page);

  await revealSentence(page);

  const home = page.getByRole("link", { name: "Learn language", exact: true });
  for (const control of [home, profileMenu(page), incorrectButton(page), correctButton(page), cardActions(page)]) {
    const { left, right } = await edges(control);
    expect(left).toBeGreaterThanOrEqual(47);
    expect(right).toBeLessThanOrEqual(844 - 47);
  }
  const card = await edges(flashcard(page));
  expect(card.left).toBeCloseTo(63);
  expect(card.right).toBeCloseTo(844 - 63);
  expect(await controlsBottom(page)).toBeCloseTo(390 - 37);
});

test("the card and the dots stay in place when revealing and hiding", async ({ page }) => {
  await studySentence(page);

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 1024, height: 768 },
  ]) {
    await page.setViewportSize(viewport);
    await expect.poll(async () => (await edges(flashcard(page))).right).toBeCloseTo(viewport.width - 16);
    const places = async () => ({ card: await edges(flashcard(page)), dots: await edges(dueCards(page)) });
    const hidden = await places();

    await revealSentence(page);
    expect(await places()).toEqual(hidden);

    await flashcard(page).click();
    await expect(flashcard(page)).toHaveText("Könyvet olvasok.");
    await expect(correctButton(page)).toHaveCount(0);
    expect(await places()).toEqual(hidden);
  }
});
