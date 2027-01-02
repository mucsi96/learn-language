import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, expectWithinScreenWidth, holdBack } from "../app.ts";
import { waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  anySummary,
  backToSources,
  chooseFile,
  createWordTriageA1,
  dropArea,
  dropFiles,
  dropHeading,
  instructions,
  knowButton,
  known,
  learnButton,
  mainHeading,
  newCards,
  pickWordList,
  problems,
  progress,
  remaining,
  sourceName,
  stagingWords,
  subheading,
  summary,
  wordsPage,
} from "../word-triage.ts";

const sehen = { lemma: "sehen", count: 39, sentences: [] };

const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });
const uploadFailure = (page: Page) => notification(page, "Could not stage the word list");

/** Opens the Import Words page of the source "Word Triage A1", at which no words wait. */
async function openWordTriageA1(page: Page): Promise<void> {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await expect(dropHeading(page)).toBeVisible();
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
  // Only the source's name, the counts and the instructions, and no sentence.
  await expect(page.getByRole("main").getByRole("paragraph")).toHaveText([
    "Word Triage A1",
    "Known: 0",
    "New cards: 0",
    "Remaining: 3",
    instructions,
  ]);
});

test("shows that the words are being uploaded", async ({ page }) => {
  await openWordTriageA1(page);
  const answer = await holdBack(page, "**/api/word-triage?*");

  await pickWordList(page, [sehen], "words.json");

  await expect(stagingWords(page)).toBeVisible();
  await expect(dropArea(page).getByText("words.json", { exact: true })).toBeVisible();
  await expect(chooseFile(page)).toBeDisabled();

  // Another file is not taken meanwhile.
  await dropFiles(page, { fileName: "notes.txt", content: "denken" });

  await expect(dropArea(page).getByText("words.json", { exact: true })).toBeVisible();
  await expect(dropArea(page).getByText("notes.txt", { exact: true })).toHaveCount(0);
  await expect(problems(page)).toHaveCount(0);

  answer();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(stagingWords(page)).toHaveCount(0);
});

test("a failed upload can be tried again", async ({ page }) => {
  await openWordTriageA1(page);
  await page.route(
    "**/api/word-triage?*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );

  await pickWordList(page, [sehen]);

  await expect(uploadFailure(page)).toBeVisible();
  await expect(notification(page, "An error occurred.")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(dropHeading(page)).toBeVisible();
  await expect(chooseFile(page)).toBeEnabled();
  await expect(stagingWords(page)).toHaveCount(0);
  await expect(anySummary(page)).toHaveCount(0);
  expect(await waitingWords("word-triage-a1")).toEqual([]);

  await pickWordList(page, [sehen]);

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("a word that is too long refuses the whole list", async ({ page }) => {
  await openWordTriageA1(page);

  await pickWordList(page, [sehen, { lemma: "a".repeat(256), count: 1, sentences: [] }]);

  await expect(uploadFailure(page)).toBeVisible();
  await expect(anySummary(page)).toHaveCount(0);
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("takes the words of a whole novel", async ({ page }) => {
  await openWordTriageA1(page);
  const novel = JSON.stringify(
    Array.from({ length: 15_000 }, (_, i) => ({
      lemma: `Wort${i}`,
      count: 15_000 - i,
      sentences: Array.from({ length: 5 }, (_, n) => `Satz ${n} mit Wort${i} ist ${"sehr ".repeat(16)}lang.`),
    })),
  );
  expect(Buffer.byteLength(novel) / 1_000_000).toBeCloseTo(9, 0);

  await pickWordList(page, novel);

  await expect(summary(page, { inFile: 15_000, toTriage: 15_000 })).toBeVisible({ timeout: 15_000 });
  await expect(remaining(page, 15_000)).toBeVisible();
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("a long word fits a phone screen", async ({ page }) => {
    const word = "Donaudampfschifffahrtsgesellschaft";
    const sentence =
      "Die Donaudampfschifffahrtsgesellschaft wurde vor fast zweihundert Jahren in Wien gegründet.";
    await openWordTriageA1(page);

    await expectWithinScreenWidth(page, [dropHeading(page), chooseFile(page)]);

    const fileName = `${word.repeat(3)}.json`;
    await pickWordList(page, [{}, {}], fileName);

    await expect(problems(page)).toHaveCount(6);
    await expectWithinScreenWidth(page, [dropArea(page).getByText(fileName, { exact: true }), problems(page).first()]);
    await expectNoSidewaysScrolling(page);

    await pickWordList(page, [{ lemma: word, count: 3, sentences: [sentence] }]);

    await expectWithinScreenWidth(page, [
      summary(page, { inFile: 1, toTriage: 1 }),
      subheading(page, word),
      page.getByText(sentence, { exact: true }),
      known(page, 0),
      newCards(page, 0),
      remaining(page, 1),
      progress(page),
      knowButton(page),
      learnButton(page),
    ]);
    await expectNoSidewaysScrolling(page);
  });
});
