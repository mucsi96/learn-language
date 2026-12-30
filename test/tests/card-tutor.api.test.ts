// The own checks of the route that answers questions about a card: learners by
// their permissions, and questions the page never sends.
import { expect, test } from "vitest";
import { aiRequests, answerText } from "../ai.ts";
import { getAccessToken, getCreatorAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createSource, enableModels, rememberedCalls } from "../db.ts";
import { pod } from "../pod.ts";

const answer = "Ez azért helyes, mert a der Zug szó hímnemű főnév.";

/** Adds "abfahren" to Goethe A1 and makes "gpt-5.6-sol", the only model of Explanation, answer every question. */
async function arrangeCard(): Promise<void> {
  await enableModels([{ model: "gpt-5.6-sol", task: "EXPLANATION", primary: true }]);
  await answerText(JSON.stringify({ explanation: answer }));
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    hungarian: "elindulni",
    examples: [{ german: "Wann fährt der Zug ab?", hungarian: "Mikor indul a vonat?", chosen: true }],
  });
}

/** Sends `body` as the first question about the card `id` of Goethe A1 as the app does, from its own site, signed in with `token`. */
function ask(token: string, id: string, body: { question?: string }): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/card/explanation?${new URLSearchParams({ sourceId: "goethe-a1", id })}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ ...body, earlier: [] }),
  });
}

/** Checks that `response` refuses the question with `status` and gives out nothing but `error`. */
async function expectRefusal(response: Response, status: number, error: string): Promise<void> {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error });
}

test("refuses questions of learners who may not read decks", async () => {
  await arrangeCard();

  const response = await ask(await getCreatorAccessToken(), "abfahren-elindulni", { question: "Miért der Zug?" });

  await expectRefusal(response, 403, "Forbidden");
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("answers a learner who may only read decks", async () => {
  await arrangeCard();

  const response = await ask(await getReaderAccessToken(), "abfahren-elindulni", { question: "Miért der Zug?" });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ answer });
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "EXPLANATION" }]);
});

test("refuses unknown cards and empty questions", async () => {
  await arrangeCard();
  const token = await getAccessToken();

  await expectRefusal(await ask(token, "fehlt", { question: "Miért der Zug?" }), 404, "Not found");
  await expectRefusal(await ask(token, "abfahren-elindulni", {}), 400, "Bad request");
  await expectRefusal(await ask(token, "abfahren-elindulni", { question: "   " }), 400, "Bad request");
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});
