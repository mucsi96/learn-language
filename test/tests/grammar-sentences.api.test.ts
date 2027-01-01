// The server's own checks of finding sentences with gaps on a page and making cards of them: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests, answerSentences, sentenceRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { cardIds, createPdfSource, enableForEveryTask, getCard, rememberedCalls } from "../db.ts";
import { pdfSaying } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const model = "gpt-5.6-sol";

/** "Ich [bin] müde.", found on page 1, as the page viewer sends it to get a card. */
const foundMuede = { page: 1, sentence: "Ich [bin] müde.", extractionModel: model };

/** Asks for the sentences with gaps in an area around the text of page 1 as the app does, signed in with `token`. */
function findSentences(sourceId: string, token: string): Promise<Response> {
  const area = { fileName: `${sourceId}.pdf`, page: 1, edges: { left: 50, top: 85, right: 150, bottom: 110 } };
  return postAsApp("grammar-sentences", { sourceId, areas: [area] }, token);
}

/** Asks to add grammar cards for `sentences` to a source as the app does, signed in with `token`. */
function createCards(
  sourceId: string,
  sentences: object[],
  token: string,
  grammarTopic = "Verbs",
): Promise<Response> {
  return postAsApp("grammar-cards", { sourceId, grammarTopic, sentences }, token);
}

function postAsApp(action: string, body: object, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/${action}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(body),
  });
}

async function expectNoModelAsked(): Promise<void> {
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
}

beforeEach(async () => {
  await enableForEveryTask(model);
  await createPdfSource({
    id: "grammatik",
    name: "Grammatik",
    cardTypes: "GRAMMAR",
    formatType: null,
    pdf: pdfSaying("Ich ___ müde."),
  });
  await answerSentences(["Ich [bin] müde."]);
});

test("refuses sentences with gaps without permission to create decks", async () => {
  const readerToken = await getReaderAccessToken();
  for (const refused of [
    await findSentences("grammatik", readerToken),
    await createCards("grammatik", [foundMuede], readerToken),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await cardIds("grammatik")).toEqual([]);
  await expectNoModelAsked();

  // The same requests of a learner who may create decks are answered.
  const token = await getAccessToken();
  const found = await findSentences("grammatik", token);

  expect(found.status).toBe(200);
  expect(await found.json()).toEqual({
    sentences: [{ sentence: "Ich [bin] müde.", cardId: "a388615f47be9c95", extractionModel: model }],
  });
  expect(await sentenceRequests()).toMatchObject([
    { model, prompt: expect.stringContaining("square brackets"), pictures: [{ mimeType: "image/png" }] },
  ]);

  const created = await createCards("grammatik", [foundMuede], token);

  expect(created.status).toBe(200);
  expect(await created.json()).toEqual([]);
  expect(await cardIds("grammatik")).toEqual(["a388615f47be9c95"]);
  const added = await getCard("a388615f47be9c95");
  expect(added).toMatchObject({
    sourceId: "grammatik",
    sourcePageNumber: 1,
    type: "GRAMMAR",
    readiness: "DRAFT",
    state: "NEW",
    reps: 0,
  });
  expect(added?.data).toEqual({
    examples: [{ de: "Ich [bin] müde.", translation: {} }],
    grammarTopic: "Verbs",
    extractionModel: model,
  });

  // The card is in the way of the same sentence and stays as it is, whatever topic is asked for.
  const again = await createCards("grammatik", [{ ...foundMuede, page: 2 }], token, "Adjektive");

  expect(again.status).toBe(200);
  expect(await again.json()).toEqual([{ id: "a388615f47be9c95", sourceId: "grammatik" }]);
  expect(await getCard("a388615f47be9c95")).toEqual(added);
  // Only finding asked a model.
  expect(await rememberedCalls()).toEqual([{ model, type: "CHAT", task: "EXTRACTION" }]);
});

test("refuses requests about sentences with gaps that make no sense", async () => {
  const token = await getAccessToken();
  await createPdfSource({
    id: "dialoge",
    name: "Dialoge",
    cardTypes: "SPEECH",
    formatType: null,
    pdf: pdfSaying("Guten Tag!"),
  });

  for (const ofSpeechSource of [
    await findSentences("dialoge", token),
    await createCards("dialoge", [foundMuede], token),
  ]) {
    expect(ofSpeechSource.status).toBe(400);
    expect(await ofSpeechSource.json()).toEqual({ error: "The source does not hold grammar cards" });
  }
  for (const invalid of [{ sentence: "   " }, { page: 0 }, { extractionModel: "no-such-model" }]) {
    // The sentence before it makes sense, but is not added either.
    const refused = await createCards("grammatik", [foundMuede, { ...foundMuede, ...invalid }], token);
    expect(refused.status, JSON.stringify(invalid)).toBe(400);
  }
  expect((await createCards("grammatik", [foundMuede], token, "   ")).status).toBe(400);
  for (const ofUnknownSource of [
    await findSentences("no-such-source", token),
    await createCards("no-such-source", [foundMuede], token),
  ]) {
    expect(ofUnknownSource.status).toBe(404);
    expect(await ofUnknownSource.json()).toEqual({ error: "Not found" });
  }

  expect(await cardIds("grammatik")).toEqual([]);
  expect(await cardIds("dialoge")).toEqual([]);
  await expectNoModelAsked();
});
