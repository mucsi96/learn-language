import type { Page } from "@playwright/test";
import { goWithinApp, holdBack } from "../app.ts";
import { createWaitingWords, knownWords, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  backToSources,
  createWordTriageA1,
  decisionsUrl,
  failDecision,
  failures,
  knowButton,
  known,
  loadingWords,
  mainHeading,
  progress,
  remaining,
  savingDecisions,
  subheading,
  unsaved,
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
  await openWithWords(page, [sehen, denken, geschichte, film]);

  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 4)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "0");

  await knowButton(page).click();

  await expect(known(page, 1)).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expect(progress(page)).toHaveAttribute("aria-valuenow", "25");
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

  await goWithinApp(page, wordsPage("word-triage-a1"));

  await expect(loadingWords(page)).toBeVisible();

  answer();

  // Never a word that was decided already.
  await expect(page.getByRole("heading", { level: 2 })).toHaveText("Geschichte");
  await expect(known(page, 0)).toBeVisible();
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
