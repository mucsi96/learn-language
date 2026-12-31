// The own checks of the routes for image counts and image limits: requests no
// page sends, and learners without the needed permission.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { imageCounts, storedLimits, setImageCounts, setImageLimits } from "../db.ts";
import { pod } from "../pod.ts";

const settingsUrl = `${pod.baseUrl}/api/image-model-settings`;
const limitsUrl = `${pod.baseUrl}/api/image-limits`;
const sunburst = "gpt-image-2.6-sunburst-medium";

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

/** Sends `change` to `url`, signed in with `token`. */
function put(url: string, change: object, token: string): Promise<Response> {
  return fetch(url, {
    method: "PUT",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify(change),
  });
}

/** Asks to set the image count of `model`, signed in with `token`. */
function saveCount(change: { model: string; imageCount?: number }, token: string): Promise<Response> {
  return put(settingsUrl, change, token);
}

/** Asks to set one of the image limits, signed in with `token`. */
function saveLimit(change: { limit: string; value?: number }, token: string): Promise<Response> {
  return put(limitsUrl, change, token);
}

test("refuses unknown models and invalid counts", async () => {
  await setImageCounts([{ model: sunburst, count: 3 }]);
  const token = await getAccessToken();

  const responses = [
    await saveCount({ model: "gpt-image-unknown", imageCount: 1 }, token),
    await saveCount({ model: "", imageCount: 1 }, token),
    await saveCount({ model: "gpt-image-2.6-sunburst-high", imageCount: 1 }, token),
    await saveCount({ model: "gemini-3-pro-image-preview", imageCount: 1 }, token),
    await saveCount({ model: sunburst, imageCount: -1 }, token),
    await saveCount({ model: sunburst }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  expect(await imageCounts()).toEqual([{ model: sunburst, count: 3 }]);
});

test("refuses fractional counts and counts too high to remember", async () => {
  await setImageCounts([{ model: sunburst, count: 3 }]);
  const token = await getAccessToken();

  const responses = [
    await saveCount({ model: sunburst, imageCount: 1.5 }, token),
    await saveCount({ model: sunburst, imageCount: 2_147_483_648 }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  expect(await imageCounts()).toEqual([{ model: sunburst, count: 3 }]);
});

test("refuses learners without permission to create decks", async () => {
  await setImageCounts([{ model: sunburst, count: 3 }]);
  const token = await getReaderAccessToken();

  const responses = [
    await fetch(settingsUrl, { headers: fromApp(token) }),
    await saveCount({ model: sunburst, imageCount: 2 }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await imageCounts()).toEqual([{ model: sunburst, count: 3 }]);
});

test("refuses invalid limits", async () => {
  await setImageLimits({ perMinute: 6, maxConcurrent: 2, daily: 20 });
  const token = await getAccessToken();

  const responses = [
    await saveLimit({ limit: "DAILY", value: -1 }, token),
    await saveLimit({ limit: "DAILY" }, token),
    await saveLimit({ limit: "PER_WEEK", value: 5 }, token),
    await saveLimit({ limit: "DAILY", value: 1.5 }, token),
    await saveLimit({ limit: "DAILY", value: 2_147_483_648 }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  const limits = await fetch(limitsUrl, { headers: fromApp(token) });
  expect(await limits.json()).toEqual({ perMinute: 6, maxConcurrent: 2, daily: 20 });
  expect(await storedLimits()).toEqual({ "image-per-minute": 6, "image-max-concurrent": 2, "image-daily-limit": 20 });
});

test("refuses the limits to learners without permission to create decks", async () => {
  await setImageLimits({ daily: 20 });
  const token = await getReaderAccessToken();

  const responses = [
    await fetch(limitsUrl, { headers: fromApp(token) }),
    await saveLimit({ limit: "DAILY", value: 30 }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await storedLimits()).toMatchObject({ "image-daily-limit": 20 });
});
