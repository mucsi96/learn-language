// The page route's own checks: requests without the needed permission or from
// another site, which the browser tests never send.
import { once } from "node:events";
import { request } from "node:http";
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createPdfSource, pdfSettings } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const page10Url = `${pod.baseUrl}/api/source-page?id=goethe-a1&page=10`;

/** Adds the PDF source "Goethe A1" with 29 pages, last visited at page 9. */
const createGoetheA1 = () =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), startPage: 9, lastVisitedPage: 9 });

/** Asks for page 10 as the app does, from its own site, signed in with `token`. */
function readPage10FromApp(token: string): Promise<Response> {
  return fetch(page10Url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}

/**
 * Asks for page 10 as a browser does when a form on another site sends its learner there. The status of the
 * answer. Not with `fetch`, which replaces `Sec-Fetch-Mode` with its own.
 */
async function openPage10FromAnotherSite(token: string): Promise<number | undefined> {
  const navigation = request(page10Url, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "cross-site",
      "sec-fetch-mode": "navigate",
      "sec-fetch-dest": "document",
      origin: "https://attacker.example",
    },
  });
  navigation.end();
  const [response] = await once(navigation, "response");
  response.resume();
  return response.statusCode;
}

test("refuses to read a page without permission to create decks", async () => {
  await createGoetheA1();

  const refused = await readPage10FromApp(await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 9 });

  const allowed = await readPage10FromApp(await getAccessToken());

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toMatchObject({
    page: 10,
    pageCount: 29,
    width: 595,
    height: 842,
    pieces: [
      { text: "ankommen", x: 60, y: 79 },
      { text: "die Ankunft", x: 60, y: 100 },
      { text: "Seite 10", x: 280, y: 800, size: expect.closeTo(11), angle: 0 },
    ],
    rememberedAreas: [],
  });
  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 10 });
});

test("refuses to read a page from another site", async () => {
  await createGoetheA1();

  expect(await openPage10FromAnotherSite(await getAccessToken())).toBe(403);

  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 9 });
});
