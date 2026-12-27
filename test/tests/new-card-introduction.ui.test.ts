import type { Locator, Page } from "@playwright/test";
import {
  edges,
  expectNoSidewaysScrolling,
  expectPageFillsScreen,
  pressRemoteKey,
  tableData,
  textLines,
} from "../app.ts";
import {
  createGrammarCard,
  createPictures,
  createSentenceCard,
  createVocabularyCard,
  greenPictureId,
} from "../cards.ts";
import {
  createCard,
  createLearningPartner,
  createSource,
  deleteStudySessions,
  getCard,
  getReviewLogs,
  getSource,
  todaySession,
} from "../db.ts";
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
/** The area in which a table too high for the screen scrolls. */
const previewArea = (page: Page) => page.getByRole("region", { name: "New cards preview", exact: true });
const profileMenu = (page: Page) => page.getByRole("button", { name: "Profile menu", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const pomodoro = (page: Page) => page.getByRole("progressbar", { name: "Study Pomodoro", exact: true });
const turnIndicator = (page: Page) => page.getByRole("status", { name: "Current turn", exact: true });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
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
/** Goethe A1 with vocabulary cards. */
const goetheA1Words = { ...goetheA1, cardTypes: "VOCABULARY" };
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

/** The two cells of the only row of a preview of one card. */
const onlyRow = (page: Page) => {
  const cells = newCards(page, 1).getByRole("cell");
  return { front: cells.nth(0), back: cells.nth(1) };
};

const egy = { front: "egy", back: "eins" };
const ketto = { front: "kettő", back: "zwei" };

test("previews only the session's new cards before studying", async ({ page }) => {
  await createSource({ ...goetheA1Words, cardLimit: 50, newCardLimit: 1 });
  await createVocabularyCard({
    id: "intro-new",
    word: "lernen",
    hungarian: "tanulni",
    english: "learn",
    due: new Date("2020-01-01T00:00:00Z"),
  });
  await createVocabularyCard({ id: "intro-limited", word: "Excluded new word", due: new Date("2020-01-02T00:00:00Z") });
  await createVocabularyCard({
    id: "intro-review",
    word: "Review word",
    hungarian: "ismétlés",
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    due: localTime(-1, 10),
    lastReview: hoursAgo(10 * 24),
  });

  await startStudying(page, "goethe-a1");

  await expect(previewHeading(page)).toBeVisible();
  await expect(
    page.getByText("Read both sides before you begin. These are the new cards in today's study queue.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(newCards(page, 1).getByRole("row")).toHaveCount(2);
  await expect.poll(() => textLines(onlyRow(page).front)).toEqual(["lernen"]);
  await expect.poll(() => textLines(onlyRow(page).back)).toEqual(["tanulni", "learn"]);
  await expect(page.getByText("Excluded new word")).toHaveCount(0);
  await expect(page.getByText("Review word")).toHaveCount(0);
  await expect(flashcard(page)).toHaveCount(0);
  await expect(pomodoro(page)).toHaveCount(0);

  await continueToStudy(page).click();

  await expect(flashcard(page)).toContainText("ismétlés");
  await expect(page.getByRole("table")).toHaveCount(0);
  await expect(pomodoro(page)).toBeVisible();

  await reloadAndContinue(page);

  await expect.poll(() => textLines(onlyRow(page).front)).toEqual(["lernen"]);
});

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

/**
 * Starts today's session of Goethe A1 with the card of `partnerId`, or of the
 * learner (`null`), first. Who starts is drawn at random and the preview does
 * not show it, so while it is someone else the session is removed and started
 * again.
 */
async function startPreviewWith(page: Page, partnerId: number | null): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt++) {
    await deleteStudySessions("goethe-a1");
    await startStudying(page, "goethe-a1");
    await expect(previewHeading(page)).toBeVisible();
    const [first] = await todaySession("goethe-a1");
    if (first.learningPartnerId === partnerId) return;
  }
  throw new Error("The wanted person started none of 20 sessions");
}

const erste = { front: "erste", back: "első" };
const zweite = { front: "zweite", back: "második" };

for (const { starter, listed } of [
  { starter: "Test", listed: [erste, zweite] },
  { starter: "Alice", listed: [zweite, erste] },
]) {
  test(`studying together previews both people's new cards: ${starter} starting`, async ({ page }) => {
    const alice = await createLearningPartner("Alice");
    await createSource({ ...goetheA1Words, learningPartnerId: alice });
    await createVocabularyCard({ id: "card1", word: "erste", hungarian: "első", due: hoursAgo(2) });
    await createVocabularyCard({ id: "card2", word: "zweite", hungarian: "második", due: hoursAgo(1) });

    await startPreviewWith(page, starter === "Alice" ? alice : null);

    await expectPreviewed(page, listed);
    await expect(turnIndicator(page)).toHaveCount(0);

    await continueToStudy(page).click();

    await expect(flashcard(page)).toContainText(listed[0].back);
    await expect(turnIndicator(page)).toHaveText(starter);
  });
}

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

/** Sets "New card introduction" of Goethe A1 on the Sources page, and waits until it is stored as `stored`. */
async function setIntroduction(page: Page, introduction: string, stored: string): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Actions for Goethe A1", exact: true }).click();
  await page.getByRole("menuitem", { name: "Edit", exact: true }).click();
  const editDialog = page.getByRole("dialog", { name: "Edit Source", exact: true });
  await editDialog.getByRole("combobox", { name: "New card introduction", exact: true }).click();
  await page.getByRole("option", { name: introduction, exact: true }).click();
  await editDialog.getByRole("button", { name: "Update", exact: true }).click();
  await expect(editDialog).toHaveCount(0);
  await expect.poll(async () => (await getSource("goethe-a1"))?.newCardIntroduction).toBe(stored);
}

test("changing the introduction applies to today's session", async ({ page }) => {
  await createSource({ ...goetheA1, newCardIntroduction: "DIRECT" });
  await createGoetheCard({ id: "eins-egy", frontText: "egy", backText: "eins" });
  await startStudying(page, "goethe-a1");
  await expect(flashcard(page)).toContainText("egy");

  await setIntroduction(page, "Preview new cards in a table", "TABLE");
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();

  await expectPreviewed(page, [egy]);

  await setIntroduction(page, "Start studying immediately", "DIRECT");
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();

  await expect(flashcard(page)).toContainText("egy");
  await expect(page.getByRole("table")).toHaveCount(0);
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

test("the preview table has two columns and counts its cards", async ({ page }) => {
  await createSource(goetheA1Words);
  const due = new Date();
  await createVocabularyCard({ id: "lernen-tanulni", word: "lernen", hungarian: "tanulni", due });
  await createVocabularyCard({ id: "warten-varni", word: "warten", hungarian: "várni", due });

  await startStudying(page, "goethe-a1");

  const table = newCards(page, 2);
  const name = page.getByRole("heading", { name: "Today's new cards (2)", exact: true });
  await expect(name).toBeVisible();
  expect((await edges(name)).bottom).toBeLessThanOrEqual((await edges(table)).top);
  await expect(table.getByRole("columnheader")).toHaveText(["German / Front", "Translation / Back"]);
  await expectPreviewed(page, [
    { front: "lernen", back: "tanulni" },
    { front: "warten", back: "várni" },
  ]);
});

test("previews a vocabulary card with all its examples", async ({ page }) => {
  await createPictures();
  await createSource(goetheA1Words);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    gender: "NEUTER",
    forms: ["fährt ab", "fuhr ab"],
    hungarian: "elindulni",
    english: "to leave",
    swissGerman: "abfahra",
    examples: [
      {
        german: "Wir fahren um zwölf Uhr ab.",
        hungarian: "Tizenkét órakor indulunk.",
        english: "We leave at twelve.",
      },
      {
        german: "Wann fährt der Zug ab?",
        hungarian: "Mikor indul a vonat?",
        english: "When does the train leave?",
        chosen: true,
        pictures: [{ id: greenPictureId, favourite: true }],
      },
    ],
  });

  await startStudying(page, "goethe-a1");

  const { front, back } = onlyRow(page);
  await expect
    .poll(() => textLines(front))
    .toEqual(["abfahren", "Wir fahren um zwölf Uhr ab.", "Wann fährt der Zug ab?"]);
  await expect
    .poll(() => textLines(back))
    .toEqual([
      "elindulni",
      "to leave",
      "Tizenkét órakor indulunk.",
      "We leave at twelve.",
      "Mikor indul a vonat?",
      "When does the train leave?",
    ]);
  // The word stands out from its sentences.
  const [word, sentence] = await Promise.all(
    ["abfahren", "Wir fahren um zwölf Uhr ab."].map((text) =>
      front.getByText(text, { exact: true }).evaluate((element) => {
        const { fontSize, fontWeight } = getComputedStyle(element);
        return { size: parseFloat(fontSize), weight: Number(fontWeight) };
      }),
    ),
  );
  expect(word.size).toBeGreaterThan(sentence.size);
  expect(word.weight).toBeGreaterThan(sentence.weight);
  for (const hidden of ["abfahra", "Ige", "Neuter", "fährt ab", "fuhr ab"]) {
    await expect(page.getByText(hidden, { exact: true })).toHaveCount(0);
  }
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
});

test("previews every card type", async ({ page }) => {
  await createSource({ ...goetheA1, cardTypes: "SPEECH,GRAMMAR,SIMPLE" });
  const card = { sourceId: "goethe-a1", due: new Date() };
  await createSentenceCard({
    ...card,
    id: "intro-speech",
    german: "Guten Tag.",
    hungarian: "Jó napot.",
    chosen: false,
  });
  await createGrammarCard({
    ...card,
    id: "intro-grammar",
    german: "Ich bin gegangen.",
    hungarian: "Elmentem.",
    chosen: false,
  });
  await createGoetheCard({ ...card, id: "intro-simple", frontText: "Question", backText: "Answer" });

  await startStudying(page, "goethe-a1");

  // Cards due at the same moment come in ascending order of identifier.
  await expectPreviewed(page, [
    { front: "Ich bin gegangen.", back: "Elmentem." },
    { front: "Question", back: "Answer" },
    { front: "Guten Tag.", back: "Jó napot." },
  ]);
});

test("previews a grammar sentence with its words to practise", async ({ page }) => {
  await createSource({
    id: "grammar-a1",
    name: "Grammar A1",
    languageLevel: "A1",
    cardTypes: "GRAMMAR",
    newCardIntroduction: "TABLE",
  });
  await createGrammarCard({
    id: "grammar-hint-card",
    german: "Heute [bin] ich müde.",
    hungarian: "Ma fáradt vagyok.",
    english: "I am tired today.",
    grammarTopic: "Präsens",
    hint: "sein",
  });

  await startStudying(page, "grammar-a1");

  await expect.poll(() => textLines(onlyRow(page).front)).toEqual(["Heute [bin] ich müde."]);
  await expect.poll(() => textLines(onlyRow(page).back)).toEqual(["Ma fáradt vagyok.", "I am tired today."]);
  await expect(page.getByText("sein")).toHaveCount(0);
  await expect(page.getByText("Präsens")).toHaveCount(0);
});

test("previews a word without translation or examples", async ({ page }) => {
  await createSource(goetheA1Words);
  await createVocabularyCard({ id: "nur-wort", word: "obwohl" });

  await startStudying(page, "goethe-a1");

  await expectPreviewed(page, [{ front: "obwohl", back: "" }]);
});

const longWord = "Donaudampfschifffahrtsgesellschaft";
const longTranslation = "dunai gőzhajózási társaság";

/** Adds Goethe A1 with 30 new vocabulary cards, the last of them for `longWord`. */
async function createThirtyWords(): Promise<void> {
  await createSource(goetheA1Words);
  // Cards due at the same moment come in ascending order of identifier.
  const due = localTime(-1, 10);
  for (let number = 1; number < 30; number++) {
    await createVocabularyCard({
      id: `wort-${String(number).padStart(2, "0")}`,
      word: `Wort ${number}`,
      hungarian: `${number}. szó`,
      due,
    });
  }
  await createVocabularyCard({ id: "wort-30", word: longWord, hungarian: longTranslation, due });
}

/** Checks that the whole `text` is inside the visible part of `area`, and none of it leaves its column. */
async function expectReadableIn(area: Locator, text: Locator): Promise<void> {
  await expect(text).toBeInViewport({ ratio: 1 });
  await expect
    .poll(async () => {
      const [outer, inner] = await Promise.all([edges(area), edges(text)]);
      return inner.top >= outer.top && inner.bottom <= outer.bottom;
    })
    .toBe(true);
  expect(await text.evaluate((element) => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0);
}

/** Checks that both texts of the last of the thirty words can be read in full. */
async function expectLastWordReadable(page: Page): Promise<void> {
  const area = previewArea(page);
  await expectReadableIn(area, area.getByText(longWord, { exact: true }));
  await expectReadableIn(area, area.getByText(longTranslation, { exact: true }));
}

for (const screen of [
  { width: 390, height: 844 },
  { width: 1280, height: 1000 },
]) {
  test(`many new cards fit the screen: ${screen.width} by ${screen.height}`, async ({ page }) => {
    await page.setViewportSize(screen);
    await createThirtyWords();
    await startStudying(page, "goethe-a1");
    await expect(newCards(page, 30)).toBeVisible();
    await expectPageFillsScreen(page);
    await expectNoSidewaysScrolling(page);
    const lastWord = previewArea(page).getByText(longWord, { exact: true });
    await expect(lastWord).not.toBeInViewport();
    const menuBefore = await edges(profileMenu(page));

    await previewArea(page).hover();
    await page.mouse.wheel(0, 10_000);

    await expectLastWordReadable(page);
    expect(await edges(profileMenu(page))).toEqual(menuBefore);

    await previewArea(page).focus();
    await expect(previewArea(page)).toBeFocused();
    await page.keyboard.press("Home");
    await expect(lastWord).not.toBeInViewport();
    await page.keyboard.press("End");

    await expectLastWordReadable(page);
    expect(await edges(profileMenu(page))).toEqual(menuBefore);
    await expectPageFillsScreen(page);

    await continueToStudy(page).scrollIntoViewIfNeeded();
    await expect(continueToStudy(page)).toBeInViewport({ ratio: 1 });
    await continueToStudy(page).click();

    await expect(flashcard(page)).toContainText("1. szó");
  });
}

test("many new cards can be read on a phone held sideways", async ({ page }) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await createThirtyWords();
  await startStudying(page, "goethe-a1");
  await expect(newCards(page, 30)).toBeVisible();

  await previewArea(page).focus();
  await page.keyboard.press("End");
  await previewArea(page).getByText(longWord, { exact: true }).scrollIntoViewIfNeeded();

  await expectLastWordReadable(page);
  await expectPageFillsScreen(page);

  await continueToStudy(page).scrollIntoViewIfNeeded();
  await expect(continueToStudy(page)).toBeInViewport({ ratio: 1 });
  await continueToStudy(page).click();

  await expect(flashcard(page)).toContainText("1. szó");
});

test("study keys do nothing during the preview", async ({ page }) => {
  const due = new Date("2020-01-01T00:00:00Z");
  await createSource(goetheA1Words);
  await createVocabularyCard({ id: "intro-new", word: "lernen", hungarian: "tanulni", due });
  await startStudying(page, "goethe-a1");
  await expect(newCards(page, 1)).toBeVisible();

  for (const key of ["l", "k", "h", "j"]) {
    await page.keyboard.press(key);
  }
  await pressRemoteKey(page, "Green");
  await pressRemoteKey(page, "Red");

  await expect(newCards(page, 1)).toBeVisible();
  for (const control of [correctButton(page), incorrectButton(page), cardActions(page)]) {
    await expect(control).toHaveCount(0);
  }
  await expect(page.getByRole("listitem", { name: /^State: / })).toHaveCount(0);
  expect(await getReviewLogs("intro-new")).toEqual([]);
  expect(await getCard("intro-new")).toMatchObject({ state: "NEW", due });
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
  const { front, back } = onlyRow(page);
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
