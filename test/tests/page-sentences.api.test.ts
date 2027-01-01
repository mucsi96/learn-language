// The server's own checks of finding sentences on a page and making cards of them: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests, answerSentences, sentenceRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { cardIds, createPdfSource, enableModels, getCard, rememberedCalls } from "../db.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const model = "gpt-5.6-sol";

/** An area of page 1 of "Dialoge" around "Guten Tag!", as the page viewer sends it. */
const gutenTag = { fileName: "dialoge.pdf", page: 1, edges: { left: 50, top: 85, right: 150, bottom: 110 } };

/** "Guten Tag!", found on page 1, as the page viewer sends it to get a card. */
const foundGutenTag = { page: 1, sentence: "Guten Tag!", extractionModel: model };

/** Asks for the sentences in `area` of a source as the app does, signed in with `token`. */
function findSentences(sourceId: string, area: object, token: string): Promise<Response> {
  return postAsApp("sentences", { sourceId, areas: [area] }, token);
}

/** Asks to add cards for `sentences` to a source as the app does, signed in with `token`. */
function createCards(sourceId: string, sentences: object[], token: string): Promise<Response> {
  return postAsApp("sentence-cards", { sourceId, sentences }, token);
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
  await enableModels(
    [
      "TRANSLATION",
      "EXTRACTION",
      "CLASSIFICATION",
      "DUPLICATE_DETECTION",
      "IMAGE_DESCRIPTION",
      "EXPLANATION",
      "ANSWER_CHECK",
      "LESSON_DESCRIPTION",
      "CARD_GENERATION",
    ].map((task) => ({ model, task, primary: true })),
  );
  // Sentences need no format type.
  await createPdfSource({
    id: "dialoge",
    name: "Dialoge",
    cardTypes: "SPEECH",
    formatType: null,
    pdf: pdfSaying("Guten Tag!"),
  });
  await answerSentences(["Guten Tag!"]);
});

test("refuses sentences without permission to create decks", async () => {
  const readerToken = await getReaderAccessToken();
  for (const refused of [
    await findSentences("dialoge", gutenTag, readerToken),
    await createCards("dialoge", [foundGutenTag], readerToken),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await cardIds("dialoge")).toEqual([]);
  await expectNoModelAsked();

  const token = await getAccessToken();
  const found = await findSentences("dialoge", gutenTag, token);

  expect(found.status).toBe(200);
  expect(await found.json()).toEqual({
    sentences: [{ sentence: "Guten Tag!", cardId: "f3350d31c4a1a53e", extractionModel: model }],
  });
  expect(await sentenceRequests()).toMatchObject([{ model, pictures: [{ mimeType: "image/png" }] }]);

  const created = await createCards("dialoge", [foundGutenTag], token);

  expect(created.status).toBe(200);
  expect(await created.json()).toEqual([]);
  expect(await cardIds("dialoge")).toEqual(["f3350d31c4a1a53e"]);
  const added = await getCard("f3350d31c4a1a53e");
  expect(added).toMatchObject({
    sourceId: "dialoge",
    sourcePageNumber: 1,
    type: "SPEECH",
    readiness: "DRAFT",
    state: "NEW",
    reps: 0,
  });
  expect(added?.data).toEqual({ examples: [{ de: "Guten Tag!", translation: {} }], extractionModel: model });

  // The card is in the way of the same sentence in other case, but not of a new one.
  const again = await createCards(
    "dialoge",
    [
      { ...foundGutenTag, page: 2, sentence: "GUTEN TAG!" },
      { ...foundGutenTag, page: 2, sentence: " Hören Sie. " },
    ],
    token,
  );

  expect(again.status).toBe(200);
  expect(await again.json()).toEqual([{ id: "f3350d31c4a1a53e", sourceId: "dialoge" }]);
  expect(await getCard("f3350d31c4a1a53e")).toEqual(added);
  expect(await getCard("5b5c1de9333fd9b6")).toMatchObject({
    sourcePageNumber: 2,
    data: { examples: [{ de: "Hören Sie." }] },
  });
  // Only finding asked a model.
  expect(await rememberedCalls()).toEqual([{ model, type: "CHAT", task: "EXTRACTION" }]);
});

test("refuses requests about sentences that make no sense", async () => {
  const token = await getAccessToken();
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29) });
  await createPdfSource({
    id: "ohne-niveau",
    name: "Ohne Niveau",
    cardTypes: "SPEECH",
    languageLevel: null,
    pdf: pdfSaying("Guten Tag!"),
  });

  for (const ofWordSource of [
    await findSentences("goethe-a1", { ...gutenTag, fileName: "goethe-a1.pdf", page: 9 }, token),
    await createCards("goethe-a1", [{ ...foundGutenTag, page: 9 }], token),
  ]) {
    expect(ofWordSource.status).toBe(400);
    expect(await ofWordSource.json()).toEqual({ error: "The source does not hold sentence cards" });
  }
  const withoutLevel = await findSentences("ohne-niveau", { ...gutenTag, fileName: "ohne-niveau.pdf" }, token);
  expect(withoutLevel.status).toBe(400);
  expect(await withoutLevel.json()).toEqual({ error: "The source has no language level" });
  for (const invalid of [{ sentence: "   " }, { page: 0 }, { extractionModel: "no-such-model" }]) {
    // The sentence before it makes sense, but is not added either.
    const refused = await createCards("dialoge", [foundGutenTag, { ...foundGutenTag, ...invalid }], token);
    expect(refused.status, JSON.stringify(invalid)).toBe(400);
  }
  for (const unknown of [
    await findSentences("no-such-source", gutenTag, token),
    await createCards("no-such-source", [foundGutenTag], token),
  ]) {
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ error: "Not found" });
  }

  expect(await cardIds("dialoge")).toEqual([]);
  expect(await cardIds("goethe-a1")).toEqual([]);
  await expectNoModelAsked();
});
