// The server's own checks of a PDF source: files, learners and settings the Add Source dialog never lets through.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createPdfSource, createSource, getSource, lastVisited, pdfSettings, sourceIds } from "../db.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

/** Sends a request as the app does, from its own site, signed in with `token`. */
function sendFromApp(
  path: string,
  token: string,
  init: RequestInit & { headers?: Record<string, string> },
): Promise<Response> {
  return fetch(`${pod.baseUrl}/api${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
      ...init.headers,
    },
  });
}

/** Uploads `file` under the name `fileName`. */
const upload = (fileName: string, file: Buffer, token: string) =>
  sendFromApp(`/documents?${new URLSearchParams({ fileName })}`, token, {
    method: "PUT",
    body: new Uint8Array(file),
  });

/** Adds `file` to the source with the identifier `id` under the name `fileName`. */
const addToSource = (id: string, fileName: string, file: Buffer, token: string) =>
  sendFromApp(`/source-document?${new URLSearchParams({ id, fileName })}`, token, {
    method: "PUT",
    body: new Uint8Array(file),
  });

/** What the Add Source dialog sends for the PDF source "Goethe A1" with vocabulary cards. */
const pdfSource = {
  name: "Goethe A1",
  sourceType: "PDF",
  fileName: "Wortliste.pdf",
  startPage: 2,
  formatType: "FLOWING_TEXT",
  cardTypes: ["VOCABULARY"],
  languageLevel: "A1",
  cardLimit: 50,
  newCardLimit: 50,
  newCardIntroduction: "DIRECT",
  aiLanguage: "HUNGARIAN",
  typingPractice: false,
};

/** The same source as a JSON source, which has none of a PDF source's settings. */
const jsonSource = { ...pdfSource, sourceType: "JSON", fileName: null, startPage: null, formatType: null };

/** Asks to add a source, as a learner allowed to create decks. */
const addSource = async (source: Record<string, unknown>) =>
  sendFromApp("/sources", await getAccessToken(), {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(source),
  });

/** The texts on page 1 of goethe-a1, as a learner allowed to create decks sees them. */
async function textsOnPage1(): Promise<string[]> {
  const response = await sendFromApp("/source-page?id=goethe-a1&page=1", await getAccessToken(), { method: "POST" });
  expect(response.status).toBe(200);
  const { pieces } = (await response.json()) as { pieces: { text: string }[] };
  return pieces.map(({ text }) => text);
}

test("refuses to upload another kind of file", async () => {
  const token = await getAccessToken();
  const file = pdfSaying("Notizen");
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(2), fileName: "Teil 1.pdf" });
  const addToGoethe = (fileName: string) => addToSource("goethe-a1", fileName, file, token);

  for (const fileName of ["notes.txt", `${"n".repeat(252)}.pdf`]) {
    for (const refused of [await upload(fileName, file, token), await addToGoethe(fileName)]) {
      expect(refused.status).toBe(400);
      expect(await refused.json()).toEqual({ error: "Only PDF files are allowed" });
    }
  }
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: ["Teil 1.pdf"] });

  expect((await upload("NOTES.PDF", file, token)).status).toBe(204);
  expect((await addToGoethe("NOTES.PDF")).status).toBe(204);
});

test("refuses to upload without permission to create decks", async () => {
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: pdfSaying("Ausgabe 2012"),
    fileName: "Wortliste.pdf",
  });
  const newEdition = pdfSaying("Ausgabe 2026");

  const refused = await upload("Wortliste.pdf", newEdition, await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await textsOnPage1()).toEqual(["Ausgabe 2012"]);

  const allowed = await upload("Wortliste.pdf", newEdition, await getAccessToken());

  expect(allowed.status).toBe(204);
  expect(await textsOnPage1()).toEqual(["Ausgabe 2026"]);
});

test("refuses a PDF source that is not complete", async () => {
  expect((await upload("Wortliste.pdf", textbook(2), await getAccessToken())).status).toBe(204);

  for (const source of [
    { ...pdfSource, fileName: null },
    { ...pdfSource, fileName: "Grammatik.pdf" },
    { ...pdfSource, startPage: 0 },
    { ...pdfSource, formatType: null },
    { ...jsonSource, fileName: "Wortliste.pdf" },
    { ...jsonSource, startPage: 2 },
    { ...jsonSource, formatType: "FLOWING_TEXT" },
  ]) {
    expect((await addSource(source)).status, JSON.stringify(source)).toBe(400);
  }
  expect(await sourceIds()).toEqual([]);

  // Typing practice is always off for a PDF source.
  const complete = await addSource({ ...pdfSource, typingPractice: true });

  expect(complete.status).toBe(201);
  expect(await getSource("goethe-a1")).toMatchObject({
    name: "Goethe A1",
    sourceType: "PDF",
    cardTypes: "VOCABULARY",
    typingPractice: false,
  });
  expect(await pdfSettings("goethe-a1")).toEqual({
    startPage: 2,
    formatType: "FLOWING_TEXT",
    lastVisitedPage: null,
    fileNames: ["Wortliste.pdf"],
  });
});

test("a source added under a taken identifier takes the new settings and keeps its PDFs", async () => {
  const visited = { id: "goethe-a1", name: "Goethe A1", startPage: 9, lastVisitedPage: 11 };
  await createPdfSource({ ...visited, pdf: textbook(29), fileName: "A.pdf" });
  expect((await upload("Wortliste.pdf", textbook(2), await getAccessToken())).status).toBe(204);

  // Added twice, the PDF still belongs to the source only once.
  for (const source of [pdfSource, pdfSource]) {
    expect((await addSource(source)).status).toBe(201);
    expect(await pdfSettings("goethe-a1")).toEqual({
      startPage: 2,
      formatType: "FLOWING_TEXT",
      lastVisitedPage: null,
      fileNames: ["A.pdf", "Wortliste.pdf"],
    });
    expect(await lastVisited("goethe-a1")).toEqual({ page: null, fileName: null });
  }

  expect(await textsOnPage1()).toEqual(["Seite 1"]);
  expect(await pdfSettings("goethe-a1")).toMatchObject({ lastVisitedPage: 1 });
  expect((await addSource(jsonSource)).status).toBe(201);

  expect(await getSource("goethe-a1")).toMatchObject({ sourceType: "JSON" });
  expect(await pdfSettings("goethe-a1")).toEqual({
    startPage: null,
    formatType: null,
    lastVisitedPage: null,
    fileNames: ["A.pdf", "Wortliste.pdf"],
  });
});

test("refuses to add a PDF without permission to create decks", async () => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), fileName: "Teil 1.pdf" });
  const file = pdfSaying("Teil 2, Seite 1");

  const refused = await addToSource("goethe-a1", "Teil 2.pdf", file, await getReaderAccessToken());

  expect(refused.status).toBe(403);
  expect(await refused.json()).toEqual({ error: "Forbidden" });
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: ["Teil 1.pdf"] });

  const allowed = await addToSource("goethe-a1", "Teil 2.pdf", file, await getAccessToken());

  expect(allowed.status).toBe(204);
  expect(await pdfSettings("goethe-a1")).toMatchObject({ fileNames: ["Teil 1.pdf", "Teil 2.pdf"] });
});

test("refuses to add a PDF to anything but a PDF source", async () => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "B1", sourceType: "JSON" });
  await createPdfSource({
    id: "goethe-a1",
    name: "Goethe A1",
    pdf: pdfSaying("Ausgabe 2012"),
    fileName: "Teil 2.pdf",
  });
  const token = await getAccessToken();
  const newEdition = pdfSaying("Ausgabe 2026");

  const toJsonSource = await addToSource("ckad-prep", "Teil 2.pdf", newEdition, token);

  expect(toJsonSource.status).toBe(400);
  expect(await toJsonSource.json()).toEqual({ error: "Only a PDF source can have PDFs" });
  expect(await pdfSettings("ckad-prep")).toMatchObject({ fileNames: [] });

  const toNoSource = await addToSource("no-such-source", "Teil 2.pdf", newEdition, token);

  expect(toNoSource.status).toBe(404);
  expect(await toNoSource.json()).toEqual({ error: "Not found" });
  // A file belongs to every source that has one of its name, so a refused one must not replace it.
  expect(await textsOnPage1()).toEqual(["Ausgabe 2012"]);
});
