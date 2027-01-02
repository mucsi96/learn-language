import type { Page } from "@playwright/test";
import { holdBack } from "../app.ts";
import { createSource, createWaitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  backToSources,
  completeHeading,
  createWordTriageA1,
  decided,
  decisionsUrl,
  dropHeading,
  failFinishing,
  failures,
  importAnotherButton,
  knowButton,
  known,
  mainHeading,
  notFinished,
  pickWordList,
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

/** Checks that the source needs no attention, neither for words to triage nor for its cards. */
async function expectAllClear(page: Page, name: string): Promise<void> {
  await expect(sourceRow(page, name).getByRole("cell", { name: "All clear", exact: true })).toBeVisible();
  await expect(sourceRow(page, name).getByText("to triage")).toHaveCount(0);
}

test("the Sources page leads back to the next word", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, [
    { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
    { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
  ]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await backToSources(page).click();

  await expect(toTriageLink(page, "Word Triage A1", 2)).toBeVisible();
  await expect(sourceRow(page, "Word Triage A1").getByText("All clear")).toHaveCount(0);

  await toTriageLink(page, "Word Triage A1", 2).click();

  await expect(page).toHaveURL(wordsPage("word-triage-a1"));
  await expect(subheading(page, "denken")).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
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
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }], new Date(Date.now() - 15 * day));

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
