import type { Page } from "@playwright/test";
import {
  answerDrafts,
  findNoSpeakers,
  holdAnswers,
  refuseWork,
  releaseAnswers,
  translationRequests,
} from "../ai.ts";
import { expectNoOutdatedList, goWithinApp, holdBackCards, tableColumns } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import {
  cardIds,
  createSource,
  createWaitingWords,
  enableModels,
  getCard,
  knownWords,
  rememberedCalls,
  waitingWords,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { billingAlert, billingRefusals } from "../provider-billing.ts";
import {
  allSaved,
  createWordTriageA1,
  decided,
  enableTranslation,
  failures,
  learnButton,
  remaining,
  reviewDraftsLink,
  savingDecisions,
  subheading,
  unsaved,
  wordsPage,
} from "../word-triage.ts";

const denken = { word: "denken", count: 29 };
const sehen = { word: "sehen", count: 12 };
const denkenWithSentence = { ...denken, wordType: "verb", sentences: ["Wir denken an dich."] };
const geschichte = { word: "Geschichte", count: 25, wordType: "noun", article: "die" };

/** Opens the Import Words page of the source "Word Triage A1", at which `words` wait. */
async function openWithWords(page: Page, words: Parameters<typeof createWaitingWords>[1]): Promise<void> {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", words);
  await page.goto(wordsPage("word-triage-a1"));
  await expect(subheading(page, words[0].word)).toBeVisible();
}

const wordsStillWaiting = async () => (await waitingWords("word-triage-a1")).map(({ word }) => word);

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const listedCards = (page: Page) => tableColumns(cardsTable(page), ["ID"]);

test("the next word does not wait for the model", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await holdAnswers("denken");
  await openWithWords(page, [denken, sehen]);

  await learnButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(savingDecisions(page)).toBeVisible();
  await expect.poll(translationRequests).toHaveLength(1);
  expect(await cardIds("word-triage-a1")).toEqual([]);

  // The draft view shows the card as soon as it is there.
  await goWithinApp(page, "/sources/word-triage-a1/cards?readiness=draft");
  await expect(cardsTable(page)).toBeVisible();
  await expect.poll(() => listedCards(page)).toEqual([]);
  await releaseAnswers("denken");

  await expect.poll(() => listedCards(page)).toEqual([{ ID: "denken-gondolkodni" }]);
});

test("the draft view waits for the new card when its list was opened before", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [denken]);
  await page.goto("/sources/word-triage-a1/cards?readiness=draft");
  await expect(cardsTable(page)).toBeVisible();
  await goWithinApp(page, wordsPage("word-triage-a1"));
  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  const answer = await holdBackCards(page);

  await reviewDraftsLink(page).click();

  await expectNoOutdatedList(page);

  answer();

  await expect.poll(() => listedCards(page)).toEqual([{ ID: "denken-gondolkodni" }]);
});

test("a word to learn becomes a draft card", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({
    hungarian: {
      Geschichte: "történet",
      "Die Geschichte ist lang.": "A történet hosszú.",
      "Ich kenne die Geschichte.": "Ismerem a történetet.",
      "Er erzählt eine Geschichte.": "Elmesél egy történetet.",
    },
  });
  await openWithWords(page, [
    {
      ...geschichte,
      sentences: [
        "Die Geschichte ist lang.",
        "Ich kenne die Geschichte.",
        "Er erzählt eine Geschichte.",
        "Das ist Geschichte.",
      ],
    },
  ]);

  const clickedAt = Date.now();
  await learnButton(page).click();

  await expect(allSaved(page)).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual(["geschichte-tortenet"]);
  const card = await getCard("geschichte-tortenet");
  expect(card).toMatchObject({
    sourcePageNumber: 1,
    type: "VOCABULARY",
    readiness: "DRAFT",
    state: "NEW",
    reps: 0,
    lastReview: null,
  });
  expect(Math.abs(card!.due.getTime() - clickedAt)).toBeLessThan(60_000);
  // Nothing else: no other translations, and no word type, gender, forms, chosen example or picture.
  expect(card!.data).toEqual({
    word: "Geschichte",
    translation: { hu: "történet" },
    examples: [
      { de: "Die Geschichte ist lang.", translation: { hu: "A történet hosszú." } },
      { de: "Ich kenne die Geschichte.", translation: { hu: "Ismerem a történetet." } },
      { de: "Er erzählt eine Geschichte.", translation: { hu: "Elmesél egy történetet." } },
    ],
  });
  expect(await knownWords()).toEqual([]);
});

test("a word without sentences becomes a card without examples", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await openWithWords(page, [denken]);

  await learnButton(page).click();

  await expect(allSaved(page)).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await getCard("denken-gondolkodni")).toMatchObject({
    readiness: "DRAFT",
    data: { word: "denken", translation: { hu: "gondolkodni" }, examples: [] },
  });
});

test("only the primary model is asked", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true },
  ]);
  await answerDrafts(
    {
      hungarian: {
        sehen: "látni",
        "Ich kann dich sehen.": "Látlak téged.",
        "Wir sehen den Film.": "Megnézzük a filmet.",
      },
    },
    "gemini-3.1-pro-preview",
  );
  const sentences = ["Ich kann dich sehen.", "Wir sehen den Film."];
  await openWithWords(page, [{ word: "sehen", count: 39, wordType: "verb", sentences }]);

  await learnButton(page).click();

  await expect(allSaved(page)).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual(["sehen-latni"]);
  expect(await getCard("sehen-latni")).toMatchObject({ readiness: "DRAFT" });
  expect(await rememberedCalls()).toEqual([
    { model: "gemini-3.1-pro-preview", type: "CHAT", task: "TRANSLATION" },
  ]);
  expect(await translationRequests()).toMatchObject([{ language: "hungarian", texts: ["sehen", ...sentences] }]);
});

test("a card of another source stays as it is", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni", "Wir denken an dich.": "Rád gondolunk." } });
  await createSource({ id: "menschen-a1", name: "Menschen A1", languageLevel: "A1", groupId: null });
  await createVocabularyCard({
    id: "denken-gondolkodni",
    sourceId: "menschen-a1",
    word: "denken",
    hungarian: "gondolkodni",
  });
  const before = await getCard("denken-gondolkodni");
  await openWithWords(page, [denkenWithSentence]);

  await learnButton(page).click();

  await expect(decided(page, { known: 0, drafts: 1 })).toBeVisible();
  await expect(allSaved(page)).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual([]);
  expect(before).toMatchObject({ sourceId: "menschen-a1", readiness: "READY", data: { examples: [] } });
  expect(await getCard("denken-gondolkodni")).toEqual(before);
  expect(await wordsStillWaiting()).toEqual([]);
});

test("without a model the word keeps waiting", async ({ page }) => {
  await openWithWords(page, [denken, sehen]);

  await learnButton(page).click();

  await expect(subheading(page, "sehen")).toBeVisible();
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(failures(page)).toHaveText(
    /^An error occurred\.\s*No primary chat model configured for Translation$/,
  );

  await page.reload();

  await expect(subheading(page, "denken")).toBeVisible();
  await expect(remaining(page, 2)).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual([]);
});

test("a billing refusal raises the alert", async ({ page }) => {
  await enableTranslation();
  await refuseWork("gpt-5.6-sol", billingRefusals.OpenAI.insufficient_quota);
  await openWithWords(page, [denken]);
  await expect(billingAlert(page, "OpenAI")).toHaveCount(0);

  await learnButton(page).click();

  await expect(unsaved(page, 1)).toBeVisible();
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  expect(await cardIds("word-triage-a1")).toEqual([]);
  expect(await wordsStillWaiting()).toEqual(["denken"]);
});

test("a word needs its translation, a sentence does not", async ({ page }) => {
  await enableTranslation();
  await answerDrafts({
    hungarian: { denken: " ", "Wir denken an dich.": "Rád gondolunk.", Geschichte: "történet" },
  });
  await openWithWords(page, [denkenWithSentence, { ...geschichte, sentences: ["Die Geschichte ist lang."] }]);

  await learnButton(page).click();
  await learnButton(page).click();

  await expect(savingDecisions(page)).toHaveCount(0);
  await expect(unsaved(page, 1)).toBeVisible();
  await expect(failures(page)).toHaveText(/^An error occurred\.\s*The word could not be translated$/);
  expect(await cardIds("word-triage-a1")).toEqual(["geschichte-tortenet"]);
  const card = await getCard("geschichte-tortenet");
  expect(card).toMatchObject({ readiness: "DRAFT" });
  expect(card!.data).toMatchObject({ examples: [{ de: "Die Geschichte ist lang.", translation: {} }] });
  expect(card!.data).not.toHaveProperty("examples.0.translation.hu");
  expect(await wordsStillWaiting()).toEqual(["denken"]);
});

test("a draft of the triage is completed like others", async ({ page }) => {
  await enableModels(
    ["TRANSLATION", "CLASSIFICATION"].map((task) => ({ model: "gpt-5.6-sol", task, primary: true })),
  );
  await findNoSpeakers();
  await answerDrafts({
    wordType: { denken: "VERB" },
    hungarian: { denken: "gondolkodni", "Wir denken an dich.": "Rád gondolunk." },
    english: { denken: "to think", "Wir denken an dich.": "We are thinking of you." },
    swissGerman: { denken: "dänke", "Wir denken an dich.": "Mir dänked a dich." },
  });
  await openWithWords(page, [denkenWithSentence]);

  await learnButton(page).click();
  await expect(allSaved(page)).toBeVisible();
  await reviewDraftsLink(page).click();
  await cardsTable(page).getByRole("checkbox", { name: "Select all 1 cards", exact: true }).click();
  const complete = page.getByRole("button", { name: "Complete draft cards", exact: true });
  await expect(complete).toHaveText("Complete 1 cards");
  await complete.click();

  await expect(
    page
      .getByRole("region", { name: /^Notifications/ })
      .getByRole("listitem")
      .filter({ hasText: "1 card(s) completed" }),
  ).toBeVisible();
  expect(await getCard("denken-gondolkodni")).toMatchObject({
    sourceId: "word-triage-a1",
    readiness: "IN_REVIEW",
    data: {
      word: "denken",
      wordType: "VERB",
      translation: { hu: "gondolkodni", en: "to think", ch: "dänke" },
      examples: [
        {
          de: "Wir denken an dich.",
          translation: { hu: "Rád gondolunk.", en: "We are thinking of you.", ch: "Mir dänked a dich." },
        },
      ],
    },
  });
});
