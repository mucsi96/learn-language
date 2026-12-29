// The usage log routes' own checks: learners without the needed permission.
import { expect, test } from "vitest";
import { getReaderAccessToken } from "../auth.ts";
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

test("refuses learners without permission to create decks", async () => {
  await rememberCalls([{ model: "gpt-5.6-sol" }]);

  const headers = fromApp(await getReaderAccessToken());
  for (const url of [callsUrl, `${callsUrl}/summary`]) {
    const response = await fetch(url, { headers });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "TRANSLATION" }]);
});
