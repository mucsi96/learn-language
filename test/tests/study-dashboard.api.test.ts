// The overview's own check: the browser tests stand in for the gateway with a
// token that may read decks, so a refusal can only be seen here.
import { expect, test } from "vitest";
import { getAccessTokenWithoutRoles } from "../auth.ts";
import { createCard, createSource } from "../db.ts";
import { pod } from "../pod.ts";

const day = 24 * 60 * 60 * 1000;

test("refuses the due counts without permission to read decks", async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createCard({
    id: "bleiben-maradni",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "maradni",
    backText: "bleiben",
    due: new Date(Date.now() - day),
  });
  const dayStart = new Date(Date.now() - day / 2);
  const query = new URLSearchParams({
    dayStart: dayStart.toISOString(),
    dayEnd: new Date(dayStart.getTime() + day).toISOString(),
  });

  const response = await fetch(`${pod.baseUrl}/api/study/due-counts?${query}`, {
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
