// What other apps in the same cluster ask the server, which no page shows.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createSourceGroup } from "../db.ts";
import { pod } from "../pod.ts";

const wordSourcesUrl = `${pod.serverUrl}/internal/word-sources`;

test("lists the source groups by name and the card types", async () => {
  await createSourceGroup({ id: "swiss", name: "Swiss German" });
  await createSourceGroup({ id: "german", name: "German" });

  const response = await fetch(wordSourcesUrl);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    sourceGroups: [
      { id: "german", name: "German" },
      { id: "swiss", name: "Swiss German" },
    ],
    cardTypes: ["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"],
  });
});

test("lists the source groups in German order, as the Source Groups page does", async () => {
  await createSourceGroup({ id: "zug", name: "Zug" });
  await createSourceGroup({ id: "uebungen", name: "Übungen" });
  await createSourceGroup({ id: "verben", name: "verben" });
  await createSourceGroup({ id: "alltag", name: "alltag" });

  const response = await fetch(wordSourcesUrl);

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    sourceGroups: [{ name: "alltag" }, { name: "Übungen" }, { name: "verben" }, { name: "Zug" }],
  });
});

test("lists the card types without source groups", async () => {
  const response = await fetch(wordSourcesUrl);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    sourceGroups: [],
    cardTypes: ["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"],
  });
});

test("does not serve the word sources under /api", async () => {
  const response = await fetch(`${pod.baseUrl}/api/internal/word-sources`, {
    headers: {
      authorization: `Bearer ${await getAccessToken()}`,
      "sec-fetch-site": "same-origin",
    },
  });

  expect(response.status).toBe(404);
});
