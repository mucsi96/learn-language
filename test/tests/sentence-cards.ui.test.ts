// Cards made from the sentences found on a source's pages.
import type { Page } from "@playwright/test";
import {
  answerDrafts,
  answerScenes,
  answerSentences,
  type DraftAnswers,
  drawnScenes,
  drawPicture,
  findNoSpeakers,
  holdAnswers,
  holdPictures,
  refuseWork,
  releaseAnswers,
  releasePictures,
  sceneRequests,
  sentenceRequests,
} from "../ai.ts";
import { expectNoSidewaysScrolling, expectNoSidewaysScrollingIn } from "../app.ts";
import { closeProgress, createSentenceCard, failures, mark, progressDialog, reviewLink } from "../cards.ts";
import { closeButton, createCards, progressCount } from "../creating-cards.ts";
import {
  cardIds,
  createSource,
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
import {
  confirmAround,
  createButton,
  dragAround,
  expectAround,
  expectMarked,
  extractedRegions,
  openPage,
  pictureColors,
  selectedArea,
} from "../page-areas.ts";
import { createDialoge, createSpeechA1, findSentencesAround } from "../page-sentences.ts";
import { makePdf, pdfSaying } from "../pdf-making.ts";
import { yellowPicture } from "../pictures.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { expectPageOf, nextPage, openPages, pageText } from "../source-pages.ts";

const sol = "gpt-5.6-sol";
const gemini = "gemini-3.1-pro-preview";
const grok = "grok-4.6";
const sunburst = "gpt-image-2.6-sunburst";
const flare = "gpt-image-2.6-flare";

const hoerenSie = "Hören Sie.";
const wieHeisst = "Wie heißt das Lied?";
const gutenTag = "Guten Tag!";
const wieGeht = "Wie geht es Ihnen?";
const mutter = "Ich bin Mutter.";

/** The identifiers that the sentences give their cards. */
const idOf = {
  [hoerenSie]: "5b5c1de9333fd9b6",
  [wieHeisst]: "d1a5463f2d36ff61",
  [gutenTag]: "f3350d31c4a1a53e",
  [wieGeht]: "39f5b29b2c06041c",
  [mutter]: "176d64365336fcb9",
};

/** What models translate the sentences as. */
const translations = {
  hungarian: {
    [hoerenSie]: "Hallgasson.",
    [wieHeisst]: "Hogy hívják a dalt?",
    "Wie heißt das Lied": "Hogy hívják a dalt",
    [gutenTag]: "Jó napot!",
    [wieGeht]: "Hogy van?",
    [mutter]: "Anya vagyok.",
  },
  english: {
    [hoerenSie]: "Listen.",
    [wieHeisst]: "What is the name of the song?",
    "Wie heißt das Lied": "What is the name of the song",
    [gutenTag]: "Good day!",
    [wieGeht]: "How are you?",
    [mutter]: "I am a mother.",
  },
} satisfies DraftAnswers;

const invalidInput = openAiRefusal(400, "invalid_request_error", null, "Invalid input");

/** The German sentence of a stored card. */
async function germanOf(cardId: string): Promise<string | undefined> {
  const card = await getCard(cardId);
  return (card?.data as { examples: { de: string }[] } | undefined)?.examples[0].de;
}

/** How many pictures the stored cards have in total. */
async function pictureCount(ids: string[]): Promise<number> {
  const cards = await Promise.all(ids.map(getCard));
  return cards
    .flatMap((card) => (card?.data as { examples: { images?: object[] }[] }).examples)
    .reduce((total, { images = [] }) => total + images.length, 0);
}

/**
 * Opens page 1 of "Speech A1", which has the pieces "Hören Sie." and "Wie heißt das Lied?", and has `found` found in
 * the area around both, `count` of them without a card.
 */
async function findInSpeechA1(page: Page, found = [hoerenSie, wieHeisst], count = found.length): Promise<void> {
  await answerSentences(found);
  await createSpeechA1(pdfSaying([hoerenSie, wieHeisst]));
  await findSentencesAround(page, "Speech A1", hoerenSie, wieHeisst);
  await expect(createButton(page)).toHaveText(`Create ${count} Cards`);
}

test.beforeEach(async () => {
  await answerDrafts(translations);
  await findNoSpeakers();
});

test.describe("with one model for every task", () => {
  test.beforeEach(() => enableForEveryTask(sol));

  test("each card has the page its sentence is printed on", async ({ page }) => {
    const place = { x: 60, y: 100 };
    await createDialoge(
      makePdf([
        { texts: [{ text: gutenTag, color: "red", ...place }] },
        { texts: [{ text: wieGeht, color: "blue", ...place }] },
      ]),
    );
    await answerSentences([gutenTag, wieGeht]);
    await openPage(page, "/sources/dialoge/pages/1", "Dialoge");
    await dragAround(page, gutenTag);
    await expect(selectedArea(page, 1)).toBeVisible();
    await nextPage(page).click();
    await confirmAround(page, wieGeht);
    await expect(createButton(page)).toHaveText("Create 2 Cards");

    const requests = await sentenceRequests();
    expect(requests.map(({ model }) => model)).toEqual([sol]);
    expect(await pictureColors(page, requests[0])).toEqual([["red"], ["blue"]]);

    await createCards(page, "2 / 2");
    await closeProgress(page);
    await page.reload();

    expect(await getCard(idOf[gutenTag])).toMatchObject({ sourceId: "dialoge", sourcePageNumber: 1 });
    expect(await getCard(idOf[wieGeht])).toMatchObject({ sourceId: "dialoge", sourcePageNumber: 2 });
    await expectPageOf(page, "Dialoge");
    await expect(extractedRegions(page)).toHaveCount(1);
    await expectAround(extractedRegions(page), [pageText(page, wieGeht)]);
  });

  test("a sentence is not looked up for duplicates", async ({ page }) => {
    await createDialoge(pdfSaying(wieGeht));
    await createSentenceCard({ id: idOf[hoerenSie], sourceId: "dialoge", german: hoerenSie });
    await createSentenceCard({ id: "f3a182b881e8a29a", sourceId: "dialoge", german: "Wie geht es dir?" });
    await answerSentences([wieGeht]);

    await findSentencesAround(page, "Dialoge", wieGeht);

    // Not among the buttons for possible duplicates.
    await expectMarked(page, { linked: [], others: [wieGeht] });

    await createButton(page).click();

    await expect(progressCount(page, "1 / 1")).toBeVisible();
    await expect(duplicatesDialog(page)).toHaveCount(0);
    expect(await duplicateCalls()).toEqual([]);
  });

  test("case makes no other sentence, punctuation does", async ({ page }) => {
    await findInSpeechA1(page, [hoerenSie, "HÖREN SIE.", wieHeisst, "Wie heißt das Lied"], 3);

    await createCards(page, "3 / 3");

    const ids = await cardIds("speech-a1");
    expect(await Promise.all(ids.map(async (id) => [id, await germanOf(id)]))).toEqual([
      ["5b5c1de9333fd9b6", hoerenSie],
      ["b4dedb005ae356c0", "Wie heißt das Lied"],
      ["d1a5463f2d36ff61", wieHeisst],
    ]);
  });

  test("a card of a source outside the group stays as it is", async ({ page }) => {
    await createSource({ id: "speech-a2", name: "Speech A2", languageLevel: "A2", cardTypes: "SPEECH" });
    await createSentenceCard({ id: idOf[hoerenSie], sourceId: "speech-a2", german: hoerenSie });
    const existing = await getCard(idOf[hoerenSie]);
    await findInSpeechA1(page, [hoerenSie]);

    await createCards(page, "0 / 1");

    await expect(failures(page)).toHaveText([
      "Hören Sie.: Error - Card 5b5c1de9333fd9b6 already exists in source speech-a2",
    ]);
    expect(await cardIds("speech-a1")).toEqual([]);
    expect(existing?.sourceId).toBe("speech-a2");
    expect(await getCard(idOf[hoerenSie])).toEqual(existing);
  });

  test("shows the steps of a sentence", async ({ page }) => {
    await setImageCounts([{ model: `${flare}-medium`, count: 1 }]);
    await answerScenes(["A radio on a table"], hoerenSie);
    await drawPicture(flare, yellowPicture);
    await findInSpeechA1(page, [hoerenSie]);
    for (const step of ["hungarian", "english", "speaker"]) await holdAnswers(step);
    await holdPictures(flare);
    const hint = (text: string) => page.getByText(`Hören Sie.: ${text}`, { exact: true });

    await createButton(page).click();
    await mark(page, hoerenSie).hover();

    await expect(hint("Translating to Hungarian...")).toBeVisible();
    await expect(progressCount(page, "0 / 1")).toBeVisible();

    await releaseAnswers("hungarian");

    await expect(hint("Translating to English...")).toBeVisible();

    await releaseAnswers("english");

    await expect(hint("Identifying sentence voices...")).toBeVisible();

    await releaseAnswers("speaker");

    await expect(hint("Generating images...")).toBeVisible();

    await releasePictures(flare);

    await expect(hint("Done")).toBeVisible();
    await expect(progressCount(page, "1 / 1")).toBeVisible();
    await expect(reviewLink(page)).toBeVisible();
    await expect(closeButton(page)).toBeVisible();
  });

  test("a long sentence fits a phone", async ({ page }) => {
    const lines = ["Entschuldigung, können Sie mir bitte sagen, wann der", "nächste Zug nach Bern fährt und von welchem Gleis?"];
    const sentence = lines.join(" ");
    await page.setViewportSize({ width: 390, height: 844 });
    await answerSentences([sentence]);
    await refuseWork(sentence, invalidInput);
    await createDialoge(pdfSaying(lines));
    await findSentencesAround(page, "Dialoge", lines[0], lines[1]);

    await createCards(page, "0 / 1");

    await expect(
      progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
    ).toBeVisible();
    await expect(failures(page)).toHaveText([
      `${sentence}: Error - Primary model gpt-5.6-sol failed and no other models succeeded`,
    ]);
    await expectNoSidewaysScrollingIn(progressDialog(page));
    await expectNoSidewaysScrolling(page);
  });

  test("a sentence that is not translated stays a draft", async ({ page }) => {
    await refuseWork(hoerenSie, invalidInput);
    await findInSpeechA1(page);

    await createCards(page, "1 / 2");

    await expect(
      progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
    ).toBeVisible();
    await expect(failures(page)).toHaveText([
      "Hören Sie.: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
    ]);
    const draft = await getCard(idOf[hoerenSie]);
    expect(draft?.readiness).toBe("DRAFT");
    expect(draft?.data).toEqual({ examples: [{ de: hoerenSie, translation: {} }], extractionModel: sol });
    expect((await getCard(idOf[wieHeisst]))?.readiness).toBe("IN_REVIEW");

    await closeProgress(page);

    await expectMarked(page, { linked: [hoerenSie, wieHeisst], others: [] });
    await expect(createButton(page)).toHaveCount(0);
  });

  for (const { title, limit, pictures, calls } of [
    { title: "creates cards with the pictures the limit allows", limit: 10, pictures: 3, calls: 10 },
    { title: "creates cards without pictures when the limit is reached", limit: 7, pictures: 0, calls: 7 },
  ]) {
    test(title, async ({ page }) => {
      await setImageCounts([{ model: `${flare}-medium`, count: 2 }]);
      await setImageLimits({ daily: limit });
      await rememberPictures(7);
      for (const sentence of [hoerenSie, wieHeisst]) {
        await answerScenes(["A radio on a table", "A singer on a stage"], sentence);
      }
      await drawPicture(flare, yellowPicture);

      await findInSpeechA1(page);

      await expect(createButton(page)).toBeEnabled();
      await expect(page.getByText(/^Daily image limit reached/)).toHaveCount(0);

      await createCards(page, "2 / 2");

      await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
      const ids = [idOf[hoerenSie], idOf[wieHeisst]];
      for (const id of ids) expect((await getCard(id))?.readiness).toBe("IN_REVIEW");
      expect(await pictureCount(ids)).toBe(pictures);
      expect((await rememberedCalls()).filter(({ type }) => type === "IMAGE")).toHaveLength(calls);
    });
  }
});

test("a card holds its sentence with translations and pictures", async ({ page }) => {
  const scenesOf = {
    [hoerenSie]: ["A radio on a table", "A girl with headphones", "An ear close up", "A quiet concert hall"],
    [wieHeisst]: ["A singer on a stage", "A sheet of music", "Two friends at a jukebox", "A record player"],
  };
  await enableForEveryTask(gemini);
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 1 },
    { model: `${flare}-medium`, count: 3 },
  ]);
  for (const [sentence, scenes] of Object.entries(scenesOf)) await answerScenes(scenes, sentence);
  for (const model of [sunburst, flare]) await drawPicture(model, yellowPicture);
  await answerSentences([hoerenSie, wieHeisst]);
  await createSpeechA1(pdfSaying([hoerenSie, wieHeisst]));
  await openPages(page, "Speech A1");
  await expectPageOf(page, "Speech A1");
  await confirmAround(page, hoerenSie, wieHeisst);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  const clicked = Date.now();

  await createCards(page, "2 / 2");

  expect(await cardIds("speech-a1")).toEqual([idOf[hoerenSie], idOf[wieHeisst]]);
  for (const [sentence, translation] of [
    [hoerenSie, { hu: "Hallgasson.", en: "Listen." }],
    [wieHeisst, { hu: "Hogy hívják a dalt?", en: "What is the name of the song?" }],
  ] as const) {
    const card = await getCard(idOf[sentence]);
    expect(card).toMatchObject({
      sourcePageNumber: 1,
      type: "SPEECH",
      readiness: "IN_REVIEW",
      state: "NEW",
      reps: 0,
    });
    expect(Math.abs(card!.due.getTime() - clicked)).toBeLessThan(60_000);
    // All there is: no Swiss German translation and no speaker.
    expect(card!.data).toEqual({
      examples: [{ de: sentence, translation, isSelected: true, images: Array(4).fill(expect.any(Object)) }],
      extractionModel: gemini,
      translationModel: gemini,
    });
  }
  const questions = await sceneRequests();
  expect(questions).toHaveLength(2);
  const drawn = await drawnScenes();
  for (const [sentence, scenes] of Object.entries(scenesOf)) {
    const about = questions.filter(({ material }) => "sentence" in material && material.sentence === sentence);
    expect(about.map(({ prompt }) => prompt)).toEqual([expect.stringContaining("Number of scenes: 4.")]);
    expect(drawn.filter((scene) => scenes.includes(scene)).toSorted()).toEqual(scenes.toSorted());
  }
});

test("remembers the model of each task and the speaker", async ({ page }) => {
  await enableModels([
    { model: sol, task: "EXTRACTION", primary: true },
    { model: gemini, task: "TRANSLATION", primary: true },
    { model: grok, task: "CLASSIFICATION", primary: true },
  ]);
  await answerDrafts({ speaker: { [mutter]: "FEMALE" } });
  await answerSentences([mutter]);
  await createDialoge(pdfSaying(mutter));
  await findSentencesAround(page, "Dialoge", mutter);

  await createCards(page, "1 / 1");

  expect((await getCard(idOf[mutter]))?.data).toMatchObject({
    examples: [{ de: mutter, speakerGender: "FEMALE" }],
    extractionModel: sol,
    translationModel: gemini,
  });
  expect((await rememberedCalls()).map(({ task, model }) => `${task} ${model}`).toSorted()).toEqual([
    `CLASSIFICATION ${grok}`,
    `EXTRACTION ${sol}`,
    `TRANSLATION ${gemini}`,
    `TRANSLATION ${gemini}`,
  ]);
});
