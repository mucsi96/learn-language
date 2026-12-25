// The Edit Card page's own checks: the browser tests stand in for the gateway
// with a token that may create decks, so a refusal can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createCard, createSource, getCard } from "../db.ts";
import { pod } from "../pod.ts";

/** Asks for a card as the app does, from its own site, signed in with `token`. */
function readCard(sourceId: string, id: string, token: string): Promise<Response> {
  const query = new URLSearchParams({ sourceId, id });
  return fetch(`${pod.baseUrl}/api/card?${query}`, {
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}

describe("opening a card", () => {
  test("refuses to read a card without permission to read decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createCard({
      id: "lernen-tanulni",
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: "lernen", forms: [], translation: { hu: "tanulni" }, examples: [] },
    });

    const response = await readCard("goethe-a1", "lernen-tanulni", await getAccessTokenWithoutRoles());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

describe("changing a card", () => {
  test("refuses to change a card without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createCard({
      id: "lernen-tanulni",
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: "lernen", forms: [], translation: { hu: "tanulni" }, examples: [] },
    });

    const query = new URLSearchParams({ sourceId: "goethe-a1", id: "lernen-tanulni" });
    const response = await fetch(`${pod.baseUrl}/api/card?${query}`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${await getReaderAccessToken()}`,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "cors",
        "sec-fetch-dest": "empty",
        origin: pod.baseUrl,
      },
      body: JSON.stringify({
        type: "VOCABULARY",
        word: "lernen",
        forms: [],
        translation: { hu: "megtanulni" },
        examples: [],
      }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect((await getCard("lernen-tanulni"))?.data).toMatchObject({ translation: { hu: "tanulni" } });
  });
});

describe("deleting a card", () => {
  test("refuses to delete a card without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createCard({
      id: "lernen-tanulni",
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: "lernen", forms: [], translation: { hu: "tanulni" }, examples: [] },
    });

    const query = new URLSearchParams({ sourceId: "goethe-a1", id: "lernen-tanulni" });
    const response = await fetch(`${pod.baseUrl}/api/card?${query}`, {
      method: "DELETE",
      headers: {
        authorization: `Bearer ${await getReaderAccessToken()}`,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "cors",
        "sec-fetch-dest": "empty",
        origin: pod.baseUrl,
      },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("lernen-tanulni")).toBeDefined();
  });
});

describe("removing a card's flag", () => {
  test("refuses to remove a flag without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createCard({
      id: "flagged-card-unflag",
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      flagged: true,
      data: { word: "laufen", forms: [], translation: { hu: "futni" }, examples: [] },
    });

    const query = new URLSearchParams({ sourceId: "goethe-a1", id: "flagged-card-unflag" });
    const response = await fetch(`${pod.baseUrl}/api/card/flag?${query}`, {
      method: "PUT",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${await getReaderAccessToken()}`,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "cors",
        "sec-fetch-dest": "empty",
        origin: pod.baseUrl,
      },
      body: JSON.stringify({ flagged: false }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("flagged-card-unflag")).toMatchObject({ flagged: true });
  });
});
