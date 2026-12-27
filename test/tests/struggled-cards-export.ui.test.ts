import { readFile } from "node:fs/promises";
import type { Page } from "@playwright/test";
import { edges, timeZoneWhereItIs } from "../app.ts";
import { answerUserInfo } from "../auth.ts";
import { createGrammarCard, createSentenceCard, createVocabularyCard } from "../cards.ts";
import { createCard, createLearningPartner, createSource, getCard, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { type PdfPage, readPdf } from "../pdf.ts";
import { createSessionOf, startSessionWith } from "../study.ts";

// The learner's day begins at midnight in UTC, so the title date is today's.
test.use({ timezoneId: "UTC" });

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };
const session = { id: "3e5d7c9b-1a2f-4b6c-8d0e-7f9a1b3c5d2e", sourceId: "goethe-a1" };
const incorrect = 1;
const correct = 3;

const vocabularyHeadings = [["Hungarian"], ["Hungarian Example"], ["German"], ["Forms"], ["German Example"]];
const grammarHeadings = [["German (Front)"], ["English"], ["Answer"]];

const welcomeBack = (page: Page) => page.getByRole("heading", { name: "Welcome back!", exact: true });
const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const exportButton = (page: Page) => page.getByRole("button", { name: "Export struggled cards as PDF", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const cardHeading = (page: Page, name: string) => flashcard(page).getByRole("heading", { name, exact: true });
const allCaughtUp = (page: Page) => page.getByText("All caught up!", { exact: true });
const statistics = (page: Page) => page.getByRole("region", { name: "Session statistics", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });

const hour = 60 * 60 * 1000;
const yesterday = () => new Date(Date.now() - 24 * hour);

/** Today's date in the browser's time zone, as the PDF's title shows it. */
const titleDate = () => new Date().toISOString().slice(0, 10);

/** Opens the study page of `sourceId`, on which today's session can be continued. */
async function openStudyPage(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await expect(welcomeBack(page)).toBeVisible();
}

/** Presses the export button and reads the pages of the downloaded PDF. */
async function exportPdf(page: Page): Promise<PdfPage[]> {
  const downloading = page.waitForEvent("download");
  await exportButton(page).click();
  const download = await downloading;
  expect(download.suggestedFilename()).toBe("struggled-cards.pdf");
  return readPdf(await readFile(await download.path()));
}

/** The names of the files the page has downloaded, growing with every download. */
function downloadsOf(page: Page): string[] {
  const names: string[] = [];
  page.on("download", (download) => names.push(download.suggestedFilename()));
  return names;
}

function expectA4Landscape({ width, height }: PdfPage): void {
  expect(width).toBeCloseTo(841.89, 1);
  expect(height).toBeCloseTo(595.28, 1);
}

/** The text of each cell, its lines joined as they are read. */
const cellTexts = (row: string[][]) => row.map((lines) => lines.join(" "));

/** Adds Goethe A1 with the vocabulary card "Haus", graded Incorrect today and still left in the session. */
async function createStruggledHaus(gradedAt?: Date): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "haus", word: "Haus", hungarian: "ház" });
  await createSessionOf({ ...session, startedAt: gradedAt }, [{ cardId: "haus", rating: incorrect }]);
}

/** Adds the learning partner "Alice" and Goethe A1 with "Alice" as its partner. Her identifier. */
async function createGoetheA1WithAlice(): Promise<number> {
  const alice = await createLearningPartner("Alice");
  await createSource({ ...goetheA1, learningPartnerId: alice });
  return alice;
}

/**
 * Adds Goethe A1 with "Alice" as its learning partner and the vocabulary cards
 * "Zusammen" and "Allein", no longer due today. Her identifier.
 */
async function createCardsStudiedWithAlice(): Promise<number> {
  const alice = await createGoetheA1WithAlice();
  const due = new Date(Date.now() + 5 * 24 * hour);
  await createVocabularyCard({ id: "zusammen", word: "Zusammen", hungarian: "együtt", due });
  await createVocabularyCard({ id: "allein", word: "Allein", hungarian: "egyedül", due });
  return alice;
}

/** The texts above the table of each page, the title first, and the German words in the table. */
const titlesAndWords = (pages: PdfPage[]) =>
  pages.map(({ paragraphs, rows }) => ({
    above: paragraphs.map(({ text }) => text),
    words: rows.map((row) => cellTexts(row)[2]),
  }));

// Cards graded today come back before the learner's midnight, and were last graded
// earlier the same day, so the learner's day needs hours on both sides of now.
test.describe("studying in the middle of the day", () => {
  test.use({ timezoneId: timeZoneWhereItIs(10).timezoneId });

  /** The schedule of a card in review, last graded earlier today and due `hoursAgo` hours ago. */
  const dueAgain = (hoursAgo: number) => ({
    state: "REVIEW",
    stability: 10,
    difficulty: 5,
    reps: 3,
    lastReview: new Date(Date.now() - 3 * hour),
    due: new Date(Date.now() - hoursAgo * hour),
  });

  /** Opens the study page of Goethe A1 and starts a study session. */
  async function startStudying(page: Page): Promise<void> {
    await page.goto("/sources/goethe-a1/study");
    await startButton(page).click();
  }

  /** Clicks the shown card's heading `front` and grades the card. */
  async function grade(page: Page, front: string, answer: "Correct" | "Incorrect"): Promise<void> {
    const answerButton = page.getByRole("button", { name: answer, exact: true });
    await cardHeading(page, front).click();
    await answerButton.click();
    await expect(answerButton).toHaveCount(0);
  }

  test("the celebration offers the export when a card was struggled with", async ({ page }) => {
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "erfolg",
      word: "Erfolg",
      wordType: "NOUN",
      gender: "MASCULINE",
      hungarian: "siker",
      english: "success",
      swissGerman: "Erfolg",
      examples: [{ german: "Das ist ein Erfolg.", hungarian: "Ez egy siker.", chosen: true }],
      ...dueAgain(2),
    });
    await createVocabularyCard({
      id: "fehler",
      word: "Fehler",
      wordType: "NOUN",
      gender: "MASCULINE",
      hungarian: "hiba",
      english: "mistake",
      swissGerman: "Fehler",
      examples: [{ german: "Ich habe einen Fehler gemacht.", hungarian: "Hibát követtem el.", chosen: true }],
      ...dueAgain(1),
    });

    await startStudying(page);
    await grade(page, "siker", "Correct");
    await grade(page, "hiba", "Incorrect");

    await expect(cardHeading(page, "hiba")).toBeVisible();
    await expect(exportButton(page)).toHaveCount(0);

    await grade(page, "hiba", "Correct");

    await expect(allCaughtUp(page)).toBeVisible();
    await expect(exportButton(page)).toBeVisible();
    await expect(exportButton(page)).toHaveText("Export struggled cards");
    const { top, bottom } = await edges(exportButton(page));
    expect(top).toBeGreaterThanOrEqual((await edges(statistics(page))).bottom);
    expect(bottom - top).toBeGreaterThanOrEqual(48);
  });

  test("the celebration offers no export when every card was correct", async ({ page }) => {
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "richtig",
      word: "Richtig",
      wordType: "ADJECTIVE",
      hungarian: "helyes",
      english: "correct",
      swissGerman: "richtig",
      examples: [{ german: "Das ist richtig.", hungarian: "Ez helyes.", chosen: true }],
      ...dueAgain(1),
    });

    await startStudying(page);
    await grade(page, "helyes", "Correct");

    await expect(allCaughtUp(page)).toBeVisible();
    await expect(statistics(page)).toBeVisible();
    await expect(exportButton(page)).toHaveCount(0);
  });

  test("the export is offered when returning after the session", async ({ page }) => {
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "haus",
      word: "Haus",
      wordType: "NOUN",
      gender: "NEUTER",
      hungarian: "ház",
      english: "house",
      swissGerman: "Huus",
      examples: [{ german: "Das ist mein Haus.", hungarian: "Ez az én házam.", chosen: true }],
      ...dueAgain(1),
    });
    await startStudying(page);
    await grade(page, "ház", "Incorrect");
    await grade(page, "ház", "Correct");
    await expect(allCaughtUp(page)).toBeVisible();

    await openStudyPage(page, "goethe-a1");

    await expect(exportButton(page)).toBeVisible();
    await expect(exportButton(page)).toHaveText("Export struggled cards");
    expect((await edges(exportButton(page))).top).toBeGreaterThanOrEqual((await edges(continueButton(page))).bottom);

    await exportPdf(page);

    await expect(welcomeBack(page)).toBeVisible();
  });

  test("exporting downloads the PDF and changes nothing", async ({ page }) => {
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "laden",
      word: "Laden",
      wordType: "VERB",
      hungarian: "letölteni",
      english: "to download",
      swissGerman: "lade",
      examples: [{ german: "Ich lade die Datei herunter.", hungarian: "Letöltöm a fájlt.", chosen: true }],
      ...dueAgain(1),
    });
    await startStudying(page);
    await grade(page, "letölteni", "Incorrect");
    await grade(page, "letölteni", "Correct");
    await expect(allCaughtUp(page)).toBeVisible();
    const card = await getCard("laden");
    const gradings = await getReviewLogs("laden");
    expect(gradings.map(({ rating }) => rating)).toEqual([incorrect, correct]);

    const pages = await exportPdf(page);

    expect(pages.flatMap(({ rows }) => rows).map(cellTexts)).toEqual([
      ["letölteni", "Letöltöm a fájlt.", "Laden", "", "Ich lade die Datei herunter."],
    ]);
    await expect(allCaughtUp(page)).toBeVisible();
    await expect(exportButton(page)).toBeVisible();
    expect(await getReviewLogs("laden")).toEqual(gradings);
    expect(await getCard("laden")).toEqual(card);
  });

  for (const { width, height } of [
    { width: 1024, height: 768 },
    { width: 768, height: 1024 },
    { width: 375, height: 667 },
    { width: 844, height: 390 },
  ]) {
    test(`the export is usable after studying together: ${width} by ${height}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await createGoetheA1WithAlice();
      await createVocabularyCard({
        id: "zusammen",
        word: "Zusammen",
        wordType: "ADVERB",
        hungarian: "együtt",
        english: "together",
        swissGerman: "zäme",
        examples: [{ german: "Wir lernen zusammen.", hungarian: "Együtt tanulunk.", chosen: true }],
        ...dueAgain(2),
      });
      await createVocabularyCard({
        id: "allein",
        word: "Allein",
        wordType: "ADVERB",
        hungarian: "egyedül",
        english: "alone",
        swissGerman: "elei",
        examples: [{ german: "Ich bin allein.", hungarian: "Egyedül vagyok.", chosen: true }],
        ...dueAgain(1),
      });

      // Who starts decides which card comes first.
      await startSessionWith(page, "goethe-a1", "Test");
      await grade(page, "együtt", "Incorrect");
      await grade(page, "egyedül", "Incorrect");
      await grade(page, "együtt", "Correct");
      await grade(page, "egyedül", "Correct");

      await expect(allCaughtUp(page)).toBeVisible();
      await expect(statistics(page)).toBeVisible();
      await expect(exportButton(page)).toBeVisible();
      const { left, right, top, bottom } = await edges(exportButton(page));
      expect(bottom - top).toBeGreaterThanOrEqual(48);
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(width);
      await exportButton(page).scrollIntoViewIfNeeded();
      await expect(exportButton(page)).toBeInViewport({ ratio: 1 });

      await exportPdf(page);
    });
  }
});

test("no export is offered when returning without struggled cards", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "richtig", word: "Richtig", hungarian: "helyes" });
  await createSessionOf(session, [{ cardId: "richtig", rating: correct }]);

  const statisticsAnswer = page.waitForResponse("**/api/study/sessions/*/statistics?*");
  await openStudyPage(page, "goethe-a1");
  await (await statisticsAnswer).finished();

  await expect(continueButton(page)).toBeVisible();
  await expect(exportButton(page)).toHaveCount(0);
});

test("the export is offered in the middle of a session", async ({ page }) => {
  await createSource(ckadPrep);
  for (const { id, frontText, hoursAgo } of [
    { id: "ckad-pod", frontText: "What is a Pod?", hoursAgo: 2 },
    { id: "ckad-service", frontText: "What is a Service?", hoursAgo: 1 },
  ]) {
    await createCard({
      id,
      sourceId: "ckad-prep",
      readiness: "READY",
      frontText,
      backText: "See the Kubernetes docs.",
      due: new Date(Date.now() - hoursAgo * hour),
    });
  }
  await page.goto("/sources/ckad-prep/study");
  await startButton(page).click();
  await flashcard(page).getByText("What is a Pod?", { exact: true }).click();
  await page.getByRole("button", { name: "Incorrect", exact: true }).click();
  await expect(flashcard(page).getByText("What is a Service?", { exact: true })).toBeVisible();
  await expect(exportButton(page)).toHaveCount(0);

  await page.reload();

  await expect(continueButton(page)).toBeVisible();
  await expect(exportButton(page)).toBeVisible();
  await expect(exportButton(page)).toHaveText("Export struggled cards");
  expect((await edges(exportButton(page))).top).toBeGreaterThanOrEqual((await edges(continueButton(page))).bottom);
});

test("yesterday's struggled cards are not offered", async ({ page }) => {
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest unit.",
  });
  await createSessionOf({ ...session, sourceId: "ckad-prep", startedAt: yesterday() }, [
    { cardId: "ckad-pod", rating: incorrect },
  ]);

  await page.goto("/sources/ckad-prep/study");

  await expect(startButton(page)).toBeVisible();
  await expect(exportButton(page)).toHaveCount(0);
});

test("a corrected card is printed as it is now", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "haus", word: "Haus", wordType: "NOUN", gender: "NEUTER", hungarian: "haz" });
  await createSessionOf(session, [
    { cardId: "haus", rating: incorrect },
    { cardId: "haus", rating: correct },
  ]);

  await page.goto("/sources/goethe-a1/cards/haus");
  await page.getByRole("textbox", { name: "Hungarian translation", exact: true }).fill("ház");
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect(notifications(page).getByText("Card updated successfully", { exact: true })).toBeVisible();
  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  expect(pages[0].rows.map(cellTexts)).toEqual([["ház", "", "Haus", "", ""]]);
  expect(pages[0].text).not.toContain("haz");
});

test("prints only struggled cards, in the order they were graded", async ({ page }) => {
  await createSource(goetheA1);
  await createSource({ ...goetheA1, id: "goethe-b1", name: "Goethe B1", languageLevel: "B1" });
  for (const [id, word, hungarian] of [
    ["haus", "Haus", "ház"],
    ["baum", "Baum", "fa"],
    ["tisch", "Tisch", "asztal"],
    ["stuhl", "Stuhl", "szék"],
  ]) {
    await createVocabularyCard({ id, word, hungarian });
  }
  await createVocabularyCard({ id: "bleiben", sourceId: "goethe-b1", word: "bleiben", hungarian: "maradni" });
  await createSessionOf(session, [
    { cardId: "stuhl", rating: incorrect, review: yesterday() },
    { cardId: "haus", rating: incorrect },
    { cardId: "baum", rating: correct },
    { cardId: "tisch", rating: incorrect },
    { cardId: "haus", rating: incorrect },
    { cardId: "tisch", rating: correct },
    { cardId: "haus", rating: correct },
  ]);
  await createSessionOf({ id: "9b8a7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d", sourceId: "goethe-b1" }, [
    { cardId: "bleiben", rating: incorrect },
  ]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages.flatMap(({ rows }) => rows).map(cellTexts)).toEqual([
    ["ház", "", "Haus", "", ""],
    ["asztal", "", "Tisch", "", ""],
  ]);
  for (const { text } of pages) {
    for (const word of ["Baum", "Stuhl", "bleiben"]) expect(text).not.toContain(word);
  }
});

test("prints German and Hungarian letters", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "strasse", word: "Straße", hungarian: "gyűrődő út" });
  await createSessionOf(session, [{ cardId: "strasse", rating: incorrect }]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages.flatMap(({ rows }) => rows).map(cellTexts)).toEqual([["gyűrődő út", "", "Straße", "", ""]]);
});

test.describe("in Europe/Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("the title date in a time zone ahead of UTC", async ({ page }) => {
    await createStruggledHaus(new Date("2026-03-05T00:10:00+01:00"));
    await page.clock.setFixedTime("2026-03-05T00:30:00+01:00");
    await openStudyPage(page, "goethe-a1");

    await page.reload();
    const pages = await exportPdf(page);

    expect(pages).toHaveLength(1);
    expectA4Landscape(pages[0]);
    // The title is all there is outside the table, so no name either.
    expect(pages[0].paragraphs.map(({ text }) => text)).toEqual(["Goethe A1 - 2026-03-04"]);
    expect(pages[0].text).not.toContain("Test");
  });
});

test.describe("in America/New_York", () => {
  test.use({ timezoneId: "America/New_York" });

  test("the title date in a time zone behind UTC", async ({ page }) => {
    await createStruggledHaus(new Date("2026-03-05T15:00:00-05:00"));
    await page.clock.setFixedTime("2026-03-05T21:00:00-05:00");
    await openStudyPage(page, "goethe-a1");

    await page.reload();
    const pages = await exportPdf(page);

    expect(pages.map(({ paragraphs }) => paragraphs.map(({ text }) => text))).toEqual([["Goethe A1 - 2026-03-05"]]);
  });
});

test("prints a vocabulary card with its forms and chosen example", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren",
    word: "abfahren",
    wordType: "VERB",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni",
    english: "to leave",
    swissGerman: "abfahra",
    examples: [
      { german: "Wir fahren um zwölf Uhr ab.", hungarian: "Tizenkét órakor indulunk." },
      { german: "Wann fährt der Zug ab?", hungarian: "Mikor indul a vonat?", chosen: true },
    ],
  });
  await createSessionOf(session, [{ cardId: "abfahren", rating: incorrect }]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  const [sheet] = pages;
  expect(sheet.headings).toEqual(vocabularyHeadings);
  expect(sheet.rows.map(cellTexts)).toEqual([
    [
      "elindulni",
      "Mikor indul a vonat?",
      "abfahren",
      "fährt ab, fuhr ab, abgefahren",
      "Wann fährt der Zug ab?",
    ],
  ]);
  expect(sheet.text).not.toContain("Wir fahren");
  expect(sheet.text).not.toContain("to leave");
  expect(sheet.text).not.toContain("abfahra");
});

test("prints a simple card as an empty row", async ({ page }) => {
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    topic: "Pods",
    category: "Workloads",
    frontText: "What is a **Pod**?",
    backText: "The smallest unit.",
  });
  await createSessionOf({ ...session, sourceId: "ckad-prep" }, [{ cardId: "ckad-pod", rating: incorrect }]);

  await openStudyPage(page, "ckad-prep");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  const [sheet] = pages;
  expect(sheet.headings).toEqual(vocabularyHeadings);
  expect(sheet.rows).toEqual([[[], [], [], [], []]]);
  for (const text of ["What is a", "The smallest unit.", "Pods", "Workloads"]) {
    expect(sheet.text).not.toContain(text);
  }
});

test("prints a sentence card", async ({ page }) => {
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({
    id: "buch",
    german: "Ich lese ein Buch.",
    hungarian: "Könyvet olvasok.",
    english: "I am reading a book.",
  });
  await createSessionOf({ ...session, sourceId: "speech-a1" }, [{ cardId: "buch", rating: incorrect }]);

  await openStudyPage(page, "speech-a1");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  const [sheet] = pages;
  expect(sheet.headings).toEqual([["Hungarian (Front)"], ["German (Back)"], ["English"]]);
  expect(sheet.rows.map(cellTexts)).toEqual([["Könyvet olvasok.", "Ich lese ein Buch.", "I am reading a book."]]);
});

test("prints a grammar card with two gaps", async ({ page }) => {
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({
    id: "perfekt",
    german: "Ich [habe] gestern Pizza [gegessen].",
    hungarian: "Tegnap pizzát ettem.",
    english: "I ate pizza yesterday.",
  });
  await createSessionOf({ ...session, sourceId: "grammar-a1" }, [{ cardId: "perfekt", rating: incorrect }]);

  await openStudyPage(page, "grammar-a1");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  const [sheet] = pages;
  expect(sheet.headings).toEqual(grammarHeadings);
  expect(sheet.rows.map(cellTexts)).toEqual([
    ["Ich ____ gestern Pizza ________.", "I ate pizza yesterday.", "habe, gegessen"],
  ]);
  expect(sheet.text).not.toContain("Tegnap");
});

test("each card type has its own table", async ({ page }) => {
  const sourceId = "mixed-deutsch";
  await createSource({
    id: sourceId,
    name: "Mixed Deutsch",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,GRAMMAR",
  });
  await createGrammarCard({ id: "jeden", sourceId, german: "Ich gehe [jeden] Tag in die Schule." });
  await createVocabularyCard({ id: "haus", sourceId, word: "Haus" });
  await createGrammarCard({ id: "fahren", sourceId, german: "Wir [fahren] nach Hause." });
  await createSessionOf(
    { ...session, sourceId },
    ["jeden", "haus", "fahren"].map((cardId) => ({ cardId, rating: incorrect })),
  );

  await openStudyPage(page, sourceId);
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(2);
  const title = `Mixed Deutsch - ${titleDate()}`;
  expect(pages.map((sheet) => sheet.paragraphs.map(({ text }) => text))).toEqual([[title], [title]]);
  const [grammar, vocabulary] = pages;
  expect(grammar.headings).toEqual(grammarHeadings);
  expect(grammar.rows.map(cellTexts)).toEqual([
    ["Ich gehe _____ Tag in die Schule.", "", "jeden"],
    ["Wir ______ nach Hause.", "", "fahren"],
  ]);
  expect(vocabulary.headings).toEqual(vocabularyHeadings);
  expect(vocabulary.rows.map(cellTexts)).toEqual([["", "", "Haus", "", ""]]);
});

test("many struggled cards continue on further pages", async ({ page }) => {
  await createSource(goetheA1);
  const numbers = Array.from({ length: 40 }, (_, index) => index + 1);
  for (const number of numbers) {
    await createVocabularyCard({ id: `wort${number}`, word: `wort${number}`, hungarian: `szó${number}` });
  }
  await createSessionOf(
    session,
    numbers.map((number) => ({ cardId: `wort${number}`, rating: incorrect })),
  );

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages.length).toBeGreaterThan(1);
  for (const sheet of pages) {
    expectA4Landscape(sheet);
    const title = `Goethe A1 - ${titleDate()}`;
    expect(sheet.paragraphs.map(({ text }) => text)).toEqual([title]);
    const [{ left, right, top }] = sheet.paragraphs;
    expect(Math.abs((left + right) / 2 - sheet.width / 2)).toBeLessThan(1);
    expect(top).toBeLessThan(sheet.height / 10);
    expect(sheet.headings).toEqual(vocabularyHeadings);
  }
  expect(pages.flatMap((sheet) => sheet.rows).map(cellTexts)).toEqual(
    numbers.map((number) => [`szó${number}`, "", `wort${number}`, "", ""]),
  );
});

test("cuts a long example after two lines", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus",
    word: "Haus",
    hungarian: "ház",
    examples: [
      {
        german: Array.from({ length: 10 }, () => "Das Haus steht am Ende der Straße.").join(" "),
        hungarian: "Ez az én házam.",
        chosen: true,
      },
    ],
  });
  await createSessionOf(session, [{ cardId: "haus", rating: incorrect }]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  expect(pages[0].rows).toHaveLength(1);
  const [, hungarianExample, , , germanExample] = pages[0].rows[0];
  expect(germanExample).toHaveLength(2);
  expect(germanExample[0]).toMatch(/^Das Haus steht/);
  expect(germanExample[1]).toMatch(/\.\.\.$/);
  expect(hungarianExample).toEqual(["Ez az én házam."]);
});

test("prints the first example when none is chosen", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "haus",
    word: "Haus",
    hungarian: "ház",
    examples: [
      { german: "Das ist mein Haus.", hungarian: "Ez az én házam." },
      { german: "Das Haus ist alt.", hungarian: "A ház régi." },
    ],
  });
  await createSessionOf(session, [{ cardId: "haus", rating: incorrect }]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages.flatMap(({ rows }) => rows).map(cellTexts)).toEqual([
    ["ház", "Ez az én házam.", "Haus", "", "Das ist mein Haus."],
  ]);
});

test("prints a card with only a word", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "obwohl", word: "obwohl" });
  await createSessionOf(session, [{ cardId: "obwohl", rating: incorrect }]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages).toHaveLength(1);
  expect(pages[0].headings).toEqual(vocabularyHeadings);
  expect(pages[0].rows).toEqual([[[], [], ["obwohl"], [], []]]);
});

test("the export fits the welcome page on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await createStruggledHaus();

  await openStudyPage(page, "goethe-a1");

  await expect(exportButton(page)).toBeVisible();
  const { left, right } = await edges(exportButton(page));
  expect(left).toBeGreaterThanOrEqual(0);
  expect(right).toBeLessThanOrEqual(375);
});

test("a failed export is reported and can be tried again", async ({ page }) => {
  await createStruggledHaus();
  await page.route(
    "**/api/study/sessions/*/struggled-cards-export",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );
  const downloads = downloadsOf(page);
  await openStudyPage(page, "goethe-a1");

  await exportButton(page).click();

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(welcomeBack(page)).toBeVisible();
  await expect(exportButton(page)).toBeEnabled();
  expect(downloads).toEqual([]);

  const pages = await exportPdf(page);

  expect(pages.flatMap(({ rows }) => rows).map(cellTexts)).toEqual([["ház", "", "Haus", "", ""]]);
  expect(downloads).toEqual(["struggled-cards.pdf"]);
});

test("studying goes on when struggled cards cannot be looked up", async ({ page }) => {
  await createStruggledHaus();
  await page.route("**/api/study/sessions/*/statistics?*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await openStudyPage(page, "goethe-a1");

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(welcomeBack(page)).toBeVisible();
  await expect(exportButton(page)).toHaveCount(0);

  await continueButton(page).click();

  await expect(flashcard(page).getByRole("heading", { name: "ház", exact: true })).toBeVisible();
});

test("nothing is downloaded when the only struggled card was deleted", async ({ page, context }) => {
  await createStruggledHaus();
  const downloads = downloadsOf(page);
  await openStudyPage(page, "goethe-a1");
  await expect(exportButton(page)).toBeVisible();

  const otherTab = await context.newPage();
  await otherTab.goto("/sources/goethe-a1/cards/haus");
  await otherTab.getByRole("button", { name: "Delete card", exact: true }).click();
  await otherTab
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(notifications(otherTab).getByText("Card deleted successfully", { exact: true })).toBeVisible();
  await otherTab.close();
  const answer = page.waitForResponse("**/api/study/sessions/*/struggled-cards-export");
  await exportButton(page).click();

  expect((await answer).status()).toBe(204);
  await expect(exportButton(page)).toBeEnabled();
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);

  const statisticsAnswer = page.waitForResponse("**/api/study/sessions/*/statistics?*");
  await openStudyPage(page, "goethe-a1");
  await (await statisticsAnswer).finished();

  await expect(exportButton(page)).toHaveCount(0);
  expect(downloads).toEqual([]);
});

test("each person gets a page with their own cards", async ({ page }) => {
  const alice = await createCardsStudiedWithAlice();
  await createSessionOf({ ...session, studyMode: "WITH_PARTNER" }, [
    { cardId: "allein", rating: incorrect, learningPartnerId: alice },
    { cardId: "zusammen", rating: incorrect },
    { cardId: "allein", rating: correct, learningPartnerId: alice },
    { cardId: "zusammen", rating: correct },
  ]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  const title = `Goethe A1 - ${titleDate()}`;
  expect(titlesAndWords(pages)).toEqual([
    { above: [title, "Test"], words: ["Zusammen"] },
    { above: [title, "Alice"], words: ["Allein"] },
  ]);
});

test("only the partner gets a page when only they struggled", async ({ page }) => {
  const alice = await createCardsStudiedWithAlice();
  await createSessionOf({ ...session, studyMode: "WITH_PARTNER" }, [
    { cardId: "zusammen", rating: correct },
    { cardId: "allein", rating: incorrect, learningPartnerId: alice },
    { cardId: "allein", rating: correct, learningPartnerId: alice },
  ]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(titlesAndWords(pages)).toEqual([{ above: [`Goethe A1 - ${titleDate()}`, "Alice"], words: ["Allein"] }]);
  expect(pages[0].text).not.toContain("Zusammen");
  expect(pages[0].text).not.toContain("Test");
});

test("a card both people struggled with is on both pages", async ({ page }) => {
  const alice = await createGoetheA1WithAlice();
  await createVocabularyCard({ id: "lernen", word: "lernen", hungarian: "tanulni" });
  await createSessionOf({ ...session, studyMode: "WITH_PARTNER" }, [
    { cardId: "lernen", rating: incorrect },
    { cardId: "lernen", rating: correct },
    { cardId: "lernen", rating: incorrect, learningPartnerId: alice },
    { cardId: "lernen", rating: correct, learningPartnerId: alice },
  ]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  const title = `Goethe A1 - ${titleDate()}`;
  expect(titlesAndWords(pages)).toEqual([
    { above: [title, "Test"], words: ["lernen"] },
    { above: [title, "Alice"], words: ["lernen"] },
  ]);
});

test("a deleted partner's struggled cards are the learner's", async ({ page }) => {
  const alice = await createCardsStudiedWithAlice();
  await createSessionOf({ ...session, studyMode: "WITH_PARTNER" }, [
    { cardId: "allein", rating: incorrect, learningPartnerId: alice },
    { cardId: "allein", rating: correct, learningPartnerId: alice },
    { cardId: "zusammen", rating: correct },
  ]);

  await page.goto("/settings/learning-partners");
  await page.getByRole("button", { name: "Delete Alice", exact: true }).click();
  await page.getByRole("dialog", { name: "Confirmation", exact: true }).getByRole("button", { name: "Yes", exact: true }).click();
  await expect(page.getByRole("button", { name: "Delete Alice", exact: true })).toHaveCount(0);
  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(titlesAndWords(pages)).toEqual([{ above: [`Goethe A1 - ${titleDate()}`, "Test"], words: ["Allein"] }]);
});

test("each page carries its person's name at the top right", async ({ page, context }) => {
  await answerUserInfo(context, { additionalClaims: { given_name: "Anna", name: "Anna Maria Schmidt" } });
  const alice = await createCardsStudiedWithAlice();
  await createSessionOf({ ...session, studyMode: "WITH_PARTNER" }, [
    { cardId: "zusammen", rating: incorrect },
    { cardId: "allein", rating: incorrect, learningPartnerId: alice },
    { cardId: "zusammen", rating: correct },
    { cardId: "allein", rating: correct, learningPartnerId: alice },
  ]);

  await openStudyPage(page, "goethe-a1");
  const pages = await exportPdf(page);

  expect(pages.map(({ paragraphs }) => paragraphs[1].text)).toEqual(["Anna", "Alice"]);
  for (const { width, height, paragraphs } of pages) {
    const [title, name] = paragraphs;
    expect(name.left).toBeGreaterThan(title.right);
    expect(name.right).toBeGreaterThan(width * 0.9);
    expect(name.right).toBeLessThan(width);
    expect(name.top).toBeGreaterThan(0);
    expect(name.top).toBeLessThan(height / 10);
  }
});
