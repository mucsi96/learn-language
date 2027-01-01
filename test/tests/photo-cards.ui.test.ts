// Sentences written for the lesson on a photo on their way to grammar cards.
import { answerDrafts, answerExercises, answerLesson, findNoSpeakers } from "../ai.ts";
import { cardIds, createGrammarTopic, enableForEveryTask, getCard } from "../db.ts";
import { chips, extractedItems } from "../extracted-items.ts";
import { expect, test } from "../fixtures.ts";
import { createGrammarCards } from "../grammar-topic-choice.ts";
import { createButton } from "../page-areas.ts";
import { dropZone } from "../page-images.ts";
import { banner, createCardsButton, createFromPhoto, createPhotoGrammarA1, page1Of } from "../photo-grammar.ts";
import { nextPage, pageField } from "../source-pages.ts";

const grammarA1 = page1Of("grammar-a1");
const muede = { sentence: "Heute [bin] ich müde." };

test.beforeEach(() => enableForEveryTask("gpt-5.6-sol"));

test("reloading forgets the sentences", async ({ page }) => {
  await answerLesson();
  await answerExercises([muede]);
  await createPhotoGrammarA1();
  await page.goto(grammarA1);
  await createFromPhoto(page).click();
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
  await expect(chips(page)).toHaveText([muede.sentence]);
  const answered = page.waitForResponse("**/api/pending-photo?*");

  await page.reload();

  await (await answered).finished();
  // Turning the page takes longer than showing what has been answered.
  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await expect(dropZone(page)).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
  await expect(extractedItems(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
});

test("a blank hint is none", async ({ page }) => {
  const paco = { sentence: "Das [ist] Paco." };
  await answerLesson();
  await answerExercises([
    { ...muede, hint: " sein " },
    { ...paco, hint: "  " },
  ]);
  await answerDrafts({ hungarian: { "Heute bin ich müde.": "Ma fáradt vagyok.", "Das ist Paco.": "Ez Paco." } });
  await findNoSpeakers();
  await createGrammarTopic("Verbs");
  await createPhotoGrammarA1();
  await page.goto(grammarA1);
  await createFromPhoto(page).click();
  await expect(createCardsButton(page)).toHaveText("Create 2 Cards");

  await createGrammarCards(page, "Verbs", "2 / 2");

  expect(await cardIds("grammar-a1")).toEqual(["2e0cf999eb6089b8", "fb1cdc010b0b33fb"]);
  const pacoCard = await getCard("2e0cf999eb6089b8");
  expect(pacoCard?.data).toMatchObject({ examples: [{ de: paco.sentence }] });
  expect(pacoCard?.data).not.toHaveProperty("hint");
  expect((await getCard("fb1cdc010b0b33fb"))?.data).toMatchObject({
    examples: [{ de: muede.sentence }],
    hint: "sein",
  });
});
