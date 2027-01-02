import type { Page } from "@playwright/test";
import { answerDrafts } from "../ai.ts";
import { holdBack } from "../app.ts";
import {
  createDecidedWords,
  createKnownWords,
  createSource,
  createWaitingWords,
  decidedWords,
  knownWords,
  waitingWords,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  backToSources,
  completeHeading,
  createWordTriage,
  createWordTriageA1,
  decided,
  decisionsUrl,
  dropHeading,
  enableTranslation,
  failFinishing,
  failures,
  importAnotherButton,
  knowButton,
  known,
  learnButton,
  mainHeading,
  newCards,
  notFinished,
  pickWordList,
  progress,
  remaining,
  sourceRow,
  stagingWords,
  subheading,
  toTriageLink,
  wordsPage,
} from "../word-triage.ts";

const day = 24 * 60 * 60 * 1000;
const sehen = { word: "sehen", count: 39 };
const denken = { word: "denken", count: 29 };
const geschichte = { word: "Geschichte", count: 25 };
const film = { word: "Film", count: 20 };

/** A word list as the analyzer writes it. */
const wordList = [
  { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
  { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
  { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
];

const daysAgo = (days: number) => new Date(Date.now() - days * day);
const rememberedWords = async () => (await knownWords()).map(({ word }) => word);

/** Checks that the source needs no attention, neither for words to triage nor for its cards. */
async function expectAllClear(page: Page, name: string): Promise<void> {
  await expect(sourceRow(page, name).getByRole("cell", { name: "All clear", exact: true })).toBeVisible();
  await expect(sourceRow(page, name).getByText("to triage")).toHaveCount(0);
}

test("the Sources page leads back to the next word", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, wordList);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await backToSources(page).click();

  await expect(toTriageLink(page, "Word Triage A1", 2)).toBeVisible();
  await expect(sourceRow(page, "Word Triage A1").getByText("All clear")).toHaveCount(0);

  await toTriageLink(page, "Word Triage A1", 2).click();

  await expect(page).toHaveURL(wordsPage("word-triage-a1"));
  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
});

test("the counts go on after a reload", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [sehen, denken, geschichte, film]);
  await page.goto(wordsPage("word-triage-a1"));
  await knowButton(page).click();
  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await page.reload();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "50");
  await expect(allSaved(page)).toBeVisible();

  await knowButton(page).click();

  await expect(known(page, 2)).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "75");
});

test("decisions are forgotten after 14 days", async ({ page }) => {
  await createWordTriageA1();
  await createKnownWords([{ word: "sehen" }]);
  await createDecidedWords("word-triage-a1", [{ word: "sehen", decision: "KNOWN" }], daysAgo(15));
  await createWaitingWords("word-triage-a1", [denken], daysAgo(2));

  await page.goto(wordsPage("word-triage-a1"));

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  expect(await rememberedWords()).toEqual(["sehen"]);
});

test("each source has its own counts", async ({ page }) => {
  await createWordTriage("roman", "Roman");
  await createWordTriage("serie", "Serie");
  await createDecidedWords("roman", [{ word: "sehen", decision: "KNOWN" }]);
  await createWaitingWords("roman", [denken]);
  await createWaitingWords("serie", [film]);

  await page.goto(wordsPage("serie"));

  await expect(subheading(page, "Film")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();

  await page.goto(wordsPage("roman"));

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("finishing clears the queue", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, wordList);
  await knowButton(page).click();
  await knowButton(page).click();
  await knowButton(page).click();
  await expect(completeHeading(page)).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await decidedWords("word-triage-a1")).toEqual([
    { word: "sehen", decision: "KNOWN" },
    { word: "denken", decision: "KNOWN" },
    { word: "Geschichte", decision: "KNOWN" },
  ]);

  await importAnotherButton(page).click();

  await expect(dropHeading(page)).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toEqual([]);
  expect(await decidedWords("word-triage-a1")).toEqual([]);
  expect(await rememberedWords()).toEqual(["denken", "geschichte", "sehen"]);

  await page.reload();

  await expect(dropHeading(page)).toBeVisible();
  await expect(completeHeading(page)).toHaveCount(0);
});

test("the number to triage follows the decisions", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [sehen, denken]);
  await page.goto("/sources");

  await toTriageLink(page, "Word Triage A1", 2).click();
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await backToSources(page).click();

  await expect(toTriageLink(page, "Word Triage A1", 1)).toBeVisible();

  await toTriageLink(page, "Word Triage A1", 1).click();
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await backToSources(page).click();

  await expectAllClear(page, "Word Triage A1");
});

test("the number to triage follows a decision saved late", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [sehen, denken]);
  const answer = await holdBack(page, decisionsUrl);
  await page.goto(wordsPage("word-triage-a1"));
  await knowButton(page).click();
  await backToSources(page).click();
  await expect(toTriageLink(page, "Word Triage A1", 2)).toBeVisible();

  answer();

  await expect(toTriageLink(page, "Word Triage A1", 1)).toBeVisible();
});

test("the number to triage follows a list uploaded late", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await expect(dropHeading(page)).toBeVisible();
  const answer = await holdBack(page, "**/api/word-triage?*");
  await pickWordList(page, [{ lemma: "sehen", count: 39, sentences: [] }]);
  await expect(stagingWords(page)).toBeVisible();
  await backToSources(page).click();
  await expect(mainHeading(page, "Sources")).toBeVisible();
  await expectAllClear(page, "Word Triage A1");

  answer();

  await expect(toTriageLink(page, "Word Triage A1", 1)).toBeVisible();
});

test("expired words need no attention", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }], daysAgo(15));

  await page.goto("/sources");

  await expectAllClear(page, "Word Triage A1");
});

test("words at a source of another type need no attention", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" });
  await createWaitingWords("ckad-prep", [sehen]);

  await page.goto("/sources");

  await expectAllClear(page, "CKAD Prep");
});

test("finishing can be tried again", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [sehen]);
  await page.goto(wordsPage("word-triage-a1"));
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await failFinishing(page);

  await importAnotherButton(page).click();

  await expect(notFinished(page)).toBeVisible();
  await expect(failures(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(completeHeading(page)).toBeVisible();
  await expect(decided(page, { known: 1, drafts: 0 })).toBeVisible();
  await expect(importAnotherButton(page)).toBeEnabled();

  await importAnotherButton(page).click();

  await expect(dropHeading(page)).toBeVisible();
});

test("words uploaded in another tab are next", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [sehen]);
  await page.goto(wordsPage("word-triage-a1"));
  await knowButton(page).click();
  await expect(completeHeading(page)).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  // As if it was uploaded in another tab.
  await createWaitingWords("word-triage-a1", [denken]);

  await importAnotherButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  await expect(dropHeading(page)).toHaveCount(0);
});
