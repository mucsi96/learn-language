// The own checks of the route that has typed answers judged: learners by their
// permissions, and requests the page never sends.
import { expect, test } from "vitest";
import { aiRequests, answerText } from "../ai.ts";
import { getAccessToken, getCreatorAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createCard, createSource, enableModels, rememberedCalls } from "../db.ts";
import { pod } from "../pod.ts";

/** Makes "gpt-5.6-sol" the only model of Answer Check, which judges every answer right. */
async function arrangeModel(): Promise<void> {
  await enableModels([{ model: "gpt-5.6-sol", task: "ANSWER_CHECK", primary: true }]);
  await answerText(JSON.stringify({ correct: true, explanation: "" }));
}

/** Asks to check `body` for the card `id` of `sourceId` as the app does, from its own site, signed in with `token`. */
function check(token: string, sourceId: string, id: string, body: { answer?: string }): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/card/answer-check?${new URLSearchParams({ sourceId, id })}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(body),
  });
}

/** Checks that `response` refuses the request with `status` and gives out nothing but `error`. */
async function expectRefusal(response: Response, status: number, error: string): Promise<void> {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error });
}

test("refuses checks of learners who may not read decks", async () => {
  await arrangeModel();
  await createSource({
    id: "ckad-typing",
    name: "CKAD Typing",
    languageLevel: "A1",
    aiLanguage: "ENGLISH",
    typingPractice: true,
  });
  await createCard({
    id: "ckad-typing-pod",
    sourceId: "ckad-typing",
    readiness: "READY",
    frontText: "What is a **Pod**?",
    backText: "The smallest deployable unit.",
  });

  const response = await check(await getCreatorAccessToken(), "ckad-typing", "ckad-typing-pod", {
    answer: "the smallest deployable unit",
  });

  await expectRefusal(response, 403, "Forbidden");
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});

test("refuses checks that make no sense", async () => {
  await arrangeModel();
  await createSource({
    id: "mixed-deutsch",
    name: "Mixed Deutsch",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,SIMPLE",
    typingPractice: true,
  });
  await createCard({
    id: "ckad-pod",
    sourceId: "mixed-deutsch",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  await createVocabularyCard({ id: "haus-haz", sourceId: "mixed-deutsch", word: "Haus", hungarian: "ház" });
  await createSource({ id: "ckad-study", name: "CKAD Study", languageLevel: "A1", typingPractice: false });
  await createCard({
    id: "ckad-pods-1",
    sourceId: "ckad-study",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
  const token = await getAccessToken();

  await expectRefusal(await check(token, "mixed-deutsch", "fehlt", { answer: "A container" }), 404, "Not found");
  await expectRefusal(await check(token, "mixed-deutsch", "ckad-pod", {}), 400, "Bad request");
  await expectRefusal(await check(token, "mixed-deutsch", "ckad-pod", { answer: "   " }), 400, "Bad request");
  await expectRefusal(
    await check(token, "ckad-study", "ckad-pods-1", { answer: "A container" }),
    400,
    "The source has typing practice turned off",
  );
  await expectRefusal(
    await check(token, "mixed-deutsch", "haus-haz", { answer: "ház" }),
    400,
    "The card has no front or back text",
  );
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});
