// The learning partners routes' own checks: requests no page sends, and
// learners without the needed permission.
import { describe, expect, test } from "vitest";
import { getAccessToken, getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createLearningPartner, learningPartners } from "../db.ts";
import { pod } from "../pod.ts";

const partnersUrl = `${pod.baseUrl}/api/learning-partners`;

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

/** Asks to add a learning partner as the app does, signed in with `token`. */
function addPartner(name: string, token: string): Promise<Response> {
  return fetch(partnersUrl, {
    method: "POST",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify({ name }),
  });
}

describe("adding a learning partner", () => {
  test("refuses a learning partner with a blank name", async () => {
    const response = await addPartner("   ", await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await learningPartners()).toEqual([]);
  });

  test("refuses to add a partner without permission to create decks", async () => {
    const response = await addPartner("Alice", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await learningPartners()).toEqual([]);
  });
});

describe("deleting a learning partner", () => {
  test("refuses to delete a partner without permission to create decks", async () => {
    const id = await createLearningPartner("Alice");

    const response = await fetch(`${partnersUrl}/${id}`, {
      method: "DELETE",
      headers: fromApp(await getReaderAccessToken()),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await learningPartners()).toEqual([{ id, name: "Alice" }]);
  });
});

describe("listing learning partners", () => {
  test("refuses to list partners without permission to read decks", async () => {
    await createLearningPartner("Alice");

    const response = await fetch(partnersUrl, { headers: fromApp(await getAccessTokenWithoutRoles()) });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});
