// Who may have pictures made: the browser tests stand in for the gateway with a
// token that may create decks, so a refusal can only be seen here. Also what each
// provider is asked, which no page shows, and contexts that no page sends.
import { expect, test } from "vitest";
import { aiRequests, answerScenes, drawPicture, makePictures, sceneRequests } from "../ai.ts";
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
  const requestPictures = (token: string) =>
    fromApp("image-generation-jobs", token, "POST", { sentence: "Wann fährt der Zug ab?" });
  const readJob = (id: string, token: string) => fromApp(`image-generation-jobs?id=${id}`, token);

  const reader = await getReaderAccessToken();
  const refusals = [
    await requestPictures(reader),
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
  const accepted = await requestPictures(learner);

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

test("refuses a context that is too long and ignores a blank one", async () => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A woman asks a conductor beside a waiting train"]);
  await drawPicture("gpt-image-2.6-flare", redPicture);
  const learner = await getAccessToken();
  const requestPictures = (context: string) =>
    fromApp("image-generation-jobs", learner, "POST", { sentence: "Wann fährt der Zug ab?", context });

  const refusal = await requestPictures("a".repeat(501));

  expect(refusal.status).toBe(400);
  expect(await refusal.json()).toEqual({ error: "Bad request" });
  expect(await rememberedCalls()).toEqual([]);
  expect(await aiRequests()).toEqual([]);

  const accepted = await requestPictures(" ");

  expect(accepted.status).toBe(201);
  // Until the picture is logged, too, so that nothing of it reaches the next test.
  await expect.poll(async () => (await rememberedCalls()).length, { timeout: 3000 }).toBe(2);
  const questions = await sceneRequests();
  expect(questions.map(({ material }) => material)).toEqual([{ sentence: "Wann fährt der Zug ab?" }]);
  expect(questions[0].prompt).toContain("Number of scenes: 1.");
});

/** The form every provider is asked to answer in. */
const scenesSchema = expect.objectContaining({ type: "object", required: ["scenes"] });
const promptWithSentence = expect.stringContaining("Wann fährt der Zug ab?");

for (const { model, path, body } of [
  {
    model: "claude-opus-5-5",
    path: "/anthropic/v1/messages",
    body: {
      model: "claude-opus-5-5",
      max_tokens: 16000,
      messages: [{ role: "user", content: promptWithSentence }],
      output_config: { format: { type: "json_schema", schema: scenesSchema } },
    },
  },
  {
    model: "grok-4.6",
    path: "/xai/v1/responses",
    body: {
      model: "grok-4.6",
      input: promptWithSentence,
      store: false,
      text: { format: { type: "json_schema", name: "answer", schema: scenesSchema } },
    },
  },
  {
    model: "gemini-3.7-flash",
    path: "/gemini/v1beta/models/gemini-3.7-flash:generateContent",
    body: {
      contents: [{ role: "user", parts: [{ text: promptWithSentence }] }],
      generationConfig: { responseFormat: { text: { mimeType: "APPLICATION_JSON", schema: scenesSchema } } },
    },
  },
]) {
  test(`draws the scene that ${model} describes`, async () => {
    await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
    await enableModels([{ model, task: "IMAGE_DESCRIPTION", primary: true }]);
    await answerScenes(["A woman asks a conductor beside a waiting train"]);
    await drawPicture("gpt-image-2.6-flare", redPicture);

    await makePictures("Wann fährt der Zug ab?");

    await expect.poll(aiRequests, { timeout: 3000 }).toEqual([
      { path, body },
      {
        path: "/openai/v1/images/generations",
        body: expect.objectContaining({
          prompt: expect.stringContaining("A woman asks a conductor beside a waiting train"),
        }),
      },
    ]);
    // Until the picture is logged, too, so that nothing of it reaches the next test.
    await expect.poll(async () => (await rememberedCalls()).length, { timeout: 3000 }).toBe(2);
  });
}
