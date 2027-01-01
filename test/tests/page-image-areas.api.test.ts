// The server's own checks of areas on page images: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { aiRequests, answerDrafts, answerWords, wordRequests } from "../ai.ts";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  createImageCollection,
  enableModels,
  type PageImageFile,
  pageImageId,
  rememberedAreas,
  rememberedCalls,
} from "../db.ts";
import { createArbeitsblatt } from "../page-images.ts";
import { pngSize, redAboveBlue } from "../pictures.ts";
import { pod } from "../pod.ts";

/** A page image of 800 by 1200 pixels. */
const eins: PageImageFile = { fileName: "eins.png", data: redAboveBlue.png };

/** From a quarter of a picture's width and height to half of both. */
const edges = { left: 0.25, top: 0.25, right: 0.5, bottom: 0.5 };

/** Asks for the words in `areas` of a source as the app does, signed in with `token`. */
function findWords(areas: object[], token: string, sourceId = "arbeitsblatt"): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/words`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ sourceId, areas }),
  });
}

async function expectNothingRemembered(): Promise<void> {
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
  expect(await rememberedAreas("arbeitsblatt")).toEqual([]);
}

beforeEach(async () => {
  await enableModels([{ model: "gpt-5.6-sol", task: "EXTRACTION", primary: true }]);
  await answerWords([{ word: "hören" }]);
});

test("refuses areas of page images without permission to create decks", async () => {
  await createArbeitsblatt(eins);
  await enableModels([{ model: "grok-4.6", task: "TRANSLATION", primary: true }]);
  await answerDrafts({ hungarian: { hören: "hallani" } });
  const area = { imageId: await pageImageId("arbeitsblatt", 1), page: 1, edges };

  const refused = await findWords([area], await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  await expectNothingRemembered();

  const allowed = await findWords([area], await getAccessToken());

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toMatchObject({
    words: [{ word: "hören", extractionModel: "gpt-5.6-sol", translation: { cardId: "horen-hallani" } }],
  });
  const requests = await wordRequests();
  expect(requests).toMatchObject([{ model: "gpt-5.6-sol", pictures: [{ mimeType: "image/png" }] }]);
  expect(requests[0].pictures.map(({ data }) => pngSize(data))).toEqual([{ width: 200, height: 300 }]);
});

test("refuses areas of page images that make no sense", async () => {
  await createArbeitsblatt(eins, { fileName: "kaputt.png", data: Buffer.from("no picture") });
  await createImageCollection({ id: "notizen", name: "Notizen", images: [eins] });
  const token = await getAccessToken();
  const area = { imageId: await pageImageId("arbeitsblatt", 1), page: 1, edges };
  const unreadable = { ...area, imageId: await pageImageId("arbeitsblatt", 2), page: 2 };

  for (const areas of [
    [{ ...area, edges: { ...edges, right: edges.left } }],
    [{ ...area, edges: { ...edges, right: 1.01 } }],
    [unreadable],
    [area, { ...area, edges: { ...edges, bottom: edges.top } }],
    // On no file, and on two at once.
    [{ page: 1, edges }],
    [{ ...area, fileName: "eins.png" }],
  ]) {
    const refused = await findWords(areas, token);
    expect(refused.status, JSON.stringify(areas)).toBe(400);
  }
  for (const refused of [
    await findWords([area, { ...area, page: 3 }], token),
    await findWords([area], token, "notizen"),
    await findWords([area], token, "no-such-source"),
  ]) {
    expect(refused.status).toBe(404);
    expect(await refused.json()).toEqual({ error: "Not found" });
  }
  await expectNothingRemembered();
});
