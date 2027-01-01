// Cards made from the sentences with gaps found on a source's pages.
import type { Page } from "@playwright/test";
import {
  answerDrafts,
  answerSentences,
  type DraftAnswers,
  findNoSpeakers,
  holdAnswers,
  refuseWork,
  releaseAnswers,
} from "../ai.ts";
import { closeProgress, createGrammarCard, failures, mark, progressDialog, reviewLink } from "../cards.ts";
import { closeButton, progressCount } from "../creating-cards.ts";
import {
  cardIds,
  createGrammarTopic,
  enableForEveryTask,
  enableModels,
  getCard,
  rememberedCalls,
  rememberPictures,
  setImageCounts,
  setImageLimits,
} from "../db.ts";
import { duplicateCalls, duplicatesDialog } from "../duplicates.ts";
import { expect, test } from "../fixtures.ts";
import { chooseTopic, createGrammarCards, topicDialog } from "../grammar-topic-choice.ts";
import { confirmAround, createButton } from "../page-areas.ts";
import { createGrammarA1, createGrammatik, findSentencesAround } from "../page-sentences.ts";
import { pdfSaying } from "../pdf-making.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { expectPageOf, openPages } from "../source-pages.ts";

const sol = "gpt-5.6-sol";
const gemini = "gemini-3.1-pro-preview";
const grok = "grok-4.6";
const flare = "gpt-image-2.6-flare-medium";

const paco = "Das [ist] Paco.";
const wachter = "Und [das] ist Frau Wachter.";
const muede = "Ich [bin] müde.";
const mutter = "Ich [bin] Mutter.";

/** The identifiers that the sentences give their cards. */
const idOf = {
  [paco]: "2e0cf999eb6089b8",
  [wachter]: "36095dcd008615e6",
  [muede]: "a388615f47be9c95",
  [mutter]: "b615ab9241e5a3ca",
};

/** What models translate the sentences as. They are asked about them without the square brackets. */
const translations = {
  hungarian: {
    "Das ist Paco.": "Ez Paco.",
    "Das ist Peter.": "Ez Péter.",
    "Und das ist Frau Wachter.": "És ez Wachter asszony.",
    "Ich bin müde.": "Fáradt vagyok.",
    "Ich bin Mutter.": "Anya vagyok.",
    "Ich habe gestern Pizza gegessen.": "Tegnap pizzát ettem.",
    "Ich wohne in Berlin.": "Berlinben lakom.",
  },
} satisfies DraftAnswers;

/** The German sentence of a stored card. */
async function germanOf(cardId: string): Promise<string | undefined> {
  const card = await getCard(cardId);
  return (card?.data as { examples: { de: string }[] } | undefined)?.examples[0].de;
}

/** Opens page 1 of "Grammatik", which has only `piece`, and has `found` found there, `count` of them without a card. */
async function findInGrammatik(page: Page, piece: string, found: string[], count = found.length): Promise<void> {
  await answerSentences(found);
  await createGrammatik(pdfSaying(piece));
  await findSentencesAround(page, "Grammatik", piece);
  await expect(createButton(page)).toHaveText(`Create ${count} Cards`);
}

test.beforeEach(async () => {
  await answerDrafts(translations);
  await findNoSpeakers();
  await createGrammarTopic("Verbs");
});

test.describe("with one model for every task", () => {
  test.beforeEach(() => enableForEveryTask(sol));

  test("a sentence can have several gaps or none", async ({ page }) => {
    const pizza = "Ich [habe] gestern Pizza [gegessen].";
    const berlin = "Ich wohne in Berlin.";
    const pieces = ["Ich ___ gestern Pizza ___.", berlin];
    await createGrammarTopic("Perfekt");
    await answerSentences([pizza, berlin]);
    await createGrammatik(pdfSaying(pieces));
    await findSentencesAround(page, "Grammatik", pieces[0], pieces[1]);
    await expect(createButton(page)).toHaveText("Create 2 Cards");

    await createGrammarCards(page, "Perfekt", "2 / 2");

    const ids = await cardIds("grammatik");
    const cards = await Promise.all(ids.map(getCard));
    expect(cards).toMatchObject([
      { type: "GRAMMAR", readiness: "IN_REVIEW", data: { examples: [{ de: berlin }] } },
      { type: "GRAMMAR", readiness: "IN_REVIEW", data: { examples: [{ de: pizza }] } },
    ]);
  });

  test("a sentence is not looked up for duplicates", async ({ page }) => {
    await answerSentences(["Das [ist] Peter."]);
    await createGrammatik(pdfSaying("Das ___ Peter."));
    await createGrammarCard({ id: idOf[paco], sourceId: "grammatik", german: paco });
    await findSentencesAround(page, "Grammatik", "Das ___ Peter.");
    await expect(createButton(page)).toHaveText("Create 1 Cards");

    await createButton(page).click();

    await expect(topicDialog(page)).toBeVisible();
    await expect(duplicatesDialog(page)).toHaveCount(0);

    await chooseTopic(page, "Verbs");

    await expect(progressCount(page, "1 / 1")).toBeVisible();
    await expect(duplicatesDialog(page)).toHaveCount(0);
    expect(await duplicateCalls()).toEqual([]);
  });

  test("other gaps make another sentence, case does not", async ({ page }) => {
    const found = [paco, "DAS [IST] PACO.", "Das ist [Paco].", "Das ist Paco."];
    await findInGrammatik(page, "Das ___ Paco.", found, 3);

    await createGrammarCards(page, "Verbs", "3 / 3");

    const ids = await cardIds("grammatik");
    expect(await Promise.all(ids.map(async (id) => [id, await germanOf(id)]))).toEqual([
      ["21106847239deb74", "Das ist [Paco]."],
      ["2e0cf999eb6089b8", paco],
      ["6cac42d4966da0ad", "Das ist Paco."],
    ]);
  });

  test("the image limit does not matter", async ({ page }) => {
    await setImageCounts([{ model: flare, count: 2 }]);
    await setImageLimits({ daily: 7 });
    await rememberPictures(7);

    await findInGrammatik(page, "Ich ___ müde.", [muede]);

    await expect(createButton(page)).toBeEnabled();
    await expect(page.getByText(/^Daily image limit reached/)).toHaveCount(0);

    await createGrammarCards(page, "Verbs", "1 / 1");

    expect((await getCard(idOf[muede]))?.readiness).toBe("IN_REVIEW");
    expect((await rememberedCalls()).filter(({ type }) => type === "IMAGE")).toHaveLength(7);
  });

  test("shows the steps of a sentence with gaps", async ({ page }) => {
    await findInGrammatik(page, "Ich ___ müde.", [muede]);
    for (const step of ["hungarian", "speaker"]) await holdAnswers(step);
    const hint = (text: string) => page.getByText(`${muede}: ${text}`, { exact: true });

    await createButton(page).click();
    await chooseTopic(page, "Verbs");
    await mark(page, muede).hover();

    await expect(hint("Translating to Hungarian...")).toBeVisible();
    await expect(progressCount(page, "0 / 1")).toBeVisible();

    await releaseAnswers("hungarian");

    await expect(hint("Identifying sentence voices...")).toBeVisible();

    await releaseAnswers("speaker");

    await expect(hint("Done")).toBeVisible();
    await expect(progressCount(page, "1 / 1")).toBeVisible();
    await expect(reviewLink(page)).toBeVisible();
    await expect(closeButton(page)).toBeVisible();
  });

  test("a sentence that is not translated stays a draft", async ({ page }) => {
    const pieces = ["Das ___ Paco.", "Und ___ ist Frau Wachter."];
    await refuseWork("Das ist Paco.", openAiRefusal(400, "invalid_request_error", null, "Invalid input"));
    await answerSentences([paco, wachter]);
    await createGrammarA1(pdfSaying(pieces));
    await findSentencesAround(page, "Grammar A1", pieces[0], pieces[1]);
    await expect(createButton(page)).toHaveText("Create 2 Cards");

    await createGrammarCards(page, "Verbs", "1 / 2");

    await expect(
      progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
    ).toBeVisible();
    await expect(failures(page)).toHaveText([
      `${paco}: Error - Primary model gpt-5.6-sol failed and no other models succeeded`,
    ]);
    const draft = await getCard(idOf[paco]);
    expect(draft?.readiness).toBe("DRAFT");
    expect(draft?.data).toEqual({
      examples: [{ de: paco, translation: {} }],
      grammarTopic: "Verbs",
      extractionModel: sol,
    });
    expect(await getCard(idOf[wachter])).toMatchObject({ readiness: "IN_REVIEW", data: { grammarTopic: "Verbs" } });

    await closeProgress(page);

    await expect(createButton(page)).toHaveCount(0);
  });
});

test("a card holds its sentence with gaps, translation and topic", async ({ page }) => {
  const pieces = ["Das ___ Paco.", "Und ___ ist Frau Wachter."];
  await enableForEveryTask(gemini);
  await setImageCounts([{ model: flare, count: 1 }]);
  await answerSentences([paco, wachter]);
  await createGrammarA1(pdfSaying(pieces));
  await openPages(page, "Grammar A1");
  await expectPageOf(page, "Grammar A1");
  await confirmAround(page, pieces[0], pieces[1]);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await createButton(page).click();
  await expect(topicDialog(page)).toBeVisible();
  const continued = Date.now();

  await chooseTopic(page, "Verbs");

  await expect(progressCount(page, "2 / 2")).toBeVisible();
  await expect(closeButton(page)).toBeVisible();
  expect(await cardIds("grammar-a1")).toEqual([idOf[paco], idOf[wachter]]);
  for (const [sentence, hungarian] of [
    [paco, "Ez Paco."],
    [wachter, "És ez Wachter asszony."],
  ] as const) {
    const card = await getCard(idOf[sentence]);
    expect(card).toMatchObject({
      sourcePageNumber: 1,
      type: "GRAMMAR",
      readiness: "IN_REVIEW",
      state: "NEW",
      reps: 0,
    });
    expect(Math.abs(card!.due.getTime() - continued)).toBeLessThan(60_000);
    // All there is: no other translation, no speaker, no hint and no picture.
    expect(card!.data).toEqual({
      examples: [{ de: sentence, translation: { hu: hungarian }, isSelected: true }],
      grammarTopic: "Verbs",
      extractionModel: gemini,
      translationModel: gemini,
    });
  }
});

test("remembers the model of each task and the speaker", async ({ page }) => {
  await enableModels([
    { model: sol, task: "EXTRACTION", primary: true },
    { model: gemini, task: "TRANSLATION", primary: true },
    { model: grok, task: "CLASSIFICATION", primary: true },
  ]);
  await answerDrafts({ speaker: { "Ich bin Mutter.": "FEMALE" } });
  await findInGrammatik(page, "Ich ___ Mutter.", [mutter]);

  await createGrammarCards(page, "Verbs", "1 / 1");

  expect((await getCard(idOf[mutter]))?.data).toMatchObject({
    examples: [{ de: mutter, translation: { hu: "Anya vagyok." }, speakerGender: "FEMALE" }],
    extractionModel: sol,
    translationModel: gemini,
  });
  expect((await rememberedCalls()).map(({ task, model }) => `${task} ${model}`).toSorted()).toEqual([
    `CLASSIFICATION ${grok}`,
    `EXTRACTION ${sol}`,
    `TRANSLATION ${gemini}`,
  ]);
});
