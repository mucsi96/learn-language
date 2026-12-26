import type { Page } from "@playwright/test";
import { createCard, createSource, getCard, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

/** The header's source switcher button named `name`. */
const switcher = (page: Page, name: string) =>
  page.getByRole("banner").getByRole("button", { name, exact: true });
/** The switcher's menu entry named `name`. */
const entry = (page: Page, name: string) => page.getByRole("menuitem", { name, exact: true });
/** The count labelled with the learning state `state` in the menu entry named `source`. */
const entryCount = (page: Page, source: string, state: string) =>
  entry(page, source).getByRole("listitem", { name: state, exact: true });
const placeholder = (page: Page) => page.getByRole("banner").getByRole("status", { name: "Loading sources", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const readyToStudy = (page: Page) => page.getByRole("heading", { name: "Ready to study?", exact: true });
const welcomeBack = (page: Page) => page.getByRole("heading", { name: "Welcome back!", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const cardHeading = (page: Page, name: string) => flashcard(page).getByRole("heading", { name, exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const yesterday = () => new Date(Date.now() - day);
const tomorrow = () => new Date(Date.now() + day);

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" };

/** Adds a ready, new vocabulary card, due now unless told otherwise, with its content in the stored shape. */
async function createVocabularyCard({
  word,
  hungarian,
  english,
  forms,
  example,
  ...card
}: {
  id: string;
  sourceId: string;
  word: string;
  hungarian: string;
  english?: string;
  forms?: string[];
  example?: { german: string; hungarian: string };
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    readiness: "READY",
    type: "VOCABULARY",
    data: {
      word,
      wordType: "VERB",
      forms,
      translation: { hu: hungarian, en: english },
      examples: example
        ? [{ de: example.german, translation: { hu: example.hungarian }, isSelected: true }]
        : [],
    },
    ...card,
  });
}

/** goethe-a1's card lernen-tanulni, ready and new. */
async function createLernen(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createVocabularyCard({
    id: "lernen-tanulni",
    sourceId: "goethe-a1",
    word: "lernen",
    hungarian: "tanulni",
    ...card,
  });
}

/** Reveals the shown card, whose front is `front`, and grades it Correct. */
async function gradeCorrect(page: Page, front: string): Promise<void> {
  await expect(cardHeading(page, front)).toBeVisible();
  await flashcard(page).click();
  await correctButton(page).click();
  await expect(correctButton(page)).toHaveCount(0);
}

/** Opens the switcher of the source named `current` and chooses the source named `chosen`. */
async function switchTo(page: Page, current: string, chosen: string): Promise<void> {
  await switcher(page, current).click();
  await entry(page, chosen).click();
}

test("the switcher names the studied source before the session starts", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);

  await page.goto("/sources/goethe-a2/study");

  await expect(switcher(page, "Goethe A2")).toBeVisible();
  await expect(readyToStudy(page)).toBeVisible();
  await expect(page.getByRole("button", { name: "Goethe A1", exact: true })).toHaveCount(0);
});

test("the switcher stays while a card is studied and after the last card", async ({ page }) => {
  await createSource(goetheA1);
  await createLernen({ due: new Date(Date.now() - day) });

  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toBeVisible();

  // A new card graded Correct comes back once in learning, then is done for the day.
  await gradeCorrect(page, "tanulni");
  await gradeCorrect(page, "tanulni");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toBeVisible();
});

test("a placeholder stands in while the sources load", async ({ page }) => {
  await createSource(goetheA1);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/due-counts?*", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto("/sources/goethe-a1/study");

  await expect(placeholder(page)).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toHaveCount(0);

  answer();

  await expect(switcher(page, "Goethe A1")).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
});

test("an unknown source reads Select source", async ({ page }) => {
  await createSource(goetheA1);

  await page.goto("/sources/goethe-z9/study");

  await expect(switcher(page, "Select source")).toBeVisible();
});

test("the switcher fits a phone-sized screen", async ({ page }) => {
  await createSource(goetheA1);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/sources/goethe-a1/study");

  await expect(switcher(page, "Goethe A1")).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("link", { name: "Learn language", exact: true })).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole("button", { name: "Profile menu", exact: true })).toBeInViewport({ ratio: 1 });
});

test("lists every source in identifier order", async ({ page }) => {
  await createSource({ id: "zahlen-und-farben", name: "Zahlen und Farben", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createSource({ id: "alltag-deutsch", name: "Alltag Deutsch", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createSource({ id: "beruf", name: "Beruf", languageLevel: "A1", cardTypes: "VOCABULARY" });

  await page.goto("/sources/beruf/study");
  await switcher(page, "Beruf").click();

  await expect(page.getByRole("menuitem")).toHaveText(["Alltag Deutsch", "Beruf", "Zahlen und Farben"]);
  await expect(page.getByRole("menu").getByRole("listitem")).toHaveCount(0);
});

test("Escape closes the menu without leaving the page", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);

  await page.goto("/sources/goethe-a1/study");
  await switcher(page, "Goethe A1").click();
  await expect(entry(page, "Goethe A2")).toBeVisible();
  await page.keyboard.press("Escape");

  await expect(entry(page, "Goethe A2")).toHaveCount(0);
  await expect(page).toHaveURL("/sources/goethe-a1/study");
  await expect(readyToStudy(page)).toBeVisible();
});

/** Adds `total` ready vocabulary cards of `sourceId` in `state`, due yesterday, named `prefix`-1, `prefix`-2... */
async function createDueCards(sourceId: string, prefix: string, total: number, state: string): Promise<void> {
  for (let index = 1; index <= total; index++) {
    await createVocabularyCard({
      id: `${prefix}-${index}`,
      sourceId,
      word: `${prefix}-${index}`,
      hungarian: `${prefix}-${index}`,
      state,
      due: yesterday(),
    });
  }
}

test("the menu shows each source's due counts", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createDueCards("goethe-a1", "a1-new", 2, "NEW");
  await createDueCards("goethe-a1", "a1-learning", 3, "LEARNING");
  await createDueCards("goethe-a2", "a2-new", 5, "NEW");
  await createDueCards("goethe-a2", "a2-learning", 1, "LEARNING");

  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  await expect(flashcard(page)).toBeVisible();
  await switcher(page, "Goethe A1").click();

  await expect(entryCount(page, "Goethe A1", "New")).toHaveText("2");
  await expect(entryCount(page, "Goethe A1", "Learning")).toHaveText("3");
  await expect(entry(page, "Goethe A1").getByRole("listitem")).toHaveCount(2);
  await expect(entryCount(page, "Goethe A2", "New")).toHaveText("5");
  await expect(entryCount(page, "Goethe A2", "Learning")).toHaveText("1");
  await expect(entry(page, "Goethe A2").getByRole("listitem")).toHaveCount(2);
});

test("only counted cards appear in the menu", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  const card = { sourceId: "goethe-a2", word: "warten", hungarian: "várni" };
  await createVocabularyCard({ ...card, id: "review-due", state: "REVIEW", due: yesterday() });
  await createVocabularyCard({ ...card, id: "new-tomorrow", state: "NEW", due: tomorrow() });
  await createVocabularyCard({ ...card, id: "new-draft", readiness: "DRAFT", state: "NEW", due: yesterday() });
  await createVocabularyCard({ ...card, id: "new-waiting", readiness: "IN_REVIEW", state: "NEW", due: yesterday() });

  await page.goto("/sources/goethe-a1/study");
  await switcher(page, "Goethe A1").click();

  await expect(entryCount(page, "Goethe A2", "Review")).toHaveText("1");
  await expect(entryCount(page, "Goethe A2", "New")).toHaveCount(0);
  await expect(entry(page, "Goethe A2").getByRole("listitem")).toHaveCount(1);
});

test("the menu counts follow grading", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "bleiben-maradni",
    sourceId: "goethe-a1",
    word: "bleiben",
    hungarian: "maradni",
    due: new Date(Date.now() - 2 * hour),
  });
  await createVocabularyCard({
    id: "warten-varni",
    sourceId: "goethe-a1",
    word: "warten",
    hungarian: "várni",
    due: new Date(Date.now() - hour),
  });

  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  await gradeCorrect(page, "maradni");
  await expect(cardHeading(page, "várni")).toBeVisible();
  await switcher(page, "Goethe A1").click();

  await expect(entryCount(page, "Goethe A1", "New")).toHaveText("1");
  await expect(entryCount(page, "Goethe A1", "Learning")).toHaveText("1");
  await expect(entry(page, "Goethe A1").getByRole("listitem")).toHaveCount(2);
});

test("choosing another source opens its study page", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createVocabularyCard({
    id: "lernen-tanulni",
    sourceId: "goethe-a1",
    sourcePageNumber: 15,
    word: "lernen",
    forms: ["lernt", "lernte", "gelernt"],
    hungarian: "tanulni",
    english: "to learn",
    example: { german: "Ich lerne Deutsch.", hungarian: "Németül tanulok." },
  });
  await createVocabularyCard({
    id: "schreiben-irni",
    sourceId: "goethe-a2",
    sourcePageNumber: 10,
    word: "schreiben",
    forms: ["schreibt", "schrieb", "geschrieben"],
    hungarian: "írni",
    english: "to write",
    example: { german: "Ich schreibe einen Brief.", hungarian: "Levelet írok." },
  });

  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  await expect(cardHeading(page, "tanulni")).toBeVisible();

  await switchTo(page, "Goethe A1", "Goethe A2");
  await expect(page).toHaveURL("/sources/goethe-a2/study");

  await startButton(page).click();
  await expect(cardHeading(page, "írni")).toBeVisible();
  await expect(page.getByRole("heading", { name: "tanulni", exact: true })).toHaveCount(0);
});

test("switching shows the chosen source's start screen and name", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createLernen();

  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await switchTo(page, "Goethe A1", "Goethe A2");

  await expect(readyToStudy(page)).toBeVisible();
  await expect(startButton(page)).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  await expect(switcher(page, "Goethe A2")).toBeVisible();
  await expect(page.getByRole("button", { name: "Goethe A1", exact: true })).toHaveCount(0);
});

test("switching back continues the left session", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(goetheA2);
  await createLernen();

  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await switchTo(page, "Goethe A1", "Goethe A2");
  await expect(readyToStudy(page)).toBeVisible();
  await switchTo(page, "Goethe A2", "Goethe A1");

  await expect(welcomeBack(page)).toBeVisible();
  await expect(continueButton(page)).toBeVisible();

  await continueButton(page).click();

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  expect(await getReviewLogs("lernen-tanulni")).toEqual([]);
  expect((await getCard("lernen-tanulni"))?.state).toBe("NEW");
});
