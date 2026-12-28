// The source groups routes' own checks: requests no page sends, and learners
// without the needed permission.
import { describe, expect, test } from "vitest";
import { getAccessToken, getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createSourceGroup, sourceGroups } from "../db.ts";
import { pod } from "../pod.ts";

const groupsUrl = `${pod.baseUrl}/api/source-groups`;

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

/** Asks to add a source group as the app does, signed in with `token`. */
function addGroup(name: string, token: string): Promise<Response> {
  return fetch(groupsUrl, {
    method: "POST",
    headers: { "content-type": "application/json", ...fromApp(token) },
    body: JSON.stringify({ name }),
  });
}

describe("adding a source group", () => {
  test("refuses a source group with a blank name", async () => {
    const response = await addGroup("   ", await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "A source group needs a name of 1 to 255 characters" });
    expect(await sourceGroups()).toEqual([]);
  });

  test("refuses a source group with a name of 256 characters", async () => {
    const response = await addGroup("a".repeat(256), await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "A source group needs a name of 1 to 255 characters" });
    expect(await sourceGroups()).toEqual([]);
  });

  test("refuses to add a group without permission to create decks", async () => {
    const response = await addGroup("Goethe", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await sourceGroups()).toEqual([]);
  });
});

describe("deleting a source group", () => {
  test("refuses to delete a group without permission to create decks", async () => {
    await createSourceGroup({ id: "goethe", name: "Goethe" });

    const response = await fetch(`${groupsUrl}/goethe`, {
      method: "DELETE",
      headers: fromApp(await getReaderAccessToken()),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await sourceGroups()).toEqual([{ id: "goethe", name: "Goethe" }]);
  });
});

describe("listing source groups", () => {
  test("refuses to list groups without permission to read decks", async () => {
    await createSourceGroup({ id: "goethe", name: "Goethe" });

    const response = await fetch(groupsUrl, { headers: fromApp(await getAccessTokenWithoutRoles()) });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});
