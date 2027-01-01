// The server's own checks of page images: requests the page viewer never sends.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createImageCollection, createPdfSource, createSource, pageImages, pdfSettings } from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { bluePicture, redPicture } from "../pictures.ts";
import { pod } from "../pod.ts";

/** Asks to add `file` to the source with the identifier `id`, as the app does for a learner allowed to create decks. */
const addImage = async (id: string, fileName: string, file = redPicture.png) =>
  fetch(`${pod.baseUrl}/api/source-image?${new URLSearchParams({ id, fileName })}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${await getAccessToken()}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: new Uint8Array(file),
  });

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
