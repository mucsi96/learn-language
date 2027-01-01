// The server's own checks of finding words on a page: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests, answerDrafts, answerWords, wordRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createPdfSource, enableModels, rememberedCalls } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

/** Around "die Abfahrt" on page 9 of the textbook, in points: 100 wide and 25 high. */
const abfahrt = { left: 50, top: 125, right: 150, bottom: 150 };

/** That area with its place, as the page viewer sends it. */
const areaOfPage9 = { fileName: "A1_SD1_Wortliste_02.pdf", page: 9, edges: abfahrt };

/** What the page viewer sends for the words in it. */
const wordsOfPage9 = { sourceId: "goethe-a1", areas: [areaOfPage9] };

/** What the model finds in it. */
const foundAbfahrt = {
  word: "die Abfahrt",
  forms: ["die Abfahrten"],
  examples: ["Vor der Abfahrt rufe ich an."],
};

/** The headers of a request from the app's own site, signed in with `token`. */
const appHeaders = (token: string) => ({
  authorization: `Bearer ${token}`,
  "sec-fetch-site": "same-origin",
  "sec-fetch-mode": "cors",
  "sec-fetch-dest": "empty",
  origin: pod.baseUrl,
});

/** Asks for words as the app does, signed in with `token`. */
function findWords(request: object, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/words`, {
    method: "POST",
    headers: { ...appHeaders(token), "content-type": "application/json" },
    body: JSON.stringify(request),
  });
}

/** Asks for the cards of a source as the app does, signed in with `token`. */
function listCards(sourceId: string, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/cards?${new URLSearchParams({ sourceId })}`, {
    headers: appHeaders(token),
  });
}

/** The width and height in pixels that the header of a PNG states. */
function pngSize(base64: string): { width: number; height: number } {
  const png = Buffer.from(base64, "base64");
  return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}

beforeEach(async () => {
  await enableModels([{ model: "gpt-5.6-sol", task: "EXTRACTION", primary: true }]);
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: textbook(29),
    fileName: "A1_SD1_Wortliste_02.pdf",
  });
  await answerWords([foundAbfahrt]);
});

test("refuses to find words without permission to create decks", async () => {
  await enableModels([{ model: "grok-4.6", task: "TRANSLATION", primary: true }]);
  await answerDrafts({
    hungarian: { "die Abfahrt": "az indulás", "Vor der Abfahrt rufe ich an.": "Indulás előtt felhívlak." },
  });

  const refused = await findWords(wordsOfPage9, await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);

  const allowed = await findWords(wordsOfPage9, await getAccessToken());

  expect(allowed.status).toBe(200);
  const translation = {
    cardId: "abfahrt-indulas",
    cardIdPrefix: "abfahrt-",
    word: "az indulás",
    examples: ["Indulás előtt felhívlak."],
    model: "grok-4.6",
  };
  expect(await allowed.json()).toEqual({
    words: [{ ...foundAbfahrt, extractionModel: "gpt-5.6-sol", translation }],
  });
  const requests = await wordRequests();
  expect(requests).toMatchObject([{ model: "gpt-5.6-sol", pictures: [{ mimeType: "image/png" }] }]);
  expect(requests[0].pictures.map(({ data }) => pngSize(data))).toEqual([{ width: 400, height: 100 }]);
  expect(await rememberedCalls()).toEqual([
    { model: "gpt-5.6-sol", type: "CHAT", task: "EXTRACTION" },
    { model: "grok-4.6", type: "CHAT", task: "TRANSLATION" },
  ]);
});

test("refuses requests that make no sense", async () => {
  const token = await getAccessToken();
  // Simple cards need no format type.
  await createPdfSource({
    id: "landeskunde",
    name: "Landeskunde",
    cardTypes: "SIMPLE",
    formatType: null,
    pdf: textbook(29),
    fileName: "Fragen.pdf",
  });

  for (const invalid of [
    { areas: [] },
    { areas: [{ ...areaOfPage9, edges: { ...abfahrt, right: abfahrt.left } }] },
    { areas: [{ ...areaOfPage9, edges: { ...abfahrt, bottom: abfahrt.top } }] },
    // The page is 595 points wide.
    { areas: [{ ...areaOfPage9, edges: { ...abfahrt, right: 596 } }] },
    { areas: [{ ...areaOfPage9, page: 30 }] },
    { areas: [{ ...areaOfPage9, page: 0 }] },
    { sourceId: "landeskunde", areas: [{ ...areaOfPage9, fileName: "Fragen.pdf" }] },
  ]) {
    const refused = await findWords({ ...wordsOfPage9, ...invalid }, token);
    expect(refused.status, JSON.stringify(invalid)).toBe(400);
  }
  const unknown = await findWords({ sourceId: "no-such-source", areas: [{ ...areaOfPage9, page: 1 }] }, token);
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toEqual({ error: "Not found" });
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("refuses a request with one area that makes no sense", async () => {
  const token = await getAccessToken();

  for (const invalid of [
    { ...areaOfPage9, page: 30 },
    { ...areaOfPage9, edges: { ...abfahrt, right: 596 } },
  ]) {
    const refused = await findWords({ ...wordsOfPage9, areas: [areaOfPage9, invalid] }, token);
    expect(refused.status, JSON.stringify(invalid)).toBe(400);
  }
  const ofAnotherPdf = { ...areaOfPage9, fileName: "Teil 2.pdf", page: 1 };
  const refused = await findWords({ ...wordsOfPage9, areas: [areaOfPage9, ofAnotherPdf] }, token);
  expect(refused.status).toBe(404);
  expect(await refused.json()).toEqual({ error: "Not found" });
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("refuses to list cards without permission to create decks", async () => {
  await createVocabularyCard({ id: "abfahrt-indulas", word: "Abfahrt", hungarian: "indulás" });

  const refused = await listCards("goethe-a1", await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });

  const allowed = await listCards("goethe-a1", await getAccessToken());

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toEqual([{ id: "abfahrt-indulas", sourceId: "goethe-a1" }]);
});

test("refuses to list cards of an unknown source", async () => {
  const refused = await listCards("no-such-source", await getAccessToken());

  expect(refused.status).toBe(404);
  expect(await refused.json()).toEqual({ error: "Not found" });
});
