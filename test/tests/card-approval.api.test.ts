// Who may list the cards in review and approve a card, and which: the browser
// tests stand in for the gateway with a token that may create decks, and the
// page offers no approval while the rule of the card's kind is not met, so these
// refusals can only be seen here.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  createGrammarCard,
  createPictures,
  createSentenceCard,
  createVocabularyCard,
  yellowPictureId,
} from "../cards.ts";
import { createSource, getCard } from "../db.ts";
import { pod } from "../pod.ts";

/** Adds Goethe A1 with verwalten-kezelni waiting in review, its chosen example with one picture. */
async function createVerwalten({ favourite }: { favourite: boolean }): Promise<void> {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createPictures();
  await createVocabularyCard({
    id: "verwalten-kezelni",
    readiness: "IN_REVIEW",
    word: "verwalten",
    hungarian: "kezelni",
    examples: [{ german: "Er verwaltet das System.", chosen: true, pictures: [{ id: yellowPictureId, favourite }] }],
  });
}

/** The headers of a request the app sends from its own site. */
function appHeaders(token: string): Record<string, string> {
  return {
    authorization: `Bearer ${token}`,
    "sec-fetch-site": "same-origin",
    "sec-fetch-mode": "cors",
    "sec-fetch-dest": "empty",
  };
}

/** Asks to approve a card with the changes `edit` as the app does, from its own site. */
function approve(token: string, card: { sourceId: string; id: string }, edit: object): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/card/approve?${new URLSearchParams(card)}`, {
    method: "POST",
    headers: { ...appHeaders(token), "content-type": "application/json", origin: pod.baseUrl },
    body: JSON.stringify(edit),
  });
}

/** Asks to approve verwalten-kezelni, translated as "igazgatni". */
function approveVerwalten(token: string, { favourite }: { favourite: boolean }): Promise<Response> {
  return approve(
    token,
    { sourceId: "goethe-a1", id: "verwalten-kezelni" },
    {
      type: "VOCABULARY",
      word: "verwalten",
      forms: [],
      translation: { hu: "igazgatni" },
      examples: [
        {
          de: "Er verwaltet das System.",
          translation: {},
          isSelected: true,
          pictures: [{ id: yellowPictureId, isFavorite: favourite }],
        },
      ],
    },
  );
}

test("refuses to list cards in review without permission to create decks", async () => {
  await createVerwalten({ favourite: true });

  const response = await fetch(`${pod.baseUrl}/api/cards/in-review`, {
    headers: appHeaders(await getReaderAccessToken()),
  });

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "Forbidden" });
});

test("refuses to approve a card without permission to create decks", async () => {
  await createVerwalten({ favourite: true });
  const before = await getCard("verwalten-kezelni");

  const response = await approveVerwalten(await getReaderAccessToken(), { favourite: true });

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "Forbidden" });
  expect(before?.readiness).toBe("IN_REVIEW");
  expect(await getCard("verwalten-kezelni")).toEqual(before);
});

test("refuses to approve a card without a favourite picture", async () => {
  await createVerwalten({ favourite: false });
  const before = await getCard("verwalten-kezelni");

  const response = await approveVerwalten(await getAccessToken(), { favourite: false });

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "The chosen example needs a favourite picture" });
  expect(before?.readiness).toBe("IN_REVIEW");
  expect(await getCard("verwalten-kezelni")).toEqual(before);
});

test("refuses to approve a sentence card without a favourite picture", async () => {
  await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
  await createPictures();
  await createSentenceCard({
    id: "guten-abend",
    readiness: "IN_REVIEW",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    pictures: [{ id: yellowPictureId, favourite: false }],
  });
  const before = await getCard("guten-abend");

  const response = await approve(
    await getAccessToken(),
    { sourceId: "speech-a1", id: "guten-abend" },
    {
      type: "SPEECH",
      de: "Guten Abend!",
      translation: { hu: "Szép estét!" },
      pictures: [{ id: yellowPictureId, isFavorite: false }],
    },
  );

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "The sentence needs a favourite picture" });
  expect(before?.readiness).toBe("IN_REVIEW");
  expect(await getCard("guten-abend")).toEqual(before);
});

test("refuses to approve a grammar card without a gap", async () => {
  await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({
    id: "gehen-perfekt",
    readiness: "IN_REVIEW",
    german: "Ich bin nach Hause gegangen.",
    hungarian: "Hazamentem.",
  });
  const before = await getCard("gehen-perfekt");

  const response = await approve(
    await getAccessToken(),
    { sourceId: "grammar-a1", id: "gehen-perfekt" },
    { type: "GRAMMAR", de: "Ich bin [] nach Hause gegangen.", translation: { hu: "Hazamentem." } },
  );

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "The sentence needs a gap" });
  expect(before?.readiness).toBe("IN_REVIEW");
  expect(await getCard("gehen-perfekt")).toEqual(before);
});
