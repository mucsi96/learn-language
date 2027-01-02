import type { Page } from "@playwright/test";
import { answerDrafts } from "../ai.ts";
import { goWithinApp, holdBack } from "../app.ts";
import { cardIds, createWaitingWords, knownWords, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  backToSources,
  completeHeading,
  createWordTriageA1,
  decided,
  decisionsUrl,
  dropHeading,
  enableTranslation,
  failDecision,
  failReadingWords,
  failures,
  importAnotherButton,
  knowButton,
  known,
  learnButton,
  loadingWords,
  mainHeading,
  newCards,
  notFinished,
  pickWordList,
  progress,
  remaining,
  savingDecisions,
  sourceName,
  subheading,
  undoButton,
  unsaved,
  wordsAreBack,
  wordsPage,
} from "../word-triage.ts";

const sehen = { word: "sehen", count: 39 };
const denken = { word: "denken", count: 29 };
const geschichte = { word: "Geschichte", count: 25 };
const film = { word: "Film", count: 20 };

/** Opens the Import Words page of the source "Word Triage A1", at which `words` wait. */
async function openWithWords(page: Page, words: { word: string; count: number }[]): Promise<void> {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", words);
  await page.goto(wordsPage("word-triage-a1"));
  await expect(subheading(page, words[0].word)).toBeVisible();
}

const rememberedWords = async () => (await knownWords()).map(({ word }) => word);

/** Records when the page sends a decision and when it has the answer. */
function watchDecisions(page: Page): string[] {
  const events: string[] = [];
  const isDecision = (url: string) => url.includes("/api/word-triage/decisions?");
  page.on("request", (request) => {
    if (isDecision(request.url())) events.push("sent");
  });
  page.on("response", (response) => {
    if (isDecision(response.url())) events.push("answered");
  });
  return events;
}

test("counts the decisions", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await openWithWords(page, [sehen, denken, geschichte, film]);

  await expect(known(page, 0)).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();
  await expect(remaining(page, 4)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "0");

  await knowButton(page).click();

  await expect(known(page, 1)).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "25");

  await learnButton(page).click();

  await expect(known(page, 1)).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "50");
});

test("saves one decision after another", async ({ page }) => {
  await openWithWords(page, [sehen, denken, geschichte]);
  const answer = await holdBack(page, decisionsUrl);
  const events = watchDecisions(page);

  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(allSaved(page)).toHaveCount(0);

  await knowButton(page).click();
  await knowButton(page).click();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(savingDecisions(page)).toBeVisible();
  await expect(allSaved(page)).toHaveCount(0);

  answer();

  await expect(allSaved(page)).toBeVisible();
  await expect(savingDecisions(page)).toHaveCount(0);
  expect(events).toEqual(["sent", "answered", "sent", "answered"]);
  expect(await rememberedWords()).toEqual(["denken", "sehen"]);
});

test("goes on saving after the page was left", async ({ page }) => {
  await openWithWords(page, [sehen, denken, geschichte]);
  const answer = await holdBack(page, decisionsUrl);

  await knowButton(page).click();
  await knowButton(page).click();
  await expect(savingDecisions(page)).toBeVisible();
  await backToSources(page).click();
  await expect(mainHeading(page, "Sources")).toBeVisible();
  await goWithinApp(page, "/settings/known-words");
  await expect(page.getByRole("heading", { name: "Known Words (0)", exact: true })).toBeVisible();
  answer();

  await expect.poll(rememberedWords).toEqual(["denken", "sehen"]);
  await expect(page.getByRole("heading", { name: "Known Words (2)", exact: true })).toBeVisible();
  expect((await waitingWords("word-triage-a1")).map(({ word }) => word)).toEqual(["Geschichte"]);
});

test("waits for decisions still being saved when the page is opened again", async ({ page }) => {
  await openWithWords(page, [sehen, denken, geschichte]);
  const answer = await holdBack(page, decisionsUrl);
  await knowButton(page).click();
  await knowButton(page).click();
  await backToSources(page).click();
  await expect(mainHeading(page, "Sources")).toBeVisible();
  // Within a few milliseconds, faster than any learner, the app would still have the words from before.
  await expect(sourceName(page, "Word Triage A1")).toBeVisible();

  await goWithinApp(page, wordsPage("word-triage-a1"));

  await expect(loadingWords(page)).toBeVisible();

  answer();

  // Never a word that was decided already.
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Geschichte");
  await expect(known(page, 2)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("a failed decision is asked again after a reload", async ({ page }) => {
  await openWithWords(page, [sehen, denken]);
  await failDecision(page);

  await knowButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(allSaved(page)).toHaveCount(0);
  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(failures(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await page.reload();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
  await expect(unsaved(page, 1)).toHaveCount(0);
  expect(await knownWords()).toEqual([]);
});

test("a decision that fails keeps the word", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));
  await failDecision(page);

  await pickWordList(page, [
    { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
    { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
  ]);
  await knowButton(page).click();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(failures(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await knowButton(page).click();
  await knowButton(page).click();

  await expect(completeHeading(page)).toBeVisible();
  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(allSaved(page)).toHaveCount(0);

  await importAnotherButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  expect((await waitingWords("word-triage-a1")).map(({ word }) => word)).toEqual(["sehen"]);
  expect(await rememberedWords()).toEqual(["denken", "geschichte"]);
});

test("words of failed decisions come back", async ({ page }) => {
  await openWithWords(page, [sehen, denken, geschichte]);
  await failDecision(page);
  await knowButton(page).click();
  await knowButton(page).click();
  await knowButton(page).click();

  await importAnotherButton(page).click();

  await expect(wordsAreBack(page)).toBeVisible();
  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(known(page, 2)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  await expect(undoButton(page)).toBeDisabled();
  await expect(unsaved(page, 1)).toHaveCount(0);

  await knowButton(page).click();

  await expect(completeHeading(page)).toBeVisible();
  await expect(decided(page, { known: 3, drafts: 0 })).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
});

test("another list waits for the last save", async ({ page }) => {
  await openWithWords(page, [sehen]);
  const answer = await holdBack(page, decisionsUrl);
  await knowButton(page).click();

  await importAnotherButton(page).click();

  await expect(importAnotherButton(page)).toBeDisabled();
  await expect(completeHeading(page)).toBeVisible();

  // As if they were uploaded in another tab meanwhile.
  await createWaitingWords("word-triage-a1", [denken]);
  answer();

  await expect(page.getByRole("heading", { level: 2 })).toHaveText("denken");
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
  await expect(wordsAreBack(page)).toHaveCount(0);
});

test("words of failed decisions can be asked for again when reading them fails", async ({ page }) => {
  await openWithWords(page, [sehen]);
  await failDecision(page);
  await knowButton(page).click();
  await expect(unsaved(page, 1)).toBeVisible();
  await failReadingWords(page);

  await importAnotherButton(page).click();

  await expect(notFinished(page)).toBeVisible();
  await expect(completeHeading(page)).toBeVisible();
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(wordsAreBack(page)).toHaveCount(0);

  await importAnotherButton(page).click();

  await expect(wordsAreBack(page)).toBeVisible();
  await expect(subheading(page, "sehen")).toBeVisible();
});

test("a word is decided once", async ({ page, context }) => {
  await enableTranslation();
  await openWithWords(page, [sehen]);
  const secondTab = await context.newPage();
  await secondTab.goto(wordsPage("word-triage-a1"));
  await expect(subheading(secondTab, "sehen")).toBeVisible();
  await knowButton(page).click();
  await expect(allSaved(page)).toBeVisible();

  await learnButton(secondTab).click();

  await expect(unsaved(secondTab, 1)).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual([]);
  expect(await rememberedWords()).toEqual(["sehen"]);

  await importAnotherButton(secondTab).click();

  await expect(dropHeading(secondTab)).toBeVisible();
  await expect(wordsAreBack(secondTab)).toBeVisible();
});
