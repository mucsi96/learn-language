// The server's own checks of word triage sources: requests the app never sends.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createSource, getSource, pdfSettings, sourceIds } from "../db.ts";
import { pod } from "../pod.ts";

/** Sends `body` as the app does, from its own site, for a learner allowed to create decks. */
const sendFromApp = async (method: "POST" | "PUT", path: string, body: unknown) =>
  fetch(`${pod.baseUrl}/api/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await getAccessToken()}`,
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
  sendFromApp("POST", "sources", { ...settings, name, sourceType: "WORD_TRIAGE", ...changed });

/** Asks to change the source word-triage-a1 to the given settings. */
const changeWordTriageA1 = (changed: Record<string, unknown>) =>
  sendFromApp("PUT", "source?id=word-triage-a1", { ...settings, name: "Word Triage A1", ...changed });

test("accepts vocabulary cards only", async () => {
  await createSource({
    id: "word-triage-a1",
    name: "Word Triage A1",
    languageLevel: "A1",
    sourceType: "WORD_TRIAGE",
    cardTypes: "VOCABULARY",
  });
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
