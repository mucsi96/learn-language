// The usage log routes' own checks: learners without the needed permission, and wishes to clear
// that the page never sends.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { rememberCalls, rememberedCalls } from "../db.ts";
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
