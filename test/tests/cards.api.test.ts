// The own checks of listing and changing cards: the browser tests stand in for
// the gateway with a token that may create decks, so a refusal can only be seen
// here.
import { describe, expect, test } from "vitest";
import { getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import { createWithAudio } from "../audio-making.ts";
import { cardAudio, createCard, createReviewLog, createSource, getCard, getReviewLogs } from "../db.ts";
import { pod } from "../pod.ts";

/** The headers of a request from the app's own site, signed in with `token`. */
const appHeaders = (token: string) => ({
  authorization: `Bearer ${token}`,
  "sec-fetch-site": "same-origin",
  "sec-fetch-mode": "cors",
  "sec-fetch-dest": "empty",
  origin: pod.baseUrl,
});

/** Asks for a source's cards as the app does, from its own site, signed in with `token`. */
function listCards(sourceId: string, token: string): Promise<Response> {
  const query = new URLSearchParams({ sourceId });
  return fetch(`${pod.baseUrl}/api/cards?${query}`, {
    headers: appHeaders(token),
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
  const query = new URLSearchParams({ id });
  return fetch(`${pod.baseUrl}/api/cards/complete?${query}`, {
    method: "POST",
    headers: appHeaders(token),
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

/** Asks for an action on cards as the app does, from its own site, signed in with `token`. */
function changeCards(
  action: "delete" | "delete-audio" | "mark-known" | "move-to-draft",
  ids: string[],
  token: string,
): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/cards/${action}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      ...appHeaders(token),
    },
    body: JSON.stringify({ ids }),
  });
}

/** Adds Goethe A1 with the ready card hund in review with 3 repetitions, graded Good once. */
async function createGradedHund(): Promise<void> {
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
}

describe("changing the selected cards", () => {
  test("refuses to delete cards without permission to create decks", async () => {
    await createGradedHund();

    const response = await changeCards("delete", ["hund"], await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("hund")).toMatchObject({ readiness: "READY", state: "REVIEW", reps: 3 });
    expect(await getReviewLogs("hund")).toMatchObject([{ rating: 3 }]);
  });

  test("refuses to delete audio without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
    await createWithAudio({ id: "haus", word: "Haus" });

    const response = await changeCards("delete-audio", ["haus"], await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await cardAudio("haus")).toMatchObject([{ text: "Haus" }]);
  });

  test("refuses to mark cards as known without permission to create decks", async () => {
    await createGradedHund();

    const response = await changeCards("mark-known", ["hund"], await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("hund")).toMatchObject({ readiness: "READY", state: "REVIEW", reps: 3 });
    expect(await getReviewLogs("hund")).toMatchObject([{ rating: 3 }]);
  });

  test("refuses to move cards to draft without permission to create decks", async () => {
    await createGradedHund();

    const response = await changeCards("move-to-draft", ["hund"], await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("hund")).toMatchObject({ readiness: "READY", state: "REVIEW", reps: 3 });
    expect(await getReviewLogs("hund")).toMatchObject([{ rating: 3 }]);
  });
});

describe("the cards suggested as known", () => {
  /** Adds Goethe A1 with the ready card hund, which is suggested as known. */
  async function createSuggestedHund(): Promise<void> {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
    await createCard({
      id: "hund",
      sourceId: "goethe-a1",
      readiness: "READY",
      frontText: "Q",
      backText: "A",
      state: "REVIEW",
      stability: 50,
      reps: 8,
      lapses: 0,
    });
  }

  test("refuses to count suggested cards without permission to read decks", async () => {
    await createSuggestedHund();

    const response = await fetch(`${pod.baseUrl}/api/cards/suggested-known?sourceId=goethe-a1`, {
      headers: appHeaders(await getAccessTokenWithoutRoles()),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });

  test("refuses to mark suggested cards as known without permission to create decks", async () => {
    await createSuggestedHund();

    const response = await fetch(`${pod.baseUrl}/api/cards/mark-suggested-known`, {
      method: "POST",
      headers: { "content-type": "application/json", ...appHeaders(await getReaderAccessToken()) },
      body: JSON.stringify({ sourceId: "goethe-a1" }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect((await getCard("hund"))?.readiness).toBe("READY");
  });
});
