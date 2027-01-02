import type { Page } from "@playwright/test";
import { holdBack } from "../app.ts";
import { createWaitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createGoetheA1 } from "../page-areas.ts";
import {
  backToSources,
  createWordTriageA1,
  loadingWords,
  remaining,
  sourceName,
  subheading,
  wordsPage,
} from "../word-triage.ts";

const mainHeading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name, exact: true });
const failure = (page: Page) => subheading(page, "Could not load the word queue");
const dropHeading = (page: Page) => subheading(page, "Drop a word list");
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

test("the most frequent word is next", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [
    { word: "denken", count: 29, sentences: ["Wir denken an dich."] },
    {
      word: "Geschichte",
      count: 39,
      article: "die",
      sentences: ["Die Geschichte ist lang.", "Ich kenne die Geschichte."],
    },
    { word: "sehen", count: 12 },
  ]);

  await page.goto(wordsPage("word-triage-a1"));

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(page.getByText("Die Geschichte ist lang.", { exact: true })).toBeVisible();
  await expect(remaining(page, 3)).toBeVisible();
  await expect(page.getByText("Ich kenne die Geschichte.")).toHaveCount(0);
  await expect(dropHeading(page)).toHaveCount(0);

  await expect(mainHeading(page, "Word triage")).toBeVisible();
  await expect(sourceName(page, "Word Triage A1")).toBeVisible();
  await expect(page).toHaveTitle("Word Triage | Learn language");
  // The header has no source switcher, only the profile menu.
  await expect(page.getByRole("banner").getByRole("button")).toHaveCount(1);

  await page.reload();

  await expect(subheading(page, "Geschichte")).toBeVisible();

  await backToSources(page).click();

  await expect(mainHeading(page, "Sources")).toBeVisible();
});

test("a word that becomes known keeps waiting", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }]);
  await page.goto("/settings/known-words");
  await page.getByRole("textbox", { name: "Words to import", exact: true }).fill("sehen");
  await page.getByRole("button", { name: "Import words", exact: true }).click();
  await expect(page.getByText("1 new words imported", { exact: true })).toBeVisible();

  await page.goto(wordsPage("word-triage-a1"));

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();
});

test("shows that the words are loading", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }]);
  const answerSource = await holdBack(page, "**/api/source?*");
  const answerWords = await holdBack(page, "**/api/word-triage?*");

  const expectOnlyLoading = async () => {
    await expect(loadingWords(page)).toBeVisible();
    await expect(dropHeading(page)).toHaveCount(0);
    await expect(subheading(page, "sehen")).toHaveCount(0);
  };

  await page.goto(wordsPage("word-triage-a1"));

  // Until the source is known, its identifier stands in for its name.
  await expect(sourceName(page, "word-triage-a1")).toBeVisible();
  await expectOnlyLoading();

  answerSource();

  await expect(sourceName(page, "Word Triage A1")).toBeVisible();
  await expectOnlyLoading();

  answerWords();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(loadingWords(page)).toHaveCount(0);
});

test("another kind of source has no word triage", async ({ page }) => {
  await createGoetheA1();

  await page.goto(wordsPage("goethe-a1"));

  await expect(subheading(page, "Word triage is not available here")).toBeVisible();
  await expect(page.getByText("Only word triage sources can import a word list.", { exact: true })).toBeVisible();
  await expect(dropHeading(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveCount(0);

  // The first one is above the main heading, as on every Import Words page.
  await expect(backToSources(page)).toHaveCount(2);
  await backToSources(page).last().click();

  await expect(mainHeading(page, "Sources")).toBeVisible();
});

test("loading can be tried again", async ({ page }) => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }]);

  // The page needs the source as well as its words, and either can fail.
  for (const url of ["**/api/word-triage?*", "**/api/source?*"]) {
    await page.route(url, (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }), {
      times: 1,
    });

    await page.goto(wordsPage("word-triage-a1"));

    await expect(failure(page)).toBeVisible();
    await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
    await expect(dropHeading(page)).toHaveCount(0);

    await page.getByRole("button", { name: "Try again", exact: true }).click();

    await expect(subheading(page, "sehen")).toBeVisible();
    await expect(failure(page)).toHaveCount(0);
  }
});

test("an unknown source is reported", async ({ page }) => {
  await page.goto(wordsPage("no-such-source"));

  await expect(failure(page)).toBeVisible();
  await expect(dropHeading(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Not found$/);
});
