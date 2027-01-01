// The chips of the new sentences found in flowing text, and what the learner can do with them.
import type { Page } from "@playwright/test";
import { answerDrafts, answerSentences, findNoSpeakers } from "../ai.ts";
import { expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import { notifications } from "../audio-making.ts";
import { createCards } from "../creating-cards.ts";
import { cardIds, createImageCollection, enableForEveryTask, knownWords } from "../db.ts";
import { addToKnownWords, chips, chooseFor, extractedItems, menuEntries } from "../extracted-items.ts";
import { expect, test } from "../fixtures.ts";
import { abfahrtExample, confirmAround, createButton, createMultiA1, openMultiA1, openPage } from "../page-areas.ts";
import { confirmOnPicture } from "../page-image-areas.ts";
import { createGrammatik, findSentencesAround } from "../page-sentences.ts";
import { pdfSaying } from "../pdf-making.ts";
import { redPicture } from "../pictures.ts";
import { cardTypeChoice, expectPageOf } from "../source-pages.ts";

const hoerenSie = "Hören Sie.";
const wieHeisst = "Wie heißt das Lied?";

/** Opens page 1 of the image collection "Dialoge" for sentences and has `hoerenSie` and `wieHeisst` found there. */
async function findOnDialoge(page: Page): Promise<void> {
  await answerSentences([hoerenSie, wieHeisst]);
  await createImageCollection({
    id: "dialoge",
    name: "Dialoge",
    cardTypes: "SPEECH",
    images: [{ fileName: "eins.png", data: redPicture.png }],
  });
  await openPage(page, "/sources/dialoge/pages/1", "Dialoge");
  await confirmOnPicture(page);
  await expect(chips(page)).toHaveText([hoerenSie, wieHeisst]);
}

test.beforeEach(() => enableForEveryTask("gpt-5.6-sol"));

test("ignores a sentence", async ({ page }) => {
  await answerDrafts({
    hungarian: { [wieHeisst]: "Hogy hívják a dalt?" },
    english: { [wieHeisst]: "What is the name of the song?" },
  });
  await findNoSpeakers();
  await findOnDialoge(page);

  await chips(page).first().click();

  await expect(menuEntries(page)).toHaveText([addToKnownWords, "Ignore once"]);

  await menuEntries(page).last().click();

  await expect(chips(page)).toHaveText([wieHeisst]);
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await createCards(page, "1 / 1");

  expect(await cardIds("dialoge")).toEqual(["d1a5463f2d36ff61"]);
});

test("sentences with gaps fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const sentences = [
    "Das [ist] Paco.",
    "Am Wochenende [bin] ich mit meiner Schwester und ihren Kindern an den See [gefahren].",
  ];
  await answerSentences(sentences);
  await createGrammatik(pdfSaying("Das ___ Paco."));

  await findSentencesAround(page, "Grammatik", "Das ___ Paco.");

  await expect(chips(page)).toHaveText(sentences);
  await expectNoSidewaysScrolling(page);
  // The chips are in a part that is fixed on the screen, which never makes the page scroll.
  await expectWithinScreenWidth(page, await chips(page).all());
});

test("sentences of a source for word lists have no chips", async ({ page }) => {
  await answerSentences([abfahrtExample]);
  await createMultiA1({ cardTypes: "VOCABULARY,SPEECH", formatType: "WORD_LIST_WITH_EXAMPLES" });
  await openMultiA1(page);
  await cardTypeChoice(page).selectOption("Speech");

  await confirmAround(page, abfahrtExample);

  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await expect(extractedItems(page)).toHaveCount(0);
});

test("an added sentence is found again after a reload", async ({ page }) => {
  await findOnDialoge(page);

  await chooseFor(page, hoerenSie, addToKnownWords);

  await expect(chips(page)).toHaveText([wieHeisst]);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  expect(await knownWords()).toEqual([{ word: "hören sie.", hungarianTranslation: null }]);

  await page.reload();
  await expectPageOf(page, "Dialoge");
  await confirmOnPicture(page);

  await expect(chips(page)).toHaveText([hoerenSie, wieHeisst]);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
});

test("adds a sentence with a gap and a comma as a whole", async ({ page }) => {
  await answerSentences(["Ja, das [ist] Paco."]);
  await createGrammatik(pdfSaying("Ja, das ___ Paco."));
  await findSentencesAround(page, "Grammatik", "Ja, das ___ Paco.");

  await chooseFor(page, "Ja, das [ist] Paco.", addToKnownWords);

  await expect(extractedItems(page)).toHaveCount(0);
  expect(await knownWords()).toEqual([{ word: "ja, das [ist] paco.", hungarianTranslation: null }]);
});

test("a sentence that is too long to be a known word keeps its chip", async ({ page }) => {
  // 256 characters, one more than a known word can have.
  const tooLong = `Das [ist] ${"sehr ".repeat(48)}schön.`;
  expect(tooLong).toHaveLength(256);
  await answerSentences([tooLong]);
  await createGrammatik(pdfSaying("Das ___ schön."));
  await findSentencesAround(page, "Grammatik", "Das ___ schön.");

  await chooseFor(page, tooLong, addToKnownWords);

  await expect(notifications(page).getByRole("listitem")).toHaveText(
    /^An error occurred\.\s*A known word and its translation can each have at most 255 characters$/,
  );
  await expect(chips(page)).toHaveText([tooLong]);
  expect(await knownWords()).toEqual([]);
});
