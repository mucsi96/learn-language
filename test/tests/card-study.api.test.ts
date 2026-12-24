// Studying's own checks: the browser tests stand in for the gateway with a
// token that may read decks, so a refusal can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createCard, createSource, getCard, getReviewLogs } from "../db.ts";
import { pod } from "../pod.ts";

/** Asks for the next card to study as the app does, from its own site, signed in with `token`. */
function nextCard(sourceId: string, dueBefore: Date, token: string): Promise<Response> {
  const query = new URLSearchParams({ sourceId, dueBefore: dueBefore.toISOString() });
  return fetch(`${pod.baseUrl}/api/study/next-card?${query}`, {
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}

describe("starting a study session", () => {
  test("refuses to start a study session without permission to read decks", async () => {
    await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
    await createCard({
      id: "ckad-pod",
      sourceId: "ckad-prep",
      readiness: "READY",
      frontText: "What is a Pod?",
      backText: "The smallest deployable unit.",
    });

    const response = await nextCard("ckad-prep", new Date(Date.now() + 24 * 60 * 60 * 1000), await getAccessTokenWithoutRoles());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

/** Grades a card as the app does, from its own site, signed in with `token`. */
function gradeCard(cardId: string, grade: string, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/study/grades`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ cardId, grade }),
  });
}

describe("grading cards", () => {
  test("refuses to grade without permission to create decks", async () => {
    await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
    await createCard({
      id: "ckad-pod",
      sourceId: "ckad-prep",
      readiness: "READY",
      frontText: "What is a Pod?",
      backText: "The smallest deployable unit.",
    });

    const response = await gradeCard("ckad-pod", "CORRECT", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("ckad-pod")).toMatchObject({ state: "NEW", reps: 0 });
    expect(await getReviewLogs("ckad-pod")).toEqual([]);
  });
});
