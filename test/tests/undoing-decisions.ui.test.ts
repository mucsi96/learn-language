import type { Page } from "@playwright/test";
import { answerDrafts, holdAnswers, releaseAnswers } from "../ai.ts";
import { holdBack } from "../app.ts";
import {
  cardIds,
  createCard,
  createKnownWords,
  createWaitingWords,
  decidedWords,
  deleteCard,
  deleteKnownWord,
  getCard,
  knownWords,
  setReadiness,
  type WaitingWord,
  waitingWords,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  backToSources,
  completeHeading,
  createWordTriageA1,
  dropHeading,
  enableTranslation,
  failDecision,
  failUndo,
  failures,
  flashcard,
  importAnotherButton,
  knowButton,
  known,
  learnButton,
  newCards,
  pickWordList,
  progress,
  remaining,
  savingDecisions,
  subheading,
  toTriageLink,
  undoButton,
  undoUrl,
  unsaved,
  wordsPage,
} from "../word-triage.ts";

const sehen = { word: "sehen", count: 39 };
const denken = { word: "denken", count: 29 };
const geschichte = { word: "Geschichte", count: 25 };

/** A word list as the analyzer writes it. */
const wordList = [
  { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
  { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
  { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
];

/** Opens the Import Words page of the source "Word Triage A1", at which `words` wait. */
async function openWithWords(
  page: Page,
  words: (Pick<WaitingWord, "word"> & Partial<WaitingWord>)[],
): Promise<void> {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", words);
  await page.goto(wordsPage("word-triage-a1"));
  await expect(subheading(page, words[0].word)).toBeVisible();
}

/** Has the only model of Translation translate words as `hungarian` says. */
async function translate(hungarian: Record<string, string>): Promise<void> {
  await enableTranslation();
  await answerDrafts({ hungarian });
}

/** Checks that soon exactly `words` wait at the source, in the order they were uploaded. */
const expectWaiting = (...words: string[]) =>
  expect.poll(async () => (await waitingWords("word-triage-a1")).map(({ word }) => word)).toEqual(words);

const rememberedWords = async () => (await knownWords()).map(({ word }) => word);

test("takes back the last decision", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, wordList);
  await knowButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);

  await undoButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expectWaiting("sehen", "denken", "Geschichte");
  expect(await knownWords()).toEqual([]);
});

test("takes back one decision after another", async ({ page }) => {
  await translate({ denken: "gondolkodni" });
  await openWithWords(page, [sehen, denken, geschichte]);

  await expect(undoButton(page)).toBeDisabled();

  await knowButton(page).click();
  await learnButton(page).click();
  await flashcard(page).click();
  await undoButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "0");
  await expect(undoButton(page)).toBeDisabled();
  // So that the next key press does not start at the top of the page.
  await expect(undoButton(page)).toBeFocused();
  await expectWaiting("sehen", "denken", "Geschichte");
  expect(await knownWords()).toEqual([]);
  expect(await cardIds("word-triage-a1")).toEqual([]);
});

test("decisions from before a reload stay", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await page.reload();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(undoButton(page)).toBeDisabled();
});

test("decides differently after undoing", async ({ page }) => {
  await translate({ sehen: "látni" });
  await openWithWords(page, [sehen, denken]);

  await knowButton(page).click();
  await undoButton(page).click();
  await learnButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([]);
  expect(await cardIds("word-triage-a1")).toEqual(["sehen-latni"]);
  expect(await getCard("sehen-latni")).toMatchObject({ readiness: "DRAFT" });
});

test("an undone word is on its front", async ({ page }) => {
  await openWithWords(page, [{ ...geschichte, article: "die" }, { word: "Film", count: 20 }]);
  await flashcard(page).click();
  await expect(subheading(page, "die Geschichte")).toBeVisible();
  await knowButton(page).click();
  await expect(subheading(page, "Film")).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(flashcard(page)).toHaveAttribute("aria-pressed", "false");
});

test("Backspace and U undo", async ({ page }) => {
  await openWithWords(page, [sehen, denken, geschichte]);
  await expect(undoButton(page)).toHaveAccessibleDescription("Undo (Backspace)");

  await page.keyboard.press("Backspace");

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();

  await page.keyboard.press("k");
  await page.keyboard.press("k");
  await expect(subheading(page, "Geschichte")).toBeVisible();
  await page.keyboard.press("Backspace");

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();

  await page.keyboard.press("u");

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
});

test("nothing can be undone after the last word", async ({ page }) => {
  await openWithWords(page, [sehen]);
  await knowButton(page).click();
  await expect(completeHeading(page)).toBeVisible();
  await expect(allSaved(page)).toBeVisible();

  await expect(undoButton(page)).toHaveCount(0);

  await page.keyboard.press("Backspace");
  await page.keyboard.press("u");

  // Undoing would show the word again at once.
  await expect(completeHeading(page)).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
});

test("a word known before stays known", async ({ page }) => {
  await createKnownWords([{ word: "haus", hungarianTranslation: "ház" }]);
  await openWithWords(page, [
    { word: "Haus", count: 9 },
    { word: "Film", count: 5 },
  ]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "Haus")).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
  await expectWaiting("Haus", "Film");
  expect(await knownWords()).toEqual([{ word: "haus", hungarianTranslation: "ház" }]);
});

test("a known word deleted since is no problem", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await deleteKnownWord("sehen");
  expect(await knownWords()).toEqual([]);

  await undoButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expectWaiting("sehen", "denken");
  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(failures(page)).toHaveCount(0);
  await expect(unsaved(page, 1)).toHaveCount(0);
});

test("takes the draft card back", async ({ page }) => {
  await translate({ denken: "gondolkodni", "Wir denken an dich.": "Rád gondolunk." });
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, wordList);
  await knowButton(page).click();
  await expect(subheading(page, "denken")).toBeVisible();
  await learnButton(page).click();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect.poll(() => cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await getCard("denken-gondolkodni")).toMatchObject({ readiness: "DRAFT" });

  await undoButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();
  await expectWaiting("denken", "Geschichte");
  expect(await cardIds("word-triage-a1")).toEqual([]);
  expect(await rememberedWords()).toEqual(["sehen"]);
});

test("a card that existed before stays", async ({ page }) => {
  await translate({ denken: "gondolkodni" });
  await openWithWords(page, [denken, { word: "sehen", count: 12 }]);
  await createCard({
    id: "denken-gondolkodni",
    sourceId: "word-triage-a1",
    readiness: "DRAFT",
    type: "VOCABULARY",
    data: { word: "denken", translation: { hu: "gondolkodni" } },
  });
  const existing = await getCard("denken-gondolkodni");
  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();
  await expectWaiting("denken", "sehen");
  expect(await cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await getCard("denken-gondolkodni")).toEqual(existing);
});

test("a card deleted since is no problem", async ({ page }) => {
  await translate({ denken: "gondolkodni" });
  await openWithWords(page, [denken, { word: "sehen", count: 12 }]);
  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await deleteCard("denken-gondolkodni");
  expect(await cardIds("word-triage-a1")).toEqual([]);

  await undoButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expectWaiting("denken", "sehen");
  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(failures(page)).toHaveCount(0);
});

test("a card that is no longer a draft stays", async ({ page }) => {
  await translate({ denken: "gondolkodni" });
  await openWithWords(page, [denken, { word: "sehen", count: 12 }]);
  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  // As if it was completed in another tab.
  await setReadiness("denken-gondolkodni", "IN_REVIEW");
  const completed = await getCard("denken-gondolkodni");

  await undoButton(page).click();

  await expect(failures(page)).toHaveText(
    /^An error occurred\.\s*The card created for this word is no longer a draft$/,
  );
  await expect(unsaved(page, 1)).toBeVisible();
  expect(completed).toMatchObject({ readiness: "IN_REVIEW" });
  expect(await getCard("denken-gondolkodni")).toEqual(completed);
  await expectWaiting("sehen");

  await page.reload();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("undoes a decision that is still being saved", async ({ page }) => {
  await translate({ denken: "gondolkodni" });
  await holdAnswers("denken");
  await openWithWords(page, [denken, { word: "sehen", count: 12 }]);
  await learnButton(page).click();
  await expect(savingDecisions(page)).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();
  await expect(savingDecisions(page)).toBeVisible();

  await releaseAnswers("denken");

  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(unsaved(page, 1)).toHaveCount(0);
  expect(await cardIds("word-triage-a1")).toEqual([]);
  await expectWaiting("denken", "sehen");
});

test("goes on undoing after the page was left", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  const answer = await holdBack(page, undoUrl);
  await knowButton(page).click();
  await undoButton(page).click();
  await expect(savingDecisions(page)).toBeVisible();

  await backToSources(page).click();

  // The decision is saved, and not undone yet.
  await expect(toTriageLink(page, "Word Triage A1", 1)).toBeVisible();

  answer();

  await expectWaiting("sehen", "denken");
  expect(await knownWords()).toEqual([]);
  await expect(toTriageLink(page, "Word Triage A1", 2)).toBeVisible();
});

test("undoing settles a decision that failed", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  await failDecision(page);
  await knowButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(unsaved(page, 1)).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
  await expect(unsaved(page, 1)).toHaveCount(0);

  await knowButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
});

test("undoing leaves the decision of another tab", async ({ page, context }) => {
  await openWithWords(page, [sehen, denken]);
  const secondTab = await context.newPage();
  await secondTab.goto(wordsPage("word-triage-a1"));
  await knowButton(secondTab).click();
  await expect(allSaved(secondTab)).toBeVisible();
  await knowButton(page).click();
  await expect(unsaved(page, 1)).toBeVisible();

  await undoButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(unsaved(page, 1)).toHaveCount(0);

  // Had the decision of the other tab been undone, this one would be saved.
  await knowButton(page).click();

  await expect(unsaved(page, 1)).toBeVisible();
  expect(await decidedWords("word-triage-a1")).toEqual([{ word: "sehen", decision: "KNOWN" }]);
  expect(await rememberedWords()).toEqual(["sehen"]);
});

test("a decision stays when undoing fails", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await failUndo(page);

  await undoButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(failures(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
  await expectWaiting("denken");

  await page.reload();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  await expect(unsaved(page, 1)).toHaveCount(0);
});

test("a triage finished in another tab cannot be undone", async ({ page, context }) => {
  await openWithWords(page, [sehen, denken]);
  const secondTab = await context.newPage();
  await secondTab.goto(wordsPage("word-triage-a1"));
  await expect(subheading(secondTab, "sehen")).toBeVisible();
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await secondTab.reload();
  await expect(subheading(secondTab, "denken")).toBeVisible();
  await knowButton(secondTab).click();
  await importAnotherButton(secondTab).click();
  await expect(dropHeading(secondTab)).toBeVisible();

  await undoButton(page).click();

  await expect(unsaved(page, 1)).toBeVisible();
  expect(await rememberedWords()).toEqual(["denken", "sehen"]);
});

test("nothing is left to save after undoing", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await page.reload();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(allSaved(page)).toBeVisible();

  await knowButton(page).click();
  await importAnotherButton(page).click();
  await pickWordList(page, [
    { lemma: "Film", count: 20, sentences: [] },
    { lemma: "Haus", count: 9, sentences: [] },
  ]);
  await knowButton(page).click();
  await undoButton(page).click();

  await expect(subheading(page, "Film")).toBeVisible();
  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(allSaved(page)).toHaveCount(0);
  await expectWaiting("Film", "Haus");
});
