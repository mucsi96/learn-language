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

/** Sends a request as the app does, signed in with `token`. */
function send(method: string, path: string, token: string, body?: object): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: body && JSON.stringify(body),
  });
}

/** Asks for the words in `areas` of a source. */
const findWords = (areas: object[], token: string, sourceId = "arbeitsblatt") =>
  send("POST", "source-page/words", token, { sourceId, areas });

/** Asks to remember `areas` of a source. */
const remember = (areas: object[], token: string, sourceId = "arbeitsblatt") =>
  send("POST", "source-page/areas", token, { sourceId, areas });

/** Page 1 of "Arbeitsblatt" as the product answers it. */
async function readPage1(token: string): Promise<unknown> {
  const read = await send("POST", "source-page?id=arbeitsblatt&page=1", token);
  expect(read.status).toBe(200);
  return read.json();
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
  const imageId = await pageImageId("arbeitsblatt", 1);
  const area = { imageId, page: 1, edges };

  const readerToken = await getReaderAccessToken();
  for (const ask of [findWords, remember]) {
    const refused = await ask([area], readerToken);
    expect(refused.status, ask.name).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  await expectNothingRemembered();

  const token = await getAccessToken();
  const allowed = await findWords([area], token);

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toMatchObject({
    words: [{ word: "hören", extractionModel: "gpt-5.6-sol", translation: { cardId: "horen-hallani" } }],
  });
  const requests = await wordRequests();
  expect(requests).toMatchObject([{ model: "gpt-5.6-sol", pictures: [{ mimeType: "image/png" }] }]);
  expect(requests[0].pictures.map(({ data }) => pngSize(data))).toEqual([{ width: 200, height: 300 }]);

  expect((await remember([area], token)).status).toBe(204);

  expect(await rememberedAreas("arbeitsblatt")).toEqual([{ fileName: "eins.png", page: 1, edges }]);
  expect(await readPage1(token)).toEqual({
    sourceType: "IMAGES",
    page: 1,
    image: { id: imageId, fileName: "eins.png" },
    rememberedAreas: [edges],
  });

  expect((await send("DELETE", "source-image?id=arbeitsblatt&page=1", token)).status).toBe(204);

  expect(await rememberedAreas("arbeitsblatt")).toEqual([]);
  expect(await readPage1(token)).toEqual({ sourceType: "IMAGES", page: 1, image: null, rememberedAreas: [] });
});

test("refuses areas of page images that make no sense", async () => {
  await createArbeitsblatt(eins, { fileName: "kaputt.png", data: Buffer.from("no picture") });
  await createImageCollection({ id: "notizen", name: "Notizen", images: [eins] });
  const token = await getAccessToken();
  const area = { imageId: await pageImageId("arbeitsblatt", 1), page: 1, edges };
  const unreadable = { ...area, imageId: await pageImageId("arbeitsblatt", 2), page: 2 };

  for (const ask of [findWords, remember]) {
    for (const areas of [
      [{ ...area, edges: { ...edges, right: edges.left } }],
      [{ ...area, edges: { ...edges, right: 1.01 } }],
      [unreadable],
      [area, { ...area, edges: { ...edges, bottom: edges.top } }],
      // On no file, and on two at once.
      [{ page: 1, edges }],
      [{ ...area, fileName: "eins.png" }],
    ]) {
      const refused = await ask(areas, token);
      expect(refused.status, `${ask.name} ${JSON.stringify(areas)}`).toBe(400);
    }
    for (const refused of [
      await ask([area, { ...area, page: 3 }], token),
      await ask([area], token, "notizen"),
      await ask([area], token, "no-such-source"),
    ]) {
      expect(refused.status, ask.name).toBe(404);
      expect(await refused.json()).toEqual({ error: "Not found" });
    }
  }
  await expectNothingRemembered();
});
