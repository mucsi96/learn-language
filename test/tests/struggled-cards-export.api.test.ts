// The permission the PDF of struggled cards needs; what it shows is tested through the button.
import { expect, test } from "vitest";
import { getAccessTokenWithoutRoles } from "../auth.ts";
import { createVocabularyCard } from "../cards.ts";
import { createSource } from "../db.ts";
import { pod } from "../pod.ts";
import { createSessionOf } from "../study.ts";

test("refuses the export without permission to read decks", async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "haus", word: "Haus", hungarian: "ház" });
  const session = { id: "3e5d7c9b-1a2f-4b6c-8d0e-7f9a1b3c5d2e", sourceId: "goethe-a1" };
  await createSessionOf(session, [{ cardId: "haus", rating: 1 }]);

  const response = await fetch(`${pod.baseUrl}/api/study/sessions/${session.id}/struggled-cards-export`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${await getAccessTokenWithoutRoles()}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({
      dayStart: new Date(Date.now() - 12 * 60 * 60 * 1000).toISOString(),
      learnerName: "Test",
    }),
  });

  expect(response.status).toBe(403);
  expect(await response.json()).toEqual({ error: "Forbidden" });
});
