// The server's own checks of photos for grammar cards: requests the page viewer never sends.
import { expect, test } from "vitest";
import { anna, ben, getAccessToken, getAccessTokenOf } from "../auth.ts";
import { createImageCollection, createPendingPhoto, pendingPhotos } from "../db.ts";
import { bluePicture, redPicture } from "../pictures.ts";
import { pod, restart } from "../pod.ts";

const hour = 60 * 60 * 1000;

/** Sends a request about a photo as the app does, from its own site, by default for Anna. */
const sendFromApp = async (
  method: "GET" | "PUT" | "DELETE",
  path: string,
  { token = getAccessToken(), body }: { token?: string | Promise<string>; body?: Buffer } = {},
) =>
  fetch(`${pod.baseUrl}/api/pending-photo${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: body && new Uint8Array(body),
  });

/** Asks to keep `photo` as the photo of the source `sourceId`. */
const keepPhoto = (sourceId: string, fileName: string, photo: Buffer, token?: string | Promise<string>) =>
  sendFromApp("PUT", `?${new URLSearchParams({ sourceId, fileName })}`, { token, body: photo });

/** Asks which photo waits at the source `sourceId`. */
const findPhoto = (sourceId: string, token?: string | Promise<string>) =>
  sendFromApp("GET", `?${new URLSearchParams({ sourceId })}`, { token });

/** The identifier of the photo that waits at the source `sourceId`. */
async function waitingPhotoId(sourceId: string): Promise<string> {
  const found = await findPhoto(sourceId);
  expect(found.status).toBe(200);
  const { id } = (await found.json()) as { id: string };
  return id;
}

/** Adds an image collection for grammar cards without page images. */
const createGrammarCollection = (id: string, name: string) =>
  createImageCollection({ id, name, cardTypes: "GRAMMAR", images: [] });

test("refuses to keep another kind of file", async () => {
  await createGrammarCollection("grammar-a1", "Grammar A1");

  const refused = await keepPhoto("grammar-a1", "notes.txt", Buffer.from("Notizen"));

  expect(refused.status).toBe(400);
  expect(await refused.json()).toEqual({ error: "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" });
  expect(await pendingPhotos("grammar-a1")).toEqual([]);
  expect((await findPhoto("grammar-a1")).status).toBe(404);
});

test("keeps the latest photo for the learner who captured it", async () => {
  await createGrammarCollection("grammar-a1", "Grammar A1");
  const bensToken = await getAccessTokenOf(ben);
  expect((await keepPhoto("grammar-a1", "rot.JPG", redPicture.png)).status).toBe(204);
  const firstId = await waitingPhotoId("grammar-a1");

  expect((await keepPhoto("grammar-a1", "blau.png", bluePicture.png)).status).toBe(204);

  const now = Date.now();
  const stored = await pendingPhotos("grammar-a1");
  expect(stored).toEqual([
    {
      userId: anna,
      contentType: "image/png",
      data: bluePicture.png,
      capturedAt: expect.any(Date),
      expiresAt: new Date(stored[0].capturedAt.getTime() + 24 * hour),
    },
  ]);
  expect(Math.abs(stored[0].capturedAt.getTime() - now)).toBeLessThan(60_000);
  const id = await waitingPhotoId("grammar-a1");
  expect(id).not.toBe(firstId);
  const photo = await sendFromApp("GET", `/${id}`);
  expect(photo.status).toBe(200);
  expect(photo.headers.get("content-type")).toBe("image/png");
  expect(Buffer.from(await photo.arrayBuffer())).toEqual(bluePicture.png);
  expect((await sendFromApp("GET", `/${firstId}`)).status).toBe(404);

  expect((await findPhoto("grammar-a1", bensToken)).status).toBe(404);
  expect((await sendFromApp("GET", `/${id}`, { token: bensToken })).status).toBe(404);
  expect((await sendFromApp("DELETE", "?sourceId=grammar-a1", { token: bensToken })).status).toBe(204);
  expect(await pendingPhotos("grammar-a1")).toHaveLength(1);

  expect((await sendFromApp("DELETE", "?sourceId=grammar-a1")).status).toBe(204);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);
});

test("deletes an expired photo when the service starts", { timeout: 30_000 }, async () => {
  await createGrammarCollection("grammar-a1", "Grammar A1");
  await createGrammarCollection("grammar-a2", "Grammar A2");
  const photo = { fileName: "lektion.jpg", data: redPicture.png };
  await createPendingPhoto({ sourceId: "grammar-a1", ...photo, capturedAt: new Date(Date.now() - 23 * hour) });
  await createPendingPhoto({ sourceId: "grammar-a2", ...photo, capturedAt: new Date(Date.now() - 25 * hour) });
  expect((await findPhoto("grammar-a2")).status).toBe(404);

  await restart("server");

  // Deleted in the background, so the service can answer before.
  await expect.poll(() => pendingPhotos("grammar-a2")).toEqual([]);
  expect(await pendingPhotos("grammar-a1")).toHaveLength(1);
  await waitingPhotoId("grammar-a1");
});
