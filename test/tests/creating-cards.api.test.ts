// The server's own checks of creating cards from found words: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { cardIds, createPdfSource, enableModels, getCard, rememberedCalls } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

/** The word "aber", found on page 9 by one model and translated as "de" by another, as the page viewer sends it. */
const aber = {
  page: 9,
  word: "aber",
  forms: [],
  examples: ["Ich komme, aber später."],
  extractionModel: "gpt-5.6-sol",
  translation: { word: "de", examples: ["Jövök, de később."], model: "grok-4.6" },
};

/** Asks to add cards for `words` to a source as the app does, signed in with `token`. */
function createCards(sourceId: string, words: object[], token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/word-cards`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ sourceId, words }),
  });
}

async function expectNoModelAsked(): Promise<void> {
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
}

beforeEach(async () => {
  await enableModels(
    ["EXTRACTION", "TRANSLATION", "CLASSIFICATION"].map((task) => ({ model: "gpt-5.6-sol", task, primary: true })),
  );
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29) });
});

test("refuses to create cards without permission to create decks", async () => {
  const refused = await createCards("goethe-a1", [aber], await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await cardIds("goethe-a1")).toEqual([]);
  await expectNoModelAsked();

  const token = await getAccessToken();
  const allowed = await createCards("goethe-a1", [aber], token);

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toEqual([]);
  expect(await cardIds("goethe-a1")).toEqual(["aber-de"]);
  const added = await getCard("aber-de");
  expect(added).toMatchObject({
    sourceId: "goethe-a1",
    sourcePageNumber: 9,
    type: "VOCABULARY",
    readiness: "DRAFT",
    state: "NEW",
    reps: 0,
  });
  expect(added?.data).toEqual({
    word: "aber",
    translation: { hu: "de" },
    examples: [{ de: "Ich komme, aber später.", translation: { hu: "Jövök, de később." } }],
    extractionModel: "gpt-5.6-sol",
    translationModel: "grok-4.6",
  });

  // The card is in the way of the same word from another page, but not of a new one.
  const abfahrt = {
    page: 10,
    word: "die Abfahrt",
    forms: ["die Abfahrten"],
    examples: [],
    extractionModel: "gpt-5.6-sol",
    translation: { word: "indulás", examples: [], model: "gpt-5.6-sol" },
  };
  const again = await createCards("goethe-a1", [{ ...aber, page: 10 }, abfahrt], token);

  expect(again.status).toBe(200);
  expect(await again.json()).toEqual([{ id: "aber-de", sourceId: "goethe-a1" }]);
  expect(await getCard("aber-de")).toEqual(added);
  expect(await getCard("abfahrt-indulas")).toMatchObject({
    sourcePageNumber: 10,
    data: { word: "die Abfahrt", forms: ["die Abfahrten"] },
  });
  await expectNoModelAsked();
});

test("refuses requests that make no sense", async () => {
  const token = await getAccessToken();
  await createPdfSource({ id: "dialoge", name: "Dialoge", cardTypes: "SPEECH", pdf: textbook(29) });

  const ofSpeechSource = await createCards("dialoge", [{ ...aber, page: 1 }], token);
  expect(ofSpeechSource.status).toBe(400);
  for (const invalid of [
    { word: "   " },
    { page: 0 },
    { translation: { ...aber.translation, word: " " } },
    { translation: { ...aber.translation, examples: [" "] } },
    { translation: { ...aber.translation, examples: [] } },
    { translation: { ...aber.translation, model: "no-such-model" } },
    { extractionModel: "no-such-model" },
    // Its card would have an identifier of 256 characters.
    { word: "a".repeat(253) },
  ]) {
    // The word before it makes sense, but is not added either.
    const refused = await createCards("goethe-a1", [aber, { ...aber, ...invalid }], token);
    expect(refused.status, JSON.stringify(invalid)).toBe(400);
  }
  const unknown = await createCards("no-such-source", [{ ...aber, page: 1 }], token);
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toEqual({ error: "Not found" });

  expect(await cardIds("goethe-a1")).toEqual([]);
  expect(await cardIds("dialoge")).toEqual([]);
  await expectNoModelAsked();
});
