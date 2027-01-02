import type { Page } from "@playwright/test";
import { waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  backToSources,
  chooseFile,
  createWordTriageA1,
  dropArea,
  dropFiles,
  dropHeading,
  mainHeading,
  pickWordList,
  problems,
  remaining,
  sourceName,
  subheading,
  summary,
  wordsPage,
} from "../word-triage.ts";

const sehen = { lemma: "sehen", count: 39, sentences: [] };

/** Opens the Import Words page of the source "Word Triage A1", at which no words wait. */
async function openWordTriageA1(page: Page): Promise<void> {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
}

test("the page of a source without waiting words", async ({ page }) => {
  await openWordTriageA1(page);

  await expect(mainHeading(page, "Word triage")).toBeVisible();
  await expect(sourceName(page, "Word Triage A1")).toBeVisible();
  await expect(page).toHaveTitle("Word Triage | Learn language");
  await expect(dropHeading(page)).toBeVisible();
  await expect(
    dropArea(page).getByText(
      "Drag the analyzer JSON here, or pick it from your device. Words you already know and words that already have a card are filtered out automatically.",
      { exact: true },
    ),
  ).toBeVisible();
  await expect(chooseFile(page)).toBeVisible();

  await backToSources(page).click();

  await expect(mainHeading(page, "Sources")).toBeVisible();
});

test("the first of several dropped files counts", async ({ page }) => {
  await openWordTriageA1(page);

  await dropFiles(
    page,
    { fileName: "eins.json", content: [sehen] },
    { fileName: "zwei.json", content: [{ lemma: "denken", count: 29, sentences: [] }] },
  );

  await expect(summary(page, { inFile: 1, toTriage: 1 })).toBeVisible();
  await expect(subheading(page, "sehen")).toBeVisible();
  expect((await waitingWords("word-triage-a1")).map(({ word }) => word)).toEqual(["sehen"]);
});

test("takes the same file again after it was corrected", async ({ page }) => {
  await openWordTriageA1(page);
  await pickWordList(page, { words: [] });
  await expect(problems(page)).toHaveText(["The word list is empty."]);

  await pickWordList(page, { words: [sehen] });

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(page.getByText("The word list is empty.")).toHaveCount(0);
});

test("takes a list as the analyzer writes it", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, {
    schema_version: 1,
    generated_at: "2026-08-21T14:49:52Z",
    total_words: 1,
    words: [
      {
        lemma: "Geschichte",
        pos: "NOUN",
        word_type: "noun",
        article: "die",
        count: 25,
        sentences: ["Die Geschichte ist lang."],
      },
    ],
  });

  await expect(summary(page, { inFile: 1, toTriage: 1 })).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toEqual([
    { word: "Geschichte", wordType: "noun", article: "die", count: 25, sentences: ["Die Geschichte ist lang."] },
  ]);
});

test("takes an array and ignores details that are no text", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, [{ ...sehen, word_type: 7, article: " " }]);

  await expect(subheading(page, "sehen")).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toEqual([
    { word: "sehen", wordType: null, article: null, count: 39, sentences: [] },
  ]);
});

test("explains why a file is no word list", async ({ page }) => {
  await openWordTriageA1(page);

  await dropFiles(page, { fileName: "notes.txt", content: "sehen, denken" });

  await expect(problems(page)).toHaveText([/^Invalid JSON: .+/]);
  await expect(dropArea(page).getByText("notes.txt", { exact: true })).toBeVisible();

  await pickWordList(page, { lemmas: ["sehen"] }, "other.json");

  await expect(problems(page)).toHaveText(['Expected an object with a "words" array.']);
  await expect(dropArea(page).getByText("other.json", { exact: true })).toBeVisible();

  await pickWordList(page, [], "empty.json");

  await expect(problems(page)).toHaveText(["The word list is empty."]);
  await expect(dropHeading(page)).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("lists the problems of a word", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, { words: [{ lemma: "sehen" }] });

  await expect(problems(page)).toHaveText([
    'Word 1: "count" must be a number.',
    'Word 1: "sentences" must be an array of strings.',
  ]);
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("lists five problems and counts the others", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, [sehen, "denken", { lemma: " ", count: "29", sentences: [1] }, {}]);

  await expect(problems(page)).toHaveText([
    "Word 2: expected an object.",
    'Word 3: "lemma" must be a non-empty string.',
    'Word 3: "count" must be a number.',
    'Word 3: "sentences" must be an array of strings.',
    'Word 4: "lemma" must be a non-empty string.',
    "… and 2 more problems.",
  ]);
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("remembers the details of a word", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, [
    {
      lemma: " Geschichte ",
      word_type: "noun",
      article: "Die",
      count: 25.9,
      sentences: [
        "Satz eins.",
        " ",
        " Satz zwei. ",
        "Satz drei.",
        "Satz vier.",
        "Satz fünf.",
        "Satz sechs.",
      ],
    },
  ]);

  await expect(subheading(page, "Geschichte")).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toEqual([
    {
      word: "Geschichte",
      wordType: "noun",
      article: "die",
      count: 25,
      sentences: ["Satz eins.", "Satz zwei.", "Satz drei.", "Satz vier.", "Satz fünf."],
    },
  ]);
});

test("the first in the alphabet comes first among equally frequent words", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, [
    { lemma: "denken", count: 29, sentences: [] },
    { lemma: "bauen", count: 29, sentences: [] },
    { lemma: "sehen", count: 12, sentences: [] },
  ]);

  await expect(subheading(page, "bauen")).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  // Only the source's name and the count, and no sentence.
  await expect(page.getByRole("main").getByRole("paragraph")).toHaveText(["Word Triage A1", "Remaining: 3"]);
});
