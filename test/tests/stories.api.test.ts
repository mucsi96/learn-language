// The server's own checks of audio collections: requests the app never sends.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createSource, getSource, pdfSettings, sourceIds } from "../db.ts";
import { pod } from "../pod.ts";

/** Sends a request as the app does, from its own site, for a learner allowed to create decks. */
const sendFromApp = async (method: "GET" | "POST" | "PUT", path: string, body?: unknown) =>
  fetch(`${pod.baseUrl}/api/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await getAccessToken()}`,
      "content-type": "application/json",
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(body),
  });

/** What both source dialogs send for an audio collection. */
const settings = {
  cardTypes: ["VOCABULARY"],
  languageLevel: "A2",
  cardLimit: 50,
  newCardLimit: 50,
  newCardIntroduction: "DIRECT",
  aiLanguage: "HUNGARIAN",
  typingPractice: false,
};

/** Asks to create a source with the given name and settings, by default an audio collection without a folder. */
const addSource = (name: string, changed: Record<string, unknown>) =>
  sendFromApp("POST", "sources", { ...settings, name, sourceType: "AUDIO_COLLECTION", ...changed });

/** Asks to change the source `id` to the given name and settings. */
const changeSource = (id: string, name: string, changed: Record<string, unknown>) =>
  sendFromApp("PUT", `source?${new URLSearchParams({ id })}`, { ...settings, name, ...changed });

/** Adds the audio collection "Other stories" with the folder "other-stories/". */
const createOtherStories = () =>
  createSource({
    id: "other-stories",
    name: "Other stories",
    languageLevel: "A2",
    sourceType: "AUDIO_COLLECTION",
    cardTypes: "VOCABULARY",
    collectionPath: "other-stories/",
  });

test("refuses folders that are not valid", async () => {
  // `undefined` leaves the folder out of the body.
  for (const collectionPath of [
    undefined,
    "",
    "../secret/",
    "/absolute/",
    "https://example.com/",
    "folder",
    "folder//",
  ]) {
    expect((await addSource("Invalid collection", { collectionPath })).status, collectionPath).toBe(400);
  }
  expect(await getSource("invalid-collection")).toBeUndefined();

  expect((await addSource("Valid collection", { collectionPath: "stories/teil-2/" })).status).toBe(201);
  expect(await getSource("valid-collection")).toMatchObject({
    sourceType: "AUDIO_COLLECTION",
    collectionPath: "stories/teil-2/",
  });
});

test("refuses a folder for another type", async () => {
  const jsonSource = { sourceType: "JSON", collectionPath: "other-stories/" };

  expect((await addSource("JSON with folder", jsonSource)).status).toBe(400);
  expect(await getSource("json-with-folder")).toBeUndefined();

  // An audio collection that becomes a source of another type has no folder any more.
  await createOtherStories();

  expect((await addSource("Other stories", { ...jsonSource, collectionPath: null })).status).toBe(201);
  expect(await getSource("other-stories")).toMatchObject({ sourceType: "JSON", collectionPath: null });
});

test("accepts vocabulary cards only", async () => {
  await createOtherStories();
  const before = await getSource("other-stories");

  const speechStories = { collectionPath: "speech-stories/", cardTypes: ["SPEECH"] };
  expect((await addSource("Speech stories", speechStories)).status).toBe(400);
  expect((await changeSource("other-stories", "Other stories", { cardTypes: ["VOCABULARY", "SPEECH"] })).status).toBe(
    400,
  );

  expect(await sourceIds()).toEqual(["other-stories"]);
  expect(await getSource("other-stories")).toEqual(before);
  expect(before).toMatchObject({ cardTypes: "VOCABULARY" });
});

test("has no pages and no typing practice", async () => {
  const collectionPath = "other-stories/";
  for (const unfit of [{ fileName: "Wortliste.pdf" }, { startPage: 2 }, { formatType: "FLOWING_TEXT" }]) {
    expect((await addSource("Other stories", { collectionPath, ...unfit })).status).toBe(400);
  }
  expect(await sourceIds()).toEqual([]);

  expect((await addSource("Other stories", { collectionPath, typingPractice: true })).status).toBe(201);
  expect(await getSource("other-stories")).toMatchObject({ typingPractice: false });
  expect(await pdfSettings("other-stories")).toMatchObject({ startPage: null, formatType: null, fileNames: [] });

  expect((await changeSource("other-stories", "Mehr Geschichten", { typingPractice: true })).status).toBe(204);
  expect(await getSource("other-stories")).toMatchObject({
    name: "Mehr Geschichten",
    typingPractice: false,
    collectionPath,
  });
});

test("refuses to change the folder", async () => {
  const id = "deutsch-lernen-durch-horen-a1-a2";
  const name = "Deutsch lernen durch Hören A1–A2";
  const collectionPath = "stories/deutsch-lernen-durch-hoeren-a1-a2/";
  await createSource({
    id,
    name,
    languageLevel: "A2",
    sourceType: "AUDIO_COLLECTION",
    cardTypes: "VOCABULARY",
    collectionPath,
  });
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A2", cardTypes: "VOCABULARY" });

  for (const [source, sourceName] of [
    [id, name],
    ["ckad-prep", "CKAD Prep"],
  ]) {
    expect((await changeSource(source, sourceName, { collectionPath: "other-stories/" })).status).toBe(400);
  }

  const collection = await sendFromApp("GET", `source?${new URLSearchParams({ id })}`);
  expect(await collection.json()).toMatchObject({ sourceType: "AUDIO_COLLECTION", collectionPath });
  const jsonSource = await sendFromApp("GET", "source?id=ckad-prep");
  expect(await jsonSource.json()).toMatchObject({ sourceType: "JSON", collectionPath: null });
});
