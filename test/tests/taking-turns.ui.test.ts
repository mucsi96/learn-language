import type { Page } from "@playwright/test";
import { answerUserInfo } from "../auth.ts";
import { createCard, createLearningPartner, createSource, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

const turnIndicator = (page: Page) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("status", { name: "Current turn", exact: true });
/** The header's source switcher button named `name`. */
const switcher = (page: Page, name: string) => page.getByRole("banner").getByRole("button", { name, exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const cardHeading = (page: Page, name: string) => flashcard(page).getByRole("heading", { name, exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const correctButton = (page: Page) => page.getByRole("button", { name: "Correct", exact: true });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });

const hour = 60 * 60 * 1000;
const day = 24 * hour;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * hour);

/** Goethe A1, a JSON source of vocabulary cards, with `learningPartnerId` as its partner, if any. */
async function createGoetheA1(learningPartnerId: number | null = null): Promise<void> {
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    learningPartnerId,
  });
}

/** Adds a ready vocabulary card to goethe-a1, by default new and due now, with its content in the stored shape. */
async function createVocabularyCard({
  word,
  hungarian,
  wordType = "NOUN",
  ...card
}: {
  id: string;
  word: string;
  hungarian: string;
  wordType?: string;
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "goethe-a1",
    readiness: "READY",
    type: "VOCABULARY",
    data: { word, wordType, translation: { hu: hungarian }, examples: [] },
    ...card,
  });
}

/** Opens the study page of goethe-a1 and starts its session. */
async function startStudying(page: Page): Promise<void> {
  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
}

/** Opens the study page of goethe-a1 and continues today's session. */
async function continueStudying(page: Page): Promise<void> {
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();
}

/** Reveals the shown card, whose heading is `front`. */
async function revealCard(page: Page, front: string): Promise<void> {
  await cardHeading(page, front).click();
  await expect(correctButton(page)).toBeVisible();
}

/** Reveals the card `front` and grades it with `button`, waiting for the grading to finish. */
async function grade(page: Page, front: string, button: typeof correctButton): Promise<void> {
  await revealCard(page, front);
  await button(page).click();
  await expect(correctButton(page)).toHaveCount(0);
}

/** Gives goethe-a1 `partner` as its learning partner in the Edit Source dialog of the Sources page. */
async function givePartner(page: Page, partner: string): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Edit", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await expect(dialog.getByRole("textbox", { name: "Name" })).toHaveValue("Goethe A1");
  const select = dialog.getByRole("combobox", { name: "Learning Partner", exact: true });
  await select.click();
  await page.getByRole("option", { name: partner, exact: true }).click();
  await expect(select).toHaveText(partner);
  await dialog.getByRole("button", { name: "Update" }).click();
  await expect(dialog).toHaveCount(0);
}

test("turns alternate between the learner and the partner, also after a reload", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "erste-elso", word: "erste", hungarian: "első", due: hoursAgo(2) });
  await createVocabularyCard({ id: "zweite-masodik", word: "zweite", hungarian: "második", due: hoursAgo(1) });

  await startStudying(page);

  await expect(cardHeading(page, "első")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await page.reload();
  await continueButton(page).click();

  await expect(cardHeading(page, "első")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, "első", correctButton);

  await expect(cardHeading(page, "második")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Alice");
});

test("a card keeps its person when skipped or graded Incorrect", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "eins", word: "eins", hungarian: "eins-hu", due: hoursAgo(3) });
  await createVocabularyCard({ id: "zwei", word: "zwei", hungarian: "zwei-hu", due: hoursAgo(2) });
  await createVocabularyCard({ id: "drei", word: "drei", hungarian: "drei-hu", due: hoursAgo(1) });

  await startStudying(page);

  await expect(cardHeading(page, "eins-hu")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, "eins-hu", incorrectButton);

  await expect(cardHeading(page, "zwei-hu")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Alice");

  await revealCard(page, "zwei-hu");
  await page.getByRole("button", { name: "Card actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Skip Card", exact: true }).click();

  await expect(cardHeading(page, "drei-hu")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, "drei-hu", incorrectButton);

  await expect(cardHeading(page, "eins-hu")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, "eins-hu", incorrectButton);

  await expect(cardHeading(page, "zwei-hu")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Alice");
});

test("the turn indicator stands in the header's navigation before the source switcher", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "test-card", word: "lernen", hungarian: "tanulni", wordType: "VERB" });

  await startStudying(page);

  await expect(turnIndicator(page)).toBeVisible();
  const navigation = page.getByRole("navigation", { name: "Main" });
  await expect(navigation.getByRole("button", { name: "Goethe A1", exact: true })).toBeVisible();
  const indicator = await turnIndicator(page).boundingBox();
  const button = await switcher(page, "Goethe A1").boundingBox();
  expect(indicator).not.toBeNull();
  expect(button).not.toBeNull();
  // Next to it: on the same row, ending where the button starts at the latest.
  expect(indicator!.x + indicator!.width).toBeLessThanOrEqual(button!.x);
  expect(indicator!.y).toBeLessThan(button!.y + button!.height);
  expect(button!.y).toBeLessThan(indicator!.y + indicator!.height);
});

test("the turn indicator stays while the answer is revealed", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "test-card", word: "lernen", hungarian: "tanulni", wordType: "VERB" });

  await startStudying(page);

  await expect(turnIndicator(page)).toBeVisible();

  await revealCard(page, "tanulni");

  await expect(turnIndicator(page)).toBeVisible();
});

test("no turn indicator before the session starts", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "test-card", word: "lernen", hungarian: "tanulni", wordType: "VERB" });

  await page.goto("/sources/goethe-a1/study");

  await expect(startButton(page)).toBeVisible();
  await expect(switcher(page, "Goethe A1")).toBeVisible();
  await expect(turnIndicator(page)).toHaveCount(0);
});

test("the turn indicator disappears when everything is caught up", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({
    id: "lernen-tanulni",
    word: "lernen",
    hungarian: "tanulni",
    wordType: "VERB",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 10 * day),
  });

  await startStudying(page);
  await expect(turnIndicator(page)).toBeVisible();
  await grade(page, "tanulni", correctButton);

  await expect(allCaughtUp(page)).toBeVisible();
  await expect(turnIndicator(page)).toHaveCount(0);
  await expect(switcher(page, "Goethe A1")).toBeVisible();
});

test("no turn indicator for a source without a partner", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ id: "test-card", word: "lernen", hungarian: "tanulni", wordType: "VERB" });

  await startStudying(page);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveCount(0);
});

test("the partner's turn shows the partner's name", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "erste-elso", word: "erste", hungarian: "első", due: hoursAgo(2) });
  await createVocabularyCard({ id: "zweite-masodik", word: "zweite", hungarian: "második", due: hoursAgo(1) });

  await startStudying(page);
  await grade(page, "első", correctButton);

  await expect(cardHeading(page, "második")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Alice");
});

test("the learner's turn shows their first name, else the first word of their name, else Me", async ({
  page,
  context,
}) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni", wordType: "VERB" });

  await answerUserInfo(context, {
    email: "anna@example.com",
    additionalClaims: { given_name: "Anna", name: "Anna Maria Schmidt" },
  });
  await startStudying(page);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Anna");

  await answerUserInfo(context, { email: "lena@example.com", additionalClaims: { name: "Lena Krause" } });
  await continueStudying(page);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Lena");

  await answerUserInfo(context, {});
  await continueStudying(page);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Me");
});

test("changing the source's partner does not change today's turns", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createLearningPartner("Bob");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "erste-elso", word: "erste", hungarian: "első", due: hoursAgo(2) });
  await createVocabularyCard({ id: "zweite-masodik", word: "zweite", hungarian: "második", due: hoursAgo(1) });
  await startStudying(page);
  await expect(cardHeading(page, "első")).toBeVisible();

  await givePartner(page, "Bob");
  await continueStudying(page);
  await grade(page, "első", correctButton);

  await expect(cardHeading(page, "második")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Alice");
});

test("a partner given after the session started does not join it", async ({ page }) => {
  await createLearningPartner("Alice");
  await createGoetheA1();
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni", wordType: "VERB" });
  await startStudying(page);
  await expect(cardHeading(page, "tanulni")).toBeVisible();

  await givePartner(page, "Alice");
  await continueStudying(page);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveCount(0);
});

/** Who answered each grading of the card `cardId`, oldest first: a partner's id, or `null` for the learner. */
async function answeredBy(cardId: string): Promise<(number | null)[]> {
  return (await getReviewLogs(cardId)).map((log) => log.learningPartnerId);
}

test("each grading remembers who answered", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "card1", word: "erste", hungarian: "első", due: hoursAgo(2) });
  await createVocabularyCard({ id: "card2", word: "zweite", hungarian: "második", due: hoursAgo(1) });

  await startStudying(page);

  await expect(cardHeading(page, "első")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, "első", correctButton);

  await expect(turnIndicator(page)).toHaveText("Alice");
  await expect(cardHeading(page, "második")).toBeVisible();

  await grade(page, "második", correctButton);

  await expect.poll(() => answeredBy("card2")).toEqual([alice]);
  expect(await answeredBy("card1")).toEqual([null]);
});

test("a grading without a partner remembers no partner", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ id: "test-card", word: "lernen", hungarian: "tanulni", wordType: "VERB" });

  await startStudying(page);
  await grade(page, "tanulni", correctButton);

  await expect.poll(() => answeredBy("test-card")).toEqual([null]);
});

test("deleting the partner hands their turns and gradings to the learner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "card1", word: "erste", hungarian: "első", due: hoursAgo(3) });
  await createVocabularyCard({ id: "card2", word: "zweite", hungarian: "második", due: hoursAgo(2) });
  await startStudying(page);
  await grade(page, "első", correctButton);
  await grade(page, "második", correctButton);
  await expect.poll(() => answeredBy("card2")).toEqual([alice]);

  await page.goto("/settings/learning-partners");
  await page
    .getByRole("list", { name: "Learning partners", exact: true })
    .getByRole("button", { name: "Delete Alice", exact: true })
    .click();
  await page.getByRole("dialog", { name: "Confirmation", exact: true }).getByRole("button", { name: "Yes", exact: true }).click();

  await expect.poll(() => answeredBy("card2")).toEqual([null]);
  expect(await answeredBy("card1")).toEqual([null]);

  await continueStudying(page);
  await grade(page, "első", correctButton);

  await expect(cardHeading(page, "második")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, "második", correctButton);

  await expect.poll(async () => (await answeredBy("card2")).length).toBe(2);
  expect((await answeredBy("card2")).at(-1)).toBeNull();
});
