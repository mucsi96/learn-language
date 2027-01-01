// The server's own checks of finding sentences on a page: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests, answerSentences, sentenceRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { cardIds, createPdfSource, enableModels, rememberedCalls } from "../db.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const model = "gpt-5.6-sol";

/** An area of page 1 of "Dialoge" around "Guten Tag!", as the page viewer sends it. */
const gutenTag = { fileName: "dialoge.pdf", page: 1, edges: { left: 50, top: 85, right: 150, bottom: 110 } };

/** Asks for the sentences in `area` of a source as the app does, signed in with `token`. */
function findSentences(sourceId: string, area: object, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/sentences`, {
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
  const refused = await findSentences("dialoge", gutenTag, await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await cardIds("dialoge")).toEqual([]);
  await expectNoModelAsked();

  const allowed = await findSentences("dialoge", gutenTag, await getAccessToken());

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toEqual({
    sentences: [{ sentence: "Guten Tag!", cardId: "f3350d31c4a1a53e", extractionModel: model }],
  });
  expect(await sentenceRequests()).toMatchObject([{ model, pictures: [{ mimeType: "image/png" }] }]);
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

  const ofWordSource = await findSentences("goethe-a1", { ...gutenTag, fileName: "goethe-a1.pdf", page: 9 }, token);
  expect(ofWordSource.status).toBe(400);
  expect(await ofWordSource.json()).toEqual({ error: "The source does not hold sentence cards" });
  const withoutLevel = await findSentences("ohne-niveau", { ...gutenTag, fileName: "ohne-niveau.pdf" }, token);
  expect(withoutLevel.status).toBe(400);
  expect(await withoutLevel.json()).toEqual({ error: "The source has no language level" });
  const unknown = await findSentences("no-such-source", gutenTag, token);
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toEqual({ error: "Not found" });

  expect(await cardIds("dialoge")).toEqual([]);
  expect(await cardIds("goethe-a1")).toEqual([]);
  await expectNoModelAsked();
});
