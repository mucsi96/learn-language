// The usage log routes' own checks: learners without the needed permission, and wishes to clear
// and ratings that the page never sends. Also the exact cost of a call, which no page shows.
import { expect, test } from "vitest";
import { answerScenes, answerSpeech, type ChatTokens, drawPicture, makePictures, readAloud, useTokens } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  createVoices,
  enableModels,
  rememberCalls,
  rememberedCalls,
  rememberedRatings,
  rememberedUsage,
  setImageCounts,
  type StoredUsage,
} from "../db.ts";
import { redPicture } from "../pictures.ts";
import { pod } from "../pod.ts";
import { geminiModel, kore, testVoiceDe } from "../voices.ts";

const callsUrl = `${pod.baseUrl}/api/model-usage-logs`;

/** The headers of a request the app sends from its own site, signed in with `token`. */
function fromApp(token: string): Record<string, string> {
  return {
    authorization: `Bearer ${token}`,
    "sec-fetch-site": "same-origin",
    "sec-fetch-mode": "cors",
    "sec-fetch-dest": "empty",
    origin: pod.baseUrl,
  };
}

/** The address of the calls that match `filter`. */
function callsMatching(filter: Record<string, string>): string {
  return `${callsUrl}?${new URLSearchParams(filter)}`;
}

/** The current day in UTC, as the app sends a day. */
function today(): { dayStart: string; dayEnd: string } {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 1);
  return { dayStart: start.toISOString(), dayEnd: end.toISOString() };
}

test("refuses learners without permission to create decks", async () => {
  await rememberCalls([{ model: "gpt-5.6-sol" }]);

  const headers = fromApp(await getReaderAccessToken());
  for (const [method, url] of [
    ["GET", callsUrl],
    ["GET", `${callsUrl}/summary`],
    ["DELETE", callsMatching(today())],
  ]) {
    const response = await fetch(url, { method, headers });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" }]);
});

test("refuses to clear without a valid day, type and task", async () => {
  await rememberCalls([{ model: "gpt-5.6-sol" }]);

  const headers = fromApp(await getAccessToken());
  const invalidFilters: Record<string, string>[] = [
    {},
    { dayStart: "someday", dayEnd: "someday" },
    { ...today(), type: "video" },
    { ...today(), task: "poetry" },
  ];
  for (const filter of invalidFilters) {
    const response = await fetch(callsMatching(filter), { method: "DELETE", headers });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" }]);
});

/** The address of the rating of the call `id`. */
function ratingOf(id: number): string {
  return `${callsUrl}/${id}/rating`;
}

test("refuses invalid ratings", async () => {
  await rememberCalls([
    { model: "gpt-5.6-sol", rating: 4 },
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION" },
  ]);
  const [chatCall, imageCall] = await rememberedRatings();

  const headers = { ...fromApp(await getAccessToken()), "content-type": "application/json" };
  for (const { call, rating } of [
    { call: chatCall, rating: 0 },
    { call: chatCall, rating: 6 },
    { call: chatCall, rating: 2.5 },
    { call: chatCall, rating: "good" },
    { call: imageCall, rating: 5 },
  ]) {
    const response = await fetch(ratingOf(call.id), { method: "PUT", headers, body: JSON.stringify({ rating }) });

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  expect(await rememberedRatings()).toEqual([
    { id: chatCall.id, model: "gpt-5.6-sol", rating: 4 },
    { id: imageCall.id, model: "ideogram-4", rating: null },
  ]);
});

test("refuses ratings by learners without permission to create decks", async () => {
  await rememberCalls([{ model: "gpt-5.6-sol", rating: 4 }]);
  const [call] = await rememberedRatings();

  const headers = { ...fromApp(await getReaderAccessToken()), "content-type": "application/json" };
  for (const wish of [{ method: "PUT", body: JSON.stringify({ rating: 5 }) }, { method: "DELETE" }]) {
    const response = await fetch(ratingOf(call.id), { ...wish, headers });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedRatings()).toEqual([{ id: call.id, model: "gpt-5.6-sol", rating: 4 }]);
});

test("prices image input tokens on their own", async () => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A woman asks a conductor beside a waiting train"]);
  await drawPicture("gpt-image-2.6-flare", redPicture);
  await useTokens({ picture: { textInput: 20, imageInput: 100, output: 1756 } });

  await makePictures("Wann fährt der Zug ab?");

  await expect
    .poll(async () => (await rememberedUsage()).filter(({ type }) => type === "IMAGE"), { timeout: 3000 })
    .toEqual([
      {
        model: "gpt-image-2.6-flare-medium",
        type: "IMAGE",
        task: "IMAGE_GENERATION",
        imageCount: 1,
        inputTokens: 120,
        outputTokens: 1756,
        inputCharacters: null,
        costUsd: 0.05358,
        response: null,
      },
    ]);
});

const scenes = ["A woman asks a conductor beside a waiting train"];

/**
 * Has `model` describe a scene and report `tokens` for it. No picture is arranged,
 * so drawing is refused and the chat call is the only one logged.
 */
async function describeScene(model: string, tokens: ChatTokens): Promise<void> {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model, task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(scenes);
  await useTokens({ chat: tokens });

  await makePictures("Wann fährt der Zug ab?");
}

/** The logged call of `describeScene`. */
function sceneCall(model: string, usage: { inputTokens: number; outputTokens: number; costUsd: number }): StoredUsage {
  return {
    model,
    type: "CHAT",
    task: "IMAGE_DESCRIPTION",
    imageCount: null,
    inputCharacters: null,
    ...usage,
    response: JSON.stringify({ scenes }, null, 2),
  };
}

for (const { model, costUsd } of [
  { model: "gpt-6.1-sol", costUsd: 0.007 },
  { model: "gpt-6-astra", costUsd: 0.035 },
  { model: "gpt-6-sol", costUsd: 0.007 },
  { model: "gpt-5.5", costUsd: 0.02 },
  { model: "gpt-5.6-sol", costUsd: 0.02 },
  { model: "gpt-5.6-terra", costUsd: 0.008 },
  { model: "gpt-5.6-luna", costUsd: 0.0008 },
  { model: "claude-sonnet-4-5", costUsd: 0.0105 },
  { model: "claude-sonnet-5", costUsd: 0.007 },
  { model: "claude-haiku-4-5", costUsd: 0.0035 },
  { model: "claude-opus-4-8", costUsd: 0.0175 },
  { model: "claude-opus-5-5", costUsd: 0.014 },
  { model: "grok-4.6", costUsd: 0.005 },
  { model: "grok-4.3", costUsd: 0.0025 },
  { model: "gemini-3.1-pro-preview", costUsd: 0.008 },
  { model: "gemini-3-flash-preview", costUsd: 0.002 },
  { model: "gemini-3.5-flash", costUsd: 0.00525 },
  { model: "gemini-3.6-flash", costUsd: 0.00525 },
  { model: "gemini-3.7-flash", costUsd: 0.00525 },
]) {
  test(`prices a call by ${model}`, async () => {
    // The 500 output tokens of the call include those spent on thinking.
    await describeScene(model, { input: 1000, answer: 300, thinking: 200 });

    await expect
      .poll(rememberedUsage, { timeout: 3000 })
      .toEqual([sceneCall(model, { inputTokens: 1000, outputTokens: 500, costUsd })]);
  });
}

test("rounds each part of a chat call's cost", async () => {
  await describeScene("grok-4.3", { input: 3, answer: 1, thinking: 0 });

  await expect
    .poll(rememberedUsage, { timeout: 3000 })
    .toEqual([sceneCall("grok-4.3", { inputTokens: 3, outputTokens: 1, costUsd: 0.000007 })]);
});

for (const { model, voiceId, costUsd } of [
  { model: "eleven_v4", voiceId: testVoiceDe.id, costUsd: 0.02 },
  { model: "eleven_v3", voiceId: testVoiceDe.id, costUsd: 0.05 },
  { model: "eleven_turbo_v2_5", voiceId: testVoiceDe.id, costUsd: 0.05 },
  { model: geminiModel.name, voiceId: kore.id, costUsd: 0.005 },
]) {
  test(`prices an audio call by ${model}`, async () => {
    await createVoices([{ voiceId, model }]);
    await answerSpeech();

    // 250 characters, which take more bytes than that.
    await readAloud(1, "Übergrößen".repeat(25));

    expect(await rememberedUsage()).toEqual([
      {
        model,
        type: "AUDIO",
        task: "AUDIO_GENERATION",
        imageCount: null,
        inputTokens: null,
        outputTokens: null,
        inputCharacters: 250,
        costUsd,
        response: null,
      },
    ]);
  });
}
