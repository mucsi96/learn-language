import type { Locator, Page } from "@playwright/test";
import { answerDrafts } from "../ai.ts";
import { edges, expectNoSidewaysScrolling, expectWithinScreenWidth, themeColor } from "../app.ts";
import {
  cardIds,
  createWaitingWords,
  getCard,
  knownWords,
  type WaitingWord,
  waitingWords,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { dragWithFinger } from "../page-areas.ts";
import {
  allSaved,
  completeHeading,
  createWordTriageA1,
  dragCard,
  enableTranslation,
  flashcard,
  instructions,
  knowButton,
  known,
  learnButton,
  newCards,
  pickWordList,
  placeOnCard,
  remaining,
  subheading,
  swipe,
  swipeHint,
  undoButton,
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

  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowLeft");

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(page.getByText("Die Geschichte ist lang.", { exact: true })).toBeVisible();
  await expectNoWordType(page);

  await flashcard(page).click();

  await expect(subheading(page, "die Geschichte")).toBeVisible();
  await expect(page.getByText("Die Geschichte ist lang.", { exact: true })).toBeVisible();
  await expectWordType(page, "Főnév");

  await page.keyboard.press("Enter");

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

test("swiping decides", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await openWithWords(page, [
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
    { word: "Geschichte", count: 25 },
  ]);
  const { x } = await placeOnCard(page);

  await dragCard(page, -150);

  await expect(swipeHint(page, "Known")).toBeVisible();
  await expect(swipeHint(page, "Learn")).toHaveCount(0);
  await expect.poll(async () => (await placeOnCard(page)).x).toBeCloseTo(x - 150, 0);
  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();

  await page.mouse.up();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(swipeHint(page, "Known")).toHaveCount(0);
  await expect(flashcard(page)).toHaveAttribute("aria-pressed", "false");

  await dragCard(page, 150);

  await expect(swipeHint(page, "Learn")).toBeVisible();
  await expect(swipeHint(page, "Known")).toHaveCount(0);
  await expect(subheading(page, "denken")).toBeVisible();

  await page.mouse.up();

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(swipeHint(page, "Learn")).toHaveCount(0);
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
  expect(await cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await getCard("denken-gondolkodni")).toMatchObject({ readiness: "DRAFT" });
});

test("letting go too early decides nothing", async ({ page }) => {
  await openWithWords(page, [{ word: "Geschichte", count: 25, article: "die" }]);
  const { x } = await placeOnCard(page);

  await dragCard(page, -60);
  await expect(swipeHint(page, "Known")).toBeVisible();
  await page.mouse.up();

  await expect(swipeHint(page, "Known")).toHaveCount(0);
  await expect.poll(async () => (await placeOnCard(page)).x).toBeCloseTo(x, 0);
  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(known(page, 0)).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();

  await dragCard(page, 150, 5);
  await expect(swipeHint(page, "Learn")).toHaveCount(0);
  await page.mouse.up();

  await expect(newCards(page, 0)).toBeVisible();
  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(subheading(page, "die Geschichte")).toHaveCount(0);

  // Never further away than a tap of an unsteady hand.
  await swipe(page, 5);

  await expect(subheading(page, "die Geschichte")).toBeVisible();
  await expect(remaining(page, 1)).toBeVisible();

  // The keyboard turns the card also right after a drag.
  await swipe(page, 60);
  await page.keyboard.press("Space");

  await expect(subheading(page, "Geschichte")).toBeVisible();
});

test("the arrow keys decide", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni", "Wir denken an dich.": "Rád gondolunk." } });
  await createWordTriageA1();
  await page.goto(wordsPage("word-triage-a1"));

  await pickWordList(page, [
    { lemma: "sehen", count: 39, word_type: "verb", sentences: ["Ich kann dich sehen.", "Wir sehen den Film."] },
    { lemma: "denken", count: 29, word_type: "verb", sentences: ["Wir denken an dich."] },
    { lemma: "Geschichte", count: 25, word_type: "noun", article: "die", sentences: ["Die Geschichte ist lang."] },
  ]);

  await expect(subheading(page, "sehen")).toBeVisible();
  const line = page.getByText(instructions, { exact: true });
  await expect(line).toBeVisible();
  expect((await edges(line)).top).toBeGreaterThan((await edges(knowButton(page))).bottom);

  await page.keyboard.press("ArrowLeft");

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();

  await page.keyboard.press("ArrowRight");

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
  expect(await cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await getCard("denken-gondolkodni")).toMatchObject({ readiness: "DRAFT" });
  expect(await waitingWords("word-triage-a1")).toMatchObject([{ word: "Geschichte" }]);
});

test("letters decide, and Space and Enter do what the focus says", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await openWithWords(page, [
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
    { word: "Geschichte", count: 25, article: "die" },
    { word: "Film", count: 20, article: "der" },
  ]);

  await page.keyboard.press("k");
  await page.keyboard.press("n");

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(newCards(page, 1)).toBeVisible();

  // Nothing has the focus yet.
  await page.keyboard.press("Enter");
  await expect(subheading(page, "die Geschichte")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(subheading(page, "Geschichte")).toBeVisible();

  await flashcard(page).focus();
  await page.keyboard.press("Space");

  await expect(subheading(page, "die Geschichte")).toBeVisible();

  await knowButton(page).focus();
  await page.keyboard.press("Enter");

  await expect(subheading(page, "Film")).toBeVisible();
  await expect(subheading(page, "der Film")).toHaveCount(0);
  await expect(known(page, 2)).toBeVisible();
});

test("a held key, a shortcut and a key in an open menu decide nothing more", async ({ page }) => {
  await openWithWords(page, [
    { word: "sehen", count: 39 },
    { word: "denken", count: 29 },
    { word: "Geschichte", count: 25 },
  ]);

  await page.keyboard.down("k");
  await page.keyboard.down("k");
  await page.keyboard.up("k");
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Alt+n");
  await page.keyboard.press("Control+Backspace");
  await page.getByRole("button", { name: "Profile menu", exact: true }).click();
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.press("n");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("menu")).toHaveCount(0);

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
  await expect(newCards(page, 0)).toBeVisible();

  // The same keys work once the menu is closed.
  await page.keyboard.press("k");

  await expect(subheading(page, "Geschichte")).toBeVisible();
  await expect(known(page, 2)).toBeVisible();

  await page.keyboard.down("Backspace");
  await page.keyboard.down("Backspace");
  await page.keyboard.up("Backspace");

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(known(page, 1)).toBeVisible();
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
      undoButton(page),
      learnButton(page),
    ]);
    const sentence = page.getByText(text, { exact: true });
    expect(await endIsInView(sentence)).toBe(false);

    await flashcard(page).hover();
    await page.mouse.wheel(0, 10_000);

    await expect.poll(() => endIsInView(sentence)).toBe(true);
    await expectNoSidewaysScrolling(page);

    await page.mouse.wheel(0, -10_000);
    await expect(subheading(page, `die ${word}`)).toBeInViewport({ ratio: 1 });
    await dragCard(page, 100);
    await expect(swipeHint(page, "Learn")).toBeVisible();
    await expectNoSidewaysScrolling(page);
    await page.mouse.up();
    await expect(swipeHint(page, "Learn")).toHaveCount(0);

    const start = await placeOnCard(page);
    await dragWithFinger(page, start, { x: start.x, y: start.y - 150 });

    await expect.poll(async () => (await placeOnCard(page)).y).toBeLessThan(start.y - 50);
    await expect(subheading(page, `die ${word}`)).toBeVisible();
    await expect(remaining(page, 1)).toBeVisible();
  });

  test("swiping with a finger decides", async ({ page }) => {
    await openWithWords(page, [{ word: "sehen", count: 39 }]);
    const start = await placeOnCard(page);

    await dragWithFinger(page, start, { x: start.x - 150, y: start.y });

    await expect(completeHeading(page)).toBeVisible();
    await expect(allSaved(page)).toBeVisible();
    expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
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
