// The server's own checks of finding sentences with gaps on a page: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests, answerSentences, sentenceRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { cardIds, createPdfSource, enableForEveryTask, rememberedCalls } from "../db.ts";
import { pdfSaying } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const model = "gpt-5.6-sol";

/** Asks for the sentences with gaps in an area around the text of page 1 as the app does, signed in with `token`. */
function findSentences(sourceId: string, token: string): Promise<Response> {
  const area = { fileName: `${sourceId}.pdf`, page: 1, edges: { left: 50, top: 85, right: 150, bottom: 110 } };
  return fetch(`${pod.baseUrl}/api/source-page/grammar-sentences`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ sourceId, areas: [area] }),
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
  const refused = await findSentences("grammatik", await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await cardIds("grammatik")).toEqual([]);
  await expectNoModelAsked();

  // The same request of a learner who may create decks is answered.
  const found = await findSentences("grammatik", await getAccessToken());

  expect(found.status).toBe(200);
  expect(await found.json()).toEqual({
    sentences: [{ sentence: "Ich [bin] müde.", cardId: "a388615f47be9c95", extractionModel: model }],
  });
  expect(await sentenceRequests()).toMatchObject([
    { model, prompt: expect.stringContaining("square brackets"), pictures: [{ mimeType: "image/png" }] },
  ]);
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

  const ofSpeechSource = await findSentences("dialoge", token);
  expect(ofSpeechSource.status).toBe(400);
  expect(await ofSpeechSource.json()).toEqual({ error: "The source does not hold grammar cards" });

  const ofUnknownSource = await findSentences("no-such-source", token);
  expect(ofUnknownSource.status).toBe(404);
  expect(await ofUnknownSource.json()).toEqual({ error: "Not found" });

  expect(await cardIds("grammatik")).toEqual([]);
  expect(await cardIds("dialoge")).toEqual([]);
  await expectNoModelAsked();
});
