import type { Page } from "@playwright/test";
import { answerSpeech, offerVoices } from "../ai.ts";
import { createBothVoices, createReviewed, createWithAudio, expectSuccess, generateAudio } from "../audio-making.ts";
import { answerUserInfo } from "../auth.ts";
import {
  createCard,
  createLearningPartner,
  createReviewLog,
  createSource,
  deleteStudySessions,
  getCard,
  getReviewLogs,
  resetState,
  todaySession,
  todaySessionCards,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { startSessionWith } from "../study.ts";
import { accountVoices } from "../voices.ts";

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

const minute = 60 * 1000;
const hour = 60 * minute;
const day = 24 * hour;
const hoursAgo = (hours: number) => new Date(Date.now() - hours * hour);
const daysAgo = (days: number) => new Date(Date.now() - days * day);
/** For a partner's card due before the learner's: were both equally hard, the learner would get it. */
const justOverADayAgo = () => new Date(Date.now() - day - minute);

/** Goethe A1, a JSON source of vocabulary cards, with `learningPartnerId` as its partner, if any. */
async function createGoetheA1(learningPartnerId: number | null = null, cardLimit = 50): Promise<void> {
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    cardLimit,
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

/** The FSRS grades as they are stored. */
const ratings = { Again: 1, Hard: 2, Good: 3, Easy: 4 };

/** Records a grading of the card `cardId` at `review`, answered by `partner`, by default the learner (`null`). */
async function createGrading({
  cardId,
  rating,
  review,
  partner = null,
}: {
  cardId: string;
  rating: keyof typeof ratings;
  review: Date;
  partner?: number | null;
}): Promise<void> {
  await createReviewLog({
    cardId,
    rating: ratings[rating],
    review,
    learningPartnerId: partner,
    state: "LEARNING",
    due: review,
    stability: 0.4,
    difficulty: 5,
    elapsedDays: 0,
    scheduledDays: 0,
  });
}

/** Opens the study page of goethe-a1 and starts its session. */
async function startStudying(page: Page): Promise<void> {
  await page.goto("/sources/goethe-a1/study");
  await startButton(page).click();
}

/**
 * The person whose turn is shown, once it is one of the two: the learner, by
 * the first name `learner`, or `partner`.
 */
async function turnOf(page: Page, partner: string, learner = "Test"): Promise<string> {
  await expect(turnIndicator(page)).toHaveText(new RegExp(`^(${learner}|${partner})$`));
  return turnIndicator(page).innerText();
}

/** The one of the learner ("Test") and `partner` who is not `person`. */
const other = (person: string, partner: string) => (person === partner ? "Test" : partner);

/**
 * Two equally hard cards in the order they are studied: the learner takes the
 * card due `earlier`, `partner` the one due `later`, and `starter` goes first.
 */
const asTaken = <T>(starter: string, partner: string, earlier: T, later: T): [T, T] =>
  starter === partner ? [later, earlier] : [earlier, later];

/** Opens the study page of goethe-a1 and starts its session with `starter` taking the first card. */
const startStudyingWith = (page: Page, starter: string) => startSessionWith(page, "goethe-a1", starter);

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

/** Gives goethe-a1 `partner` as its learning partner, or none for "None", in the Edit Source dialog of the Sources page. */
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

/** The partners the Learning Partners page lists. */
const partnerList = (page: Page) => page.getByRole("list", { name: "Learning partners", exact: true });

/** Adds the learning partner `name` on the Learning Partners page. */
async function addPartner(page: Page, name: string): Promise<void> {
  await page.goto("/settings/learning-partners");
  await page.getByRole("textbox", { name: "Partner name", exact: true }).fill(name);
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(partnerList(page).getByText(name, { exact: true })).toBeVisible();
}

/** Deletes the learning partner `name` on the Learning Partners page, confirming with "Yes". */
async function deletePartner(page: Page, name: string): Promise<void> {
  await page.goto("/settings/learning-partners");
  const deleteButton = partnerList(page).getByRole("button", { name: `Delete ${name}`, exact: true });
  await deleteButton.click();
  await page.getByRole("dialog", { name: "Confirmation", exact: true }).getByRole("button", { name: "Yes", exact: true }).click();
  await expect(deleteButton).toHaveCount(0);
}

test("turns alternate between the learner and the partner, also after a reload", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "erste-elso", word: "erste", hungarian: "első", due: hoursAgo(2) });
  await createVocabularyCard({ id: "zweite-masodik", word: "zweite", hungarian: "második", due: hoursAgo(1) });

  await startStudying(page);

  const starter = await turnOf(page, "Alice");
  const [first, second] = asTaken(starter, "Alice", "első", "második");
  await expect(cardHeading(page, first)).toBeVisible();

  await page.reload();
  await continueButton(page).click();

  await expect(cardHeading(page, first)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(starter);

  await grade(page, first, correctButton);

  await expect(cardHeading(page, second)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(other(starter, "Alice"));
});

/** The nouns "eins", "zwei", "drei" and "vier", as cards of goethe-a1. */
const numberNouns = [
  { id: "eins-egy", word: "eins", hungarian: "egy" },
  { id: "zwei-ketto", word: "zwei", hungarian: "kettő" },
  { id: "drei-harom", word: "drei", hungarian: "három" },
  { id: "vier-negy", word: "vier", hungarian: "négy" },
];

const [eins, zwei, drei] = numberNouns;

/** Adds the first `count` number nouns to goethe-a1, new and due yesterday. */
async function createNumberNouns(count: number): Promise<void> {
  const due = new Date(Date.now() - day);
  for (const noun of numberNouns.slice(0, count)) {
    await createVocabularyCard({ ...noun, due });
  }
}

/** Whose card each card of today's session of goethe-a1 is, in its order: a partner's id, or `null` for the learner. */
async function people(): Promise<(number | null)[]> {
  return (await todaySession("goethe-a1")).map(({ learningPartnerId }) => learningPartnerId);
}

/** The identifiers of the person's cards in today's session of goethe-a1, in its order. */
async function cardsOf(person: number | null): Promise<string[]> {
  return (await todaySession("goethe-a1"))
    .filter(({ learningPartnerId }) => learningPartnerId === person)
    .map(({ cardId }) => cardId);
}

/** How many of `cards` are the person's. */
const countOf = (cards: (number | null)[], person: number | null) => cards.filter((card) => card === person).length;

for (const starter of ["Test", "Partner"]) {
  test(`either person starts and the other gets the second card: ${starter} starting`, async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    await createNumberNouns(2);

    await startStudyingWith(page, starter);

    expect(await people()).toEqual(starter === "Partner" ? [partner, null] : [null, partner]);
  });

  test(`a single card goes to whoever starts: ${starter} starting`, async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    await createVocabularyCard({
      id: "allein-egyedul",
      word: "allein",
      hungarian: "egyedül",
      wordType: "ADJECTIVE",
      due: new Date(Date.now() - day),
    });

    await startStudyingWith(page, starter);

    await expect(cardHeading(page, "egyedül")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText(starter);
    expect(await todaySession("goethe-a1")).toEqual([
      { cardId: "allein-egyedul", position: 0, learningPartnerId: starter === "Partner" ? partner : null },
    ]);
  });

  test(`with an odd number of cards the starter gets the extra card: ${starter} starting`, async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    await createNumberNouns(3);

    await startStudyingWith(page, starter);

    expect(await people()).toEqual(starter === "Partner" ? [partner, null, partner] : [null, partner, null]);
  });

  test(`cards equally hard for both are shared out by due time: ${starter} starting`, async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    for (const [index, noun] of numberNouns.entries()) {
      await createVocabularyCard({ ...noun, due: new Date(Date.now() - (4 - index) * day) });
    }

    await startStudyingWith(page, starter);

    const cards = (await todaySession("goethe-a1")).map(({ cardId, learningPartnerId }) => [cardId, learningPartnerId]);
    expect(cards).toEqual(
      starter === "Partner"
        ? [
            ["vier-negy", partner],
            ["eins-egy", null],
            ["drei-harom", partner],
            ["zwei-ketto", null],
          ]
        : [
            ["eins-egy", null],
            ["vier-negy", partner],
            ["zwei-ketto", null],
            ["drei-harom", partner],
          ],
    );
  });
}

test("four cards are split two and two", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createNumberNouns(4);

  await startStudying(page);
  await turnOf(page, "Partner");

  const cards = await people();
  expect(cards).toHaveLength(4);
  expect(countOf(cards, null)).toBe(2);
  expect(countOf(cards, partner)).toBe(2);
});

test("six never-graded new cards alternate three and three", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  for (const n of [1, 2, 3, 4, 5, 6]) {
    await createVocabularyCard({
      id: `wort${n}-szo${n}`,
      word: `wort${n}`,
      hungarian: `szó${n}`,
      due: new Date(Date.now() - day),
    });
  }

  await startStudying(page);
  const [first, second] = (await turnOf(page, "Partner")) === "Partner" ? [partner, null] : [null, partner];

  expect(await people()).toEqual([first, second, first, second, first, second]);
});

test("every card of a source without a partner is the learner's", async ({ page }) => {
  await createGoetheA1();
  await createNumberNouns(2);

  await startStudying(page);

  await expect(flashcard(page)).toBeVisible();
  await expect(turnIndicator(page)).toHaveCount(0);
  expect(await people()).toEqual([null, null]);
});

test("the card limit applies when studying together", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  const ids = Array.from({ length: 60 }, (_, index) => `wort${index + 1}`);
  for (const [index, id] of ids.entries()) {
    const n = index + 1;
    const due = new Date(Date.now() - (60 - n) * day);
    await createVocabularyCard({ id, word: id, hungarian: `szó${n}`, due });
    if (n <= 50) {
      await createGrading({ cardId: id, rating: "Again", review: daysAgo(10) });
    } else {
      const review = daysAgo(2);
      await createGrading({ cardId: id, rating: "Good", review });
      await createGrading({ cardId: id, rating: "Good", review, partner });
    }
  }

  await startStudying(page);
  await turnOf(page, "Partner");

  expect((await todaySessionCards("goethe-a1")).sort()).toEqual(ids.slice(0, 50).sort());
  const cards = await people();
  expect(countOf(cards, null)).toBe(25);
  expect(countOf(cards, partner)).toBe(25);
});

test("the card one person finds harder goes to that person", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "schwierig-nehez",
    word: "schwierig",
    hungarian: "nehéz",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "leicht-konnyu",
    word: "leicht",
    hungarian: "könnyű",
    wordType: "ADJECTIVE",
    due: justOverADayAgo(),
  });
  await createGrading({ cardId: "schwierig-nehez", rating: "Again", review: daysAgo(2) });
  await createGrading({ cardId: "schwierig-nehez", rating: "Easy", review: daysAgo(2), partner });
  await createGrading({ cardId: "leicht-konnyu", rating: "Easy", review: daysAgo(2) });
  await createGrading({ cardId: "leicht-konnyu", rating: "Again", review: daysAgo(2), partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["schwierig-nehez"]);
  expect(await cardsOf(partner)).toEqual(["leicht-konnyu"]);
});

test("a card only one person has graded goes to the other", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "bekannt-ismert",
    word: "bekannt",
    hungarian: "ismert",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "unbekannt-ismeretlen",
    word: "unbekannt",
    hungarian: "ismeretlen",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createGrading({ cardId: "bekannt-ismert", rating: "Good", review: daysAgo(2) });
  await createGrading({ cardId: "unbekannt-ismeretlen", rating: "Good", review: daysAgo(2), partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["unbekannt-ismeretlen"]);
  expect(await cardsOf(partner)).toEqual(["bekannt-ismert"]);
});

test("the longer ago the grading, the harder the card", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "alt-regi",
    word: "alt",
    hungarian: "régi",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "neu-uj",
    word: "neu",
    hungarian: "új",
    wordType: "ADJECTIVE",
    due: justOverADayAgo(),
  });
  await createGrading({ cardId: "alt-regi", rating: "Hard", review: daysAgo(5) });
  await createGrading({ cardId: "alt-regi", rating: "Hard", review: daysAgo(2), partner });
  await createGrading({ cardId: "neu-uj", rating: "Hard", review: daysAgo(2) });
  await createGrading({ cardId: "neu-uj", rating: "Hard", review: daysAgo(5), partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["alt-regi"]);
  expect(await cardsOf(partner)).toEqual(["neu-uj"]);
});

test("the grade and the days since count together", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "komplex-osszetett",
    word: "komplex",
    hungarian: "összetett",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "einfach-egyszeru",
    word: "einfach",
    hungarian: "egyszerű",
    wordType: "ADJECTIVE",
    due: justOverADayAgo(),
  });
  await createGrading({ cardId: "komplex-osszetett", rating: "Again", review: daysAgo(10) });
  await createGrading({ cardId: "komplex-osszetett", rating: "Easy", review: daysAgo(2), partner });
  await createGrading({ cardId: "einfach-egyszeru", rating: "Easy", review: daysAgo(2) });
  await createGrading({ cardId: "einfach-egyszeru", rating: "Again", review: daysAgo(10), partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["komplex-osszetett"]);
  expect(await cardsOf(partner)).toEqual(["einfach-egyszeru"]);
});

test("a grading less than a day ago counts as one day", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({ ...eins, due: hoursAgo(1) });
  await createVocabularyCard({ ...zwei, due: daysAgo(1) });
  await createGrading({ cardId: "eins-egy", rating: "Again", review: hoursAgo(2) });
  await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(2), partner });
  const review = daysAgo(2);
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review });
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review, partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["eins-egy"]);
  expect(await cardsOf(partner)).toEqual(["zwei-ketto"]);
});

test("a card graded Incorrect long ago is harder than one never graded", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "neuheit-ujdonsag",
    word: "Neuheit",
    hungarian: "újdonság",
    wordType: "NOUN",
    due: daysAgo(2),
  });
  await createVocabularyCard({
    id: "altertum-okor",
    word: "Altertum",
    hungarian: "ókor",
    wordType: "NOUN",
    due: daysAgo(1),
  });
  await createGrading({ cardId: "altertum-okor", rating: "Again", review: daysAgo(50) });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["altertum-okor"]);
  expect(await cardsOf(partner)).toEqual(["neuheit-ujdonsag"]);
});

/** The moment `days` days ago in UTC at `time` ("HH:MM", UTC). */
function utcDaysAgo(days: number, time: string): Date {
  return new Date(`${daysAgo(days).toISOString().slice(0, 10)}T${time}:00Z`);
}

test("the first grading of the day counts, not a later corrected one", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "corrected-javitott",
    word: "korrigiert",
    hungarian: "javított",
    wordType: "VERB",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "easy-konnyu",
    word: "leicht",
    hungarian: "könnyű",
    wordType: "ADJECTIVE",
    due: justOverADayAgo(),
  });
  await createGrading({ cardId: "corrected-javitott", rating: "Again", review: utcDaysAgo(2, "09:00") });
  await createGrading({ cardId: "corrected-javitott", rating: "Easy", review: utcDaysAgo(2, "09:10") });
  await createGrading({ cardId: "easy-konnyu", rating: "Easy", review: utcDaysAgo(2, "09:00") });
  await createGrading({ cardId: "corrected-javitott", rating: "Easy", review: utcDaysAgo(2, "09:00"), partner });
  await createGrading({ cardId: "easy-konnyu", rating: "Easy", review: utcDaysAgo(2, "09:00"), partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["corrected-javitott"]);
  expect(await cardsOf(partner)).toEqual(["easy-konnyu"]);
});

test("only the latest day of grading counts", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({ ...eins, due: daysAgo(2) });
  await createVocabularyCard({ ...zwei, due: daysAgo(1) });
  await createGrading({ cardId: "eins-egy", rating: "Again", review: daysAgo(10) });
  await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(2) });
  await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(4), partner });
  const review = daysAgo(2);
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review });
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review, partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["zwei-ketto"]);
  expect(await cardsOf(partner)).toEqual(["eins-egy"]);
});

/** The moment `days` days ago in Budapest at `time` ("HH:MM", Budapest time). */
function budapestDaysAgo(days: number, time: string): Date {
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat("en", { timeZone: "Europe/Budapest", ...options });
  const today = Object.fromEntries(
    format({ year: "numeric", month: "2-digit", day: "2-digit" })
      .formatToParts(new Date())
      .map(({ type, value }) => [type, value]),
  );
  const midnight = Date.parse(`${today.year}-${today.month}-${today.day}T00:00:00Z`);
  const date = new Date(midnight - days * day).toISOString().slice(0, 10);
  // Clocks change at 01:00 UTC, never between a time near midnight read as UTC and as Budapest time.
  const offset = format({ timeZoneName: "longOffset" })
    .formatToParts(new Date(`${date}T${time}:00Z`))
    .find(({ type }) => type === "timeZoneName")!
    .value.replace("GMT", "");
  return new Date(`${date}T${time}:00${offset}`);
}

test.describe("for a learner in Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("gradings around the learner's midnight can be of the same day", async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    await createVocabularyCard({ ...eins, due: daysAgo(1) });
    await createVocabularyCard({ ...zwei, due: daysAgo(2) });
    await createGrading({ cardId: "eins-egy", rating: "Again", review: budapestDaysAgo(3, "23:30") });
    await createGrading({ cardId: "eins-egy", rating: "Good", review: budapestDaysAgo(2, "00:30") });
    await createGrading({ cardId: "eins-egy", rating: "Good", review: budapestDaysAgo(2, "00:30"), partner });
    await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(5) });
    await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(2), partner });

    await startStudying(page);
    await turnOf(page, "Partner");

    expect(await cardsOf(null)).toEqual(["eins-egy"]);
    expect(await cardsOf(partner)).toEqual(["zwei-ketto"]);
  });

  test("a new day of grading starts at midnight UTC", async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    await createVocabularyCard({ ...eins, due: daysAgo(2) });
    await createVocabularyCard({ ...zwei, due: daysAgo(1) });
    await createGrading({ cardId: "eins-egy", rating: "Again", review: utcDaysAgo(3, "23:30") });
    await createGrading({ cardId: "eins-egy", rating: "Good", review: utcDaysAgo(2, "00:30") });
    await createGrading({ cardId: "eins-egy", rating: "Good", review: utcDaysAgo(2, "00:30"), partner });
    await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(5) });
    await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(2), partner });

    await startStudying(page);
    await turnOf(page, "Partner");

    expect(await cardsOf(null)).toEqual(["zwei-ketto"]);
    expect(await cardsOf(partner)).toEqual(["eins-egy"]);
  });
});

test("another partner's gradings do not count for the learner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  const bob = await createLearningPartner("Bob");
  await createGoetheA1(alice);
  await createVocabularyCard({ ...eins, due: daysAgo(2) });
  await createVocabularyCard({ ...zwei, due: daysAgo(1) });
  const review = daysAgo(5);
  await createGrading({ cardId: "eins-egy", rating: "Good", review });
  await createGrading({ cardId: "eins-egy", rating: "Good", review, partner: alice });
  await createGrading({ cardId: "eins-egy", rating: "Again", review: daysAgo(4), partner: bob });
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(5) });
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(2), partner: alice });

  await startStudying(page);
  await turnOf(page, "Alice");

  expect(await cardsOf(null)).toEqual(["zwei-ketto"]);
  expect(await cardsOf(alice)).toEqual(["eins-egy"]);
});

test("another partner's gradings do not count for the source's partner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  const bob = await createLearningPartner("Bob");
  await createGoetheA1(alice);
  await createVocabularyCard({ ...eins, due: daysAgo(1) });
  await createVocabularyCard({ ...zwei, due: daysAgo(2) });
  await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(7) });
  await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(5), partner: alice });
  await createGrading({ cardId: "eins-egy", rating: "Again", review: daysAgo(4), partner: bob });
  const review = daysAgo(2);
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review });
  await createGrading({ cardId: "zwei-ketto", rating: "Good", review, partner: alice });

  await startStudying(page);
  await turnOf(page, "Alice");

  expect(await cardsOf(null)).toEqual(["eins-egy"]);
  expect(await cardsOf(alice)).toEqual(["zwei-ketto"]);
});

test("gradings from studying alone count for the learner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1();
  await createVocabularyCard({ ...eins, due: daysAgo(2) });
  await createVocabularyCard({ ...zwei, due: daysAgo(1) });
  await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(2) });

  await givePartner(page, "Alice");
  await startStudying(page);
  await turnOf(page, "Alice");

  expect(await cardsOf(null)).toEqual(["zwei-ketto"]);
  expect(await cardsOf(alice)).toEqual(["eins-egy"]);
});

test("the even split comes before the preference", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createNumberNouns(4);
  for (const { id } of numberNouns) {
    await createGrading({ cardId: id, rating: "Again", review: daysAgo(2) });
    await createGrading({ cardId: id, rating: "Easy", review: daysAgo(2), partner });
  }

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toHaveLength(2);
  expect(await cardsOf(partner)).toHaveLength(2);
});

test("of equal differences the harder card ranks first", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({ ...eins, due: daysAgo(2) });
  await createVocabularyCard({ ...zwei, due: daysAgo(1) });
  const review = daysAgo(2);
  await createGrading({ cardId: "eins-egy", rating: "Again", review });
  await createGrading({ cardId: "eins-egy", rating: "Again", review, partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["zwei-ketto"]);
  expect(await cardsOf(partner)).toEqual(["eins-egy"]);
});

test("each person starts with the hardest of their cards", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createVocabularyCard({
    id: "schwerste-legnehezebb",
    word: "schwerste",
    hungarian: "legnehezebb",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "mittel-kozepes",
    word: "mittel",
    hungarian: "közepes",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "schwerste_p-legnehezebb_p",
    word: "schwerste_p",
    hungarian: "legnehezebb_p",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createVocabularyCard({
    id: "mittel_p-kozepes_p",
    word: "mittel_p",
    hungarian: "közepes_p",
    wordType: "ADJECTIVE",
    due: daysAgo(1),
  });
  await createGrading({ cardId: "schwerste-legnehezebb", rating: "Again", review: daysAgo(10) });
  await createGrading({ cardId: "schwerste-legnehezebb", rating: "Easy", review: daysAgo(2), partner });
  await createGrading({ cardId: "mittel-kozepes", rating: "Hard", review: daysAgo(5) });
  await createGrading({ cardId: "mittel-kozepes", rating: "Good", review: daysAgo(2), partner });
  await createGrading({ cardId: "schwerste_p-legnehezebb_p", rating: "Easy", review: daysAgo(2) });
  await createGrading({ cardId: "schwerste_p-legnehezebb_p", rating: "Again", review: daysAgo(10), partner });
  await createGrading({ cardId: "mittel_p-kozepes_p", rating: "Good", review: daysAgo(2) });
  await createGrading({ cardId: "mittel_p-kozepes_p", rating: "Hard", review: daysAgo(5), partner });

  await startStudying(page);
  await turnOf(page, "Partner");

  expect(await cardsOf(null)).toEqual(["schwerste-legnehezebb", "mittel-kozepes"]);
  expect(await cardsOf(partner)).toEqual(["schwerste_p-legnehezebb_p", "mittel_p-kozepes_p"]);
});

test("a harder card that is due later is left out", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner, 2);
  const inReview = { state: "REVIEW", reps: 3, stability: 10, difficulty: 5 };
  await createVocabularyCard({ ...eins, ...inReview, due: daysAgo(3) });
  await createVocabularyCard({ ...zwei, ...inReview, due: daysAgo(2) });
  await createVocabularyCard({ ...drei, ...inReview, due: daysAgo(1) });
  for (const person of [null, partner]) {
    await createGrading({ cardId: "eins-egy", rating: "Good", review: daysAgo(5), partner: person });
    await createGrading({ cardId: "zwei-ketto", rating: "Good", review: daysAgo(5), partner: person });
    await createGrading({ cardId: "drei-harom", rating: "Again", review: daysAgo(10), partner: person });
  }

  await startStudying(page);
  await turnOf(page, "Partner");

  expect((await todaySessionCards("goethe-a1")).sort()).toEqual(["eins-egy", "zwei-ketto"]);
  expect(await cardsOf(null)).toHaveLength(1);
  expect(await cardsOf(partner)).toHaveLength(1);
});

test("a card keeps its person when skipped or graded Incorrect", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "eins", word: "eins", hungarian: "eins-hu", due: hoursAgo(3) });
  await createVocabularyCard({ id: "zwei", word: "zwei", hungarian: "zwei-hu", due: hoursAgo(2) });
  await createVocabularyCard({ id: "drei", word: "drei", hungarian: "drei-hu", due: hoursAgo(1) });

  await startStudying(page);

  const starter = await turnOf(page, "Alice");
  const [first, second] = asTaken(starter, "Alice", "eins-hu", "drei-hu");
  await expect(cardHeading(page, first)).toBeVisible();

  await grade(page, first, incorrectButton);

  await expect(cardHeading(page, second)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(other(starter, "Alice"));

  await revealCard(page, second);
  await page.getByRole("button", { name: "Card actions", exact: true }).click();
  await page.getByRole("menuitem", { name: "Skip Card", exact: true }).click();

  await expect(cardHeading(page, "zwei-hu")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(starter);

  await grade(page, "zwei-hu", incorrectButton);

  await expect(cardHeading(page, first)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(starter);

  await grade(page, first, incorrectButton);

  await expect(cardHeading(page, second)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(other(starter, "Alice"));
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
  const starter = await turnOf(page, "Alice");
  const [first, second] = asTaken(starter, "Alice", "első", "második");
  await grade(page, first, correctButton);
  await expect(cardHeading(page, second)).toBeVisible();
  const next = await turnOf(page, "Alice");

  expect([starter, next].sort()).toEqual(["Alice", "Test"]);
});

test("the learner's turn shows their first name, else the first word of their name, else Me", async ({
  page,
  context,
}) => {
  for (const { userInfo, firstName } of [
    {
      userInfo: { email: "anna@example.com", additionalClaims: { given_name: "Anna", name: "Anna Maria Schmidt" } },
      firstName: "Anna",
    },
    { userInfo: { email: "lena@example.com", additionalClaims: { name: "Lena Krause" } }, firstName: "Lena" },
    { userInfo: {}, firstName: "Me" },
  ]) {
    // Each learner starts a session of new cards.
    await resetState();
    const alice = await createLearningPartner("Alice");
    await createGoetheA1(alice);
    await createVocabularyCard({ id: "erste-elso", word: "erste", hungarian: "első", due: hoursAgo(2) });
    await createVocabularyCard({ id: "zweite-masodik", word: "zweite", hungarian: "második", due: hoursAgo(1) });
    await answerUserInfo(context, userInfo);

    await startStudying(page);
    const starter = await turnOf(page, "Alice", firstName);
    const [first, second] = asTaken(starter, "Alice", "első", "második");
    await grade(page, first, correctButton);
    await expect(cardHeading(page, second)).toBeVisible();
    const next = await turnOf(page, "Alice", firstName);

    expect([starter, next].sort()).toEqual(["Alice", firstName].sort());
  }
});

test("changing the source's partner does not change today's turns", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createLearningPartner("Bob");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "erste-elso", word: "erste", hungarian: "első", due: hoursAgo(2) });
  await createVocabularyCard({ id: "zweite-masodik", word: "zweite", hungarian: "második", due: hoursAgo(1) });
  await startStudying(page);
  const starter = await turnOf(page, "Alice");
  const [first, second] = asTaken(starter, "Alice", "első", "második");
  await expect(cardHeading(page, first)).toBeVisible();

  await givePartner(page, "Bob");
  await continueStudying(page);
  await grade(page, first, correctButton);

  await expect(cardHeading(page, second)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(other(starter, "Alice"));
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

for (const starter of ["Test", "Alice"]) {
  test(`each grading remembers who answered: ${starter} starting`, async ({ page }) => {
    const alice = await createLearningPartner("Alice");
    await createGoetheA1(alice);
    await createVocabularyCard({ id: "card1", word: "erste", hungarian: "első", due: hoursAgo(2) });
    await createVocabularyCard({ id: "card2", word: "zweite", hungarian: "második", due: hoursAgo(1) });
    const [first, second] = asTaken(starter, "Alice", "első", "második");

    await startStudyingWith(page, starter);

    await expect(cardHeading(page, first)).toBeVisible();
    await expect(turnIndicator(page)).toHaveText(starter);

    await grade(page, first, correctButton);

    await expect(turnIndicator(page)).toHaveText(other(starter, "Alice"));
    await expect(cardHeading(page, second)).toBeVisible();
    // The first grading is the starter's, of the starter's card.
    expect([await answeredBy("card1"), await answeredBy("card2")]).toEqual(
      starter === "Alice" ? [[], [alice]] : [[null], []],
    );

    await grade(page, second, correctButton);

    await expect
      .poll(async () => [await answeredBy("card1"), await answeredBy("card2")])
      .toEqual([[null], [alice]]);
    expect((await getCard("card1"))?.state).toBe("LEARNING");
    expect((await getCard("card2"))?.state).toBe("LEARNING");
  });
}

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
  const starter = await turnOf(page, "Alice");
  const [first, second] = asTaken(starter, "Alice", "első", "második");
  await grade(page, first, correctButton);
  await grade(page, second, correctButton);
  await expect
    .poll(async () => [await answeredBy("card1"), await answeredBy("card2")])
    .toEqual([[null], [alice]]);

  await deletePartner(page, "Alice");

  await expect
    .poll(async () => [await answeredBy("card1"), await answeredBy("card2")])
    .toEqual([[null], [null]]);

  await continueStudying(page);

  await expect(cardHeading(page, first)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, first, correctButton);

  await expect(cardHeading(page, second)).toBeVisible();
  await expect(turnIndicator(page)).toHaveText("Test");

  await grade(page, second, correctButton);

  const [, secondId] = asTaken(starter, "Alice", "card1", "card2");
  await expect.poll(() => answeredBy(secondId)).toEqual([null, null]);
});

test("a partner's grading is still theirs after the session was discarded", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni", wordType: "VERB" });
  await startStudyingWith(page, "Alice");
  await revealCard(page, "tanulni");

  await deleteStudySessions("goethe-a1");
  await correctButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  expect(await answeredBy("lernen-tanulni")).toEqual([alice]);
});

test("a deleted partner's grading is the learner's after the session was discarded", async ({ page, context }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni", wordType: "VERB" });
  await startStudyingWith(page, "Alice");
  await revealCard(page, "tanulni");

  await deletePartner(await context.newPage(), "Alice");
  await deleteStudySessions("goethe-a1");
  await correctButton(page).click();

  await expect(allCaughtUp(page)).toBeVisible();
  expect(await answeredBy("lernen-tanulni")).toEqual([null]);
});

/** The noun wort`n`, translated as "szó`n`", as a new card of goethe-a1 due at `due`. */
async function createWort(n: number, due: Date): Promise<void> {
  await createVocabularyCard({ id: `wort${n}-szo${n}`, word: `wort${n}`, hungarian: `szó${n}`, due });
}

/** The verb "lernen", as the only card of goethe-a1, by default new and due now. */
async function createLernen(card: Partial<Parameters<typeof createVocabularyCard>[0]> = {}): Promise<void> {
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni", wordType: "VERB", ...card });
}

/** The learning state of lernen-tanulni, its step (0 is the first) and how long after its last grading it is due. */
async function lernenStep(): Promise<{ state: string; step: number; dueAfter: number }> {
  const card = await getCard("lernen-tanulni");
  if (!card?.lastReview) throw new Error("lernen-tanulni was never graded");
  return { state: card.state, step: card.learningSteps, dueAfter: card.due.getTime() - card.lastReview.getTime() };
}

const firstStep = { state: "LEARNING", step: 0, dueAfter: minute };
const secondStep = { state: "LEARNING", step: 1, dueAfter: 10 * minute };

for (const starter of ["Test", "Partner"]) {
  test(`a new card answered Correct goes to the other person: ${starter} starting`, async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    const yesterday = new Date(Date.now() - day);
    await createWort(1, yesterday);
    await createWort(2, yesterday);

    const [first, second] = asTaken(starter, "Partner", 1, 2);
    await startStudyingWith(page, starter);
    await grade(page, `szó${first}`, correctButton);

    await expect(cardHeading(page, `szó${second}`)).toBeVisible();
    const otherPerson = starter === "Partner" ? null : partner;
    expect(await todaySession("goethe-a1")).toEqual([
      { cardId: `wort${second}-szo${second}`, position: 1, learningPartnerId: otherPerson },
      { cardId: `wort${first}-szo${first}`, position: 2, learningPartnerId: otherPerson },
    ]);
  });

  test(`a card that has changed hands keeps its new person: ${starter} starting`, async ({ page }) => {
    const partner = await createLearningPartner("Partner");
    await createGoetheA1(partner);
    await createWort(1, new Date(Date.now() - day));

    await startStudyingWith(page, starter);
    await grade(page, "szó1", correctButton);

    const otherPerson = starter === "Partner" ? null : partner;
    await expect(cardHeading(page, "szó1")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText(other(starter, "Partner"));
    expect(await todaySession("goethe-a1")).toEqual([
      { cardId: "wort1-szo1", position: 1, learningPartnerId: otherPerson },
    ]);
    expect((await getCard("wort1-szo1"))?.state).toBe("LEARNING");

    await grade(page, "szó1", incorrectButton);

    expect(await todaySession("goethe-a1")).toEqual([
      { cardId: "wort1-szo1", position: 2, learningPartnerId: otherPerson },
    ]);
  });
}

test("a new card answered Incorrect keeps its person", async ({ page }) => {
  const partner = await createLearningPartner("Partner");
  await createGoetheA1(partner);
  await createWort(1, new Date(Date.now() - day));

  await startStudying(page);
  const person = await turnOf(page, "Partner");
  await grade(page, "szó1", incorrectButton);

  await expect(cardHeading(page, "szó1")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(person);
  expect(await todaySession("goethe-a1")).toEqual([
    { cardId: "wort1-szo1", position: 1, learningPartnerId: person === "Partner" ? partner : null },
  ]);
});

test("a new card first answered Incorrect changes hands when answered Correct", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createGoetheA1(alice);
  await createLernen();

  await startStudying(page);
  const person = await turnOf(page, "Alice");
  await grade(page, "tanulni", incorrectButton);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(person);

  await grade(page, "tanulni", correctButton);

  await expect(cardHeading(page, "tanulni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(other(person, "Alice"));
});

for (const starter of ["Test", "Alice"]) {
  test(`a new card changes hands with the source's partner at the time of grading: ${starter} starting`, async ({
    page,
  }) => {
    const alice = await createLearningPartner("Alice");
    await createLearningPartner("Bob");
    await createGoetheA1(alice);
    await createLernen();
    await startStudyingWith(page, starter);

    await givePartner(page, "Bob");
    await continueStudying(page);
    await expect(turnIndicator(page)).toHaveText(starter);
    await grade(page, "tanulni", correctButton);

    await expect(cardHeading(page, "tanulni")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText(starter === "Test" ? "Bob" : "Test");
  });

  test(`a new card stays the learner's after the partner is deleted, also with a later partner: ${starter} starting`, async ({
    page,
  }) => {
    const alice = await createLearningPartner("Alice");
    await createGoetheA1(alice);
    await createLernen();
    await startStudyingWith(page, starter);

    await deletePartner(page, "Alice");
    await continueStudying(page);
    await grade(page, "tanulni", correctButton);

    await expect(cardHeading(page, "tanulni")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText("Test");
    expect(await lernenStep()).toEqual(secondStep);

    await grade(page, "tanulni", incorrectButton);

    await expect(cardHeading(page, "tanulni")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText("Test");
    expect(await lernenStep()).toEqual(firstStep);

    await addPartner(page, "Bob");
    await givePartner(page, "Bob");
    await continueStudying(page);
    await grade(page, "tanulni", correctButton);

    await expect(cardHeading(page, "tanulni")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText("Test");
    expect(await lernenStep()).toEqual(secondStep);
  });

  test(`a card that was not new when the session started keeps its person: ${starter} starting`, async ({ page }) => {
    const alice = await createLearningPartner("Alice");
    await createGoetheA1(alice);
    await createLernen({
      state: "LEARNING",
      learningSteps: 0,
      stability: 0.4,
      difficulty: 5,
      reps: 1,
      lastReview: new Date(Date.now() - 5 * minute),
      due: new Date(Date.now() - 4 * minute),
    });

    await startStudyingWith(page, starter);
    await grade(page, "tanulni", correctButton);

    await expect(cardHeading(page, "tanulni")).toBeVisible();
    await expect(turnIndicator(page)).toHaveText(starter);
    expect(await lernenStep()).toEqual(secondStep);
    expect(await todaySessionCards("goethe-a1")).toEqual(["lernen-tanulni"]);
  });
}

const lesen = {
  id: "lesen",
  word: "lesen",
  hungarian: "olvasni",
  state: "REVIEW",
  stability: 10,
  difficulty: 5,
  reps: 3,
  lastReview: daysAgo(3),
  due: daysAgo(1),
};
const sprechen = { id: "sprechen", word: "sprechen", hungarian: "beszélni", due: daysAgo(1) };
const verstehen = { id: "verstehen", word: "verstehen", hungarian: "érteni", due: daysAgo(1) };
const verstehenDueEarlier = { ...verstehen, due: daysAgo(2) };

/**
 * Adds goethe-a1 with `learningPartnerId` as its partner, if any, holding lesen,
 * ready to study, and the `reviewed` cards, whose audio can be made.
 */
async function createJoinable(learningPartnerId: number | null, reviewed: (typeof verstehen)[]): Promise<void> {
  await offerVoices(accountVoices);
  await answerSpeech();
  await createBothVoices();
  await createGoetheA1(learningPartnerId);
  await createWithAudio(lesen);
  for (const card of reviewed) await createReviewed(card);
}

/** Starts today's session of goethe-a1, shared with `partner` and holding only lesen, and returns its cards. */
async function startWithLesen(page: Page, partner: string) {
  await startStudying(page);
  await turnOf(page, partner);
  const session = await todaySession("goethe-a1");
  expect(session.map(({ cardId }) => cardId)).toEqual(["lesen"]);
  return session;
}

/** Has the audio of all `count` reviewed cards made, after which they have joined today's session. */
async function haveCardsJoin(page: Page, count: number): Promise<void> {
  await generateAudio(page, count);
  await expectSuccess(page, count);
}

test("a single joining card goes to either person", async ({ page }) => {
  // Who gets the card is drawn at random, so cards join until each person got one.
  test.slow();
  const recipients = new Set<string>();
  for (let attempt = 0; attempt < 20 && recipients.size < 2; attempt++) {
    await resetState();
    const alice = await createLearningPartner("Alice");
    await createJoinable(alice, [verstehen]);
    const started = await startWithLesen(page, "Alice");

    await haveCardsJoin(page, 1);

    const session = await todaySession("goethe-a1");
    const person = session.at(-1)!.learningPartnerId;
    expect([null, alice]).toContain(person);
    expect(session).toEqual([...started, { cardId: "verstehen", position: 1, learningPartnerId: person }]);
    recipients.add(person === alice ? "Alice" : "Test");
  }
  expect([...recipients].sort()).toEqual(["Alice", "Test"]);
});

test("joining cards are shared with the source's partner at that moment", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  const bob = await createLearningPartner("Bob");
  await createJoinable(alice, [sprechen, verstehenDueEarlier]);
  const started = await startWithLesen(page, "Alice");

  await givePartner(page, "Bob");
  await haveCardsJoin(page, 2);

  const session = await todaySession("goethe-a1");
  expect(session).toHaveLength(3);
  expect(session[0]).toEqual(started[0]);
  // In either order, so whose they are is compared person by person.
  expect((await cardsOf(null)).filter((id) => id !== "lesen")).toEqual(["sprechen"]);
  expect((await cardsOf(bob)).filter((id) => id !== "lesen")).toEqual(["verstehen"]);
});

test("two joining cards are shared out", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createJoinable(alice, [sprechen, verstehenDueEarlier]);
  const started = await startWithLesen(page, "Alice");

  await haveCardsJoin(page, 2);

  const session = await todaySession("goethe-a1");
  expect(session).toHaveLength(3);
  expect(session[0]).toEqual(started[0]);
  // In either order, so whose they are is compared person by person.
  expect((await cardsOf(null)).filter((id) => id !== "lesen")).toEqual(["sprechen"]);
  expect((await cardsOf(alice)).filter((id) => id !== "lesen")).toEqual(["verstehen"]);
});

test("joining cards are the learner's once the source has no partner", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createJoinable(alice, [sprechen, verstehenDueEarlier]);
  const started = await startWithLesen(page, "Alice");

  await givePartner(page, "None");
  await haveCardsJoin(page, 2);

  expect(await todaySession("goethe-a1")).toEqual([
    ...started,
    { cardId: "sprechen", position: 1, learningPartnerId: null },
    { cardId: "verstehen", position: 2, learningPartnerId: null },
  ]);
});

test("cards joining a session studied alone are the learner's", async ({ page }) => {
  await createLearningPartner("Alice");
  await createJoinable(null, [sprechen, verstehenDueEarlier]);
  await startStudying(page);
  await expect(cardHeading(page, "olvasni")).toBeVisible();
  expect(await todaySessionCards("goethe-a1")).toEqual(["lesen"]);

  await givePartner(page, "Alice");
  await haveCardsJoin(page, 2);

  expect(await todaySession("goethe-a1")).toEqual([
    { cardId: "lesen", position: 0, learningPartnerId: null },
    { cardId: "sprechen", position: 1, learningPartnerId: null },
    { cardId: "verstehen", position: 2, learningPartnerId: null },
  ]);

  await continueStudying(page);

  await expect(cardHeading(page, "olvasni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveCount(0);
});

test("a new card that joined later changes hands", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createJoinable(alice, [verstehen]);
  await startWithLesen(page, "Alice");
  await grade(page, "olvasni", correctButton);
  await expect(allCaughtUp(page)).toBeVisible();

  await haveCardsJoin(page, 1);
  await continueStudying(page);

  await expect(cardHeading(page, "érteni")).toBeVisible();
  const person = await turnOf(page, "Alice");

  await grade(page, "érteni", correctButton);

  await expect(cardHeading(page, "érteni")).toBeVisible();
  await expect(turnIndicator(page)).toHaveText(other(person, "Alice"));
});
