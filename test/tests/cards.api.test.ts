// The own checks of listing, completing and deleting cards: the browser tests
// stand in for the gateway with a token that may create decks, so a refusal can
// only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createCard, createReviewLog, createSource, getCard, getReviewLogs } from "../db.ts";
import { pod } from "../pod.ts";

/** Asks for a source's cards as the app does, from its own site, signed in with `token`. */
function listCards(sourceId: string, token: string): Promise<Response> {
  const query = new URLSearchParams({ sourceId });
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

    const response = await listCards("goethe-a1", await getAccessTokenWithoutRoles());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

/** Asks to make a draft ready to study as the app does, from its own site, signed in with `token`. */
function completeCard(id: string, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/cards/complete`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ id }),
  });
}

describe("completing cards", () => {
  test("refuses to complete a card without permission to create decks", async () => {
    await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
    await createCard({
      id: "ckad-pod",
      sourceId: "ckad-prep",
      readiness: "DRAFT",
      frontText: "What is a Pod?",
      backText: "The smallest deployable unit.",
    });

    const response = await completeCard("ckad-pod", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect((await getCard("ckad-pod"))?.readiness).toBe("DRAFT");
  });
});

/** Asks to delete cards as the app does, from its own site, signed in with `token`. */
function deleteCards(ids: string[], token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/cards/delete`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ ids }),
  });
}

describe("deleting cards", () => {
  test("refuses to delete cards without permission to create decks", async () => {
    const graded = new Date();
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
    await createCard({
      id: "hund",
      sourceId: "goethe-a1",
      readiness: "READY",
      frontText: "Q",
      backText: "A",
      state: "REVIEW",
      reps: 3,
      lastReview: graded,
    });
    await createReviewLog({
      cardId: "hund",
      rating: 3,
      review: graded,
      state: "REVIEW",
      due: graded,
      stability: 10,
      difficulty: 5,
      elapsedDays: 1,
      scheduledDays: 5,
    });

    const response = await deleteCards(["hund"], await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("hund")).toMatchObject({ readiness: "READY", state: "REVIEW", reps: 3 });
    expect(await getReviewLogs("hund")).toMatchObject([{ rating: 3 }]);
  });
});
