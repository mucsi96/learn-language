// The server's own checks of page images: requests the page viewer never sends.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createImageCollection, createPdfSource, createSource, pageImages, pdfSettings } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { bluePicture, redPicture } from "../pictures.ts";
import { pod } from "../pod.ts";

/** Sends a request about a page image as the app does, from its own site, by default for a learner allowed to create decks. */
const sendFromApp = async (
  method: "POST" | "DELETE",
  query: Record<string, string>,
  { token = getAccessToken(), body }: { token?: Promise<string>; body?: Buffer } = {},
) =>
  fetch(`${pod.baseUrl}/api/source-image?${new URLSearchParams(query)}`, {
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

/** Asks to add `file` to the source with the identifier `id`. */
const addImage = (id: string, fileName: string, file = redPicture.png, token?: Promise<string>) =>
  sendFromApp("POST", { id, fileName }, { token, body: file });

/** Asks to delete the image of the page `page` of the source with the identifier `id`. */
const deleteImage = (id: string, page: number, token?: Promise<string>) =>
  sendFromApp("DELETE", { id, page: String(page) }, { token });

test("refuses to add another kind of file", async () => {
  await createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", images: [] });

  for (const fileName of ["Wortliste.pdf", "png", `${"n".repeat(252)}.png`]) {
    const refused = await addImage("arbeitsblatt", fileName);

    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({ error: "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed" });
  }
  expect(await pdfSettings("arbeitsblatt")).toMatchObject({ fileNames: [] });
  expect(await pageImages("arbeitsblatt")).toEqual([]);

  const longestName = `${"n".repeat(251)}.PNG`;
  const added = await addImage("arbeitsblatt", longestName);

  expect(added.status).toBe(201);
  expect(await added.json()).toEqual({ page: 1, image: { id: expect.any(Number), fileName: longestName } });
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: longestName }]);
});

test("refuses to add an image to anything but an image collection", async () => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(2), fileName: "Wortliste.pdf" });
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1", sourceType: "JSON" });
  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    images: [{ fileName: "eins.png", data: redPicture.png }],
  });

  for (const id of ["goethe-a1", "ckad-prep"]) {
    const refused = await addImage(id, "eins.png");

    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({ error: "Only an image collection can have page images" });
    expect(await pageImages(id)).toEqual([]);
  }
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: ["Wortliste.pdf"] });

  const toNoSource = await addImage("no-such-source", "eins.png");

  expect(toNoSource.status).toBe(404);
  expect(await toNoSource.json()).toEqual({ error: "Not found" });

  const added = await addImage("arbeitsblatt", "eins.png", bluePicture.png);

  expect(added.status).toBe(201);
  expect(await added.json()).toEqual({ page: 2, image: { id: expect.any(Number), fileName: "eins.png" } });
  expect(await pageImages("arbeitsblatt")).toEqual([
    { page: 1, fileName: "eins.png" },
    { page: 2, fileName: "eins.png" },
  ]);
});

test("images added at the same time become pages of their own", async () => {
  await createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", images: [] });

  const added = await Promise.all(["a.png", "b.png", "c.png", "d.png"].map((name) => addImage("arbeitsblatt", name)));

  expect(added.map(({ status }) => status)).toEqual([201, 201, 201, 201]);
  expect((await pageImages("arbeitsblatt")).map(({ page }) => page)).toEqual([1, 2, 3, 4]);
});

test("finds nothing to delete on an empty page or in an unknown source", async () => {
  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    images: [{ fileName: "eins.png", data: redPicture.png }],
  });

  for (const refused of [await deleteImage("arbeitsblatt", 2), await deleteImage("no-such-source", 1)]) {
    expect(refused.status).toBe(404);
    expect(await refused.json()).toEqual({ error: "Not found" });
  }
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: "eins.png" }]);
});

test("refuses to change page images without permission to create decks", async () => {
  await createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    images: [{ fileName: "eins.png", data: redPicture.png }],
  });

  for (const refused of [
    await addImage("arbeitsblatt", "zwei.png", bluePicture.png, getReaderAccessToken()),
    await deleteImage("arbeitsblatt", 1, getReaderAccessToken()),
  ]) {
    expect(refused.status).toBe(403);
    expect(await refused.json()).toEqual({ error: "Forbidden" });
  }
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: "eins.png" }]);

  expect((await deleteImage("arbeitsblatt", 1)).status).toBe(204);
  expect(await pageImages("arbeitsblatt")).toEqual([]);
});
