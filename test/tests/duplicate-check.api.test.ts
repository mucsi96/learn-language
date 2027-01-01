// The server's own checks of looking for duplicates: learners and requests the page viewer never lets through.
import { expect, test } from "vitest";
import { aiRequests, answerDuplicates, duplicateRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createPdfSource, enableModels, rememberedCalls } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const model = "gpt-5.6-sol";

const everyTask = [
  "TRANSLATION",
  "EXTRACTION",
  "CLASSIFICATION",
  "DUPLICATE_DETECTION",
  "IMAGE_DESCRIPTION",
  "EXPLANATION",
  "ANSWER_CHECK",
  "LESSON_DESCRIPTION",
  "CARD_GENERATION",
];

/** Asks for duplicates of "abfahren", translated as "elindulni", in a source as the app does, signed in with `token`. */
function findDuplicates(sourceId: string, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/duplicates`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ sourceId, words: [{ word: "abfahren", translation: "elindulni" }] }),
  });
}

test("refuses to look for duplicates", async () => {
  await enableModels(everyTask.map((task) => ({ model, task, primary: true })));
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29) });
  await createVocabularyCard({
    id: "abfahren-elhagyni",
    word: "abfahren",
    hungarian: "elhagyni",
    sourcePageNumber: 9,
  });
  await answerDuplicates([
    { newWord: "abfahren-elindulni", card: "abfahren-elhagyni", reason: "Both mean to leave." },
  ]);
  const token = await getAccessToken();

  const forbidden = await findDuplicates("goethe-a1", await getReaderAccessToken());
  const unknown = await findDuplicates("no-such-source", token);

  expect(forbidden.status).toBe(403);
  expect(await forbidden.json()).toEqual({ error: "Forbidden" });
  expect(unknown.status).toBe(404);
  expect(await unknown.json()).toEqual({ error: "Not found" });
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);

  const allowed = await findDuplicates("goethe-a1", token);

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toEqual({
    duplicates: [
      {
        cardId: "abfahren-elindulni",
        matches: [{ cardId: "abfahren-elhagyni", reason: "Both mean to leave." }],
      },
    ],
  });
  expect(await duplicateRequests()).toMatchObject([
    {
      model,
      newWords: [{ id: "abfahren-elindulni", word: "abfahren", hungarian: "elindulni" }],
      cards: [{ id: "abfahren-elhagyni", word: "abfahren", hungarian: "elhagyni" }],
    },
  ]);
  expect(await rememberedCalls()).toEqual([{ model, type: "CHAT", task: "DUPLICATE_DETECTION" }]);
});
