// The own check of completing drafts with AI: the browser tests stand in for the
// gateway with a token that may create decks, so a refusal can only be seen here.
import { expect, test } from "vitest";
import { aiRequests, answerDrafts } from "../ai.ts";
import { getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createSource, enableModels, getCard, rememberedCalls } from "../db.ts";
import { pod } from "../pod.ts";

test("refuses to complete a draft with AI without permission to create decks", async () => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
  ]);
  await createSource({ id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "haus", sourceId: "wortschatz", readiness: "DRAFT", word: "Haus" });
  await answerDrafts({
    wordType: { Haus: "NOUN" },
    gender: { Haus: "NEUTER" },
    hungarian: { Haus: "ház" },
    swissGerman: { Haus: "Huus" },
    english: { Haus: "house" },
  });
  const draft = await getCard("haus");

  const response = await fetch(`${pod.baseUrl}/api/cards/complete`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${await getReaderAccessToken()}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ id: "haus" }),
  });

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "Forbidden" });
  expect(await getCard("haus")).toEqual(draft);
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
});
