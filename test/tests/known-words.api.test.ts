// The known words routes' own checks: requests no page sends, and learners
// without the needed permission.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createKnownWords, knownWords } from "../db.ts";
import { pod } from "../pod.ts";

const wordsUrl = `${pod.baseUrl}/api/known-words`;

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

/** Asks to import `text` as the app does, signed in with `token`. */
function importWords(text: string, token: string): Promise<Response> {
  return fetch(wordsUrl, {
    method: "POST",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify({ text }),
  });
}

test("refuses a blank import", async () => {
  const response = await importWords("   ", await getAccessToken());

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "An import needs at least one line of text" });
  expect(await knownWords()).toEqual([]);
});

test("refuses learners without permission to create decks", async () => {
  const [hausId] = await createKnownWords([{ word: "haus" }]);
  const token = await getReaderAccessToken();
  const headers = fromApp(token);

  const responses = [
    await fetch(wordsUrl, { headers }),
    await importWords("Baum, fa", token),
    await fetch(`${wordsUrl}/${hausId}`, { method: "DELETE", headers }),
    await fetch(wordsUrl, { method: "DELETE", headers }),
  ];

  for (const response of responses) {
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  }
  expect(await knownWords()).toEqual([{ word: "haus", hungarianTranslation: null }]);
});
