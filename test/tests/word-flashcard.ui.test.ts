import type { Locator, Page } from "@playwright/test";
import { edges, expectNoSidewaysScrolling, expectWithinScreenWidth, themeColor } from "../app.ts";
import { createWaitingWords, type WaitingWord, waitingWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  allSaved,
  createWordTriageA1,
  flashcard,
  knowButton,
  known,
  learnButton,
  newCards,
  pickWordList,
  remaining,
  subheading,
  wordsPage,
} from "../word-triage.ts";

/** How often the text has the word, as the back of the flashcard shows it. */
const occurrences = (page: Page, count: number) =>
  page.getByRole("img", { name: `${count} occurrences in the source`, exact: true });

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

/** Expects the page's only label to be "Word type" reading `name`. */
async function expectWordType(page: Page, name: string): Promise<void> {
  await expect(page.getByRole("term")).toHaveText(["Word type"]);
  await expect(page.getByRole("definition")).toHaveText([name]);
}

async function expectNoWordType(page: Page): Promise<void> {
  await expect(page.getByRole("term")).toHaveCount(0);
}

/**
 * Expects of the words "sehen", "denken" and "Geschichte" only `next` on the flashcard and as a heading, and those
 * that `follow` on cards that show below the flashcard, each further down, without being read out.
 */
async function expectStack(page: Page, next: string, follow: string[]): Promise<void> {
  const shown = page.getByText(/^(sehen|denken|Geschichte)$/);
  await expect(shown).toHaveText([next, ...follow]);
  await expect(page.getByRole("heading", { level: 2 })).toHaveText([next]);
  const readOut = await page.getByRole("main").ariaSnapshot();
  for (const word of follow) expect(readOut).not.toContain(word);

  // A card behind holds nothing but its word, so the element of the word is the card.
  const cardsBehind = follow.map((word) => page.getByText(word, { exact: true }));
  const places = await Promise.all([flashcard(page), ...cardsBehind].map(edges));
  for (const [i, { bottom }] of places.slice(1).entries()) {
    expect(bottom).toBeGreaterThan(places[i].bottom + 4);
  }
}

test("turning the card reveals the article", async ({ page }) => {
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
    { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
  ]);

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(page.getByText("Ich kann dich sehen.", { exact: true })).toBeVisible();
  await expect(page.getByText("Wir sehen den Film.")).toHaveCount(0);
  await expectNoWordType(page);
  await expect(flashcard(page)).toHaveAttribute("aria-pressed", "false");

  await flashcard(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expectWordType(page, "Ige");
  await expect(flashcard(page)).toHaveAttribute("aria-pressed", "true");

  await knowButton(page).click();
  await knowButton(page).click();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(page.getByText("Die Geschichte ist lang.", { exact: true })).toBeVisible();
  await expectNoWordType(page);

  await flashcard(page).click();

  await expect(subheading(page, "die Geschichte")).toBeVisible();
  await expect(page.getByText("Die Geschichte ist lang.", { exact: true })).toBeVisible();
  await expectWordType(page, "Főnév");

  await flashcard(page).click();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(subheading(page, "die Geschichte")).toHaveCount(0);
  await expect(allSaved(page)).toBeVisible();
  expect(await waitingWords("word-triage-a1")).toMatchObject([{ word: "Geschichte", article: "die" }]);
});

test("the back shows the count and the word type", async ({ page }) => {
  await openWithWords(page, [
    { word: "schnell", count: 12, wordType: "ADJECTIVE" },
    { word: "gemäß", count: 7, wordType: "adposition" },
  ]);

  await expect(page.getByText("12×")).toHaveCount(0);
  await expectNoWordType(page);

  await flashcard(page).click();

  await expectWordType(page, "Melléknév");
  await expect(occurrences(page, 12)).toHaveText("12×");

  await knowButton(page).click();
  await flashcard(page).click();

  await expect(subheading(page, "gemäß")).toBeVisible();
  await expect(occurrences(page, 7)).toHaveText("7×");
  await expectNoWordType(page);
});

test("each article has its colour on the back", async ({ page }) => {
  await openWithWords(page, [
    { word: "Film", count: 40, article: "der" },
    { word: "Geschichte", count: 30, article: "die" },
    { word: "Haus", count: 20, article: "das" },
    { word: "sehen", count: 10 },
  ]);
  const regular = await themeColor(page, "--card-foreground");

  await expect(subheading(page, "Film")).toHaveCSS("color", regular);
  // No more than two of the words that follow show behind the card.
  await expect(page.getByText(/^(Geschichte|Haus|sehen)$/)).toHaveText(["Geschichte", "Haus"]);

  await flashcard(page).click();

  await expect(subheading(page, "der Film")).toHaveCSS("color", await themeColor(page, "--gender-masculine"));

  await knowButton(page).click();
  await flashcard(page).click();

  await expect(subheading(page, "die Geschichte")).toHaveCSS("color", await themeColor(page, "--gender-feminine"));

  await knowButton(page).click();
  await flashcard(page).click();

  await expect(subheading(page, "das Haus")).toHaveCSS("color", await themeColor(page, "--gender-neuter"));

  await knowButton(page).click();
  await flashcard(page).click();

  await expect(flashcard(page)).toHaveAttribute("aria-pressed", "true");
  await expect(subheading(page, "sehen")).toHaveCSS("color", regular);
});

test("the stack behind the card gets smaller", async ({ page }) => {
  await openWithWords(page, [
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
    { word: "Geschichte", count: 25 },
  ]);

  await expectStack(page, "sehen", ["denken", "Geschichte"]);

  await knowButton(page).click();

  await expectStack(page, "denken", ["Geschichte"]);

  await knowButton(page).click();

  await expectStack(page, "Geschichte", []);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  /** A sentence much longer than the flashcard is high. */
  const longSentence = (start: string) => `${start}${" und fuhr weiter".repeat(60)}.`;

  /** Whether the end of `text` is in view on the flashcard, which is above its content. */
  const endIsInView = (text: Locator) =>
    text.evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const end = [...range.getClientRects()].at(-1)!;
      const shown = document.elementFromPoint(end.right - 1, end.top + end.height / 2);
      return shown?.getAttribute("aria-label") === "Flashcard";
    });

  test("a long word and a long sentence fit a phone", async ({ page }) => {
    const word = "Donaudampfschifffahrtsgesellschaft";
    const text = longSentence(`Die ${word} wurde in Wien gegründet`);
    await openWithWords(page, [{ word, count: 3, wordType: "noun", article: "die", sentences: [text] }]);

    await flashcard(page).tap();

    await expectWordType(page, "Főnév");
    await expectWithinScreenWidth(page, [
      flashcard(page),
      subheading(page, `die ${word}`),
      page.getByRole("definition"),
      occurrences(page, 3),
      known(page, 0),
      newCards(page, 0),
      remaining(page, 1),
      knowButton(page),
      learnButton(page),
    ]);
    const sentence = page.getByText(text, { exact: true });
    expect(await endIsInView(sentence)).toBe(false);

    await flashcard(page).hover();
    await page.mouse.wheel(0, 10_000);

    await expect.poll(() => endIsInView(sentence)).toBe(true);
    await expectNoSidewaysScrolling(page);
    await expect(subheading(page, `die ${word}`)).toBeVisible();
    await expect(remaining(page, 1)).toBeVisible();
  });

  test("the next word is in view after scrolling", async ({ page }) => {
    await openWithWords(page, [
      { word: "gründen", count: 3, sentences: [longSentence("Sie gründeten eine Gesellschaft")] },
      { word: "fahren", count: 2, sentences: [longSentence("Das Schiff fuhr los")] },
    ]);
    await flashcard(page).hover();
    await page.mouse.wheel(0, 10_000);
    await expect(subheading(page, "gründen")).not.toBeInViewport();

    await knowButton(page).click();

    await expect(subheading(page, "fahren")).toBeInViewport({ ratio: 1 });
  });
});
