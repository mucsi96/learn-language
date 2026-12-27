import type { Page } from "@playwright/test";
import { tableData } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });
/** How many hours the browser's clock is ahead of UTC. */
const utcOffsetHours = timezoneId === "UTC" ? 0 : -12;

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const continueToStudy = (page: Page) => page.getByRole("button", { name: "Continue to study", exact: true });
const previewHeading = (page: Page) => page.getByRole("heading", { name: "Meet your new cards", exact: true });
/** The table of `count` new cards. */
const newCards = (page: Page, count: number) =>
  page.getByRole("table", { name: `Today's new cards (${count})`, exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
const welcomeBack = (page: Page) => page.getByRole("heading", { name: "Welcome back!", exact: true });

const hour = 60 * 60 * 1000;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * hour);

/** `days` days after today (negative for earlier days) at `hours` o'clock in the browser's time zone. */
function localTime(days: number, hours: number): Date {
  const local = new Date(Date.now() + utcOffsetHours * hour);
  return new Date(
    Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, hours) - utcOffsetHours * hour,
  );
}

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", newCardIntroduction: "TABLE" };
const goetheA2 = { id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", newCardIntroduction: "TABLE" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", newCardIntroduction: "TABLE" };

/** Adds a simple card to Goethe A1, by default ready, new and due now. */
async function createGoetheCard(
  card: { id: string; frontText: string; backText: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({ sourceId: "goethe-a1", readiness: "READY", ...card });
}

/** Adds Goethe A1 with the new cards "egy", due two hours ago, and "kettő", due one hour ago. */
async function createEgyAndKetto(): Promise<void> {
  await createSource(goetheA1);
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins", due: hoursAgo(2) });
  await createGoetheCard({ id: "zwei-ketto", frontText: "kettő", backText: "zwei", due: hoursAgo(1) });
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

/** Reloads the study page and continues its session. */
async function reloadAndContinue(page: Page): Promise<void> {
  await page.reload();
  await continueButton(page).click();
}

/** Reveals the shown card, whose front is `frontText`, and grades it Correct. */
async function gradeCorrect(page: Page, frontText: string): Promise<void> {
  await expect(flashcard(page)).toContainText(frontText);
  await flashcard(page).click();
  await correctButton(page).click();
  // The button stays until the grading is saved and the next card is asked for.
  await expect(correctButton(page)).toHaveCount(0);
}

/** Checks that the preview lists exactly these cards, by front and back, in this order. */
async function expectPreviewed(page: Page, cards: { front: string; back: string }[]): Promise<void> {
  await expect(newCards(page, cards.length)).toBeVisible();
  await expect
    .poll(() => tableData(newCards(page, cards.length)))
    .toEqual(cards.map(({ front, back }) => ({ "German / Front": front, "Translation / Back": back })));
}

const egy = { front: "egy", back: "eins" };
const ketto = { front: "kettő", back: "zwei" };

test("a source starts studying directly by default", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "direct-new", word: "lernen", hungarian: "tanulni" });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("tanulni");
  await expect(previewHeading(page)).toHaveCount(0);
});

test("a session with only review cards skips the preview", async ({ page }) => {
  await createSource({ ...goetheA2, cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "only-review",
    sourceId: "goethe-a2",
    word: "lernen",
    hungarian: "tanulni",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: hoursAgo(10 * 24),
  });

  await startStudying(page, "goethe-a2");

  await expect(flashcard(page)).toContainText("tanulni");
  await expect(previewHeading(page)).toHaveCount(0);
});

test("a session without cards skips the preview", async ({ page }) => {
  await createSource(goetheA2);

  await startStudying(page, "goethe-a2");

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(previewHeading(page)).toHaveCount(0);
});

test("lists new cards in the session's order", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins", due: localTime(-1, 10) });
  await createGoetheCard({ id: "zwei-ketto", frontText: "kettő", backText: "zwei", due: localTime(-1, 8) });
  await createGoetheCard({ id: "drei-harom", frontText: "három", backText: "drei", due: localTime(-1, 9) });

  await startStudying(page, "goethe-a1");

  await expectPreviewed(page, [ketto, { front: "három", back: "drei" }, egy]);
});

test("does not preview drafts and cards due tomorrow", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "heute-ma", frontText: "ma", backText: "heute" });
  await createGoetheCard({
    id: "entwurf-vazlat",
    frontText: "vázlat",
    backText: "Entwurf",
    readiness: "DRAFT",
    due: localTime(-1, 10),
  });
  await createGoetheCard({ id: "morgen-holnap", frontText: "holnap", backText: "morgen", due: localTime(1, 10) });

  await startStudying(page, "goethe-a1");

  await expectPreviewed(page, [{ front: "ma", back: "heute" }]);
});

test("continuing previews the remaining new cards", async ({ page }) => {
  await createEgyAndKetto();
  await startStudying(page, "goethe-a1");
  await expectPreviewed(page, [egy, ketto]);
  await continueToStudy(page).click();
  await gradeCorrect(page, "egy");

  await reloadAndContinue(page);

  await expectPreviewed(page, [ketto]);

  await continueToStudy(page).click();
  await gradeCorrect(page, "kettő");
  await reloadAndContinue(page);

  await expect(flashcard(page)).toContainText("egy");
  await expect(previewHeading(page)).toHaveCount(0);
});

test("a skipped new card is still previewed", async ({ page }) => {
  await createEgyAndKetto();
  await startStudying(page, "goethe-a1");
  await continueToStudy(page).click();
  await expect(flashcard(page)).toContainText("egy");
  await flashcard(page).click();
  await cardActions(page).click();
  await page.getByRole("menuitem", { name: "Skip Card", exact: true }).click();
  // The menu stays until the skip is saved and the next card is asked for.
  await expect(flashcard(page)).toContainText("kettő");

  await reloadAndContinue(page);

  await expectPreviewed(page, [ketto, egy]);
});

test("reloading during the preview offers to continue", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins" });
  await startStudying(page, "goethe-a1");
  await expect(newCards(page, 1)).toBeVisible();

  await page.reload();

  await expect(welcomeBack(page)).toBeVisible();
  await expect(continueButton(page)).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);

  await continueButton(page).click();

  await expectPreviewed(page, [egy]);
});

test("switching sources during the preview keeps the session", async ({ page }) => {
  const switchSource = async (from: string, to: string) => {
    await page.getByRole("banner").getByRole("button", { name: from, exact: true }).click();
    await page.getByRole("menuitem", { name: to, exact: true }).click();
  };
  await createSource(goetheA1);
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2" });
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins" });
  await startStudying(page, "goethe-a1");
  await expect(newCards(page, 1)).toBeVisible();

  await switchSource("Goethe A1", "Goethe A2");

  await expect(startButton(page)).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);

  await switchSource("Goethe A2", "Goethe A1");

  await expect(continueButton(page)).toBeVisible();
});

test("offers to continue the session when its new cards cannot be loaded", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins" });
  const introductionRoute = "**/api/study/sessions/*/introduction?*";
  await page.route(introductionRoute, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await startStudying(page, "goethe-a1");

  await expect(page.getByRole("region", { name: /^Notifications/ })).toContainText("Service unavailable");
  await expect(continueButton(page)).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);

  await page.unroute(introductionRoute);
  await continueButton(page).click();

  await expectPreviewed(page, [egy]);
});

test("previews a formatted simple card", async ({ page }) => {
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pods-1",
    sourceId: "ckad-prep",
    readiness: "READY",
    topic: "Pods",
    category: "Workloads",
    frontText: "What is a **Pod**?",
    backText:
      "- holds containers\n- shares network\n\n```typescript\nconst podName: string = pod.metadata.name;\n```",
  });

  await startStudying(page, "ckad-prep");

  await expect(newCards(page, 1)).toBeVisible();
  const [front, back] = [0, 1].map((column) => newCards(page, 1).getByRole("cell").nth(column));
  await expect(front).toHaveText("What is a Pod?");
  await expect(front.getByRole("strong")).toHaveText("Pod");
  await expect(back.getByRole("list").getByRole("listitem")).toHaveText(["holds containers", "shares network"]);
  const code = back.getByRole("code");
  await expect(code).toHaveText("const podName: string = pod.metadata.name;");
  await expect(code.getByText("const", { exact: true })).toHaveClass(/hljs-keyword/);
  await expect(page.getByText("Pods", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Workloads")).toHaveCount(0);
});

test("reading the preview does not count as time to reveal", async ({ page }) => {
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  // The browser's clock stands still while its timers keep running, so the
  // only time that passes on it is what the learner takes.
  const opened = Date.now();
  await page.clock.setFixedTime(opened);
  await startStudying(page, "ckad-prep");
  await expect(newCards(page, 1)).toBeVisible();

  await page.clock.setFixedTime(opened + 30_000);
  await continueToStudy(page).click();

  await expect(flashcard(page)).toHaveText("What is a Pod?");
  await expect(correctButton(page)).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Due cards", exact: true }).getByRole("listitem")).toHaveCount(1);
  await expect(page.getByRole("listitem", { name: "State: New", exact: true })).toBeVisible();

  await page.clock.setFixedTime(opened + 34_000);
  await gradeCorrect(page, "What is a Pod?");

  const logs = await getReviewLogs("ckad-pod");
  expect(logs.map(({ reviewDuration }) => reviewDuration)).toEqual([4000]);
});
