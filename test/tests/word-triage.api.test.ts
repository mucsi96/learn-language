// The server's own checks of word triage sources: requests the app never sends.
import { expect, test } from "vitest";
import { aiRequests, answerDrafts, holdAnswers, releaseAnswers, translationRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  cardIds,
  createPdfSource,
  createWaitingWords,
  enableModels,
  getCard,
  getSource,
  knownWords,
  pdfSettings,
  rememberedCalls,
  sourceIds,
  waitingWordIds,
  waitingWords,
} from "../db.ts";
import { pdfSaying } from "../pdf-making.ts";
import { pod, restart } from "../pod.ts";
import { createWordTriage, createWordTriageA1 } from "../word-triage.ts";

const day = 24 * 60 * 60 * 1000;

/** Sends a request as the app does, from its own site, by default for a learner allowed to create decks. */
const sendFromApp = async (
  method: "GET" | "POST" | "PUT",
  path: string,
  {
    token = getAccessToken(),
    body,
    signal,
  }: { token?: string | Promise<string>; body?: unknown; signal?: AbortSignal } = {},
) =>
  fetch(`${pod.baseUrl}/api/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(body),
    signal,
  });

/** What both source dialogs send for a word triage source. */
const settings = {
  cardTypes: ["VOCABULARY"],
  languageLevel: "A1",
  cardLimit: 50,
  newCardLimit: 50,
  newCardIntroduction: "DIRECT",
  aiLanguage: "HUNGARIAN",
  typingPractice: false,
};

/** Asks to create a word triage source with the given name and settings. */
const addWordTriage = (name: string, changed: Record<string, unknown> = {}) =>
  sendFromApp("POST", "sources", { body: { ...settings, name, sourceType: "WORD_TRIAGE", ...changed } });

/** Asks to change the source word-triage-a1 to the given settings. */
const changeWordTriageA1 = (changed: Record<string, unknown>) =>
  sendFromApp("PUT", "source?id=word-triage-a1", { body: { ...settings, name: "Word Triage A1", ...changed } });

/** Asks for the words that wait at the source `sourceId`. */
const findWords = (sourceId: string, token?: string | Promise<string>) =>
  sendFromApp("GET", `word-triage?${new URLSearchParams({ sourceId })}`, { token });

/** Asks to upload a word list with the given words, without sentences, to the source `sourceId`. */
const uploadWords = (
  sourceId: string,
  words: { lemma: string; count: number }[],
  token?: string | Promise<string>,
) =>
  sendFromApp("POST", `word-triage?${new URLSearchParams({ sourceId })}`, {
    token,
    body: words.map((word) => ({ ...word, sentences: [] })),
  });

/** Asks to decide on the word `wordId` at the source `sourceId`, until `signal` ends the waiting for the answer. */
const decide = (
  decision: "KNOWN" | "LEARN",
  sourceId: string,
  wordId: number,
  { token, signal }: { token?: string | Promise<string>; signal?: AbortSignal } = {},
) =>
  sendFromApp("POST", `word-triage/decisions?${new URLSearchParams({ sourceId })}`, {
    token,
    body: { wordId, decision },
    signal,
  });

/** Makes "gpt-5.6-sol" the only enabled and primary model of Translation. */
const enableTranslation = () => enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);

test("accepts vocabulary cards only", async () => {
  await createWordTriageA1();
  const before = await getSource("word-triage-a1");

  for (const cardTypes of [["SPEECH"], ["VOCABULARY", "SPEECH"]]) {
    expect((await addWordTriage("Speech Word Triage", { cardTypes })).status).toBe(400);
    expect((await changeWordTriageA1({ cardTypes })).status).toBe(400);
  }
  expect(await sourceIds()).toEqual(["word-triage-a1"]);
  expect(await getSource("word-triage-a1")).toEqual(before);
  expect(before).toMatchObject({ sourceType: "WORD_TRIAGE", cardTypes: "VOCABULARY" });
});

test("has no pages and no typing practice", async () => {
  for (const unfit of [{ fileName: "Wortliste.pdf" }, { startPage: 2 }, { formatType: "FLOWING_TEXT" }]) {
    expect((await addWordTriage("Word Triage A1", unfit)).status).toBe(400);
  }
  expect(await sourceIds()).toEqual([]);

  const withoutTyping = { sourceType: "WORD_TRIAGE", cardTypes: "VOCABULARY", typingPractice: false };
  const withoutPages = { startPage: 1, formatType: null, fileNames: [] };

  expect((await addWordTriage("Word Triage A1", { typingPractice: true })).status).toBe(201);
  expect(await getSource("word-triage-a1")).toMatchObject(withoutTyping);
  expect(await pdfSettings("word-triage-a1")).toMatchObject(withoutPages);

  for (const unfit of [{ startPage: 2 }, { formatType: "FLOWING_TEXT" }]) {
    expect((await changeWordTriageA1({ name: "Roman A1", ...unfit })).status).toBe(400);
  }
  expect(await getSource("word-triage-a1")).toMatchObject({ name: "Word Triage A1" });

  expect((await changeWordTriageA1({ name: "Roman A1", typingPractice: true })).status).toBe(204);
  expect(await getSource("word-triage-a1")).toMatchObject({ name: "Roman A1", ...withoutTyping });
  expect(await pdfSettings("word-triage-a1")).toMatchObject(withoutPages);
});

test("refuses both without permission to create decks", async () => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }]);

  for (const refused of [
    await findWords("word-triage-a1", getReaderAccessToken()),
    await uploadWords("word-triage-a1", [{ lemma: "denken", count: 29 }], getReaderAccessToken()),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await waitingWords("word-triage-a1")).toMatchObject([{ word: "sehen" }]);
});

test("refuses sources that are not for word triage", async () => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("die Abfahrt") });

  const sehen = [{ lemma: "sehen", count: 3 }];

  for (const ofPdf of [
    await findWords("goethe-a1"),
    await uploadWords("goethe-a1", sehen),
    await decide("KNOWN", "goethe-a1", 1),
    await decide("LEARN", "goethe-a1", 1),
  ]) {
    expect(ofPdf.status).toBe(400);
    expect(await ofPdf.json()).toEqual({ error: "Only a word triage source can import words" });
  }
  expect(await waitingWords("goethe-a1")).toEqual([]);

  for (const unknown of [
    await findWords("no-such-source"),
    await uploadWords("no-such-source", sehen),
    await decide("KNOWN", "no-such-source", 1),
    await decide("LEARN", "no-such-source", 1),
  ]) {
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ error: "Not found" });
  }
});

test("refuses decisions without permission to create decks", async () => {
  await enableTranslation();
  await answerDrafts({ hungarian: { sehen: "látni" } });
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "sehen", count: 39 }]);
  const [sehen] = await waitingWordIds("word-triage-a1");

  for (const decision of ["KNOWN", "LEARN"] as const) {
    const refused = await decide(decision, "word-triage-a1", sehen, { token: getReaderAccessToken() });
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await waitingWordIds("word-triage-a1")).toEqual([sehen]);
  expect(await cardIds("word-triage-a1")).toEqual([]);
  expect(await knownWords()).toEqual([]);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("refuses decisions on words that do not wait at the source", async () => {
  await enableTranslation();
  await createWordTriageA1();
  await createWordTriage("serie", "Serie");
  await createWaitingWords("word-triage-a1", [{ word: "sehen", count: 39 }]);
  const [sehen] = await waitingWordIds("word-triage-a1");

  for (const decision of ["KNOWN", "LEARN"] as const) {
    for (const refused of [
      await decide(decision, "serie", sehen),
      await decide(decision, "word-triage-a1", sehen + 1),
    ]) {
      expect(refused.status).toBe(404);
      expect(await refused.json()).toEqual({ error: "Not found" });
    }
  }
  expect(await waitingWordIds("word-triage-a1")).toEqual([sehen]);
  expect(await knownWords()).toEqual([]);

  // An expired word waits no longer, also before it is deleted.
  await createWaitingWords("serie", [{ word: "denken" }], new Date(Date.now() - 15 * day));
  const [denken] = await waitingWordIds("serie");
  expect((await decide("KNOWN", "serie", denken)).status).toBe(404);
  expect((await decide("LEARN", "serie", denken)).status).toBe(404);
  // No model was asked about a word that does not wait.
  expect(await aiRequests()).toEqual([]);

  // Where it waits, the word is decided, and only once.
  const decisions = await Promise.all([1, 2].map(() => decide("KNOWN", "word-triage-a1", sehen)));
  expect(decisions.map(({ status }) => status).sort()).toEqual([204, 404]);
  expect(await waitingWordIds("word-triage-a1")).toEqual([]);
  expect(await knownWords()).toEqual([{ word: "sehen", hungarianTranslation: null }]);
});

test("makes a draft card of a word to learn", async () => {
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [
    {
      word: "Geschichte",
      wordType: "noun",
      article: "die",
      count: 25,
      sentences: [
        "Die Geschichte ist lang.",
        "Ich kenne die Geschichte.",
        "Er erzählt eine Geschichte.",
        "Das ist Geschichte.",
      ],
    },
  ]);
  const [geschichte] = await waitingWordIds("word-triage-a1");

  const withoutModel = await decide("LEARN", "word-triage-a1", geschichte);
  expect(withoutModel.status).toBe(409);
  expect(await withoutModel.json()).toEqual({ error: "No primary chat model configured for Translation" });

  await enableTranslation();
  await answerDrafts({
    hungarian: {
      Geschichte: " ",
      "Die Geschichte ist lang.": "A történet hosszú.",
      "Ich kenne die Geschichte.": "Ismerem a történetet.",
      "Er erzählt eine Geschichte.": "Elmesél egy történetet.",
    },
  });
  const untranslated = await decide("LEARN", "word-triage-a1", geschichte);
  expect(untranslated.status).toBe(502);
  expect(await untranslated.json()).toEqual({ error: "The word could not be translated" });
  expect(await waitingWordIds("word-triage-a1")).toEqual([geschichte]);
  expect(await cardIds("word-triage-a1")).toEqual([]);

  await answerDrafts({ hungarian: { Geschichte: "történet" } });
  const decidedAt = Date.now();
  expect((await decide("LEARN", "word-triage-a1", geschichte)).status).toBe(204);

  expect(await waitingWordIds("word-triage-a1")).toEqual([]);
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
  expect(Math.abs(card!.due.getTime() - decidedAt)).toBeLessThan(60_000);
  // No other translation or forms, no models, and not the list's word type and article.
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
  // One request for each time the model was asked.
  const texts = [
    "Geschichte",
    "Die Geschichte ist lang.",
    "Ich kenne die Geschichte.",
    "Er erzählt eine Geschichte.",
  ];
  expect(await translationRequests()).toMatchObject([
    { language: "hungarian", texts },
    { language: "hungarian", texts },
  ]);
  const call = { model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" };
  expect(await rememberedCalls()).toEqual([call, call]);
});

test("makes the card also when the learner leaves before the model has answered", async () => {
  await enableTranslation();
  await answerDrafts({ hungarian: { denken: "gondolkodni" } });
  await createWordTriageA1();
  await createWaitingWords("word-triage-a1", [{ word: "denken", count: 29 }]);
  const [denken] = await waitingWordIds("word-triage-a1");
  await holdAnswers("denken");
  const leaving = new AbortController();

  const decision = decide("LEARN", "word-triage-a1", denken, { signal: leaving.signal });
  await expect.poll(translationRequests).toHaveLength(1);
  leaving.abort();
  await expect(decision).rejects.toThrow();
  await releaseAnswers("denken");

  await expect.poll(() => cardIds("word-triage-a1")).toEqual(["denken-gondolkodni"]);
  expect(await waitingWordIds("word-triage-a1")).toEqual([]);
  expect(await rememberedCalls()).toHaveLength(1);
});

test("refuses to upload nothing", async () => {
  await createWordTriageA1();

  const nothing = await uploadWords("word-triage-a1", []);
  expect(nothing.status).toBe(400);
  expect(await nothing.json()).toEqual({ error: "A word list needs at least one word" });

  const blank = await uploadWords("word-triage-a1", [
    { lemma: "sehen", count: 3 },
    { lemma: " ", count: 3 },
  ]);
  expect(blank.status).toBe(400);
  expect(await blank.json()).toEqual({ error: "A word cannot be blank" });

  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("answers a list over 10 MB itself", async () => {
  await createWordTriageA1();

  const refused = await uploadWords("word-triage-a1", [{ lemma: "a".repeat(12 * 1024 * 1024), count: 1 }]);

  expect(refused.status).toBe(413);
  expect(await refused.json()).toEqual({ error: "Request body too large" });
  expect(await waitingWords("word-triage-a1")).toEqual([]);
});

test("sorts out lists uploaded at the same time one after another", async () => {
  await createWordTriageA1();
  // Long enough that the uploads overlap.
  const numbers = Array.from({ length: 2000 }, (_, index) => index + 1);

  const uploads = await Promise.all(
    ["Essen", "essen", "ESSEN"].map((word) =>
      uploadWords(
        "word-triage-a1",
        numbers.map((number) => ({ lemma: `${word} ${number}`, count: number })),
      ),
    ),
  );

  expect(uploads.map(({ status }) => status)).toEqual([200, 200, 200]);
  const waiting = await waitingWords("word-triage-a1");
  expect(waiting).toHaveLength(2000);
  // Uploaded with the rarest word first, and answered with the most frequent one first.
  const queue = waiting.toReversed().map(({ word, count }) => ({
    id: expect.any(Number),
    lemma: word,
    article: null,
    wordType: null,
    count,
    sentence: null,
  }));
  const allNew = { summary: { inFile: 2000, toTriage: 2000, known: 0, withCards: 0, duplicates: 0 }, queue };
  const nothingNew = { summary: { inFile: 2000, toTriage: 0, known: 0, withCards: 0, duplicates: 2000 }, queue };
  const answers = await Promise.all(uploads.map((upload) => upload.json()));
  // Any of them can be the first.
  answers.sort((a, b) => b.summary.toTriage - a.summary.toTriage);
  expect(answers).toEqual([allNew, nothingNew, nothingNew]);
});

test("deletes expired words when the service starts", { timeout: 30_000 }, async () => {
  await createWordTriage("roman", "Roman");
  await createWordTriage("serie", "Serie");
  const geschichte = {
    word: "Geschichte",
    wordType: "noun",
    article: "die",
    count: 25,
    sentences: ["Die Geschichte ist lang.", "Ich kenne die Geschichte."],
  };
  await createWaitingWords("roman", [geschichte], new Date(Date.now() - 13 * day));
  await createWaitingWords("serie", [{ word: "denken" }], new Date(Date.now() - 15 * day));
  const waiting = [
    {
      id: expect.any(Number),
      lemma: "Geschichte",
      article: "die",
      wordType: "noun",
      count: 25,
      sentence: "Die Geschichte ist lang.",
    },
  ];
  expect(await (await findWords("roman")).json()).toEqual(waiting);
  // Expired words count no longer, also before they are deleted.
  expect(await (await findWords("serie")).json()).toEqual([]);

  await restart("server");

  // Deleted in the background, so the service can answer before.
  await expect.poll(() => waitingWords("serie")).toEqual([]);
  expect(await waitingWords("roman")).toEqual([geschichte]);
  expect(await (await findWords("roman")).json()).toEqual(waiting);
});
