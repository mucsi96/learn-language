// The server's own checks of photos for grammar cards: requests the page viewer never sends.
import { expect, test } from "vitest";
import { aiRequests, answerExercises, answerLesson, photoRequests } from "../ai.ts";
import { anna, ben, getAccessToken, getAccessTokenOf, getReaderAccessToken } from "../auth.ts";
import {
  createImageCollection,
  createPdfSource,
  createPendingPhoto,
  enableForEveryTask,
  pendingPhotos,
  rememberedCalls,
} from "../db.ts";
import { pdfSaying } from "../pdf-making.ts";
import { bluePicture, redPicture } from "../pictures.ts";
import { pod, restart } from "../pod.ts";

const hour = 60 * 60 * 1000;
const model = "gpt-5.6-sol";

/** A photo of a lesson as it was captured. */
const lektion = { fileName: "lektion.jpg", data: redPicture.png };

/** Sends a request about a photo as the app does, from its own site, by default for Anna. */
const sendFromApp = async (
  method: "GET" | "PUT" | "DELETE" | "POST",
  path: string,
  { token = getAccessToken(), body }: { token?: string | Promise<string>; body?: Buffer | object } = {},
) =>
  fetch(`${pod.baseUrl}/api/pending-photo${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await token}`,
      "content-type": body instanceof Buffer ? "application/octet-stream" : "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: body instanceof Buffer ? new Uint8Array(body) : JSON.stringify(body),
  });

/** Asks to keep `photo` as the photo of the source `sourceId`. */
const keepPhoto = (sourceId: string, fileName: string, photo: Buffer, token?: string | Promise<string>) =>
  sendFromApp("PUT", `?${new URLSearchParams({ sourceId, fileName })}`, { token, body: photo });

/** Asks which photo waits at the source `sourceId`. */
const findPhoto = (sourceId: string, token?: string | Promise<string>) =>
  sendFromApp("GET", `?${new URLSearchParams({ sourceId })}`, { token });

/** Asks to have `count` sentences written for the lesson on the photo that waits at the source `sourceId`. */
const createSentences = (sourceId: string, count: number, token?: string | Promise<string>) =>
  sendFromApp("POST", "/sentences", { token, body: { sourceId, count } });

async function expectNoModelAsked(): Promise<void> {
  expect(await aiRequests()).toEqual([]);
  expect(await rememberedCalls()).toEqual([]);
}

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
  await createPendingPhoto({ sourceId: "grammar-a1", ...lektion, capturedAt: new Date(Date.now() - 23 * hour) });
  await createPendingPhoto({ sourceId: "grammar-a2", ...lektion, capturedAt: new Date(Date.now() - 25 * hour) });
  expect((await findPhoto("grammar-a2")).status).toBe(404);

  await restart("server");

  // Deleted in the background, so the service can answer before.
  await expect.poll(() => pendingPhotos("grammar-a2")).toEqual([]);
  expect(await pendingPhotos("grammar-a1")).toHaveLength(1);
  await waitingPhotoId("grammar-a1");
});

test("refuses numbers of sentences that make no sense", async () => {
  await enableForEveryTask(model);
  await createGrammarCollection("grammar-a1", "Grammar A1");
  await createPendingPhoto({ sourceId: "grammar-a1", ...lektion });
  await answerLesson();
  await answerExercises([{ sentence: " Heute [bin] ich müde. " }, { sentence: "  " }]);

  for (const count of [0, 51]) {
    const refused = await createSentences("grammar-a1", count);
    expect(refused.status, `${count}`).toBe(400);
    expect(await refused.json()).toEqual({ error: "Bad request" });
  }
  expect(await pendingPhotos("grammar-a1")).toHaveLength(1);
  await expectNoModelAsked();

  const written = await createSentences("grammar-a1", 50);

  expect(written.status).toBe(200);
  expect(await written.json()).toEqual({
    sentences: [{ sentence: "Heute [bin] ich müde.", cardId: "fb1cdc010b0b33fb", extractionModel: model }],
  });
  expect(await photoRequests()).toEqual([
    {
      model,
      prompt: expect.stringContaining("A1"),
      pictures: [{ mimeType: "image/jpeg", data: lektion.data.toString("base64") }],
    },
    { model, prompt: expect.stringContaining("exactly 50 new"), pictures: [] },
  ]);
  expect(await rememberedCalls()).toEqual([
    { model, type: "CHAT", task: "LESSON_DESCRIPTION" },
    { model, type: "CHAT", task: "CARD_GENERATION" },
  ]);
  expect(await pendingPhotos("grammar-a1")).toEqual([]);

  // One is the fewest.
  await createPendingPhoto({ sourceId: "grammar-a1", ...lektion });
  expect((await createSentences("grammar-a1", 1)).status).toBe(200);
});

test("finds no photo after 24 hours", async () => {
  await enableForEveryTask(model);
  await answerLesson();
  await answerExercises([{ sentence: "Heute [bin] ich müde." }]);
  await createGrammarCollection("grammar-a2", "Grammar A2");
  await createPendingPhoto({ sourceId: "grammar-a2", ...lektion, capturedAt: new Date(Date.now() - 25 * hour) });

  const refused = await createSentences("grammar-a2", 10);

  expect(refused.status).toBe(404);
  expect(await refused.json()).toEqual({ error: "Not found" });
  await expectNoModelAsked();
});

test("refuses changes without permission to create decks", async () => {
  await enableForEveryTask(model);
  await answerLesson();
  await answerExercises([{ sentence: "Heute [bin] ich müde." }]);
  await createGrammarCollection("grammar-a1", "Grammar A1");
  await createPendingPhoto({ sourceId: "grammar-a1", ...lektion });
  const readerToken = await getReaderAccessToken();
  // The photo is the reader's own.
  expect((await findPhoto("grammar-a1", readerToken)).status).toBe(200);

  for (const refused of [
    await keepPhoto("grammar-a1", "neu.jpg", bluePicture.png, readerToken),
    await createSentences("grammar-a1", 10, readerToken),
    await sendFromApp("DELETE", "?sourceId=grammar-a1", { token: readerToken }),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }

  expect(await pendingPhotos("grammar-a1")).toMatchObject([{ userId: anna, data: lektion.data }]);
  await expectNoModelAsked();
});

test("refuses requests that make no sense", async () => {
  await enableForEveryTask(model);
  await answerLesson();
  await answerExercises([{ sentence: "Heute [bin] ich müde." }]);
  await createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", cardTypes: "VOCABULARY", images: [] });
  await createGrammarCollection("grammar-a1", "Grammar A1");
  await createPdfSource({
    id: "grammatik",
    name: "Grammatik",
    cardTypes: "GRAMMAR",
    formatType: null,
    pdf: pdfSaying("Ich ___ müde."),
  });

  for (const sourceId of ["arbeitsblatt", "grammatik"]) {
    for (const refused of [
      await keepPhoto(sourceId, lektion.fileName, lektion.data),
      await createSentences(sourceId, 10),
    ]) {
      expect(refused.status, sourceId).toBe(400);
      expect(await refused.json()).toEqual({
        error: "Only an image collection with grammar cards can have a photo",
      });
    }
  }
  for (const refused of [
    await keepPhoto("no-such-source", lektion.fileName, lektion.data),
    await createSentences("no-such-source", 10),
    await createSentences("grammar-a1", 10),
  ]) {
    expect(refused.status).toBe(404);
    expect(await refused.json()).toEqual({ error: "Not found" });
  }

  for (const sourceId of ["arbeitsblatt", "grammatik", "grammar-a1", "no-such-source"])
    expect(await pendingPhotos(sourceId)).toEqual([]);
  await expectNoModelAsked();
});
