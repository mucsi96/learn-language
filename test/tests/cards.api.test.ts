// The card list's own checks: the browser tests stand in for the gateway with
// a token that may read decks, so a refusal can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessTokenWithoutRoles } from "../auth.ts";
import { createCard, createSource } from "../db.ts";
import { pod } from "../pod.ts";

/** Asks for a source's cards as the app does, from its own site, signed in with `token`. */
function listCards(sourceId: string, readiness: string, token: string): Promise<Response> {
  const query = new URLSearchParams({ sourceId, readiness });
  return fetch(`${pod.baseUrl}/api/cards?${query}`, {
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}

describe("listing cards", () => {
  test("refuses to list cards without permission to read decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
    await createCard({ id: "hund", sourceId: "goethe-a1", readiness: "READY", frontText: "Q", backText: "A" });

    const response = await listCards("goethe-a1", "READY", await getAccessTokenWithoutRoles());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});
