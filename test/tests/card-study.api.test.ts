// Studying's own checks: the browser tests stand in for the gateway with a
// token that may read decks, so a refusal can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessTokenWithoutRoles, getReaderAccessToken } from "../auth.ts";
import {
  createCard,
  createExampleImage,
  createSource,
  createStudySession,
  getCard,
  getReviewLogs,
  getStudySessionCards,
} from "../db.ts";
import { greenPicture } from "../pictures.ts";
import { pod } from "../pod.ts";

const day = 24 * 60 * 60 * 1000;

/** Posts `body` to `path` under the API as the app does, from its own site, signed in with `token`. */
function post(path: string, body: unknown, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(body),
  });
}

async function createCkadPrepWithPod(): Promise<void> {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "READY",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
}

describe("starting a study session", () => {
  test("refuses to start a study session without permission to read decks", async () => {
    await createCkadPrepWithPod();
    const dayStart = new Date(Date.now() - day / 2);

    const response = await post(
      "/study/sessions",
      {
        sourceId: "ckad-prep",
        dayStart: dayStart.toISOString(),
        dayEnd: new Date(dayStart.getTime() + day).toISOString(),
      },
      await getAccessTokenWithoutRoles(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

describe("previewing new cards", () => {
  test("refuses the introduction without permission to read decks", async () => {
    await createCkadPrepWithPod();
    const sessionId = "5c4b3a29-1807-4f6e-9d5c-4b3a29180716";
    await createStudySession({ id: sessionId, sourceId: "ckad-prep", createdAt: new Date(), cardIds: ["ckad-pod"] });

    const query = new URLSearchParams({ dueBefore: new Date(Date.now() + day / 2).toISOString() });
    const response = await fetch(`${pod.baseUrl}/api/study/sessions/${sessionId}/introduction?${query}`, {
      headers: {
        authorization: `Bearer ${await getAccessTokenWithoutRoles()}`,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "cors",
        "sec-fetch-dest": "empty",
      },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

describe("grading cards", () => {
  test("refuses to grade without permission to create decks", async () => {
    await createCkadPrepWithPod();
    const sessionId = "6f1d2c3b-4a5e-4f60-8a7b-9c0d1e2f3a4b";
    await createStudySession({ id: sessionId, sourceId: "ckad-prep", createdAt: new Date(), cardIds: ["ckad-pod"] });

    const response = await post(
      `/study/sessions/${sessionId}/grades`,
      { cardId: "ckad-pod", grade: "CORRECT" },
      await getReaderAccessToken(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("ckad-pod")).toMatchObject({ state: "NEW", reps: 0 });
    expect(await getReviewLogs("ckad-pod")).toEqual([]);
  });
});

describe("skipping cards", () => {
  test("refuses to skip without permission to read decks", async () => {
    await createCkadPrepWithPod();
    const sessionId = "2d7e9f1a-3b4c-4d5e-8f6a-7b8c9d0e1f2a";
    await createStudySession({ id: sessionId, sourceId: "ckad-prep", createdAt: new Date(), cardIds: ["ckad-pod"] });

    const response = await post(
      `/study/sessions/${sessionId}/skips`,
      { cardId: "ckad-pod" },
      await getAccessTokenWithoutRoles(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getStudySessionCards(sessionId)).toEqual(["ckad-pod"]);
  });
});

describe("session statistics", () => {
  test("refuses session statistics without permission to read decks", async () => {
    await createCkadPrepWithPod();
    const sessionId = "9a8b7c6d-5e4f-4a3b-8c2d-1e0f9a8b7c6d";
    await createStudySession({ id: sessionId, sourceId: "ckad-prep", createdAt: new Date(), cardIds: ["ckad-pod"] });

    const query = new URLSearchParams({ dayStart: new Date(Date.now() - day / 2).toISOString() });
    const response = await fetch(`${pod.baseUrl}/api/study/sessions/${sessionId}/statistics?${query}`, {
      headers: {
        authorization: `Bearer ${await getAccessTokenWithoutRoles()}`,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "cors",
        "sec-fetch-dest": "empty",
      },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

describe("example pictures", () => {
  test("refuses a picture without permission to read decks", async () => {
    const id = "4f1c8e2a-6b3d-4a5e-9c7f-1d2e3f4a5b6c";
    await createExampleImage({ id, png: greenPicture.png });

    const response = await fetch(`${pod.baseUrl}/api/images/${id}`, {
      headers: {
        authorization: `Bearer ${await getAccessTokenWithoutRoles()}`,
        "sec-fetch-site": "same-origin",
        "sec-fetch-mode": "no-cors",
        "sec-fetch-dest": "image",
      },
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });
});

describe("flagging cards", () => {
  test("refuses to flag a card without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
    await createCard({
      id: "markieren-megjelolni",
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: "markieren", forms: [], translation: { hu: "megjelölni" }, examples: [] },
    });

    const query = new URLSearchParams({ sourceId: "goethe-a1", id: "markieren-megjelolni" });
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
      body: JSON.stringify({ flagged: true }),
    });

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getCard("markieren-megjelolni")).toMatchObject({ flagged: false });
  });
});
