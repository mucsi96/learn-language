import type { Locator, Page } from "@playwright/test";
import { pictureColor, pressRemoteKey, themeColor, timeZoneWhereItIs } from "../app.ts";
import {
  createCard,
  createExampleImage,
  createSource,
  createStudySession,
  getCard,
  getReviewLogs,
  getSource,
  getStudySessionCards,
  setReadiness,
  type StoredCard,
  todaySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { greenPicture, yellowPicture } from "../pictures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });
/** How many hours the browser's clock is ahead of UTC. */
const utcOffsetHours = timezoneId === "UTC" ? 0 : -12;

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const loadingCard = (page: Page) => page.getByRole("status", { name: "Loading card", exact: true });
const gradingButtons = (page: Page) => page.getByRole("button", { name: /^(Incorrect|Correct)$/ });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
const welcomeBack = (page: Page) => page.getByRole("heading", { name: "Welcome back!", exact: true });
const readyToStudy = (page: Page) => page.getByRole("heading", { name: "Ready to study?", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
/** The home page tile of the source named `name`, a link named after it. */
const tile = (page: Page, name: string) =>
  page.getByRole("list", { name: "Sources", exact: true }).getByRole("link", { name, exact: true });
/** The tile's count labelled with the learning state `state`. */
const count = (page: Page, source: string, state: string) =>
  tile(page, source).getByRole("listitem", { name: state, exact: true });
const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;

/**
 * `days` days after today (negative for earlier days) at `hours`:`minutes` in
 * the time zone `offsetHours` ahead of UTC, by default the browser's.
 */
function localTime(days: number, hours: number, minutes = 0, offsetHours = utcOffsetHours): Date {
  const local = new Date(Date.now() + offsetHours * hour);
  const utcClock = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, hours, minutes);
  return new Date(utcClock - offsetHours * hour);
}

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" };

/** Adds a simple card to Goethe A1, by default ready, new and due now. */
async function createGoetheCard(
  card: { id: string; frontText: string; backText: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({ sourceId: "goethe-a1", readiness: "READY", ...card });
}

const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/** Adds a simple card to CKAD Prep, by default ready, new and due now. */
async function createCkadCard(
  card: { id: string; frontText: string; backText?: string } & Partial<Parameters<typeof createCard>[0]>,
): Promise<void> {
  await createCard({
    sourceId: "ckad-prep",
    readiness: "READY",
    backText: "The smallest deployable unit.",
    ...card,
  });
}

/** Opens the study page of `sourceId` and starts a study session. */
async function startStudying(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await startButton(page).click();
}

test("shows the start button before a session", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });

  await page.goto("/sources/goethe-a1/study");

  await expect(page.getByRole("heading", { name: "Ready to study?", exact: true })).toBeVisible();
  await expect(page.getByText("Click start to begin your study session.", { exact: true })).toBeVisible();
  await expect(startButton(page)).toBeVisible();
});

test("the study page keeps its title after a reload", async ({ page }) => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await page.goto("/sources/goethe-a1/study");
  await expect(startButton(page)).toBeVisible();

  await page.reload();

  await expect(page).toHaveTitle("Study | Learn language");
  await expect(startButton(page)).toBeVisible();
});

test("shows a placeholder while the next card is fetched", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/sessions/*/next-card?*", async (route) => {
    await answering;
    await route.fallback();
  });

  await startStudying(page, "ckad-prep");

  await expect(loadingCard(page)).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);

  answer();

  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(loadingCard(page)).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("shows the earliest due card first", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?", due: new Date(Date.now() - 2 * day) });
  await createCkadCard({ id: "ckad-service", frontText: "What is a Service?", due: new Date(Date.now() - day) });

  await startStudying(page, "ckad-prep");

  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(page.getByText("What is a Service?")).toHaveCount(0);
});

test("does not study drafts", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-draft",
    readiness: "DRAFT",
    frontText: "What is a Deployment?",
    due: new Date(Date.now() - day),
  });

  await startStudying(page, "ckad-prep");

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(page.getByText("What is a Deployment?")).toHaveCount(0);
});

test("starting with nothing due shows that all is caught up", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    state: "REVIEW",
    reps: 3,
    lastReview: new Date(Date.now() - 3 * day),
    due: new Date(Date.now() + 5 * day),
  });

  await startStudying(page, "ckad-prep");

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
});

test("a card without category and topic shows only its front", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });

  await startStudying(page, "ckad-prep");

  await expect(flashcard(page)).toHaveText("What is a Pod?");
  await expect(flashcard(page).getByRole("term")).toHaveCount(0);
  await expect(page.getByText(/Topic|Category/)).toHaveCount(0);
});

test("clicking a revealed card hides the answer", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(page.getByText("The smallest deployable unit.")).toHaveCount(0);
  await flashcard(page).click();
  await expect(flashcard(page).getByText("The smallest deployable unit.", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("separator")).toBeVisible();

  await flashcard(page).click();

  await expect(flashcard(page).getByText("What is a Pod?", { exact: true })).toBeVisible();
  await expect(page.getByText("The smallest deployable unit.")).toHaveCount(0);
  await expect(flashcard(page).getByRole("separator")).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("renders front and back as Markdown", async ({ page }) => {
  await createSource({ id: "ckad-study", name: "CKAD Study", languageLevel: "A1" });
  await createCard({
    id: "ckad-pods-1",
    sourceId: "ckad-study",
    readiness: "READY",
    frontText: "What is a **Pod**?",
    backText: "A Pod is the smallest deployable unit.\n\n- holds containers\n- shares network",
    topic: "Pods",
    category: "Workloads",
  });

  await startStudying(page, "ckad-study");

  await expect(flashcard(page).getByText("What is a Pod?", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("strong")).toHaveText("Pod");
  await expect(flashcard(page).getByRole("term")).toHaveText(["Category", "Topic"]);
  await expect(flashcard(page).getByRole("definition")).toHaveText(["Workloads", "Pods"]);
  await expect(page.getByText("holds containers")).toHaveCount(0);
  await expect(flashcard(page).getByRole("textbox")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByText("A Pod is the smallest deployable unit.", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("list").getByRole("listitem")).toHaveText([
    "holds containers",
    "shares network",
  ]);
});

test("highlights code blocks", async ({ page }) => {
  await createSource({ id: "ckad-code", name: "CKAD Code", languageLevel: "A1" });
  await createCard({
    id: "ckad-code-1",
    sourceId: "ckad-code",
    readiness: "READY",
    frontText: "How do you read a pod name in TypeScript?",
    backText: "Like this:\n\n```typescript\nconst podName: string = pod.metadata.name;\n```",
    topic: "Pods",
  });
  await startStudying(page, "ckad-code");
  await expect(flashcard(page).getByText("How do you read a pod name in TypeScript?", { exact: true })).toBeVisible();

  await flashcard(page).click();

  const code = flashcard(page).getByRole("code").filter({ hasText: "pod.metadata.name" });
  await expect(code).toBeVisible();
  await expect(code).toHaveClass(/language-typescript/);
  await expect(code.getByText("const", { exact: true })).toHaveClass(/hljs-keyword/);
});

/** The card `id` as the product remembers it; fails when there is none. */
async function storedCard(id: string): Promise<StoredCard> {
  const card = await getCard(id);
  if (!card) throw new Error(`No card ${id}`);
  return card;
}

/**
 * Reveals the shown card, whose front is `frontText`, grades it with `button`
 * and waits until the grading is saved. Returns the moments just before and
 * just after the press, between which the card was graded.
 */
async function grade(
  page: Page,
  frontText: string,
  button: (page: Page) => Locator,
): Promise<{ before: number; after: number }> {
  await expect(flashcard(page)).toContainText(frontText);
  await flashcard(page).click();
  // The server's clock is stored to the microsecond, the browser's to the millisecond.
  const before = Date.now() - 1;
  await button(page).click();
  // The buttons stay until the grading is saved and the next card is asked for.
  await expect(gradingButtons(page)).toHaveCount(0);
  return { before, after: Date.now() + 1 };
}

/** Checks that the card was last graded between `before` and `after`. */
function expectGradedBetween(card: StoredCard, { before, after }: { before: number; after: number }): void {
  expect(card.lastReview?.getTime()).toBeGreaterThanOrEqual(before);
  expect(card.lastReview?.getTime()).toBeLessThanOrEqual(after);
}

/** Milliseconds from the card's last grading to when it is due. */
const dueAfterGrading = (card: StoredCard) => card.due.getTime() - (card.lastReview?.getTime() ?? Number.NaN);

test("grading buttons appear only after reveal", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-grade",
    frontText: "What does kubectl apply do?",
    backText: "Creates or updates resources from a file.",
    state: "LEARNING",
    reps: 1,
    lastReview: new Date(Date.now() - 10 * minute),
  });

  await startStudying(page, "ckad-prep");

  await expect(flashcard(page)).toContainText("What does kubectl apply do?");
  await expect(incorrectButton(page)).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);

  await flashcard(page).click();

  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  await expect(flashcard(page).getByText("Creates or updates resources from a file.", { exact: true })).toBeVisible();
});

test("Incorrect grades the card and shows the next one", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-repeat", frontText: "What does a ReplicaSet do?", due: new Date(Date.now() - 120 * minute) });
  await createCkadCard({ id: "ckad-next", frontText: "What is a Namespace?", due: new Date(Date.now() - 60 * minute) });
  await startStudying(page, "ckad-prep");

  await grade(page, "What does a ReplicaSet do?", incorrectButton);

  await expect(flashcard(page)).toContainText("What is a Namespace?");
  await expect(flashcard(page).getByRole("separator")).toHaveCount(0);
  await expect(page.getByText("What does a ReplicaSet do?")).toHaveCount(0);
  await expect(incorrectButton(page)).toHaveCount(0);
  expect((await getReviewLogs("ckad-repeat")).map(({ rating }) => rating)).toEqual([1]);
});

test("Correct grades the card and shows the next one", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-good", frontText: "What is a Pod?", due: new Date(Date.now() - 120 * minute) });
  await createCkadCard({ id: "ckad-third", frontText: "What is a ConfigMap?", due: new Date(Date.now() - 60 * minute) });
  await startStudying(page, "ckad-prep");

  await grade(page, "What is a Pod?", correctButton);

  await expect(flashcard(page)).toContainText("What is a ConfigMap?");
  await expect(page.getByText("What is a Pod?")).toHaveCount(0);
  expect((await getReviewLogs("ckad-good")).map(({ rating }) => rating)).toEqual([3]);
});

test("grading updates the card's schedule", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-db", frontText: "Where does etcd keep cluster state?" });
  await startStudying(page, "ckad-prep");

  await grade(page, "Where does etcd keep cluster state?", correctButton);

  const card = await storedCard("ckad-db");
  expect(card.state).toBe("LEARNING");
  expect(card.reps).toBe(1);
  expect(card.stability).toBeGreaterThan(0);
  expect(card.difficulty).toBeGreaterThan(0);
});

test("a failed grading keeps the card revealed", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?", backText: "The smallest deployable unit." });
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/sessions/*/grades", async (route) => {
    await answering;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await flashcard(page).click();

  await correctButton(page).click();

  await expect(incorrectButton(page)).toBeDisabled();
  await expect(correctButton(page)).toBeDisabled();
  answer();
  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(flashcard(page).getByText("What is a Pod?", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("The smallest deployable unit.", { exact: true })).toBeVisible();
  await expect(incorrectButton(page)).toBeEnabled();
  await expect(correctButton(page)).toBeEnabled();
  const card = await storedCard("ckad-pod");
  expect(card.state).toBe("NEW");
  expect(card.reps).toBe(0);
  expect(await getReviewLogs("ckad-pod")).toEqual([]);
});

test("a review card keeps its progress", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 3 * day),
  });
  await startStudying(page, "ckad-prep");

  await grade(page, "What is a Pod?", correctButton);

  const card = await storedCard("ckad-pod");
  expect(card.reps).toBe(4);
  expect(card.stability).toBeGreaterThan(10);
  expect(card.difficulty).toBeGreaterThanOrEqual(1);
  expect(card.difficulty).toBeLessThanOrEqual(10);
});

/** How a card's learning state changes with a grading: one test per row. */
const transitions: {
  title: string;
  id: string;
  given: { state: string; learningSteps: number; stability: number; difficulty: number; reps: number };
  button: typeof correctButton;
  rating: number;
  then: { state: string; reps: number; elapsedDays: number; lapses?: number; learningSteps?: number };
  /** Exactly this long after the grading, or else a whole number of days, at least one. */
  dueAfter?: number;
}[] = [
  {
    title: "new card graded Correct is learning for 10 minutes",
    id: "v6-new-correct",
    given: { state: "NEW", learningSteps: 0, stability: 0, difficulty: 0, reps: 0 },
    button: correctButton,
    rating: 3,
    then: { state: "LEARNING", reps: 1, elapsedDays: 0 },
    dueAfter: 10 * minute,
  },
  {
    title: "new card graded Incorrect is learning for 1 minute",
    id: "v6-new-incorrect",
    given: { state: "NEW", learningSteps: 0, stability: 0, difficulty: 0, reps: 0 },
    button: incorrectButton,
    rating: 1,
    then: { state: "LEARNING", reps: 1, elapsedDays: 0 },
    dueAfter: minute,
  },
  {
    title: "learning card graded Correct after its last step goes to review",
    id: "v6-learning-correct",
    given: { state: "LEARNING", learningSteps: 1, stability: 10, difficulty: 5, reps: 3 },
    button: correctButton,
    rating: 3,
    then: { state: "REVIEW", reps: 4, elapsedDays: 3 },
  },
  {
    title: "learning card graded Incorrect stays learning",
    id: "v6-learning-incorrect",
    given: { state: "LEARNING", learningSteps: 1, stability: 10, difficulty: 5, reps: 3 },
    button: incorrectButton,
    rating: 1,
    then: { state: "LEARNING", reps: 4, elapsedDays: 3, learningSteps: 0 },
    dueAfter: minute,
  },
  {
    title: "review card graded Correct stays in review",
    id: "v6-review-correct",
    given: { state: "REVIEW", learningSteps: 0, stability: 10, difficulty: 5, reps: 3 },
    button: correctButton,
    rating: 3,
    then: { state: "REVIEW", reps: 4, elapsedDays: 3, lapses: 0 },
  },
  {
    title: "review card graded Incorrect is relearning for 10 minutes",
    id: "v6-review-incorrect",
    given: { state: "REVIEW", learningSteps: 0, stability: 10, difficulty: 5, reps: 3 },
    button: incorrectButton,
    rating: 1,
    then: { state: "RELEARNING", reps: 4, elapsedDays: 3, lapses: 1 },
    dueAfter: 10 * minute,
  },
  {
    title: "relearning card graded Correct returns to review",
    id: "v6-relearning-correct",
    given: { state: "RELEARNING", learningSteps: 0, stability: 10, difficulty: 5, reps: 3 },
    button: correctButton,
    rating: 3,
    then: { state: "REVIEW", reps: 4, elapsedDays: 3 },
  },
  {
    title: "relearning card graded Incorrect stays relearning",
    id: "v6-relearning-incorrect",
    given: { state: "RELEARNING", learningSteps: 0, stability: 10, difficulty: 5, reps: 3 },
    button: incorrectButton,
    rating: 1,
    then: { state: "RELEARNING", reps: 4, elapsedDays: 3 },
    dueAfter: 10 * minute,
  },
];

for (const { title, id, given, button, rating, then, dueAfter } of transitions) {
  test(title, async ({ page }) => {
    await createSource(ckadPrep);
    await createCkadCard({
      id,
      frontText: "What is a Pod?",
      ...given,
      lapses: 0,
      lastReview: new Date(Date.now() - 3 * day),
      elapsedDays: 99,
      scheduledDays: 2,
    });
    await startStudying(page, "ckad-prep");

    const graded = await grade(page, "What is a Pod?", button);

    const card = await storedCard(id);
    expect(card).toMatchObject(then);
    expectGradedBetween(card, graded);
    if (dueAfter === undefined) {
      expect(dueAfterGrading(card) % day).toBe(0);
      expect(dueAfterGrading(card)).toBeGreaterThanOrEqual(day);
    } else {
      expect(dueAfterGrading(card)).toBe(dueAfter);
    }
    expect((await getReviewLogs(id)).map(({ rating }) => rating)).toEqual([rating]);
  });
}

test("learning and relearning steps set the next due moment", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-new", frontText: "What is a Pod?", due: new Date(Date.now() - 60 * minute) });
  await createCkadCard({
    id: "ckad-lapse",
    frontText: "What is a Service?",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 3 * day),
    due: new Date(Date.now() - 30 * minute),
  });
  await startStudying(page, "ckad-prep");

  // With a new-card limit, the review card comes before the new one.
  await grade(page, "What is a Service?", incorrectButton);
  await grade(page, "What is a Pod?", incorrectButton);

  expect(dueAfterGrading(await storedCard("ckad-new"))).toBe(minute);
  expect(dueAfterGrading(await storedCard("ckad-lapse"))).toBe(10 * minute);
});

test("a graded review card is due whole days later", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 3 * day),
  });
  await startStudying(page, "ckad-prep");

  await grade(page, "What is a Pod?", correctButton);

  const card = await storedCard("ckad-pod");
  const days = dueAfterGrading(card) / day;
  expect(Number.isInteger(days)).toBe(true);
  expect(days).toBeGreaterThanOrEqual(1);
  expect(days).toBeLessThanOrEqual(36_500);
  expect(card.scheduledDays).toBe(days);
});

test("elapsed days come from the last grading and a lapse is counted", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lapses: 2,
    lastReview: new Date(Date.now() - 3 * day),
    elapsedDays: 99,
  });
  await startStudying(page, "ckad-prep");

  const graded = await grade(page, "What is a Pod?", incorrectButton);

  const card = await storedCard("ckad-pod");
  expect(card).toMatchObject({ elapsedDays: 3, reps: 4, lapses: 3 });
  expectGradedBetween(card, graded);
});

test("grading creates a record of the grading", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-log", frontText: "What does kubectl logs show?" });
  await startStudying(page, "ckad-prep");

  await grade(page, "What does kubectl logs show?", correctButton);

  const card = await storedCard("ckad-log");
  const logs = await getReviewLogs("ckad-log");
  expect(logs).toHaveLength(1);
  const [log] = logs;
  expect(log).toMatchObject({
    rating: 3,
    state: "LEARNING",
    review: card.lastReview,
    due: card.due,
    elapsedDays: 0,
    scheduledDays: 0,
    learningSteps: 1,
    learningPartnerId: null,
  });
  // The card keeps them single precision, the record double.
  expect(log.stability).toBeCloseTo(card.stability, 4);
  expect(log.difficulty).toBeCloseTo(card.difficulty, 4);
  expect(log.stability).toBeGreaterThan(0);
  expect(log.difficulty).toBeGreaterThan(0);
});

test("remembers how long the learner took to reveal", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });
  // The browser's clock stands still while its timers keep running, so the
  // only time that passes on it is the 4 seconds the learner takes.
  const shown = Date.now();
  await page.clock.setFixedTime(shown);
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");

  await page.clock.setFixedTime(shown + 4000);
  await flashcard(page).click();
  await correctButton(page).click();
  await expect(gradingButtons(page)).toHaveCount(0);

  const logs = await getReviewLogs("ckad-pod");
  expect(logs).toHaveLength(1);
  expect(logs[0].reviewDuration).toBe(4000);
});

test("a learning card returns until it is learned", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-last", frontText: "What is the last step?", backText: "Graduating to review." });
  await startStudying(page, "ckad-prep");

  await grade(page, "What is the last step?", correctButton);

  await expect(flashcard(page)).toContainText("What is the last step?");
  await expect(page.getByText("Graduating to review.")).toHaveCount(0);
  expect((await storedCard("ckad-last")).state).toBe("LEARNING");

  await grade(page, "What is the last step?", correctButton);

  expect((await storedCard("ckad-last")).state).toBe("REVIEW");
  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
});

test("grading the last card shows that all is caught up", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-final", frontText: "What is the final card?" });
  await startStudying(page, "ckad-prep");

  await grade(page, "What is the final card?", correctButton);
  await grade(page, "What is the final card?", correctButton);

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(page.getByText("No cards are due for review right now.", { exact: true })).toBeVisible();
  await expect(page.getByText("Great job keeping up with your studies! 🎉", { exact: true })).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("offers to continue today's session after a reload", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "bleiben-maradni", frontText: "maradni", backText: "bleiben" });
  await page.goto("/sources/goethe-a1/study");
  const studyAddress = page.url();

  await startButton(page).click();

  await expect(flashcard(page)).toContainText("maradni");
  expect(page.url()).toBe(studyAddress);

  await page.reload();

  await expect(welcomeBack(page)).toBeVisible();
  await expect(page.getByText("You have an ongoing study session from today.", { exact: true })).toBeVisible();
  await expect(continueButton(page)).toBeVisible();
  await expect(startButton(page)).toHaveCount(0);

  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("maradni");
  expect(page.url()).toBe(studyAddress);
});

test("sessions of different sources are independent", async ({ page }) => {
  await createSource(goetheA1);
  await createSource(ckadPrep);
  await createGoetheCard({ id: "bleiben-maradni", frontText: "maradni", backText: "bleiben" });
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("maradni");

  await page.goto("/sources/ckad-prep/study");

  await expect(readyToStudy(page)).toBeVisible();
  await expect(startButton(page)).toBeVisible();
  await expect(welcomeBack(page)).toHaveCount(0);
});

test("a card made ready after the start does not join the session", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });
  await createCkadCard({
    id: "ckad-draft",
    readiness: "DRAFT",
    frontText: "What is a Deployment?",
    due: new Date(Date.now() - day),
  });
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");

  await setReadiness("ckad-draft", "READY");
  await grade(page, "What is a Pod?", correctButton);
  await grade(page, "What is a Pod?", correctButton);

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(page.getByText("What is a Deployment?")).toHaveCount(0);
  expect(await getReviewLogs("ckad-draft")).toEqual([]);
});

test("a session of an earlier day is not continued", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "bleiben-maradni",
    frontText: "maradni",
    backText: "bleiben",
    due: new Date(Date.now() - 2 * day),
  });
  await createStudySession({
    id: "0b6c5a8e-2f4d-4c1a-9e3b-7d8f6a5c4b3e",
    sourceId: "goethe-a1",
    createdAt: new Date(Date.now() - day),
    cardIds: ["bleiben-maradni"],
  });

  await page.goto("/sources/goethe-a1/study");

  await expect(readyToStudy(page)).toBeVisible();
  await expect(startButton(page)).toBeVisible();
  await expect(welcomeBack(page)).toHaveCount(0);
  await expect(continueButton(page)).toHaveCount(0);

  await startButton(page).click();

  await expect(flashcard(page)).toContainText("maradni");
});

test("the most recently graded card moves to the back", async ({ page }) => {
  await createSource(goetheA1);
  const learning = { state: "LEARNING", learningSteps: 1, stability: 0.4, difficulty: 5, reps: 1 };
  for (const [id, frontText, backText, daysAgo] of [
    ["erste-elso2", "első", "erste", 3],
    ["zweite-masodik3", "második", "zweite", 2],
    ["dritte-harmadik2", "harmadik", "dritte", 1],
  ] as const) {
    const moment = new Date(Date.now() - daysAgo * day);
    await createGoetheCard({ id, frontText, backText, ...learning, due: moment, lastReview: moment });
  }

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("első");
  await grade(page, "első", incorrectButton);
  await expect(flashcard(page)).toContainText("második");
  await grade(page, "második", incorrectButton);
  await expect(flashcard(page)).toContainText("harmadik");
  await grade(page, "harmadik", incorrectButton);
  await expect(flashcard(page)).toContainText("első");
});

test("a card graded Incorrect comes back after the other due cards", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "wiederkommen-visszajonni",
    frontText: "visszajönni",
    backText: "wiederkommen",
    due: localTime(-1, 8),
  });
  await createGoetheCard({ id: "warten-varni", frontText: "várni", backText: "warten", due: localTime(-1, 9) });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("visszajönni");
  await grade(page, "visszajönni", incorrectButton);
  await expect(flashcard(page)).toContainText("várni");
  await grade(page, "várni", correctButton);
  await expect(flashcard(page)).toContainText("visszajönni");
});

test("a session holds at most the source's card limit", async ({ page }) => {
  await createSource({
    id: "limited-source",
    name: "Limited Source",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    cardLimit: 3,
    newCardLimit: 50,
  });
  for (const daysAgo of [1, 2, 3, 4, 5]) {
    await createVocabularyCard({
      id: `wort${daysAgo}`,
      sourceId: "limited-source",
      word: `wort${daysAgo}`,
      hungarian: `szó${daysAgo}`,
      due: new Date(Date.now() - daysAgo * day),
    });
  }

  await startStudying(page, "limited-source");

  await expect(flashcard(page)).toContainText("szó5");
  expect(await todaySessionCards("limited-source")).toEqual(["wort5", "wort4", "wort3"]);
  await page.goto("/");
  await expect(count(page, "Limited Source", "New")).toHaveText("3");
});

test("a session holds at most the source's new-card limit of new cards", async ({ page }) => {
  await createSource({
    id: "new-limited-source",
    name: "New Limited Source",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    cardLimit: 50,
    newCardLimit: 2,
  });
  const reviewed = { state: "REVIEW", reps: 3, stability: 10, difficulty: 5 };
  for (const [id, hungarian, daysAgo, schedule] of [
    ["neuwort1", "újszó1", 1, {}],
    ["neuwort2", "újszó2", 2, {}],
    ["neuwort3", "újszó3", 3, {}],
    ["altwort1", "régiszó1", 1, reviewed],
    ["altwort2", "régiszó2", 2, reviewed],
  ] as const) {
    await createVocabularyCard({
      id,
      sourceId: "new-limited-source",
      word: id,
      hungarian,
      due: new Date(Date.now() - daysAgo * day),
      ...schedule,
    });
  }

  await startStudying(page, "new-limited-source");

  await expect(flashcard(page)).toContainText("régiszó2");
  const session = await todaySessionCards("new-limited-source");
  expect(session).toEqual(["altwort2", "altwort1", "neuwort3", "neuwort2"]);
  expect(session).not.toContain("neuwort1");
  await page.goto("/");
  await expect(count(page, "New Limited Source", "New")).toHaveText("2");
  await expect(count(page, "New Limited Source", "Review")).toHaveText("2");
});

test("the card limit is applied before the new-card limit", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 3, newCardLimit: 1 });
  const reviewed = {
    state: "REVIEW",
    reps: 3,
    stability: 10,
    difficulty: 5,
    lastReview: new Date(Date.now() - 3 * day),
  };
  await createGoetheCard({ id: "erst-elso", frontText: "első", backText: "erst", due: new Date(Date.now() - 3 * day) });
  await createGoetheCard({
    id: "zweit-masodik",
    frontText: "második",
    backText: "zweit",
    due: new Date(Date.now() - 2 * day),
  });
  await createGoetheCard({
    id: "dritt-harmadik",
    frontText: "harmadik",
    backText: "dritt",
    due: localTime(-1, 8),
    ...reviewed,
  });
  await createGoetheCard({
    id: "viert-negyedik",
    frontText: "negyedik",
    backText: "viert",
    due: localTime(-1, 9),
    ...reviewed,
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("harmadik");
  await grade(page, "harmadik", correctButton);
  await expect(flashcard(page)).toContainText("első");
  await grade(page, "első", correctButton);
  await expect(flashcard(page)).toContainText("első");
  await expect(page.getByText("második")).toHaveCount(0);
  await expect(page.getByText("negyedik")).toHaveCount(0);
  expect(await todaySessionCards("goethe-a1")).toEqual(["dritt-harmadik", "erst-elso"]);
  expect(await getReviewLogs("zweit-masodik")).toEqual([]);
  expect(await getReviewLogs("viert-negyedik")).toEqual([]);
});

test("cards that are not new come before new cards", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 50 });
  await createGoetheCard({ id: "neu-uj", frontText: "új", backText: "neu", due: new Date(Date.now() - 3 * day) });
  await createGoetheCard({
    id: "alt-regi",
    frontText: "régi",
    backText: "alt",
    state: "REVIEW",
    reps: 3,
    stability: 10,
    difficulty: 5,
    lastReview: new Date(Date.now() - 4 * day),
    due: new Date(Date.now() - day),
  });
  await createGoetheCard({
    id: "lern-tanul",
    frontText: "tanul",
    backText: "lernen",
    state: "LEARNING",
    learningSteps: 1,
    reps: 1,
    stability: 0.4,
    difficulty: 5,
    lastReview: new Date(Date.now() - 2 * day),
    due: new Date(Date.now() - 2 * day),
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("tanul");
  await grade(page, "tanul", correctButton);
  await expect(flashcard(page)).toContainText("régi");
  await grade(page, "régi", correctButton);
  await expect(flashcard(page)).toContainText("új");
});

test("a source without limits studies every due card in due order", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: null, newCardLimit: null });
  // More new cards than a source's default limits allow, and a review card due last.
  const ids = Array.from({ length: 55 }, (_, index) => `karte-${String(index + 1).padStart(2, "0")}`);
  for (const [index, id] of ids.entries()) {
    const due = new Date(Date.now() - (ids.length - index) * minute);
    const isLast = index === ids.length - 1;
    await createGoetheCard({
      id,
      frontText: id,
      backText: id,
      due,
      ...(isLast ? { state: "REVIEW", reps: 3, stability: 10, difficulty: 5 } : {}),
    });
  }

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toHaveText("karte-01");
  expect(await todaySessionCards("goethe-a1")).toEqual(ids);
});

test("changing the limits does not change today's started session", async ({ page }) => {
  await createSource({ ...goetheA1, cardLimit: 50, newCardLimit: 50 });
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins", due: localTime(-1, 8) });
  await createGoetheCard({ id: "zwei-ketto", frontText: "kettő", backText: "zwei", due: localTime(-1, 9) });
  await createGoetheCard({ id: "drei-harom", frontText: "három", backText: "drei", due: localTime(-1, 10) });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("egy");

  await page.goto("/sources");
  await page
    .getByRole("table", { name: "Sources", exact: true })
    .getByRole("button", { name: "Actions for Goethe A1", exact: true })
    .click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await editDialog.getByRole("spinbutton", { name: "Card Limit", exact: true }).fill("1");
  await editDialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(editDialog).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.cardLimit).toBe(1);
  await page.goto("/");

  await expect(count(page, "Goethe A1", "New")).toHaveText("3");

  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("egy");
  await grade(page, "egy", correctButton);
  await expect(flashcard(page)).toContainText("kettő");
  await grade(page, "kettő", correctButton);
  await expect(flashcard(page)).toContainText("három");
});

test("continuing resumes the session where it was left", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "wiederkommen-visszajonni",
    frontText: "visszajönni",
    backText: "wiederkommen",
    due: localTime(-1, 8),
  });
  await createGoetheCard({ id: "warten-varni", frontText: "várni", backText: "warten", due: localTime(-1, 9) });
  await page.goto("/sources/goethe-a1/study");
  const started = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().endsWith("/api/study/sessions"),
  );
  await startButton(page).click();
  const { id: sessionId } = (await (await started).json()) as { id: string };
  await grade(page, "visszajönni", incorrectButton);
  await expect(flashcard(page)).toContainText("várni");

  await page.reload();
  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("várni");
  await expect(flashcard(page).getByText("warten")).toHaveCount(0);
  await expect(flashcard(page).getByRole("separator")).toHaveCount(0);
  await expect(page.getByText("visszajönni")).toHaveCount(0);
  expect(await getStudySessionCards(sessionId)).toEqual(["warten-varni", "wiederkommen-visszajonni"]);
});

test.describe("at 10:00 in the learner's time zone", () => {
  const { timezoneId: tenOClockZone, utcOffsetHours: tenOClockOffset } = timeZoneWhereItIs(10);
  test.use({ timezoneId: tenOClockZone });

  test("includes cards due later today but not tomorrow", async ({ page }) => {
    await createSource(goetheA1);
    await createGoetheCard({
      id: "jetzt-most",
      frontText: "most",
      backText: "jetzt",
      due: localTime(-1, 10, 0, tenOClockOffset),
    });
    await createGoetheCard({
      id: "spater-kesobb",
      frontText: "később",
      backText: "später",
      due: localTime(0, 23, 59, tenOClockOffset),
    });
    await createGoetheCard({
      id: "morgen-holnap",
      frontText: "holnap",
      backText: "morgen",
      due: localTime(1, 10, 0, tenOClockOffset),
    });

    await startStudying(page, "goethe-a1");

    await expect(flashcard(page)).toContainText("most");
    await grade(page, "most", correctButton);
    await expect(flashcard(page)).toContainText("később");
    await grade(page, "később", correctButton);
    await expect(flashcard(page)).toContainText("most");
    await grade(page, "most", correctButton);
    await expect(flashcard(page)).toContainText("később");
    await grade(page, "később", correctButton);
    await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
    await expect(page.getByText("holnap")).toHaveCount(0);
    expect(await getReviewLogs("morgen-holnap")).toEqual([]);
  });
});

test("a card that stopped being ready is passed over", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?", due: new Date(Date.now() - 2 * hour) });
  await createCkadCard({ id: "ckad-service", frontText: "What is a Service?", due: new Date(Date.now() - hour) });
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");

  await setReadiness("ckad-service", "DRAFT");
  await grade(page, "What is a Pod?", correctButton);

  await expect(flashcard(page)).toContainText("What is a Pod?");
  await expect(flashcard(page).getByRole("separator")).toHaveCount(0);
  await expect(page.getByText("What is a Service?")).toHaveCount(0);
  expect(await getReviewLogs("ckad-service")).toEqual([]);
});

test("does not study cards waiting in review", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "verstehen-erteni",
    frontText: "érteni",
    backText: "verstehen",
    due: localTime(-1, 10),
  });
  await setReadiness("verstehen-erteni", "IN_REVIEW");
  await createGoetheCard({
    id: "lernen-tanulni",
    frontText: "tanulni",
    backText: "lernen",
    due: localTime(-1, 10),
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 3 * day),
  });
  await page.goto("/sources/goethe-a1/study");
  const started = page.waitForResponse(
    (response) => response.request().method() === "POST" && response.url().endsWith("/api/study/sessions"),
  );

  await startButton(page).click();
  const { id: sessionId } = (await (await started).json()) as { id: string };

  await expect(flashcard(page)).toContainText("tanulni");
  await expect(page.getByText("érteni")).toHaveCount(0);

  await grade(page, "tanulni", correctButton);

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(page.getByText("érteni")).toHaveCount(0);
  // Never shown: the session never held it, so it was never offered.
  expect(await getStudySessionCards(sessionId)).toEqual(["lernen-tanulni"]);
  expect(await getReviewLogs("verstehen-erteni")).toEqual([]);
});

const cardActions = (page: Page) => page.getByRole("button", { name: "Card actions", exact: true });
const skipCard = (page: Page) => page.getByRole("menuitem", { name: "Skip Card", exact: true });

/** Reveals the shown card, whose front is `frontText`, and skips it from "Card actions". */
async function skip(page: Page, frontText: string): Promise<void> {
  await expect(flashcard(page)).toContainText(frontText);
  await flashcard(page).click();
  await cardActions(page).click();
  await skipCard(page).click();
  // The menu stays until the skip is saved and the next card is asked for.
  await expect(cardActions(page)).toHaveCount(0);
}

test("skipping moves the card to the back without grading it", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "uberspringen-atugrani",
    frontText: "átugrani",
    backText: "überspringen",
    due: new Date(Date.now() - 2 * hour),
  });
  await createGoetheCard({
    id: "warten-varni2",
    frontText: "várni",
    backText: "warten",
    due: new Date(Date.now() - hour),
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("átugrani");
  await skip(page, "átugrani");

  await expect(flashcard(page)).toContainText("várni");
  await expect(page.getByText("átugrani")).toHaveCount(0);
  expect(await getReviewLogs("uberspringen-atugrani")).toEqual([]);
  expect(await storedCard("uberspringen-atugrani")).toMatchObject({ state: "NEW", reps: 0, lapses: 0 });

  await grade(page, "várni", correctButton);

  await expect(flashcard(page)).toContainText("átugrani");
});

test("card actions are offered only after reveal", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "uberspringen-atugrani", frontText: "átugrani", backText: "überspringen" });
  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("átugrani");
  await expect(cardActions(page)).toHaveCount(0);

  await flashcard(page).click();

  await expect(cardActions(page)).toBeVisible();
  await cardActions(page).click();
  await expect(skipCard(page)).toBeVisible();
});

test("skipping the only card shows it again", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "uberspringen-atugrani", frontText: "átugrani", backText: "überspringen" });
  await startStudying(page, "goethe-a1");

  await skip(page, "átugrani");

  await expect(flashcard(page)).toContainText("átugrani");
  await expect(flashcard(page).getByText("überspringen")).toHaveCount(0);
  await expect(flashcard(page).getByRole("separator")).toHaveCount(0);
  expect(await getReviewLogs("uberspringen-atugrani")).toEqual([]);
});

/** Opens a study session of Goethe A1 showing the card "piros" with its answer hidden. */
async function studyPiros(page: Page): Promise<void> {
  await createSource(goetheA1);
  await createGoetheCard({ id: "piros-rot", frontText: "piros", backText: "rot" });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("piros");
  await expect(correctButton(page)).toHaveCount(0);
}

test("Enter reveals and hides the answer", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "keyboard-reveal-test",
    frontText: "billentyűzet",
    backText: "Tastatur",
    state: "LEARNING",
    learningSteps: 1,
    stability: 0.4,
    difficulty: 5,
    reps: 1,
    lastReview: new Date(Date.now() - 10 * minute),
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("billentyűzet");
  await expect(correctButton(page)).toHaveCount(0);

  await page.keyboard.press("Enter");

  await expect(flashcard(page).getByText("Tastatur", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();

  await page.keyboard.press("Enter");

  await expect(flashcard(page).getByText("billentyűzet", { exact: true })).toBeVisible();
  await expect(page.getByText("Tastatur")).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);
});

test("h and l turn the card over", async ({ page }) => {
  await studyPiros(page);

  await page.keyboard.press("h");
  await expect(correctButton(page)).toBeVisible();
  await page.keyboard.press("h");
  await expect(correctButton(page)).toHaveCount(0);
  await page.keyboard.press("l");
  await expect(correctButton(page)).toBeVisible();
  await page.keyboard.press("l");
  await expect(correctButton(page)).toHaveCount(0);
});

test("upper-case letters turn the card over", async ({ page }) => {
  await studyPiros(page);

  await page.keyboard.press("Shift+H");

  await expect(flashcard(page).getByText("rot", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("a key reveal counts for the time to reveal", async ({ page }) => {
  await createSource(ckadPrep);
  await createCkadCard({ id: "ckad-pod", frontText: "What is a Pod?" });
  const shown = Date.now();
  await page.clock.setFixedTime(shown);
  await startStudying(page, "ckad-prep");
  await expect(flashcard(page)).toContainText("What is a Pod?");

  await page.clock.setFixedTime(shown + 4000);
  await page.keyboard.press("Enter");
  await correctButton(page).click();
  await expect(gradingButtons(page)).toHaveCount(0);

  const logs = await getReviewLogs("ckad-pod");
  expect(logs).toHaveLength(1);
  expect(logs[0].reviewDuration).toBe(4000);
});

test("Enter on a focused button does not turn the card over", async ({ page }) => {
  await studyPiros(page);
  await flashcard(page).click();
  await cardActions(page).focus();

  await page.keyboard.press("Enter");

  await expect(skipCard(page)).toBeVisible();
  await expect(flashcard(page).getByText("rot", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("holding Enter turns the card over only once", async ({ page }) => {
  await studyPiros(page);

  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  await page.keyboard.up("Enter");

  await expect(flashcard(page).getByText("rot", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

/** Adds piros (due four hours ago) and zöld (due two hours ago) to Goethe A1, both new. */
async function createLetterKeyCards(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "letter-keys-wrong",
    frontText: "piros",
    backText: "rot",
    due: new Date(Date.now() - 4 * hour),
    ...card,
  });
  await createGoetheCard({
    id: "letter-keys-correct",
    frontText: "zöld",
    backText: "grün",
    due: new Date(Date.now() - 2 * hour),
    ...card,
  });
}

/** Opens a study session of the letter key cards showing "piros" with its answer revealed. */
async function studyRevealedPiros(page: Page): Promise<void> {
  await createLetterKeyCards();
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("piros");
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
}

test("j and k grade a revealed card, also from a focused button", async ({ page }) => {
  await createLetterKeyCards({
    state: "LEARNING",
    learningSteps: 1,
    stability: 0.4,
    difficulty: 5,
    reps: 1,
    lastReview: new Date(Date.now() - day),
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("piros");

  await page.keyboard.press("j");
  await page.keyboard.press("k");
  await page.keyboard.press("Control+h");

  await expect(flashcard(page)).toContainText("piros");
  await expect(correctButton(page)).toHaveCount(0);
  expect(await getReviewLogs("letter-keys-wrong")).toEqual([]);
  expect(await getReviewLogs("letter-keys-correct")).toEqual([]);

  await page.keyboard.press("h");
  await expect(correctButton(page)).toBeVisible();
  await page.keyboard.press("h");
  await expect(correctButton(page)).toHaveCount(0);
  await page.keyboard.press("l");
  await expect(correctButton(page)).toBeVisible();
  await page.keyboard.press("l");
  await expect(correctButton(page)).toHaveCount(0);

  await page.keyboard.press("h");
  await expect(correctButton(page)).toBeVisible();
  await correctButton(page).focus();
  await page.keyboard.press("j");

  await expect(flashcard(page)).toContainText("zöld");

  await page.keyboard.press("l");
  await expect(correctButton(page)).toBeVisible();
  await page.keyboard.press("k");

  await expect.poll(async () => (await getReviewLogs("letter-keys-correct")).map(({ rating }) => rating)).toEqual([3]);
  expect((await getReviewLogs("letter-keys-wrong")).map(({ rating }) => rating)).toEqual([1]);
});

test("study keys with Ctrl, Alt or Command do nothing", async ({ page }) => {
  await studyPiros(page);

  await page.keyboard.press("Control+h");
  await page.keyboard.press("Alt+l");
  await page.keyboard.press("Meta+Enter");

  await expect(flashcard(page)).toContainText("piros");
  await expect(page.getByText("rot")).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);

  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
  await page.keyboard.press("Control+k");

  await expect(flashcard(page).getByText("piros", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("rot", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  expect(await getReviewLogs("piros-rot")).toEqual([]);
});

test("typing in a text field does not turn or grade the card", async ({ page }) => {
  await studyPiros(page);
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();
  // The study page has no text field of its own.
  await page.evaluate(() => {
    const notes = document.createElement("input");
    notes.setAttribute("aria-label", "Notes");
    document.querySelector("main")?.append(notes);
  });
  const notes = page.getByRole("textbox", { name: "Notes", exact: true });
  await notes.focus();

  await notes.pressSequentially("hjkl");
  await notes.press("Enter");

  await expect(notes).toHaveValue("hjkl");
  await expect(flashcard(page).getByText("piros", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("rot", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  expect(await getReviewLogs("piros-rot")).toEqual([]);
});

test("holding a grading key grades only one card", async ({ page }) => {
  await studyRevealedPiros(page);

  await page.keyboard.down("k");
  await page.keyboard.down("k");
  await page.keyboard.down("k");
  await page.keyboard.up("k");

  await expect(flashcard(page)).toContainText("zöld");
  await expect(page.getByText("grün")).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);
  expect((await getReviewLogs("letter-keys-wrong")).map(({ rating }) => rating)).toEqual([3]);
  expect(await getReviewLogs("letter-keys-correct")).toEqual([]);
});

test("a second grading key while saving grades only once", async ({ page }) => {
  await studyRevealedPiros(page);
  let gradings = 0;
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/study/sessions/*/grades", async (route) => {
    gradings += 1;
    await answering;
    await route.fallback();
  });

  await page.keyboard.press("k");
  await expect.poll(() => gradings).toBe(1);
  await page.keyboard.press("j");
  answer();

  await expect(flashcard(page)).toContainText("zöld");
  await expect(page.getByText("grün")).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);
  expect(gradings).toBe(1);
  expect((await getReviewLogs("letter-keys-wrong")).map(({ rating }) => rating)).toEqual([3]);
  expect(await getReviewLogs("letter-keys-correct")).toEqual([]);
});

test("the Green key grades a revealed card Correct", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({
    id: "green-key-test-1",
    frontText: "távirányító",
    backText: "Fernbedienung",
    due: new Date(Date.now() - 2 * hour),
  });
  await createGoetheCard({
    id: "green-key-test-2",
    frontText: "televízió",
    backText: "Fernseher",
    due: new Date(Date.now() - hour),
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page)).toContainText("távirányító");

  await page.keyboard.press("Enter");
  await expect(correctButton(page)).toBeVisible();

  await pressRemoteKey(page, "Green");

  await expect(flashcard(page)).toContainText("televízió");
  await expect(correctButton(page)).toHaveCount(0);
  expect((await getReviewLogs("green-key-test-1")).map(({ rating }) => rating)).toEqual([3]);
});

test("the Red key grades Incorrect and the Green key Correct", async ({ page }) => {
  await createSource(goetheA1);
  const learning = {
    state: "LEARNING",
    learningSteps: 1,
    stability: 0.4,
    difficulty: 5,
    reps: 1,
    lastReview: new Date(Date.now() - 2 * day),
  };
  await createGoetheCard({
    id: "color-keys-card-1",
    frontText: "piros",
    backText: "rot",
    due: new Date(Date.now() - 4 * hour),
    ...learning,
  });
  await createGoetheCard({
    id: "color-keys-card-3",
    frontText: "zöld",
    backText: "grün",
    due: new Date(Date.now() - 2 * hour),
    ...learning,
  });

  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("piros");
  await flashcard(page).click();
  await expect(incorrectButton(page)).toBeVisible();
  await pressRemoteKey(page, "Red");

  await expect(flashcard(page)).toContainText("zöld");
  await expect(incorrectButton(page)).toHaveCount(0);

  await flashcard(page).click();
  await expect(incorrectButton(page)).toBeVisible();
  await pressRemoteKey(page, "Green");

  await expect.poll(async () => (await getReviewLogs("color-keys-card-3")).map(({ rating }) => rating)).toEqual([3]);
  expect((await getReviewLogs("color-keys-card-1")).map(({ rating }) => rating)).toEqual([1]);
});

test("coloured keys do not grade a hidden card", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "no-grade-unrevealed", frontText: "védelem", backText: "Schutz" });

  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("védelem");
  await expect(page.getByText("Schutz")).toHaveCount(0);
  await pressRemoteKey(page, "Green");
  await pressRemoteKey(page, "Red");

  await expect(flashcard(page)).toContainText("védelem");
  await expect(page.getByText("Schutz")).toHaveCount(0);
  await expect(correctButton(page)).toHaveCount(0);
  expect(await getReviewLogs("no-grade-unrevealed")).toEqual([]);
});

test("the Yellow and Blue keys do nothing", async ({ page }) => {
  await createSource(goetheA1);
  await createGoetheCard({ id: "no-grade-unrevealed", frontText: "védelem", backText: "Schutz" });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("védelem");
  await flashcard(page).click();
  await expect(correctButton(page)).toBeVisible();

  await pressRemoteKey(page, "Yellow");
  await pressRemoteKey(page, "Blue");

  await expect(flashcard(page).getByText("védelem", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("Schutz", { exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  expect(await getReviewLogs("no-grade-unrevealed")).toEqual([]);
});

test("study keys do nothing on the All caught up page", async ({ page }) => {
  await createSource(goetheA1);
  await startStudying(page, "goethe-a1");
  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();

  await page.keyboard.press("Enter");
  await page.keyboard.press("h");
  await page.keyboard.press("k");
  await pressRemoteKey(page, "Green");

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

/** A picture of an example: the stored picture's identifier, and whether the learner marked it as a favourite. */
type ExamplePicture = { id: string; favourite: boolean };

/** An example of a vocabulary card: its German sentence and Hungarian translation, and its pictures. */
type VocabularyExample = { german: string; hungarian?: string; chosen?: boolean; pictures?: ExamplePicture[] };

/** A word type as stored. */
type WordType = "VERB" | "ADJECTIVE" | "NOUN";

/** A grammatical gender as stored. */
type Gender = "MASCULINE" | "FEMININE" | "NEUTER";

/**
 * Adds a vocabulary card to `sourceId` (Goethe A1 by default), by default ready,
 * new and due now, with its content in the stored shape.
 */
async function createVocabularyCard({
  sourceId = "goethe-a1",
  word,
  hungarian,
  english,
  swissGerman,
  wordType,
  gender,
  forms,
  examples = [],
  ...card
}: {
  id: string;
  sourceId?: string;
  word: string;
  hungarian: string;
  english?: string;
  swissGerman?: string;
  wordType?: WordType;
  gender?: Gender;
  forms?: string[];
  examples?: VocabularyExample[];
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId,
    readiness: "READY",
    type: "VOCABULARY",
    data: {
      word,
      wordType,
      gender,
      forms,
      translation: { hu: hungarian, en: english, ch: swissGerman },
      examples: examples.map(({ german, hungarian, chosen, pictures }) => ({
        de: german,
        translation: hungarian === undefined ? {} : { hu: hungarian },
        isSelected: chosen,
        images: pictures?.map(({ id, favourite }) => ({ id, isFavorite: favourite })),
      })),
    },
    ...card,
  });
}

const abfahrenExamples: VocabularyExample[] = [
  { german: "Wir fahren um zwölf Uhr ab.", hungarian: "Tizenkét órakor indulunk." },
  { german: "Wann fährt der Zug ab?", hungarian: "Mikor indul a vonat?", chosen: true },
];

test("lists a vocabulary card's forms in their order", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    hungarian: "elindulni",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
  });
  await startStudying(page, "goethe-a1");

  await flashcard(page).getByRole("heading", { name: "elindulni", exact: true }).click();

  await expect(flashcard(page).getByText("fährt ab, fuhr ab, abgefahren", { exact: true })).toBeVisible();
});

test("hiding a vocabulary card's answer shows the Hungarian front again", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    hungarian: "elindulni, elhagyni",
    examples: abfahrenExamples,
  });
  await startStudying(page, "goethe-a1");
  await flashcard(page).click();
  await expect(flashcard(page).getByRole("heading", { name: "abfahren", exact: true })).toBeVisible();

  await flashcard(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "elindulni, elhagyni", exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("Mikor indul a vonat?", { exact: true })).toBeVisible();
  await expect(page.getByText("abfahren")).toHaveCount(0);
  await expect(page.getByText("Wann fährt der Zug ab?")).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("shows only the chosen example's sentences", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    hungarian: "elindulni",
    examples: abfahrenExamples,
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page).getByText("Mikor indul a vonat?", { exact: true })).toBeVisible();
  await expect(page.getByText("Tizenkét órakor indulunk.")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByText("Wann fährt der Zug ab?", { exact: true })).toBeVisible();
  await expect(page.getByText("Wir fahren um zwölf Uhr ab.")).toHaveCount(0);
});

test("a vocabulary card is graded and the next one shown", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "bleiben-maradni",
    word: "bleiben",
    hungarian: "maradni",
    due: new Date(Date.now() - 2 * hour),
  });
  await createVocabularyCard({
    id: "warten-varni",
    word: "warten",
    hungarian: "várni",
    due: new Date(Date.now() - hour),
  });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page).getByRole("heading", { name: "maradni", exact: true })).toBeVisible();

  await page.keyboard.press("Enter");
  await correctButton(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "várni", exact: true })).toBeVisible();
  await expect(page.getByText("warten")).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
  const logs = await getReviewLogs("bleiben-maradni");
  expect(logs).toHaveLength(1);
  expect(logs[0].rating).toBe(3);
  expect(await storedCard("bleiben-maradni")).toMatchObject({ state: "LEARNING", reps: 1 });
});

const goetheA1Vocabulary = { ...goetheA1, cardTypes: "VOCABULARY" };

/** Expects the flashcard's only label to be "Word type" reading `name`. */
async function expectWordType(page: Page, name: string): Promise<void> {
  await expect(flashcard(page).getByRole("term")).toHaveText(["Word type"]);
  await expect(flashcard(page).getByRole("definition")).toHaveText([name]);
}

test("labels a noun Főnév on both faces", async ({ page }) => {
  await createSource(goetheA1Vocabulary);
  await createVocabularyCard({
    id: "zeitung-ujsag",
    word: "die Zeitung",
    hungarian: "újság",
    wordType: "NOUN",
    gender: "FEMININE",
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page).getByRole("heading", { name: "újság", exact: true })).toBeVisible();
  await expectWordType(page, "Főnév");

  await flashcard(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "die Zeitung", exact: true })).toBeVisible();
  await expectWordType(page, "Főnév");
});

test("labels an adjective Melléknév", async ({ page }) => {
  await createSource(goetheA1Vocabulary);
  await createVocabularyCard({ id: "schnell-gyors", word: "schnell", hungarian: "gyors", wordType: "ADJECTIVE" });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page).getByRole("heading", { name: "gyors", exact: true })).toBeVisible();
  await expectWordType(page, "Melléknév");
});

test("colours the German word by its gender on the back", async ({ page }) => {
  await createSource(goetheA1Vocabulary);
  await createVocabularyCard({
    id: "tisch-asztal",
    word: "der Tisch",
    hungarian: "asztal",
    wordType: "NOUN",
    gender: "MASCULINE",
    due: new Date(Date.now() - 3 * hour),
  });
  await createVocabularyCard({
    id: "zeitung-ujsag",
    word: "die Zeitung",
    hungarian: "újság",
    wordType: "NOUN",
    gender: "FEMININE",
    due: new Date(Date.now() - 2 * hour),
  });
  await createVocabularyCard({
    id: "haus-haz",
    word: "das Haus",
    hungarian: "ház",
    wordType: "NOUN",
    gender: "NEUTER",
    due: new Date(Date.now() - hour),
  });

  await startStudying(page, "goethe-a1");

  const asztal = flashcard(page).getByRole("heading", { name: "asztal", exact: true });
  await expect(asztal).toHaveCSS("color", await themeColor(page, "--card-foreground"));
  await expect(page.getByText("Gender: Masculine")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "der Tisch", exact: true })).toHaveCSS(
    "color",
    await themeColor(page, "--gender-masculine"),
  );
  await expect(flashcard(page).getByText("Gender: Masculine", { exact: true })).toBeVisible();

  await correctButton(page).click();
  await flashcard(page).getByRole("heading", { name: "újság", exact: true }).click();

  await expect(flashcard(page).getByRole("heading", { name: "die Zeitung", exact: true })).toHaveCSS(
    "color",
    await themeColor(page, "--gender-feminine"),
  );
  await expect(flashcard(page).getByText("Gender: Feminine", { exact: true })).toBeVisible();

  await correctButton(page).click();
  await flashcard(page).getByRole("heading", { name: "ház", exact: true }).click();

  await expect(flashcard(page).getByRole("heading", { name: "das Haus", exact: true })).toHaveCSS(
    "color",
    await themeColor(page, "--gender-neuter"),
  );
  await expect(flashcard(page).getByText("Gender: Neuter", { exact: true })).toBeVisible();
});

test("a vocabulary card without a chosen example shows only the word", async ({ page }) => {
  await createSource({ id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "wortschatz-haus",
    sourceId: "wortschatz",
    word: "das Haus",
    hungarian: "ház",
    examples: [{ german: "Das Haus ist groß." }],
  });

  await startStudying(page, "wortschatz");

  await expect(flashcard(page).getByRole("heading", { name: "ház", exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("term")).toHaveCount(0);
  await expect(flashcard(page).getByRole("img")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "das Haus", exact: true })).toHaveCSS(
    "color",
    await themeColor(page, "--card-foreground"),
  );
  await expect(page.getByText("Das Haus ist groß.")).toHaveCount(0);
  await expect(page.getByText(/Gender:/)).toHaveCount(0);
  await expect(flashcard(page).getByRole("term")).toHaveCount(0);
  await expect(flashcard(page).getByRole("img")).toHaveCount(0);
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("a chosen example without a Hungarian sentence shows no front sentence", async ({ page }) => {
  await createSource(goetheA1Vocabulary);
  await createVocabularyCard({
    id: "gehen-menni",
    word: "gehen",
    hungarian: "menni",
    wordType: "VERB",
    examples: [{ german: "Ich gehe nach Hause.", chosen: true }],
  });

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page).getByRole("heading", { name: "menni", exact: true })).toBeVisible();
  await expectWordType(page, "Ige");
  await expect(page.getByText("Ich gehe nach Hause.")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "gehen", exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("Ich gehe nach Hause.", { exact: true })).toBeVisible();
});

const greenPictureId = "4f1c8e2a-6b3d-4a5e-9c7f-1d2e3f4a5b6c";
const yellowPictureId = "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d";

/** Stores the green and the yellow picture. */
async function createPictures(): Promise<void> {
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
}

/**
 * Adds Goethe A1 (vocabulary cards) holding abfahren-elindulni from page 9,
 * a neuter verb whose chosen second example has a favourite green picture and
 * whose first example a favourite yellow one.
 */
async function createAbfahrenWithPictures(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createSource(goetheA1Vocabulary);
  await createPictures();
  await createVocabularyCard({
    id: "abfahren-elindulni",
    sourcePageNumber: 9,
    word: "abfahren",
    hungarian: "elindulni, elhagyni",
    english: "to leave",
    swissGerman: "abfahra, verlah",
    wordType: "VERB",
    gender: "NEUTER",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    examples: [
      {
        german: "Wir fahren um zwölf Uhr ab.",
        hungarian: "Tizenkét órakor indulunk.",
        pictures: [{ id: yellowPictureId, favourite: true }],
      },
      {
        german: "Wann fährt der Zug ab?",
        hungarian: "Mikor indul a vonat?",
        chosen: true,
        pictures: [{ id: greenPictureId, favourite: true }],
      },
    ],
    ...card,
  });
}

const pictures = (page: Page) => flashcard(page).getByRole("img");
const picture = (page: Page, name: string) => flashcard(page).getByRole("img", { name, exact: true });

test("a vocabulary card's front shows the Hungarian meaning and the chosen example", async ({ page }) => {
  await createAbfahrenWithPictures();

  await startStudying(page, "goethe-a1");

  await expect(flashcard(page).getByRole("heading", { name: "elindulni, elhagyni", exact: true })).toBeVisible();
  await expect(flashcard(page).getByRole("heading", { name: "abfahren" })).toHaveCount(0);
  await expectWordType(page, "Ige");
  await expect(page.getByText("Gender: Neuter")).toHaveCount(0);
  await expect(page.getByText("fährt ab")).toHaveCount(0);
  await expect(page.getByText("fuhr ab")).toHaveCount(0);
  await expect(page.getByText("abgefahren")).toHaveCount(0);
  await expect(page.getByText("Tizenkét órakor indulunk.")).toHaveCount(0);
  await expect(page.getByText("to leave")).toHaveCount(0);
  await expect(page.getByText("abfahra, verlah")).toHaveCount(0);
  await expect(flashcard(page).getByText("Mikor indul a vonat?", { exact: true })).toBeVisible();
  await expect(picture(page, "Wir fahren um zwölf Uhr ab.")).toHaveCount(0);
  await expect(picture(page, "Mikor indul a vonat?")).toBeVisible();
  expect(await pictureColor(picture(page, "Mikor indul a vonat?"))).toBe(greenPicture.color);
});

test("a vocabulary card's back shows the German word with gender, forms and example", async ({ page }) => {
  await createAbfahrenWithPictures({
    state: "LEARNING",
    learningSteps: 1,
    stability: 0.4,
    difficulty: 5,
    reps: 1,
    lastReview: new Date(Date.now() - day),
  });
  await startStudying(page, "goethe-a1");

  await flashcard(page).getByRole("heading", { name: "elindulni, elhagyni", exact: true }).click();

  await expect(flashcard(page).getByRole("heading", { name: "abfahren", exact: true })).toBeVisible();
  await expect(page.getByText("elindulni, elhagyni")).toHaveCount(0);
  await expect(page.getByText("abfahra, verlah")).toHaveCount(0);
  await expect(page.getByText("to leave")).toHaveCount(0);
  await expectWordType(page, "Ige");
  await expect(flashcard(page).getByText("Gender: Neuter", { exact: true })).toBeVisible();
  await expect(flashcard(page).getByText("fährt ab, fuhr ab, abgefahren", { exact: true })).toBeVisible();
  await expect(page.getByText("Wir fahren um zwölf Uhr ab.")).toHaveCount(0);
  await expect(flashcard(page).getByText("Wann fährt der Zug ab?", { exact: true })).toBeVisible();
  await expect(page.getByText("Mikor indul a vonat?")).toHaveCount(0);
  await expect(picture(page, "Wann fährt der Zug ab?")).toBeVisible();
  expect(await pictureColor(picture(page, "Wann fährt der Zug ab?"))).toBe(greenPicture.color);
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

/** Adds Goethe A1 holding bahnhof-palyaudvar, whose chosen example has the green and the yellow picture. */
async function createBahnhofWithPictures(yellowFavourite: boolean): Promise<void> {
  await createSource(goetheA1Vocabulary);
  await createPictures();
  await createVocabularyCard({
    id: "bahnhof-palyaudvar",
    word: "der Bahnhof",
    hungarian: "pályaudvar",
    wordType: "NOUN",
    gender: "MASCULINE",
    examples: [
      {
        german: "Der Bahnhof ist groß.",
        hungarian: "A pályaudvar nagy.",
        chosen: true,
        pictures: [
          { id: greenPictureId, favourite: true },
          { id: yellowPictureId, favourite: yellowFavourite },
        ],
      },
    ],
  });
}

test("shows only the favourite pictures of the chosen example", async ({ page }) => {
  await createBahnhofWithPictures(false);

  await startStudying(page, "goethe-a1");

  await expect(pictures(page)).toHaveCount(1);
  await expect(picture(page, "A pályaudvar nagy.")).toBeVisible();
  expect(await pictureColor(picture(page, "A pályaudvar nagy."))).toBe(greenPicture.color);

  await flashcard(page).click();

  await expect(picture(page, "Der Bahnhof ist groß.")).toBeVisible();
  await expect(pictures(page)).toHaveCount(1);
  expect(await pictureColor(picture(page, "Der Bahnhof ist groß."))).toBe(greenPicture.color);
});

test("shows every favourite picture of the chosen example", async ({ page }) => {
  await createBahnhofWithPictures(true);

  await startStudying(page, "goethe-a1");

  await expect(picture(page, "A pályaudvar nagy.")).toHaveCount(2);
  await expect(pictures(page)).toHaveCount(2);
  expect(await pictureColor(picture(page, "A pályaudvar nagy.").nth(0))).toBe(greenPicture.color);
  expect(await pictureColor(picture(page, "A pályaudvar nagy.").nth(1))).toBe(yellowPicture.color);
});

const speechA1 = { id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" };

/**
 * Adds a sentence card to Speech A1, by default ready, new and due now, with
 * its sentence in the stored shape, chosen unless `chosen` is false.
 */
async function createSentenceCard({
  german,
  hungarian,
  english,
  chosen = true,
  pictures,
  ...card
}: {
  id: string;
  german: string;
  hungarian?: string;
  english?: string;
  chosen?: boolean;
  pictures?: ExamplePicture[];
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "speech-a1",
    readiness: "READY",
    type: "SPEECH",
    data: {
      examples: [
        {
          de: german,
          translation: { hu: hungarian, en: english },
          isSelected: chosen,
          images: pictures?.map(({ id, favourite }) => ({ id, isFavorite: favourite })),
        },
      ],
    },
    ...card,
  });
}

test("a sentence card without pictures shows only its sentence", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({ id: "guten-abend", german: "Guten Abend!", hungarian: "Jó estét!" });

  await startStudying(page, "speech-a1");

  await expect(flashcard(page)).toHaveText("Jó estét!");
  await expect(pictures(page)).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page)).toHaveText("Guten Abend!");
  await expect(pictures(page)).toHaveCount(0);
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("a sentence without a Hungarian translation shows no front sentence", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({ id: "ich-gehe", german: "Ich gehe nach Hause." });

  await startStudying(page, "speech-a1");

  await expect(flashcard(page)).toBeVisible();
  await expect(page.getByText("Ich gehe nach Hause.")).toHaveCount(0);

  await flashcard(page).click();

  await expect(flashcard(page).getByText("Ich gehe nach Hause.", { exact: true })).toBeVisible();
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("a sentence card whose sentence is not chosen shows no sentence", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({ id: "saetze-abend", german: "Guten Abend!", hungarian: "Jó estét!", chosen: false });

  await startStudying(page, "speech-a1");

  await expect(flashcard(page)).toBeVisible();
  await expect(page.getByText("Jó estét!")).toHaveCount(0);

  await flashcard(page).click();

  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  await expect(page.getByText("Guten Abend!")).toHaveCount(0);
});

test("a sentence card is graded until it is learned", async ({ page }) => {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "i9j0k1l2",
    sourcePageNumber: 7,
    german: "Das Wetter ist heute sehr schön.",
    hungarian: "Ma nagyon szép az idő.",
    english: "The weather is very nice today.",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });

  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();

  const front = flashcard(page).getByText("Ma nagyon szép az idő.", { exact: true });
  await expect(front).toBeVisible();

  await front.click();
  await correctButton(page).click();

  await expect(gradingButtons(page)).toHaveCount(0);
  await expect(front).toBeVisible();
  await expect(page.getByText("Das Wetter ist heute sehr schön.")).toHaveCount(0);
  expect(await storedCard("i9j0k1l2")).toMatchObject({ state: "LEARNING", reps: 1 });
  expect((await getReviewLogs("i9j0k1l2")).map(({ rating }) => rating)).toEqual([3]);

  await front.click();
  await correctButton(page).click();

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  expect(await storedCard("i9j0k1l2")).toMatchObject({ state: "REVIEW", reps: 2 });
});

test("a sentence card is revealed and graded with the keyboard", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({
    id: "guten-abend",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    due: new Date(Date.now() - 2 * hour),
  });
  await createSentenceCard({
    id: "danke-schoen",
    german: "Danke schön!",
    hungarian: "Köszönöm szépen!",
    due: new Date(Date.now() - hour),
  });
  await startStudying(page, "speech-a1");
  await expect(flashcard(page).getByText("Jó estét!", { exact: true })).toBeVisible();

  await page.keyboard.press("Enter");

  await expect(flashcard(page).getByText("Guten Abend!", { exact: true })).toBeVisible();
  await expect(incorrectButton(page)).toBeVisible();

  await page.keyboard.press("j");

  await expect(flashcard(page).getByText("Köszönöm szépen!", { exact: true })).toBeVisible();
  await expect(page.getByText("Danke schön!")).toHaveCount(0);
  await expect(gradingButtons(page)).toHaveCount(0);
  expect((await getReviewLogs("guten-abend")).map(({ rating }) => rating)).toEqual([1]);
});

test("a sentence card's front shows the Hungarian sentence and its picture", async ({ page }) => {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "a1b2c3d4",
    sourcePageNumber: 5,
    german: "Guten Morgen, wie geht es Ihnen?",
    hungarian: "Jó reggelt, hogy van?",
    english: "Good morning, how are you?",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });

  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();

  await expect(flashcard(page).getByText("Jó reggelt, hogy van?", { exact: true })).toBeVisible();
  await expect(page.getByText("Guten Morgen, wie geht es Ihnen?")).toHaveCount(0);
  await expect(page.getByText("Good morning, how are you?")).toHaveCount(0);
  await expect(picture(page, "Jó reggelt, hogy van?")).toBeVisible();
  expect(await pictureColor(picture(page, "Jó reggelt, hogy van?"))).toBe(yellowPicture.color);
  await expect(gradingButtons(page)).toHaveCount(0);
});

/**
 * Adds Speech A1 holding e5f6g7h8 from page 6, a learning card due now whose
 * chosen sentence has a favourite green picture.
 */
async function createBusSentence(): Promise<void> {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "e5f6g7h8",
    sourcePageNumber: 6,
    german: "Ich fahre jeden Tag mit dem Bus zur Arbeit.",
    hungarian: "Minden nap busszal járok dolgozni.",
    english: "I take the bus to work every day.",
    pictures: [{ id: greenPictureId, favourite: true }],
    state: "LEARNING",
    learningSteps: 1,
    stability: 0.4,
    difficulty: 5,
    reps: 1,
    lastReview: new Date(Date.now() - day),
  });
}

test("a sentence card's back shows the German sentence and its picture", async ({ page }) => {
  await createBusSentence();

  await page.goto("/sources/speech-a1/study");
  await startButton(page).click();
  await flashcard(page).getByText("Minden nap busszal járok dolgozni.", { exact: true }).click();

  await expect(flashcard(page).getByText("Ich fahre jeden Tag mit dem Bus zur Arbeit.", { exact: true })).toBeVisible();
  await expect(page.getByText("Minden nap busszal járok dolgozni.")).toHaveCount(0);
  await expect(page.getByText("I take the bus to work every day.")).toHaveCount(0);
  await expect(picture(page, "Ich fahre jeden Tag mit dem Bus zur Arbeit.")).toBeVisible();
  expect(await pictureColor(picture(page, "Ich fahre jeden Tag mit dem Bus zur Arbeit."))).toBe(greenPicture.color);
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("hiding a sentence card's answer shows the Hungarian sentence again", async ({ page }) => {
  await createBusSentence();
  await startStudying(page, "speech-a1");
  await flashcard(page).click();
  await expect(flashcard(page).getByText("Ich fahre jeden Tag mit dem Bus zur Arbeit.", { exact: true })).toBeVisible();

  await flashcard(page).click();

  await expect(flashcard(page).getByText("Minden nap busszal járok dolgozni.", { exact: true })).toBeVisible();
  await expect(page.getByText("Ich fahre jeden Tag mit dem Bus zur Arbeit.")).toHaveCount(0);
  await expect(picture(page, "Minden nap busszal járok dolgozni.")).toBeVisible();
  expect(await pictureColor(picture(page, "Minden nap busszal járok dolgozni."))).toBe(greenPicture.color);
  await expect(gradingButtons(page)).toHaveCount(0);
});

test("a sentence card shows only its favourite pictures", async ({ page }) => {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "wetter-heute",
    german: "Das Wetter ist heute sehr schön.",
    hungarian: "Ma nagyon szép az idő.",
    pictures: [
      { id: greenPictureId, favourite: true },
      { id: yellowPictureId, favourite: false },
    ],
  });

  await startStudying(page, "speech-a1");

  await expect(picture(page, "Ma nagyon szép az idő.")).toBeVisible();
  await expect(pictures(page)).toHaveCount(1);
  expect(await pictureColor(picture(page, "Ma nagyon szép az idő."))).toBe(greenPicture.color);

  await flashcard(page).click();

  await expect(picture(page, "Das Wetter ist heute sehr schön.")).toBeVisible();
  await expect(pictures(page)).toHaveCount(1);
  expect(await pictureColor(picture(page, "Das Wetter ist heute sehr schön."))).toBe(greenPicture.color);
});

const grammarA1 = { id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" };

/**
 * Adds a grammar card to Grammar A1, by default ready, new and due now, with
 * its sentence in the stored shape, chosen unless `chosen` is false.
 */
async function createGrammarCard({
  german,
  hungarian,
  chosen = true,
  grammarTopic,
  hint,
  ...card
}: {
  id: string;
  german: string;
  hungarian?: string;
  chosen?: boolean;
  grammarTopic?: string;
  hint?: string;
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "grammar-a1",
    readiness: "READY",
    type: "GRAMMAR",
    data: {
      examples: [{ de: german, translation: { hu: hungarian }, isSelected: chosen }],
      grammarTopic,
      hint,
    },
    ...card,
  });
}

const gaps = (page: Page) => flashcard(page).getByRole("img", { name: "Gap", exact: true });
/** The flashcard's highlighted words. */
const highlighted = (page: Page) =>
  // The locator engine knows ARIA's mark role, which its role type leaves out.
  flashcard(page).getByRole("mark" as Parameters<Page["getByRole"]>[0]);
/** The flashcard's label `name`: the definition in the group its term names. */
const labelled = (page: Page, name: string) =>
  flashcard(page).getByRole("group", { name, exact: true }).getByRole("definition");
const hungarianTranslation = (page: Page) => labelled(page, "Hungarian translation");
/** The flashcard's German sentence, its only paragraph. */
const germanSentence = (page: Page) => flashcard(page).getByRole("paragraph");

/** Expects `upper` to be shown above `lower`. */
async function expectAbove(upper: Locator, lower: Locator): Promise<void> {
  const upperBox = await upper.boundingBox();
  const lowerBox = await lower.boundingBox();
  expect(upperBox).not.toBeNull();
  expect(lowerBox).not.toBeNull();
  expect(upperBox!.y + upperBox!.height).toBeLessThanOrEqual(lowerBox!.y);
}

/** Expects no gap's words and no bracket to be readable on the flashcard. */
async function expectHidden(page: Page, words: string[]): Promise<void> {
  for (const word of words) {
    await expect(flashcard(page)).not.toContainText(word);
  }
  await expect(gaps(page)).toHaveText(Array(words.length).fill(""));
  await expect(flashcard(page)).not.toContainText("[");
  await expect(flashcard(page)).not.toContainText("]");
}

test("a grammar sentence hides several gaps and fills them in on the back", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "perfekt-zwei",
    german: "Ich [habe] gestern Pizza [gegessen].",
    hungarian: "Tegnap pizzát ettem.",
  });

  await startStudying(page, "grammar-a1");

  await expect(germanSentence(page)).toMatchAriaSnapshot(`
    - paragraph:
      - text: Ich
      - img "Gap"
      - text: gestern Pizza
      - img "Gap"
      - text: .
  `);
  await expect(gaps(page)).toHaveCount(2);
  await expectHidden(page, ["habe", "gegessen"]);

  await flashcard(page).click();

  await expect(germanSentence(page)).toHaveText("Ich habe gestern Pizza gegessen.");
  await expect(highlighted(page)).toHaveText(["habe", "gegessen"]);
  await expect(gaps(page)).toHaveCount(0);
  await expect(flashcard(page)).not.toContainText("[");
  await expect(flashcard(page)).not.toContainText("]");
});

test("a grammar sentence without gaps is shown whole on both faces", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({ id: "ohne-luecke", german: "Ich wohne in Berlin.", hungarian: "Berlinben lakom." });

  await startStudying(page, "grammar-a1");

  await expect(germanSentence(page)).toHaveText("Ich wohne in Berlin.");
  await expect(gaps(page)).toHaveCount(0);

  await flashcard(page).click();

  await expect(incorrectButton(page)).toBeVisible();
  await expect(germanSentence(page)).toHaveText("Ich wohne in Berlin.");
  await expect(highlighted(page)).toHaveCount(0);
});

/** Adds grammar-test-card: "Ich gehe [jeden] Tag in die Schule." from page 1. */
async function createJedenTag(): Promise<void> {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-test-card",
    sourcePageNumber: 1,
    german: "Ich gehe [jeden] Tag in die Schule.",
    hungarian: "Minden nap iskolába megyek.",
  });
}

/** Expects the front of grammar-test-card: one gap between its words. */
async function expectJedenTagFront(page: Page): Promise<void> {
  await expect(germanSentence(page)).toMatchAriaSnapshot(`
    - paragraph:
      - text: Ich gehe
      - img "Gap"
      - text: Tag in die Schule.
  `);
  await expect(gaps(page)).toHaveCount(1);
  await expectHidden(page, ["jeden"]);
  await expect(hungarianTranslation(page)).toHaveText("Minden nap iskolába megyek.");
  await expect(gradingButtons(page)).toHaveCount(0);
}

test("a grammar card shows its sentence with a gap on the front and the full sentence on reveal", async ({
  page,
}) => {
  await createJedenTag();

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expectJedenTagFront(page);

  await flashcard(page).getByText(/^Ich gehe\b/).click();

  await expect(gaps(page)).toHaveCount(0);
  await expect(germanSentence(page)).toMatchAriaSnapshot(`
    - paragraph:
      - text: Ich gehe
      - mark: jeden
      - text: Tag in die Schule.
  `);
  await expect(highlighted(page)).toHaveText(["jeden"]);
  await expect(hungarianTranslation(page)).toHaveText("Minden nap iskolába megyek.");
  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
});

test("hiding a grammar card's answer shows the gaps again", async ({ page }) => {
  await createJedenTag();
  await startStudying(page, "grammar-a1");
  await flashcard(page).click();
  await expect(highlighted(page)).toHaveText(["jeden"]);

  await flashcard(page).click();

  await expectJedenTagFront(page);
});

test("a grammar card shows the Hungarian translation above the sentence on both faces", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-translation-order-card",
    sourcePageNumber: 9,
    german: "Wir [fahren] nach Hause.",
    hungarian: "Hazamegyünk.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expect(hungarianTranslation(page)).toHaveText("Hazamegyünk.");
  await expectAbove(hungarianTranslation(page), gaps(page));

  await flashcard(page).getByText(/^Wir\b/).click();

  await expect(hungarianTranslation(page)).toHaveText("Hazamegyünk.");
  await expect(highlighted(page)).toHaveText(["fahren"]);
  await expectAbove(hungarianTranslation(page), highlighted(page));
});

test("a grammar sentence without a Hungarian translation shows only the sentence", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({ id: "ohne-ungarisch", german: "Sie [kauft] Brot." });

  await startStudying(page, "grammar-a1");

  await expect(germanSentence(page)).toMatchAriaSnapshot(`
    - paragraph:
      - text: Sie
      - img "Gap"
      - text: Brot.
  `);
  await expect(gaps(page)).toHaveCount(1);
  await expectHidden(page, ["kauft"]);
  await expect(hungarianTranslation(page)).toHaveCount(0);

  await flashcard(page).click();

  await expect(highlighted(page)).toHaveText(["kauft"]);
  await expect(hungarianTranslation(page)).toHaveCount(0);
});

test("a grammar card is graded until it is learned", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-grade-card",
    sourcePageNumber: 2,
    german: "Er [trinkt] jeden Morgen Kaffee.",
    hungarian: "Minden reggel kávét iszik.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  const front = `
    - paragraph:
      - text: Er
      - img "Gap"
      - text: jeden Morgen Kaffee.
  `;
  await expect(germanSentence(page)).toMatchAriaSnapshot(front);
  await expectHidden(page, ["trinkt"]);

  await flashcard(page).getByText(/^Er\b/).click();
  await correctButton(page).click();

  await expect(gradingButtons(page)).toHaveCount(0);
  await expect(germanSentence(page)).toMatchAriaSnapshot(front);
  await expectHidden(page, ["trinkt"]);
  expect(await storedCard("grammar-grade-card")).toMatchObject({ state: "LEARNING", reps: 1 });
  expect((await getReviewLogs("grammar-grade-card")).map(({ rating }) => rating)).toEqual([3]);

  await flashcard(page).getByText(/^Er\b/).click();
  await correctButton(page).click();

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  expect(await storedCard("grammar-grade-card")).toMatchObject({ state: "REVIEW", reps: 2 });
});

test("a grammar card is revealed and graded with the keyboard", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "lesen-buch",
    german: "Ich [lese] ein Buch.",
    hungarian: "Könyvet olvasok.",
    due: new Date(Date.now() - 2 * hour),
  });
  await createGrammarCard({
    id: "lernen-deutsch",
    german: "Wir [lernen] Deutsch.",
    hungarian: "Németül tanulunk.",
    due: new Date(Date.now() - hour),
  });
  await startStudying(page, "grammar-a1");
  await expect(hungarianTranslation(page)).toHaveText("Könyvet olvasok.");

  await page.keyboard.press("Enter");

  await expect(highlighted(page)).toHaveText(["lese"]);
  await expect(incorrectButton(page)).toBeVisible();

  await page.keyboard.press("j");

  await expect(hungarianTranslation(page)).toHaveText("Németül tanulunk.");
  await expectHidden(page, ["lernen"]);
  await expect(gradingButtons(page)).toHaveCount(0);
  expect((await getReviewLogs("lesen-buch")).map(({ rating }) => rating)).toEqual([1]);
});

const hint = (page: Page) => labelled(page, "Hint");
const grammarTopic = (page: Page) => labelled(page, "Grammar topic");

test("a grammar card shows its hint on both faces", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-hint-card",
    sourcePageNumber: 5,
    hint: "sein",
    german: "Heute [bin] ich müde.",
    hungarian: "Ma fáradt vagyok.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expect(hint(page)).toHaveText("sein");

  await flashcard(page).getByText(/^Heute\b/).click();

  await expect(highlighted(page)).toHaveText(["bin"]);
  await expect(hint(page)).toHaveText("sein");
});

test("a grammar card without a hint shows no hint", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-no-hint-card",
    sourcePageNumber: 6,
    german: "Der Hund läuft durch den [Park].",
    hungarian: "A kutya átfut a parkon.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expect(germanSentence(page)).toMatchAriaSnapshot(`
    - paragraph:
      - text: Der Hund läuft durch den
      - img "Gap"
      - text: .
  `);
  await expect(gaps(page)).toHaveCount(1);
  await expectHidden(page, ["Park"]);
  await expect(flashcard(page).getByRole("group", { name: "Hint", exact: true })).toHaveCount(0);
  await expect(flashcard(page).getByLabel("Hint", { exact: true })).toHaveCount(0);
});

test("a grammar card shows its hint above the sentence", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-hint-order-card",
    sourcePageNumber: 7,
    hint: "Perfekt",
    german: "Ich [habe] gegessen.",
    hungarian: "Ettem.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expect(hint(page)).toHaveText("Perfekt");
  await expectAbove(hint(page), gaps(page));
  await expectAbove(hint(page), hungarianTranslation(page));
});

test("a grammar card shows its grammar topic on both faces", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-topic-card",
    sourcePageNumber: 9,
    grammarTopic: "Präsens",
    german: "Ich [gehe] nach Hause.",
    hungarian: "Hazamegyek.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expect(grammarTopic(page)).toHaveText("Präsens");

  await flashcard(page).getByText(/^Ich\b/).click();

  await expect(highlighted(page)).toHaveText(["gehe"]);
  await expect(grammarTopic(page)).toHaveText("Präsens");
});

test("a grammar card without a grammar topic shows no topic", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "no-topic-card",
    sourcePageNumber: 10,
    german: "Wir [lernen] Deutsch.",
    hungarian: "Németül tanulunk.",
  });

  await page.goto("/sources/grammar-a1/study");
  await startButton(page).click();

  await expect(flashcard(page)).toBeVisible();
  await expect(hungarianTranslation(page)).toHaveText("Németül tanulunk.");
  await expect(flashcard(page).getByRole("group", { name: "Grammar topic", exact: true })).toHaveCount(0);
  await expect(flashcard(page).getByLabel("Grammar topic", { exact: true })).toHaveCount(0);
});

test("a grammar card whose sentence is not chosen shows only its topic and hint", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "json-grammar-1",
    grammarTopic: "Perfekt",
    hint: "Use sein with movement verbs.",
    german: "Ich [bin] gestern nach Hause gegangen.",
    hungarian: "Tegnap hazamentem.",
    chosen: false,
  });

  await startStudying(page, "grammar-a1");

  await expect(grammarTopic(page)).toHaveText("Perfekt");
  await expect(hint(page)).toHaveText("Use sein with movement verbs.");
  await expect(flashcard(page)).not.toContainText("Tegnap hazamentem.");
  await expect(flashcard(page)).not.toContainText("gestern nach Hause gegangen.");

  await flashcard(page).click();

  await expect(incorrectButton(page)).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  await expect(flashcard(page)).not.toContainText("Ich bin gestern nach Hause gegangen.");
  await expect(flashcard(page)).not.toContainText("Tegnap hazamentem.");
  await expect(flashcard(page)).not.toContainText("gestern nach Hause gegangen.");
});

test("a long grammar topic is cut short on one line", async ({ page }) => {
  const longTopic = "Perfekt mit sein und haben bei Verben der Bewegung und der Zustandsveränderung im Alltag";
  await createSource(grammarA1);
  await createGrammarCard({
    id: "long-topic-card",
    grammarTopic: longTopic,
    german: "Ich [bin] gegangen.",
    hungarian: "Mentem.",
  });

  await startStudying(page, "grammar-a1");

  await expect(grammarTopic(page)).toHaveText(longTopic);
  await expectAbove(grammarTopic(page), hungarianTranslation(page));
  const lineHeight = await grammarTopic(page).evaluate((element) =>
    Number.parseFloat(getComputedStyle(element).lineHeight),
  );
  const box = await grammarTopic(page).boundingBox();
  expect(box!.height).toBeLessThanOrEqual(lineHeight + 1);
  expect(await grammarTopic(page).evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);
});

test("a grammar card's flashcard has the same size as a sentence card's with a picture", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-size-card",
    sourcePageNumber: 8,
    german: "Ich [lese] ein Buch.",
    hungarian: "Könyvet olvasok.",
  });
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "speech-size-card",
    german: "Ich lese ein Buch.",
    hungarian: "Könyvet olvasok.",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });

  await startStudying(page, "grammar-a1");
  await expect(hungarianTranslation(page)).toHaveText("Könyvet olvasok.");
  const grammarCardBox = await flashcard(page).boundingBox();

  await startStudying(page, "speech-a1");
  await expect(picture(page, "Könyvet olvasok.")).toBeVisible();
  expect(await pictureColor(picture(page, "Könyvet olvasok."))).toBe(yellowPicture.color);
  const sentenceCardBox = await flashcard(page).boundingBox();

  expect(grammarCardBox).not.toBeNull();
  expect(sentenceCardBox).toEqual(grammarCardBox);
});

const flagCard = (page: Page) => page.getByRole("menuitem", { name: "Flag Card", exact: true });
const removeFlag = (page: Page) => page.getByRole("menuitem", { name: "Remove Flag", exact: true });

/** Adds Goethe A1's vocabulary card markieren-megjelolni, ready, new and due now unless `card` says otherwise. */
async function createMarkieren(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createVocabularyCard({
    id: "markieren-megjelolni",
    sourcePageNumber: 25,
    word: "markieren",
    wordType: "VERB",
    forms: ["markiert", "markierte", "markiert"],
    hungarian: "megjelölni",
    english: "to mark",
    swissGerman: "markiere",
    examples: [{ german: "Ich markiere die wichtigen Stellen.", chosen: true }],
    ...card,
  });
}

/** Adds Goethe A1's vocabulary card erste-elso, ready, new and due now unless `card` says otherwise. */
async function createErste(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createVocabularyCard({
    id: "erste-elso",
    sourcePageNumber: 30,
    word: "erste",
    wordType: "ADJECTIVE",
    hungarian: "első",
    english: "first",
    swissGerman: "erschti",
    examples: [{ german: "Das ist meine erste Karte.", chosen: true }],
    ...card,
  });
}

/** Studies Goethe A1, reveals the card showing `hungarian` and opens "Card actions". */
async function openCardActions(page: Page, hungarian: string): Promise<void> {
  await startStudying(page, "goethe-a1");
  await flashcard(page).getByRole("heading", { name: hungarian, exact: true }).click();
  await cardActions(page).click();
}

/** Waits until the product remembers the card `id` with the flag `flagged`. */
async function expectFlagged(id: string, flagged: boolean): Promise<void> {
  await expect.poll(async () => (await storedCard(id)).flagged).toBe(flagged);
}

test("the card actions offer Flag Card for an unflagged card", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "testen-tesztelni",
    sourcePageNumber: 15,
    word: "testen",
    wordType: "VERB",
    forms: ["testet", "testete", "getestet"],
    hungarian: "tesztelni",
    english: "to test",
    swissGerman: "teste",
    examples: [{ german: "Wir testen das System.", chosen: true }],
  });

  await openCardActions(page, "tesztelni");

  await expect(flagCard(page)).toBeVisible();
});

test("Flag Card flags the card and keeps it ready", async ({ page }) => {
  await createSource(goetheA1);
  await createMarkieren();
  await openCardActions(page, "megjelölni");

  await flagCard(page).click();

  await expectFlagged("markieren-megjelolni", true);
  expect((await storedCard("markieren-megjelolni")).readiness).toBe("READY");
});

test("Remove Flag clears a flagged card's mark", async ({ page }) => {
  await createSource(goetheA1);
  await createErste({ flagged: true });
  await openCardActions(page, "első");

  await expect(removeFlag(page)).toBeVisible();
  await expect(flagCard(page)).toHaveCount(0);

  await removeFlag(page).click();

  await expectFlagged("erste-elso", false);
});

test("flagging keeps the card shown and ungraded", async ({ page }) => {
  await createSource(goetheA1);
  const markierenDue = new Date(Date.now() - 2 * hour);
  await createMarkieren({ due: markierenDue });
  await createErste({ due: new Date(Date.now() - hour) });
  await openCardActions(page, "megjelölni");

  await flagCard(page).click();

  await expectFlagged("markieren-megjelolni", true);
  await expect(flashcard(page).getByRole("heading", { name: "markieren", exact: true })).toBeVisible();
  await expect(correctButton(page)).toBeVisible();
  const card = await storedCard("markieren-megjelolni");
  expect(card).toMatchObject({ state: "NEW", reps: 0, lapses: 0 });
  expect(card.due.getTime()).toBe(markierenDue.getTime());
  expect(await getReviewLogs("markieren-megjelolni")).toEqual([]);

  await cardActions(page).click();

  await expect(removeFlag(page)).toBeVisible();
  await expect(flagCard(page)).toHaveCount(0);

  // The menu closes on Escape only once it has taken the focus.
  await expect(page.getByRole("menu", { name: "Card actions", exact: true })).toBeFocused();
  await page.keyboard.press("Escape");
  await correctButton(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "első", exact: true })).toBeVisible();
});

test("a failed flagging keeps the card unflagged", async ({ page }) => {
  await createSource(goetheA1);
  await createMarkieren();
  await page.route("**/api/card/flag?*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await openCardActions(page, "megjelölni");

  await flagCard(page).click();

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  expect((await storedCard("markieren-megjelolni")).flagged).toBe(false);
  await expect(flashcard(page).getByRole("heading", { name: "markieren", exact: true })).toBeVisible();
  await cardActions(page).click();
  await expect(flagCard(page)).toBeVisible();
});

const editCard = (page: Page) => page.getByRole("menuitem", { name: "Edit Card", exact: true });

test("the card actions offer Edit Card", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "bearbeiten-szerkeszteni",
    sourcePageNumber: 20,
    word: "bearbeiten",
    wordType: "VERB",
    forms: ["bearbeitet", "bearbeitete", "bearbeitet"],
    hungarian: "szerkeszteni",
    english: "to edit",
    swissGerman: "bearbeite",
    examples: [{ german: "Ich bearbeite das Dokument.", chosen: true }],
    state: "LEARNING",
  });

  await openCardActions(page, "szerkeszteni");

  await expect(editCard(page)).toBeVisible();
});

test("the card actions are Skip Card, Flag Card and Edit Card in order", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "testen-tesztelni",
    sourcePageNumber: 15,
    word: "testen",
    wordType: "VERB",
    forms: ["testet", "testete", "getestet"],
    hungarian: "tesztelni",
    english: "to test",
    swissGerman: "teste",
    examples: [{ german: "Wir testen das System.", chosen: true }],
  });

  await openCardActions(page, "tesztelni");

  await expect(page.getByRole("menuitem")).toHaveText(["Skip Card", "Flag Card", "Edit Card"]);
  await expect(removeFlag(page)).toHaveCount(0);
});

test("Edit Card opens the card's Edit Card page", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "navigieren-navigalni",
    sourcePageNumber: 35,
    word: "navigieren",
    wordType: "VERB",
    forms: ["navigiert", "navigierte", "navigiert"],
    hungarian: "navigálni",
    english: "to navigate",
    swissGerman: "navigiere",
    examples: [{ german: "Ich navigiere durch die Seiten.", chosen: true }],
    state: "LEARNING",
    learningSteps: 1,
  });
  await openCardActions(page, "navigálni");

  await editCard(page).click();

  await expect(page).toHaveURL(/\/sources\/goethe-a1\/cards\/navigieren-navigalni$/);
  await expect(page).toHaveTitle("Edit Card | Learn language");
  await expect(page.getByRole("textbox", { name: "German translation", exact: true })).toHaveValue("navigieren");
});
