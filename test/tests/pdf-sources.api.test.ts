// The upload route's own checks: files and learners the Add Source dialog never lets through.
import { expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import { createPdfSource } from "../db.ts";
import { makePdf } from "../pdf-making.ts";
import { pod } from "../pod.ts";

/** A PDF of one page with this text. */
const pdfSaying = (text: string) => makePdf([[{ text, x: 60, y: 100 }]]);

/** Sends a request as the app does, from its own site, signed in with `token`. */
function sendFromApp(path: string, token: string, init: RequestInit): Promise<Response> {
  return fetch(`${pod.baseUrl}/api${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}

/** Uploads `file` under the name `fileName`. */
const upload = (fileName: string, file: Buffer, token: string) =>
  sendFromApp(`/documents?${new URLSearchParams({ fileName })}`, token, {
    method: "PUT",
    body: new Uint8Array(file),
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

  for (const fileName of ["notes.txt", `${"n".repeat(252)}.pdf`]) {
    const refused = await upload(fileName, file, token);

    expect(refused.status).toBe(400);
    expect(await refused.json()).toEqual({ error: "Only PDF files are allowed" });
  }

  expect((await upload("NOTES.PDF", file, token)).status).toBe(204);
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
