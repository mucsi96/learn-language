import type { BrowserContext, Page, Request, Response, Route } from "@playwright/test";
import { edges, expectPageFillsScreen, keepScreenAreas, textLines } from "../app.ts";
import { anna, ben, signIn, signInAs, signInAsReader } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  createLearningPartner,
  createPomodoro,
  createSource,
  createStudySession,
  getPomodoro,
  getReviewLogs,
  setDue,
  todaySession,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";
import { startSessionWith } from "../study.ts";

// The clock is moved ahead by up to half an hour and a session belongs to a
// day, so the browser's day must have hours left: UTC, or twelve hours behind
// it in the second half of the UTC day.
const hoursBehindUtc = new Date().getUTCHours() < 12 ? 0 : 12;
test.use({ timezoneId: hoursBehindUtc === 12 ? "Etc/GMT+12" : "UTC" });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const continueToStudy = (page: Page) => page.getByRole("button", { name: "Continue to study", exact: true });
/** The preview of one new card. */
const oneNewCard = (page: Page) => page.getByRole("table", { name: "Today's new cards (1)", exact: true });
const pomodoro = (page: Page) => page.getByRole("progressbar", { name: "Study Pomodoro", exact: true });
/** The announcement that the time is up. */
const breakAnnouncement = (page: Page) => page.getByRole("status").filter({ hasText: /^Time for a break!$/ });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const dueCards = (page: Page) => page.getByRole("group", { name: "Due cards", exact: true });
const newDots = (page: Page) => dueCards(page).getByRole("listitem", { name: "State: New", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
const notifications = (page: Page) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
/** The notification that the Pomodoro of a started or continued session was not saved. */
const saveFailure = (page: Page) =>
  notifications(page).filter({ has: page.getByText("Could not save Pomodoro. Please retry.", { exact: true }) });
/** The alert that the Pomodoro could not be loaded when the app was opened. */
const loadFailure = (page: Page) =>
  page.getByRole("alert").filter({ has: page.getByText("Could not load Pomodoro.", { exact: true }) });
const retryButton = (page: Page) => page.getByRole("button", { name: "Retry Pomodoro", exact: true });
const homeLink = (page: Page) => page.getByRole("link", { name: "Learn language", exact: true });
const profileMenu = (page: Page) => page.getByRole("button", { name: "Profile menu", exact: true });
const settingsEntry = (page: Page) => page.getByRole("menuitem", { name: "Settings", exact: true });
const resetEntry = (page: Page) => page.getByRole("menuitem", { name: "Reset Pomodoro", exact: true });
const pauseEntry = (page: Page) => page.getByRole("menuitem", { name: "Pause Pomodoro", exact: true });
const resumeEntry = (page: Page) => page.getByRole("menuitem", { name: "Resume Pomodoro", exact: true });
/** Every entry of the open menu that mentions the Pomodoro. */
const pomodoroEntries = (page: Page) => page.getByRole("menuitem", { name: /pomodoro/i });
const currentTurn = (page: Page) => page.getByRole("status", { name: "Current turn", exact: true });
/** The home page's link to the study page of Goethe A1. */
const goetheA1Tile = (page: Page) =>
  page.getByRole("list", { name: "Sources", exact: true }).getByRole("link", { name: "Goethe A1" });

const minute = 60 * 1000;
const day = 24 * 60 * minute;

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const studyPath = "/sources/goethe-a1/study";
const other = { id: "other", name: "Other", languageLevel: "A1", cardTypes: "VOCABULARY" };
const otherStudyPath = "/sources/other/study";

/** Adds Goethe A1 with the ready card lernen, translated as "tanulni", new and due now. */
async function createLernen(source: { newCardIntroduction?: string } = {}): Promise<void> {
  await createSource({ ...goetheA1, ...source });
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni" });
}

/** Starts studying lernen, which is previewed first, on a clock the test can move ahead. */
async function previewLernen(page: Page): Promise<void> {
  await createLernen({ newCardIntroduction: "TABLE" });
  await page.clock.install();
  await page.goto(studyPath);
  await startButton(page).click();
  await expect(oneNewCard(page)).toBeVisible();
}

/** Adds Goethe A1 with 30 ready cards, new and due yesterday. */
async function createThirtyCards(): Promise<void> {
  await createSource(goetheA1);
  const due = new Date(Date.now() - day);
  for (let index = 1; index <= 30; index++) {
    await createVocabularyCard({ id: `wort-${index}`, word: `Wort ${index}`, hungarian: `szó ${index}`, due });
  }
}

/** Starts studying lernen, and with it a Pomodoro, on a clock the test can move ahead. */
async function studyLernen(page: Page): Promise<void> {
  await createLernen();
  await page.clock.install();
  await page.goto(studyPath);
  await startButton(page).click();
  await expect(flashcard(page)).toContainText("tanulni");
}

/**
 * Adds the source Limited, which studies one card a day, with two ready cards
 * in review: `first`, due two days ago, and `second`, due yesterday.
 */
async function createLimited(
  first: { word: string; hungarian: string },
  second: { word: string; hungarian: string },
): Promise<void> {
  await createSource({ id: "limited", name: "Limited", languageLevel: "A1", cardTypes: "VOCABULARY", cardLimit: 1 });
  const learned = {
    sourceId: "limited",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 10 * day),
  };
  await createVocabularyCard({ id: "first-card", ...first, due: new Date(Date.now() - 2 * day), ...learned });
  await createVocabularyCard({ id: "second-card", ...second, due: new Date(Date.now() - day), ...learned });
}

/**
 * Starts studying Limited on a clock the test can move ahead, reveals its card,
 * which asks for `prompt`, and lets 1 minute of the Pomodoro pass.
 */
async function studyLimitedRevealed(page: Page, prompt: string): Promise<void> {
  await page.clock.install();
  await page.goto("/sources/limited/study");
  await startButton(page).click();
  await expect(flashcard(page)).toContainText(prompt);
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
  await expectProgress(page, 0);
  await page.clock.fastForward("01:00");
  await expectProgress(page, 4);
}

/** Chooses "Reset Pomodoro" in the profile menu with the mouse. */
async function resetPomodoro(page: Page): Promise<void> {
  await profileMenu(page).click();
  await resetEntry(page).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/** Chooses "Pause Pomodoro" in the profile menu and waits until the pause is remembered and shown. */
async function pausePomodoro(page: Page): Promise<void> {
  await profileMenu(page).click();
  await pauseEntry(page).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expectOffered(page, "Resume Pomodoro");
}

/** Chooses "Resume Pomodoro" in the profile menu and waits until that is remembered and shown. */
async function resumePomodoro(page: Page): Promise<void> {
  await profileMenu(page).click();
  await resumeEntry(page).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expectOffered(page, "Pause Pomodoro");
}

/** Checks that the profile menu offers "Reset Pomodoro" and below it only `entry`, and closes it. */
async function expectOffered(page: Page, entry: "Pause Pomodoro" | "Resume Pomodoro"): Promise<void> {
  await profileMenu(page).click();
  await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro", entry]);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
}

/** The page's own time, in milliseconds since 1970. */
const pageTime = (page: Page) => page.evaluate(() => Date.now());

/** Everything the browser has stored for the app, as text. */
async function browserStorage(context: BrowserContext, page: Page): Promise<string> {
  return JSON.stringify([
    await context.storageState({ indexedDB: true }),
    await page.evaluate(async () => [{ ...sessionStorage }, await caches.keys()]),
  ]);
}

/** Opens the profile menu, moves to "Reset Pomodoro" with the keyboard and presses `key`. */
async function resetPomodoroWith(page: Page, key: "Enter" | "Space"): Promise<void> {
  await profileMenu(page).click();
  await expect(resetEntry(page)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await expect(resetEntry(page)).toBeFocused();
  await page.keyboard.press(key);
  await expect(page.getByRole("menu")).toHaveCount(0);
}

const pomodoroRoute = "**/api/pomodoro";
const gradesRoute = "**/api/study/sessions/*/grades";

/** Makes the page's requests for the Pomodoro with one of `methods` fail, until `unroute`d. */
async function failPomodoro(page: Page, ...methods: ("GET" | "PUT")[]): Promise<void> {
  await page.route(pomodoroRoute, (route) =>
    methods.some((method) => method === route.request().method())
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
}

/**
 * Holds the page's first request to `url` with `method`, and lets all others
 * through. For the Pomodoro, the first GET restores it, the first PUT saves a
 * new one.
 * `held` resolves once the page has sent it. `finish` lets `answer` answer it
 * and waits until the page has received that.
 */
async function holdFirst(
  page: Page,
  method: "GET" | "PUT" | "POST",
  answer: (route: Route) => Promise<void> = (route) => route.fallback(),
  url = pomodoroRoute,
): Promise<{ held: Promise<Request>; finish: () => Promise<Response> }> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  let hold = (_: Request) => {};
  const held = new Promise<Request>((resolve) => (hold = resolve));
  let holding = false;
  await page.route(url, async (route) => {
    if (holding || route.request().method() !== method) return route.fallback();
    holding = true;
    hold(route.request());
    await released;
    await answer(route);
  });
  return {
    held,
    finish: async () => {
      release();
      const response = (await (await held).response())!;
      await response.finished();
      return response;
    },
  };
}

/** Checks that the bar is shown at `percent`. */
async function expectProgress(page: Page, percent: number): Promise<void> {
  await expect(pomodoro(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveAttribute("aria-valuenow", String(percent));
}

/** Checks that the full bar blinks: it fades and returns about once a second, without end. */
async function expectBlinking(page: Page): Promise<void> {
  await expectProgress(page, 100);
  await expect
    .poll(() =>
      pomodoro(page).evaluate((element) =>
        element.getAnimations().map(({ playState, effect }) => {
          const { duration, iterations } = effect!.getComputedTiming();
          return {
            playState,
            aboutASecond: Math.abs(Number(duration) - 1000) <= 200,
            endless: iterations === Infinity,
            fades: (effect as KeyframeEffect).getKeyframes().some(({ opacity }) => Number(opacity) < 0.5),
          };
        }),
      ),
    )
    .toEqual([{ playState: "running", aboutASecond: true, endless: true, fades: true }]);
}

/** Checks that nothing about the bar moves by itself. */
async function expectNotBlinking(page: Page): Promise<void> {
  await expect
    .poll(() => pomodoro(page).evaluate((element) => element.getAnimations({ subtree: true }).length))
    .toBe(0);
}

/** Checks that the page writes out no time: neither as minutes and seconds nor as a number of either. */
async function expectNoTimeWrittenOut(page: Page): Promise<void> {
  await expect(page.getByRole("document")).not.toContainText(/\d:\d\d|\d+\s*(min|sec|m\b|s\b)/i, {
    useInnerText: true,
  });
}

/** Checks that the bar spans the bottom edge of the screen, 6 pixels high. */
async function expectAlongBottomEdge(page: Page, screen: { width: number; height: number }): Promise<void> {
  await expect
    .poll(() => pomodoro(page).boundingBox())
    .toEqual({ x: 0, y: screen.height - 6, width: screen.width, height: 6 });
}

test("starting a study session starts the Pomodoro", async ({ page }) => {
  await createSource(goetheA1);
  await page.clock.install();
  await page.goto(studyPath);
  await expect(startButton(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Start Pomodoro" })).toHaveCount(0);
  await profileMenu(page).click();
  await expect(page.getByRole("menuitem", { name: "Settings", exact: true })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /pomodoro/i })).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 0);

  await page.clock.fastForward("25:00");

  await expectProgress(page, 100);
});

test("continuing a study session starts the Pomodoro when none is running", async ({ page }) => {
  await createLernen();
  await createStudySession({
    id: "today",
    sourceId: "goethe-a1",
    createdAt: new Date(),
    cardIds: ["lernen-tanulni"],
  });
  await page.goto(studyPath);
  await expect(continueButton(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);

  await continueButton(page).click();

  await expectProgress(page, 0);
});

test("studying again after the time is up starts a fresh Pomodoro", async ({ page }) => {
  await studyLernen(page);
  await homeLink(page).click();
  await expect(goetheA1Tile(page)).toBeVisible();
  await page.clock.fastForward("30:00");

  await goetheA1Tile(page).click();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);

  await continueButton(page).click();

  await expectProgress(page, 0);
  await expectNotBlinking(page);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  await page.clock.fastForward("01:00");

  await expectProgress(page, 4);
});

test("the Pomodoro starts after the preview of new cards", async ({ page }) => {
  await previewLernen(page);
  await page.clock.fastForward("02:00");

  await expect(oneNewCard(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);
  expect(await getPomodoro(anna)).toBeUndefined();

  await continueToStudy(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 0);
});

test("a running Pomodoro runs on during the preview", async ({ page }) => {
  await createPomodoro({ userId: anna, endsAt: Date.now() + 20 * minute });
  await previewLernen(page);
  await expectProgress(page, 20);

  await page.clock.fastForward("05:00");
  await continueToStudy(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 40);
});

test("a finished Pomodoro starts afresh only after the preview", async ({ page }) => {
  await createPomodoro({ userId: anna, endsAt: Date.now() - minute });
  await previewLernen(page);
  await expectProgress(page, 100);

  await continueToStudy(page).click();

  await expectProgress(page, 0);
});

test("studying goes on after the preview when the Pomodoro cannot be saved", async ({ page }) => {
  await failPomodoro(page, "PUT");
  await previewLernen(page);

  await continueToStudy(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expect(saveFailure(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);
});

test("a failed study session start does not start the Pomodoro", async ({ page }) => {
  await createSource(goetheA1);
  await page.route("**/api/study/sessions", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(notifications(page)).toContainText(
    "Service unavailable",
  );
  await expect(startButton(page)).toBeEnabled();
  await expect(page.getByRole("button", { name: "Start Pomodoro" })).toHaveCount(0);
  await expect(pomodoro(page)).toHaveCount(0);

  await page.unroute("**/api/study/sessions");
  await startButton(page).click();

  await expectProgress(page, 0);
});

test("the bar fills evenly over 25 minutes", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  await expectNoTimeWrittenOut(page);

  for (const { forward, percent } of [
    { forward: "01:00", percent: 4 },
    { forward: "11:30", percent: 50 },
    { forward: "11:30", percent: 96 },
  ]) {
    await page.clock.fastForward(forward);

    await expectProgress(page, percent);
    await expectNoTimeWrittenOut(page);
  }
});

test("the Pomodoro runs on across sources, sessions and pages", async ({ page }) => {
  await createSource(other);
  await studyLernen(page);
  await page.clock.fastForward("01:00");
  await expectProgress(page, 4);

  await homeLink(page).click();
  await goetheA1Tile(page).click();
  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 4);
  await expect(page.getByRole("button", { name: "Start new study session" })).toHaveCount(0);

  await page.getByRole("banner").getByRole("button", { name: "Goethe A1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Other", exact: true }).click();

  await expect(startButton(page)).toBeVisible();
  await expectProgress(page, 4);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 4);

  await profileMenu(page).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sources", exact: true })).toBeVisible();
  await page.clock.fastForward("01:00");
  await homeLink(page).click();
  await goetheA1Tile(page).click();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 8);

  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 8);

  await page.reload();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 8);

  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 8);
});

test("a Pomodoro started in another window runs on", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await createSource(other);
  await context.clock.install();
  const second = await context.newPage();
  await first.goto(studyPath);
  await second.goto(otherStudyPath);
  await expect(startButton(second)).toBeVisible();
  await startButton(first).click();
  await expectProgress(first, 0);
  const started = await getPomodoro(anna);
  await context.clock.fastForward("10:00");
  await expect(pomodoro(second)).toHaveCount(0);

  await startButton(second).click();

  await expect(allCaughtUp(second)).toBeVisible();
  await expectProgress(second, 40);
  await expectProgress(first, 40);
  expect(await getPomodoro(anna)).toEqual(started);

  for (const window of [first, second]) {
    await window.reload();

    await expect(continueButton(window)).toBeVisible();
    await expectProgress(window, 40);
  }
});

test("a Pomodoro paused in another window stays paused", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await createSource(other);
  await context.clock.install();
  await createPomodoro({ userId: anna, endsAt: Date.now() + 20 * minute });
  const second = await context.newPage();
  await first.goto(studyPath);
  await second.goto(otherStudyPath);
  await expect(startButton(second)).toBeVisible();
  await expectProgress(second, 20);
  await expectOffered(second, "Pause Pomodoro");
  await pausePomodoro(first);
  const paused = await getPomodoro(anna);
  await context.clock.fastForward("10:00");
  await expectProgress(second, 60);

  await startButton(second).click();

  await expect(allCaughtUp(second)).toBeVisible();
  await expectProgress(second, 20);

  await context.clock.fastForward("01:00");

  await expectProgress(second, 20);
  await expectOffered(second, "Resume Pomodoro");
  expect(await getPomodoro(anna)).toEqual(paused);
});

test("a running Pomodoro survives closing the tab and a restart", async ({ context, page }) => {
  await createSource(goetheA1);
  await context.clock.install();
  await page.goto(studyPath);
  const before = await page.evaluate(() => Date.now());
  await startButton(page).click();
  await expectProgress(page, 0);
  const after = await page.evaluate(() => Date.now());
  const started = (await getPomodoro(anna))!;
  expect(started.endsAt).toBeGreaterThanOrEqual(before + 25 * minute);
  expect(started.endsAt).toBeLessThanOrEqual(after + 25 * minute);
  await context.clock.fastForward("01:00");
  await expectProgress(page, 4);

  await page.close();
  await restart("server");
  const newTab = await context.newPage();
  await context.clock.fastForward("01:00");
  await newTab.goto(studyPath);

  await expect(continueButton(newTab)).toBeVisible();
  await expectProgress(newTab, 8);
  const stored = await browserStorage(context, newTab);
  expect(stored).not.toMatch(/pomodoro/i);
  expect(stored).not.toContain(String(started.endsAt));

  await continueButton(newTab).click();

  await expect(allCaughtUp(newTab)).toBeVisible();
  await expectProgress(newTab, 8);
  expect(await getPomodoro(anna)).toEqual(started);
});

test("a paused Pomodoro survives closing the tab and a restart", async ({ context, page }) => {
  await createSource(goetheA1);
  await context.clock.install();
  await page.goto(studyPath);
  await startButton(page).click();
  await expectProgress(page, 0);
  const { endsAt } = (await getPomodoro(anna))!;
  await context.clock.fastForward("01:00");
  const before = await pageTime(page);
  await pausePomodoro(page);
  const after = await pageTime(page);
  await expectProgress(page, 4);
  const paused = (await getPomodoro(anna))!;
  expect(paused).toEqual({ remainingMs: expect.any(Number), version: 2 });
  // The 24 minutes left when it was paused.
  expect(paused.remainingMs).toBeGreaterThanOrEqual(endsAt! - after);
  expect(paused.remainingMs).toBeLessThanOrEqual(endsAt! - before);

  await page.close();
  await restart("server");
  const newTab = await context.newPage();
  await context.clock.fastForward("01:00");
  await newTab.goto(studyPath);

  await expect(continueButton(newTab)).toBeVisible();
  await expectProgress(newTab, 4);
  expect(await browserStorage(context, newTab)).not.toMatch(/pomodoro/i);

  const lookedUp = newTab.waitForResponse(pomodoroRoute);
  await continueButton(newTab).click();

  await expect(allCaughtUp(newTab)).toBeVisible();
  await (await lookedUp).finished();
  await expectProgress(newTab, 4);
  expect(await getPomodoro(anna)).toEqual(paused);
});

test("the Pomodoro is there in another browser", async ({ browser, page }) => {
  await createSource(goetheA1);
  await page.goto(studyPath);
  await startButton(page).click();
  await expectProgress(page, 0);

  const anotherBrowser = await browser.newContext();
  await anotherBrowser.clock.install({ time: Date.now() + 10 * minute });
  await signIn(anotherBrowser);
  const anotherPage = await anotherBrowser.newPage();
  await anotherPage.goto(studyPath);

  await expect(continueButton(anotherPage)).toBeVisible();
  await expectProgress(anotherPage, 40);
  await anotherBrowser.close();
});

test("studying starts before the Pomodoro is restored", async ({ page }) => {
  await createSource(goetheA1);
  const remembered = { endsAt: Date.now() + 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...remembered });
  const restoring = await holdFirst(page, "GET");

  await page.goto(studyPath);

  await expect(startButton(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(notifications(page)).toHaveCount(0);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 40);

  await restoring.finish();

  await expectProgress(page, 40);
  expect(await getPomodoro(anna)).toEqual(remembered);
});

test("studying starts before a paused Pomodoro is restored", async ({ page }) => {
  await createSource(goetheA1);
  const paused = { remainingMs: 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...paused });
  const restoring = await holdFirst(page, "GET");
  await page.goto(studyPath);
  await expect(startButton(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 40);

  await restoring.finish();

  await expectProgress(page, 40);
  expect(await getPomodoro(anna)).toEqual(paused);

  await profileMenu(page).click();

  await expect(page.getByRole("menuitem")).toHaveText([
    "Reset Pomodoro",
    "Resume Pomodoro",
    "Sources",
    "Review cards",
    "Settings",
    "Model usage",
  ]);
});

test("a late restoring does not replace a Pomodoro just started", async ({ page }) => {
  await createSource(goetheA1);
  await page.clock.install();
  // The answer from before the start: there is no Pomodoro.
  const restoring = await holdFirst(page, "GET", (route) => route.fulfill({ json: null }));
  await page.goto(studyPath);
  await startButton(page).click();
  await expectProgress(page, 0);

  await restoring.finish();
  await page.clock.fastForward("01:00");

  await expectProgress(page, 4);
});

test("a finished Pomodoro is restored as finished until studying starts", async ({ page }) => {
  await createSource(goetheA1);
  const finished = { endsAt: Date.now() - minute, version: 1 };
  await createPomodoro({ userId: anna, ...finished });

  await page.goto(studyPath);

  await expect(startButton(page)).toBeVisible();
  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
  expect(await getPomodoro(anna)).toEqual(finished);

  await startButton(page).click();

  await expectProgress(page, 0);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  await page.reload();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 0);
});

test("a Pomodoro finished yesterday is shown as finished", async ({ page }) => {
  await createSource(goetheA1);
  const offset = hoursBehindUtc * 60 * minute;
  const today = Math.floor((Date.now() - offset) / day) * day + offset;
  await createPomodoro({ userId: anna, endsAt: today - 6 * 60 * minute });

  await page.goto(studyPath);

  await expect(startButton(page)).toBeVisible();
  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
});

test("a Pomodoro paused yesterday is still paused", async ({ page }) => {
  await createSource(goetheA1);
  const paused = { remainingMs: 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...paused });
  await page.clock.install();
  await page.goto(studyPath);
  await expect(startButton(page)).toBeVisible();
  await expectProgress(page, 40);

  await page.clock.fastForward("30:00");

  await expectProgress(page, 40);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  const lookedUp = page.waitForResponse(pomodoroRoute);
  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await (await lookedUp).finished();
  await page.clock.fastForward("30:00");
  await expectProgress(page, 40);
  await expect(breakAnnouncement(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveCount(0);
  expect(await getPomodoro(anna)).toEqual(paused);
});

test("a running Pomodoro runs on when saving fails", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  const started = await getPomodoro(anna);

  await failPomodoro(page, "GET", "PUT");
  await homeLink(page).click();
  await goetheA1Tile(page).click();
  await continueButton(page).click();

  await expect(saveFailure(page)).toBeVisible();
  await expect(saveFailure(page).getByRole("button", { name: "Dismiss", exact: true })).toBeVisible();
  await expect(notifications(page).filter({ hasText: "An error occurred." })).toBeVisible();
  await expect(flashcard(page)).toContainText("tanulni");
  expect(await getPomodoro(anna)).toEqual(started);

  await page.clock.fastForward("00:02");
  await expect(saveFailure(page)).toBeVisible();
  await page.clock.fastForward("00:04");
  await expect(saveFailure(page)).toHaveCount(0);

  await page.clock.fastForward("00:54");

  await expectProgress(page, 4);

  await page.unroute(pomodoroRoute);
  await homeLink(page).click();
  await goetheA1Tile(page).click();
  const lookedUp = page.waitForResponse(pomodoroRoute);
  await continueButton(page).click();

  await (await lookedUp).finished();
  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 4);
  await expect(saveFailure(page)).toHaveCount(0);

  await page.reload();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 4);
});

test("a finished Pomodoro stays finished when saving fails", async ({ page }) => {
  await createSource(goetheA1);
  const finished = { endsAt: Date.now() - minute, version: 1 };
  await createPomodoro({ userId: anna, ...finished });
  await failPomodoro(page, "PUT");
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(saveFailure(page)).toBeVisible();
  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
  expect(await getPomodoro(anna)).toEqual(finished);

  // Under the pointer it stays until it is dismissed.
  await saveFailure(page).getByRole("button", { name: "Dismiss", exact: true }).click();

  await expect(saveFailure(page)).toHaveCount(0);

  await page.unroute(pomodoroRoute);
  await homeLink(page).click();
  await expect(page.getByRole("heading", { name: "Welcome to Learn Language", exact: true })).toBeVisible();
  // The home page has no link to a source without due cards.
  await page.goBack();
  await continueButton(page).click();

  await expectProgress(page, 0);
});

test("a first Pomodoro that cannot be saved is not shown", async ({ page }) => {
  await createSource(goetheA1);
  await failPomodoro(page, "PUT");
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(saveFailure(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);
  expect(await getPomodoro(anna)).toBeUndefined();

  const restored = page.waitForResponse(pomodoroRoute);
  await page.reload();
  await (await restored).finished();

  await expect(continueButton(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);
});

test("a failed loading offers a retry", async ({ page }) => {
  await createSource(goetheA1);
  const remembered = { endsAt: Date.now() + 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...remembered });
  await failPomodoro(page, "GET", "PUT");

  await page.goto(studyPath);

  await expect(loadFailure(page)).toBeVisible();
  await expect(loadFailure(page).getByRole("button", { name: "Retry Pomodoro", exact: true })).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(saveFailure(page)).toBeVisible();
  await expect(loadFailure(page)).toBeVisible();
  expect(await getPomodoro(anna)).toEqual(remembered);

  const failedAgain = page.waitForResponse(pomodoroRoute);
  await retryButton(page).click();
  await (await failedAgain).finished();

  await expect(loadFailure(page)).toBeVisible();
  await expect(retryButton(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);

  await page.unroute(pomodoroRoute);
  await retryButton(page).click();

  await expectProgress(page, 40);
  await expect(page.getByText("Could not load Pomodoro.")).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);
  expect(await getPomodoro(anna)).toEqual(remembered);
});

test("a paused Pomodoro is restored after a failed loading", async ({ page }) => {
  await createSource(goetheA1);
  const paused = { remainingMs: 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...paused });
  await failPomodoro(page, "GET", "PUT");
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(loadFailure(page)).toBeVisible();
  await expect(saveFailure(page)).toBeVisible();
  expect(await getPomodoro(anna)).toEqual(paused);

  await page.unroute(pomodoroRoute);
  await retryButton(page).click();

  await expectProgress(page, 40);
  await expect(loadFailure(page)).toHaveCount(0);
  expect(await getPomodoro(anna)).toEqual(paused);
});

test("starting to study recovers from a failed loading", async ({ page }) => {
  await createSource(goetheA1);
  const remembered = { endsAt: Date.now() + 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...remembered });
  await failPomodoro(page, "GET", "PUT");
  await page.goto(studyPath);
  await expect(loadFailure(page)).toBeVisible();

  await page.unroute(pomodoroRoute);
  await startButton(page).click();

  await expectProgress(page, 40);
  await expect(page.getByText("Could not load Pomodoro.")).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);
  expect(await getPomodoro(anna)).toEqual(remembered);
});

test("the loading alert is shown only on study pages", async ({ page }) => {
  await createLernen();
  await failPomodoro(page, "GET");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(goetheA1Tile(page)).toBeVisible();
  // The loading has failed by now.
  await expect(notifications(page).filter({ hasText: "An error occurred." })).toBeVisible();

  await expect(page.getByText("Could not load Pomodoro.")).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);

  await goetheA1Tile(page).click();

  await expect(loadFailure(page)).toBeInViewport({ ratio: 1 });
  await expect(retryButton(page)).toBeInViewport({ ratio: 1 });
  await expect(homeLink(page)).toBeInViewport({ ratio: 1 });
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  const alert = await edges(loadFailure(page));
  expect(alert.top).toBeGreaterThanOrEqual((await edges(page.getByRole("banner"))).bottom);
  expect((await edges(page.getByRole("main"))).top).toBeGreaterThanOrEqual(alert.bottom);
  await expectPageFillsScreen(page);

  await profileMenu(page).click();

  await expect(page.getByRole("menuitem", { name: "Settings", exact: true })).toBeVisible();
});

test("of two windows starting a Pomodoro at the same time one is accepted", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await createSource(other);
  const second = await context.newPage();
  const now = Date.now();
  const starts = [
    { window: first, path: studyPath, startedAt: now },
    { window: second, path: otherStudyPath, startedAt: now + 1000 },
  ];
  const saves = [];
  for (const { window, path, startedAt } of starts) {
    await context.clock.setFixedTime(startedAt);
    const save = await holdFirst(window, "PUT");
    await window.goto(path);
    await startButton(window).click();
    expect((await save.held).postDataJSON()).toEqual({ endsAt: startedAt + 25 * minute, basedOn: null });
    saves.push(save);
  }

  const statuses = await Promise.all(saves.map(async ({ finish }) => (await finish()).status()));

  expect(statuses.toSorted()).toEqual([200, 409]);
  const accepted = starts[statuses.indexOf(200)];
  const refused = starts[statuses.indexOf(409)];
  await expect(saveFailure(refused.window)).toBeVisible();
  await expect(allCaughtUp(refused.window)).toBeVisible();
  await expect(pomodoro(refused.window)).toHaveCount(0);
  await expectProgress(accepted.window, 0);
  await expect(saveFailure(accepted.window)).toHaveCount(0);
  const remembered = { endsAt: accepted.startedAt + 25 * minute, version: 1 };
  expect(await getPomodoro(anna)).toEqual(remembered);

  for (const { window } of starts) {
    const restored = window.waitForResponse(pomodoroRoute);
    await window.reload();

    expect(await (await restored).json()).toEqual(remembered);
    await expect(continueButton(window)).toBeVisible();
    await expectProgress(window, 0);
  }
});

test("a change based on an outdated Pomodoro is refused", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await createSource(other);
  await createPomodoro({ userId: anna, endsAt: Date.now() - 30 * minute });
  const save = await holdFirst(first, "PUT");
  await first.goto(studyPath);
  await startButton(first).click();
  await save.held;
  const second = await context.newPage();
  await second.goto(otherStudyPath);
  await startButton(second).click();
  await expectProgress(second, 0);
  const newer = await getPomodoro(anna);
  expect(newer?.version).toBe(2);

  const answer = await save.finish();

  expect(answer.status()).toBe(409);
  await expect(saveFailure(first)).toBeVisible();
  await expect(allCaughtUp(first)).toBeVisible();
  expect(await getPomodoro(anna)).toEqual(newer);
});

test("two learners do not share a Pomodoro", async ({ browser, page: annasPage }) => {
  await createSource(goetheA1);
  await createSource(other);
  await createPomodoro({ userId: anna, endsAt: Date.now() + 15 * minute });
  const bensBrowser = await browser.newContext();
  await signInAs(bensBrowser, ben);
  const bensPage = await bensBrowser.newPage();
  const restored = bensPage.waitForResponse(pomodoroRoute);
  await bensPage.goto(otherStudyPath);
  await (await restored).finished();

  await expect(startButton(bensPage)).toBeVisible();
  await expect(pomodoro(bensPage)).toHaveCount(0);

  await startButton(bensPage).click();

  await expectProgress(bensPage, 0);

  await annasPage.goto(studyPath);

  await expectProgress(annasPage, 40);
  await bensBrowser.close();
});

test("permission to read decks is enough for the Pomodoro", async ({ context, page }) => {
  await createSource(goetheA1);
  await signInAsReader(context);
  await page.goto(studyPath);

  await startButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 0);
  await expect(notifications(page)).toHaveCount(0);

  await page.reload();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 0);
});

test("time passes while the device sleeps", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);

  // Fires each due timer once, as a device does when it wakes up.
  await page.clock.fastForward("10:00");

  await expect(pomodoro(page)).toHaveAttribute("aria-valuenow", "40", { timeout: 2000 });
});

test("a Pomodoro runs past midnight", async ({ page }) => {
  await createLernen();
  const offset = hoursBehindUtc * 60 * minute;
  const midnight = Math.ceil((Date.now() - offset) / day) * day + offset;
  await page.clock.install({ time: midnight - 10 * minute });
  await page.goto(studyPath);
  await startButton(page).click();
  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 0);

  await homeLink(page).click();
  await expect(goetheA1Tile(page)).toBeVisible();
  await page.clock.fastForward("15:00");
  await goetheA1Tile(page).click();
  await startButton(page).click();

  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 60);
});

test("the Pomodoro is out of sight on other pages", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);

  await homeLink(page).click();

  await expect(goetheA1Tile(page)).toBeVisible();
  await expect(pomodoro(page)).toHaveCount(0);

  await goetheA1Tile(page).click();

  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 0);

  await profileMenu(page).click();
  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sources", exact: true })).toBeVisible();
  await page.clock.fastForward("25:00");

  await expect(pomodoro(page)).toHaveCount(0);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  await profileMenu(page).click();
  await page.getByRole("menuitem", { name: "Settings", exact: true }).click();

  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByRole("heading", { name: "Sources", exact: true })).toHaveCount(0);
  await expect(pomodoro(page)).toHaveCount(0);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  await page.goBack();
  await expect(page.getByRole("heading", { name: "Sources", exact: true })).toBeVisible();
  await page.goBack();

  await expect(page).toHaveURL(studyPath);
  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
});

test("other pages offer no Pomodoro entries", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  await profileMenu(page).click();
  await expect(resetEntry(page)).toBeVisible();
  await page.keyboard.press("Escape");

  await homeLink(page).click();
  await expect(goetheA1Tile(page)).toBeVisible();
  await profileMenu(page).click();

  await expect(settingsEntry(page)).toBeVisible();
  await expect(pomodoroEntries(page)).toHaveCount(0);

  await page.getByRole("menuitem", { name: "Sources", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Sources", exact: true })).toBeVisible();
  await profileMenu(page).click();

  await expect(settingsEntry(page)).toBeVisible();
  await expect(pomodoroEntries(page)).toHaveCount(0);

  await settingsEntry(page).click();
  await expect(page).toHaveURL(/\/settings/);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await profileMenu(page).click();

  await expect(settingsEntry(page)).toBeVisible();
  await expect(pomodoroEntries(page)).toHaveCount(0);
});

test("no Pomodoro entries until loading works", async ({ page }) => {
  await createSource(goetheA1);
  await createPomodoro({ userId: anna, endsAt: Date.now() + 15 * minute });
  await failPomodoro(page, "GET");
  await page.goto(studyPath);
  await expect(loadFailure(page)).toBeVisible();

  await profileMenu(page).click();

  await expect(settingsEntry(page)).toBeVisible();
  await expect(pomodoroEntries(page)).toHaveCount(0);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await page.unroute(pomodoroRoute);
  await retryButton(page).click();
  await expectProgress(page, 40);
  await profileMenu(page).click();

  await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro", "Pause Pomodoro"]);
});

test("the profile menu's entries follow the Pomodoro", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  const menuLines = () => textLines(page.getByRole("menu"));

  await profileMenu(page).click();

  await expect.poll(menuLines).toEqual(["Reset Pomodoro", "Pause Pomodoro", "Test User", "Sources", "Review cards", "Settings", "Model usage"]);

  await pauseEntry(page).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect.poll(async () => (await getPomodoro(anna))?.remainingMs).toBeDefined();
  await profileMenu(page).click();

  await expect.poll(menuLines).toEqual(["Reset Pomodoro", "Resume Pomodoro", "Test User", "Sources", "Review cards", "Settings", "Model usage"]);

  await resumeEntry(page).click();
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect.poll(async () => (await getPomodoro(anna))?.endsAt).toBeDefined();
  await page.clock.fastForward("25:00");
  await expectProgress(page, 100);
  await profileMenu(page).click();

  await expect.poll(menuLines).toEqual(["Reset Pomodoro", "Test User", "Sources", "Review cards", "Settings", "Model usage"]);
});

test("the open menu stops offering to pause when the time is up", async ({ page }) => {
  await studyLernen(page);
  await page.clock.fastForward("24:00");
  await expectProgress(page, 96);
  await profileMenu(page).click();
  await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro", "Pause Pomodoro"]);

  await page.clock.fastForward("01:00");

  await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro"]);
});

test("a paused Pomodoro stands still whatever the learner does", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(other);
  await page.clock.install();
  await page.goto(studyPath);
  await startButton(page).click();
  await expectProgress(page, 0);
  await page.clock.fastForward("01:00");
  await expectProgress(page, 4);

  await profileMenu(page).click();
  await expect(pauseEntry(page)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(pauseEntry(page)).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("menu")).toHaveCount(0);
  await expectOffered(page, "Resume Pomodoro");
  await expectProgress(page, 4);
  const paused = await getPomodoro(anna);

  await page.clock.fastForward("30:00");

  await expectProgress(page, 4);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  await homeLink(page).click();
  await expect(page.getByRole("heading", { name: "Welcome to Learn Language", exact: true })).toBeVisible();
  await profileMenu(page).click();

  await expect(settingsEntry(page)).toBeVisible();
  await expect(pomodoroEntries(page)).toHaveCount(0);

  await page.goto(otherStudyPath);
  await startButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await page.reload();
  const restored = page.waitForResponse(pomodoroRoute);
  await continueButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await (await restored).finished();
  await page.clock.fastForward("01:00");

  await expectProgress(page, 4);
  await expectOffered(page, "Resume Pomodoro");
  expect(await getPomodoro(anna)).toEqual(paused);
});

test("a Pomodoro can be paused twice", async ({ page }) => {
  await createSource(goetheA1);
  await page.clock.install();
  await createPomodoro({ userId: anna, endsAt: Date.now() + 20 * minute });
  await page.goto(studyPath);
  await startButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 20);

  await pausePomodoro(page);
  await page.clock.fastForward("10:00");
  await resumePomodoro(page);
  await expectProgress(page, 20);
  await page.clock.fastForward("05:00");
  await expectProgress(page, 40);
  await pausePomodoro(page);
  await page.clock.fastForward("10:00");
  await resumePomodoro(page);

  await expectProgress(page, 40);
  await expect(breakAnnouncement(page)).toHaveCount(0);

  await page.clock.fastForward("15:00");

  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
});

test("a pause keeps at most 25 minutes", async ({ page }) => {
  await createSource(goetheA1);
  // Started by a device whose clock is 5 minutes ahead of this one's.
  await createPomodoro({ userId: anna, endsAt: Date.now() + 30 * minute });
  await page.goto(studyPath);
  await expectProgress(page, 0);

  await pausePomodoro(page);

  await expectProgress(page, 0);
  expect(await getPomodoro(anna)).toEqual({ remainingMs: 25 * minute, version: 2 });
});

test("pausing a Pomodoro already paused in another window", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await context.clock.install();
  await createPomodoro({ userId: anna, endsAt: Date.now() + 20 * minute });
  const second = await context.newPage();
  for (const window of [first, second]) {
    await window.goto(studyPath);
    await expectProgress(window, 20);
  }
  await pausePomodoro(first);
  const paused = (await getPomodoro(anna))!;
  expect(paused.version).toBe(2);
  // The 20 minutes left, less the seconds the test has taken.
  expect(paused.remainingMs).toBeGreaterThan(19.5 * minute);
  expect(paused.remainingMs).toBeLessThanOrEqual(20 * minute);
  await context.clock.fastForward("05:00");
  await expectProgress(second, 40);

  await pausePomodoro(second);

  await expectProgress(second, 20);
  expect(await getPomodoro(anna)).toEqual(paused);
  await expect(notifications(second)).toHaveCount(0);
});

test("resuming a Pomodoro already resumed in another window", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await context.clock.install();
  await createPomodoro({ userId: anna, remainingMs: 20 * minute });
  const second = await context.newPage();
  for (const window of [first, second]) {
    await window.goto(studyPath);
    await expectProgress(window, 20);
  }
  const before = await pageTime(first);
  await resumePomodoro(first);
  const after = await pageTime(first);
  const resumed = (await getPomodoro(anna))!;
  expect(resumed.endsAt).toBeGreaterThanOrEqual(before + 20 * minute);
  expect(resumed.endsAt).toBeLessThanOrEqual(after + 20 * minute);
  await context.clock.fastForward("05:00");
  await expectProgress(second, 20);

  await resumePomodoro(second);

  await expectProgress(second, 40);
  expect(await getPomodoro(anna)).toEqual(resumed);
  await expect(notifications(second)).toHaveCount(0);
});

test("pausing a Pomodoro reset in another window", async ({ context, page: first }) => {
  await createSource(goetheA1);
  await context.clock.install();
  await createPomodoro({ userId: anna, endsAt: Date.now() + 15 * minute });
  const second = await context.newPage();
  for (const window of [first, second]) {
    await window.goto(studyPath);
    await expectProgress(window, 40);
  }
  await resetPomodoro(first);
  await expectProgress(first, 0);
  const { endsAt } = (await getPomodoro(anna))!;
  await context.clock.fastForward("05:00");
  await expectProgress(second, 60);

  const before = await pageTime(second);
  await pausePomodoro(second);
  const after = await pageTime(second);

  await expectProgress(second, 20);
  const paused = (await getPomodoro(anna))!;
  expect(paused).toEqual({ remainingMs: expect.any(Number), version: 3 });
  // The 20 minutes left of the fresh one.
  expect(paused.remainingMs).toBeGreaterThanOrEqual(endsAt! - after);
  expect(paused.remainingMs).toBeLessThanOrEqual(endsAt! - before);
});

test("the Pomodoro entries cannot be chosen while a change is saved", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  const { endsAt } = (await getPomodoro(anna))!;
  await page.clock.fastForward("01:00");
  await expectProgress(page, 4);
  const save = await holdFirst(page, "PUT");
  const saves: Request[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT" && request.url().endsWith("/api/pomodoro")) saves.push(request);
  });
  await profileMenu(page).click();
  const before = await pageTime(page);
  await pauseEntry(page).click();
  const after = await pageTime(page);
  await expect(page.getByRole("menu")).toHaveCount(0);

  await profileMenu(page).click();

  await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro", "Pause Pomodoro"]);
  await expect(resetEntry(page)).toBeDisabled();
  await expect(pauseEntry(page)).toBeDisabled();
  await expect(settingsEntry(page)).toBeEnabled();

  await page.keyboard.press("ArrowDown");
  await expect(resetEntry(page)).toBeFocused();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await expect(pauseEntry(page)).toBeFocused();
  await page.keyboard.press("Space");
  await expect(pauseEntry(page)).toBeFocused();

  await save.held;
  await page.clock.fastForward("01:00");
  await expectProgress(page, 8);
  await save.finish();

  await expectProgress(page, 4);
  await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro", "Resume Pomodoro"]);
  await expect(resetEntry(page)).toBeEnabled();
  await expect(resumeEntry(page)).toBeEnabled();
  await expect(resumeEntry(page)).toBeFocused();
  const paused = (await getPomodoro(anna))!;
  expect(paused).toEqual({ remainingMs: expect.any(Number), version: 2 });
  // The 24 minutes left when it was paused.
  expect(paused.remainingMs).toBeGreaterThanOrEqual(endsAt! - after);
  expect(paused.remainingMs).toBeLessThanOrEqual(endsAt! - before);
  expect(saves).toHaveLength(1);
});

for (const { action, button, sessionOfToday } of [
  { action: "starting", button: startButton, sessionOfToday: false },
  { action: "continuing", button: continueButton, sessionOfToday: true },
]) {
  test(`the Pomodoro entries cannot be chosen while ${action} a session saves one`, async ({ page }) => {
    await createSource(goetheA1);
    if (sessionOfToday) {
      await createStudySession({ id: "today", sourceId: "goethe-a1", createdAt: new Date(), cardIds: [] });
    }
    await createPomodoro({ userId: anna, endsAt: Date.now() - 5 * minute });
    const save = await holdFirst(page, "PUT");
    await page.goto(studyPath);
    await expectProgress(page, 100);
    await button(page).click();
    await expect(allCaughtUp(page)).toBeVisible();
    await save.held;

    await profileMenu(page).click();

    await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro"]);
    await expect(resetEntry(page)).toBeDisabled();

    await save.finish();

    await expect(pomodoroEntries(page)).toHaveText(["Reset Pomodoro", "Pause Pomodoro"]);
    await expect(resetEntry(page)).toBeEnabled();
    await expect(pauseEntry(page)).toBeEnabled();
  });
}

test("a failed pausing keeps the Pomodoro running", async ({ page }) => {
  await createSource(goetheA1);
  await page.clock.install();
  await page.goto(studyPath);
  await startButton(page).click();
  await expectProgress(page, 0);
  const started = await getPomodoro(anna);
  await failPomodoro(page, "PUT");

  await profileMenu(page).click();
  await pauseEntry(page).click();

  await expect(saveFailure(page)).toBeVisible();
  expect(await getPomodoro(anna)).toEqual(started);

  await page.clock.fastForward("01:00");

  await expectProgress(page, 4);

  await page.unroute(pomodoroRoute);
  await pausePomodoro(page);

  expect(await getPomodoro(anna)).toEqual({ remainingMs: expect.any(Number), version: 2 });

  await page.reload();

  await expectProgress(page, 4);
});

test("a resumed Pomodoro counts down only the time left", async ({ page }) => {
  await createSource(other);
  await createVocabularyCard({ id: "lernen-tanulni", sourceId: "other", word: "lernen", hungarian: "tanulni" });
  await createStudySession({
    id: "today",
    sourceId: "other",
    createdAt: new Date(),
    cardIds: ["lernen-tanulni"],
  });
  const session = await todaySession("other");
  expect(session.map(({ cardId }) => cardId)).toEqual(["lernen-tanulni"]);
  await createPomodoro({ userId: anna, remainingMs: 24 * minute });
  await page.clock.install();
  await page.goto(otherStudyPath);
  await continueButton(page).click();
  await expect(flashcard(page)).toContainText("tanulni");
  await expectProgress(page, 4);

  await profileMenu(page).click();
  await expect(resumeEntry(page)).toBeVisible();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(resumeEntry(page)).toBeFocused();
  const before = await page.evaluate(() => Date.now());
  await page.keyboard.press("Space");

  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect.poll(async () => (await getPomodoro(anna))?.version).toBe(2);
  const after = await page.evaluate(() => Date.now());
  const resumed = (await getPomodoro(anna))!;
  expect(resumed.remainingMs).toBeUndefined();
  expect(resumed.endsAt).toBeGreaterThanOrEqual(before + 24 * minute);
  expect(resumed.endsAt).toBeLessThanOrEqual(after + 24 * minute);
  await expectProgress(page, 4);

  await page.clock.fastForward("01:00");

  await expectProgress(page, 8);
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(flashcard(page)).toContainText("tanulni");
  await expect(page.getByText("lernen", { exact: true })).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);
  expect(await todaySession("other")).toEqual(session);

  await page.clock.fastForward("23:00");

  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);

  await profileMenu(page).click();

  await expect(resetEntry(page)).toBeVisible();
  await expect(resumeEntry(page)).toHaveCount(0);
});

test("a failed resuming keeps the Pomodoro paused", async ({ page }) => {
  await createSource(goetheA1);
  const paused = { remainingMs: 15 * minute, version: 1 };
  await createPomodoro({ userId: anna, ...paused });
  await failPomodoro(page, "PUT");
  await page.clock.install();
  await page.goto(studyPath);
  await expectProgress(page, 40);

  await profileMenu(page).click();
  await resumeEntry(page).click();

  await expect(saveFailure(page)).toBeVisible();
  expect(await getPomodoro(anna)).toEqual(paused);

  await page.clock.fastForward("01:00");

  await expectProgress(page, 40);
  await profileMenu(page).click();
  await expect(resumeEntry(page)).toBeEnabled();

  await page.unroute(pomodoroRoute);
  await resumeEntry(page).click();

  await expect.poll(async () => (await getPomodoro(anna))?.version).toBe(2);
  await expectProgress(page, 40);
  await page.clock.fastForward("01:00");
  await expectProgress(page, 44);
});

test("resetting a paused Pomodoro starts a fresh running one", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  await page.clock.fastForward("01:00");
  await pausePomodoro(page);
  await expectProgress(page, 4);

  await resetPomodoro(page);

  await expectProgress(page, 0);

  await page.reload();
  await expectProgress(page, 0);
  await page.clock.fastForward("01:00");

  await expectProgress(page, 4);
  await expectOffered(page, "Pause Pomodoro");
});

test("resetting keeps the card order and the revealed answer", async ({ page }) => {
  await studyLernen(page);
  await expectProgress(page, 0);
  await page.clock.fastForward("01:00");
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
  await createVocabularyCard({ id: "neu-uj", word: "neu", hungarian: "új" });
  const session = await todaySession("goethe-a1");
  expect(session.map(({ cardId }) => cardId)).toEqual(["lernen-tanulni"]);

  const expectResetAlone = async () => {
    await resetPomodoro(page);

    await expectProgress(page, 0);
    await expect(flashcard(page)).toContainText("lernen");
    await expect(correctButton(page)).toBeVisible();
    expect(await todaySession("goethe-a1")).toEqual(session);
    expect(await getReviewLogs("lernen-tanulni")).toEqual([]);
  };

  await expectProgress(page, 4);
  await expectResetAlone();

  await page.clock.fastForward("01:00");
  await pausePomodoro(page);
  await expectProgress(page, 4);
  await expectResetAlone();

  await page.clock.fastForward("25:00");
  await expectProgress(page, 100);
  await expectResetAlone();
});

test("resetting does not continue the session", async ({ page }) => {
  await createLernen();
  await createStudySession({
    id: "today",
    sourceId: "goethe-a1",
    createdAt: new Date(),
    cardIds: ["lernen-tanulni"],
  });
  const session = await todaySession("goethe-a1");
  await createPomodoro({ userId: anna, endsAt: Date.now() + 24 * minute });
  await page.goto(studyPath);
  await expect(continueButton(page)).toBeVisible();
  await expectProgress(page, 4);

  const before = await page.evaluate(() => Date.now());
  await resetPomodoroWith(page, "Space");

  await expectProgress(page, 0);
  const after = await page.evaluate(() => Date.now());
  const fresh = (await getPomodoro(anna))!;
  expect(fresh.version).toBe(2);
  expect(fresh.endsAt).toBeGreaterThanOrEqual(before + 25 * minute);
  expect(fresh.endsAt).toBeLessThanOrEqual(after + 25 * minute);
  await expect(continueButton(page)).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  expect(await todaySession("goethe-a1")).toEqual(session);
  expect(session.map(({ cardId }) => cardId)).toEqual(["lernen-tanulni"]);
});

test("resetting keeps a completed session", async ({ page }) => {
  await createLimited({ word: "first", hungarian: "first" }, { word: "second", hungarian: "second" });
  await studyLimitedRevealed(page, "first");
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  const session = await todaySession("limited");
  const gradings = await getReviewLogs("first-card");
  expect(gradings.map(({ rating }) => rating)).toEqual([3]);

  await resetPomodoro(page);

  await expectProgress(page, 0);
  await expect(allCaughtUp(page)).toBeVisible();
  expect(await getReviewLogs("first-card")).toEqual(gradings);
  expect(await todaySession("limited")).toEqual(session);

  await page.reload();
  await continueButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  expect(await getReviewLogs("second-card")).toEqual([]);
});

test("resetting on a source without cards", async ({ page }) => {
  await createSource(other);
  await page.clock.install();
  await page.goto(otherStudyPath);
  await startButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 0);
  await page.clock.fastForward("01:00");
  await expectProgress(page, 4);

  await resetPomodoro(page);

  await expectProgress(page, 0);
  await expect(allCaughtUp(page)).toBeVisible();
});

test("resetting keeps whose turn it is", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({ ...goetheA1, learningPartnerId: alice });
  for (const { id, word, hungarian } of [
    { id: "lernen-tanulni", word: "lernen", hungarian: "tanulni" },
    { id: "schreiben-irni", word: "schreiben", hungarian: "írni" },
  ]) {
    await createVocabularyCard({ id, word, hungarian });
  }
  await createPomodoro({ userId: anna, endsAt: Date.now() + 24 * minute });
  await startSessionWith(page, "goethe-a1", "Alice");
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
  const revealed = await flashcard(page).innerText();
  expect(revealed).toMatch(/lernen|schreiben/);
  await expectProgress(page, 4);

  await resetPomodoro(page);

  await expectProgress(page, 0);
  await expect(currentTurn(page)).toHaveText("Alice");
  await expect(flashcard(page)).toHaveText(revealed, { useInnerText: true });
  await expect(correctButton(page)).toBeVisible();
});

for (const { grading, grade } of [
  { grading: "the button Correct", grade: (page: Page) => correctButton(page).click() },
  { grading: "the key k", grade: (page: Page) => page.keyboard.press("k") },
]) {
  test(`resetting does not wait for a grade being saved: ${grading}`, async ({ page }) => {
    await createLimited({ word: "first", hungarian: "first" }, { word: "second", hungarian: "second" });
    await studyLimitedRevealed(page, "first");
    const started = (await getPomodoro(anna))!;
    const saving = await holdFirst(page, "POST", undefined, gradesRoute);

    await grade(page);
    await saving.held;
    await profileMenu(page).click();

    await expect(resetEntry(page)).toBeEnabled();
    // The open menu hides the page behind it from assistive technology.
    await expect(
      page.getByRole("button", { name: "Correct", exact: true, includeHidden: true }),
    ).toBeDisabled();

    await resetEntry(page).click();

    await expectProgress(page, 0);
    const fresh = (await getPomodoro(anna))!;
    expect(fresh.version).toBe(started.version + 1);
    expect(fresh.endsAt).toBeGreaterThanOrEqual(started.endsAt! + minute);
    expect(await getReviewLogs("first-card")).toEqual([]);
    await expect(correctButton(page)).toBeDisabled();

    expect((await saving.finish()).ok()).toBe(true);

    await expect(allCaughtUp(page)).toBeVisible();
    expect((await getReviewLogs("first-card")).map(({ rating }) => rating)).toEqual([3]);
    expect(await getReviewLogs("second-card")).toEqual([]);
    await expect(notifications(page)).toHaveCount(0);
  });
}

test("a reset that cannot look up the Pomodoro changes nothing", async ({ page }) => {
  await createLimited(
    { word: "first word", hungarian: "first prompt" },
    { word: "second word", hungarian: "second prompt" },
  );
  await studyLimitedRevealed(page, "first prompt");
  await setDue("first-card", new Date(Date.now() + 7 * day));
  const session = await todaySession("limited");
  const started = await getPomodoro(anna);
  await failPomodoro(page, "GET");

  await resetPomodoro(page);

  await expect(saveFailure(page)).toBeVisible();
  await expect(flashcard(page)).toContainText("first word");
  await expect(correctButton(page)).toBeVisible();
  await expectProgress(page, 4);
  expect(await getPomodoro(anna)).toEqual(started);
  expect(await todaySession("limited")).toEqual(session);
  expect(await getReviewLogs("first-card")).toEqual([]);
  expect(await getReviewLogs("second-card")).toEqual([]);
});

test("a reset that cannot be saved keeps a completed session", async ({ page }) => {
  await createLimited(
    { word: "first word", hungarian: "first prompt" },
    { word: "second word", hungarian: "second prompt" },
  );
  await studyLimitedRevealed(page, "first prompt");
  await correctButton(page).click();
  await expect(allCaughtUp(page)).toBeVisible();
  const session = await todaySession("limited");
  const gradings = await getReviewLogs("first-card");
  expect(gradings.map(({ rating }) => rating)).toEqual([3]);
  const started = await getPomodoro(anna);
  await failPomodoro(page, "PUT");

  await resetPomodoro(page);

  await expect(saveFailure(page)).toBeVisible();
  await expect(allCaughtUp(page)).toBeVisible();
  await expectProgress(page, 4);
  expect(await getPomodoro(anna)).toEqual(started);
  expect(await todaySession("limited")).toEqual(session);
  expect(await getReviewLogs("first-card")).toEqual(gradings);
  expect(await getReviewLogs("second-card")).toEqual([]);

  await page.unroute(pomodoroRoute);
  await resetPomodoro(page);

  await expectProgress(page, 0);
});

test("a reset refused for a newer Pomodoro changes nothing", async ({ context, page: first }) => {
  await createLimited(
    { word: "first word", hungarian: "first prompt" },
    { word: "second word", hungarian: "second prompt" },
  );
  await studyLimitedRevealed(first, "first prompt");
  await setDue("first-card", new Date(Date.now() + 7 * day));
  const session = await todaySession("limited");
  const second = await context.newPage();
  await second.goto("/sources/limited/study");
  await expect(pomodoro(second)).toBeVisible();
  const save = await holdFirst(first, "PUT");
  await resetPomodoro(first);
  await save.held;
  await pausePomodoro(second);
  const paused = await getPomodoro(anna);
  expect(paused).toEqual({ remainingMs: expect.any(Number), version: 2 });

  expect((await save.finish()).status()).toBe(409);

  await expect(saveFailure(first)).toBeVisible();
  await expect(flashcard(first)).toContainText("first word");
  await expect(correctButton(first)).toBeVisible();
  await expectProgress(first, 4);
  expect(await getPomodoro(anna)).toEqual(paused);
  expect(await todaySession("limited")).toEqual(session);
  expect(await getReviewLogs("first-card")).toEqual([]);
  expect(await getReviewLogs("second-card")).toEqual([]);
});

test("a study page address with extra parts shows the Pomodoro", async ({ page }) => {
  await createSource(goetheA1);
  await page.goto(`${studyPath}?view=cards#study`);

  await startButton(page).click();

  await expectProgress(page, 0);
});

test.describe("with motion", () => {
  test.use({ contextOptions: { reducedMotion: "no-preference" } });

  test("the bar blinks when the time is up", async ({ page }) => {
    await studyLernen(page);
    await page.clock.fastForward("24:00");
    await expectProgress(page, 96);
    await expectNotBlinking(page);
    await expect(breakAnnouncement(page)).toHaveCount(0);

    await page.clock.fastForward("01:00");

    await expectBlinking(page);
    await expect(breakAnnouncement(page)).toHaveCount(1);
    // The announcement is for assistive technology alone: on the screen it takes no room.
    const { width, height } = (await breakAnnouncement(page).boundingBox())!;
    expect(Math.max(width, height)).toBeLessThanOrEqual(1);

    await page.clock.fastForward("01:00");

    await expectBlinking(page);
  });

  test("resetting a finished Pomodoro ends the sign for the break", async ({ page }) => {
    await studyLernen(page);
    await page.clock.fastForward("25:00");
    await expectBlinking(page);
    await expect(breakAnnouncement(page)).toHaveCount(1);

    await resetPomodoroWith(page, "Enter");

    await expectProgress(page, 0);
    await expectNotBlinking(page);
    await expect(breakAnnouncement(page)).toHaveCount(0);
    await expect(flashcard(page)).toContainText("tanulni");
    await expect(page.getByText("lernen", { exact: true })).toHaveCount(0);
    await expect(correctButton(page)).toHaveCount(0);
  });
});

test.describe("with reduced motion", () => {
  test.use({ contextOptions: { reducedMotion: "reduce" } });

  test("the full bar stays still with reduced motion", async ({ page }) => {
    await studyLernen(page);

    await page.clock.fastForward("25:00");

    await expectProgress(page, 100);
    await expect(breakAnnouncement(page)).toHaveCount(1);
    await expectNotBlinking(page);
  });
});

test("studying goes on after the time is up", async ({ page }) => {
  await createSource(goetheA1);
  const learned = {
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 10 * day),
  };
  await createVocabularyCard({
    id: "lernen-tanulni",
    word: "lernen",
    hungarian: "tanulni",
    due: new Date(Date.now() - 2 * day),
    ...learned,
  });
  await createVocabularyCard({
    id: "schreiben-irni",
    word: "schreiben",
    hungarian: "írni",
    due: new Date(Date.now() - day),
    ...learned,
  });
  await page.clock.install();
  await page.goto(studyPath);
  await startButton(page).click();
  await expect(flashcard(page)).toContainText("tanulni");
  await flashcard(page).click();
  await expect(flashcard(page)).toContainText("lernen");

  await page.clock.fastForward("25:00");

  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
  await expect(flashcard(page)).toContainText("lernen");
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();

  await correctButton(page).click();

  await expect(flashcard(page)).toContainText("írni");
  expect((await getReviewLogs("lernen-tanulni")).map(({ rating }) => rating)).toEqual([3]);
  await expectProgress(page, 100);
  await expect(breakAnnouncement(page)).toHaveCount(1);
});

for (const { width, height, top } of [
  { width: 1024, height: 768, top: 24 },
  { width: 768, height: 1024, top: 24 },
  { width: 390, height: 844, top: 47 },
]) {
  test(`the header's controls stay inside the safe area: ${width} by ${height}`, async ({ page }) => {
    await createThirtyCards();
    await page.setViewportSize({ width, height });
    await keepScreenAreas(page, { top });
    await page.goto(studyPath);

    await startButton(page).click();

    await expect(flashcard(page)).toContainText("szó");
    await expectAlongBottomEdge(page, { width, height });
    await expectNoTimeWrittenOut(page);
    for (const control of [homeLink(page), profileMenu(page)]) {
      await expect(control).toBeInViewport({ ratio: 1 });
      const place = await edges(control);
      expect(place.top).toBeGreaterThanOrEqual(top);
      expect(place.left).toBeGreaterThanOrEqual(0);
      expect(place.right).toBeLessThanOrEqual(width);
    }
    await expectPageFillsScreen(page);
    await expect(newDots(page)).toHaveCount(30);
    await expect(dueCards(page)).toBeInViewport({ ratio: 1 });
    expect((await edges(dueCards(page))).top).toBeGreaterThanOrEqual((await edges(flashcard(page))).bottom);
    await expect(page.getByRole("banner").getByRole("listitem")).toHaveCount(0);

    await profileMenu(page).click();

    await expect(page.getByRole("menuitem", { name: "Settings", exact: true })).toBeVisible();
  });

  test(`the Pomodoro entries are usable: ${width} by ${height}`, async ({ page }) => {
    await createThirtyCards();
    await page.setViewportSize({ width, height });
    await keepScreenAreas(page, { top });
    await page.goto(studyPath);
    await startButton(page).click();
    await expectProgress(page, 0);

    await profileMenu(page).click();

    for (const entry of [resetEntry(page), settingsEntry(page)]) {
      await expect(entry).toBeInViewport({ ratio: 1 });
      expect((await edges(entry)).top).toBeGreaterThanOrEqual(top);
    }
    await expect(resetEntry(page)).toBeEnabled();

    await resetEntry(page).click();

    await expect(page.getByRole("menu")).toHaveCount(0);
    await expect.poll(async () => (await getPomodoro(anna))?.version).toBe(2);
  });
}

test("the bar lies below the grading controls", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await keepScreenAreas(page, { bottom: 20 });
  await studyLernen(page);
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();

  await expectAlongBottomEdge(page, { width: 390, height: 844 });
  const controls = [incorrectButton(page), correctButton(page), cardActions(page), dueCards(page)];
  const bar = await edges(pomodoro(page));
  for (const control of controls) {
    expect((await edges(control)).bottom).toBeLessThanOrEqual(bar.top);
  }
  // What a click in the middle of the bar reaches is not the bar.
  const catchesClicks = await pomodoro(page).evaluate((element) => {
    const { left, top, width, height } = element.getBoundingClientRect();
    return element.contains(document.elementFromPoint(left + width / 2, top + height / 2));
  });
  expect(catchesClicks).toBe(false);

  const places = () => Promise.all([flashcard(page), ...controls].map(edges));
  const withBar = await places();
  await pomodoro(page).evaluate((element) => (element.style.display = "none"));
  await expect(pomodoro(page)).toHaveCount(0);
  expect(await places()).toEqual(withBar);
});
