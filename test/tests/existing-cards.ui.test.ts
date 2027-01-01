// Words found on a page that already have a card: which ones do, and the way to it.
import type { Locator, Page } from "@playwright/test";
import {
  aiRequests,
  answerDrafts,
  answerWords,
  findWords,
  holdAnswers,
  refuseWork,
  releaseAnswers,
  translationRequests,
} from "../ai.ts";
import { edges, themeColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  createPdfSource,
  createSource,
  createSourceGroup,
  disableModels,
  enableModels,
  rememberedCalls,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  confirmAround,
  createGoetheA1,
  existingCard,
  extractedRegions,
  highlighted,
  loadingRegions,
  noCard,
  openPage,
  openPage9,
  wordLink,
} from "../page-areas.ts";
import { pdfSaying } from "../pdf-making.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { addPdfButton, pageContent, pageField, pageText } from "../source-pages.ts";

const model = "gpt-5.6-sol";
const abfahrtExample = "Vor der Abfahrt rufe ich an.";
const invalidInput = openAiRefusal(400, "invalid_request_error", null, "Invalid input");

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** The cards of the words on page 9, by the identifiers that the words and their translations give. */
const aberCard = { id: "aber-de", word: "aber", hungarian: "de" };
const abfahrenCard = { id: "abfahren-elindulni", word: "abfahren", hungarian: "elindulni" };
const fahrenCard = { id: "fahren-menni", word: "fahren", hungarian: "menni" };
const abfahrtCard = { id: "abfahrt-indulas", word: "Abfahrt", hungarian: "indulás" };

/** Adds the source "Goethe A2", in the source group `groupId` or in none, with the card of "abfahren" from page 8. */
async function createGoetheA2WithAbfahren(groupId: string | null = null): Promise<void> {
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY", groupId });
  await createVocabularyCard({ ...abfahrenCard, sourceId: "goethe-a2", sourcePageNumber: 8 });
}

/** Makes every model find exactly the words of `translations` and translate them into Hungarian like this. */
async function findTranslated(translations: Record<string, string>): Promise<void> {
  await findWords(...Object.keys(translations));
  await answerDrafts({ hungarian: translations });
}

/** Opens page 9 of "Goethe A1" and has "aber", "abfahren" and "die Abfahrt" found and translated there. */
async function findWordsOfPage9(page: Page): Promise<void> {
  await findTranslated({ aber: "de", abfahren: "elindulni", "die Abfahrt": "indulás" });
  await openPage9(page);
  await confirmAround(page, "aber", abfahrtExample);
}

/**
 * Opens a page of "Goethe A1", which has exactly `cards`, with the piece "fahren", and has "fahren" and "abfahren" found
 * and translated there. Gives the piece, and the words and links in the list it opens.
 */
async function findWordsOfFahren(page: Page, cards: (typeof abfahrenCard)[]) {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("fahren") });
  for (const card of cards) await createVocabularyCard(card);
  await findTranslated({ fahren: "menni", abfahren: "elindulni" });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  await confirmAround(page, "fahren");
  const list = page.getByRole("dialog", { name: "Words for fahren", exact: true });
  return {
    piece: pageContent(page).getByRole("button", { name: "fahren", exact: true }),
    words: list.getByRole("listitem"),
    links: list.getByRole("link"),
  };
}

/** Checks that exactly the pieces `linked` are links to a card, and exactly `others` are marked as words without one. */
async function expectMarked(page: Page, { linked, others }: { linked: string[]; others: string[] }): Promise<void> {
  await expect(highlighted(page)).toHaveText(others);
  await expect(pageContent(page).getByRole("link")).toHaveText(linked);
  for (const text of linked) await expect(wordLink(page, text)).toHaveAccessibleDescription(existingCard);
  for (const text of others) await expect(pageText(page, text)).toHaveAccessibleDescription(noCard);
}

/** Checks that the Edit Card page shows the card of "abfahren". */
async function expectCardOfAbfahren(page: Page): Promise<void> {
  await expect(page).toHaveTitle("Edit Card | Learn language");
  await expect(page.getByRole("textbox", { name: "German translation", exact: true })).toHaveValue("abfahren");
}

/** Deletes the card shown on the Edit Card page. */
async function deleteCard(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Delete card", exact: true }).click();
  const confirmation = page.getByRole("dialog", { name: "Confirmation", exact: true });
  await confirmation.getByRole("button", { name: "Yes", exact: true }).click();
}

/** Where a text is on the screen and how it is printed. */
const look = async (text: Locator) => ({
  ...(await edges(text)),
  ...(await text.evaluate((element) => {
    const { fontFamily, fontSize, fontWeight, fontStyle, letterSpacing } = getComputedStyle(element);
    return { fontFamily, fontSize, fontWeight, fontStyle, letterSpacing };
  })),
});

test.beforeEach(() =>
  enableModels([
    { model, task: "EXTRACTION", primary: true },
    { model, task: "TRANSLATION", primary: true },
  ]),
);

test("a word with a card links to it", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ ...abfahrenCard, sourcePageNumber: 9 });

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: ["abfahren"], others: ["aber", "die Abfahrt"] });
  await expect(pageText(page, "abfahren")).toHaveCSS("fill", await themeColor(page, "--success-soft"));
  await expect(pageText(page, "aber")).toHaveCSS("fill", await themeColor(page, "--warn-soft"));
});

test("marks stay when more words are found", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ ...abfahrenCard, sourcePageNumber: 9 });
  await findWordsOfPage9(page);
  await expectMarked(page, { linked: ["abfahren"], others: ["aber", "die Abfahrt"] });

  await findTranslated({ "der Absender": "feladó", Achtung: "figyelem", "die Adresse": "cím" });
  await confirmAround(page, "der Absender", "Können Sie mir seine Adresse sagen?");

  await expectMarked(page, {
    linked: ["abfahren"],
    others: ["aber", "die Abfahrt", "der Absender", "Achtung", "die Adresse"],
  });
});

test("articles, accents and further translations make no difference", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard(abfahrenCard);
  await createVocabularyCard(abfahrtCard);
  await findTranslated({ abfahren: "elindulni, elhagyni", "die Abfahrt": "az indulás" });
  await openPage9(page);

  await confirmAround(page, "aber", abfahrtExample);

  await expectMarked(page, { linked: ["abfahren", "die Abfahrt"], others: [] });
});

test("a card for another meaning does not count", async ({ page }) => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("die Bank") });
  await createVocabularyCard({ id: "bank-bank", word: "die Bank", hungarian: "bank" });
  await answerWords([{ word: "die Bank", examples: ["Er sitzt auf der Bank."] }]);
  await answerDrafts({ hungarian: { "die Bank": "pad", "Er sitzt auf der Bank.": "A padon ül." } });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");

  await confirmAround(page, "die Bank");

  await expectMarked(page, { linked: [], others: ["die Bank"] });
});

test("a card with an identifier of its own does not count", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ ...abfahrenCard, id: "vocabulary-1" });
  await findTranslated({ abfahren: "elindulni" });
  await openPage9(page);

  await confirmAround(page, "abfahren");

  await expectMarked(page, { linked: [], others: ["abfahren"] });
});

test("cards of a source without a shared group do not count", async ({ page }) => {
  await createGoetheA1();
  await createGoetheA2WithAbfahren();

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: [], others: ["aber", "abfahren", "die Abfahrt"] });
});

test("cards of the same group count", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createGoetheA1("goethe");
  await createGoetheA2WithAbfahren("goethe");

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: ["abfahren"], others: ["aber", "die Abfahrt"] });
});

test("cards of another group do not count", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createGoetheA1("goethe");
  await createSource({
    id: "menschen-a1",
    name: "Menschen A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "menschen",
  });
  await createVocabularyCard({ ...abfahrenCard, sourceId: "menschen-a1" });

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: [], others: ["aber", "abfahren", "die Abfahrt"] });
});

test("drafts and known cards of other pages count", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard({ ...aberCard, readiness: "DRAFT", sourcePageNumber: 3 });
  await createVocabularyCard({ ...abfahrenCard, readiness: "KNOWN", sourcePageNumber: 12 });

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: ["aber", "abfahren"], others: ["die Abfahrt"] });
});

test("opens the card and comes back to the words", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard(abfahrenCard);
  await findTranslated({ aber: "de", abfahren: "elindulni" });
  await openPage9(page);
  await confirmAround(page, "aber", "abfahren");
  await expectMarked(page, { linked: ["abfahren"], others: ["aber"] });
  const asked = (await aiRequests()).length;

  await wordLink(page, "abfahren").click();

  await expectCardOfAbfahren(page);

  await page.goBack();

  await expect(pageField(page)).toHaveValue("9");
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectMarked(page, { linked: ["abfahren"], others: ["aber"] });
  expect(await aiRequests()).toHaveLength(asked);

  // With the keyboard, too.
  await wordLink(page, "abfahren").press("Enter");

  await expectCardOfAbfahren(page);
});

test("opens a card of another source in the group", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createGoetheA1("goethe");
  await createGoetheA2WithAbfahren("goethe");
  await findTranslated({ abfahren: "elindulni" });
  await openPage9(page);
  await confirmAround(page, "abfahren");

  await wordLink(page, "abfahren").click();

  await expectCardOfAbfahren(page);
});

test("a deleted card is no longer linked", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard(abfahrenCard);
  await findTranslated({ abfahren: "elindulni" });
  await openPage9(page);
  await confirmAround(page, "abfahren");
  await wordLink(page, "abfahren").click();
  await expectCardOfAbfahren(page);

  await deleteCard(page);

  await expect(pageField(page)).toHaveValue("9");
  await expectMarked(page, { linked: [], others: ["abfahren"] });
  expect((await rememberedCalls()).map(({ task }) => task).sort()).toEqual(["EXTRACTION", "TRANSLATION"]);
});

test("a piece for several words links those with a card", async ({ page }) => {
  const { piece, words, links } = await findWordsOfFahren(page, [abfahrenCard]);
  await expect(piece).toHaveAccessibleDescription(noCard);
  await expect(pageText(page, "fahren")).toHaveCSS("fill", await themeColor(page, "--warn-soft"));

  await piece.click();

  await expect(words).toHaveText(["fahren", "abfahren"]);
  await expect(words.first()).toHaveAccessibleDescription(noCard);
  await expect(links).toHaveText(["abfahren"]);
  await expect(links).toHaveAccessibleDescription(existingCard);

  // With the keyboard, leaving the list goes on from the piece.
  await expect(links).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(words).toHaveCount(0);
  await expect(addPdfButton(page)).toBeFocused();

  await piece.click();
  await links.click();

  await expectCardOfAbfahren(page);

  // Deleting the card leads back to the page from here, too.
  await deleteCard(page);

  await expect(pageField(page)).toHaveValue("1");
  await expect(piece).toHaveAccessibleDescription(noCard);
  await piece.click();
  await expect(words).toHaveText(["fahren", "abfahren"]);
  await expect(links).toHaveCount(0);
});

test("a piece whose words all have a card says so", async ({ page }) => {
  const { piece, words, links } = await findWordsOfFahren(page, [abfahrenCard, fahrenCard]);
  await expect(piece).toHaveAccessibleDescription(existingCard);
  await expect(pageText(page, "fahren")).toHaveCSS("fill", await themeColor(page, "--success-soft"));

  await piece.press("Enter");

  await expect(words).toHaveText(["fahren", "abfahren"]);
  await expect(links).toHaveText(["fahren", "abfahren"]);
  for (const link of await links.all()) await expect(link).toHaveAccessibleDescription(existingCard);

  // Tab and Shift+Tab move between the links, and Tab leaves the list after the last one.
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(links.last()).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(links.first()).toBeFocused();
  await page.keyboard.press("Tab");
  await page.keyboard.press("Tab");
  await expect(words).toHaveCount(0);
});

test("a linked word looks as it is printed", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard(aberCard);
  await openPage9(page);
  const printed = await look(pageText(page, "aber"));

  await findWordsOfPage9(page);

  await expect(wordLink(page, "aber")).toHaveAccessibleDescription(existingCard);
  expect(await look(pageText(page, "aber"))).toEqual(printed);
});

test("offers nothing to create when every word has a card", async ({ page }) => {
  await createGoetheA1();
  for (const card of [aberCard, abfahrenCard, abfahrtCard]) await createVocabularyCard(card);

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: ["aber", "abfahren", "die Abfahrt"], others: [] });
  await expect(page.getByRole("button", { name: /^Create/ })).toHaveCount(0);
});

test.describe("with two models for Translation", () => {
  const primary = "gemini-3.1-pro-preview";

  test.beforeEach(async () => {
    await disableModels();
    await enableModels([
      { model, task: "EXTRACTION", primary: true },
      { model, task: "TRANSLATION" },
      { model: primary, task: "TRANSLATION", primary: true },
    ]);
    await createGoetheA1();
    await createVocabularyCard(abfahrenCard);
    await findWords("abfahren");
  });

  test("the primary model's translation decides", async ({ page }) => {
    await answerDrafts({ hungarian: { abfahren: "távozni" } }, model);
    await answerDrafts({ hungarian: { abfahren: "elindulni" } }, primary);
    await openPage9(page);

    await confirmAround(page, "abfahren");

    await expectMarked(page, { linked: ["abfahren"], others: [] });
  });

  test("another model takes over the translation", async ({ page }) => {
    await answerDrafts({ hungarian: { abfahren: "elindulni" } }, model);
    await refuseWork(primary, invalidInput);
    await openPage9(page);

    await confirmAround(page, "abfahren");

    await expectMarked(page, { linked: ["abfahren"], others: [] });
  });
});

test("a word that is not translated has no card", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard(abfahrenCard);
  await refuseWork("aber", invalidInput);

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: ["abfahren"], others: ["aber", "die Abfahrt"] });
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(notifications(page)).toHaveCount(0);
});

test("words appear together once all are translated", async ({ page }) => {
  await createGoetheA1();
  await createVocabularyCard(abfahrenCard);
  await findTranslated({ aber: "de", abfahren: "elindulni" });
  await holdAnswers("aber");
  await openPage9(page);

  await confirmAround(page, "aber", abfahrtExample);

  await expect.poll(async () => (await translationRequests()).length).toBe(2);
  await expect(loadingRegions(page)).toBeVisible();
  await expect(highlighted(page)).toHaveCount(0);
  await expect(wordLink(page, "abfahren")).toHaveCount(0);

  await releaseAnswers("aber");

  await expectMarked(page, { linked: ["abfahren"], others: ["aber"] });
  await expect(loadingRegions(page)).toHaveCount(0);
});
