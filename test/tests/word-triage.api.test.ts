// The server's own checks of word triage sources: requests the app never sends.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  createPdfSource,
  createSource,
  createWaitingWords,
  getSource,
  pdfSettings,
  sourceIds,
  waitingWords,
} from "../db.ts";
import { pdfSaying } from "../pdf-making.ts";
import { pod, restart } from "../pod.ts";

const day = 24 * 60 * 60 * 1000;

/** Sends a request as the app does, from its own site, by default for a learner allowed to create decks. */
const sendFromApp = async (
  method: "GET" | "POST" | "PUT",
  path: string,
  { token = getAccessToken(), body }: { token?: string | Promise<string>; body?: unknown } = {},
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

/** Asks which word is next at the source `sourceId` and how many wait there. */
const findWords = (sourceId: string, token?: string | Promise<string>) =>
  sendFromApp("GET", `word-triage?${new URLSearchParams({ sourceId })}`, { token });

/** Adds a word triage source at the level A1. */
const createWordTriage = (id: string, name: string) =>
  createSource({ id, name, languageLevel: "A1", sourceType: "WORD_TRIAGE", cardTypes: "VOCABULARY" });

test("accepts vocabulary cards only", async () => {
  await createWordTriage("word-triage-a1", "Word Triage A1");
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
  await createWordTriage("word-triage-a1", "Word Triage A1");
  await createWaitingWords("word-triage-a1", [{ word: "sehen" }]);

  const refused = await findWords("word-triage-a1", getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await waitingWords("word-triage-a1")).toMatchObject([{ word: "sehen" }]);
});

test("refuses sources that are not for word triage", async () => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("die Abfahrt") });

  const ofPdf = await findWords("goethe-a1");
  expect(ofPdf.status).toBe(400);
  expect(await ofPdf.json()).toEqual({ error: "Only a word triage source can import words" });
  expect(await waitingWords("goethe-a1")).toEqual([]);

  const unknown = await findWords("no-such-source");
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toEqual({ error: "Not found" });
});

test("deletes expired words when the service starts", { timeout: 30_000 }, async () => {
  await createWordTriage("roman", "Roman");
  await createWordTriage("serie", "Serie");
  const sehen = { word: "sehen", count: 39, sentences: ["Ich kann dich sehen.", "Wir sehen uns."] };
  await createWaitingWords("roman", [sehen], new Date(Date.now() - 13 * day));
  await createWaitingWords("serie", [{ word: "denken" }], new Date(Date.now() - 15 * day));
  const waiting = { remaining: 1, next: { lemma: "sehen", sentence: "Ich kann dich sehen." } };
  expect(await (await findWords("roman")).json()).toEqual(waiting);
  // Expired words count no longer, also before they are deleted.
  expect(await (await findWords("serie")).json()).toEqual({ remaining: 0, next: null });

  await restart("server");

  // Deleted in the background, so the service can answer before.
  await expect.poll(() => waitingWords("serie")).toEqual([]);
  expect(await waitingWords("roman")).toEqual([{ ...sehen, wordType: null, article: null }]);
  expect(await (await findWords("roman")).json()).toEqual(waiting);
});
