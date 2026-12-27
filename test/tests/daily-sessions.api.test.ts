// The cleanup's own check: the browser tests stand in for the gateway with a
// token that may create decks, so a refusal can only be seen here.
import { expect, test } from "vitest";
import { getReaderAccessToken } from "../auth.ts";
import { createCard, createSource, createStudySession, todaySessionCards } from "../db.ts";
import { pod } from "../pod.ts";

test("refuses to discard the sessions without permission to create decks", async () => {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });
  await createCard({
    id: "bleiben-maradni",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "maradni",
    backText: "bleiben",
  });
  await createStudySession({
    id: "7b2e4d6f-8a1c-4e3b-9f5d-0c1b2a394857",
    sourceId: "goethe-a1",
    createdAt: new Date(),
    cardIds: ["bleiben-maradni"],
  });

  const response = await fetch(`${pod.baseUrl}/api/study/sessions`, {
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
  expect(await todaySessionCards("goethe-a1")).toEqual(["bleiben-maradni"]);
});
