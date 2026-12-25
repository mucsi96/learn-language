// The card routes' own checks: the import dialog never sends a card the
// server must refuse, so these refusals can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { cardIds, createCard, createSource, getCard } from "../db.ts";
import { pod } from "../pod.ts";

/** Asks to add a card as the app does, from its own site, signed in with `token`. */
function addCard(body: unknown, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/cards`, {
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

/** A simple card with the given id, front "Q" and back "A", for the source `sourceId`. */
function simpleCard(sourceId: string, id: string): Record<string, unknown> {
  return { sourceId, type: "SIMPLE", id, frontText: "Q", backText: "A" };
}

describe("adding a card", () => {
  test("refuses to add a card without permission to create decks", async () => {
    await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

    const response = await addCard(simpleCard("ckad-import", "forbidden-card"), await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await cardIds("ckad-import")).toEqual([]);
  });

  test("refuses to add a card to an unknown source", async () => {
    const response = await addCard(simpleCard("no-such-source", "orphan-card"), await getAccessToken());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
    expect(await getCard("orphan-card")).toBeUndefined();
  });

  test("updates a card the source already has", async () => {
    await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
    await createCard({
      id: "ckad-import-pod",
      sourceId: "ckad-import",
      readiness: "READY",
      frontText: "What is a Pod?",
      backText: "An outdated answer.",
      topic: "Pods",
    });

    const response = await addCard(simpleCard("ckad-import", "ckad-import-pod"), await getAccessToken());

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "ckad-import-pod" });
    expect(await getCard("ckad-import-pod")).toMatchObject({ sourceId: "ckad-import", readiness: "READY" });
    expect((await getCard("ckad-import-pod"))?.data).toEqual({ frontText: "Q", backText: "A" });
  });

  test("refuses an id another source's card has", async () => {
    await createSource({ id: "ckad-owner", name: "CKAD Owner", languageLevel: "A1" });
    await createSource({ id: "ckad-intruder", name: "CKAD Intruder", languageLevel: "A1" });
    await createCard({
      id: "ckad-shared-id",
      sourceId: "ckad-owner",
      readiness: "READY",
      frontText: "What is a Pod?",
      backText: "The smallest deployable unit.",
    });

    const response = await addCard(simpleCard("ckad-intruder", "ckad-shared-id"), await getAccessToken());

    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "A card with this id already exists" });
    expect(await getCard("ckad-shared-id")).toMatchObject({ sourceId: "ckad-owner", readiness: "READY" });
    expect((await getCard("ckad-shared-id"))?.data).toEqual({
      frontText: "What is a Pod?",
      backText: "The smallest deployable unit.",
    });
    expect(await cardIds("ckad-intruder")).toEqual([]);
  });

  test("refuses a card type the source does not hold even for an existing id", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createCard({
      id: "goethe-a1-haus",
      sourceId: "goethe-a1",
      readiness: "DRAFT",
      frontText: "das Haus",
      backText: "ház",
    });

    const response = await addCard(simpleCard("goethe-a1", "goethe-a1-haus"), await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect((await getCard("goethe-a1-haus"))?.data).toEqual({ frontText: "das Haus", backText: "ház" });
  });

  test("refuses a card of a card type the source does not hold", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });

    const response = await addCard(
      { sourceId: "goethe-a1", type: "GRAMMAR", id: "rejected-grammar-card", sentence: "Ich gehe nach Hause." },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getCard("rejected-grammar-card")).toBeUndefined();
  });

  test("refuses a card without a card type", async () => {
    await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

    const response = await addCard(
      { sourceId: "ckad-import", id: "untyped-card", frontText: "Q", backText: "A" },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getCard("untyped-card")).toBeUndefined();
  });

  test("refuses a card with an empty front", async () => {
    await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

    const response = await addCard(
      { ...simpleCard("ckad-import", "empty-front"), frontText: "   " },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await cardIds("ckad-import")).toEqual([]);
  });

  test("refuses a vocabulary card without a word", async () => {
    await createSource({ id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" });

    const response = await addCard(
      { sourceId: "wortschatz", type: "VOCABULARY", id: "wortschatz-leer", word: "  ", hu: "üres" },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await cardIds("wortschatz")).toEqual([]);
  });

  test("refuses a speech card with a grammar field", async () => {
    await createSource({ id: "saetze", name: "Sätze", languageLevel: "A1", cardTypes: "SPEECH" });

    const response = await addCard(
      { sourceId: "saetze", type: "SPEECH", id: "saetze-tag", sentence: "Guten Tag!", hint: "Greeting" },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await cardIds("saetze")).toEqual([]);
  });

  test("refuses a grammar card with an English translation", async () => {
    await createSource({ id: "grammatik", name: "Grammatik", languageLevel: "A1", cardTypes: "GRAMMAR" });

    const response = await addCard(
      { sourceId: "grammatik", type: "GRAMMAR", id: "grammatik-gehen", sentence: "Ich gehe.", en: "I go." },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await cardIds("grammatik")).toEqual([]);
  });

  test("refuses a card whose source identifier is too long", async () => {
    const response = await addCard(simpleCard("s".repeat(256), "long-source-card"), await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getCard("long-source-card")).toBeUndefined();
  });

  test("adds a card to a source with an empty identifier", async () => {
    await createSource({ id: "", name: "!?", languageLevel: "A1" });

    const response = await addCard(simpleCard("", "unnamed-card"), await getAccessToken());

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual({ id: "unnamed-card" });
    expect(await cardIds("")).toEqual(["unnamed-card"]);
  });
});
