import type { Page } from "@playwright/test";
import {
  aiRequests,
  answerDrafts,
  answerScenes,
  drawPicture,
  drawScene,
  findNoSpeakers,
  holdAnswers,
  holdPictures,
  refuseWork,
  releaseAnswers,
  releasePictures,
  speakerRequests,
  type TranslationRequest,
  translationRequests,
  useTokens,
} from "../ai.ts";
import {
  expectNoSidewaysScrolling,
  expectNoSidewaysScrollingIn,
  expectWithinScreenWidth,
  pictureColor,
  tableColumns,
} from "../app.ts";
import {
  type CardExample,
  createGrammarCard,
  createPictures,
  createSentenceCard,
  createVocabularyCard,
  yellowPictureId,
} from "../cards.ts";
import {
  createCard,
  createExampleImage,
  createSource,
  deleteCard,
  enableModels,
  getCard,
  imageCallTimes,
  rememberedCalls,
  rememberPictures,
  setImageCounts,
  setImageLimits,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { bluePicture, redPicture, yellowPicture } from "../pictures.ts";
import { restart, whilePaused } from "../pod.ts";
import { billingAlert, billingReason, billingRefusals } from "../provider-billing.ts";

const cardsTable = (page: Page) => page.getByRole("table", { name: "Cards", exact: true });
const progressDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Cards", exact: true });

/** The mark of the card in the progress dialog. */
const mark = (page: Page, id: string) => progressDialog(page).getByRole("button", { name: id, exact: true });

/** The failures the progress dialog lists. */
const failures = (page: Page) => progressDialog(page).getByRole("log").getByRole("listitem");

const notification = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem").filter({ hasText: text });

/** Leads from the progress dialog to the cards waiting in review, once all cards are finished. */
const reviewLink = (page: Page) => progressDialog(page).getByRole("link", { name: "Review cards", exact: true });

/** Closes the progress dialog, which hides the page behind it, once all cards are finished. */
async function closeProgress(page: Page): Promise<void> {
  await progressDialog(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect(progressDialog(page)).toHaveCount(0);
}

const grammatik = { id: "grammatik", name: "Grammatik", languageLevel: "A1", cardTypes: "GRAMMAR" };
const wortschatz = { id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" };
const saetze = { id: "saetze", name: "Sätze", languageLevel: "A1", cardTypes: "SPEECH" };

/** Selects all `count` cards of the open Cards page and completes them. */
async function completeAll(page: Page, count: number): Promise<void> {
  await cardsTable(page).getByRole("checkbox", { name: `Select all ${count} cards`, exact: true }).click();
  await page.getByRole("button", { name: "Complete draft cards", exact: true }).click();
}

/** Imports `cards` as drafts on the JSON page of the source. */
async function importDrafts(page: Page, sourceId: string, cards: object[]): Promise<void> {
  await page.goto(`/sources/${sourceId}/json`);
  await page.getByRole("button", { name: "Import JSON", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import cards from JSON" });
  await dialog.getByRole("textbox", { name: "Cards JSON", exact: true }).fill(JSON.stringify(cards));
  await dialog.getByRole("button", { name: `Import ${cards.length} cards`, exact: true }).click();
  await expect(notification(page, `Imported ${cards.length} cards as drafts`)).toBeVisible();
}

/** Adds the source "Grammatik" with the only card gehen-perfekt, a draft that misses its translation. */
async function createGehenPerfekt(): Promise<void> {
  await createSource(grammatik);
  await createGrammarCard({
    id: "gehen-perfekt",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Ich bin nach Hause gegangen.",
  });
}

/** Opens the draft view of "Grammatik" and completes all its `count` cards. */
async function completeGrammatik(page: Page, count = 1): Promise<void> {
  await page.goto("/sources/grammatik/cards?readiness=draft");
  await completeAll(page, count);
}

/** The Hungarian translation gehen-perfekt has, with its readiness. */
async function gehenPerfekt() {
  const card = await getCard("gehen-perfekt");
  const { examples } = card?.data as { examples: { translation: { hu?: string } }[] };
  return { readiness: card?.readiness, hungarian: examples[0].translation.hu };
}

test("shows no failures when every card is completed", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "DRAFT",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });

  await page.goto("/sources/ckad-prep/cards?readiness=draft");
  await completeAll(page, 1);

  const dialog = progressDialog(page);
  await expect(dialog.getByRole("heading", { name: "Cards", exact: true })).toBeVisible();
  await expect(dialog.getByText("1 / 1", { exact: true })).toBeVisible();
  await expect(mark(page, "ckad-pod")).toHaveAccessibleDescription("Completed. What is a Pod?: Done");
  await expect(dialog.getByRole("button", { name: "Close", exact: true })).toBeVisible();
  await expect(dialog.getByText("Some cards could not be created")).toHaveCount(0);
  expect((await getCard("ckad-pod"))?.readiness).toBe("READY");

  await mark(page, "ckad-pod").hover();

  await expect(page.getByText("What is a Pod?: Done", { exact: true })).toBeVisible();

  await dialog.getByRole("button", { name: "Close", exact: true }).click();

  await expect(dialog).toHaveCount(0);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([]);
});

test("shows the cards in the order of the table", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  // The column "ID" sorts by the due date.
  for (const [id, due] of [
    ["ckad-node", "2026-01-01T10:00:00Z"],
    ["ckad-pod", "2026-01-02T10:00:00Z"],
    ["ckad-service", "2026-01-03T10:00:00Z"],
  ] as const) {
    await createCard({
      id,
      sourceId: "ckad-prep",
      readiness: "DRAFT",
      due: new Date(due),
      frontText: "Q",
      backText: "A",
    });
  }
  await page.goto("/sources/ckad-prep/cards?readiness=draft");
  const sortById = cardsTable(page).getByRole("button", { name: "ID", exact: true });
  await sortById.click();
  await sortById.click();
  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID"]))
    .toEqual([{ ID: "ckad-service" }, { ID: "ckad-pod" }, { ID: "ckad-node" }]);

  await completeAll(page, 3);

  const marks = progressDialog(page).getByRole("list", { name: "Cards", exact: true }).getByRole("button");
  await expect(marks).toHaveCount(3);
  await expect(marks.nth(0)).toHaveAccessibleName("ckad-service");
  await expect(marks.nth(1)).toHaveAccessibleName("ckad-pod");
  await expect(marks.nth(2)).toHaveAccessibleName("ckad-node");
});

test("asks about a complete sentence only for its speaker", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await createSource(saetze);
  await createSentenceCard({
    id: "tag",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });
  await answerDrafts({ speaker: { "Guten Tag!": "UNCLEAR" } }, "gpt-5.6-sol");
  const draft = await getCard("tag");

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 1);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(mark(page, "tag")).toHaveAccessibleDescription("Completed. Guten Tag!: Done");
  expect(await getCard("tag")).toEqual({ ...draft, readiness: "IN_REVIEW" });
  expect((await speakerRequests()).map(({ sentence }) => sentence)).toEqual(["Guten Tag!"]);
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([classifiedBySol]);
});

test("keeps only the first sentence", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await findNoSpeakers();
  await createSource(saetze);
  await createSentenceCard({
    id: "gruesse",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Morgen!",
    hungarian: "Jó reggelt!",
    english: "Good morning!",
    chosen: false,
    furtherSentences: [
      { german: "Guten Abend!", hungarian: "Jó estét!", english: "Good evening!", chosen: true },
    ],
  });

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 1);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect(await getCard("gruesse")).toMatchObject({
    readiness: "IN_REVIEW",
    data: {
      examples: [
        { de: "Guten Morgen!", translation: { hu: "Jó reggelt!", en: "Good morning!" }, isSelected: true },
      ],
    },
  });
});

test("lists cards that cannot be saved or no longer exist", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await findNoSpeakers();
  await createSource(saetze);
  await createSentenceCard({
    id: "tag",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });
  await createSentenceCard({
    id: "abend",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    english: "Good evening!",
  });
  const tag = await getCard("tag");
  await page.goto("/sources/saetze/cards?readiness=draft");
  await expect(cardsTable(page).getByRole("checkbox", { name: "Select all 2 cards", exact: true })).toBeVisible();
  await deleteCard("abend");
  // Holds back tag's request until abend has failed, so only tag finds the
  // database unreachable.
  let letTagGo = () => {};
  const abendFailed = new Promise<void>((resolve) => (letTagGo = resolve));
  await page.route(/\/api\/cards\/complete\?/, async (route) => {
    if (new URL(route.request().url()).searchParams.get("id") === "tag") await abendFailed;
    await route.fallback();
  });

  await completeAll(page, 2);

  await expect(failures(page)).toHaveText(["abend: Error - The card no longer exists"]);

  await whilePaused("db", async () => {
    letTagGo();

    // The server waits 5 seconds for the database before it gives up.
    await expect(mark(page, "tag")).toHaveAccessibleDescription("Failed. tag: Error - Service unavailable", {
      timeout: 15_000,
    });
  });

  await expect(
    progressDialog(page).getByRole("heading", { name: "Some cards could not be created", exact: true }),
  ).toBeVisible();
  await expect(failures(page)).toHaveCount(2);
  await expect(failures(page).filter({ hasText: "tag: Error - Service unavailable" })).toBeVisible();
  await expect(failures(page).filter({ hasText: "abend: Error - The card no longer exists" })).toBeVisible();
  await closeProgress(page);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"])).toEqual([
    { ID: "tag", Readiness: "DRAFT" },
  ]);
  await expect(notification(page, "card(s) completed")).toHaveCount(0);
  expect(await getCard("tag")).toEqual(tag);
});

test("completes drafts of several card types together", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await findNoSpeakers();
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "SIMPLE,SPEECH" });
  await createCard({
    id: "pod",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    due: new Date("2026-01-01T10:00:00Z"),
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await createSentenceCard({
    id: "tag",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    due: new Date("2026-01-02T10:00:00Z"),
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([]);

  await page.goto("/sources/goethe-a1/cards");

  await expect.poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"])).toEqual([
    { ID: "pod", Readiness: "READY" },
    { ID: "tag", Readiness: "IN REVIEW" },
  ]);
});

test("a completed card waits in review and is not studied", async ({ page }) => {
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(grammatik);
  await createGrammarCard({
    id: "gehen-perfekt",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Ich bin nach Hause gegangen.",
    flagged: true,
    state: "NEW",
    due: yesterday,
  });
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazamentem." } }, "gpt-5.6-sol");

  await completeGrammatik(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await closeProgress(page);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([]);

  await page.goto("/sources/grammatik/cards");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness", "State", "Reps"]))
    .toEqual([{ ID: "gehen-perfekt", Readiness: "IN REVIEW", State: "NEW", Reps: "0" }]);
  expect(await getCard("gehen-perfekt")).toMatchObject({ flagged: true, due: yesterday });

  await page.goto("/");

  const tile = page.getByRole("link", { name: "Grammatik", exact: true });
  await expect(tile).toBeVisible();
  await expect(tile.getByRole("listitem")).toHaveCount(0);
});

test("completes imported grammar drafts", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(grammatik);
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazamentem." } }, "gpt-5.6-sol");
  await importDrafts(page, "grammatik", [
    {
      id: "full",
      sentence: "Ich gehe nach Hause.",
      hu: "Saját magyar",
      grammarTopic: "Präsens",
      hint: "Mein Hinweis",
    },
    { id: "partial", sentence: "Ich bin nach Hause gegangen." },
  ]);

  await completeGrammatik(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  const full = await getCard("full");
  expect(full?.readiness).toBe("IN_REVIEW");
  expect(full?.data).toEqual({
    examples: [{ de: "Ich gehe nach Hause.", translation: { hu: "Saját magyar" }, isSelected: true }],
    grammarTopic: "Präsens",
    hint: "Mein Hinweis",
  });
  const partial = await getCard("partial");
  expect(partial?.readiness).toBe("IN_REVIEW");
  expect(partial?.data).toEqual({
    examples: [{ de: "Ich bin nach Hause gegangen.", translation: { hu: "Hazamentem." }, isSelected: true }],
    translationModel: "gpt-5.6-sol",
  });
  expect(await translationRequests()).toMatchObject([
    { language: "hungarian", texts: ["Ich bin nach Hause gegangen."] },
  ]);
});

test("keeps the gaps of a grammar sentence", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(grammatik);
  await createGrammarCard({
    id: "hund-laeuft",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Der Hund [läuft] schnell.",
  });
  // The brackets are the product's marks, so the model is asked without them.
  await answerDrafts({ hungarian: { "Der Hund läuft schnell.": "A kutya gyorsan fut." } }, "gpt-5.6-sol");

  await completeGrammatik(page);

  await expect(mark(page, "hund-laeuft")).toHaveAccessibleDescription("Completed. Der Hund [läuft] schnell.: Done");
  expect(await getCard("hund-laeuft")).toMatchObject({
    readiness: "IN_REVIEW",
    data: { examples: [{ de: "Der Hund [läuft] schnell.", translation: { hu: "A kutya gyorsan fut." } }] },
  });
});

/** Who says the sentence of the card, as stored with it; undefined when no speaker is noted. */
async function notedSpeaker(id: string): Promise<string | undefined> {
  return (await storedExamples(id))[0].speakerGender;
}

test("notes the speakers of grammar sentences", async ({ page }) => {
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "CLASSIFICATION", primary: true }]);
  await createSource(grammatik);
  for (const [id, german, hungarian] of [
    ["hint-0", "Ich bin Mutter.", "Anya vagyok."],
    ["hint-1", "Ich bin Vater.", "Apa vagyok."],
    ["hint-2", "Meine Mutter kommt.", "Jön az anyám."],
  ]) {
    await createGrammarCard({ id, sourceId: "grammatik", readiness: "DRAFT", german, hungarian, speaker: "MALE" });
  }
  await answerDrafts(
    { speaker: { "Ich bin Mutter.": "FEMALE", "Ich bin Vater.": "MALE", "Meine Mutter kommt.": "UNCLEAR" } },
    "gemini-3.1-pro-preview",
  );

  await completeGrammatik(page, 3);

  await expect(notification(page, "3 card(s) completed")).toBeVisible();
  expect(await notedSpeaker("hint-0")).toBe("FEMALE");
  expect(await notedSpeaker("hint-1")).toBe("MALE");
  expect(await notedSpeaker("hint-2")).toBeUndefined();
});

test("notes the speakers of sentence cards", async ({ page }) => {
  await enableModels([{ model: "gpt-6.1-sol", task: "CLASSIFICATION", primary: true }]);
  await createSource(saetze);
  for (const [id, german, hungarian, english] of [
    ["hint-0", "Ich bin Mutter.", "Anya vagyok.", "I am a mother."],
    ["hint-1", "Ich bin Vater.", "Apa vagyok.", "I am a father."],
    ["hint-2", "Meine Mutter kommt.", "Jön az anyám.", "My mother is coming."],
  ]) {
    await createSentenceCard({
      id,
      sourceId: "saetze",
      readiness: "DRAFT",
      german,
      hungarian,
      english,
      speaker: "MALE",
    });
  }
  await answerDrafts(
    { speaker: { "Ich bin Mutter.": "FEMALE", "Ich bin Vater.": "MALE", "Meine Mutter kommt.": "UNCLEAR" } },
    "gpt-6.1-sol",
  );

  await completeSaetze(page, 3);

  await expect(notification(page, "3 card(s) completed")).toBeVisible();
  expect(await notedSpeaker("hint-0")).toBe("FEMALE");
  expect(await notedSpeaker("hint-1")).toBe("MALE");
  expect(await notedSpeaker("hint-2")).toBeUndefined();
});

test("tells the model what tells the speaker", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await createSource(grammatik);
  await createGrammarCard({
    id: "kommen",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Meine Mutter kommt.",
    hungarian: "Jön az anyám.",
  });
  await answerDrafts({ speaker: { "Meine Mutter kommt.": "UNCLEAR" } }, "gpt-5.6-sol");

  await completeGrammatik(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const requests = await speakerRequests();
  expect(requests).toEqual([{ sentence: "Meine Mutter kommt.", prompt: expect.any(String) }]);
  const [{ prompt }] = requests;
  expect(prompt).not.toContain("Jön az anyám.");
  expect(prompt).toMatch(/MALE.*FEMALE.*UNCLEAR/s);
  expect(prompt).toContain("a person the sentence describes");
  expect(prompt).toContain("the grammatical gender of a noun");
  expect(await notedSpeaker("kommen")).toBeUndefined();
});

test("another model tells the speaker", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION" },
    { model: "claude-sonnet-5", task: "CLASSIFICATION" },
    { model: "grok-4.6", task: "CLASSIFICATION", primary: true },
  ]);
  await createSource(grammatik);
  await createGrammarCard({
    id: "mutter",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Ich bin Mutter.",
    hungarian: "Anya vagyok.",
  });
  // Without an arranged answer, grok-4.6 refuses.
  await answerDrafts({ speaker: { "Ich bin Mutter.": "FEMALE" } }, "claude-sonnet-5");
  await answerDrafts({ speaker: { "Ich bin Mutter.": "neutral" } }, "gpt-5.6-sol");

  await completeGrammatik(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("mutter"))?.readiness).toBe("IN_REVIEW");
  expect(await notedSpeaker("mutter")).toBe("FEMALE");
  expect(await speakerRequests()).toHaveLength(3);
});

test("no speaker is noted when the primary model finds none", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "grok-4.6", task: "CLASSIFICATION" },
  ]);
  await createSource(grammatik);
  await createGrammarCard({
    id: "muede",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Ich bin müde.",
    hungarian: "Fáradt vagyok.",
  });
  await answerDrafts({ speaker: { "Ich bin müde.": "UNCLEAR" } }, "gpt-5.6-sol");
  await answerDrafts({ speaker: { "Ich bin müde.": "MALE" } }, "grok-4.6");

  await completeGrammatik(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("muede"))?.readiness).toBe("IN_REVIEW");
  expect(await notedSpeaker("muede")).toBeUndefined();
  expect(await speakerRequests()).toHaveLength(2);
});

test("a sentence fails without a primary model for Classification", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await createSource(grammatik);
  await createGrammarCard({ id: "gehen", sourceId: "grammatik", readiness: "DRAFT", german: "Ich gehe." });
  await answerDrafts({ hungarian: { "Ich gehe.": "Megyek." } }, "gpt-5.6-sol");
  const draft = await getCard("gehen");

  await completeGrammatik(page);

  await expect(failures(page)).toHaveText(["gehen: Error - No primary chat model configured for Classification"]);
  expect(await translationRequests()).toHaveLength(1);
  expect(await getCard("gehen")).toEqual(draft);
});

test("uses the primary model's answer", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "CLASSIFICATION", primary: true },
  ]);
  await findNoSpeakers();
  await createGehenPerfekt();
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazaértem." } }, "gpt-5.6-sol");
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazamentem." } }, "gemini-3.1-pro-preview");
  await holdAnswers("gemini-3.1-pro-preview");

  await completeGrammatik(page);

  await expect
    .poll(rememberedCalls)
    .toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" }]);

  await releaseAnswers("gemini-3.1-pro-preview");

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect(await gehenPerfekt()).toEqual({ readiness: "IN_REVIEW", hungarian: "Hazamentem." });
  expect(await rememberedCalls()).toEqual([
    { model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" },
    { model: "gemini-3.1-pro-preview", type: "CHAT", task: "TRANSLATION" },
    { model: "grok-4.6", type: "CHAT", task: "CLASSIFICATION" },
  ]);
});

test("another model takes over in the order of the Data Models page", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.5", task: "TRANSLATION" },
    { model: "claude-sonnet-5", task: "TRANSLATION" },
    { model: "grok-4.6", task: "TRANSLATION", primary: true },
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
  ]);
  await findNoSpeakers();
  await createGehenPerfekt();
  // Without an arranged answer, grok-4.6 refuses.
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazamentem." } }, "claude-sonnet-5");
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazaértem." } }, "gpt-5.5");
  await holdAnswers("gpt-5.5");

  await completeGrammatik(page);

  await expect
    .poll(rememberedCalls)
    .toEqual([{ model: "claude-sonnet-5", type: "CHAT", task: "TRANSLATION" }]);

  await releaseAnswers("gpt-5.5");

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("1 / 1", { exact: true })).toBeVisible();
  await expect(failures(page)).toHaveCount(0);
  expect(await gehenPerfekt()).toEqual({ readiness: "IN_REVIEW", hungarian: "Hazaértem." });
});

test("a card fails without a primary model for Translation", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  await createGehenPerfekt();
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazamentem." } });
  const draft = await getCard("gehen-perfekt");

  await completeGrammatik(page);

  await expect(failures(page)).toHaveText([
    "gehen-perfekt: Error - No primary chat model configured for Translation",
  ]);
  expect(await getCard("gehen-perfekt")).toEqual(draft);
  expect(await translationRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("a card fails when every model fails", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  await createGehenPerfekt();
  const draft = await getCard("gehen-perfekt");

  // Without an arranged answer, both models refuse.
  await completeGrammatik(page);

  await expect(failures(page)).toHaveText([
    "gehen-perfekt: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
  ]);
  expect(await getCard("gehen-perfekt")).toEqual(draft);
  expect(await translationRequests()).toHaveLength(2);
});

test("names billing as the reason when one of several failed models was refused for it", async ({ page }) => {
  await enableModels([
    { model: "grok-4.6", task: "TRANSLATION", primary: true },
    { model: "claude-sonnet-5", task: "TRANSLATION" },
  ]);
  await createSource(grammatik);
  await createGrammarCard({ id: "gehen", sourceId: "grammatik", readiness: "DRAFT", german: "Ich gehe." });
  await refuseWork("grok-4.6", "no answer");
  await refuseWork("claude-sonnet-5", billingRefusals.Anthropic["low credit balance"]);

  await completeGrammatik(page);

  await expect(failures(page)).toHaveText([`gehen: Error - ${billingReason("Anthropic")}`]);
});

test("many failures fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource(grammatik);
  const ids = Array.from({ length: 60 }, (_, index) => `satz-${String(index + 1).padStart(2, "0")}`);
  for (const id of ids) {
    await createGrammarCard({ id, sourceId: "grammatik", readiness: "DRAFT", german: `Das ist ${id}.` });
  }

  await completeGrammatik(page, 60);

  const dialog = progressDialog(page);
  await expect(failures(page)).toHaveCount(60);
  await expect(dialog.getByText("0 / 60", { exact: true })).toBeVisible();
  const last = failures(page).last();
  await expect(last).not.toBeInViewport();
  await last.scrollIntoViewIfNeeded();
  await expect(last).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScrolling(page);
  await expectNoSidewaysScrollingIn(dialog);
  const close = dialog.getByRole("button", { name: "Close", exact: true });
  await expect(close).toBeInViewport({ ratio: 1 });
  await expect(reviewLink(page)).toBeInViewport({ ratio: 1 });

  await close.click();

  await expect(dialog).toHaveCount(0);
});

test("does not log a refused call", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
    { model: "claude-sonnet-5", task: "CLASSIFICATION", primary: true },
  ]);
  await findNoSpeakers();
  await createSource(grammatik);
  await createGrammarCard({ id: "gehen", sourceId: "grammatik", readiness: "DRAFT", german: "Ich gehe." });
  // Without an arranged answer, gpt-5.6-sol refuses.
  await answerDrafts({ hungarian: { "Ich gehe.": "Megyek." } }, "grok-4.6");

  await completeGrammatik(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect(await rememberedCalls()).toEqual([
    { model: "grok-4.6", type: "CHAT", task: "TRANSLATION" },
    { model: "claude-sonnet-5", type: "CHAT", task: "CLASSIFICATION" },
  ]);
});

test("shows the progress of every card", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(grammatik);
  await createGrammarCard({ id: "eins", sourceId: "grammatik", readiness: "DRAFT", german: "Ich gehe." });
  await createGrammarCard({ id: "zwei", sourceId: "grammatik", readiness: "DRAFT", german: "Du gehst." });
  await createGrammarCard({
    id: "drei",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Er geht.",
    hungarian: "Megy.",
  });
  // Without an arranged answer, "Du gehst." is refused.
  await answerDrafts({ hungarian: { "Ich gehe.": "Megyek." } }, "gpt-5.6-sol");
  await holdAnswers("Ich gehe.");

  await completeGrammatik(page, 3);

  const dialog = progressDialog(page);
  await expect(mark(page, "drei")).toHaveAccessibleDescription("Completed. Er geht.: Done");
  await expect(mark(page, "zwei")).toHaveAccessibleDescription(
    "Failed. zwei: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
  );
  await expect(mark(page, "eins")).toHaveAccessibleDescription(
    "In progress. Ich gehe.: Translating to Hungarian...",
  );
  await expect(dialog.getByText("1 / 3", { exact: true })).toBeVisible();

  await releaseAnswers("Ich gehe.");

  await expect(dialog.getByText("2 / 3", { exact: true })).toBeVisible();
  await expect(mark(page, "eins")).toHaveAccessibleDescription("Completed. Ich gehe.: Done");
});

/** Adds the source "Grammatik" with the only card gehen, a draft whose translation is held back until it is released. */
async function createSlowGehen(): Promise<void> {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(grammatik);
  await createGrammarCard({ id: "gehen", sourceId: "grammatik", readiness: "DRAFT", german: "Ich gehe." });
  await answerDrafts({ hungarian: { "Ich gehe.": "Megyek." } }, "gpt-5.6-sol");
  await holdAnswers("hungarian");
}

test("names the steps of a grammar card", async ({ page }) => {
  await createSlowGehen();
  await holdAnswers("speaker");

  await completeGrammatik(page);
  await mark(page, "gehen").hover();

  await expect(page.getByText("Ich gehe.: Translating to Hungarian...", { exact: true })).toBeVisible();

  await releaseAnswers("hungarian");

  await expect(page.getByText("Ich gehe.: Identifying sentence voices...", { exact: true })).toBeVisible();

  await releaseAnswers("speaker");

  await expect(page.getByText("Ich gehe.: Done", { exact: true })).toBeVisible();
});

test("the dialog cannot be closed until all cards are finished", async ({ page }) => {
  await createSlowGehen();
  await completeGrammatik(page);
  const dialog = progressDialog(page);
  const close = dialog.getByRole("button", { name: "Close", exact: true });
  await expect(mark(page, "gehen")).toHaveAccessibleDescription(/^In progress\./);

  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);

  await expect(dialog).toBeVisible();
  await expect(close).toHaveCount(0);
  await expect(reviewLink(page)).toHaveCount(0);

  await releaseAnswers("hungarian");

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(reviewLink(page)).toBeVisible();
  await expect(close).toBeVisible();
  await expect(dialog).toBeVisible();

  await close.click();

  await expect(dialog).toHaveCount(0);
  await expect.poll(() => tableColumns(cardsTable(page), ["ID"])).toEqual([]);
  await expect(page.getByRole("button", { name: /^(Delete|Complete)/ })).toHaveCount(0);
});

test("a card stays a draft when the page is reloaded meanwhile", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await createGehenPerfekt();
  await answerDrafts({ hungarian: { "Ich bin nach Hause gegangen.": "Hazamentem." } }, "gpt-5.6-sol");
  await holdAnswers("gpt-5.6-sol");
  const draft = await getCard("gehen-perfekt");
  await completeGrammatik(page);
  await expect.poll(translationRequests).toHaveLength(1);

  await page.reload();
  await releaseAnswers("gpt-5.6-sol");
  // The call goes on without the learner and is logged once it is answered.
  await expect.poll(rememberedCalls).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" }]);
  await page.goto("/sources/grammatik/cards?readiness=draft");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([{ ID: "gehen-perfekt", Readiness: "DRAFT" }]);
  expect(await getCard("gehen-perfekt")).toEqual(draft);
});

test("completes imported sentence drafts", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(saetze);
  await answerDrafts({ english: { "Guten Abend!": "Good evening!" } }, "gpt-5.6-sol");
  await importDrafts(page, "saetze", [
    { id: "full", sentence: "Guten Tag!", hu: "Saját magyar", en: "My English", ch: "Mis Schwiizerdütsch" },
    { id: "partial", sentence: "Guten Abend!", hu: "Másik saját magyar", ch: "Guete Abig!" },
  ]);

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  const full = await getCard("full");
  expect(full?.readiness).toBe("IN_REVIEW");
  expect(full?.data).toEqual({
    examples: [
      {
        de: "Guten Tag!",
        translation: { hu: "Saját magyar", en: "My English", ch: "Mis Schwiizerdütsch" },
        isSelected: true,
      },
    ],
  });
  const partial = await getCard("partial");
  expect(partial?.readiness).toBe("IN_REVIEW");
  expect(partial?.data).toEqual({
    examples: [
      {
        de: "Guten Abend!",
        translation: { hu: "Másik saját magyar", en: "Good evening!", ch: "Guete Abig!" },
        isSelected: true,
      },
    ],
    translationModel: "gpt-5.6-sol",
  });
  expect(await translationRequests()).toMatchObject([{ language: "english", texts: ["Guten Abend!"] }]);
});

test("translates a sentence into Hungarian and English", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(saetze);
  await createSentenceCard({ id: "danke", sourceId: "saetze", readiness: "DRAFT", german: "Vielen Dank!" });
  await answerDrafts(
    { hungarian: { "Vielen Dank!": "Nagyon köszönöm!" }, english: { "Vielen Dank!": "Thank you very much!" } },
    "gpt-5.6-sol",
  );
  await holdAnswers("hungarian");
  await holdAnswers("english");

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 1);

  await expect(mark(page, "danke")).toHaveAccessibleDescription(
    "In progress. Vielen Dank!: Translating to Hungarian...",
  );

  await releaseAnswers("hungarian");

  await expect(mark(page, "danke")).toHaveAccessibleDescription(
    "In progress. Vielen Dank!: Translating to English...",
  );

  await releaseAnswers("english");

  await expect(mark(page, "danke")).toHaveAccessibleDescription("Completed. Vielen Dank!: Done");
  const danke = await getCard("danke");
  expect(danke?.readiness).toBe("IN_REVIEW");
  expect(danke?.data).toEqual({
    examples: [
      {
        de: "Vielen Dank!",
        translation: { hu: "Nagyon köszönöm!", en: "Thank you very much!" },
        isSelected: true,
      },
    ],
    translationModel: "gpt-5.6-sol",
  });
});

test("a partly answered card stays unchanged and can be completed again", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(saetze);
  await createSentenceCard({ id: "danke", sourceId: "saetze", readiness: "DRAFT", german: "Vielen Dank!" });
  await createSentenceCard({ id: "tag", sourceId: "saetze", readiness: "DRAFT", german: "Guten Tag!" });
  // Without an arranged answer, the English translation of "Vielen Dank!" is refused.
  await answerDrafts(
    {
      hungarian: { "Guten Tag!": "Jó napot!", "Vielen Dank!": "Nagyon köszönöm!" },
      english: { "Guten Tag!": "Good day!" },
    },
    "gpt-5.6-sol",
  );
  const draft = await getCard("danke");

  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(failures(page)).toHaveText([
    "danke: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
  ]);
  // Three for tag, and the Hungarian translation of danke, which had arrived before the English one was refused.
  expect(await rememberedCalls()).toHaveLength(4);
  expect((await getCard("tag"))?.readiness).toBe("IN_REVIEW");
  expect(await getCard("danke")).toEqual(draft);

  await answerDrafts({ english: { "Vielen Dank!": "Thank you very much!" } }, "gpt-5.6-sol");
  await closeProgress(page);
  await completeAll(page, 1);

  await expect(mark(page, "danke")).toHaveAccessibleDescription("Completed. Vielen Dank!: Done");
  expect(await getCard("danke")).toMatchObject({
    readiness: "IN_REVIEW",
    data: { examples: [{ translation: { hu: "Nagyon köszönöm!", en: "Thank you very much!" } }] },
  });
});

/** Makes "gpt-5.6-sol" the only enabled and primary model of Classification and of Translation. */
function enableOnlySol(): Promise<void> {
  return enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
  ]);
}

/** Opens the draft view of "Wortschatz" and completes all its `count` cards. */
async function completeWortschatz(page: Page, count = 1): Promise<void> {
  await page.goto("/sources/wortschatz/cards?readiness=draft");
  await completeAll(page, count);
}

/** Adds the source "Wortschatz" with the only card haus, a draft for "Haus" without translations and examples. */
async function createHaus(): Promise<void> {
  await createSource(wortschatz);
  await createVocabularyCard({ id: "haus", sourceId: "wortschatz", readiness: "DRAFT", word: "Haus" });
}

/** What a model answers that knows everything about "Haus". */
const hausAnswers = {
  wordType: { Haus: "NOUN" },
  gender: { Haus: "NEUTER" },
  hungarian: { Haus: "ház" },
  swissGerman: { Haus: "Huus" },
  english: { Haus: "house" },
};

/** The translations asked for by language: a word's languages are asked at the same time, so in no fixed order. */
async function translationsByLanguage(): Promise<TranslationRequest[]> {
  return (await translationRequests()).toSorted((a, b) => a.language.localeCompare(b.language));
}

test("keeps a word's forms and a grammar card's pictures", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await findNoSpeakers();
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY,GRAMMAR" });
  await createPictures();
  await createVocabularyCard({
    id: "fahren",
    readiness: "DRAFT",
    word: "fahren",
    hungarian: "menni",
    english: "to go",
    swissGerman: "fahre",
    forms: ["fährt", "fuhr", "gefahren"],
  });
  await createGrammarCard({
    id: "hund-laeuft",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    german: "Der Hund [läuft] schnell.",
    hungarian: "A kutya gyorsan fut.",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });
  await answerDrafts({ wordType: { fahren: "VERB" } }, "gpt-5.6-sol");

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  const fahren = await getCard("fahren");
  expect(fahren?.readiness).toBe("IN_REVIEW");
  expect(fahren?.data).toEqual({
    word: "fahren",
    wordType: "VERB",
    forms: ["fährt", "fuhr", "gefahren"],
    translation: { hu: "menni", en: "to go", ch: "fahre" },
    examples: [],
    classificationModel: "gpt-5.6-sol",
  });
  const hundLaeuft = await getCard("hund-laeuft");
  expect(hundLaeuft?.readiness).toBe("IN_REVIEW");
  expect(hundLaeuft?.data).toEqual({
    examples: [
      {
        de: "Der Hund [läuft] schnell.",
        translation: { hu: "A kutya gyorsan fut." },
        isSelected: true,
        images: [{ id: yellowPictureId, isFavorite: true }],
      },
    ],
  });
});

test("a word that is no noun has no gender", async ({ page }) => {
  await enableOnlySol();
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "abfahren",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "abfahren",
    wordType: "NOUN",
    gender: "FEMININE",
    hungarian: "elindulni",
    english: "to leave",
    swissGerman: "abfahra",
  });
  await answerDrafts({ wordType: { abfahren: "VERB" } }, "gpt-5.6-sol");

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("abfahren"))?.data).toEqual({
    word: "abfahren",
    wordType: "VERB",
    translation: { hu: "elindulni", en: "to leave", ch: "abfahra" },
    examples: [],
    classificationModel: "gpt-5.6-sol",
  });
  // The answered call for the word type is the only one that was made.
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "CLASSIFICATION" }]);
});

test("a noun keeps its article", async ({ page }) => {
  await enableOnlySol();
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "haus",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "das Haus",
    hungarian: "ház",
    english: "house",
    swissGerman: "Huus",
  });
  await answerDrafts({ wordType: { "das Haus": "NOUN" }, gender: { "das Haus": "NEUTER" } }, "gpt-5.6-sol");
  await holdAnswers("wordType");
  await holdAnswers("gender");

  await completeWortschatz(page);

  await expect(mark(page, "haus")).toHaveAccessibleDescription("In progress. das Haus: Detecting word type...");

  await releaseAnswers("wordType");

  await expect(mark(page, "haus")).toHaveAccessibleDescription("In progress. das Haus: Detecting gender...");

  await releaseAnswers("gender");

  await expect(mark(page, "haus")).toHaveAccessibleDescription("Completed. das Haus: Done");
  expect(await getCard("haus")).toMatchObject({
    readiness: "IN_REVIEW",
    data: { word: "das Haus", wordType: "NOUN", gender: "NEUTER" },
  });
});

test("chooses the first example and drops empty ones", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "abfahren",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "abfahren",
    hungarian: "elindulni",
    english: "to leave",
    swissGerman: "abfahra",
    examples: [
      { german: "", hungarian: "Üres.", english: "Empty.", swissGerman: "Läär." },
      {
        german: "Wir fahren um zwölf Uhr ab.",
        hungarian: "Tizenkettőkor indulunk.",
        english: "We leave at twelve.",
        swissGerman: "Mir fahred am zwölfi ab.",
      },
      {
        german: "Wann fährt der Zug ab?",
        hungarian: "Mikor indul a vonat?",
        english: "When does the train leave?",
        swissGerman: "Wenn fahrt de Zug ab?",
        chosen: true,
      },
    ],
  });
  await answerDrafts({ wordType: { abfahren: "VERB" } }, "gpt-5.6-sol");

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const { examples } = (await getCard("abfahren"))?.data as { examples: object[] };
  expect(examples).toEqual([
    {
      de: "Wir fahren um zwölf Uhr ab.",
      translation: {
        hu: "Tizenkettőkor indulunk.",
        en: "We leave at twelve.",
        ch: "Mir fahred am zwölfi ab.",
      },
      isSelected: true,
    },
    {
      de: "Wann fährt der Zug ab?",
      translation: { hu: "Mikor indul a vonat?", en: "When does the train leave?", ch: "Wenn fahrt de Zug ab?" },
      isSelected: false,
    },
  ]);
});

test("a word fails without a primary model for Classification", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "haus",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "Haus",
    hungarian: "ház",
    english: "house",
    swissGerman: "Huus",
  });
  const draft = await getCard("haus");

  await completeWortschatz(page);

  await expect(failures(page)).toHaveText(["haus: Error - No primary chat model configured for Classification"]);
  expect(await getCard("haus")).toEqual(draft);
  expect(await aiRequests()).toEqual([]);
});

test("names billing as the reason when the only model is refused", async ({ page }) => {
  await enableModels([
    { model: "gemini-3.1-pro-preview", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
  ]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "billing-draft", readiness: "DRAFT", word: "abfahren" });
  await answerDrafts({ wordType: { abfahren: "VERB" } }, "gemini-3.1-pro-preview");
  await refuseWork("gpt-5.6-sol", billingRefusals.OpenAI.insufficient_quota);
  const draft = await getCard("billing-draft");

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 1);

  await expect(failures(page)).toHaveText([`billing-draft: Error - ${billingReason("OpenAI")}`]);
  expect(await getCard("billing-draft")).toEqual(draft);

  await closeProgress(page);

  await expect(billingAlert(page, "OpenAI")).toBeVisible();
});

test("names billing when another language failed for an ordinary reason", async ({ page }) => {
  await enableOnlySol();
  await createHaus();
  // Without an arranged answer, the Hungarian translation, which is the first one asked for, fails as well.
  await answerDrafts({ ...hausAnswers, hungarian: {} }, "gpt-5.6-sol");
  await refuseWork("english", billingRefusals.OpenAI.insufficient_quota);

  await completeWortschatz(page);

  await expect(failures(page)).toHaveText([`haus: Error - ${billingReason("OpenAI")}`]);
});

test("cards without a usable German text fail without asking a model", async ({ page }) => {
  await enableOnlySol();
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY,SPEECH" });
  await createVocabularyCard({ id: "ohne-wort", readiness: "DRAFT" });
  await createSentenceCard({ id: "ohne-satz", sourceId: "goethe-a1", readiness: "DRAFT", german: "   " });
  await createSentenceCard({ id: "zu-lang", sourceId: "goethe-a1", readiness: "DRAFT", german: "ä".repeat(1_001) });
  const ids = ["ohne-wort", "ohne-satz", "zu-lang"];
  const drafts = await Promise.all(ids.map(getCard));

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 3);

  await expect(failures(page)).toHaveCount(3);
  for (const failure of [
    "ohne-wort: Error - The card has no German word",
    "ohne-satz: Error - The card has no German sentence",
    "zu-lang: Error - The sentence is longer than 1,000 characters",
  ]) {
    await expect(progressDialog(page).getByText(failure, { exact: true })).toBeVisible();
  }
  expect(await Promise.all(ids.map(getCard))).toEqual(drafts);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("completes imported vocabulary drafts", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(wortschatz);
  await answerDrafts(
    {
      wordType: { Haus: "NOUN", Baum: "NOUN" },
      gender: { Haus: "NEUTER", Baum: "MASCULINE" },
      hungarian: { Baum: "fa", "Der Baum ist groß.": "A fa nagy." },
      swissGerman: { Baum: "Baum", "Der Baum ist groß.": "De Baum isch gross." },
      english: { Baum: "tree", "Der Baum ist groß.": "The tree is big." },
    },
    "gpt-5.6-sol",
  );
  await importDrafts(page, "wortschatz", [
    { id: "full", word: "Haus", hu: "Saját magyar", en: "My English", ch: "Mis Schwiizerdütsch" },
    { id: "partial", word: "Baum", hu: "Másik saját magyar", example: "Der Baum ist groß." },
  ]);

  await completeWortschatz(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  const full = await getCard("full");
  expect(full?.readiness).toBe("IN_REVIEW");
  expect(full?.data).toEqual({
    word: "Haus",
    wordType: "NOUN",
    gender: "NEUTER",
    translation: { hu: "Saját magyar", en: "My English", ch: "Mis Schwiizerdütsch" },
    examples: [],
    classificationModel: "gpt-5.6-sol",
  });
  const partial = await getCard("partial");
  expect(partial?.readiness).toBe("IN_REVIEW");
  expect(partial?.data).toEqual({
    word: "Baum",
    wordType: "NOUN",
    gender: "MASCULINE",
    translation: { hu: "Másik saját magyar", en: "tree", ch: "Baum" },
    examples: [
      {
        de: "Der Baum ist groß.",
        translation: { hu: "A fa nagy.", en: "The tree is big.", ch: "De Baum isch gross." },
        isSelected: true,
      },
    ],
    classificationModel: "gpt-5.6-sol",
    translationModel: "gpt-5.6-sol",
  });
  // Nothing about "Haus", and "Baum" itself is not asked for in Hungarian.
  expect(await translationsByLanguage()).toMatchObject([
    { language: "english", texts: ["Baum", "Der Baum ist groß."] },
    { language: "hungarian", texts: ["Der Baum ist groß."] },
    { language: "swissGerman", texts: ["Baum", "Der Baum ist groß."] },
  ]);
});

test("asks only for the translations a word and its examples miss", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "lernen",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "lernen",
    hungarian: "tanulni",
    english: "to learn",
    swissGerman: "   ",
    examples: [
      {
        german: "Ich lerne Deutsch.",
        hungarian: "Németül tanulok.",
        english: "I study German.",
        swissGerman: "Ich lerne Düütsch.",
      },
      { german: "Wir lernen zusammen.", hungarian: "Együtt tanulunk.", swissGerman: "Mir lerned zäme." },
    ],
  });
  await answerDrafts(
    {
      wordType: { lernen: "VERB" },
      swissGerman: { lernen: "lärne" },
      english: { lernen: "to study", "Wir lernen zusammen.": "We learn together." },
    },
    "gpt-5.6-sol",
  );

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect(await getCard("lernen")).toMatchObject({
    readiness: "IN_REVIEW",
    data: {
      translation: { hu: "tanulni", en: "to learn", ch: "lärne" },
      examples: [
        {
          de: "Ich lerne Deutsch.",
          translation: { hu: "Németül tanulok.", en: "I study German.", ch: "Ich lerne Düütsch." },
        },
        {
          de: "Wir lernen zusammen.",
          translation: { hu: "Együtt tanulunk.", en: "We learn together.", ch: "Mir lerned zäme." },
        },
      ],
    },
  });
  // The English request holds the word, whose translation is there, only to tell what the example is about.
  expect(await translationsByLanguage()).toEqual([
    { language: "english", texts: ["Wir lernen zusammen."], prompt: expect.stringContaining('"lernen"') },
    { language: "swissGerman", texts: ["lernen"], prompt: expect.stringContaining('"Wir lernen zusammen."') },
  ]);
});

test("tells the models what a translation is for", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "kommen",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "kommen",
    examples: [{ german: "Der Wind kommt aus Osten." }],
  });
  await answerDrafts(
    {
      wordType: { kommen: "VERB" },
      hungarian: { kommen: "jönni", "Der Wind kommt aus Osten.": "A szél keletről jön." },
      swissGerman: { kommen: "cho", "Der Wind kommt aus Osten.": "De Wind chunt us em Oschte." },
      english: { kommen: "to come", "Der Wind kommt aus Osten.": "The wind comes from the east." },
    },
    "gpt-5.6-sol",
  );

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const requests = await translationsByLanguage();
  expect(requests.map(({ language }) => language)).toEqual(["english", "hungarian", "swissGerman"]);
  for (const { prompt } of requests) {
    expect(prompt).toContain('"kommen"');
    expect(prompt).toContain('"Der Wind kommt aus Osten."');
  }
  const [, hungarian, swissGerman] = requests;
  expect(hungarian.prompt).toContain("The learner sees the Hungarian and recalls the German");
  expect(hungarian.prompt).toContain("as close to the German wording as possible");
  expect(swissGerman.prompt).toContain("authentic dialect");
  expect(await getCard("kommen")).toMatchObject({
    data: { translation: { hu: "jönni" }, examples: [{ translation: { hu: "A szél keletről jön." } }] },
  });
});

test("asks each task's own models", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION" },
    { model: "gemini-3.1-pro-preview", task: "CLASSIFICATION", primary: true },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true },
  ]);
  await createHaus();
  await answerDrafts(hausAnswers);

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const calls = (await rememberedCalls()).map(({ model, task }) => `${task} by ${model}`);
  expect(calls.toSorted()).toEqual([
    "CLASSIFICATION by gemini-3.1-pro-preview",
    "CLASSIFICATION by gemini-3.1-pro-preview",
    "CLASSIFICATION by gpt-5.6-sol",
    "CLASSIFICATION by gpt-5.6-sol",
    "TRANSLATION by gemini-3.1-pro-preview",
    "TRANSLATION by gemini-3.1-pro-preview",
    "TRANSLATION by gemini-3.1-pro-preview",
  ]);
});

test("a word without a primary model for Translation fails before any model is asked", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await createHaus();
  await answerDrafts(hausAnswers);
  const draft = await getCard("haus");

  await completeWortschatz(page);

  await expect(failures(page)).toHaveText(["haus: Error - No primary chat model configured for Translation"]);
  expect(await getCard("haus")).toEqual(draft);
  expect(await aiRequests()).toEqual([]);
});

test("passes over unusable answers", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "grok-4.6", task: "CLASSIFICATION" },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "baum",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "Baum",
    examples: [{ german: "Der Baum ist groß." }],
  });
  // No translation is arranged for the example, so the answers lack it.
  await answerDrafts(
    {
      wordType: { Baum: "plant" },
      gender: { Baum: "none" },
      speaker: { "Der Baum ist groß.": "neutral" },
      hungarian: { Baum: "élőfa" },
      swissGerman: { Baum: "Bäumli" },
      english: { Baum: "beam" },
    },
    "gpt-5.6-sol",
  );
  await answerDrafts(
    {
      wordType: { Baum: "NOUN" },
      gender: { Baum: "MASCULINE" },
      speaker: { "Der Baum ist groß.": "UNCLEAR" },
      hungarian: { Baum: "fa", "Der Baum ist groß.": "A fa nagy." },
      swissGerman: { Baum: "Baum", "Der Baum ist groß.": "De Baum isch gross." },
      english: { Baum: "tree", "Der Baum ist groß.": "The tree is big." },
    },
    "grok-4.6",
  );

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const baum = await getCard("baum");
  expect(baum?.readiness).toBe("IN_REVIEW");
  expect(baum?.data).toEqual({
    word: "Baum",
    wordType: "NOUN",
    gender: "MASCULINE",
    translation: { hu: "fa", ch: "Baum", en: "tree" },
    examples: [
      {
        de: "Der Baum ist groß.",
        translation: { hu: "A fa nagy.", ch: "De Baum isch gross.", en: "The tree is big." },
        isSelected: true,
      },
    ],
    classificationModel: "grok-4.6",
    translationModel: "grok-4.6",
  });
});

test("names the steps of a vocabulary card", async ({ page }) => {
  await enableOnlySol();
  await createHaus();
  await answerDrafts(hausAnswers, "gpt-5.6-sol");
  const languages = ["hungarian", "swissGerman", "english"];
  for (const name of ["wordType", "gender", ...languages]) await holdAnswers(name);

  await completeWortschatz(page);
  await mark(page, "haus").hover();

  await expect(page.getByText("Haus: Detecting word type...", { exact: true })).toBeVisible();

  await releaseAnswers("wordType");

  await expect(page.getByText("Haus: Detecting gender...", { exact: true })).toBeVisible();

  await releaseAnswers("gender");

  await expect(page.getByText("Haus: Translating to multiple languages...", { exact: true })).toBeVisible();
  // None is answered yet, so all languages are asked at the same time.
  await expect.poll(translationRequests).toHaveLength(3);

  for (const language of languages) await releaseAnswers(language);

  await expect(page.getByText("Haus: Done", { exact: true })).toBeVisible();
});

test("logs the calls that complete a noun", async ({ page }) => {
  await enableOnlySol();
  await createHaus();
  await answerDrafts(hausAnswers, "gpt-5.6-sol");
  await useTokens({ chat: { input: 100, answer: 30, thinking: 20 } });

  await completeWortschatz(page);
  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await page.goto("/model-usage");

  const call = { Type: "CHAT", Model: "gpt-5.6-sol", Usage: "100 / 50 tokens", "Per $1": "500" };
  const translation = { ...call, Operation: "Translation" };
  const classification = { ...call, Operation: "Classification" };
  const usageLogs = page.getByRole("table", { name: "Usage Logs", exact: true });
  // Newest first.
  await expect
    .poll(() => tableColumns(usageLogs, ["Type", "Model", "Operation", "Usage", "Per $1"]))
    .toEqual([translation, translation, translation, classification, classification]);
});

test("remembers the models that answered", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION", primary: true },
    { model: "claude-sonnet-5", task: "TRANSLATION" },
  ]);
  await createSource(wortschatz);
  await createVocabularyCard({ id: "laufen", sourceId: "wortschatz", readiness: "DRAFT", word: "laufen" });
  await answerDrafts({ wordType: { laufen: "VERB" } }, "gpt-5.6-sol");
  // Without an arranged answer, grok-4.6 refuses the Hungarian translation.
  await answerDrafts({ swissGerman: { laufen: "laufe" }, english: { laufen: "to run" } }, "grok-4.6");
  await answerDrafts(
    { hungarian: { laufen: "futni" }, swissGerman: { laufen: "renne" }, english: { laufen: "to walk" } },
    "claude-sonnet-5",
  );

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect(await getCard("laufen")).toMatchObject({
    readiness: "IN_REVIEW",
    data: {
      wordType: "VERB",
      translation: { hu: "futni", ch: "laufe", en: "to run" },
      translationModel: "claude-sonnet-5",
      classificationModel: "gpt-5.6-sol",
    },
  });
});

/** The image models by the provider's names for them. */
const sunburst = "gpt-image-2.6-sunburst";
const flare = "gpt-image-2.6-flare";

const bluePictureId = "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f";

/** The AI calls that complete a sentence that only misses its pictures, as remembered. */
const classifiedBySol = { model: "gpt-5.6-sol", type: "CHAT", task: "CLASSIFICATION" };
const describedBySol = { model: "gpt-5.6-sol", type: "CHAT", task: "IMAGE_DESCRIPTION" };
const drawnBy = (model: string) => ({ model: `${model}-medium`, type: "IMAGE", task: "IMAGE_GENERATION" });

/** A picture as a completed card stores it, by the image model's name as the learner sees it. */
const newPicture = (model: string) => ({ id: expect.any(String), isFavorite: false, model });

/** What completing a card that only misses its pictures asks chat models for. */
const pictureTasks = ["CLASSIFICATION", "IMAGE_DESCRIPTION"];

/** Makes "gpt-5.6-sol" the only enabled and primary model of these tasks. */
function enableSolFor(tasks: string[]): Promise<void> {
  return enableModels(tasks.map((task) => ({ model: "gpt-5.6-sol", task, primary: true })));
}

/** Sets the image count 1 for each of the image models and makes "gpt-5.6-sol" the only model of these tasks. */
async function enableOnePictureBy(models: string[], tasks = pictureTasks): Promise<void> {
  await setImageCounts(models.map((model) => ({ model: `${model}-medium`, count: 1 })));
  await enableSolFor(tasks);
}

/**
 * Adds the source "Sätze" with the only card tag, a draft for "Guten Tag!" that misses no translation. No model finds
 * a clear speaker in any sentence.
 */
async function createTag(card: Pick<Parameters<typeof createSentenceCard>[0], "pictures"> = {}): Promise<void> {
  await findNoSpeakers();
  await createSource(saetze);
  await createSentenceCard({
    id: "tag",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
    ...card,
  });
}

/** Adds the source "Sätze" with the cards tag and abend, drafts for "Guten Tag!" and "Guten Abend!" that miss no translation. */
async function createTagAndAbend(): Promise<void> {
  await createTag();
  await createSentenceCard({
    id: "abend",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    english: "Good evening!",
  });
}

/** Opens the draft view of "Sätze" and completes all its `count` cards. */
async function completeSaetze(page: Page, count = 1): Promise<void> {
  await page.goto("/sources/saetze/cards?readiness=draft");
  await completeAll(page, count);
}

/** The examples of the card as stored. */
async function storedExamples(id: string) {
  const card = await getCard(id);
  return (card?.data as { examples: { de: string; speakerGender?: string; images?: object[] }[] }).examples;
}

test("illustrates only the sentence that stays", async ({ page }) => {
  await enableOnePictureBy([flare]);
  await findNoSpeakers();
  await answerScenes(["Two neighbours greet each other at sunrise"]);
  await drawPicture(flare, yellowPicture);
  await createSource(saetze);
  await createSentenceCard({
    id: "gruesse",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Morgen!",
    hungarian: "Jó reggelt!",
    english: "Good morning!",
    furtherSentences: [{ german: "Guten Abend!", hungarian: "Jó estét!", english: "Good evening!" }],
  });

  await completeSaetze(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("gruesse"))?.readiness).toBe("IN_REVIEW");
  expect(await storedExamples("gruesse")).toEqual([
    {
      de: "Guten Morgen!",
      translation: { hu: "Jó reggelt!", en: "Good morning!" },
      isSelected: true,
      images: [newPicture("GPT Image 2.6 Flare")],
    },
  ]);
  expect(await rememberedCalls()).toEqual([classifiedBySol, describedBySol, drawnBy(flare)]);
  const [, question, drawing] = await aiRequests();
  expect(question.body.input).toContain("Guten Morgen!");
  expect(question.body.input).toContain("Number of scenes: 1.");
  expect(drawing.body.prompt).toContain("Two neighbours greet each other at sunrise");
});

test("a new picture replaces the earlier favourite", async ({ page }) => {
  await enableOnePictureBy([flare]);
  await answerScenes(["A shopkeeper greets a customer"]);
  await drawPicture(flare, redPicture);
  await createExampleImage({ id: bluePictureId, png: bluePicture.png });
  await createTag({ pictures: [{ id: bluePictureId, favourite: true }] });

  await completeSaetze(page);
  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await page.goto("/sources/saetze/cards/tag");

  const picture = page.getByRole("main").getByRole("img", { name: "Guten Tag!", exact: true });
  await expect(picture).toHaveCount(1);
  expect(await pictureColor(picture)).toBe(redPicture.color);
  await expect(page.getByRole("button", { name: "Toggle favorite", exact: true })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
});

test("makes no pictures without an enabled image model", async ({ page }) => {
  await enableOnePictureBy([]);
  await answerScenes(["A shopkeeper greets a customer"]);
  await createTag();

  await completeSaetze(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("tag"))?.readiness).toBe("IN_REVIEW");
  expect((await storedExamples("tag"))[0]).not.toHaveProperty("images");
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([classifiedBySol]);
});

test("makes no pictures for grammar and simple cards", async ({ page }) => {
  await enableOnePictureBy([flare]);
  await findNoSpeakers();
  await answerScenes(["A dog races across a meadow"]);
  await drawPicture(flare, yellowPicture);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "GRAMMAR,SIMPLE" });
  await createGrammarCard({
    id: "hund-laeuft",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    german: "Der Hund [läuft] schnell.",
    hungarian: "A kutya gyorsan fut.",
  });
  await createCard({
    id: "pod",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  const [grammar, simple] = [await getCard("hund-laeuft"), await getCard("pod")];

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(notification(page, "2 card(s) completed")).toBeVisible();
  expect(await getCard("hund-laeuft")).toEqual({ ...grammar, readiness: "IN_REVIEW" });
  expect(await getCard("pod")).toEqual({ ...simple, readiness: "READY" });
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "CLASSIFICATION" }]);
});

test("leaves out the picture of a model that fails", async ({ page }) => {
  await enableOnePictureBy([sunburst, flare]);
  await answerScenes(["A shopkeeper greets a customer", "Two hikers meet on a mountain path"]);
  // Without an arranged picture, GPT Image 2.6 Sunburst fails.
  await drawPicture(flare, redPicture);
  await createTag();

  await completeSaetze(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("1 / 1", { exact: true })).toBeVisible();
  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  await expect(notification(page, "An error occurred.")).toHaveCount(0);
  expect((await getCard("tag"))?.readiness).toBe("IN_REVIEW");
  expect((await storedExamples("tag"))[0].images).toEqual([newPicture("GPT Image 2.6 Flare")]);
  const drawings = (await aiRequests()).filter(({ path }) => path === "/openai/v1/images/generations");
  expect(drawings.map(({ body }) => body.model).toSorted()).toEqual([flare, sunburst]);
});

test("completes without pictures when Image Description has no primary model", async ({ page }) => {
  await setImageCounts([{ model: `${flare}-medium`, count: 1 }]);
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION" },
  ]);
  await answerScenes(["A shopkeeper greets a customer"]);
  await drawPicture(flare, redPicture);
  await createTag();

  await completeSaetze(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  expect((await getCard("tag"))?.readiness).toBe("IN_REVIEW");
  expect((await storedExamples("tag"))[0]).not.toHaveProperty("images");
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([classifiedBySol]);
});

test("leaves out the pictures beyond the daily limit", async ({ page }) => {
  await setImageCounts([{ model: `${flare}-medium`, count: 3 }]);
  await enableSolFor(pictureTasks);
  await setImageLimits({ daily: 5 });
  await rememberPictures(3);
  await answerScenes([
    "A shopkeeper greets a customer",
    "Two hikers meet on a mountain path",
    "A teacher waves to her class",
  ]);
  await drawPicture(flare, redPicture);
  await createTag();

  await completeSaetze(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  await expect(notification(page, "An error occurred.")).toHaveCount(0);
  expect((await getCard("tag"))?.readiness).toBe("IN_REVIEW");
  const byFlare = newPicture("GPT Image 2.6 Flare");
  expect((await storedExamples("tag"))[0].images).toEqual([byFlare, byFlare]);
  expect(await imageCallTimes()).toHaveLength(5);
});

test("asks for no scene once the daily limit is reached", async ({ page }) => {
  await enableOnePictureBy([flare]);
  await setImageLimits({ daily: 2 });
  await rememberPictures(2);
  await answerScenes(["A shopkeeper greets a customer"]);
  await drawPicture(flare, redPicture);
  await createTag();

  await completeSaetze(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  expect((await getCard("tag"))?.readiness).toBe("IN_REVIEW");
  expect((await storedExamples("tag"))[0]).not.toHaveProperty("images");
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([drawnBy(flare), drawnBy(flare), classifiedBySol]);
});

/** Adds the source "Sätze" with the only card danke, a draft for "Vielen Dank!" with a blue picture. */
async function createDankeWithPicture(hungarian?: string): Promise<void> {
  await createSource(saetze);
  await createExampleImage({ id: bluePictureId, png: bluePicture.png });
  await createSentenceCard({
    id: "danke",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Vielen Dank!",
    hungarian,
    pictures: [{ id: bluePictureId, favourite: false }],
  });
}

test("a card that fails gets no pictures and keeps its own", async ({ page }) => {
  await enableOnePictureBy([flare], ["TRANSLATION", "IMAGE_DESCRIPTION"]);
  await drawPicture(flare, redPicture);
  await createDankeWithPicture();
  const draft = await getCard("danke");

  // Without an arranged answer, gpt-5.6-sol refuses.
  await completeSaetze(page);

  await expect(failures(page)).toHaveText([
    "danke: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
  ]);
  expect(await getCard("danke")).toEqual(draft);
  // Only translations were asked for.
  expect(await aiRequests()).toHaveLength((await translationRequests()).length);
  expect(await rememberedCalls()).toEqual([]);
});

test("a card keeps its picture when the page is reloaded while new ones are made", async ({ page }) => {
  await enableOnePictureBy([flare], ["TRANSLATION", ...pictureTasks]);
  await answerDrafts({ english: { "Vielen Dank!": "Thank you very much!" } }, "gpt-5.6-sol");
  await findNoSpeakers();
  await answerScenes(["A child hugs her grandmother for a gift"]);
  await drawPicture(flare, redPicture);
  await holdPictures(flare);
  await createDankeWithPicture("Nagyon köszönöm!");
  const draft = await getCard("danke");
  await completeSaetze(page);
  await expect
    .poll(async () => (await aiRequests()).map(({ path }) => path))
    .toContain("/openai/v1/images/generations");

  await page.reload();
  await releasePictures(flare);
  // The call goes on without the learner and is logged once it is answered.
  await expect
    .poll(rememberedCalls)
    .toEqual([
      { model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" },
      classifiedBySol,
      describedBySol,
      drawnBy(flare),
    ]);
  await page.goto("/sources/saetze/cards?readiness=draft");

  await expect
    .poll(() => tableColumns(cardsTable(page), ["ID", "Readiness"]))
    .toEqual([{ ID: "danke", Readiness: "DRAFT" }]);
  expect(await getCard("danke")).toEqual(draft);
});

test("names the step while pictures are made", async ({ page }) => {
  await enableOnePictureBy([flare], ["TRANSLATION", ...pictureTasks]);
  await answerDrafts({ english: { "Vielen Dank!": "Thank you very much!" } }, "gpt-5.6-sol");
  await findNoSpeakers();
  await answerScenes(["A child hugs her grandmother for a gift"]);
  await drawPicture(flare, redPicture);
  await holdAnswers("english");
  await holdAnswers("speaker");
  await holdPictures(flare);
  await createSource(saetze);
  await createSentenceCard({
    id: "danke",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Vielen Dank!",
    hungarian: "Nagyon köszönöm!",
  });

  await completeSaetze(page);
  await mark(page, "danke").hover();

  await expect(page.getByText("Vielen Dank!: Translating to English...", { exact: true })).toBeVisible();

  await releaseAnswers("english");

  await expect(page.getByText("Vielen Dank!: Identifying sentence voices...", { exact: true })).toBeVisible();

  await releaseAnswers("speaker");

  await expect(page.getByText("Vielen Dank!: Generating images...", { exact: true })).toBeVisible();
  await expect(mark(page, "danke")).toHaveAccessibleDescription("In progress. Vielen Dank!: Generating images...");

  await releasePictures(flare);

  await expect(page.getByText("Vielen Dank!: Done", { exact: true })).toBeVisible();
});

test("logs the calls that illustrate a sentence", async ({ page }) => {
  await enableOnePictureBy([sunburst, flare]);
  await answerScenes(["A shopkeeper greets a customer", "Two hikers meet on a mountain path"]);
  await drawPicture(sunburst, yellowPicture);
  await drawPicture(flare, redPicture);
  await createTag();

  await completeSaetze(page);
  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await page.goto("/model-usage");

  const drawing = { Type: "IMAGE", Operation: "Image Generation", Usage: "1 image(s)" };
  const usageLogs = page.getByRole("table", { name: "Usage Logs", exact: true });
  // Newest first. Both pictures are drawn at the same time, so they are logged in any order.
  await expect
    .poll(async () =>
      (await tableColumns(usageLogs, ["Type", "Model", "Operation", "Usage"])).toSorted((a, b) =>
        a.Model.localeCompare(b.Model),
      ),
    )
    .toEqual([
      { Type: "CHAT", Model: "gpt-5.6-sol", Operation: "Image Description", Usage: "150 / 50 tokens" },
      { Type: "CHAT", Model: "gpt-5.6-sol", Operation: "Classification", Usage: "150 / 50 tokens" },
      { ...drawing, Model: "gpt-image-2.6-flare-medium" },
      { ...drawing, Model: "gpt-image-2.6-sunburst-medium" },
    ]);
});

/** The scenes that image models were asked to draw so far, in the order they were asked. */
async function drawnScenes(): Promise<string[]> {
  const requests = await aiRequests();
  return requests
    .filter(({ path }) => path === "/openai/v1/images/generations")
    .map(({ body }) => String(body.prompt).split("Scene: ")[1]);
}

/** The part of the progress dialog about the calls to image models. */
const imageCalls = (page: Page) => progressDialog(page).getByRole("region", { name: "Image API", exact: true });

test("counts the running image calls of all cards", async ({ page }) => {
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 1 },
    { model: `${flare}-medium`, count: 2 },
  ]);
  await enableSolFor(pictureTasks);
  await answerScenes([
    "A shopkeeper greets a customer",
    "Two hikers meet on a mountain path",
    "A teacher waves to her class",
  ]);
  await drawPicture(sunburst, yellowPicture);
  await drawPicture(flare, redPicture);
  await holdPictures(sunburst);
  await holdPictures(flare);
  await createTagAndAbend();

  await completeSaetze(page, 2);

  const dialog = progressDialog(page);
  const calls = imageCalls(page);
  const heading = calls.getByRole("heading", { name: "Image API", exact: true });
  await expect(heading).toBeVisible();
  await expect(calls.getByText("6 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 waiting", { exact: true })).toBeVisible();
  await expect(dialog.getByText("0 / 2", { exact: true })).toBeVisible();

  await page.setViewportSize({ width: 390, height: 844 });

  await expectWithinScreenWidth(page, [
    heading,
    calls.getByText("6 active", { exact: true }),
    calls.getByText("0 waiting", { exact: true }),
  ]);
  await expectNoSidewaysScrolling(page);

  await releasePictures(flare);

  await expect(calls.getByText("2 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 waiting", { exact: true })).toBeVisible();
  await expect(dialog.getByText("0 / 2", { exact: true })).toBeVisible();

  await releasePictures(sunburst);

  await expect(dialog.getByText("2 / 2", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 waiting", { exact: true })).toBeVisible();
});

test("counts the pictures that wait for others", async ({ page }) => {
  await setImageCounts([{ model: `${flare}-medium`, count: 3 }]);
  await enableSolFor(pictureTasks);
  await setImageLimits({ perMinute: 0, maxConcurrent: 2 });
  const tagScenes = ["A shopkeeper greets a customer", "Two hikers meet on a path", "A teacher waves to her class"];
  const abendScenes = ["A waiter lights a candle", "Neighbours chat at dusk", "A porter opens a hotel door"];
  await answerScenes(tagScenes, "Guten Tag!");
  await answerScenes(abendScenes, "Guten Abend!");
  await drawPicture(flare, redPicture);
  // Each on its own, so that one of those being made can be ready before the other.
  const scenes = [...tagScenes, ...abendScenes];
  for (const scene of scenes) await holdPictures(scene);
  await createTagAndAbend();

  await completeSaetze(page, 2);

  const calls = imageCalls(page);
  await expect(calls.getByText("2 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("4 waiting", { exact: true })).toBeVisible();
  await expect.poll(drawnScenes).toHaveLength(2);

  const [first] = await drawnScenes();
  await releasePictures(first);

  await expect(calls.getByText("3 waiting", { exact: true })).toBeVisible();
  await expect(calls.getByText("2 active", { exact: true })).toBeVisible();
  await expect.poll(drawnScenes).toHaveLength(3);

  for (const scene of scenes) await releasePictures(scene);

  await expect(progressDialog(page).getByText("2 / 2", { exact: true })).toBeVisible({ timeout: 15_000 });
  await expect(calls.getByText("0 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 waiting", { exact: true })).toBeVisible();
  const byFlare = newPicture("GPT Image 2.6 Flare");
  for (const id of ["tag", "abend"]) {
    expect((await storedExamples(id))[0].images).toEqual([byFlare, byFlare, byFlare]);
  }
});

test("a picture waits for the next minute", async ({ page }) => {
  test.setTimeout(150_000);
  // Pictures of the tests before count for a minute.
  await restart("server");
  await enableOnePictureBy([flare]);
  await setImageLimits({ perMinute: 1 });
  await answerScenes(["A shopkeeper greets a customer"]);
  await drawPicture(flare, redPicture);
  await createTagAndAbend();

  await completeSaetze(page, 2);

  const dialog = progressDialog(page);
  const calls = imageCalls(page);
  await expect(dialog.getByText("1 / 2", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("1 waiting", { exact: true })).toBeVisible();
  expect(await drawnScenes()).toHaveLength(1);

  await expect(dialog.getByText("2 / 2", { exact: true })).toBeVisible({ timeout: 75_000 });

  await expect(calls.getByText("0 active", { exact: true })).toBeVisible();
  await expect(calls.getByText("0 waiting", { exact: true })).toBeVisible();
  await expect(failures(page)).toHaveCount(0);
  for (const id of ["tag", "abend"]) {
    expect((await storedExamples(id))[0].images).toEqual([newPicture("GPT Image 2.6 Flare")]);
  }
  const [first, second] = await imageCallTimes();
  expect(second.getTime() - first.getTime()).toBeGreaterThanOrEqual(60_000);
});

test("leaving gives up the pictures of drafts that wait", async ({ page }) => {
  test.setTimeout(180_000);
  // Pictures of the tests before count for a minute.
  await restart("server");
  await setImageCounts([{ model: `${flare}-medium`, count: 2 }]);
  await enableSolFor(pictureTasks);
  await setImageLimits({ perMinute: 1 });
  await answerScenes(["A shopkeeper greets a customer", "Two hikers meet on a mountain path"]);
  await drawPicture(flare, redPicture);
  await createTag();
  const draft = await getCard("tag");

  await completeSaetze(page);
  await expect(imageCalls(page).getByText("1 waiting", { exact: true })).toBeVisible();
  await expect(imageCalls(page).getByText("0 active", { exact: true })).toBeVisible();
  await page.reload();
  // A fixed time, because nothing may happen in it: the limit allows the second picture after one minute.
  await page.waitForTimeout(120_000);

  expect(await getCard("tag")).toEqual(draft);
  expect(await drawnScenes()).toHaveLength(1);
  expect((await rememberedCalls()).filter(({ task }) => task === "IMAGE_GENERATION")).toEqual([drawnBy(flare)]);
});

test("shows no image calls when no pictures are made", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await findNoSpeakers();
  await createSource(grammatik);
  await createGrammarCard({
    id: "gehen",
    sourceId: "grammatik",
    readiness: "DRAFT",
    german: "Ich gehe.",
    hungarian: "Megyek.",
  });

  await completeGrammatik(page);

  await expect(progressDialog(page).getByText("1 / 1", { exact: true })).toBeVisible();
  await expect(imageCalls(page).getByText("0 active", { exact: true })).toBeVisible();
  await expect(imageCalls(page).getByText("0 waiting", { exact: true })).toBeVisible();
});

const zwoelfUhr = "Wir fahren um zwölf Uhr ab.";
const wannZug = "Wann fährt der Zug ab?";

/** Four different scenes for each of the examples of abfahren. */
const zwoelfUhrScenes = [
  "A family loads suitcases into a car at noon",
  "A coach leaves the village square under the midday sun",
  "Two friends start their motorbikes in front of a church",
  "A ferry casts off from the pier at midday",
];
const wannZugScenes = [
  "A traveller asks a conductor on the platform",
  "A woman with a backpack looks along the empty tracks",
  "A boy tugs at his father's sleeve beside a waiting train",
  "A man leans over the counter of a small station",
];

/**
 * Adds the source "Wortschatz" with the only card abfahren, a draft with two examples that misses only its word
 * type, which "gpt-5.6-sol" knows. No model finds a clear speaker in any sentence.
 */
async function createAbfahren(): Promise<void> {
  await findNoSpeakers();
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "abfahren",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "abfahren",
    hungarian: "elindulni",
    english: "to leave",
    swissGerman: "abfahre",
    examples: [
      {
        german: zwoelfUhr,
        hungarian: "Tizenkettőkor indulunk.",
        english: "We leave at twelve.",
        swissGerman: "Mir fahred am zwölfi ab.",
      },
      {
        german: wannZug,
        hungarian: "Mikor indul a vonat?",
        english: "When does the train leave?",
        swissGerman: "Wenn fahrt de Zug ab?",
      },
    ],
  });
  await answerDrafts({ wordType: { abfahren: "VERB" } }, "gpt-5.6-sol");
}

test("illustrates every example of a word with every enabled model", async ({ page }) => {
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 1 },
    { model: `${flare}-medium`, count: 3 },
  ]);
  await enableSolFor(pictureTasks);
  await answerScenes(zwoelfUhrScenes, zwoelfUhr);
  await answerScenes(wannZugScenes, wannZug);
  for (const scene of zwoelfUhrScenes) await drawScene(scene, yellowPicture);
  for (const scene of wannZugScenes) await drawScene(scene, redPicture);
  await holdPictures(sunburst);
  await holdPictures(flare);
  await createAbfahren();

  await completeWortschatz(page);

  // None is ready yet, so the pictures of both examples are drawn at the same time.
  await expect(imageCalls(page).getByText("8 active", { exact: true })).toBeVisible();
  await expect(mark(page, "abfahren")).toHaveAccessibleDescription("In progress. abfahren: Generating images...");

  await releasePictures(sunburst);
  await releasePictures(flare);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("abfahren"))?.readiness).toBe("IN_REVIEW");

  await page.goto("/sources/wortschatz/cards/abfahren");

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
  const favourites = page.getByRole("button", { name: "Toggle favorite", exact: true });
  await expect(favourites).toHaveCount(8);
  for (const favourite of await favourites.all()) await expect(favourite).toHaveAttribute("aria-pressed", "false");
});

test("models with the count zero make no pictures", async ({ page }) => {
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 2 },
    { model: `${flare}-medium`, count: 0 },
  ]);
  await enableSolFor(pictureTasks);
  await answerScenes(zwoelfUhrScenes.slice(0, 2));
  await drawPicture(sunburst, yellowPicture);
  await drawPicture(flare, redPicture);
  await createAbfahren();

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const bySunburst = newPicture("GPT Image 2.6 Sunburst");
  expect(await storedExamples("abfahren")).toMatchObject([
    { de: zwoelfUhr, images: [bySunburst, bySunburst] },
    { de: wannZug, images: [bySunburst, bySunburst] },
  ]);
});

test("the primary model describes own scenes for each example", async ({ page }) => {
  await setImageCounts([
    { model: `${sunburst}-medium`, count: 1 },
    { model: `${flare}-medium`, count: 3 },
  ]);
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true },
    { model: "grok-4.6", task: "IMAGE_DESCRIPTION" },
  ]);
  await answerScenes(zwoelfUhrScenes, zwoelfUhr);
  await answerScenes(wannZugScenes, wannZug);
  await drawPicture(sunburst, yellowPicture);
  await drawPicture(flare, redPicture);
  await createAbfahren();

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  const requests = await aiRequests();
  const questions = requests.filter(({ path }) => path !== "/openai/v1/images/generations");
  // First come the word type and both speakers. The examples are asked about at the same time, so in no fixed order.
  expect(questions.map(({ path, body }) => `${path} ${body.model}`)).toEqual(
    Array.from({ length: 5 }, () => "/openai/v1/responses gpt-5.6-sol"),
  );
  const sceneQuestions = questions.slice(3).map(({ body }) => String(body.input));
  for (const sentence of [zwoelfUhr, wannZug]) {
    const about = sceneQuestions.filter((question) => question.includes(sentence));
    expect(about).toEqual([expect.stringContaining("Number of scenes: 4.")]);
  }
  expect((await drawnScenes()).toSorted()).toEqual([...zwoelfUhrScenes, ...wannZugScenes].toSorted());
});

test("an example without usable scenes gets no pictures", async ({ page }) => {
  await setImageCounts([{ model: `${flare}-medium`, count: 2 }]);
  await enableSolFor(pictureTasks);
  await answerScenes(zwoelfUhrScenes.slice(0, 1), zwoelfUhr);
  await answerScenes(wannZugScenes.slice(0, 2), wannZug);
  await drawPicture(flare, redPicture);
  await createAbfahren();

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  expect((await getCard("abfahren"))?.readiness).toBe("IN_REVIEW");
  const [first, second] = await storedExamples("abfahren");
  expect(first.de).toBe(zwoelfUhr);
  expect(first).not.toHaveProperty("images");
  const byFlare = newPicture("GPT Image 2.6 Flare");
  expect(second).toMatchObject({ de: wannZug, images: [byFlare, byFlare] });
});

/**
 * Adds the source "Wortschatz" with the only card sein, a draft with these examples that misses only its word type,
 * which "gpt-5.6-sol" knows.
 */
async function createSein(examples: CardExample[]): Promise<void> {
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "sein",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "sein",
    hungarian: "lenni",
    english: "to be",
    swissGerman: "sii",
    examples,
  });
  await answerDrafts({ wordType: { sein: "VERB" } }, "gpt-5.6-sol");
}

const vater = {
  german: "Ich bin Vater.",
  hungarian: "Apa vagyok.",
  english: "I am a father.",
  swissGerman: "Ich bi Vater.",
};
const muede = {
  german: "Ich bin müde.",
  hungarian: "Fáradt vagyok.",
  english: "I am tired.",
  swissGerman: "Ich bi müed.",
};
const mutter = {
  german: "Ich bin Mutter.",
  hungarian: "Anya vagyok.",
  english: "I am a mother.",
  swissGerman: "Ich bi Mueter.",
};

test("notes the speaker of every example of a word", async ({ page }) => {
  await enableSolFor(["CLASSIFICATION"]);
  await createSein([vater, muede, mutter]);
  await answerDrafts(
    { speaker: { "Ich bin Vater.": "MALE", "Ich bin müde.": "UNCLEAR", "Ich bin Mutter.": "FEMALE" } },
    "gpt-5.6-sol",
  );
  await holdAnswers("speaker");

  await completeWortschatz(page);

  await expect(mark(page, "sein")).toHaveAccessibleDescription("In progress. sein: Identifying sentence voices...");
  // None is answered yet, so all examples are asked about at the same time.
  await expect.poll(speakerRequests).toHaveLength(3);

  await releaseAnswers("speaker");

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("sein"))?.readiness).toBe("IN_REVIEW");
  expect((await storedExamples("sein")).map(({ de, speakerGender }) => [de, speakerGender])).toEqual([
    ["Ich bin Vater.", "MALE"],
    ["Ich bin müde.", undefined],
    ["Ich bin Mutter.", "FEMALE"],
  ]);
  expect(await rememberedCalls()).toEqual([classifiedBySol, classifiedBySol, classifiedBySol, classifiedBySol]);
});

test("a word fails when the speaker of one example cannot be determined", async ({ page }) => {
  await enableOnePictureBy([flare]);
  for (const { german } of [vater, mutter]) await answerScenes(["A parent waves from a doorway"], german);
  await drawPicture(flare, redPicture);
  await createSein([{ ...vater, speaker: "FEMALE" }, mutter]);
  // Without an arranged answer, the speaker of "Ich bin Mutter." is refused.
  await answerDrafts({ speaker: { "Ich bin Vater.": "MALE" } }, "gpt-5.6-sol");
  const draft = await getCard("sein");

  await completeWortschatz(page);

  await expect(failures(page)).toHaveText([
    "sein: Error - Primary model gpt-5.6-sol failed and no other models succeeded",
  ]);
  expect(await getCard("sein")).toEqual(draft);
  expect(await notedSpeaker("sein")).toBe("FEMALE");
  // The word type and both speakers, but no scene and no picture.
  expect(await aiRequests()).toHaveLength(3);
  expect(await rememberedCalls()).toEqual([classifiedBySol, classifiedBySol]);
});

test("names billing when the speaker of another example failed for an ordinary reason", async ({ page }) => {
  await enableSolFor(["CLASSIFICATION"]);
  await createSein([vater, mutter]);
  // Without an arranged answer, the speaker of "Ich bin Vater.", the first one asked for, fails as well.
  await refuseWork("Ich bin Mutter.", billingRefusals.OpenAI.insufficient_quota);

  await completeWortschatz(page);

  await expect(failures(page)).toHaveText([`sein: Error - ${billingReason("OpenAI")}`]);
});

test("long sentences fail also when they have their translations", async ({ page }) => {
  await enableOnlySol();
  await findNoSpeakers();
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY,GRAMMAR" });
  const tooLong = "ä".repeat(1_001);
  await createVocabularyCard({
    id: "haus",
    readiness: "DRAFT",
    word: "Haus",
    hungarian: "ház",
    english: "house",
    swissGerman: "Huus",
    examples: [{ german: tooLong, hungarian: "Hosszú.", english: "Long.", swissGerman: "Lang." }],
  });
  await createGrammarCard({
    id: "lang",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    german: tooLong,
    hungarian: "Hosszú.",
  });
  await answerDrafts({ wordType: { Haus: "NOUN" }, gender: { Haus: "NEUTER" } }, "gpt-5.6-sol");
  const ids = ["haus", "lang"];
  const drafts = await Promise.all(ids.map(getCard));

  await page.goto("/sources/goethe-a1/cards?readiness=draft");
  await completeAll(page, 2);

  await expect(failures(page)).toHaveCount(2);
  for (const id of ids) {
    const failure = `${id}: Error - The sentence is longer than 1,000 characters`;
    await expect(progressDialog(page).getByText(failure, { exact: true })).toBeVisible();
  }
  expect(await Promise.all(ids.map(getCard))).toEqual(drafts);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("asks for no scene for a word without examples", async ({ page }) => {
  await enableOnePictureBy([flare]);
  await answerScenes(["A woman runs along the beach"]);
  await drawPicture(flare, redPicture);
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "laufen",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "laufen",
    hungarian: "futni",
    english: "to run",
    swissGerman: "laufe",
  });
  await answerDrafts({ wordType: { laufen: "VERB" } }, "gpt-5.6-sol");

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("laufen"))?.readiness).toBe("IN_REVIEW");
  expect(await aiRequests()).toHaveLength(1);
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "CLASSIFICATION" }]);
});

test("goes on to review the completed cards", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await createSource(wortschatz);
  await createVocabularyCard({
    id: "laufen",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "laufen",
    hungarian: "futni",
    english: "to run",
    swissGerman: "laufe",
  });
  await answerDrafts({ wordType: { laufen: "VERB" } }, "gpt-5.6-sol");

  await completeWortschatz(page);

  await expect(reviewLink(page)).toBeVisible();
  await expect(progressDialog(page).getByRole("button", { name: "Close", exact: true })).toBeVisible();

  await reviewLink(page).click();

  await expect(progressDialog(page)).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Cards In Review", exact: true })).toBeVisible();
  await expect(page.getByRole("textbox", { name: "German translation", exact: true })).toHaveValue("laufen");
});

test("earlier pictures go also when none are made", async ({ page }) => {
  await enableOnePictureBy([], ["CLASSIFICATION"]);
  await findNoSpeakers();
  await createSource(wortschatz);
  await createPictures();
  await createVocabularyCard({
    id: "fahren",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "fahren",
    hungarian: "menni",
    english: "to go",
    swissGerman: "fahre",
    examples: [
      {
        german: "Wir fahren.",
        hungarian: "Megyünk.",
        english: "We are going.",
        swissGerman: "Mir fahred.",
        pictures: [{ id: yellowPictureId, favourite: true }],
      },
    ],
  });
  await answerDrafts({ wordType: { fahren: "VERB" } }, "gpt-5.6-sol");

  await completeWortschatz(page);

  await expect(notification(page, "1 card(s) completed")).toBeVisible();
  expect((await getCard("fahren"))?.readiness).toBe("IN_REVIEW");
  expect(await storedExamples("fahren")).toEqual([
    {
      de: "Wir fahren.",
      translation: { hu: "Megyünk.", en: "We are going.", ch: "Mir fahred." },
      isSelected: true,
    },
  ]);
});
