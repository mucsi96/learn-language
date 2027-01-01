import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling } from "../app.ts";
import { anna } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardIds,
  createCard,
  createLearningPartner,
  createSource,
  createStudySession,
  getCard,
  getPomodoro,
  getReviewLogs,
  setReadiness,
  studySessionCount,
  todaySession,
  todaySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

const settingsNavigation = (page: Page) => page.getByRole("navigation", { name: "Settings navigation", exact: true });
const dailySessionsLink = (page: Page) =>
  settingsNavigation(page).getByRole("link", { name: "Daily Sessions", exact: true });
const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Daily Sessions", exact: true });
const cleanupButton = (page: Page) => page.getByRole("button", { name: "Cleanup daily sessions", exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });
const noButton = (page: Page) => confirmation(page).getByRole("button", { name: "No", exact: true });
const yesButton = (page: Page) => confirmation(page).getByRole("button", { name: "Yes", exact: true });
const question = (page: Page) =>
  confirmation(page).getByText("Delete all daily study sessions? This cannot be undone.", { exact: true });

const readyToStudy = (page: Page) => page.getByRole("heading", { name: "Ready to study?", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const welcomeBack = (page: Page) => page.getByRole("heading", { name: "Welcome back!", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const gradingButtons = (page: Page) => page.getByRole("button", { name: /^(Incorrect|Correct)$/ });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
const statistics = (page: Page) => page.getByRole("region", { name: "Session statistics", exact: true });
const exportButton = (page: Page) => page.getByRole("button", { name: "Export struggled cards as PDF", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
/** The home page tile of the source named `name`. */
const tile = (page: Page, name: string) =>
  page.getByRole("list", { name: "Sources", exact: true }).getByRole("link", { name, exact: true });

const discardRoute = "**/api/study/sessions";

const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * hour);
const daysAgo = (days: number) => new Date(Date.now() - days * day);

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/** Adds a simple card, by default ready, new and due now. */
async function createSimpleCard(
  card: { id: string; sourceId: string; frontText: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({ readiness: "READY", backText: "The answer.", ...card });
}

/** Adds a study session of goethe-a1 started now, holding `cards`. */
async function createGoetheSession(cards: string[] = []): Promise<void> {
  await createStudySession({
    id: "7b2e4d6f-8a1c-4e3b-9f5d-0c1b2a394857",
    sourceId: "goethe-a1",
    createdAt: new Date(),
    cardIds: cards,
  });
}

/** Follows the profile menu's entry `name`, without reloading the app. */
async function followProfileMenu(page: Page, name: "Sources" | "Settings"): Promise<void> {
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name, exact: true }).click();
}

/** Goes to the home page through the header, without reloading the app. */
async function goHome(page: Page): Promise<void> {
  await page.getByRole("banner").getByRole("link", { name: "Learn language", exact: true }).click();
}

/** Goes to the study page of the source named `name` through the home page, without reloading the app. */
async function goToStudyPage(page: Page, name: string): Promise<void> {
  await goHome(page);
  await tile(page, name).click();
}

/** Presses "Cleanup daily sessions" on the Daily Sessions page and confirms with "Yes". */
async function confirmCleanup(page: Page): Promise<void> {
  await cleanupButton(page).click();
  await yesButton(page).click();
}

/**
 * Discards the study sessions on the Daily Sessions page, which it opens from
 * any page of the app without reloading, and waits until they are discarded.
 */
async function discardSessions(page: Page): Promise<void> {
  await followProfileMenu(page, "Settings");
  await dailySessionsLink(page).click();
  const discarded = page.waitForResponse((response) => response.request().method() === "DELETE");
  await confirmCleanup(page);
  await discarded;
  await expect(cleanupButton(page)).toBeEnabled();
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

/** Reveals the shown card, whose front is `frontText`, grades it with `button` and waits until that is saved. */
async function grade(page: Page, frontText: string, button: (page: Page) => Locator): Promise<void> {
  await expect(flashcard(page)).toContainText(frontText);
  await flashcard(page).click();
  await button(page).click();
  await expect(gradingButtons(page)).toHaveCount(0);
}

/** Edits goethe-a1 with `change` in its Edit Source dialog, without reloading the app. */
async function editGoetheA1(page: Page, change: (dialog: Locator) => Promise<void>): Promise<void> {
  await followProfileMenu(page, "Sources");
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await expect(dialog.getByRole("textbox", { name: "Name" })).toHaveValue("Goethe A1");
  await change(dialog);
  await dialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(dialog).toHaveCount(0);
}

test("the settings lead to Daily Sessions, which survives a reload", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page).getByRole("link")).toHaveText([
    "Voices",
    "Data Models",
    "Image Models",
    "Known Words",
    "Learning Partners",
    "Source Groups",
    "Grammar Topics",
    "API Tokens",
    "Daily Sessions",
  ]);
  const learningPartnersLink = settingsNavigation(page).getByRole("link", { name: "Learning Partners", exact: true });
  expect((await edges(dailySessionsLink(page))).top).toBeGreaterThanOrEqual((await edges(learningPartnersLink)).bottom);

  await dailySessionsLink(page).click();

  await expect(heading(page)).toBeVisible();
  await expect(
    page.getByText(
      "Remove every stored daily study session. Useful when you want to start the day over from scratch.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(cleanupButton(page)).toBeVisible();
  await expect(cleanupButton(page)).toBeEnabled();
  await expect(dailySessionsLink(page)).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveTitle("Daily Sessions | Learn language");

  await page.reload();

  await expect(heading(page)).toBeVisible();
  await expect(cleanupButton(page)).toBeVisible();
});

test("Daily Sessions and its confirmation fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/daily-sessions");

  for (const element of [settingsNavigation(page), heading(page), cleanupButton(page)]) {
    await expect(element).toBeInViewport({ ratio: 1 });
  }
  await expectNoSidewaysScrolling(page);

  await cleanupButton(page).click();

  for (const element of [confirmation(page), noButton(page), yesButton(page)]) {
    await expect(element).toBeInViewport({ ratio: 1 });
  }
});

test("answering No keeps the sessions", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "baum-fa",
    word: "Baum",
    wordType: "NOUN",
    hungarian: "fa",
    english: "tree",
    swissGerman: "Baum",
  });
  await createGoetheSession(["baum-fa"]);
  await page.goto("/settings/daily-sessions");

  await cleanupButton(page).click();

  await expect(confirmation(page)).toBeVisible();
  await expect(question(page)).toBeVisible();

  await noButton(page).click();

  await expect(confirmation(page)).toHaveCount(0);
  expect(await todaySessionCards("goethe-a1")).toEqual(["baum-fa"]);

  await page.goto("/sources/goethe-a1/study");

  await expect(welcomeBack(page)).toBeVisible();
  await expect(continueButton(page)).toBeVisible();
});

test("Escape keeps the sessions", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheSession();
  await page.goto("/settings/daily-sessions");
  await cleanupButton(page).click();
  await expect(question(page)).toBeVisible();

  await page.keyboard.press("Escape");

  await expect(confirmation(page)).toHaveCount(0);
  await page.goto("/sources/goethe-a1/study");
  await expect(welcomeBack(page)).toBeVisible();
  await expect(continueButton(page)).toBeVisible();
});

test("the cleanup removes the study sessions and keeps the cards", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    wordType: "NOUN",
    hungarian: "ház",
    english: "house",
    swissGerman: "Huus",
  });
  await createGoetheSession(["haus-haz"]);
  await page.goto("/settings/daily-sessions");

  await cleanupButton(page).click();

  await expect(question(page)).toBeVisible();

  await yesButton(page).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect(heading(page)).toBeVisible();
  await expect.poll(() => studySessionCount("goethe-a1")).toBe(0);
  expect(await cardIds("goethe-a1")).toEqual(["haus-haz"]);
});

test("every source can be started again after the cleanup", async ({ page }) => {
  await createSource(goetheA1);
  await createSimpleCard({ id: "bleiben-maradni", sourceId: "goethe-a1", frontText: "maradni" });
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", sourceId: "ckad-prep", frontText: "What is a Pod?" });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("maradni");
  await goToStudyPage(page, "CKAD Prep");
  await startButton(page).click();
  await expect(flashcard(page)).toContainText("What is a Pod?");

  await discardSessions(page);

  for (const source of ["Goethe A1", "CKAD Prep"]) {
    await goToStudyPage(page, source);
    await expect(readyToStudy(page)).toBeVisible();
    await expect(startButton(page)).toBeVisible();
    await expect(welcomeBack(page)).toHaveCount(0);
  }
});

test("the home page counts as before the session after the cleanup", async ({ page }) => {
  await createSource(goetheA1);
  const goetheCard = { sourceId: "goethe-a1", due: daysAgo(1) };
  await createSimpleCard({ ...goetheCard, id: "bleiben-maradni", frontText: "maradni" });
  await createSimpleCard({ ...goetheCard, id: "warten-varni", frontText: "várni", readiness: "DRAFT" });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("maradni");
  await setReadiness("warten-varni", "READY");
  await goHome(page);
  const newCount = tile(page, "Goethe A1").getByRole("listitem", { name: "New", exact: true });
  await expect(newCount).toHaveText("1");

  await discardSessions(page);
  await goHome(page);

  await expect(newCount).toHaveText("2");
});

test("the cleanup succeeds without any session", async ({ page }) => {
  await page.goto("/");

  await discardSessions(page);

  await expect(confirmation(page)).toHaveCount(0);
  await expect(cleanupButton(page)).toBeEnabled();
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
});

test("the cleanup keeps gradings, schedules and the Pomodoro", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", sourceId: "ckad-prep", frontText: "What is a Pod?" });
  // The server's clock is stored to the microsecond, the browser's to the millisecond.
  const beforeStart = Date.now() - 1;
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect.poll(() => getPomodoro(anna)).toBeDefined();
  const afterStart = Date.now() + 1;
  const pomodoro = await getPomodoro(anna);
  expect(pomodoro?.endsAt).toBeGreaterThanOrEqual(beforeStart + 25 * minute);
  expect(pomodoro?.endsAt).toBeLessThanOrEqual(afterStart + 25 * minute);
  await grade(page, "What is a Pod?", correctButton);
  const graded = await getCard("ckad-pod");

  await discardSessions(page);

  const card = await getCard("ckad-pod");
  expect(card).toEqual(graded);
  expect(card).toMatchObject({ readiness: "READY", state: "LEARNING", reps: 1 });
  expect(card!.due.getTime() - card!.lastReview!.getTime()).toBe(10 * minute);
  expect(await getReviewLogs("ckad-pod")).toMatchObject([{ rating: 3 }]);

  await goToStudyPage(page, "CKAD Prep");

  await expect(page.getByRole("progressbar", { name: "Study Pomodoro", exact: true })).toBeVisible();
  expect(await getPomodoro(anna)).toEqual(pomodoro);
});

test("a changed card limit applies after the cleanup", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 1, newCardLimit: 50 });
  const reviewCard = {
    sourceId: "goethe-a1",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: daysAgo(5),
  };
  await createSimpleCard({ ...reviewCard, id: "erst-elso", frontText: "első", due: daysAgo(2) });
  await createSimpleCard({ ...reviewCard, id: "zweit-masodik", frontText: "második", due: daysAgo(1) });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("első");
  expect(await todaySessionCards("goethe-a1")).toEqual(["erst-elso"]);

  await editGoetheA1(page, (dialog) =>
    dialog.getByRole("spinbutton", { name: "Card Limit", exact: true }).fill("2"),
  );
  await discardSessions(page);
  await goToStudyPage(page, "Goethe A1");
  await startButton(page).click();

  await expect(flashcard(page)).toContainText("első");
  expect(await todaySessionCards("goethe-a1")).toEqual(["erst-elso", "zweit-masodik"]);
});

test("the new-card limit counts afresh after the cleanup", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 1 });
  await createSimpleCard({ id: "erst-elso", sourceId: "goethe-a1", frontText: "első", due: daysAgo(2) });
  await createSimpleCard({ id: "zweit-masodik", sourceId: "goethe-a1", frontText: "második", due: daysAgo(1) });
  await startStudying(page, "goethe-a1");
  await grade(page, "első", correctButton);
  expect(await todaySessionCards("goethe-a1")).toEqual(["erst-elso"]);
  expect(await getCard("erst-elso")).toMatchObject({ state: "LEARNING" });

  await discardSessions(page);
  await goToStudyPage(page, "Goethe A1");
  await startButton(page).click();

  await expect(flashcard(page)).toContainText("első");
  expect(await todaySessionCards("goethe-a1")).toEqual(["erst-elso", "zweit-masodik"]);
});

test("a partner chosen today joins after the cleanup", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource(goetheA1);
  await createSimpleCard({ id: "erst-elso", sourceId: "goethe-a1", frontText: "első", due: daysAgo(1) });
  await createSimpleCard({ id: "zweit-masodik", sourceId: "goethe-a1", frontText: "második", due: daysAgo(1) });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toBeVisible();

  await editGoetheA1(page, async (dialog) => {
    const partner = dialog.getByRole("combobox", { name: "Learning Partner", exact: true });
    await partner.click();
    await page.getByRole("option", { name: "Alice", exact: true }).click();
    await expect(partner).toHaveText("Alice");
  });
  await discardSessions(page);
  await goToStudyPage(page, "Goethe A1");
  await startButton(page).click();

  await expect(page.getByRole("status", { name: "Current turn", exact: true })).toHaveText(/^(Test|Alice)$/);
  const people = (await todaySession("goethe-a1")).map(({ learningPartnerId }) => learningPartnerId);
  expect(people).toHaveLength(2);
  expect(people).toEqual(expect.arrayContaining([null, alice]));
});

test("the statistics count today's gradings from before the cleanup", async ({ page }) => {
  await createSource(ckadPrep);
  const reviewCard = {
    sourceId: "ckad-prep",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: daysAgo(3),
  };
  await createSimpleCard({ ...reviewCard, id: "ckad-pod", frontText: "What is a Pod?", due: hoursAgo(2) });
  await createSimpleCard({ ...reviewCard, id: "ckad-service", frontText: "What is a Service?", due: hoursAgo(1) });
  await startStudying(page, "ckad-prep");
  await grade(page, "What is a Pod?", correctButton);
  await grade(page, "What is a Service?", incorrectButton);

  await discardSessions(page);
  await goToStudyPage(page, "CKAD Prep");
  await startButton(page).click();

  await expect(flashcard(page)).toContainText("What is a Service?");
  // The new session never holds "What is a Pod?", so it cannot be shown either.
  expect(await todaySessionCards("ckad-prep")).toEqual(["ckad-service"]);

  await flashcard(page).click();
  await correctButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(page.getByText("What is a Pod?")).toHaveCount(0);
  for (const [name, value] of [
    ["Good reviews", "0"],
    ["Struggled reviews", "1"],
    ["Accuracy", "0%"],
  ]) {
    const figure = statistics(page).getByRole("group", { name, exact: true });
    await expect(figure.getByText(value, { exact: true })).toBeVisible();
  }
  await expect(exportButton(page)).toBeVisible();
});

test("a card graded after the cleanup in another tab is saved", async ({ page, context }) => {
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", sourceId: "ckad-prep", frontText: "What is a Pod?", due: hoursAgo(2) });
  await createSimpleCard({
    id: "ckad-service",
    sourceId: "ckad-prep",
    frontText: "What is a Service?",
    due: hoursAgo(1),
  });
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await flashcard(page).click();
  await expect(incorrectButton(page)).toBeVisible();

  const secondTab = await context.newPage();
  await secondTab.goto("/");
  await discardSessions(secondTab);
  const statisticsAnswered = page.waitForResponse("**/api/study/sessions/*/statistics?*");
  await incorrectButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  // Until then the statistics would be missing in any case.
  await (await statisticsAnswered).finished();
  await expect(statistics(page)).toHaveCount(0);
  await expect(exportButton(page)).toHaveCount(0);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
  expect(await getReviewLogs("ckad-pod")).toMatchObject([{ rating: 1, learningPartnerId: null }]);
  expect(await getCard("ckad-pod")).toMatchObject({ state: "LEARNING", reps: 1 });

  await page.reload();

  await expect(readyToStudy(page)).toBeVisible();
  await expect(startButton(page)).toBeVisible();
});

test("the button is disabled while the sessions are discarded", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheSession();
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(discardRoute, async (route) => {
    await answering;
    await route.fallback();
  });
  await page.goto("/settings/daily-sessions");

  await confirmCleanup(page);

  await expect(cleanupButton(page)).toBeDisabled();
  expect(await studySessionCount("goethe-a1")).toBe(1);

  answer();

  await expect(cleanupButton(page)).toBeEnabled();
  expect(await studySessionCount("goethe-a1")).toBe(0);
});

test("a failed cleanup is reported and keeps the sessions", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheSession();
  await page.route(discardRoute, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await page.goto("/settings/daily-sessions");

  await confirmCleanup(page);

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(cleanupButton(page)).toBeEnabled();
  await page.goto("/sources/goethe-a1/study");
  await expect(welcomeBack(page)).toBeVisible();
  await expect(continueButton(page)).toBeVisible();
});
