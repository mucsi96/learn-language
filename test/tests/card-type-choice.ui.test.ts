// Choosing the card type on the pages of a source that has several.
import type { Page } from "@playwright/test";
import {
  aiRequests,
  answerDrafts,
  answerSentences,
  holdAnswers,
  refuseWork,
  sentenceRequests,
  wordRequests,
} from "../ai.ts";
import { chooseOption, edges, expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import { closeProgress, createVocabularyCard } from "../cards.ts";
import { completions, createCards } from "../creating-cards.ts";
import { cardIds, createPdfSource, enableModels, getCard, getSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  abfahrtExample,
  cancelSelection,
  confirmAround,
  confirmSelection,
  createButton,
  createGoetheA1,
  createKursbuch,
  createMultiA1,
  dragAround,
  expectAround,
  extractedRegions,
  findTranslated,
  highlighted,
  loadingRegions,
  noCard,
  openMultiA1,
  openPage,
  openPage9,
  selectedArea,
} from "../page-areas.ts";
import { createDialoge, createGrammatik, findSentencesAround } from "../page-sentences.ts";
import { makePdf, pdfSaying, textbook } from "../pdf-making.ts";
import { cardType, formatType, goToEdit, update } from "../pdf-sources.ts";
import { openAiRefusal } from "../provider-billing.ts";
import {
  cardTypeChoice,
  documentChoice,
  expectPageOf,
  goToPagesOf,
  nextPage,
  openPages,
  pageContent,
  pageText,
} from "../source-pages.ts";

const model = "gpt-5.6-sol";

const offeredTypes = (page: Page) => cardTypeChoice(page).getByRole("option");
const typeMissing = (page: Page) => page.getByText("Select a card type first", { exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

const chooseVocabulary = (page: Page) => cardTypeChoice(page).selectOption("Vocabulary");
const chooseSpeech = (page: Page) => cardTypeChoice(page).selectOption("Speech");
const chooseGrammar = (page: Page) => cardTypeChoice(page).selectOption("Grammar");

/** Checks that the choice shows `cardType`. */
const expectChosen = (page: Page, cardType: string) =>
  expect(cardTypeChoice(page).getByRole("option", { selected: true })).toHaveText(cardType);

const expectVocabularyChosen = (page: Page) => expectChosen(page, "Vocabulary");

/** Checks that the choice is there and shows none of the card types. */
const expectNothingChosen = (page: Page) => expect(cardTypeChoice(page)).toHaveValue("");

/** Checks that the choice shows `cardType` and cannot be changed. */
async function expectLocked(page: Page, cardType = "Vocabulary"): Promise<void> {
  await expectChosen(page, cardType);
  await expect(cardTypeChoice(page)).toBeDisabled();
}

/** Checks that the choice still shows "Vocabulary" and can be changed. */
async function expectUnlocked(page: Page): Promise<void> {
  await expectVocabularyChosen(page);
  await expect(cardTypeChoice(page)).toBeEnabled();
}

/** Opens page 9 of "Multi A1", chooses "Vocabulary" and has "aber" found and translated there. */
async function findAber(page: Page): Promise<void> {
  await findTranslated({ aber: "de" });
  await createMultiA1();
  await openMultiA1(page);
  await chooseVocabulary(page);
  await confirmAround(page, "aber");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
}

/** Adds the card type "Grammar" to "Goethe A1" and opens its pages again, all without loading the app anew. */
async function addGrammarAndReturn(page: Page): Promise<void> {
  await goToEdit(page, "Goethe A1");
  await cardType(page, "Grammar").check();
  await update(page);
  // The dialog closes before the change is stored.
  await expect.poll(() => getSource("goethe-a1")).toMatchObject({ cardTypes: "VOCABULARY,GRAMMAR" });
  await goToPagesOf(page, "Goethe A1");
}

/**
 * Gives "Multi A1" the card type "Speech" next to "Vocabulary" or takes it away, and opens its pages again, all without
 * loading the app anew.
 */
async function setSpeechAndReturn(page: Page, hasSpeech: boolean): Promise<void> {
  await goToEdit(page, "Multi A1");
  await cardType(page, "Speech").setChecked(hasSpeech);
  await update(page);
  // The dialog closes before the change is stored.
  await expect
    .poll(() => getSource("multi-a1"))
    .toMatchObject({ cardTypes: hasSpeech ? "VOCABULARY,SPEECH" : "VOCABULARY" });
  await goToPagesOf(page, "Multi A1");
}

/** Opens page 9 of "Multi A1" for words and sentences, chooses "Speech" and has `abfahrtExample` found there. */
async function findAbfahrtSentence(page: Page): Promise<void> {
  await answerSentences([abfahrtExample]);
  await createMultiA1({ cardTypes: "VOCABULARY,SPEECH", formatType: "WORD_LIST_WITH_EXAMPLES" });
  await openMultiA1(page);
  await chooseSpeech(page);
  await confirmAround(page, abfahrtExample);
  await expect(pageText(page, abfahrtExample)).toHaveAccessibleDescription(noCard);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
}

test.beforeEach(() =>
  enableModels([
    { model, task: "EXTRACTION", primary: true },
    { model, task: "TRANSLATION", primary: true },
  ]),
);

test("lists the source's card types, of which only Simple is unavailable", async ({ page }) => {
  await createPdfSource({
    id: "alles-a1",
    name: "Alles A1",
    pdf: textbook(29),
    lastVisitedPage: 9,
    // Not in the order they are offered.
    cardTypes: "SIMPLE,GRAMMAR,SPEECH,VOCABULARY",
  });
  await createMultiA1();

  await openPages(page, "Alles A1");

  await expectNothingChosen(page);
  await expect(offeredTypes(page)).toHaveText(["Vocabulary", "Speech", "Grammar", "Simple"]);
  for (const index of [0, 1, 2]) await expect(offeredTypes(page).nth(index)).toBeEnabled();
  await expect(offeredTypes(page).nth(3)).toBeDisabled();

  await openMultiA1(page);

  await expect(offeredTypes(page)).toHaveText(["Vocabulary", "Grammar"]);
  for (const index of [0, 1]) await expect(offeredTypes(page).nth(index)).toBeEnabled();

  await chooseVocabulary(page);

  await expectVocabularyChosen(page);
  expect(await aiRequests()).toEqual([]);
});

test("a source with one card type needs no choice", async ({ page }) => {
  await createGoetheA1();

  await openPages(page, "Goethe A1");

  await expectPageOf(page, "Goethe A1");
  await expect(cardTypeChoice(page)).toHaveCount(0);

  await dragAround(page, "aber", abfahrtExample);

  await expect(confirmSelection(page)).toBeVisible();
  await expect(confirmSelection(page)).toBeEnabled();
});

test("confirming needs a card type", async ({ page }) => {
  await findTranslated({ aber: "de" });
  await createMultiA1();
  await openPages(page, "Multi A1");
  await expect(cardTypeChoice(page)).toBeVisible();
  await expect(pageContent(page)).toBeVisible();

  await dragAround(page, "aber", abfahrtExample);

  await expectAround(selectedArea(page, 1), [pageText(page, "aber"), pageText(page, abfahrtExample)]);
  await expect(confirmSelection(page)).toContainText("1");
  await expect(confirmSelection(page)).toBeDisabled();
  await expect(typeMissing(page)).toBeVisible();
  await expect(confirmSelection(page)).toHaveAccessibleDescription("Select a card type first");

  await chooseVocabulary(page);

  await expect(confirmSelection(page)).toBeEnabled();
  await expect(selectedArea(page, 1)).toBeVisible();
  await expect(typeMissing(page)).toHaveCount(0);

  await confirmSelection(page).click();

  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await expectLocked(page);
});

test("Speech can be chosen without Vocabulary", async ({ page }) => {
  await createPdfSource({
    id: "dialoge",
    name: "Dialoge",
    pdf: pdfSaying(["Guten Tag!", "Wie geht es Ihnen?"]),
    cardTypes: "SPEECH,GRAMMAR",
    formatType: null,
  });
  await openPage(page, "/sources/dialoge/pages/1", "Dialoge");
  await expectNothingChosen(page);

  await dragAround(page, "Guten Tag!", "Wie geht es Ihnen?");

  await expectAround(selectedArea(page, 1), [pageText(page, "Guten Tag!"), pageText(page, "Wie geht es Ihnen?")]);
  await expect(confirmSelection(page)).toBeDisabled();

  await chooseSpeech(page);

  await expect(confirmSelection(page)).toBeEnabled();
  expect(await aiRequests()).toEqual([]);
});

test("Grammar can be chosen without Vocabulary and Speech", async ({ page }) => {
  await createGrammatik(pdfSaying(["Guten Tag!", "Wie geht es Ihnen?"]), { cardTypes: "GRAMMAR,SIMPLE" });
  await openPage(page, "/sources/grammatik/pages/1", "Grammatik");
  await expectNothingChosen(page);

  await dragAround(page, "Guten Tag!", "Wie geht es Ihnen?");

  await expectAround(selectedArea(page, 1), [pageText(page, "Guten Tag!"), pageText(page, "Wie geht es Ihnen?")]);
  await expect(confirmSelection(page)).toBeDisabled();

  await chooseGrammar(page);

  await expect(confirmSelection(page)).toBeEnabled();
  expect(await aiRequests()).toEqual([]);
});

test("Speech has sentences found", async ({ page }) => {
  await answerSentences([abfahrtExample]);
  await createMultiA1({ cardTypes: "VOCABULARY,SPEECH", formatType: "WORD_LIST_WITH_EXAMPLES" });
  await openMultiA1(page);
  await chooseSpeech(page);

  await confirmAround(page, "die Abfahrt", abfahrtExample);

  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await expectLocked(page, "Speech");
  expect(await sentenceRequests()).toMatchObject([{ model }]);
  expect(await wordRequests()).toEqual([]);
});

test("Grammar has sentences with gaps found", async ({ page }) => {
  await answerSentences(["Ich [bin] müde."]);
  await createPdfSource({
    id: "kursbuch",
    name: "Kursbuch",
    pdf: pdfSaying("Ich ___ müde."),
    cardTypes: "VOCABULARY,SPEECH,GRAMMAR",
  });
  await openPage(page, "/sources/kursbuch/pages/1", "Kursbuch");
  await chooseGrammar(page);

  await confirmAround(page, "Ich ___ müde.");

  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await expectLocked(page, "Grammar");
  expect(await sentenceRequests()).toMatchObject([{ model, prompt: expect.stringContaining("square brackets") }]);
  expect(await aiRequests()).toHaveLength(1);
});

test("areas can be cancelled without a card type", async ({ page }) => {
  await createMultiA1();
  await openMultiA1(page);
  await dragAround(page, "aber");
  await expect(selectedArea(page, 1)).toBeVisible();
  await expect(typeMissing(page)).toBeVisible();

  await cancelSelection(page).click();

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(typeMissing(page)).toHaveCount(0);
});

test("the choice and the buttons fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await createMultiA1();
  await openMultiA1(page);
  await dragAround(page, "aber");
  await expect(selectedArea(page, 1)).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });

  await expectWithinScreenWidth(page, [cardTypeChoice(page)]);
  await expectNoSidewaysScrolling(page);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  for (const element of [confirmSelection(page), cancelSelection(page), typeMissing(page)]) {
    await expect(element).toBeInViewport({ ratio: 1 });
  }
  // The text is the topmost of them, and leaves the end of the page readable.
  await expect
    .poll(async () => (await edges(typeMissing(page))).top - (await edges(pageContent(page))).bottom)
    .toBeGreaterThan(0);
});

test("is locked on all pages while words are being found", async ({ page }) => {
  await findTranslated({ aber: "de" });
  await holdAnswers(model);
  await createMultiA1();
  await openMultiA1(page);
  await chooseVocabulary(page);
  await dragAround(page, "aber");
  await expect(selectedArea(page, 1)).toBeVisible();
  await expectUnlocked(page);

  await confirmSelection(page).click();

  await expect(loadingRegions(page)).toBeVisible();
  await expectLocked(page);

  await nextPage(page).click();

  await expect(pageText(page, "Seite 10")).toBeVisible();
  await expectLocked(page);
});

test("cancelling unlocks it", async ({ page }) => {
  await findAber(page);
  await expectLocked(page);
  await dragAround(page, "der Absender");

  await cancelSelection(page).click();

  await expect(extractedRegions(page)).toHaveCount(0);
  await expectUnlocked(page);
});

test("a failure unlocks it", async ({ page }) => {
  await refuseWork(model, openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
  await createMultiA1();
  await openMultiA1(page);
  await chooseVocabulary(page);

  await confirmAround(page, "aber");

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expectUnlocked(page);
});

test("stays locked after creating cards until the app is reloaded", async ({ page }) => {
  // The tasks that are not enabled for every test.
  await enableModels(
    [
      "CLASSIFICATION",
      "DUPLICATE_DETECTION",
      "IMAGE_DESCRIPTION",
      "EXPLANATION",
      "ANSWER_CHECK",
      "LESSON_DESCRIPTION",
      "CARD_GENERATION",
    ].map((task) => ({ model, task, primary: true })),
  );
  await answerDrafts(completions);
  await findAber(page);

  await createCards(page, "1 / 1");
  await closeProgress(page);

  expect(await cardIds("multi-a1")).toEqual(["aber-de"]);
  expect((await getCard("aber-de"))?.type).toBe("VOCABULARY");
  await expectLocked(page);

  await page.reload();

  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(cardTypeChoice(page)).toBeEnabled();
  await expectNothingChosen(page);
});

test("is kept while turning pages", async ({ page }) => {
  await createPdfSource({
    id: "selection-test",
    name: "Selection Test",
    cardTypes: "VOCABULARY,GRAMMAR",
    pdf: makePdf([
      {
        width: 600,
        height: 800,
        texts: ["aber", "abfahren", "Abfahrt", "Absender", "Achtung", "Adresse"].map((text, line) => ({
          text,
          x: 60,
          y: 100 + 30 * line,
        })),
      },
      {
        width: 800,
        height: 800,
        // The second word ends further right, so that the area around both reaches beyond the first.
        texts: [
          { text: "ankommen", x: 60, y: 100 },
          { text: "Ankunft", x: 90, y: 130 },
        ],
      },
    ]),
  });
  await createVocabularyCard({ id: "aber-de", word: "aber", hungarian: "de", sourceId: "selection-test" });
  await findTranslated({
    aber: "de",
    abfahren: "elindulni",
    Abfahrt: "indulás",
    Absender: "feladó",
    Achtung: "figyelem",
    Adresse: "cím",
  });
  await openPage(page, "/sources/selection-test/pages/1", "Selection Test");
  await chooseVocabulary(page);

  await confirmAround(page, "aber", "Adresse");

  await expect(createButton(page)).toHaveText("Create 5 Cards");

  await nextPage(page).click();

  await expect(pageText(page, "ankommen")).toBeVisible();
  await expectVocabularyChosen(page);

  await findTranslated({ ankommen: "megérkezni", Ankunft: "érkezés" });
  await confirmAround(page, "ankommen", "Ankunft");

  await expect(createButton(page)).toHaveText("Create 7 Cards");
  await expect(pageText(page, "ankommen")).toHaveAccessibleDescription(noCard);
  await expect(extractedRegions(page)).toHaveCount(1);
  const [region, word] = [await edges(extractedRegions(page)), await edges(pageText(page, "ankommen"))];
  expect(region.left).toBeLessThan(word.left);
  expect(region.top).toBeLessThan(word.top);
  expect(region.right).toBeGreaterThan(word.right);
});

test("is kept in another PDF of the source", async ({ page }) => {
  await createKursbuch("VOCABULARY,GRAMMAR");
  await openPage(page, "/sources/kursbuch/pages/1?pdf=Teil+1.pdf", "Kursbuch");
  await chooseVocabulary(page);

  await documentChoice(page).selectOption("Teil 2.pdf");

  await expect(pageText(page, "die Birne")).toBeVisible();
  await expectVocabularyChosen(page);
});

test("each source has its own", async ({ page }) => {
  await createMultiA1();
  await createPdfSource({ id: "multi-a2", name: "Multi A2", pdf: textbook(29), cardTypes: "VOCABULARY,GRAMMAR" });
  await openMultiA1(page);
  await chooseVocabulary(page);

  await goToPagesOf(page, "Multi A2");

  await expectNothingChosen(page);

  await goToPagesOf(page, "Multi A1");

  await expectVocabularyChosen(page);
});

test("reloading forgets it", async ({ page }) => {
  await createMultiA1();
  await openMultiA1(page);
  await chooseVocabulary(page);
  await expectVocabularyChosen(page);

  await page.reload();

  await expectNothingChosen(page);
});

test("Vocabulary counts as chosen for words found before", async ({ page }) => {
  await findTranslated({ aber: "de" });
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, "aber");
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await addGrammarAndReturn(page);

  await expectLocked(page);
  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("Vocabulary counts as chosen for areas selected before", async ({ page }) => {
  await createGoetheA1();
  await openPage9(page);
  await dragAround(page, "aber");
  await expect(selectedArea(page, 1)).toBeVisible();

  await addGrammarAndReturn(page);

  await expectUnlocked(page);
  await expect(selectedArea(page, 1)).toBeVisible();
  await expect(confirmSelection(page)).toBeEnabled();
});

test("Speech counts as chosen for sentences found before", async ({ page }) => {
  await answerSentences(["Guten Tag!"]);
  await createDialoge(pdfSaying("Guten Tag!"));
  await findSentencesAround(page, "Dialoge", "Guten Tag!");
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await goToEdit(page, "Dialoge");
  await cardType(page, "Vocabulary").check();
  await chooseOption(page, formatType(page), "Flowing text");
  await update(page);
  // The dialog closes before the change is stored.
  await expect.poll(() => getSource("dialoge")).toMatchObject({ cardTypes: "VOCABULARY,SPEECH" });
  await goToPagesOf(page, "Dialoge");

  await expectLocked(page, "Speech");
  await expect(pageText(page, "Guten Tag!")).toHaveAccessibleDescription(noCard);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("Grammar counts as chosen for sentences found before", async ({ page }) => {
  await answerSentences(["Ich [bin] müde."]);
  await createGrammatik(pdfSaying("Ich ___ müde."));
  await findSentencesAround(page, "Grammatik", "Ich ___ müde.");
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await goToEdit(page, "Grammatik");
  await cardType(page, "Speech").check();
  await update(page);
  // The dialog closes before the change is stored.
  await expect.poll(() => getSource("grammatik")).toMatchObject({ cardTypes: "SPEECH,GRAMMAR" });
  await goToPagesOf(page, "Grammatik");

  await expectLocked(page, "Grammar");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("taking Speech away clears the sentences found", async ({ page }) => {
  await findAbfahrtSentence(page);

  await setSpeechAndReturn(page, false);

  await expect(page).toHaveURL(/\/sources\/multi-a1\/pages\/9$/);
  await expect(pageText(page, abfahrtExample)).toBeVisible();
  await expect(cardTypeChoice(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
  await expect(highlighted(page)).toHaveCount(0);

  await findTranslated({ aber: "de" });
  await confirmAround(page, "aber");

  await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
});

test("taking Speech away keeps the areas selected and forgets the choice", async ({ page }) => {
  await findAbfahrtSentence(page);
  await dragAround(page, "aber");
  await expect(selectedArea(page, 1)).toBeVisible();

  await setSpeechAndReturn(page, false);

  await expect(cardTypeChoice(page)).toHaveCount(0);
  await expectAround(selectedArea(page, 1), [pageText(page, "aber")]);
  await expect(extractedRegions(page)).toHaveCount(0);

  await setSpeechAndReturn(page, true);

  await expectUnlocked(page);
  await expect(selectedArea(page, 1)).toBeVisible();
});
