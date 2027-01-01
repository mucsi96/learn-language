// The server's own checks of remembering areas: learners and requests the page viewer never lets through.
import { beforeEach, expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createPdfSource, rememberedAreas } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

/** Around "aber" to "Vor der Abfahrt rufe ich an." on page 9 of the textbook, in points. */
const edges = { left: 50.5, top: 60.25, right: 400, bottom: 150 };

/** That area with its place, as the page viewer sends it. */
const areaOfPage9 = { fileName: "A1_SD1_Wortliste_02.pdf", page: 9, edges };

/** Asks to remember areas as the app does, signed in with `token`. */
function remember(request: object, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source-page/areas`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(request),
  });
}

beforeEach(() =>
  createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: textbook(29),
    fileName: "A1_SD1_Wortliste_02.pdf",
  }),
);

test("refuses to remember areas without permission to create decks", async () => {
  const request = { sourceId: "goethe-a1", areas: [areaOfPage9] };

  const refused = await remember(request, await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await rememberedAreas("goethe-a1")).toEqual([]);

  const token = await getAccessToken();
  for (const time of ["first", "second"]) {
    const allowed = await remember(request, token);
    expect(allowed.status, time).toBe(204);
  }

  expect(await rememberedAreas("goethe-a1")).toEqual([areaOfPage9]);

  // Edges the server has to round, and the same area twice in one request.
  const areaOfPage10 = { ...areaOfPage9, page: 10, edges: { ...edges, left: 50.1, right: 400.7 } };
  const more = { sourceId: "goethe-a1", areas: [areaOfPage9, areaOfPage10, areaOfPage10] };
  for (const time of ["first", "second"]) {
    const allowed = await remember(more, token);
    expect(allowed.status, time).toBe(204);
  }

  expect(await rememberedAreas("goethe-a1")).toEqual([
    areaOfPage9,
    {
      ...areaOfPage10,
      edges: { ...edges, left: expect.closeTo(50.1, 4), right: expect.closeTo(400.7, 4) },
    },
  ]);
});

test("refuses requests that make no sense", async () => {
  const token = await getAccessToken();

  for (const areas of [
    [],
    [{ ...areaOfPage9, edges: { ...edges, right: edges.left } }],
    // The page is 595 points wide.
    [{ ...areaOfPage9, edges: { ...edges, right: 596 } }],
    [areaOfPage9, { ...areaOfPage9, page: 30 }],
    [areaOfPage9, { ...areaOfPage9, page: 0 }],
  ]) {
    const refused = await remember({ sourceId: "goethe-a1", areas }, token);
    expect(refused.status, JSON.stringify(areas)).toBe(400);
  }
  for (const unknown of [
    { sourceId: "no-such-source", areas: [{ ...areaOfPage9, page: 1 }] },
    { sourceId: "goethe-a1", areas: [areaOfPage9, { ...areaOfPage9, fileName: "Teil 2.pdf", page: 1 }] },
  ]) {
    const refused = await remember(unknown, token);
    expect(refused.status, JSON.stringify(unknown)).toBe(404);
    expect(await refused.json()).toEqual({ error: "Not found" });
  }
  expect(await rememberedAreas("goethe-a1")).toEqual([]);
});
