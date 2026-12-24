// The source list's security checks and the legacy JSON format of each stored
// setting: the Sources page shows only names and levels, so the rest of the
// contract is checked here.
import fs from "node:fs";
import path from "node:path";
import { expect, test } from "vitest";
import { getAccessToken, withoutCreateDeck, withoutReadDecks } from "../auth.ts";
import { createCard, createDefaultSources, createSource, setNewCardIntroduction } from "../db.ts";
import { pod } from "../pod.ts";
import { STORAGE_DIR, storedFile } from "../storage.ts";

const url = `${pod.baseUrl}/api/sources`;

type Source = Record<string, unknown> & { id: string };

async function getSources(): Promise<Response> {
  const token = await getAccessToken();
  return fetch(url, { headers: { Authorization: `Bearer ${token}` } });
}

async function sources(): Promise<Source[]> {
  const response = await getSources();
  expect(response.status).toBe(200);
  return (await response.json()) as Source[];
}

async function source(id: string): Promise<Source | undefined> {
  return (await sources()).find((source) => source.id === id);
}

test("source list rejects a request without a token", async () => {
  const response = await fetch(url);

  expect(response.status).toBe(401);
});

test("source list rejects an invalid token", async () => {
  const response = await fetch(url, { headers: { Authorization: "Bearer invalid" } });

  expect(response.status).toBe(401);
});

test("source list rejects a token without the readDecks role", async () => {
  const token = await getAccessToken(withoutReadDecks);

  const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });

  expect(response.status).toBe(403);
});

test("source list is empty without sources", async () => {
  const response = await getSources();

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual([]);
});

test("source list returns the default sources in the legacy JSON format", async () => {
  await createDefaultSources();

  const response = await getSources();

  expect(response.status).toBe(200);
  const body = (await response.json()) as Source[];
  expect(body.map(({ id }) => id)).toEqual(["goethe-a1", "goethe-a2", "goethe-b1", "grammar-a1", "speech-a1"]);
  expect(body).toEqual([
    {
      id: "goethe-a1",
      name: "Goethe A1",
      sourceType: "pdf",
      collectionPath: null,
      cardTypes: ["vocabulary"],
      startPage: 9,
      suggestedKnownCardCount: 0,
      languageLevel: "A1",
      formatType: "wordListWithFormsAndExamples",
      cardLimit: 50,
      newCardLimit: null,
      newCardIntroduction: "DIRECT",
      typingPractice: false,
      aiLanguage: "hungarian",
      learningPartnerId: null,
      groupId: null,
    },
    {
      id: "goethe-a2",
      name: "Goethe A2",
      sourceType: "pdf",
      collectionPath: null,
      cardTypes: ["vocabulary"],
      startPage: 8,
      suggestedKnownCardCount: 0,
      languageLevel: "A2",
      formatType: "wordListWithFormsAndExamples",
      cardLimit: null,
      newCardLimit: null,
      newCardIntroduction: "DIRECT",
      typingPractice: false,
      aiLanguage: "hungarian",
      learningPartnerId: null,
      groupId: null,
    },
    {
      id: "goethe-b1",
      name: "Goethe B1",
      sourceType: "pdf",
      collectionPath: null,
      cardTypes: ["vocabulary"],
      startPage: 16,
      suggestedKnownCardCount: 0,
      languageLevel: "B1",
      formatType: "wordListWithFormsAndExamples",
      cardLimit: null,
      newCardLimit: null,
      newCardIntroduction: "DIRECT",
      typingPractice: false,
      aiLanguage: "hungarian",
      learningPartnerId: null,
      groupId: null,
    },
    {
      id: "grammar-a1",
      name: "Grammar A1",
      sourceType: "images",
      collectionPath: null,
      cardTypes: ["grammar"],
      startPage: 1,
      suggestedKnownCardCount: 0,
      languageLevel: "A1",
      formatType: "flowingText",
      cardLimit: null,
      newCardLimit: null,
      newCardIntroduction: "DIRECT",
      typingPractice: false,
      aiLanguage: "hungarian",
      learningPartnerId: null,
      groupId: null,
    },
    {
      id: "speech-a1",
      name: "Speech A1",
      sourceType: "images",
      collectionPath: null,
      cardTypes: ["speech"],
      startPage: 1,
      suggestedKnownCardCount: 0,
      languageLevel: "A1",
      formatType: "flowingText",
      cardLimit: null,
      newCardLimit: null,
      newCardIntroduction: "DIRECT",
      typingPractice: false,
      aiLanguage: "hungarian",
      learningPartnerId: null,
      groupId: null,
    },
  ]);
});

test("source list gives the bookmarked page as the start page", async () => {
  await createSource({
    id: "lesebuch",
    name: "Lesebuch",
    startPage: 8,
    bookmarkedPage: 12,
    languageLevel: "B2",
    cardTypes: ["VOCABULARY"],
  });

  expect((await source("lesebuch"))?.startPage).toBe(12);
});

test("source list writes every source type code", async () => {
  const types = ["PDF", "IMAGES", "EBOOK_DICTIONARY", "JSON", "WORD_TRIAGE", "AUDIO_COLLECTION"];
  for (const [index, sourceType] of types.entries()) {
    await createSource({
      id: `source-${index}`,
      name: `Source ${index}`,
      startPage: 1,
      languageLevel: "A1",
      cardTypes: ["VOCABULARY"],
      sourceType,
    });
  }

  expect((await sources()).map(({ sourceType }) => sourceType)).toEqual([
    "pdf",
    "images",
    "ebookDictionary",
    "json",
    "wordTriage",
    "audioCollection",
  ]);
});

test("source list writes every format type code", async () => {
  const formats = ["WORD_LIST_WITH_EXAMPLES", "WORD_LIST_WITH_FORMS_AND_EXAMPLES", "FLOWING_TEXT"];
  for (const [index, formatType] of formats.entries()) {
    await createSource({
      id: `source-${index}`,
      name: `Source ${index}`,
      startPage: 1,
      languageLevel: "A1",
      cardTypes: ["VOCABULARY"],
      formatType,
    });
  }

  expect((await sources()).map(({ formatType }) => formatType)).toEqual([
    "wordListWithExamples",
    "wordListWithFormsAndExamples",
    "flowingText",
  ]);
});

test("source list writes the English AI language", async () => {
  await createSource({
    id: "english-source",
    name: "English Source",
    startPage: 1,
    languageLevel: "A1",
    cardTypes: ["VOCABULARY"],
    aiLanguage: "ENGLISH",
  });

  expect((await source("english-source"))?.aiLanguage).toBe("english");
});

test("source list keeps the language level and new card introduction as stored", async () => {
  await createSource({
    id: "zeitung",
    name: "Zeitung",
    startPage: 1,
    languageLevel: "C2",
    cardTypes: ["VOCABULARY"],
  });
  await setNewCardIntroduction("zeitung", "TABLE");

  const zeitung = await source("zeitung");
  expect(zeitung?.languageLevel).toBe("C2");
  expect(zeitung?.newCardIntroduction).toBe("TABLE");
});

test("source list writes several card types in stored order", async () => {
  await createSource({
    id: "gespraeche",
    name: "Gespräche",
    startPage: 1,
    languageLevel: "A2",
    cardTypes: ["VOCABULARY", "SPEECH"],
  });

  expect((await source("gespraeche"))?.cardTypes).toEqual(["vocabulary", "speech"]);
});

test("source list fails on an unknown stored source type", async () => {
  await createSource({
    id: "extension-source",
    name: "Extension Source",
    startPage: 1,
    languageLevel: "A1",
    cardTypes: ["VOCABULARY"],
    sourceType: "EXTENSION",
  });

  const response = await getSources();

  expect(response.status).toBe(500);
  expect(await response.json()).toEqual({ error: "Internal server error" });
});

/** A REVIEW card with the given readiness and scheduling. */
async function createReviewCard(
  cardId: string,
  sourceId: string,
  { readiness = "READY", stability, reps, lapses = 0 }: {
    readiness?: string;
    stability: number;
    reps: number;
    lapses?: number;
  },
): Promise<void> {
  await createCard({
    cardId,
    sourceId,
    data: { word: cardId, type: "VERB", translation: { hu: cardId }, forms: [], examples: [] },
    readiness,
    state: "REVIEW",
    stability,
    reps,
    lapses,
  });
}

async function markKnown(cardIds: string[]): Promise<void> {
  const token = await getAccessToken();
  const response = await fetch(`${pod.baseUrl}/api/cards/mark-known`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify(cardIds),
  });
  expect(response.status).toBe(200);
}

test("Suggested known count per source", async () => {
  await createDefaultSources();
  await createReviewCard("hund", "goethe-a1", { stability: 30, reps: 5, lapses: 1 });
  await createReviewCard("katze", "goethe-a1", { stability: 50, reps: 8 });
  await createReviewCard("maus", "goethe-a1", { stability: 50, reps: 8, lapses: 2 });
  await createReviewCard("vogel", "goethe-a1", { readiness: "KNOWN", stability: 50, reps: 8 });

  const body = await sources();

  expect(body.find(({ id }) => id === "goethe-a1")?.suggestedKnownCardCount).toBe(2);
  expect(body.find(({ id }) => id === "goethe-a2")?.suggestedKnownCardCount).toBe(0);
});

test("Count follows marking as known", async () => {
  await createDefaultSources();
  await createReviewCard("hund", "goethe-a1", { stability: 50, reps: 8 });
  await createReviewCard("katze", "goethe-a1", { stability: 50, reps: 8 });
  expect((await source("goethe-a1"))?.suggestedKnownCardCount).toBe(2);

  await markKnown(["hund", "katze"]);

  expect((await source("goethe-a1"))?.suggestedKnownCardCount).toBe(0);
});

// The PDF upload of the new source dialog (legacy `POST /api/source/upload`). The dialog only shows
// "Upload failed" for any error, so its status codes, bodies and stored files are checked here.

const uploadUrl = `${pod.baseUrl}/api/source/upload`;

function pdfForm(fileName: string, content: string | Uint8Array<ArrayBuffer> = "PDF content", part = "file"): FormData {
  const form = new FormData();
  form.append(part, new Blob([content]), fileName);
  return form;
}

async function upload(form: FormData, { token }: { token?: string | null } = {}): Promise<Response> {
  const bearer = token === undefined ? await getAccessToken() : token;
  return fetch(uploadUrl, {
    method: "POST",
    headers: bearer === null ? {} : { Authorization: `Bearer ${bearer}` },
    body: form,
  });
}

test("Uploading a PDF", async () => {
  const response = await upload(pdfForm("test-file.pdf"));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ fileName: "test-file.pdf", detail: "File uploaded successfully" });
  expect(storedFile("sources/test-file.pdf")?.toString()).toBe("PDF content");
});

test("Uploading a PDF replaces a stored file of that name", async () => {
  await upload(pdfForm("test-file.pdf", "old content"));

  const response = await upload(pdfForm("test-file.pdf", "new"));

  expect(response.status).toBe(200);
  expect(storedFile("sources/test-file.pdf")?.toString()).toBe("new");
});

test("Upload without the createDeck role", async () => {
  const token = await getAccessToken(withoutCreateDeck);

  const response = await upload(pdfForm("test-file.pdf"), { token });

  expect(response.status).toBe(403);
  expect(storedFile("sources/test-file.pdf")).toBeUndefined();
});

test("Upload without a token", async () => {
  const response = await upload(pdfForm("test-file.pdf"), { token: null });

  expect(response.status).toBe(401);
  expect(storedFile("sources/test-file.pdf")).toBeUndefined();
});

test("Upload with an invalid token", async () => {
  const response = await upload(pdfForm("test-file.pdf"), { token: "invalid" });

  expect(response.status).toBe(401);
});

test("Not a PDF", async () => {
  const response = await upload(pdfForm("notes.txt"));

  expect(response.status).toBe(400);
  expect(await response.json()).toEqual({ error: "Only PDF files are allowed" });
  expect(storedFile("sources/notes.txt")).toBeUndefined();
});

test("Upper-case extension", async () => {
  const response = await upload(pdfForm("SCAN.PDF"));

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ fileName: "SCAN.PDF", detail: "File uploaded successfully" });
  expect(storedFile("sources/SCAN.PDF")?.toString()).toBe("PDF content");
});

test("Upload without a file part", async () => {
  const response = await upload(pdfForm("test-file.pdf", "PDF content", "document"));

  expect(response.status).toBe(400);
  expect(storedFile("sources/test-file.pdf")).toBeUndefined();
});

test("Too large", async () => {
  const response = await upload(pdfForm("large.pdf", new Uint8Array(11_000_000)));

  expect(response.status).toBe(413);
  expect(storedFile("sources/large.pdf")).toBeUndefined();
});

test("Escaping the storage directory", async () => {
  const response = await upload(pdfForm("../../escape.pdf"));

  expect(response.status).toBe(500);
  expect(fs.existsSync(path.join(STORAGE_DIR, "..", "escape.pdf"))).toBe(false);
  expect(fs.readdirSync(STORAGE_DIR)).toEqual([]);
});

test("One level up stays inside the storage", async () => {
  try {
    const response = await upload(pdfForm("../up.pdf"));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ fileName: "../up.pdf", detail: "File uploaded successfully" });
    expect(storedFile("up.pdf")?.toString()).toBe("PDF content");
  } finally {
    fs.rmSync(path.join(STORAGE_DIR, "up.pdf"), { force: true });
  }
});
