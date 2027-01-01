// The grammar topics routes' own checks: requests no page sends, and learners
// without the needed permission.
import { describe, expect, test } from "vitest";
import { getAccessToken, getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createGrammarTopic, grammarTopics } from "../db.ts";
import { pod } from "../pod.ts";

const topicsUrl = `${pod.baseUrl}/api/grammar-topics`;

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

/** Asks to add a grammar topic as the app does, signed in with `token`. */
function addTopic(name: string, token: string): Promise<Response> {
  return fetch(topicsUrl, {
    method: "POST",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify({ name }),
  });
}

describe("adding a grammar topic", () => {
  test("refuses to add a topic with a blank or too long name", async () => {
    const token = await getAccessToken();

    for (const name of ["   ", "a".repeat(256)]) {
      const response = await addTopic(name, token);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "A grammar topic needs a name of 1 to 255 characters" });
    }
    expect(await grammarTopics()).toEqual([]);
  });

  test("refuses to add a topic without permission to create decks", async () => {
    const response = await addTopic("Akkusativ", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await grammarTopics()).toEqual([]);
  });
});

/** Asks to rename the grammar topic `id` as the app does, signed in with `token`. */
function renameTopic(id: number, name: string, token: string): Promise<Response> {
  return fetch(`${topicsUrl}/${id}`, {
    method: "PUT",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify({ name }),
  });
}

describe("renaming a grammar topic", () => {
  test("refuses to rename a topic to a blank or too long name", async () => {
    const id = await createGrammarTopic("Akkusativ");
    const token = await getAccessToken();

    for (const name of ["   ", "a".repeat(256)]) {
      const response = await renameTopic(id, name, token);

      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "A grammar topic needs a name of 1 to 255 characters" });
    }
    expect(await grammarTopics()).toEqual(["Akkusativ"]);
  });

  test("refuses to rename a topic without permission to create decks", async () => {
    const id = await createGrammarTopic("Akkusativ");

    const response = await renameTopic(id, "Dativ", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await grammarTopics()).toEqual(["Akkusativ"]);
  });
});

describe("deleting a grammar topic", () => {
  test("refuses to delete a topic without permission to create decks", async () => {
    const id = await createGrammarTopic("Akkusativ");

    const response = await fetch(`${topicsUrl}/${id}`, {
      method: "DELETE",
      headers: fromApp(await getReaderAccessToken()),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await grammarTopics()).toEqual(["Akkusativ"]);
  });
});

describe("listing grammar topics", () => {
  test("refuses to list topics without permission to read decks", async () => {
    await createGrammarTopic("Akkusativ");

    const response = await fetch(topicsUrl, { headers: fromApp(await getAccessTokenWithoutRoles()) });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});
