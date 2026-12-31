import type { Locator, Page } from "@playwright/test";
import {
  aiRequests,
  answerSpeech,
  failVoices,
  holdSpeech,
  offerVoices,
  refuseSpeech,
  refuseWork,
  releaseSpeech,
} from "../ai.ts";
import {
  chooseOption,
  edges,
  expectNoSidewaysScrolling,
  expectNoSidewaysScrollingIn,
  expectReadableTogether,
  goWithinApp,
  selectWords,
  tableColumns,
} from "../app.ts";
import { expectHeard, listen, playableSeconds } from "../audio.ts";
import {
  audioDialog,
  closeButton,
  closeDialog,
  createBothVoices,
  createReviewed,
  expectSuccess,
  failures,
  generateAudio,
  generateButton,
  germanVoice,
  mark,
  notification,
  notifications,
  readiness,
  reviewAddress,
} from "../audio-making.ts";
import {
  createGrammarCard,
  createPictures,
  createSentenceCard,
  createVocabularyCard,
  yellowPictureId,
} from "../cards.ts";
import {
  audioCallTimes,
  cardAudio,
  createCard,
  createCardAudio,
  createSource,
  createVoices,
  deleteCard,
  getCard,
  rememberAudioCalls,
  rememberCalls,
  rememberedCalls,
  rememberedFrontAudio,
  rememberedUsage,
  rememberedVoices,
  setAudioLimits,
  setFrontAudio,
  storedLimits,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";
import { billingAlert, billingAlertHeadings, billingReason, billingRefusals } from "../provider-billing.ts";
import { accountVoices, geminiModel, kore, labelVoice, multilingualVoice, puck, testVoiceDe, testVoiceHu } from "../voices.ts";

/** Every card's mark in the dialog. */
const marks = (page: Page) =>
  audioDialog(page).getByRole("list", { name: "Audio", exact: true }).getByRole("button");
/** How many of the cards are completed, such as "1 / 2". */
const finished = (page: Page, text: string) => audioDialog(page).getByText(text, { exact: true });
/** How many texts are being read and how many wait for their turn. */
const audioCalls = (page: Page) => audioDialog(page).getByRole("region", { name: "Audio API", exact: true });
const germanWords = (page: Page) => page.getByRole("textbox", { name: "German translation", exact: true });
/** The card headed by the German `word` on the Cards In Review page. */
const reviewCard = (page: Page, word: string) => page.getByRole("article", { name: word, exact: true });
const approveButton = (page: Page, word: string) =>
  reviewCard(page, word).getByRole("button", { name: "Mark as reviewed", exact: true });
const counter = (page: Page) => page.getByRole("status", { name: /^Remaining cards/ });
/** The text that says why no audio can be made today. */
const limitReached = (page: Page) => page.getByText(/^Daily audio limit reached/);

/** The moment `days` days ago, or to come when negative. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

/** Opens an address of the app by loading it afresh. */
const load = (page: Page, path: string): Promise<unknown> => page.goto(path);

/** Opens the Cards In Review page, with `open`, and waits until the cards that miss audio are counted. */
async function openReviewPage(page: Page, open = load): Promise<void> {
  const counting = page.waitForResponse("**/api/cards/missing-audio");
  await open(page, reviewAddress);
  await (await counting).finished();
  await expect(page.getByRole("heading", { level: 1, name: "Cards In Review", exact: true })).toBeVisible();
}

/** Checks that audio for `count` cards is offered but unavailable, and that `notice` says why. */
async function expectLimitReached(page: Page, count: number, notice: string): Promise<void> {
  await expect(generateButton(page)).toHaveText(`Generate audio for ${count} cards`);
  await expect(generateButton(page)).toBeDisabled();
  await expect(limitReached(page)).toHaveText(notice);
  await expect(generateButton(page)).toHaveAccessibleDescription(notice);
}

/** Checks that audio for `count` cards is offered and available. */
async function expectAvailable(page: Page, count: number): Promise<void> {
  await expect(generateButton(page)).toHaveText(`Generate audio for ${count} cards`);
  await expect(generateButton(page)).toBeEnabled();
  await expect(limitReached(page)).toHaveCount(0);
}

/** Checks how many texts are being read and how many wait for their turn. */
async function expectAudioCalls(page: Page, active: number, waiting: number): Promise<void> {
  await expect(audioCalls(page).getByText(`${active} active`, { exact: true })).toBeVisible();
  await expect(audioCalls(page).getByText(`${waiting} waiting`, { exact: true })).toBeVisible();
}

const germanVoiceA = { ...germanVoice, displayName: "German Voice A" };
const germanVoiceB = { voiceId: multilingualVoice.id, language: "de", displayName: "German Voice B" };
const hungarianVoice = { voiceId: testVoiceHu.id, language: "hu", displayName: "Hungarian Voice" };

/** Adds two German voices of different providers, first Test Voice DE and then Kore. */
const createVoicesOfBothProviders = () =>
  createVoices([
    { ...germanVoice, model: "eleven_v4" },
    { voiceId: kore.id, model: geminiModel.name, gender: "female" },
  ]);

/** Adds for each language first the male Test Voice DE and then the female Test Voice HU, with different models. */
const createVoicesOfBothGenders = () =>
  createVoices(
    ["de", "hu"].flatMap((language) => [
      { voiceId: testVoiceDe.id, language, model: "eleven_v3", gender: "male" },
      { voiceId: testVoiceHu.id, language, model: "eleven_v4", gender: "female" },
    ]),
  );

/** Adds a vocabulary card that waits in review. */
const createInReview = (card: Parameters<typeof createVocabularyCard>[0]) =>
  createVocabularyCard({ readiness: "IN_REVIEW", ...card });

/** Adds the source "Speech A1", which holds sentence cards. */
const createSpeechA1 = () =>
  createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });

/** Adds the source "Grammar A1", which holds grammar cards. */
const createGrammarA1 = () =>
  createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });

const morgen = { id: "morgen", german: "Guten Morgen!" };
const abend = { id: "abend", german: "Guten Abend!" };
const nacht = { id: "nacht", german: "Gute Nacht!" };

/** Adds reviewed sentence cards, each due a day before the next one, the last one yesterday. */
async function createReviewedSentences(...sentences: { id: string; german: string }[]): Promise<void> {
  await createSpeechA1();
  for (const [index, sentence] of sentences.entries()) {
    await createSentenceCard({ ...sentence, readiness: "REVIEWED", due: daysAgo(sentences.length - index) });
  }
}

/** Adds the reviewed sentence cards morgen, whose turn comes first, and abend. */
const createMorgenAndAbend = () => createReviewedSentences(morgen, abend);

/** Holds back saving the audio of cards until the function it returns is called. */
async function holdSaving(page: Page): Promise<() => void> {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/card/audio?*", async (route) => {
    await released;
    await route.fallback();
  });
  return release;
}

const verstehen = {
  id: "verstehen-erteni",
  word: "verstehen",
  hungarian: "érteni",
  examples: [{ german: "Ich verstehe Deutsch.", hungarian: "Értem a németet.", chosen: true }],
};
const sprechen = {
  id: "sprechen-beszelni",
  word: "sprechen",
  hungarian: "beszélni",
  examples: [{ german: "Ich spreche Deutsch.", hungarian: "Németül beszélek.", chosen: true }],
};
const fahren = {
  id: "fahren",
  word: "fahren",
  examples: [{ german: "Wir fahren morgen mit dem Zug nach Berlin.", chosen: true }],
};
const hundLaeuft = { id: "hund-laeuft", german: "Der Hund [läuft] schnell." };
const gutenAbend = { id: "guten-abend", german: "Guten Abend!", hungarian: "Jó estét!" };
const perfektZwei = { id: "perfekt-zwei", german: "Ich [habe] gestern Pizza [gegessen]." };
const haus = { id: "haus-haz", word: "Haus", hungarian: "ház" };
const hund = { id: "hund-kutya", word: "Hund", hungarian: "kutya" };
const maus = { id: "maus-eger", word: "Maus", hungarian: "egér" };
/** "Ich bin Mutter.", said by a woman. */
const ichBinMutter = { german: "Ich bin Mutter.", hungarian: "Anya vagyok.", speaker: "FEMALE" } as const;
/** verstehen-erteni with a shorter example. */
const ichVerstehe = { ...verstehen, examples: [{ german: "Ich verstehe.", hungarian: "Értem.", chosen: true }] };

/** Can be approved as it is, once the pictures are stored. */
const hoeren = {
  id: "hoeren-hallani",
  word: "hören",
  hungarian: "hallani",
  examples: [{ german: "Ich höre Musik.", chosen: true, pictures: [{ id: yellowPictureId, favourite: true }] }],
};
/** Can be approved as it is, once the pictures are stored. */
const sehen = {
  id: "sehen-latni",
  word: "sehen",
  hungarian: "látni",
  examples: [{ german: "Ich sehe das Meer.", chosen: true, pictures: [{ id: yellowPictureId, favourite: true }] }],
};

const umfahren = {
  id: "umfahren-elut",
  word: "umfahren",
  hungarian: "elüt",
  examples: [{ german: "Er hat das Schild umgefahren.", hungarian: "Elütötte a táblát.", chosen: true }],
};

/** Gives verstehen-erteni audio for all its texts. */
async function createAllAudioOfVerstehen(model?: string): Promise<void> {
  for (const [text, language] of [
    ["verstehen", "de"],
    ["érteni", "hu"],
    ["Ich verstehe Deutsch.", "de"],
    ["Értem a németet.", "hu"],
  ]) {
    await createCardAudio({ cardId: "verstehen-erteni", text, language, model });
  }
}

/** What the card's audio reads in which language, in ascending order of the text. */
const readTexts = async (cardId: string) => (await cardAudio(cardId)).map(({ text, language }) => [text, language]);

/** Which voice, by its identifier at its provider, read each text of the card, in ascending order of the text. */
const readers = async (cardId: string) => (await cardAudio(cardId)).map(({ text, voiceId }) => [text, voiceId]);

/** What ElevenLabs was asked to read, in ascending order of the text, each with the context it was given, if any. */
async function askedToRead() {
  const requests = await aiRequests();
  return requests
    .map(({ body }) => ({ text: String(body.text), context: body.previous_text }))
    .sort((one, other) => one.text.localeCompare(other.text, "de"));
}

/** The texts the voices were asked to read so far, in the order they were asked. */
const textsAsked = async () => (await aiRequests()).map(({ body }) => String(body.text));

/** Waits a fixed time, because nothing may happen in it: a text that waits tries again every second. */
const letWaitingTextsTryAgain = (page: Page) => page.waitForTimeout(2_500);

/** Long enough for a text that waits for the next minute, in milliseconds. */
const nextMinute = 75_000;

/** Checks that the last remembered text was asked for at least 60 seconds after the first of `count`. */
async function expectAMinuteApart(count: number): Promise<void> {
  const times = await audioCallTimes();
  expect(times).toHaveLength(count);
  expect(times[count - 1].getTime() - times[0].getTime()).toBeGreaterThanOrEqual(60_000);
}

/** Checks that the browser can play each of the card's audios, which the voices read in 0.2 seconds. */
async function expectPlayable(page: Page, cardId: string): Promise<void> {
  for (const { sound } of await cardAudio(cardId)) {
    expect(await playableSeconds(page, sound)).toBeCloseTo(0.2, 1);
  }
}

/** Checks that no audio was made and why, with the dialog left open for the learner to close. */
async function expectNothingMade(page: Page, reason: string): Promise<void> {
  await expect(notification(page, `Batch audio creation failed: ${reason}`)).toHaveAttribute("data-type", "error");
  await expect(failures(page)).toHaveCount(0);
  await expect(marks(page)).toHaveCount(0);
  await expectAudioCalls(page, 0, 0);
  await expect(closeButton(page)).toBeVisible();
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
}

test.beforeEach(async () => {
  await offerVoices(accountVoices);
  await answerSpeech();
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,SIMPLE",
  });
});

test("offers to generate audio when cards miss it", async ({ page }) => {
  await createReviewed(verstehen);
  await createReviewed(sprechen);

  await page.goto(reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 2 cards");
  await expect(page.getByRole("heading", { name: "No cards in review", exact: true })).toBeVisible();
});

test("a changed text needs new audio", async ({ page }) => {
  await createVocabularyCard(haus);
  await createCardAudio({ cardId: "haus-haz", text: "Haus", language: "de" });
  await createCardAudio({ cardId: "haus-haz", text: "ház", language: "hu" });
  await openReviewPage(page);
  await expect(generateButton(page)).toHaveCount(0);

  await page.goto("/sources/goethe-a1/cards/haus-haz");
  await page.getByRole("textbox", { name: "Hungarian translation", exact: true }).fill("épület");
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect(notification(page, "Card updated successfully")).toBeVisible();
  await page.goto(reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
});

test("audio of the same text in the other language counts", async ({ page }) => {
  await createReviewed({ id: "modern", word: "modern", hungarian: "modern" });
  await createCardAudio({ cardId: "modern", text: "modern", language: "de" });

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("simple cards need no audio", async ({ page }) => {
  await createCard({
    id: "ckad-pod",
    sourceId: "goethe-a1",
    readiness: "REVIEWED",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("offers nothing when all cards have audio", async ({ page }) => {
  await createReviewed(verstehen);
  await createAllAudioOfVerstehen("eleven_turbo_v2_5");

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("counts only cards that miss audio", async ({ page }) => {
  await createReviewed(verstehen);
  await createAllAudioOfVerstehen();
  await createReviewed({ id: "sprechen-beszelni", word: "sprechen" });
  await createReviewed({ id: "lernen-tanulni", word: "lernen" });

  await page.goto(reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 2 cards");
});

test("counts reviewed and ready cards of all sources", async ({ page }) => {
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" });
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard(hund);
  await createCardAudio({ cardId: "hund-kutya", text: "Hund", language: "de" });
  await createVocabularyCard({ id: "katze", sourceId: "goethe-a2", word: "Katze" });
  await createReviewed({ id: "maus", sourceId: "goethe-b1", word: "Maus" });

  await page.goto(reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 3 cards");
});

test("leaves out drafts", async ({ page }) => {
  await createBothVoices();
  await createVocabularyCard({ id: "draft-card", readiness: "DRAFT", word: "verstehen", hungarian: "érteni" });

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("leaves out known cards", async ({ page }) => {
  await createVocabularyCard({ id: "verstehen-erteni", readiness: "KNOWN", word: "verstehen", hungarian: "érteni" });

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("leaves out cards waiting in review", async ({ page }) => {
  await createVocabularyCard({ id: "hoeren-hallani", readiness: "IN_REVIEW", word: "hören", hungarian: "hallani" });

  await openReviewPage(page);

  await expect(germanWords(page)).toHaveValue("hören");
  await expect(generateButton(page)).toHaveCount(0);
});

test("counts all kinds of cards together", async ({ page }) => {
  await createSpeechA1();
  await createGrammarA1();
  await createReviewed(haus);
  await createSentenceCard({ ...gutenAbend, readiness: "REVIEWED" });
  await createGrammarCard({ ...hundLaeuft, readiness: "REVIEWED" });
  await createCard({
    id: "ckad-pod",
    sourceId: "goethe-a1",
    readiness: "REVIEWED",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await createSentenceCard({ id: "danke", readiness: "DRAFT", german: "Vielen Dank!" });
  await createGrammarCard({ id: "gehen-perfekt", readiness: "IN_REVIEW", german: "Ich bin nach Hause [gegangen]." });

  await page.goto(reviewAddress);

  await expect(generateButton(page)).toHaveText("Generate audio for 3 cards");
});

test("counts a card just approved when the page is opened again", async ({ page }) => {
  await createPictures();
  await createInReview(hoeren);
  await createInReview({ id: "sehen-latni", word: "sehen", hungarian: "látni" });
  await page.goto(reviewAddress);

  await approveButton(page, "hören").click();
  await expect(notification(page, "Card marked as reviewed")).toBeVisible();
  await page.reload();

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await expect(germanWords(page)).toHaveCount(1);
  await expect(germanWords(page)).toHaveValue("sehen");
});

test("the button appears once the only card is reviewed", async ({ page }) => {
  await createPictures();
  await createInReview({
    id: "review-then-audio",
    word: "hören",
    hungarian: "hallani",
    examples: [
      {
        german: "Ich höre Musik.",
        hungarian: "Zenét hallgatok.",
        chosen: true,
        pictures: [{ id: yellowPictureId, favourite: false }],
      },
    ],
  });
  await openReviewPage(page);
  await expect(approveButton(page, "hören")).toBeVisible();
  await expect(generateButton(page)).toHaveCount(0);

  await page.getByRole("button", { name: "Toggle favorite", exact: true }).click();
  await approveButton(page, "hören").click();

  await expect(notification(page, "Card marked as reviewed")).toBeVisible();
  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
});

test("the button appears after the last of several cards", async ({ page }) => {
  await createPictures();
  await createInReview(hoeren);
  await createInReview(sehen);
  await openReviewPage(page);

  await approveButton(page, "hören").click();

  await expect(notification(page, "Card marked as reviewed")).toBeVisible();
  await expect(counter(page)).toHaveText("1");
  await expect(generateButton(page)).toHaveCount(0);

  await approveButton(page, "sehen").click();

  await expect(generateButton(page)).toHaveText("Generate audio for 2 cards");
  await expect(counter(page)).toHaveCount(0);
});

test("the button appears once the last card left to approve is deleted", async ({ page }) => {
  await createPictures();
  await createInReview(hoeren);
  await createInReview(sehen);
  await openReviewPage(page);
  await approveButton(page, "hören").click();
  await expect(notification(page, "Card marked as reviewed")).toBeVisible();
  await expect(generateButton(page)).toHaveCount(0);

  await reviewCard(page, "sehen").getByRole("button", { name: "Delete card", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
});

test("reports that counting failed and keeps the page", async ({ page }) => {
  await createVocabularyCard({ id: "sehen", readiness: "IN_REVIEW", word: "sehen" });
  await createReviewed({ id: "hoeren", word: "hören" });
  await createReviewedSentences(morgen);
  await setAudioLimits({ daily: 2 });
  await page.route("**/api/cards/missing-audio", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(reviewAddress);

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(germanWords(page)).toHaveValue("sehen");
  await expect(generateButton(page)).toHaveCount(0);
  await expect(limitReached(page)).toHaveCount(0);
});

test("all four texts of a card get audio", async ({ page }) => {
  await createBothVoices();
  await createReviewed(verstehen);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("verstehen-erteni")).toEqual([
    ["Ich verstehe Deutsch.", "de"],
    ["verstehen", "de"],
    ["Értem a németet.", "hu"],
    ["érteni", "hu"],
  ]);
  await expectPlayable(page, "verstehen-erteni");
});

test("reads only the chosen example", async ({ page }) => {
  await createBothVoices();
  await createReviewed({
    ...haus,
    forms: ["Häuser"],
    english: "house",
    swissGerman: "Huus",
    examples: [
      { german: "Wir kaufen ein Haus.", hungarian: "Házat veszünk." },
      { german: "Das Haus ist groß.", hungarian: "A ház nagy.", english: "The house is big.", chosen: true },
    ],
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("haus-haz")).toEqual([
    ["A ház nagy.", "hu"],
    ["Das Haus ist groß.", "de"],
    ["Haus", "de"],
    ["ház", "hu"],
  ]);
});

test("missing and blank texts need no audio", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({
    id: "nur-deutsch",
    word: "Haus",
    hungarian: "   ",
    examples: [{ german: "Das Haus ist groß." }],
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("nur-deutsch")).toEqual([["Haus", "de"]]);
  expect(await readiness("nur-deutsch")).toBe("READY");
});

test("a sentence card gets audio", async ({ page }) => {
  await createBothVoices();
  await createSpeechA1();
  await createPictures();
  await createSentenceCard({
    id: "a1b2c3d4",
    sourcePageNumber: 20,
    readiness: "REVIEWED",
    german: "Guten Morgen, wie geht es Ihnen?",
    hungarian: "Jó reggelt, hogy van?",
    english: "Good morning, how are you?",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });
  const before = await getCard("a1b2c3d4");

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  await expect(mark(page, "Guten Morgen, wie geht es Ihnen?")).toHaveAccessibleDescription(
    "Completed. Guten Morgen, wie geht es Ihnen?: Done",
  );
  expect(await cardAudio("a1b2c3d4")).toMatchObject([
    { text: "Guten Morgen, wie geht es Ihnen?", language: "de", voiceId: testVoiceDe.id },
    { text: "Jó reggelt, hogy van?", language: "hu", voiceId: testVoiceHu.id },
  ]);
  await expectPlayable(page, "a1b2c3d4");
  // Its favourite picture among the rest.
  expect(await getCard("a1b2c3d4")).toEqual({ ...before, readiness: "READY" });
});

test("a sentence card without a Hungarian translation needs only German audio", async ({ page }) => {
  await createVoices([germanVoice]);
  await createSpeechA1();
  await createSentenceCard({ id: "ich-gehe", readiness: "REVIEWED", german: "Ich gehe nach Hause." });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("ich-gehe")).toEqual([["Ich gehe nach Hause.", "de"]]);
  expect(await readiness("ich-gehe")).toBe("READY");
});

test("reads only the first of several sentences", async ({ page }) => {
  await createBothVoices();
  await createSpeechA1();
  await createSentenceCard({
    id: "gruesse",
    german: "Guten Morgen!",
    hungarian: "Jó reggelt!",
    chosen: false,
    furtherSentences: [{ german: "Guten Abend!", hungarian: "Jó estét!", chosen: true }],
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("gruesse")).toEqual([
    ["Guten Morgen!", "de"],
    ["Jó reggelt!", "hu"],
  ]);
});

test("misses no front-side audio while front audio is off", async ({ page }) => {
  await setFrontAudio(false);
  await createReviewed(verstehen);
  await createCardAudio({ cardId: "verstehen-erteni", text: "verstehen", language: "de" });
  await createCardAudio({ cardId: "verstehen-erteni", text: "Ich verstehe Deutsch.", language: "de" });

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
  expect(await readiness("verstehen-erteni")).toBe("REVIEWED");
});

test("keeps front-side audio while front audio is off", async ({ page }) => {
  await createBothVoices();
  await setFrontAudio(false);
  await createReviewed(verstehen);
  await createAllAudioOfVerstehen();

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
  expect(await readTexts("verstehen-erteni")).toEqual([
    ["Ich verstehe Deutsch.", "de"],
    ["verstehen", "de"],
    ["Értem a németet.", "hu"],
    ["érteni", "hu"],
  ]);
});

test("reads no front-side texts while front audio is off", async ({ page }) => {
  await createBothVoices();
  await setFrontAudio(false);
  await createReviewed(verstehen);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("verstehen-erteni")).toEqual([
    ["Ich verstehe Deutsch.", "de"],
    ["verstehen", "de"],
  ]);
  expect(await readiness("verstehen-erteni")).toBe("READY");
  expect(await rememberedCalls()).toHaveLength(2);
});

test("needs no Hungarian voice while front audio is off", async ({ page }) => {
  await createVoices([germanVoice]);
  await setFrontAudio(false);
  await createSpeechA1();
  await createGrammarA1();
  await createSentenceCard({ ...gutenAbend, readiness: "REVIEWED", due: daysAgo(2) });
  await createGrammarCard({ ...hundLaeuft, readiness: "REVIEWED", due: daysAgo(1) });

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  await expect(notification(page, "Batch audio creation failed")).toHaveCount(0);
  expect(await readTexts("guten-abend")).toEqual([["Guten Abend!", "de"]]);
  expect(await readTexts("hund-laeuft")).toEqual([["Der Hund läuft schnell.", "de"]]);
  expect(await readiness("guten-abend")).toBe("READY");
  expect(await readiness("hund-laeuft")).toBe("READY");
});

test("deletes front-side audio when other audio is made", async ({ page }) => {
  await createBothVoices();
  await setFrontAudio(false);
  await createReviewed(haus);
  await createCardAudio({ cardId: "haus-haz", text: "ház", language: "hu" });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("haus-haz")).toEqual([["Haus", "de"]]);
  expect(await readiness("haus-haz")).toBe("READY");
});

test("turning front audio off and on changes which cards are counted", async ({ page }) => {
  await createVocabularyCard(haus);
  await createCardAudio({ cardId: "haus-haz", text: "Haus", language: "de" });
  const frontAudio = page.getByRole("switch", { name: "Front audio", exact: true });

  await openReviewPage(page);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");

  await goWithinApp(page, "/settings/voices");
  await frontAudio.click();
  await expect.poll(rememberedFrontAudio).toBe(1);
  await openReviewPage(page, goWithinApp);

  await expect(generateButton(page)).toHaveCount(0);

  await goWithinApp(page, "/settings/voices");
  await expect(frontAudio).not.toBeChecked();
  await frontAudio.click();
  await expect.poll(rememberedFrontAudio).toBe(0);
  await openReviewPage(page, goWithinApp);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  expect(await readiness("haus-haz")).toBe("READY");
});

test("does not read the brackets of a gap", async ({ page }) => {
  await createBothVoices();
  await createGrammarA1();
  await createGrammarCard({
    id: "grammar-audio-strip",
    sourcePageNumber: 3,
    readiness: "REVIEWED",
    german: "Ich gehe [jeden] Tag in die Schule.",
    hungarian: "Minden nap iskolába megyek.",
  });
  const before = await getCard("grammar-audio-strip");

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("grammar-audio-strip")).toEqual([["Ich gehe jeden Tag in die Schule.", "de"]]);
  await expectPlayable(page, "grammar-audio-strip");
  expect(await rememberedUsage()).toMatchObject([{ type: "AUDIO", inputCharacters: 33 }]);
  // Its sentence with the brackets among the rest.
  expect(await getCard("grammar-audio-strip")).toEqual({ ...before, readiness: "READY" });
});

test("reads a grammar card with several gaps without a Hungarian voice", async ({ page }) => {
  await createVoices([germanVoice]);
  await createGrammarA1();
  await createGrammarCard({
    ...perfektZwei,
    readiness: "REVIEWED",
    hungarian: "Tegnap pizzát ettem.",
    hint: "essen",
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("perfekt-zwei")).toEqual([["Ich habe gestern Pizza gegessen.", "de"]]);
  expect(await readiness("perfekt-zwei")).toBe("READY");
});

test("changing only the gaps needs no new audio", async ({ page }) => {
  await createGrammarA1();
  await createGrammarCard({ id: "grammar-hint-edit-card", german: "Heute [bin] ich müde." });
  await createCardAudio({ cardId: "grammar-hint-edit-card", text: "Heute bin ich müde.", language: "de" });
  await page.goto("/sources/grammar-a1/cards/grammar-hint-edit-card");
  const sentence = page.getByRole("textbox", { name: "German sentence", exact: true });

  await selectWords(sentence, "müde");
  await page.getByRole("button", { name: "Add Gap from Selection", exact: true }).click();
  await expect(sentence).toHaveValue("Heute [bin] ich [müde].");
  await page.getByRole("button", { name: "Update", exact: true }).click();
  await expect(notification(page, "Card updated successfully")).toBeVisible();
  await openReviewPage(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("replaces audio that reads the brackets", async ({ page }) => {
  await createVoices([germanVoice]);
  await createGrammarA1();
  await createGrammarCard(hundLaeuft);
  await createCardAudio({ cardId: "hund-laeuft", text: "Der Hund [läuft] schnell.", language: "de" });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("hund-laeuft")).toEqual([["Der Hund läuft schnell.", "de"]]);
});

test("makes only the missing audio", async ({ page }) => {
  await createBothVoices();
  await createReviewed(verstehen);
  await createCardAudio({
    cardId: "verstehen-erteni",
    text: "verstehen",
    language: "de",
    model: "eleven_turbo_v2_5",
  });
  const [existing] = await cardAudio("verstehen-erteni");

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  const audio = await cardAudio("verstehen-erteni");
  expect(audio.map(({ text }) => text)).toEqual(["Ich verstehe Deutsch.", "verstehen", "Értem a németet.", "érteni"]);
  expect(audio[1]).toEqual(existing);
  await expectPlayable(page, "verstehen-erteni");
  expect(await rememberedCalls()).toHaveLength(3);
});

test("reads the same text in both languages", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ id: "modern", word: "modern", hungarian: "modern" });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await cardAudio("modern")).toMatchObject([
    { text: "modern", language: "de", voiceId: testVoiceDe.id },
    { text: "modern", language: "hu", voiceId: testVoiceHu.id },
  ]);
});

test("passes over disabled voices and voices without a gender", async ({ page }) => {
  await createVoices([
    { voiceId: "voice-a", displayName: "Voice A", isEnabled: false, model: "eleven_v3" },
    { voiceId: "voice-b", displayName: "Voice B", gender: null, model: "eleven_v3" },
    { voiceId: "voice-c", displayName: "Voice C", gender: "female", model: "eleven_v4" },
    { voiceId: "voice-d", displayName: "Voice D", model: "eleven_v3" },
    { voiceId: "voice-e", displayName: "Voice E", language: "hu", model: "eleven_turbo_v2_5" },
  ]);
  await createReviewed({ ...haus, due: daysAgo(3) });
  await createReviewed({ ...hund, due: daysAgo(2) });
  await createReviewed({ ...maus, due: daysAgo(1) });

  await generateAudio(page, 3);

  await expectSuccess(page, 3);
  expect(await cardAudio("haus-haz")).toMatchObject([
    { text: "Haus", voiceId: "voice-c", model: "eleven_v4" },
    { text: "ház", voiceId: "voice-e", model: "eleven_turbo_v2_5" },
  ]);
  expect(await cardAudio("hund-kutya")).toMatchObject([
    { text: "Hund", voiceId: "voice-d", model: "eleven_v3" },
    { text: "kutya", voiceId: "voice-e", model: "eleven_turbo_v2_5" },
  ]);
  expect(await cardAudio("maus-eger")).toMatchObject([
    { text: "Maus", voiceId: "voice-c", model: "eleven_v4" },
    { text: "egér", voiceId: "voice-e", model: "eleven_turbo_v2_5" },
  ]);
  const asked = (await aiRequests()).map(({ path, body }) => [body.text, path.split("/").at(-1), body.model_id]);
  expect(asked.toSorted()).toEqual([
    ["Haus", "voice-c", "eleven_v4"],
    ["Hund", "voice-d", "eleven_v3"],
    ["Maus", "voice-c", "eleven_v4"],
    ["egér", "voice-e", "eleven_turbo_v2_5"],
    ["ház", "voice-e", "eleven_turbo_v2_5"],
    ["kutya", "voice-e", "eleven_turbo_v2_5"],
  ]);
});

test("voices take turns from card to card", async ({ page }) => {
  await createVoices([germanVoiceA, germanVoiceB, hungarianVoice]);
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await createReviewed({ ...sprechen, due: daysAgo(1) });

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await readers("verstehen-erteni")).toEqual([
    ["Ich verstehe Deutsch.", germanVoiceA.voiceId],
    ["verstehen", germanVoiceA.voiceId],
    ["Értem a németet.", hungarianVoice.voiceId],
    ["érteni", hungarianVoice.voiceId],
  ]);
  expect(await readers("sprechen-beszelni")).toEqual([
    ["Ich spreche Deutsch.", germanVoiceB.voiceId],
    ["Németül beszélek.", hungarianVoice.voiceId],
    ["beszélni", hungarianVoice.voiceId],
    ["sprechen", germanVoiceB.voiceId],
  ]);
});

test("voices take turns across kinds of cards", async ({ page }) => {
  const hungarianVoiceA = { ...hungarianVoice, displayName: "Hungarian Voice A" };
  const hungarianVoiceB = { voiceId: multilingualVoice.id, language: "hu", displayName: "Hungarian Voice B" };
  await createVoices([germanVoiceA, germanVoiceB, hungarianVoiceA, hungarianVoiceB]);
  await createSpeechA1();
  await createGrammarA1();
  await createReviewed({ ...haus, due: daysAgo(3) });
  await createGrammarCard({ ...hundLaeuft, readiness: "REVIEWED", due: daysAgo(2) });
  await createSentenceCard({ ...gutenAbend, readiness: "REVIEWED", due: daysAgo(1) });

  await generateAudio(page, 3);

  await expectSuccess(page, 3);
  expect(await readers("haus-haz")).toEqual([
    ["Haus", germanVoiceA.voiceId],
    ["ház", hungarianVoiceA.voiceId],
  ]);
  expect(await readers("hund-laeuft")).toEqual([["Der Hund läuft schnell.", germanVoiceB.voiceId]]);
  // The grammar card took the turn of Hungarian Voice B, although it needs no Hungarian audio.
  expect(await readers("guten-abend")).toEqual([
    ["Guten Abend!", germanVoiceA.voiceId],
    ["Jó estét!", hungarianVoiceA.voiceId],
  ]);
});

test("a voice with two models takes two turns", async ({ page }) => {
  await createVoices([
    { ...germanVoice, model: "eleven_v3" },
    { ...germanVoice, model: "eleven_v4" },
  ]);
  await createGrammarA1();
  await createGrammarCard({ ...hundLaeuft, readiness: "REVIEWED", due: daysAgo(2) });
  await createGrammarCard({ ...perfektZwei, readiness: "REVIEWED", due: daysAgo(1) });

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  expect(await cardAudio("hund-laeuft")).toMatchObject([
    { text: "Der Hund läuft schnell.", voiceId: testVoiceDe.id, model: "eleven_v3" },
  ]);
  expect(await cardAudio("perfekt-zwei")).toMatchObject([
    { text: "Ich habe gestern Pizza gegessen.", voiceId: testVoiceDe.id, model: "eleven_v4" },
  ]);
});

test("every click starts with the first voice", async ({ page }) => {
  await createVoicesOfBothProviders();
  await createMorgenAndAbend();
  await refuseSpeech([kore.id]);

  await generateAudio(page, 2);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();

  await closeDialog(page);
  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await generateButton(page).click();

  await expect(finished(page, "1 / 1")).toBeVisible();
  expect(await readers("abend")).toEqual([["Guten Abend!", testVoiceDe.id]]);
  expect(await readiness("abend")).toBe("READY");
});

test("one voice reads all texts of a language within a card", async ({ page }) => {
  await createVoices([germanVoiceA, germanVoiceB, hungarianVoice]);
  await createReviewed(verstehen);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  const german = (await cardAudio("verstehen-erteni")).filter(({ language }) => language === "de");
  expect(german.map(({ text, voiceId }) => [text, voiceId])).toEqual([
    ["Ich verstehe Deutsch.", germanVoiceA.voiceId],
    ["verstehen", germanVoiceA.voiceId],
  ]);
});

test("keeps audio by another voice", async ({ page }) => {
  await createVoices([germanVoiceA, germanVoiceB]);
  await createReviewed({ id: "haus", word: "Haus", examples: [{ german: "Das Haus ist groß.", chosen: true }] });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de", voiceId: germanVoiceB.voiceId });
  const [existing] = await cardAudio("haus");

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readers("haus")).toEqual([
    ["Das Haus ist groß.", germanVoiceA.voiceId],
    ["Haus", germanVoiceB.voiceId],
  ]);
  expect(await cardAudio("haus")).toContainEqual(existing);
});

test("only the sentences of a vocabulary card follow the speaker", async ({ page }) => {
  await createVoicesOfBothGenders();
  await createVocabularyCard({
    id: "hinted-audio",
    readiness: "REVIEWED",
    word: "Mutter",
    hungarian: "anya",
    examples: [{ ...ichBinMutter, chosen: true }],
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  const audio = await cardAudio("hinted-audio");
  expect(audio.map(({ text, voiceId, model }) => ({ text, voiceId, model }))).toEqual([
    { text: "Anya vagyok.", voiceId: testVoiceHu.id, model: "eleven_v4" },
    { text: "Ich bin Mutter.", voiceId: testVoiceHu.id, model: "eleven_v4" },
    { text: "Mutter", voiceId: testVoiceDe.id, model: "eleven_v3" },
    { text: "anya", voiceId: testVoiceDe.id, model: "eleven_v3" },
  ]);
});

test("the speaker of another example does not matter", async ({ page }) => {
  await createVoices([
    { ...germanVoiceA, gender: "male" },
    { ...germanVoiceB, gender: "female" },
  ]);
  await createVocabularyCard({
    id: "sein",
    readiness: "REVIEWED",
    word: "sein",
    examples: [
      { german: "Ich bin Mutter.", speaker: "FEMALE" },
      { german: "Ich bin müde.", chosen: true },
    ],
  });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readers("sein")).toEqual([
    ["Ich bin müde.", testVoiceDe.id],
    ["sein", testVoiceDe.id],
  ]);
});

for (const { kind, createSpokenCard, texts } of [
  {
    kind: "sentence",
    createSpokenCard: async () => {
      await createSpeechA1();
      await createSentenceCard({ ...ichBinMutter, id: "hinted-audio", readiness: "REVIEWED" });
    },
    texts: ["Anya vagyok.", "Ich bin Mutter."],
  },
  {
    kind: "grammar",
    createSpokenCard: async () => {
      await createGrammarA1();
      await createGrammarCard({ ...ichBinMutter, id: "hinted-audio", readiness: "REVIEWED" });
    },
    texts: ["Ich bin Mutter."],
  },
]) {
  test(`a ${kind} card follows the speaker`, async ({ page }) => {
    await createVoicesOfBothGenders();
    await createSpokenCard();

    await generateAudio(page, 1);

    await expectSuccess(page, 1);
    const audio = await cardAudio("hinted-audio");
    expect(audio.map(({ text, voiceId, model }) => ({ text, voiceId, model }))).toEqual(
      texts.map((text) => ({ text, voiceId: testVoiceHu.id, model: "eleven_v4" })),
    );
  });
}

test("keeps a sentence's audio by a voice of the other gender", async ({ page }) => {
  await createVoices([germanVoice, { ...hungarianVoice, gender: "female" }]);
  await createSpeechA1();
  await createSentenceCard({ ...ichBinMutter, id: "mutter", readiness: "REVIEWED" });
  await createCardAudio({ cardId: "mutter", text: "Ich bin Mutter.", language: "de", voiceId: testVoiceDe.id });
  const [existing] = await cardAudio("mutter");

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readers("mutter")).toEqual([
    ["Anya vagyok.", testVoiceHu.id],
    ["Ich bin Mutter.", testVoiceDe.id],
  ]);
  expect(await cardAudio("mutter")).toContainEqual(existing);
  expect(await readiness("mutter")).toBe("READY");
});

test("the voices of the speaker's gender take turns", async ({ page }) => {
  await createVoices([
    { ...germanVoice, displayName: "Voice A", gender: "male" },
    { voiceId: multilingualVoice.id, displayName: "Voice B", gender: "female" },
    { voiceId: labelVoice.id, displayName: "Voice C", gender: "female" },
  ]);
  await createSpeechA1();
  const cards = [
    { id: "mutter", german: "Ich bin Mutter.", speaker: "FEMALE", voiceId: multilingualVoice.id },
    { id: "schwester", german: "Ich bin Schwester.", speaker: "FEMALE", voiceId: labelVoice.id },
    { id: "morgen", german: "Guten Morgen!", speaker: undefined, voiceId: labelVoice.id },
    { id: "vater", german: "Ich bin Vater.", speaker: "MALE", voiceId: testVoiceDe.id },
    { id: "tante", german: "Ich bin Tante.", speaker: "FEMALE", voiceId: multilingualVoice.id },
  ] as const;
  for (const [index, { id, german, speaker }] of cards.entries()) {
    await createSentenceCard({ id, readiness: "REVIEWED", german, speaker, due: daysAgo(5 - index) });
  }

  await generateAudio(page, 5);

  await expectSuccess(page, 5);
  for (const { id, german, voiceId } of cards) {
    expect(await readers(id)).toEqual([[german, voiceId]]);
  }
});

for (const { name: model, label } of [
  { name: "eleven_v3", label: "Eleven v3" },
  { name: "eleven_v4", label: "Eleven v4" },
  { name: "eleven_turbo_v2_5", label: "Eleven Turbo v2.5" },
]) {
  test(`makes audio with ${label}`, async ({ page }) => {
    await createVoices([
      { ...germanVoice, displayName: "German Voice", model },
      { ...hungarianVoice, model },
    ]);
    await createReviewed(ichVerstehe);

    await generateAudio(page, 1);

    await expectSuccess(page, 1);
    expect(await cardAudio("verstehen-erteni")).toMatchObject([
      { text: "Ich verstehe.", voiceId: testVoiceDe.id, model },
      { text: "verstehen", voiceId: testVoiceDe.id, model },
      { text: "Értem.", voiceId: testVoiceHu.id, model },
      { text: "érteni", voiceId: testVoiceHu.id, model },
    ]);
    await expectPlayable(page, "verstehen-erteni");
  });
}

test("makes audio with Gemini voices", async ({ page }) => {
  const model = geminiModel.name;
  await createVoices([
    { voiceId: kore.id, language: "de", model, gender: "female" },
    { voiceId: puck.id, language: "hu", model, gender: "male" },
  ]);
  await createReviewed(ichVerstehe);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await cardAudio("verstehen-erteni")).toMatchObject([
    { text: "Ich verstehe.", voiceId: kore.id, model },
    { text: "verstehen", voiceId: kore.id, model },
    { text: "Értem.", voiceId: puck.id, model },
    { text: "érteni", voiceId: puck.id, model },
  ]);
  await expectPlayable(page, "verstehen-erteni");
});

test("gives the sentence as context for a word", async ({ page }) => {
  await createVoices([
    { ...germanVoice, model: "eleven_v4" },
    { voiceId: testVoiceHu.id, language: "hu", model: "eleven_turbo_v2_5" },
  ]);
  await createReviewed(umfahren);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await askedToRead()).toEqual([
    { text: "elüt", context: "Elütötte a táblát." },
    { text: "Elütötte a táblát.", context: undefined },
    { text: "Er hat das Schild umgefahren.", context: undefined },
    { text: "umfahren", context: "Er hat das Schild umgefahren." },
  ]);
});

test("reads a word without a chosen example without context", async ({ page }) => {
  await createVoices([{ ...germanVoice, model: "eleven_v4" }]);
  await createReviewed({ id: "haus", word: "Haus" });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await askedToRead()).toEqual([{ text: "Haus", context: undefined }]);
});

test("gives no context to Eleven v3", async ({ page }) => {
  await createBothVoices();
  await createReviewed(umfahren);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await askedToRead()).toEqual([
    { text: "elüt", context: undefined },
    { text: "Elütötte a táblát.", context: undefined },
    { text: "Er hat das Schild umgefahren.", context: undefined },
    { text: "umfahren", context: undefined },
  ]);
});

test("remembers the voice and the model", async ({ page }) => {
  await createVoices([
    { ...germanVoice, model: "eleven_v4" },
    { voiceId: testVoiceHu.id, language: "hu", model: "eleven_v3" },
  ]);
  await createReviewed(haus);

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  const sound = expect.any(Buffer);
  expect(await cardAudio("haus-haz")).toEqual([
    { text: "Haus", language: "de", voiceId: testVoiceDe.id, model: "eleven_v4", isSelected: true, sound },
    { text: "ház", language: "hu", voiceId: testVoiceHu.id, model: "eleven_v3", isSelected: true, sound },
  ]);
});

test("a reviewed card becomes ready", async ({ page }) => {
  await createBothVoices();
  await createPictures();
  await createReviewed({
    ...verstehen,
    flagged: true,
    state: "NEW",
    due: daysAgo(1),
    examples: [{ ...verstehen.examples[0], pictures: [{ id: yellowPictureId, favourite: true }] }],
  });
  const before = await getCard("verstehen-erteni");

  // The home page is shown first, so its counts have to follow without a reload.
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Goethe A1", exact: true })).toBeVisible();
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Review cards", exact: true }).click();
  await generateButton(page).click();

  await expectSuccess(page, 1);

  await closeDialog(page);
  await page.getByRole("link", { name: "Learn language", exact: true }).click();

  await expect(
    page
      .getByRole("link", { name: "Goethe A1", exact: true })
      .getByRole("listitem", { name: "New", exact: true }),
  ).toHaveText("1");

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() =>
      tableColumns(page.getByRole("table", { name: "Cards", exact: true }), ["ID", "Readiness", "State", "Reps"]),
    )
    .toEqual([{ ID: "verstehen-erteni", Readiness: "READY", State: "NEW", Reps: "0" }]);
  // Its flag, due date and favourite picture among the rest.
  expect(await getCard("verstehen-erteni")).toEqual({ ...before, readiness: "READY" });
});

test("a ready card keeps its progress", async ({ page }) => {
  await createBothVoices();
  await createVocabularyCard({
    ...haus,
    state: "REVIEW",
    reps: 5,
    due: daysAgo(-3),
    lastReview: daysAgo(4),
    stability: 7,
    difficulty: 5,
  });
  const before = await getCard("haus-haz");

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readTexts("haus-haz")).toEqual([
    ["Haus", "de"],
    ["ház", "hu"],
  ]);
  expect(await getCard("haus-haz")).toEqual(before);
});

test("deletes audio the card no longer needs", async ({ page }) => {
  await createVoices([germanVoice]);
  await createVocabularyCard({
    id: "haus",
    word: "Haus",
    readiness: "READY",
    examples: [{ german: "Wir kaufen ein Haus." }, { german: "Das Haus ist groß.", chosen: true }],
  });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de" });
  const [audioOfHaus] = await cardAudio("haus");
  await createCardAudio({ cardId: "haus", text: "Wir kaufen ein Haus.", language: "de" });

  await generateAudio(page, 1);
  await expectSuccess(page, 1);

  expect(await readTexts("haus")).toEqual([
    ["Das Haus ist groß.", "de"],
    ["Haus", "de"],
  ]);
  expect(await cardAudio("haus")).toContainEqual(audioOfHaus);
});

test("opens the progress dialog", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ ...verstehen, examples: [] });

  await generateAudio(page, 1);

  await expect(audioDialog(page).getByRole("heading", { name: "Creating Audio", exact: true })).toBeVisible();
});

test("shows the progress of every card", async ({ page }) => {
  await createBothVoices();
  // The one due later is added first, so the order shown is not the order they were added in.
  await createReviewed({ ...sprechen, examples: [], due: daysAgo(1) });
  await createReviewed({ ...verstehen, examples: [], due: daysAgo(2) });
  await holdSpeech("beszélni");

  await generateAudio(page, 2);

  await expect(marks(page)).toHaveCount(2);
  await expect(marks(page).first()).toHaveAccessibleName("verstehen");
  await expect(marks(page).last()).toHaveAccessibleName("sprechen");
  await expect(finished(page, "1 / 2")).toBeVisible();
  await expect(mark(page, "verstehen")).toHaveAccessibleDescription("Completed. verstehen: Done");
  await expect(mark(page, "sprechen")).toHaveAccessibleDescription(/^In progress\./);

  await releaseSpeech("beszélni");

  await expect(finished(page, "2 / 2")).toBeVisible();
  await expect(mark(page, "sprechen")).toHaveAccessibleDescription("Completed. sprechen: Done");
});

test("names the marks of all kinds of cards", async ({ page }) => {
  await createBothVoices();
  await createSpeechA1();
  await createGrammarA1();
  await createGrammarCard({ ...hundLaeuft, readiness: "REVIEWED", due: daysAgo(4) });
  await createReviewed({ ...haus, due: daysAgo(3) });
  await createSentenceCard({ ...gutenAbend, readiness: "REVIEWED", due: daysAgo(2) });
  await createSentenceCard({ id: "ohne-deutsch", readiness: "REVIEWED", hungarian: "Szia!", due: daysAgo(1) });

  await generateAudio(page, 4);

  await expect(finished(page, "4 / 4")).toBeVisible();
  const names = ["Der Hund [läuft] schnell.", "Haus", "Guten Abend!", "ohne-deutsch"];
  await expect(marks(page)).toHaveCount(names.length);
  for (const [index, name] of names.entries()) {
    await expect(marks(page).nth(index)).toHaveAccessibleName(name);
  }
});

test("reads at most three texts at once, card by card", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await createReviewed({ ...sprechen, examples: [], due: daysAgo(1) });
  const asked = async () => (await textsAsked()).toSorted();
  await holdSpeech(testVoiceDe.id);
  await holdSpeech(testVoiceHu.id);

  await generateAudio(page, 2);

  await expect.poll(asked).toEqual(["Ich verstehe Deutsch.", "verstehen", "érteni"]);
  await expect(mark(page, "verstehen")).toHaveAccessibleDescription(/^In progress\./);
  await expect(mark(page, "sprechen")).toHaveAccessibleDescription("Waiting. sprechen: Queued");

  await releaseSpeech(testVoiceHu.id);

  // The texts of the first card go before those of the second, whose turn comes only then.
  await expect
    .poll(asked)
    .toEqual(["Ich verstehe Deutsch.", "sprechen", "verstehen", "Értem a németet.", "érteni"]);

  await releaseSpeech(testVoiceDe.id);

  await expect(finished(page, "2 / 2")).toBeVisible();
});

test("names the steps of a card", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed(fahren);
  await holdSpeech("fahren");
  await holdSpeech("Wir fahren morgen mit dem Zug nach Berlin.");
  const save = await holdSaving(page);
  const hint = (text: string) => page.getByText(text, { exact: true });

  await generateAudio(page, 1);
  await mark(page, "fahren").hover();

  await expect(hint("fahren: Generating audio...")).toBeVisible();
  await expect(mark(page, "fahren")).toHaveAccessibleDescription("In progress. fahren: Generating audio...");

  await releaseSpeech("fahren");

  await expect(hint('fahren: Generated "fahren"')).toBeVisible();
  await expect(mark(page, "fahren")).toHaveAccessibleDescription('In progress. fahren: Generated "fahren"');

  await releaseSpeech("Wir fahren morgen mit dem Zug nach Berlin.");

  await expect(hint("fahren: Updating card...")).toBeVisible();
  await expect(mark(page, "fahren")).toHaveAccessibleDescription("In progress. fahren: Updating card...");

  save();

  await expect(mark(page, "fahren")).toHaveAccessibleDescription("Completed. fahren: Done");
  // The dialog has grown by its button "Close", which moved the mark.
  await expect(closeButton(page)).toBeVisible();
  await mark(page, "fahren").hover();
  await expect(hint("fahren: Done")).toBeVisible();
});

test("names the steps of a grammar card", async ({ page }) => {
  await createVoices([germanVoice]);
  await createGrammarA1();
  await createGrammarCard({ ...hundLaeuft, readiness: "REVIEWED" });
  await holdSpeech("Der Hund läuft schnell.");
  const save = await holdSaving(page);
  const hint = (step: string) => page.getByText(`Der Hund [läuft] schnell.: ${step}`, { exact: true });
  const markOfCard = mark(page, "Der Hund [läuft] schnell.");

  await generateAudio(page, 1);
  await markOfCard.hover();

  await expect(hint("Generating audio...")).toBeVisible();
  await expect(markOfCard).toHaveAccessibleDescription(
    "In progress. Der Hund [läuft] schnell.: Generating audio...",
  );

  await releaseSpeech("Der Hund läuft schnell.");

  await expect(hint("Updating card...")).toBeVisible();
  await expect(markOfCard).toHaveAccessibleDescription("In progress. Der Hund [läuft] schnell.: Updating card...");

  save();

  await expect(markOfCard).toHaveAccessibleDescription("Completed. Der Hund [läuft] schnell.: Done");
  // The dialog has grown by its button "Close", which moved the mark.
  await expect(closeButton(page)).toBeVisible();
  await markOfCard.hover();
  await expect(hint("Done")).toBeVisible();
});

test("cuts a long text in the hint", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed(fahren);
  await holdSpeech("fahren");
  await holdSpeech("Wir fahren morgen mit dem Zug nach Berlin.");

  await generateAudio(page, 1);
  await mark(page, "fahren").hover();
  await releaseSpeech("Wir fahren morgen mit dem Zug nach Berlin.");

  await expect(page.getByText('fahren: Generated "Wir fahren morgen mit dem Zug ..."', { exact: true })).toBeVisible();

  await releaseSpeech("fahren");

  await expectSuccess(page, 1);
});

test("counts running and waiting texts", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await createReviewed({ ...sprechen, examples: [], due: daysAgo(1) });
  await holdSpeech(testVoiceDe.id);
  await holdSpeech(testVoiceHu.id);

  await generateAudio(page, 2);

  await expectAudioCalls(page, 3, 1);
  await expect(mark(page, "verstehen")).toHaveAccessibleDescription(/^In progress\./);
  await expect(mark(page, "sprechen")).toHaveAccessibleDescription("Waiting. sprechen: Queued");
  await mark(page, "sprechen").hover();
  await expect(page.getByText("sprechen: Queued", { exact: true })).toBeVisible();

  await releaseSpeech(testVoiceDe.id);
  await releaseSpeech(testVoiceHu.id);

  await expect(finished(page, "2 / 2")).toBeVisible();
  await expectAudioCalls(page, 0, 0);
});

test("reads one text after the other", async ({ page }) => {
  await createVoices([germanVoice]);
  await setAudioLimits({ maxConcurrent: 1 });
  await createMorgenAndAbend();
  await refuseSpeech(["Guten Morgen!"]);
  await holdSpeech("Guten Morgen!");
  await holdSpeech("Guten Abend!");

  await generateAudio(page, 2);

  await expectAudioCalls(page, 1, 0);
  await letWaitingTextsTryAgain(page);
  expect(await textsAsked()).toEqual(["Guten Morgen!"]);
  await expectAudioCalls(page, 1, 0);
  await expect(mark(page, "Guten Abend!")).toHaveAccessibleDescription("Waiting. Guten Abend!: Queued");

  await releaseSpeech("Guten Morgen!");

  await expect.poll(textsAsked).toEqual(["Guten Morgen!", "Guten Abend!"]);
  await expect(mark(page, "Guten Abend!")).toHaveAccessibleDescription(/^In progress\./);

  await releaseSpeech("Guten Abend!");

  await expectSuccess(page, 1);
});

test("reads all texts at once without a maximum", async ({ page }) => {
  await createBothVoices();
  await setAudioLimits({ maxConcurrent: 0 });
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await createReviewed({ ...sprechen, examples: [], due: daysAgo(1) });
  await holdSpeech(testVoiceDe.id);
  await holdSpeech(testVoiceHu.id);

  await generateAudio(page, 2);

  await expectAudioCalls(page, 6, 0);
  await expect(mark(page, "verstehen")).toHaveAccessibleDescription(/^In progress\./);
  await expect(mark(page, "sprechen")).toHaveAccessibleDescription(/^In progress\./);

  await releaseSpeech(testVoiceDe.id);
  await releaseSpeech(testVoiceHu.id);

  await expectSuccess(page, 2);
});

test("two windows share the maximum", async ({ page, context }) => {
  await createVoices([germanVoice]);
  await setAudioLimits({ maxConcurrent: 1 });
  await createReviewedSentences(morgen);
  await refuseSpeech(["Guten Morgen!"]);
  const second = await context.newPage();
  await openReviewPage(page);
  await openReviewPage(second);

  // The first window's text is held back by its text alone, and the second one's by its voice, too.
  await holdSpeech("Guten Morgen!");
  await generateButton(page).click();
  await expect.poll(textsAsked).toEqual(["Guten Morgen!"]);
  await holdSpeech(testVoiceDe.id);
  await generateButton(second).click();

  await expectAudioCalls(page, 1, 0);
  await letWaitingTextsTryAgain(second);
  await expectAudioCalls(second, 0, 0);
  await expect(mark(second, "Guten Morgen!")).toHaveAccessibleDescription("Waiting. Guten Morgen!: Queued");
  expect(await textsAsked()).toEqual(["Guten Morgen!"]);

  await releaseSpeech("Guten Morgen!");

  await expect(mark(page, "Guten Morgen!")).toHaveAccessibleDescription(/^Failed\./);
  await expectAudioCalls(second, 1, 0);
  await expect.poll(textsAsked).toEqual(["Guten Morgen!", "Guten Morgen!"]);

  await refuseSpeech([]);
  await releaseSpeech(testVoiceDe.id);

  await expectSuccess(second, 1);
});

test("the third card waits for the next minute", async ({ page }) => {
  test.setTimeout(150_000);
  // Texts of the tests before count for a minute.
  await restart("server");
  await createVoices([germanVoice]);
  await setAudioLimits({ perMinute: 2 });
  await createReviewedSentences(morgen, abend, nacht);

  await generateAudio(page, 3);

  await expect(finished(page, "2 / 3")).toBeVisible();
  await letWaitingTextsTryAgain(page);
  await expect(finished(page, "2 / 3")).toBeVisible();
  await expectAudioCalls(page, 0, 0);
  await expect(mark(page, "Gute Nacht!")).toHaveAccessibleDescription("Waiting. Gute Nacht!: Queued");
  expect(await textsAsked()).toEqual(["Guten Morgen!", "Guten Abend!"]);

  await expect(finished(page, "3 / 3")).toBeVisible({ timeout: nextMinute });

  await expectSuccess(page, 3);
  await expect(failures(page)).toHaveCount(0);
  expect(await textsAsked()).toEqual(["Guten Morgen!", "Guten Abend!", "Gute Nacht!"]);
  await expectAMinuteApart(3);
});

test("a text of a card waits for the next minute", async ({ page }) => {
  test.setTimeout(150_000);
  // Texts of the tests before count for a minute.
  await restart("server");
  await createVoices([germanVoice]);
  await setAudioLimits({ perMinute: 1 });
  await createReviewed({ id: "haus", word: "Haus", examples: [{ german: "Das Haus ist groß.", chosen: true }] });

  await generateAudio(page, 1);

  await expectAudioCalls(page, 0, 1);
  await letWaitingTextsTryAgain(page);
  await expectAudioCalls(page, 0, 1);
  await expect(finished(page, "0 / 1")).toBeVisible();
  await expect(mark(page, "Haus")).toHaveAccessibleDescription(/^In progress\./);
  expect(await textsAsked()).toHaveLength(1);

  await expect(finished(page, "1 / 1")).toBeVisible({ timeout: nextMinute });

  expect(await readiness("haus")).toBe("READY");
  expect(await readTexts("haus")).toEqual([
    ["Das Haus ist groß.", "de"],
    ["Haus", "de"],
  ]);
  await expectAMinuteApart(2);
});

test("a refused text counts for the minute", async ({ page }) => {
  test.setTimeout(150_000);
  // Texts of the tests before count for a minute.
  await restart("server");
  await createVoices([germanVoice]);
  await setAudioLimits({ perMinute: 1 });
  await createMorgenAndAbend();
  await refuseSpeech(["Guten Morgen!"]);

  await generateAudio(page, 2);
  await expect.poll(textsAsked, { intervals: [50] }).toEqual(["Guten Morgen!"]);
  // A refused text is not in the usage log.
  const refusedAt = Date.now();

  await expect(mark(page, "Guten Morgen!")).toHaveAccessibleDescription(/^Failed\./);
  await letWaitingTextsTryAgain(page);
  await expect(mark(page, "Guten Abend!")).toHaveAccessibleDescription("Waiting. Guten Abend!: Queued");
  expect(await textsAsked()).toEqual(["Guten Morgen!"]);

  await expect(mark(page, "Guten Abend!")).toHaveAccessibleDescription(/^Completed\./, { timeout: nextMinute });

  const [readAt] = await audioCallTimes();
  expect(readAt.getTime() - refusedAt).toBeGreaterThanOrEqual(60_000);
});

test("a preview is heard while cards wait", async ({ page, context }) => {
  // Texts of the tests before count for a minute.
  await restart("server");
  await createVoices([germanVoice]);
  await setAudioLimits({ perMinute: 1, maxConcurrent: 1 });
  await createReviewed({ id: "haus", word: "Haus" });
  await createReviewed({ id: "hund", word: "Hund" });
  await generateAudio(page, 2);
  await expect(finished(page, "1 / 2")).toBeVisible();
  const waiting = marks(page).and(page.getByRole("button", { description: /^Waiting\./ }));
  await expect(waiting).toHaveCount(1);

  const voicesPage = await context.newPage();
  const { heard } = await listen(voicesPage);
  await voicesPage.goto("/settings/voices");
  const word = await voicesPage
    .getByRole("region", { name: "Preview", exact: true })
    .getByRole("group", { name: "DE", exact: true })
    .getByRole("heading")
    .innerText();
  await voicesPage.getByRole("button", { name: "Preview voice", exact: true }).click();

  // Within the 5 seconds that checks wait at most.
  await expectHeard(heard, [{ voiceId: 1, text: word }]);
  await expect(waiting).toHaveCount(1);
});

test("a preview takes no turn from the cards", async ({ page }) => {
  // Texts of the tests before count for a minute.
  await restart("server");
  await createVoices([germanVoice]);
  await setAudioLimits({ perMinute: 1 });
  await createReviewed({ id: "haus", word: "Haus" });
  const { heard } = await listen(page);
  await page.goto("/settings/voices");
  await page.getByRole("button", { name: "Preview voice", exact: true }).click();
  await expectHeard(heard, [{ voiceId: 1, text: "Haus", state: "ended" }]);

  await generateAudio(page, 1);

  await expect(notification(page, "Audio generated successfully for 1 card!")).toBeVisible({ timeout: 10_000 });
});

test("a card beyond the daily limit fails", async ({ page }) => {
  await createVoices([germanVoice]);
  await setAudioLimits({ daily: 3 });
  await rememberAudioCalls(1);
  await createMorgenAndAbend();
  await page.goto(reviewAddress);
  await expect(generateButton(page)).toHaveText("Generate audio for 2 cards");
  // Read for a preview in another tab.
  await rememberAudioCalls(1);

  await generateButton(page).click();

  await expectSuccess(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  await expect(mark(page, "Guten Morgen!")).toHaveAccessibleDescription("Completed. Guten Morgen!: Done");
  const hint = "Guten Abend!: Error - Daily audio generation limit of 3 reached";
  await expect(mark(page, "Guten Abend!")).toHaveAccessibleDescription(`Failed. ${hint}`);
  await mark(page, "Guten Abend!").hover();
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
  expect(await readiness("morgen")).toBe("READY");
  expect(await readiness("abend")).toBe("REVIEWED");
  expect(await cardAudio("abend")).toEqual([]);
  expect(await audioCallTimes()).toHaveLength(3);
});

test("a refused text leaves room in the daily limit", async ({ page }) => {
  await createVoices([germanVoice]);
  await setAudioLimits({ daily: 2 });
  await createMorgenAndAbend();
  await refuseSpeech(["Guten Morgen!"]);
  await page.goto(reviewAddress);
  await expect(generateButton(page)).toHaveText("Generate audio for 2 cards");
  // Read for a preview in another tab.
  await rememberAudioCalls(1);

  await generateButton(page).click();

  await expect(mark(page, "Guten Morgen!")).toHaveAccessibleDescription(
    "Failed. Guten Morgen!: Error - Audio generation failed",
  );
  await expect(mark(page, "Guten Abend!")).toHaveAccessibleDescription("Completed. Guten Abend!: Done");
  expect(await audioCallTimes()).toHaveLength(2);
});

test("makes audio that just fits the daily limit", async ({ page }) => {
  await createBothVoices();
  await setAudioLimits({ daily: 5 });
  await rememberAudioCalls(1);
  await createReviewed(verstehen);

  await openReviewPage(page);

  await expectAvailable(page, 1);

  await generateButton(page).click();

  await expectSuccess(page, 1);
  expect(await audioCallTimes()).toHaveLength(5);
});

test("offers no audio when one text is too many", async ({ page }) => {
  await createBothVoices();
  await setAudioLimits({ daily: 5 });
  await rememberAudioCalls(2);
  await createReviewed(verstehen);

  await openReviewPage(page);

  await expectLimitReached(page, 1, "Daily audio limit reached (2/5 used, 4 needed)");
});

test("needs room only for texts that would be read", async ({ page }) => {
  await createVoices([germanVoice]);
  await setFrontAudio(false);
  await setAudioLimits({ daily: 2 });
  await rememberAudioCalls(2);
  await createReviewed({
    ...haus,
    examples: [{ german: "Das Haus ist groß.", hungarian: "A ház nagy.", chosen: true }],
  });
  await createCardAudio({ cardId: "haus-haz", text: "Haus", language: "de" });
  await createReviewed(hund);

  await openReviewPage(page);

  await expectLimitReached(page, 2, "Daily audio limit reached (2/2 used, 2 needed)");
});

test("the daily limit counts audio calls since midnight UTC", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewedSentences(morgen);
  const midnight = new Date(new Date().setUTCHours(0, 0, 0, 0));
  const lastMinuteOfYesterday = new Date(midnight.getTime() - 60_000);
  const reading = { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION", createdAt: lastMinuteOfYesterday };
  const picture = { model: "gpt-image-2.6-flare-medium", type: "IMAGE", task: "IMAGE_GENERATION" };
  await rememberCalls([
    reading,
    reading,
    { model: "gpt-transcribe", type: "AUDIO", task: "TRANSCRIPTION", createdAt: midnight },
    ...Array(10).fill({ model: "gpt-5.6-sol", createdAt: midnight }),
    ...Array(3).fill({ ...picture, createdAt: midnight }),
  ]);

  await setAudioLimits({ daily: 2 });
  await openReviewPage(page);

  await expectAvailable(page, 1);

  await setAudioLimits({ daily: 1 });
  await openReviewPage(page);

  await expectLimitReached(page, 1, "Daily audio limit reached (1/1 used, 1 needed)");
});

test("checks the daily limit again after making audio", async ({ page }) => {
  await createBothVoices();
  await setAudioLimits({ daily: 4 });
  await createReviewed({ ...haus, due: daysAgo(2) });
  await createReviewed({ ...hund, due: daysAgo(1) });
  await refuseSpeech(["kutya"]);

  await generateAudio(page, 2);
  await closeDialog(page);

  await expectLimitReached(page, 1, "Daily audio limit reached (3/4 used, 2 needed)");
});

for (const { way, makeRoom } of [
  { way: "raising the daily limit", makeRoom: (page: Page) => setDailyLimit(page, 3) },
  { way: "removing the daily limit", makeRoom: (page: Page) => setDailyLimit(page, 0) },
  { way: "clearing today's logs", makeRoom: clearTodaysLogs },
]) {
  test(`${way} makes room for audio`, async ({ page }) => {
    await createVoices([germanVoice]);
    await setAudioLimits({ daily: 2 });
    await rememberAudioCalls(2);
    await createReviewedSentences(morgen);
    await openReviewPage(page);
    await expectLimitReached(page, 1, "Daily audio limit reached (2/2 used, 1 needed)");

    await makeRoom(page);
    await openReviewPage(page, goWithinApp);

    await expectAvailable(page, 1);
  });
}

/** Sets the daily limit on the Voices page, without reloading the app. */
async function setDailyLimit(page: Page, limit: number): Promise<void> {
  await goWithinApp(page, "/settings/voices");
  const dailyLimit = page.getByRole("spinbutton", { name: "Audio daily limit", exact: true });
  await dailyLimit.fill(String(limit));
  await dailyLimit.blur();
  await expect.poll(async () => (await storedLimits())["audio-daily-limit"]).toBe(limit);
}

/** Clears the calls of today on the Model Usage page, without reloading the app. */
async function clearTodaysLogs(page: Page): Promise<void> {
  await goWithinApp(page, "/model-usage");
  await chooseOption(page, page.getByRole("combobox", { name: "Filter by date", exact: true }), "Today");
  await page.getByRole("button", { name: "Clear logs", exact: true }).click();
  await expect.poll(rememberedCalls).toEqual([]);
}

test("the dialog stays until all cards are finished", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus" });
  await holdSpeech(testVoiceDe.id);
  await generateAudio(page, 1);
  await expect(mark(page, "Haus")).toHaveAccessibleDescription(/^In progress\./);

  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);

  await expect(audioDialog(page)).toBeVisible();
  await expect(closeButton(page)).toHaveCount(0);

  await releaseSpeech(testVoiceDe.id);

  await expectSuccess(page, 1);
  await expect(closeButton(page)).toBeVisible();

  await closeButton(page).click();

  await expect(audioDialog(page)).toHaveCount(0);
});

test("the button is gone after all audio was made", async ({ page }) => {
  await createBothVoices();
  await createReviewed(verstehen);
  await createReviewed(sprechen);

  await generateAudio(page, 2);

  await expectSuccess(page, 2);
  await expect(failures(page)).toHaveCount(0);

  await closeDialog(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("a card that failed can be tried again", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ ...haus, due: daysAgo(2) });
  await createReviewed({ ...hund, due: daysAgo(1) });
  await refuseSpeech(["kutya"]);

  await generateAudio(page, 2);

  await expectSuccess(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  await expect(finished(page, "1 / 2")).toBeVisible();
  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Completed. Haus: Done");
  await expect(mark(page, "Hund")).toHaveAccessibleDescription("Failed. Hund: Error - Audio generation failed");
  await mark(page, "Hund").hover();
  await expect(page.getByText("Hund: Error - Audio generation failed", { exact: true })).toBeVisible();
  expect(await readiness("haus-haz")).toBe("READY");
  expect(await readiness("hund-kutya")).toBe("REVIEWED");
  expect(await cardAudio("hund-kutya")).toEqual([]);

  await closeDialog(page);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");

  await refuseSpeech([]);
  await generateButton(page).click();

  await expect(finished(page, "1 / 1")).toBeVisible();
  expect(await readTexts("hund-kutya")).toEqual([
    ["Hund", "de"],
    ["kutya", "hu"],
  ]);
  expect(await readiness("hund-kutya")).toBe("READY");

  await closeDialog(page);

  await expect(generateButton(page)).toHaveCount(0);
});

test("one provider refuses and the other still reads", async ({ page }) => {
  await createVoicesOfBothProviders();
  await createMorgenAndAbend();
  await refuseSpeech([kore.id]);

  await generateAudio(page, 2);

  await expectSuccess(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  expect(await readers("morgen")).toEqual([["Guten Morgen!", testVoiceDe.id]]);
  expect(await readiness("morgen")).toBe("READY");
  expect(await cardAudio("abend")).toEqual([]);
  expect(await readiness("abend")).toBe("REVIEWED");
});

test("a voice whose model is not offered fails its card", async ({ page }) => {
  await createVoices([
    { voiceId: multilingualVoice.id, displayName: "Voice D", model: "eleven_v1" },
    { ...germanVoice, model: "eleven_v4" },
  ]);
  await createMorgenAndAbend();

  await generateAudio(page, 2);

  await expectSuccess(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  await mark(page, "Guten Morgen!").hover();
  await expect(page.getByText("Guten Morgen!: Error - Audio generation failed", { exact: true })).toBeVisible();
  expect(await readers("abend")).toEqual([["Guten Abend!", testVoiceDe.id]]);
  expect(await readiness("abend")).toBe("READY");
  expect(await cardAudio("morgen")).toEqual([]);
  expect(await readiness("morgen")).toBe("REVIEWED");
  expect((await aiRequests()).map(({ body }) => body.text)).toEqual(["Guten Abend!"]);
  expect(await rememberedCalls()).toHaveLength(1);
});

test("a failed card keeps the audio it had", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({
    id: "haus",
    word: "Haus",
    examples: [{ german: "Wir kaufen ein Haus." }, { german: "Das Haus ist groß.", chosen: true }],
  });
  await createCardAudio({ cardId: "haus", text: "Haus", language: "de" });
  await createCardAudio({ cardId: "haus", text: "Wir kaufen ein Haus.", language: "de" });
  const before = await cardAudio("haus");
  await refuseSpeech(["Das Haus ist groß."]);

  await generateAudio(page, 1);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toHaveAttribute("data-type", "error");
  await expect(notification(page, "Audio generated successfully")).toHaveCount(0);
  expect(await readiness("haus")).toBe("REVIEWED");
  expect(await readTexts("haus")).toEqual([
    ["Haus", "de"],
    ["Wir kaufen ein Haus.", "de"],
  ]);
  expect(await cardAudio("haus")).toEqual(before);
  await expectPlayable(page, "haus");
});

test("tells why cards could not be saved", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus", due: daysAgo(2) });
  await createReviewed({ id: "hund", word: "Hund", due: daysAgo(1) });
  await page.route(/\/api\/card\/audio\?.*\bid=haus\b/, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await page.goto(reviewAddress);
  await expect(generateButton(page)).toHaveText("Generate audio for 2 cards");
  await deleteCard("hund");

  await generateButton(page).click();

  await expect(notification(page, "Failed to generate audio for 2 cards.")).toHaveAttribute("data-type", "error");
  await expect(notification(page, "Audio generated successfully")).toHaveCount(0);
  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Failed. Haus: Error - Service unavailable");
  await expect(mark(page, "Hund")).toHaveAccessibleDescription("Failed. Hund: Error - The card no longer exists");
  await mark(page, "Haus").hover();
  await expect(page.getByText("Haus: Error - Service unavailable", { exact: true })).toBeVisible();
  await mark(page, "Hund").hover();
  await expect(page.getByText("Hund: Error - The card no longer exists", { exact: true })).toBeVisible();
  expect(await readiness("haus")).toBe("REVIEWED");
  expect(await cardAudio("haus")).toEqual([]);
});

test("tells any failure of reading alike", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus" });
  await page.route("**/api/voices/readings", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await generateAudio(page, 1);

  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Failed. Haus: Error - Audio generation failed");
});

test("names billing as the reason of a card's failure", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus" });
  await refuseWork(testVoiceDe.id, billingRefusals.ElevenLabs.quota_exceeded);

  await generateAudio(page, 1);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toHaveAttribute("data-type", "error");
  const hint = `Haus: Error - ${billingReason("ElevenLabs")}`;
  await expect(mark(page, "Haus")).toHaveAccessibleDescription(`Failed. ${hint}`);
  await mark(page, "Haus").hover();
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
  expect(await readiness("haus")).toBe("REVIEWED");
  expect(await cardAudio("haus")).toEqual([]);

  await closeDialog(page);

  await expect(billingAlert(page, "ElevenLabs")).toBeVisible();
});

test("names billing when another text of the card failed for an ordinary reason", async ({ page }) => {
  const sentence = "Das Haus ist groß.";
  await createBothVoices();
  await createReviewed({ ...haus, examples: [{ german: sentence, chosen: true }] });
  await refuseSpeech(["Haus", sentence]);
  await refuseWork("ház", billingRefusals.ElevenLabs.quota_exceeded);
  for (const text of ["Haus", "ház", sentence]) await holdSpeech(text);

  await generateAudio(page, 1);
  await expectAudioCalls(page, 3, 0);
  // An ordinary failure comes before the billing refusal, and another one after it.
  await releaseSpeech("Haus");
  await expectAudioCalls(page, 2, 0);
  await releaseSpeech("ház");
  await expectAudioCalls(page, 1, 0);
  await releaseSpeech(sentence);

  await expect(mark(page, "Haus")).toHaveAccessibleDescription(
    `Failed. Haus: Error - ${billingReason("ElevenLabs")}`,
  );
  expect(await readiness("haus-haz")).toBe("REVIEWED");
  expect(await cardAudio("haus-haz")).toEqual([]);
});

test("reads no further texts of a card that failed", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ ...verstehen, due: daysAgo(2) });
  await createReviewed({ id: "haus", word: "Haus", due: daysAgo(1) });
  await refuseSpeech(["verstehen"]);
  for (const text of ["verstehen", "érteni", "Ich verstehe Deutsch."]) await holdSpeech(text);

  await generateAudio(page, 2);
  await expectAudioCalls(page, 3, 1);
  await releaseSpeech("verstehen");

  // The next card gets its turn while the first one still waits for the texts being read.
  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Completed. Haus: Done");
  await expect(mark(page, "verstehen")).toHaveAccessibleDescription(/^In progress\./);

  await releaseSpeech("érteni");
  await releaseSpeech("Ich verstehe Deutsch.");

  await expect(mark(page, "verstehen")).toHaveAccessibleDescription(
    "Failed. verstehen: Error - Audio generation failed",
  );
  await expect(closeButton(page)).toBeVisible();
  expect((await aiRequests()).map(({ body }) => body.text).toSorted()).toEqual([
    "Haus",
    "Ich verstehe Deutsch.",
    "verstehen",
    "érteni",
  ]);
});

test("a card fails while the voice of the speaker's gender is disabled", async ({ page }) => {
  await createVoices([germanVoice, { voiceId: testVoiceHu.id, gender: "female", isEnabled: false }]);
  await createGrammarA1();
  await createGrammarCard({ ...ichBinMutter, id: "missing-voice", readiness: "REVIEWED" });

  await generateAudio(page, 1);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toHaveAttribute("data-type", "error");
  await expect(notification(page, "Batch audio creation failed")).toHaveCount(0);
  const hint = "Ich bin Mutter.: Error - No enabled female voice configured for language: de";
  await expect(mark(page, "Ich bin Mutter.")).toHaveAccessibleDescription(`Failed. ${hint}`);
  await mark(page, "Ich bin Mutter.").hover();
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
  expect(await readiness("missing-voice")).toBe("REVIEWED");
  expect(await cardAudio("missing-voice")).toEqual([]);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);

  await closeDialog(page);
  await page.goto("/settings/voices");
  await page
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name: "Test Voice HU", exact: true }) })
    .getByRole("switch", { name: "Enable voice", exact: true })
    .click();
  await expect.poll(async () => (await rememberedVoices()).map(({ isEnabled }) => isEnabled)).toEqual([true, true]);
  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readers("missing-voice")).toEqual([["Ich bin Mutter.", testVoiceHu.id]]);
  expect(await readiness("missing-voice")).toBe("READY");
});

test("a card without a Hungarian voice for its speaker fails before it is read", async ({ page }) => {
  await createVoices([
    { ...germanVoice, gender: "male" },
    { ...hungarianVoice, gender: "female" },
  ]);
  await createVocabularyCard({
    id: "vater-apa",
    readiness: "REVIEWED",
    word: "Vater",
    hungarian: "apa",
    examples: [{ german: "Ich bin Vater.", hungarian: "Apa vagyok.", speaker: "MALE", chosen: true }],
    due: daysAgo(2),
  });
  await createCardAudio({ cardId: "vater-apa", text: "Vater", language: "de", voiceId: testVoiceDe.id });
  const existing = await cardAudio("vater-apa");
  await createVocabularyCard({ ...haus, readiness: "REVIEWED", due: daysAgo(1) });

  await generateAudio(page, 2);

  await expectSuccess(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toHaveAttribute("data-type", "error");
  const hint = "Vater: Error - No enabled male voice configured for language: hu";
  await expect(mark(page, "Vater")).toHaveAccessibleDescription(`Failed. ${hint}`);
  await mark(page, "Vater").hover();
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
  expect(await readiness("vater-apa")).toBe("REVIEWED");
  expect(await cardAudio("vater-apa")).toEqual(existing);
  expect(await readiness("haus-haz")).toBe("READY");
  expect(await readTexts("haus-haz")).toEqual([
    ["Haus", "de"],
    ["ház", "hu"],
  ]);
  expect(await rememberedCalls()).toHaveLength(2);
});

test("names German when both languages lack a voice for the speaker", async ({ page }) => {
  await createBothVoices();
  await createSpeechA1();
  await createSentenceCard({ ...ichBinMutter, id: "mutter", readiness: "REVIEWED" });

  await generateAudio(page, 1);

  const hint = "Ich bin Mutter.: Error - No enabled female voice configured for language: de";
  await expect(mark(page, "Ich bin Mutter.")).toHaveAccessibleDescription(`Failed. ${hint}`);
  await mark(page, "Ich bin Mutter.").hover();
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
});

test("needs no Hungarian voice for the speaker while front audio is off", async ({ page }) => {
  await setFrontAudio(false);
  await createVoices([
    { ...germanVoice, gender: "female" },
    { ...hungarianVoice, gender: "male" },
  ]);
  await createSpeechA1();
  await createSentenceCard({ ...ichBinMutter, id: "mutter", readiness: "REVIEWED" });

  await generateAudio(page, 1);

  await expectSuccess(page, 1);
  expect(await readers("mutter")).toEqual([["Ich bin Mutter.", testVoiceDe.id]]);
  expect(await readiness("mutter")).toBe("READY");
});

test("makes nothing without a Hungarian voice", async ({ page }) => {
  await createVoices([
    { ...germanVoice, displayName: "Enabled German Voice" },
    { voiceId: testVoiceHu.id, language: "hu", displayName: "Disabled Hungarian Voice", isEnabled: false },
  ]);
  await createReviewed(ichVerstehe);

  await generateAudio(page, 1);

  await expectNothingMade(page, "No enabled voice configurations for languages: hu");
  await expect(finished(page, "0 / 1")).toBeVisible();
  expect(await readiness("verstehen-erteni")).toBe("REVIEWED");
  expect(await cardAudio("verstehen-erteni")).toEqual([]);

  await closeDialog(page);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
});

test("makes nothing without any voice", async ({ page }) => {
  await createReviewed(haus);

  await generateAudio(page, 1);

  await expectNothingMade(page, "No enabled voice configurations for languages: de, hu");
});

test("needs a voice also for a text that has audio", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed(haus);
  await createCardAudio({ cardId: "haus-haz", text: "ház", language: "hu" });
  const before = await cardAudio("haus-haz");

  await generateAudio(page, 1);

  await expectNothingMade(page, "No enabled voice configurations for languages: hu");
  expect(await readiness("haus-haz")).toBe("REVIEWED");
  expect(await cardAudio("haus-haz")).toEqual(before);
});

test("makes nothing when the voices cannot be loaded", async ({ page }) => {
  await createBothVoices();
  await createReviewed(haus);
  await failVoices();

  await generateAudio(page, 1);

  await expectNothingMade(page, "Failed to fetch voice configurations");
  expect(await readiness("haus-haz")).toBe("REVIEWED");
  expect(await cardAudio("haus-haz")).toEqual([]);

  await closeDialog(page);

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");

  await offerVoices(accountVoices);
  await generateButton(page).click();

  await expectSuccess(page, 1);
  expect(await readTexts("haus-haz")).toEqual([
    ["Haus", "de"],
    ["ház", "hu"],
  ]);
  expect(await readiness("haus-haz")).toBe("READY");
});

test("makes nothing when the voices are refused for billing reasons", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus" });
  await openReviewPage(page);
  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await expect(billingAlertHeadings(page)).toHaveCount(0);
  await refuseWork("voices", billingRefusals.ElevenLabs.quota_exceeded);

  await generateButton(page).click();

  await expectNothingMade(page, "Failed to fetch voice configurations");
  expect(await readiness("haus")).toBe("REVIEWED");
  expect(await cardAudio("haus")).toEqual([]);

  await closeDialog(page);

  await expect(billingAlert(page, "ElevenLabs")).toBeVisible();
});

test("reloading ends the work and keeps finished cards", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus", due: daysAgo(2) });
  await createReviewed({ id: "hund", word: "Hund", due: daysAgo(1) });
  const before = await getCard("hund");
  await holdSpeech("Hund");
  await generateAudio(page, 2);
  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Completed. Haus: Done");
  await expect(mark(page, "Hund")).toHaveAccessibleDescription(/^In progress\./);
  await expect.poll(aiRequests).toHaveLength(2);

  await page.reload();

  await expect(generateButton(page)).toHaveText("Generate audio for 1 cards");
  await expect(audioDialog(page)).toHaveCount(0);

  await releaseSpeech("Hund");
  // The call goes on without the learner and is logged once it is answered.
  await expect.poll(rememberedCalls).toHaveLength(2);

  expect(await readiness("haus")).toBe("READY");
  expect(await readTexts("haus")).toEqual([["Haus", "de"]]);
  expect(await getCard("hund")).toEqual(before);
  expect(await cardAudio("hund")).toEqual([]);
});

test("reloading gives up the cards that wait", async ({ page }) => {
  test.setTimeout(180_000);
  // Texts of the tests before count for a minute.
  await restart("server");
  await createVoices([germanVoice]);
  await setAudioLimits({ perMinute: 1 });
  await createMorgenAndAbend();
  const abendWaits = page.waitForRequest(
    (request) => request.url().endsWith("/api/voices/readings") && request.postData()!.includes("Guten Abend!"),
  );
  await generateAudio(page, 2);
  await expect(mark(page, "Guten Morgen!")).toHaveAccessibleDescription(/^Completed\./);
  await abendWaits;

  await page.reload();
  // A fixed time, because nothing may happen in it: the limit allows the second text after one minute.
  await page.waitForTimeout(120_000);

  expect(await textsAsked()).toEqual(["Guten Morgen!"]);
  expect(await rememberedCalls()).toHaveLength(1);
  expect(await readiness("morgen")).toBe("READY");
  expect(await readiness("abend")).toBe("REVIEWED");
  expect(await cardAudio("abend")).toEqual([]);
});

test("going to another page ends the work without a message", async ({ page }) => {
  await createVoices([germanVoice]);
  await createReviewed({ id: "haus", word: "Haus", due: daysAgo(2) });
  await createReviewed({ id: "hund", word: "Hund", due: daysAgo(1) });
  await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Review cards", exact: true }).click();
  await holdSpeech("Hund");
  await generateButton(page).click();
  await expect(mark(page, "Haus")).toHaveAccessibleDescription("Completed. Haus: Done");
  await expect.poll(aiRequests).toHaveLength(2);

  await page.goBack();

  // The home page counts the card completed before.
  await expect(
    page
      .getByRole("link", { name: "Goethe A1", exact: true })
      .getByRole("listitem", { name: "New", exact: true }),
  ).toHaveText("1");
  await releaseSpeech("Hund");
  await expect.poll(rememberedCalls).toHaveLength(2);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
  expect(await readiness("hund")).toBe("REVIEWED");
  expect(await cardAudio("hund")).toEqual([]);
});

test("shows the audio calls in the usage log", async ({ page }) => {
  await createBothVoices();
  await createReviewed({ ...verstehen, id: "verstehen" });

  await generateAudio(page, 1);
  await expectSuccess(page, 1);
  await page.goto("/model-usage");

  const call = { Type: "AUDIO", Model: "eleven_v3", Operation: "Audio Generation" };
  // The texts are read at the same time, so they are logged in any order.
  await expect
    .poll(async () =>
      (
        await tableColumns(page.getByRole("table", { name: "Usage Logs", exact: true }), [
          "Type",
          "Model",
          "Operation",
          "Usage",
        ])
      ).toSorted((one, other) => parseInt(one.Usage) - parseInt(other.Usage)),
    )
    .toEqual([
      { ...call, Usage: "6 chars" },
      { ...call, Usage: "9 chars" },
      { ...call, Usage: "16 chars" },
      { ...call, Usage: "21 chars" },
    ]);
});

test("logs what was read for a card that failed", async ({ page }) => {
  await createBothVoices();
  await createReviewed(hund);
  await refuseSpeech(["kutya"]);

  await generateAudio(page, 1);

  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  expect(await rememberedUsage()).toMatchObject([{ type: "AUDIO", inputCharacters: 4 }]);
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  /** Every field, choice and button of the card. */
  const controls = (card: Locator) =>
    card
      .getByRole("textbox")
      .or(card.getByRole("combobox"))
      .or(card.getByRole("radio"))
      .or(card.getByRole("button"));

  /** Checks that the button and the counter are within the screen and that neither covers the other. */
  async function expectButtonAndCounter(page: Page): Promise<void> {
    await expect(generateButton(page)).toHaveText("Generate audio for 60 cards");
    await expect(counter(page)).toHaveText("4");
    await expect(generateButton(page)).toBeInViewport({ ratio: 1 });
    await expect(counter(page)).toBeInViewport({ ratio: 1 });
    await expectReadableTogether([generateButton(page), counter(page)]);
    expect((await edges(generateButton(page))).right).toBeLessThanOrEqual((await edges(counter(page))).left);
  }

  test("many cards fit a phone screen", async ({ page }) => {
    await createVoices([germanVoice]);
    for (const [index, word] of ["lernen", "gehen", "sehen", "sprechen"].entries()) {
      await createVocabularyCard({ id: word, readiness: "IN_REVIEW", word, due: daysAgo(4 - index) });
    }
    for (let number = 1; number <= 60; number++) {
      await createReviewed({ id: `wort-${number}`, word: `Wort ${number}` });
    }
    await page.goto(reviewAddress);
    await expectButtonAndCounter(page);

    await page.mouse.wheel(0, 100_000);

    const last = page.getByRole("article").last();
    await expect(last).toHaveAccessibleName("sprechen");
    await expect(controls(last).last()).toBeInViewport({ ratio: 1 });
    await expectButtonAndCounter(page);
    await expectNoSidewaysScrolling(page);
    for (const control of await controls(last).all()) {
      await control.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await expect(control).toBeInViewport({ ratio: 1 });
      const { top } = await edges(control);
      expect(top).toBeGreaterThanOrEqual((await edges(generateButton(page))).bottom);
      expect(top).toBeGreaterThanOrEqual((await edges(counter(page))).bottom);
    }

    await generateButton(page).tap();

    await expect(finished(page, "60 / 60")).toBeVisible({ timeout: 30_000 });
    await expectNoSidewaysScrolling(page);
    await expectNoSidewaysScrollingIn(audioDialog(page));
    await expect(closeButton(page)).toBeInViewport({ ratio: 1 });

    await closeButton(page).tap();

    await expect(audioDialog(page)).toHaveCount(0);
  });

  test("the daily limit's notice fits a phone screen", async ({ page }) => {
    await createVoices([germanVoice]);
    await setAudioLimits({ daily: 1 });
    await rememberAudioCalls(1);
    await createInReview({ id: "sehen", word: "sehen" });
    await createReviewedSentences(morgen);

    await openReviewPage(page);

    await expectLimitReached(page, 1, "Daily audio limit reached (1/1 used, 1 needed)");
    await expect(counter(page)).toHaveText("1");
    for (const element of [generateButton(page), limitReached(page), counter(page)]) {
      await expect(element).toBeInViewport({ ratio: 1 });
    }
    await expectReadableTogether([limitReached(page), counter(page)]);
    const button = await edges(generateButton(page));
    const notice = await edges(limitReached(page));
    const { left } = await edges(counter(page));
    expect(button.bottom).toBeLessThanOrEqual(notice.top);
    expect(button.right).toBeLessThanOrEqual(left);
    expect(notice.right).toBeLessThanOrEqual(left);
    // Both in the row that stays at the top, which is as high as without the notice.
    expect(notice.bottom - button.top).toBeLessThanOrEqual(56);
    await expectNoSidewaysScrolling(page);
  });
});
