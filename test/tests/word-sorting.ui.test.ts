import type { Page } from "@playwright/test";
import { answerDrafts } from "../ai.ts";
import { createVocabularyCard } from "../cards.ts";
import { createKnownWords, createSource, createSourceGroup, createWaitingWords, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  anySummary,
  createWordTriage,
  createWordTriageA1,
  dropHeading,
  enableTranslation,
  knowButton,
  known,
  learnButton,
  newCards,
  openImportWords,
  pickWordList,
  problems,
  remaining,
  subheading,
  summary,
  wordsPage,
} from "../word-triage.ts";

const nothingNew = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByText("No new words to triage in this file", { exact: true });

/** The words that wait at the source `sourceId`, as they are written. */
const waiting = async (sourceId: string) => (await waitingWords(sourceId)).map(({ word }) => word);

const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

test("everything is new, and the summary is gone after a reload", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
    { lemma: "denken", count: 29, sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, article: "die", sentences: ["Die Geschichte ist lang."] },
  ]);

  await expect(summary(page, { inFile: 3, toTriage: 3 })).toBeVisible();
  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(page.getByText("Ich kann dich sehen.", { exact: true })).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expect(dropHeading(page)).toHaveCount(0);
  await expect(nothingNew(page)).toHaveCount(0);

  await page.reload();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expect(anySummary(page)).toHaveCount(0);
});

test("skips words that are known or have a card", async ({ page }) => {
  await createWordTriageA1();
  await createKnownWords([{ word: "sehen" }]);
  await createVocabularyCard({
    id: "denken-gondolkodni",
    sourceId: "word-triage-a1",
    word: "denken",
    wordType: "VERB",
    hungarian: "gondolkodni",
  });
  await openImportWords(page, "Word Triage A1");

  await pickWordList(page, [
    { lemma: "sehen", count: 39, sentences: ["Ich kann dich sehen."] },
    { lemma: "denken", count: 29, sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, sentences: ["Die Geschichte ist lang."] },
  ]);

  await expect(summary(page, { inFile: 3, toTriage: 1, known: 1, withCards: 1 })).toBeVisible();
  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  expect(await waiting("word-triage-a1")).toEqual(["Geschichte"]);
});

test("known words are compared as a whole, whatever their case", async ({ page }) => {
  await createWordTriageA1();
  await createKnownWords([{ word: "geschichte" }, { word: "der film" }, { word: "denken" }]);
  await createVocabularyCard({
    id: "denken-gondolkodni",
    sourceId: "word-triage-a1",
    word: "denken",
    hungarian: "gondolkodni",
  });
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "Geschichte", count: 25, article: "die", sentences: [] },
    { lemma: "Film", count: 20, article: "der", sentences: [] },
    { lemma: " Denken ", count: 10, sentences: [] },
  ]);

  await expect(summary(page, { inFile: 3, toTriage: 1, known: 2 })).toBeVisible();
  expect(await waiting("word-triage-a1")).toEqual(["Film"]);
});

test("a card in any meaning counts", async ({ page }) => {
  await createWordTriageA1();
  for (const [id, word, hu] of [
    ["bank-pad", "die Bank", "pad"],
    ["tur-ajto", "die Tür", "ajtó"],
    ["banken-bankok", "Banken", "bankok"],
  ]) {
    await createVocabularyCard({ id, sourceId: "word-triage-a1", word, hungarian: hu });
  }
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "Bank", count: 9, sentences: [] },
    { lemma: "die Tür", count: 8, sentences: [] },
    { lemma: "Ban", count: 7, sentences: [] },
  ]);

  await expect(summary(page, { inFile: 3, toTriage: 1, withCards: 2 })).toBeVisible();
  expect(await waiting("word-triage-a1")).toEqual(["Ban"]);
});

test("the cards of the source's group count", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createWordTriage("word-triage-a1", "Word Triage A1", "goethe");
  const json = { languageLevel: "A1", cardTypes: "VOCABULARY" };
  await createSource({ id: "goethe-a1", name: "Goethe A1", groupId: "goethe", ...json });
  await createSource({ id: "menschen-a1", name: "Menschen A1", ...json });
  await createVocabularyCard({
    id: "sehen-latni",
    sourceId: "goethe-a1",
    word: "sehen",
    hungarian: "látni",
    readiness: "DRAFT",
  });
  await createVocabularyCard({
    id: "film-film",
    sourceId: "goethe-a1",
    word: "Film",
    hungarian: "film",
    readiness: "KNOWN",
  });
  await createVocabularyCard({
    id: "denken-gondolkodni",
    sourceId: "menschen-a1",
    word: "denken",
    hungarian: "gondolkodni",
  });
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, sentences: [] },
    { lemma: "denken", count: 29, sentences: [] },
    { lemma: "Film", count: 20, sentences: [] },
  ]);

  await expect(summary(page, { inFile: 3, toTriage: 1, withCards: 2 })).toBeVisible();
  expect(await waiting("word-triage-a1")).toEqual(["denken"]);
});

test("the first of repeated words counts", async ({ page }) => {
  await createWordTriageA1();
  await createKnownWords([{ word: "sehen" }]);
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, sentences: [] },
    { lemma: "Essen", count: 12, article: "das", sentences: ["Das Essen ist gut."] },
    { lemma: "essen", count: 30, sentences: ["Wir essen Brot."] },
    { lemma: "Sehen", count: 2, sentences: [] },
  ]);

  await expect(summary(page, { inFile: 4, toTriage: 1, known: 1, duplicates: 2 })).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toEqual([
    { word: "Essen", wordType: null, article: "das", count: 12, sentences: ["Das Essen ist gut."] },
  ]);
});

test("a word that waits already is a duplicate", async ({ page, context }) => {
  await createWordTriageA1();
  const secondTab = await context.newPage();
  for (const tab of [page, secondTab]) {
    await tab.goto(wordsPage("word-triage-a1"));
    await expect(dropHeading(tab)).toBeVisible();
  }
  await pickWordList(page, [{ lemma: "sehen", count: 39, sentences: [] }]);
  await expect(subheading(page, "sehen")).toBeVisible();

  await pickWordList(secondTab, [
    { lemma: "sehen", count: 5, sentences: [] },
    { lemma: "denken", count: 29, sentences: [] },
  ]);

  await expect(summary(secondTab, { inFile: 2, toTriage: 1, duplicates: 1 })).toBeVisible();
  await expect(remaining(secondTab, 2)).toBeVisible();
  expect((await waitingWords("word-triage-a1")).map(({ word, count }) => ({ word, count }))).toEqual([
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
  ]);
});

test("a word decided already is a duplicate unless it is known", async ({ page, context }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await createWordTriageA1();
  const secondTab = await context.newPage();
  for (const tab of [page, secondTab]) {
    await tab.goto(wordsPage("word-triage-a1"));
    await expect(dropHeading(tab)).toBeVisible();
  }
  await pickWordList(page, [
    { lemma: "sehen", count: 39, sentences: [] },
    { lemma: "denken", count: 29, sentences: [] },
    { lemma: "Geschichte", count: 25, sentences: [] },
  ]);
  await knowButton(page).click();
  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await pickWordList(secondTab, [
    { lemma: "sehen", count: 5, sentences: [] },
    { lemma: "denken", count: 4, sentences: [] },
    { lemma: "Film", count: 3, sentences: [] },
  ]);

  await expect(summary(secondTab, { inFile: 3, toTriage: 1, known: 1, duplicates: 1 })).toBeVisible();
  await expect(subheading(secondTab, "Geschichte")).toBeVisible();
  await expect(known(secondTab, 1)).toBeVisible();
  await expect(newCards(secondTab, 1)).toBeVisible();
  await expect(remaining(secondTab, 2)).toBeVisible();
});

test("words waiting at another source play no part", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createWordTriage("roman", "Roman", "goethe");
  await createWordTriage("serie", "Serie", "goethe");
  await createWaitingWords("roman", [{ word: "sehen" }]);
  await page.goto(wordsPage("serie"));

  await pickWordList(page, [{ lemma: "sehen", count: 4, sentences: [] }]);

  await expect(summary(page, { inFile: 1, toTriage: 1 })).toBeVisible();
});

test("says when nothing is new", async ({ page }) => {
  await createWordTriageA1();
  await createKnownWords([{ word: "sehen" }, { word: "denken" }]);
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, sentences: [] },
    { lemma: "denken", count: 29, sentences: [] },
  ]);

  await expect(nothingNew(page)).toBeVisible();
  await expect(summary(page, { inFile: 2, toTriage: 0, known: 2 })).toBeVisible();
  await expect(dropHeading(page)).toBeVisible();

  // The summary goes away with the next file, also when that is no word list.
  await pickWordList(page, []);

  await expect(problems(page)).toHaveText(["The word list is empty."]);
  await expect(anySummary(page)).toHaveCount(0);
});

test("words wait for 14 days", async ({ page }) => {
  await createWordTriage("roman", "Roman");
  await createWordTriage("serie", "Serie");
  await createWaitingWords("roman", [{ word: "sehen" }], daysAgo(13));
  await createWaitingWords("serie", [{ word: "denken" }], daysAgo(15));

  await page.goto(wordsPage("roman"));

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();

  await page.goto(wordsPage("serie"));

  await expect(dropHeading(page)).toBeVisible();

  await pickWordList(page, [{ lemma: "denken", count: 29, sentences: [] }]);

  await expect(summary(page, { inFile: 1, toTriage: 1 })).toBeVisible();
});
