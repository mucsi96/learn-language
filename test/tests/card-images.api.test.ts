// Who may have pictures made: the browser tests stand in for the gateway with a
// token that may create decks, so a refusal can only be seen here.
import { expect, test } from "vitest";
import { aiRequests, answerScenes, drawPicture } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createSource, enableModels, rememberedCalls, setImageCounts } from "../db.ts";
import { redPicture } from "../pictures.ts";
import { pod } from "../pod.ts";

/** Sends a request as the app does, from its own site, signed in with `token`. */
function fromApp(path: string, token: string, method = "GET", body?: unknown): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/${path}`, {
    method,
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

test("refuses learners without permission to create decks", async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    examples: [{ german: "Wann fährt der Zug ab?", chosen: true }],
  });
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A woman asks a conductor beside a waiting train"]);
  await drawPicture("gpt-image-2.6-flare", redPicture);
  const makePictures = (token: string) =>
    fromApp("image-generation-jobs", token, "POST", { sentence: "Wann fährt der Zug ab?" });
  const readJob = (id: string, token: string) => fromApp(`image-generation-jobs?id=${id}`, token);

  const reader = await getReaderAccessToken();
  const refusals = [
    await makePictures(reader),
    await readJob("8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d", reader),
  ];

  for (const refusal of refusals) {
    expect(refusal.status).toBe(403);
    expect(await refusal.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedCalls()).toEqual([]);
  expect(await aiRequests()).toEqual([]);

  // The same request by a learner who may create decks, with a primary model of OpenAI.
  const learner = await getAccessToken();
  await fromApp("chat-model-settings/primary", learner, "PUT", { task: "IMAGE_DESCRIPTION", model: "gpt-5.6-sol" });
  const accepted = await makePictures(learner);

  expect(accepted.status).toBe(201);
  const jobs = (await accepted.json()) as { id: string; model: string }[];
  expect(jobs).toEqual([{ id: expect.any(String), model: "GPT Image 2.6 Flare" }]);
  const [{ id }] = jobs;
  await expect
    .poll(async () => (await readJob(id, learner)).json(), { timeout: 3000 })
    .toEqual([{ id, status: "COMPLETED" }]);
  const picture = await fromApp(`images/${id}`, learner);
  expect(picture.headers.get("content-type")).toBe("image/png");
  expect(Buffer.from(await picture.arrayBuffer())).toEqual(redPicture.png);
  expect(await aiRequests()).toEqual([
    {
      path: "/openai/v1/responses",
      body: expect.objectContaining({
        model: "gpt-5.6-sol",
        input: expect.stringContaining("Wann fährt der Zug ab?"),
        store: false,
      }),
    },
    {
      path: "/openai/v1/images/generations",
      body: expect.objectContaining({
        model: "gpt-image-2.6-flare",
        prompt: expect.stringContaining("A woman asks a conductor beside a waiting train"),
        size: "1024x1024",
        quality: "medium",
      }),
    },
  ]);
});
