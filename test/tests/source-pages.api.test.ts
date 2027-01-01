// The own checks of the routes for pages and their pictures: requests without the needed permission or from
// another site, which the browser tests never send.
import { once } from "node:events";
import { request } from "node:http";
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createImageCollection, createPdfSource, pdfSettings } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { redPicture } from "../pictures.ts";
import { pod } from "../pod.ts";

const page10Path = "/source-page?id=goethe-a1&page=10";

/** Adds the PDF source "Goethe A1" with 29 pages, last visited at page 9. */
const createGoetheA1 = () =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), startPage: 9, lastVisitedPage: 9 });

/** Sends a request as the app does, from its own site, signed in with `token`. */
function sendFromApp(method: "GET" | "POST", path: string, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api${path}`, {
    method,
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
  const navigation = request(`${pod.baseUrl}/api${page10Path}`, {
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

  const refused = await sendFromApp("POST", page10Path, await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 9 });

  const allowed = await sendFromApp("POST", page10Path, await getAccessToken());

  expect(allowed.status).toBe(200);
  expect(await allowed.json()).toMatchObject({
    sourceType: "PDF",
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

  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    images: [{ fileName: "eins.png", data: redPicture.png }],
  });
  const imagePage = await sendFromApp("POST", "/source-page?id=arbeitsblatt&page=1", await getAccessToken());
  const { image, ...rest } = await imagePage.json();
  expect(rest).toEqual({ sourceType: "IMAGES", page: 1, rememberedAreas: [] });
  expect(image).toEqual({ id: expect.any(Number), fileName: "eins.png" });

  const refusedPicture = await sendFromApp("GET", `/page-images/${image.id}`, await getReaderAccessToken());

  expect(refusedPicture.status).toBe(403);
  expect(await refusedPicture.json()).toEqual({ error: "Forbidden" });

  const picture = await sendFromApp("GET", `/page-images/${image.id}`, await getAccessToken());

  expect(picture.status).toBe(200);
  expect(picture.headers.get("content-type")).toBe("image/png");
  expect(Buffer.from(await picture.arrayBuffer())).toEqual(redPicture.png);
});

test("refuses to read a page from another site", async () => {
  await createGoetheA1();

  expect(await openPage10FromAnotherSite(await getAccessToken())).toBe(403);

  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 9 });
});
