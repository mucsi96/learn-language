// The API token routes' own checks: requests no page sends, a token used as a
// sign-in, and learners without the needed permission.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { apiTokens, createApiToken } from "../db.ts";
import { pod } from "../pod.ts";

const tokensUrl = `${pod.baseUrl}/api/api-tokens`;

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

/** Asks to generate the API token `input` as the app does, signed in with `token`. */
function generateToken(input: { name: string; scope?: string }, token: string): Promise<Response> {
  return fetch(tokensUrl, {
    method: "POST",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify(input),
  });
}

test("refuses invalid tokens", async () => {
  const token = await getAccessToken();

  const responses = [
    await generateToken({ name: "   ", scope: "DICTIONARY" }, token),
    await generateToken({ name: "a".repeat(256), scope: "DICTIONARY" }, token),
    await generateToken({ name: "Kindle" }, token),
    await generateToken({ name: "Kindle", scope: "everything" }, token),
  ];

  for (const response of responses) {
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
  }
  expect(await apiTokens()).toEqual([]);
});

test("refuses an API token as a sign-in", async () => {
  const generated = await generateToken({ name: "Kindle", scope: "DICTIONARY" }, await getAccessToken());
  expect(generated.status).toBe(201);
  const apiToken = await generated.text();
  expect(apiToken).toMatch(/^[A-Za-z0-9_-]{64}$/);

  const response = await fetch(tokensUrl, { headers: fromApp(apiToken) });

  expect(response.status).toBe(401);
  expect(await response.json()).toEqual({ error: "Unauthorized" });
});

test("refuses learners without permission to create decks", async () => {
  const kindleId = await createApiToken({ name: "Kindle", scope: "DICTIONARY" });
  const token = await getReaderAccessToken();
  const headers = fromApp(token);

  const responses = [
    await fetch(tokensUrl, { headers }),
    await generateToken({ name: "Tolino", scope: "DICTIONARY" }, token),
    await fetch(`${tokensUrl}/${kindleId}`, { method: "DELETE", headers }),
  ];

  for (const response of responses) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await apiTokens()).toEqual([expect.objectContaining({ name: "Kindle" })]);
});
