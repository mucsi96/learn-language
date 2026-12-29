// The usage log routes' own checks: learners without the needed permission, and wishes to clear
// that the page never sends. Also the exact cost of a call, which no page shows.
import { expect, test } from "vitest";
import { answerScenes, drawPicture, makePictures, useTokens } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { enableModels, rememberCalls, rememberedCalls, rememberedUsage, setImageCounts } from "../db.ts";
import { redPicture } from "../pictures.ts";
import { pod } from "../pod.ts";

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
        costUsd: 0.05358,
        response: null,
      },
    ]);
});
