// Cards made from the words found on a source's pages.
import type { Page } from "@playwright/test";
import {
  aiRequests,
  answerDrafts,
  answerScenes,
  answerWords,
  type DraftAnswers,
  drawnScenes,
  drawPicture,
  drawScene,
  findNoSpeakers,
  findWords,
  holdAnswers,
  refuseWork,
  releaseAnswers,
  sceneRequests,
  translationRequests,
  useTokens,
  wordRequests,
} from "../ai.ts";
import { expectNoSidewaysScrolling, pictureColor, tableColumns } from "../app.ts";
import { closeProgress, createVocabularyCard, failures, mark, progressDialog, reviewLink } from "../cards.ts";
import {
  cardIds,
  createPdfSource,
  createSource,
  enableModels,
  getCard,
  rememberedCalls,
  setImageCounts,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  abfahrtExample,
  confirmAround,
  confirmSelection,
  createButton,
  createGoetheA1,
  dragAround,
  expectMarked,
  extractedRegions,
  findTranslated,
  findWordsOfPage9,
  loadingRegions,
  noCard,
  openPage,
  openPage9,
  selectedArea,
  wordLink,
} from "../page-areas.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { redPicture, yellowPicture } from "../pictures.ts";
import {
  billingAlert,
  billingAlertHeadings,
  billingReason,
  billingRefusals,
  openAiRefusal,
} from "../provider-billing.ts";
import {
  expectPageOf,
  goToPage,
  goToPagesOf,
  goToSources,
  nextPage,
  openPages,
  pageText,
} from "../source-pages.ts";

const sol = "gpt-5.6-sol";
const gemini = "gemini-3.1-pro-preview";
const grok = "grok-4.6";
const sonnet = "claude-sonnet-5";
const sunburst = "gpt-image-2.6-sunburst";
const flare = "gpt-image-2.6-flare";

const zwoelfUhr = "Wir fahren um zwölf Uhr ab.";
const wannZug = "Wann fährt der Zug ab?";

/** What models answer about the words of page 9 when their cards are completed. Their Hungarian is known by then. */
const completions = {
  wordType: { aber: "CONJUNCTION", abfahren: "VERB", "die Abfahrt": "NOUN" },
  gender: { "die Abfahrt": "FEMININE" },
  english: { aber: "but", abfahren: "to depart, to leave", "die Abfahrt": "departure" },
  swissGerman: { aber: "aber", abfahren: "abfahra, verlah", "die Abfahrt": "Abfahrt" },
} satisfies DraftAnswers;

/** What models translate the examples of the words of page 9 as. */
const exampleTranslations = {
  hungarian: {
    [zwoelfUhr]: "Tizenkét órakor indulunk.",
    [wannZug]: "Mikor indul a vonat?",
    [abfahrtExample]: "Indulás előtt felhívlak.",
  },
  english: {
    [zwoelfUhr]: "We are departing at twelve o'clock.",
    [wannZug]: "When does the train leave?",
    [abfahrtExample]: "I will call before departure.",
  },
  swissGerman: {
    [zwoelfUhr]: "Mir fahred am zwöufi ab.",
    [wannZug]: "Wänn fahrt de Zug ab?",
    [abfahrtExample]: "Vor de Abfahrt lüt ich aa.",
  },
} satisfies DraftAnswers;

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const germanFields = (page: Page) => page.getByRole("textbox", { name: "German translation", exact: true });
/** The number of completed cards and of all cards in the progress dialog, such as "2 / 3". */
const progressCount = (page: Page, count: string) => progressDialog(page).getByText(count, { exact: true });
const closeButton = (page: Page) => progressDialog(page).getByRole("button", { name: "Close", exact: true });
const completedMessage = (page: Page) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: "card(s) completed" });

/** Makes `model` the only enabled and primary one of these tasks. */
const enableFor = (model: string, ...tasks: string[]) =>
  enableModels(tasks.map((task) => ({ model, task, primary: true })));

/**
 * Opens page 9 of "Goethe A1" and has "aber", "abfahren" and "die Abfahrt" found there, without examples. `count` of
 * them have no card. The models know all that completing their cards asks for.
 */
async function findNewWords(page: Page, count = 3): Promise<void> {
  await answerDrafts(completions);
  await findWordsOfPage9(page, "elindulni, elhagyni");
  await expect(createButton(page)).toHaveText(`Create ${count} Cards`);
}

/** Opens page 9 of "Goethe A1" and has only "aber" found there. */
async function findAber(page: Page): Promise<void> {
  await answerDrafts(completions);
  await findTranslated({ aber: "de" });
  await openPage9(page);
  await confirmAround(page, "aber");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
}

/**
 * Opens page 9 of "Goethe A1" and has only "abfahren" found with `examples` in the area from `first` to `last`. The
 * models know all that completing its card asks for, except scenes and pictures, which a test arranges itself.
 */
async function findAbfahren(page: Page, examples: string[], first = "abfahren", last = first): Promise<void> {
  await findNoSpeakers();
  await answerDrafts(completions);
  await answerDrafts(exampleTranslations);
  await answerDrafts({ hungarian: { abfahren: "elindulni" } });
  await answerWords([{ word: "abfahren", examples }]);
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, first, last);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
}

/** Has the cards made and waits until the dialog tells that `completed`, such as "3 / 3", are completed. */
async function createCards(page: Page, completed: string): Promise<void> {
  await createButton(page).click();
  await expect(progressCount(page, completed)).toBeVisible();
  await expect(closeButton(page)).toBeVisible();
}

/** Opens the draft view of the Cards page and checks that it lists exactly this card. */
async function expectOnlyDraft(page: Page, id: string): Promise<void> {
  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([{ ID: id, Readiness: "DRAFT" }]);
}

/** How many calls for `task` the product remembers, by model. */
async function callsFor(task: string): Promise<Record<string, number>> {
  const calls = (await rememberedCalls()).filter((call) => call.task === task);
  return Object.fromEntries(
    [...new Set(calls.map(({ model }) => model))].map((model) => [
      model,
      calls.filter((call) => call.model === model).length,
    ]),
  );
}

test.describe("with one model for every task", () => {
  test.beforeEach(async () => {
    await enableFor(sol, "EXTRACTION", "TRANSLATION", "CLASSIFICATION");
    await createGoetheA1();
  });

  test("offers to create the words without a card", async ({ page }) => {
    await createVocabularyCard({ id: "aber-de", word: "aber", hungarian: "de", sourcePageNumber: 9 });
    await findTranslated({ aber: "de", abfahren: "elindulni, elhagyni", "die Abfahrt": "indulás" });
    await openPages(page, "Goethe A1");
    await expectPageOf(page, "Goethe A1");
    await expect(createButton(page)).toHaveCount(0);

    await confirmAround(page, "aber", abfahrtExample);

    await expect(createButton(page)).toHaveText("Create 2 Cards");
  });

  test("the button waits for the selected areas", async ({ page }) => {
    await findNewWords(page);

    await dragAround(page, "der Absender");

    await expect(confirmSelection(page)).toBeVisible();
    await expect(createButton(page)).toHaveCount(0);

    await findTranslated({ "der Absender": "feladó" });
    await confirmSelection(page).click();

    await expect(createButton(page)).toHaveText("Create 4 Cards");
  });

  test("the button stays in view on a phone", async ({ page }) => {
    await findNewWords(page);

    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    await expect(createButton(page)).toHaveText("Create 3 Cards");
    await expect(createButton(page)).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScrolling(page);
  });

  test("counts the words of all pages, each once", async ({ page }) => {
    await findNewWords(page);
    await findTranslated({ ankommen: "megérkezni", abfahren: "elindulni" });

    await nextPage(page).click();
    await confirmAround(page, "ankommen");

    await expect(createButton(page)).toHaveText("Create 4 Cards");

    await nextPage(page).click();

    await expect(pageText(page, "Seite 11")).toBeVisible();
    await expect(createButton(page)).toHaveText("Create 4 Cards");
  });

  test("words of another source do not count", async ({ page }) => {
    await createPdfSource({ id: "goethe-a2", name: "Goethe A2", pdf: textbook(29), lastVisitedPage: 9 });
    await findNewWords(page);

    await goToPagesOf(page, "Goethe A2");

    await expect(pageText(page, "aber")).toBeVisible();
    await expect(createButton(page)).toHaveCount(0);
  });

  test("a word that is not translated does not count", async ({ page }) => {
    await refuseWork("aber", openAiRefusal(400, "invalid_request_error", null, "Invalid input"));

    await findWordsOfPage9(page);

    await expect(createButton(page)).toHaveText("Create 2 Cards");
  });

  test("creates a new card for every new word", async ({ page }) => {
    await findNewWords(page);
    const clicked = Date.now();

    await createCards(page, "3 / 3");

    const ids = ["aber-de", "abfahren-elindulni", "abfahrt-indulas"];
    expect(await cardIds("goethe-a1")).toEqual(ids);
    for (const id of ids) {
      const card = await getCard(id);
      expect(card).toMatchObject({
        sourceId: "goethe-a1",
        sourcePageNumber: 9,
        type: "VOCABULARY",
        readiness: "IN_REVIEW",
        flagged: false,
        state: "NEW",
        reps: 0,
        lapses: 0,
        stability: 0,
        difficulty: 0,
        learningSteps: 0,
        lastReview: null,
      });
      expect(Math.abs(card!.due.getTime() - clicked)).toBeLessThan(60_000);
    }

    await closeProgress(page);
    await page.getByRole("link", { name: "Learn language", exact: true }).click();

    const tile = page.getByRole("link", { name: "Goethe A1", exact: true });
    await expect(tile).toBeVisible();
    await expect(tile.getByRole("listitem")).toHaveCount(0);

    await goToSources(page);

    await expect(
      page
        .getByRole("row", { name: "Goethe A1" })
        .getByRole("list", { name: "Cards by readiness", exact: true })
        .getByRole("listitem"),
    ).toHaveText(["In Review 3"]);

    await page.goto("/sources/goethe-a1/cards");

    await expect
      .poll(async () =>
        (await tableColumns(cardsTable(page), ["ID", "Readiness"])).toSorted((a, b) => a.ID.localeCompare(b.ID)),
      )
      .toEqual(ids.map((id) => ({ ID: id, Readiness: "IN REVIEW" })));
  });

  test("a word with a card stays as it is", async ({ page }) => {
    await createVocabularyCard({
      id: "aber-de",
      word: "aber",
      hungarian: "de",
      sourcePageNumber: 3,
      state: "REVIEW",
      reps: 5,
    });
    const aber = await getCard("aber-de");
    await findNewWords(page, 2);

    await createCards(page, "2 / 2");

    expect(await cardIds("goethe-a1")).toEqual(["aber-de", "abfahren-elindulni", "abfahrt-indulas"]);
    expect((await getCard("abfahren-elindulni"))?.readiness).toBe("IN_REVIEW");
    expect((await getCard("abfahrt-indulas"))?.readiness).toBe("IN_REVIEW");
    expect(aber).toMatchObject({ sourcePageNumber: 3, readiness: "READY", reps: 5 });
    expect(await getCard("aber-de")).toEqual(aber);
  });

  test("asks only for what is missing and logs it", async ({ page }) => {
    await useTokens({ chat: { input: 100, answer: 30, thinking: 20 } });
    await findAber(page);

    await createCards(page, "1 / 1");

    expect(await getCard("aber-de")).toMatchObject({
      readiness: "IN_REVIEW",
      data: { word: "aber", wordType: "CONJUNCTION", translation: { hu: "de", en: "but", ch: "aber" } },
    });
    expect((await translationRequests()).map(({ language }) => language).toSorted()).toEqual([
      "english",
      "hungarian",
      "swissGerman",
    ]);

    await closeProgress(page);
    await page.goto("/model-usage");

    const call = { Type: "CHAT", Model: sol, Usage: "100 / 50 tokens" };
    const usageLogs = page.getByRole("table", { name: "Usage Logs", exact: true });
    await expect
      .poll(async () =>
        (await tableColumns(usageLogs, ["Type", "Model", "Operation", "Usage"])).toSorted((a, b) =>
          a.Operation.localeCompare(b.Operation),
        ),
      )
      .toEqual(
        ["Classification", "Extraction", "Translation", "Translation", "Translation"].map((Operation) => ({
          ...call,
          Operation,
        })),
      );
  });

  test("the word found first gives the content", async ({ page }) => {
    await findNoSpeakers();
    await answerDrafts(completions);
    await answerDrafts(exampleTranslations);
    await answerDrafts({ hungarian: { abfahren: "elindulni" } });
    await answerWords([{ word: "abfahren", examples: [zwoelfUhr] }]);
    await openPage9(page);
    await confirmAround(page, "abfahren");
    await expect(createButton(page)).toHaveText("Create 1 Cards");

    await answerWords([{ word: "abfahren", examples: ["Der Bus fährt ab."] }]);
    await answerDrafts({ hungarian: { abfahren: "elindulni, elhagyni", "Der Bus fährt ab.": "A busz elindul." } });
    await nextPage(page).click();
    await confirmAround(page, "ankommen");
    await expect.poll(async () => (await wordRequests()).length).toBe(2);
    await expect(loadingRegions(page)).toHaveCount(0);
    await expect(createButton(page)).toHaveText("Create 1 Cards");
    await createCards(page, "1 / 1");

    expect(await cardIds("goethe-a1")).toEqual(["abfahren-elindulni"]);
    const card = await getCard("abfahren-elindulni");
    expect(card).toMatchObject({ sourcePageNumber: 9, data: { translation: { hu: "elindulni" } } });
    expect((card?.data as { examples: object[] }).examples).toMatchObject([
      { de: zwoelfUhr, translation: { hu: "Tizenkét órakor indulunk." } },
    ]);
  });

  test("each card has the page its word is printed on", async ({ page }) => {
    const examples = {
      hören: "Wir hören Musik.",
      "das Lied": "Das Lied ist schön.",
      heißen: "Er hieß Jan.",
    };
    await createPdfSource({
      id: "lesebuch",
      name: "Lesebuch",
      formatType: "FLOWING_TEXT",
      pdf: pdfSaying("hören", ["das Lied", "Er hieß Jan."], "Seite 3"),
    });
    await findNoSpeakers();
    await answerWords(Object.entries(examples).map(([word, example]) => ({ word, examples: [example] })));
    await answerDrafts({
      wordType: { hören: "VERB", "das Lied": "NOUN", heißen: "VERB" },
      gender: { "das Lied": "NEUTER" },
      hungarian: {
        hören: "hallani",
        "das Lied": "dal",
        heißen: "hívni",
        [examples.hören]: "Zenét hallgatunk.",
        [examples["das Lied"]]: "A dal szép.",
        [examples.heißen]: "Jannak hívták.",
      },
      english: {
        hören: "to hear",
        "das Lied": "song",
        heißen: "to be called",
        [examples.hören]: "We are listening to music.",
        [examples["das Lied"]]: "The song is beautiful.",
        [examples.heißen]: "His name was Jan.",
      },
      swissGerman: {
        hören: "ghöre",
        "das Lied": "ds Lied",
        heißen: "heisse",
        [examples.hören]: "Mir lose Musig.",
        [examples["das Lied"]]: "Ds Lied isch schön.",
        [examples.heißen]: "Er het Jan gheisse.",
      },
    });
    await openPage(page, "/sources/lesebuch/pages/1", "Lesebuch");
    await dragAround(page, "hören");
    await expect(selectedArea(page, 1)).toBeVisible();
    await nextPage(page).click();
    await confirmAround(page, "das Lied", "Er hieß Jan.");
    await expect(createButton(page)).toHaveText("Create 3 Cards");

    await goToPage(page, "3");
    await expect(pageText(page, "Seite 3")).toBeVisible();
    await createCards(page, "3 / 3");

    expect(await cardIds("lesebuch")).toEqual(["heien-hivni", "horen-hallani", "lied-dal"]);
    expect((await getCard("horen-hallani"))?.sourcePageNumber).toBe(1);
    expect((await getCard("lied-dal"))?.sourcePageNumber).toBe(2);
    // No text stands for "heißen", so it has the page of the first area.
    expect((await getCard("heien-hivni"))?.sourcePageNumber).toBe(1);
  });

  test("shows the progress of every word", async ({ page }) => {
    await findNewWords(page);
    for (const word of ["aber", "abfahren", "die Abfahrt"]) await holdAnswers(word);

    await createButton(page).click();

    await expect(progressCount(page, "0 / 3")).toBeVisible();
    const marks = progressDialog(page).getByRole("list", { name: "Cards", exact: true }).getByRole("button");
    await expect(marks).toHaveCount(3);
    for (const [index, word] of ["aber", "abfahren", "die Abfahrt"].entries()) {
      await expect(marks.nth(index)).toHaveAccessibleName(word);
    }
    await expect(closeButton(page)).toHaveCount(0);
    await expect(reviewLink(page)).toHaveCount(0);
    // Not even behind the dialog, which hides the page from assistive technology.
    await expect(page.getByRole("button", { name: /^Create/, includeHidden: true })).toHaveCount(0);

    await page.keyboard.press("Escape");

    await expect(progressDialog(page)).toBeVisible();

    await releaseAnswers("aber");
    await releaseAnswers("die Abfahrt");

    await expect(progressCount(page, "2 / 3")).toBeVisible();
    await expect(mark(page, "die Abfahrt")).toHaveAccessibleDescription("Completed. die Abfahrt: Done");
    await expect(mark(page, "abfahren")).toHaveAccessibleDescription("In progress. abfahren: Detecting word type...");

    await mark(page, "abfahren").hover();

    await expect(page.getByText("abfahren: Detecting word type...", { exact: true })).toBeVisible();

    await mark(page, "aber").hover();

    await expect(page.getByText("aber: Done", { exact: true })).toBeVisible();

    await releaseAnswers("abfahren");

    await expect(progressCount(page, "3 / 3")).toBeVisible();
    await expect(closeButton(page)).toBeVisible();
    await expect(completedMessage(page)).toHaveCount(0);
  });

  test("goes on to review the created cards", async ({ page }) => {
    await findNewWords(page);
    await createCards(page, "3 / 3");

    await reviewLink(page).click();

    await expect(progressDialog(page)).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1, name: "Cards In Review", exact: true })).toBeVisible();
    await expect
      .poll(async () =>
        (
          await germanFields(page).evaluateAll((fields) => fields.map((field) => (field as HTMLInputElement).value))
        ).toSorted(),
      )
      .toEqual(["aber", "abfahren", "die Abfahrt"]);
  });

  test("the words link to their new cards", async ({ page }) => {
    await findNewWords(page);
    await createCards(page, "3 / 3");
    const asked = (await aiRequests()).length;

    await closeProgress(page);

    await expectMarked(page, { linked: ["aber", "abfahren", "die Abfahrt"], others: [] });
    await expect(createButton(page)).toHaveCount(0);
    await expect(extractedRegions(page)).toHaveCount(1);
    expect(await aiRequests()).toHaveLength(asked);

    await wordLink(page, "abfahren").click();

    await expect(page).toHaveTitle("Edit Card | Learn language");
    await expect(germanFields(page)).toHaveValue("abfahren");
  });

  test("a card that fails stays a draft", async ({ page }) => {
    // Without an arranged answer, the word type of "aber" is refused.
    const { aber: _, ...otherTypes } = completions.wordType;
    await answerDrafts({ ...completions, wordType: otherTypes });
    await findWordsOfPage9(page, "elindulni, elhagyni");

    await createCards(page, "2 / 3");

    await expect(
      progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
    ).toBeVisible();
    await expect(failures(page)).toHaveText([
      "aber: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
    ]);
    expect((await getCard("abfahren-elindulni"))?.readiness).toBe("IN_REVIEW");
    expect((await getCard("abfahrt-indulas"))?.readiness).toBe("IN_REVIEW");

    await closeProgress(page);

    await expectMarked(page, { linked: ["aber", "abfahren", "die Abfahrt"], others: [] });
    await expect(createButton(page)).toHaveCount(0);

    await expectOnlyDraft(page, "aber-de");
    expect((await getCard("aber-de"))?.data).toEqual({
      word: "aber",
      translation: { hu: "de" },
      examples: [],
      extractionModel: sol,
      translationModel: sol,
    });
  });

  test("leaving keeps the draft", async ({ page }) => {
    const forms = ["fährt ab", "fuhr ab", "ist abgefahren"];
    await findNoSpeakers();
    await answerWords([{ word: "abfahren", forms, examples: [zwoelfUhr] }]);
    await answerDrafts(completions);
    await answerDrafts({ hungarian: { abfahren: "elindulni", [zwoelfUhr]: "Tizenkét órakor indulunk." } });
    await openPage9(page);
    await confirmAround(page, "abfahren");
    await holdAnswers("wordType");
    await createButton(page).click();
    await expect(mark(page, "abfahren")).toHaveAccessibleDescription("In progress. abfahren: Detecting word type...");

    await page.reload();
    await releaseAnswers("wordType");
    // The call goes on without the learner and is logged once it is answered.
    await expect.poll(() => callsFor("CLASSIFICATION")).not.toEqual({});

    await expectOnlyDraft(page, "abfahren-elindulni");
    expect((await getCard("abfahren-elindulni"))?.data).toEqual({
      word: "abfahren",
      forms,
      translation: { hu: "elindulni" },
      examples: [{ de: zwoelfUhr, translation: { hu: "Tizenkét órakor indulunk." } }],
      extractionModel: sol,
      translationModel: sol,
    });
  });

  test("a card of a source outside the group stays as it is", async ({ page }) => {
    await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" });
    await createVocabularyCard({
      id: "abfahren-elindulni",
      sourceId: "goethe-a2",
      word: "abfahren",
      hungarian: "elindulni",
      sourcePageNumber: 8,
    });
    const abfahren = await getCard("abfahren-elindulni");
    await findNewWords(page);

    await createCards(page, "2 / 3");

    await expect(failures(page)).toHaveText([
      "abfahren: Error - Card abfahren-elindulni already exists in source goethe-a2",
    ]);
    expect(await cardIds("goethe-a1")).toEqual(["aber-de", "abfahrt-indulas"]);
    expect(abfahren).toMatchObject({ sourceId: "goethe-a2", sourcePageNumber: 8, readiness: "READY" });
    expect(await getCard("abfahren-elindulni")).toEqual(abfahren);
    // Only when it was found.
    const translated = (await translationRequests()).filter(({ texts }) => texts.includes("abfahren"));
    expect(translated.map(({ language }) => language)).toEqual(["hungarian"]);

    await closeProgress(page);

    await expect(pageText(page, "abfahren")).toHaveAccessibleDescription(noCard);
    await expect(createButton(page)).toHaveText("Create 1 Cards");
  });

  test("a card created in another tab stays as it is", async ({ page }) => {
    await findAber(page);
    await createVocabularyCard({ id: "aber-de", word: "aber", english: "however", readiness: "DRAFT" });
    const aber = await getCard("aber-de");
    const asked = (await aiRequests()).length;

    await createCards(page, "0 / 1");

    await expect(failures(page)).toHaveText(["aber: Error - Card aber-de already exists in source goethe-a1"]);
    expect(await getCard("aber-de")).toEqual(aber);
    expect(await aiRequests()).toHaveLength(asked);

    await closeProgress(page);

    await expectMarked(page, { linked: ["aber"], others: [] });
    await expect(createButton(page)).toHaveCount(0);
  });
});

test("a card holds what was found, with pictures", async ({ page }) => {
  const scenesOf = {
    [zwoelfUhr]: ["A full car at noon", "A coach leaves the square", "Two motorbikes start", "A ferry casts off"],
    [wannZug]: ["A conductor is asked", "Empty tracks", "A boy beside a train", "A counter in a small station"],
  };
  const forms = ["fährt ab", "fuhr ab", "ist abgefahren"];
  await enableFor(gemini, "EXTRACTION", "TRANSLATION", "CLASSIFICATION", "IMAGE_DESCRIPTION");
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 1 },
    { model: `${flare}-medium`, count: 3 },
  ]);
  await findNoSpeakers();
  for (const [sentence, scenes] of Object.entries(scenesOf)) {
    await answerScenes(scenes, sentence);
    for (const scene of scenes) await drawScene(scene, sentence === zwoelfUhr ? yellowPicture : redPicture);
  }
  await answerScenes(["A phone call", "A packed bag", "A waving woman", "A clock"], abfahrtExample);
  for (const model of [sunburst, flare]) await drawPicture(model, yellowPicture);
  await answerWords([
    { word: "abfahren", forms, examples: [zwoelfUhr, wannZug] },
    { word: "die Abfahrt", forms: ["die Abfahrten"], examples: [abfahrtExample] },
  ]);
  await answerDrafts(completions);
  await answerDrafts(exampleTranslations);
  await answerDrafts({ hungarian: { abfahren: "elindulni, elhagyni", "die Abfahrt": "indulás" } });
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, "aber", abfahrtExample);
  await expect(createButton(page)).toHaveText("Create 2 Cards");

  await createCards(page, "2 / 2");

  const abfahren = (await getCard("abfahren-elindulni"))?.data;
  expect(abfahren).toMatchObject({
    word: "abfahren",
    wordType: "VERB",
    forms,
    translation: { hu: "elindulni, elhagyni", en: "to depart, to leave", ch: "abfahra, verlah" },
    examples: [
      {
        de: zwoelfUhr,
        isSelected: true,
        translation: {
          hu: "Tizenkét órakor indulunk.",
          en: "We are departing at twelve o'clock.",
          ch: "Mir fahred am zwöufi ab.",
        },
      },
      {
        de: wannZug,
        translation: { hu: "Mikor indul a vonat?", en: "When does the train leave?", ch: "Wänn fahrt de Zug ab?" },
      },
    ],
  });
  expect(abfahren).not.toHaveProperty("gender");
  expect((abfahren as { examples: { isSelected?: boolean }[] }).examples[1].isSelected ?? false).toBe(false);
  expect((await getCard("abfahrt-indulas"))?.data).toMatchObject({
    word: "die Abfahrt",
    wordType: "NOUN",
    gender: "FEMININE",
    forms: ["die Abfahrten"],
  });
  const sceneQuestions = await sceneRequests();
  const drawn = await drawnScenes();
  for (const [sentence, scenes] of Object.entries(scenesOf)) {
    const about = sceneQuestions.filter(({ material }) => "sentence" in material && material.sentence === sentence);
    expect(about.map(({ prompt }) => prompt)).toEqual([expect.stringContaining("Number of scenes: 4.")]);
    expect(drawn.filter((scene) => scenes.includes(scene)).toSorted()).toEqual(scenes.toSorted());
  }

  await closeProgress(page);
  await wordLink(page, "abfahren").click();

  for (const [number, color] of [
    [1, yellowPicture.color],
    [2, redPicture.color],
  ] as const) {
    const figures = page.getByRole("group", { name: `Example ${number}`, exact: true }).getByRole("figure");
    await expect(figures).toHaveText([
      "GPT Image 2.6 Sunburst",
      "GPT Image 2.6 Flare",
      "GPT Image 2.6 Flare",
      "GPT Image 2.6 Flare",
    ]);
    for (const figure of await figures.all()) expect(await pictureColor(figure.getByRole("img"))).toBe(color);
  }
});

test("a model with the count zero makes no pictures", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION", "CLASSIFICATION", "IMAGE_DESCRIPTION");
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 2 },
    { model: `${flare}-medium`, count: 0 },
  ]);
  await answerScenes(["A full car at noon", "A coach leaves the square"], zwoelfUhr);
  await answerScenes(["A conductor is asked", "Empty tracks"], wannZug);
  for (const model of [sunburst, flare]) await drawPicture(model, yellowPicture);
  await findAbfahren(page, [zwoelfUhr, wannZug], "aber", abfahrtExample);

  await createCards(page, "1 / 1");

  expect((await getCard("abfahren-elindulni"))?.data).toMatchObject({ word: "abfahren" });

  await closeProgress(page);
  await wordLink(page, "abfahren").click();

  for (const number of [1, 2]) {
    await expect(
      page.getByRole("group", { name: `Example ${number}`, exact: true }).getByRole("figure"),
    ).toHaveText(["GPT Image 2.6 Sunburst", "GPT Image 2.6 Sunburst"]);
  }
});

test("the pictures are in the usage log", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION", "CLASSIFICATION", "IMAGE_DESCRIPTION");
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 1 },
    { model: `${flare}-medium`, count: 3 },
  ]);
  await answerScenes(
    ["A full car at noon", "A coach leaves the square", "Two motorbikes start", "A ferry casts off"],
    zwoelfUhr,
  );
  for (const model of [sunburst, flare]) await drawPicture(model, yellowPicture);
  await findAbfahren(page, [zwoelfUhr]);
  await createCards(page, "1 / 1");
  await closeProgress(page);

  await page.goto("/model-usage");

  const usageLogs = page.getByRole("table", { name: "Usage Logs", exact: true });
  const calls = () => tableColumns(usageLogs, ["Type", "Model", "Operation", "Usage"]);
  const picture = { Type: "IMAGE", Operation: "Image Generation", Usage: "1 image(s)" };
  await expect
    .poll(async () =>
      (await calls()).filter(({ Type }) => Type === "IMAGE").toSorted((a, b) => a.Model.localeCompare(b.Model)),
    )
    .toEqual([
      ...Array.from({ length: 3 }, () => ({ ...picture, Model: `${flare}-medium` })),
      { ...picture, Model: `${sunburst}-medium` },
    ]);
  expect((await calls()).filter(({ Operation }) => Operation === "Image Description")).toHaveLength(1);
});

test("names billing as the reason when translating is refused", async ({ page }) => {
  await enableFor(gemini, "EXTRACTION", "CLASSIFICATION");
  await enableFor(sol, "TRANSLATION");
  await findAbfahren(page, []);
  await expect(billingAlertHeadings(page)).toHaveCount(0);
  await refuseWork(sol, billingRefusals.OpenAI.insufficient_quota);

  await createCards(page, "0 / 1");

  await expect(
    progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
  ).toBeVisible();
  await expect(failures(page)).toHaveText([`abfahren: Error - ${billingReason("OpenAI")}`]);

  await closeProgress(page);

  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  const card = await getCard("abfahren-elindulni");
  expect(card?.readiness).toBe("DRAFT");
  expect((card?.data as { translation: object }).translation).toEqual({ hu: "elindulni" });
});

test("a picture refused for billing reasons does not fail its card", async ({ page }) => {
  await enableFor(gemini, "EXTRACTION", "TRANSLATION", "CLASSIFICATION", "IMAGE_DESCRIPTION");
  await setImageCounts([{ model: `${flare}-medium`, count: 1 }]);
  await answerScenes(["A full car at noon"], zwoelfUhr);
  await refuseWork(flare, billingRefusals.OpenAI.insufficient_quota);
  await findAbfahren(page, [zwoelfUhr]);
  await expect(billingAlertHeadings(page)).toHaveCount(0);

  await createCards(page, "1 / 1");

  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  expect(await drawnScenes()).toEqual(["A full car at noon"]);
  const card = await getCard("abfahren-elindulni");
  expect(card?.readiness).toBe("IN_REVIEW");
  const { examples } = card?.data as { examples: object[] };
  expect(examples).toMatchObject([{ de: zwoelfUhr }]);
  expect(examples[0]).not.toHaveProperty("images");

  await closeProgress(page);

  await expect(billingAlert(page, "OpenAI")).toBeVisible();
});

test("asks the models enabled for each task", async ({ page }) => {
  await enableFor(gemini, "EXTRACTION", "TRANSLATION", "CLASSIFICATION");
  await enableModels([{ model: sol, task: "CLASSIFICATION" }]);
  await createGoetheA1();
  await findNewWords(page);

  await createCards(page, "3 / 3");

  // The word type of each word, and the gender of the noun.
  expect(await callsFor("CLASSIFICATION")).toEqual({ [sol]: 4, [gemini]: 4 });
  expect(await callsFor("TRANSLATION")).toEqual({ [gemini]: 9 });
});

test("every model enabled for Translation translates", async ({ page }) => {
  await enableFor(gemini, "EXTRACTION", "TRANSLATION", "CLASSIFICATION");
  await enableModels([{ model: sol, task: "TRANSLATION" }]);
  await createGoetheA1();
  await findNewWords(page);

  await createCards(page, "3 / 3");

  // Three words in three languages.
  expect(await callsFor("TRANSLATION")).toEqual({ [sol]: 9, [gemini]: 9 });
});

test("remembers the model of each task", async ({ page }) => {
  await enableFor(sol, "EXTRACTION");
  await enableFor(gemini, "TRANSLATION");
  await enableFor(grok, "CLASSIFICATION");
  await createGoetheA1();
  await findAber(page);

  await createCards(page, "1 / 1");

  expect((await getCard("aber-de"))?.data).toMatchObject({
    extractionModel: sol,
    translationModel: gemini,
    classificationModel: grok,
  });
});

test("remembers the model that gave the Hungarian translation", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "CLASSIFICATION");
  await enableFor(gemini, "TRANSLATION");
  await enableModels([{ model: sonnet, task: "TRANSLATION" }]);
  await createGoetheA1();
  await findWords("aber");
  await answerDrafts({ wordType: { aber: "CONJUNCTION" } }, sol);
  // Without an arranged answer, the primary model refuses the Hungarian translation.
  await answerDrafts({ english: { aber: "but" }, swissGerman: { aber: "aber" } }, gemini);
  await answerDrafts(
    { hungarian: { aber: "de" }, english: { aber: "however" }, swissGerman: { aber: "jedoch" } },
    sonnet,
  );
  await openPage9(page);
  await confirmAround(page, "aber");
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await createCards(page, "1 / 1");

  expect(await getCard("aber-de")).toMatchObject({
    readiness: "IN_REVIEW",
    data: { translation: { hu: "de", en: "but", ch: "aber" }, translationModel: sonnet },
  });
});
