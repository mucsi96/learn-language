// Who may have audio made for cards: the browser tests stand in for the gateway
// with a token that may create decks, so a refusal can only be seen here.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createSource, createVoices, getCard, rememberedCalls } from "../db.ts";
import { pod } from "../pod.ts";
import { testVoiceDe } from "../voices.ts";

/** Asks for the cards that miss audio as the app does, from its own site, signed in with `token`. */
function readCardsMissingAudio(token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/cards/missing-audio`, {
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
    },
  });
}

test("refuses to generate audio without permission to create decks", async () => {
  await createVoices([{ voiceId: testVoiceDe.id, language: "de", model: "eleven_v3", gender: "male" }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "haus", readiness: "REVIEWED", word: "Haus" });
  const before = await getCard("haus");

  const refused = await readCardsMissingAudio(await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(before?.readiness).toBe("REVIEWED");
  expect(await getCard("haus")).toEqual(before);
  expect(await rememberedCalls()).toEqual([]);

  // With the permission, the same request is answered.
  const answered = await readCardsMissingAudio(await getAccessToken());
  expect(answered.status).toBe(200);
  expect(await answered.json()).toEqual([
    {
      id: "haus",
      sourceId: "goethe-a1",
      word: "Haus",
      languages: ["de"],
      missing: [{ text: "Haus", language: "de", context: null }],
    },
  ]);
});
