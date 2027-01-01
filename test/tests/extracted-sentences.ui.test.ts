// The chips of the new sentences found in flowing text, and what the learner can do with them.
import { answerDrafts, answerSentences, findNoSpeakers } from "../ai.ts";
import { expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import { createCards } from "../creating-cards.ts";
import { cardIds, createImageCollection, enableForEveryTask } from "../db.ts";
import { chips, chooseFor, extractedItems } from "../extracted-items.ts";
import { expect, test } from "../fixtures.ts";
import { abfahrtExample, confirmAround, createButton, createMultiA1, openMultiA1, openPage } from "../page-areas.ts";
import { confirmOnPicture } from "../page-image-areas.ts";
import { createGrammatik, findSentencesAround } from "../page-sentences.ts";
import { pdfSaying } from "../pdf-making.ts";
import { redPicture } from "../pictures.ts";
import { cardTypeChoice } from "../source-pages.ts";

const hoerenSie = "Hören Sie.";
const wieHeisst = "Wie heißt das Lied?";

test.beforeEach(() => enableForEveryTask("gpt-5.6-sol"));

test("ignores a sentence", async ({ page }) => {
  await answerSentences([hoerenSie, wieHeisst]);
  await answerDrafts({
    hungarian: { [wieHeisst]: "Hogy hívják a dalt?" },
    english: { [wieHeisst]: "What is the name of the song?" },
  });
  await findNoSpeakers();
  await createImageCollection({
    id: "dialoge",
    name: "Dialoge",
    cardTypes: "SPEECH",
    images: [{ fileName: "eins.png", data: redPicture.png }],
  });
  await openPage(page, "/sources/dialoge/pages/1", "Dialoge");

  await confirmOnPicture(page);

  await expect(chips(page)).toHaveText([hoerenSie, wieHeisst]);

  await chooseFor(page, hoerenSie, "Ignore once");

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
