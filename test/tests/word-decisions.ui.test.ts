import { cardIds, createKnownWords, createWaitingWords, knownWords, rememberedCalls, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  anySummary,
  completeHeading,
  createWordTriageA1,
  dropHeading,
  failures,
  importAnotherButton,
  knowButton,
  known,
  markedAsKnown,
  pickWordList,
  remaining,
  subheading,
  summary,
  wordsPage,
} from "../word-triage.ts";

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

  await knowButton(page).click();

  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "geschichte", hungarianTranslation: null }]);
  expect(await rememberedCalls()).toEqual([]);
  expect(await cardIds("word-triage-a1")).toEqual([]);

  // It was the last word.
  await expect(completeHeading(page)).toBeVisible();
  await expect(markedAsKnown(page, 1)).toBeVisible();
  await expect(knowButton(page)).toHaveCount(0);
  await expect(dropHeading(page)).toHaveCount(0);

  await page.reload();

  await expect(dropHeading(page)).toBeVisible();
  await expect(completeHeading(page)).toHaveCount(0);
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
