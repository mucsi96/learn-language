import { cardIds, createKnownWords, createWaitingWords, knownWords, rememberedCalls, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  completeHeading,
  createWordTriageA1,
  dropHeading,
  failures,
  knowButton,
  remaining,
  subheading,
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
  await expect(page.getByText("Marked as known: 1", { exact: true })).toBeVisible();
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
