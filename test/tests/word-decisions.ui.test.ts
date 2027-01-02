import { answerDrafts } from "../ai.ts";
import { tableColumns } from "../app.ts";
import { cardIds, createKnownWords, createWaitingWords, getCard, knownWords, rememberedCalls, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  anySummary,
  completeHeading,
  createWordTriageA1,
  decided,
  dropHeading,
  enableTranslation,
  failures,
  flashcard,
  importAnotherButton,
  knowButton,
  known,
  learnButton,
  newCards,
  pickWordList,
  remaining,
  reviewDraftsLink,
  subheading,
  summary,
  wordsPage,
} from "../word-triage.ts";

test("triages a word list into known words and draft cards", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni", "Wir denken an dich.": "Rád gondolunk." } });
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
    { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
  ]);

  await expect(summary(page, { inFile: 3, toTriage: 3 })).toBeVisible();
  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(page.getByText("Ich kann dich sehen.", { exact: true })).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();

  await knowButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();

  await learnButton(page).click();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();

  await knowButton(page).click();

  await expect(completeHeading(page)).toBeVisible();
  await expect(decided(page, { known: 2, drafts: 1 })).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([
    { word: "geschichte", hungarianTranslation: null },
    { word: "sehen", hungarianTranslation: null },
  ]);
  expect(await cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await getCard("denken-gondolkodni")).toMatchObject({ readiness: "DRAFT" });
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("goes on after a reload", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
  ]);
  await page.goto(wordsPage("word-triage-a1"));

  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await page.reload();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("a known noun is added without its article", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "Geschichte", count: 25, article: "die" }]);
  await page.goto(wordsPage("word-triage-a1"));

  await flashcard(page).click();
  await expect(subheading(page, "die Geschichte")).toBeVisible();
  await knowButton(page).click();

  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "geschichte", hungarianTranslation: null }]);
  expect(await rememberedCalls()).toEqual([]);
  expect(await cardIds("word-triage-a1")).toEqual([]);

  // It was the last word.
  await expect(completeHeading(page)).toBeVisible();
  await expect(decided(page, { known: 1, drafts: 0 })).toBeVisible();
});

test("a word that is known by then stays as it is", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "Haus", count: 9 }]);
  await createKnownWords([{ word: "haus", hungarianTranslation: "ház" }]);
  await page.goto(wordsPage("word-triage-a1"));

  await knowButton(page).click();

  await expect(allSaved(page)).toBeVisible();
  await expect(failures(page)).toHaveCount(0);
  expect(await knownWords()).toEqual([{ word: "haus", hungarianTranslation: "ház" }]);
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("sums up after the last word", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
  ]);
  await page.goto(wordsPage("word-triage-a1"));

  await knowButton(page).click();
  await learnButton(page).click();

  await expect(completeHeading(page)).toBeVisible();
  await expect(decided(page, { known: 1, drafts: 1 })).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  await expect(flashcard(page)).toHaveCount(0);
  await expect(knowButton(page)).toHaveCount(0);
  await expect(learnButton(page)).toHaveCount(0);
  await expect(dropHeading(page)).toHaveCount(0);

  await reviewDraftsLink(page).click();

  await expect(page).toHaveURL("/sources/word-triage-a1/cards?readiness=draft");
  await expect
    .poll(() => tableColumns(page.getByRole("table", { name: "Cards", exact: true }), ["ID"]))
    .toEqual([{ ID: "denken-gondolkodni" }]);

  await page.goto(wordsPage("word-triage-a1"));

  await expect(dropHeading(page)).toBeVisible();
  await expect(completeHeading(page)).toHaveCount(0);
});

test("takes a second list", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, [{ lemma: "sehen", count: 39, sentences: [] }]);
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await expect(summary(page, { inFile: 1, toTriage: 1 })).toBeVisible();

  await importAnotherButton(page).click();

  await expect(dropHeading(page)).toBeVisible();
  await expect(completeHeading(page)).toHaveCount(0);
  await expect(allSaved(page)).toHaveCount(0);
  await expect(anySummary(page)).toHaveCount(0);

  await pickWordList(page, [
    { lemma: "sehen", count: 5, sentences: [] },
    { lemma: "denken", count: 29, sentences: [] },
  ]);

  await expect(summary(page, { inFile: 2, toTriage: 1, known: 1 })).toBeVisible();
  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("a word decided before can wait again", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen", count: 39 }]);
  await page.goto(wordsPage("word-triage-a1"));
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await page.goto("/settings/known-words");
  await page
    .getByRole("row", { name: /^sehen/ })
    .getByRole("button", { name: "Delete word", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Known Words (0)", exact: true })).toBeVisible();

  await page.goto(wordsPage("word-triage-a1"));
  await pickWordList(page, [{ lemma: "sehen", count: 39, sentences: [] }]);

  await expect(summary(page, { inFile: 1, toTriage: 1 })).toBeVisible();
  await expect(subheading(page, "sehen")).toBeVisible();
});
