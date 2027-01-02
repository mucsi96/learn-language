// The server's own checks of audio collections: requests the app never sends.
import { expect, test } from "vitest";
import { aiRequests } from "../ai.ts";
import { getAccessToken, getCreatorAccessToken, getReaderAccessToken } from "../auth.ts";
import { createPdfSource, createSource, createStory, getSource, pdfSettings, sourceIds, storedStories } from "../db.ts";
import { pdfSaying } from "../pdf-making.ts";
import { pod } from "../pod.ts";
import {
  createDeutschLernen,
  createOtherStories,
  createPreparedStory,
  deutschLernen,
  transcript,
} from "../stories.ts";
import {
  listInParts,
  removeFolder,
  storageRequests,
  storeFiles,
  storyFiles,
} from "../story-storage.ts";

/** Sends a request as the app does, from its own site, by default for a learner allowed to create decks. */
const sendFromApp = async (
  method: "GET" | "POST" | "PUT",
  path: string,
  body?: unknown,
  token: Promise<string> = getAccessToken(),
) =>
  fetch(`${pod.baseUrl}/api/${path}`, {
    method,
    headers: {
      authorization: `Bearer ${await token}`,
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

/** Asks for the stories of the source `sourceId`. */
const findStories = (sourceId: string, token?: Promise<string>) =>
  sendFromApp("GET", `stories?${new URLSearchParams({ sourceId })}`, undefined, token);

/** Asks for the story `id` at the source `sourceId`. */
const findStory = (sourceId: string, id: string, token?: Promise<string>) =>
  sendFromApp("GET", `stories/${id}?${new URLSearchParams({ sourceId })}`, undefined, token);

/** Asks to prepare the story `id` at the source `sourceId`. */
const prepareStory = (sourceId: string, id: string, token?: Promise<string>) =>
  sendFromApp("POST", `stories/${id}/preparation?${new URLSearchParams({ sourceId })}`, undefined, token);

/** Remembers the prepared story "Ein gutes Haus" in the folder of "Other stories". Returns its identifier. */
const createGutesHaus = () =>
  createPreparedStory({ collectionPath: "other-stories/", folder: "209-brezel", title: "Ein gutes Haus" });

/** A story as the list of a source has it. */
type ListedStory = { id: string; number: number; title: string; status: string };

/** The stories of the source other-stories by number, which has to be readable. */
async function otherStories(): Promise<ListedStory[]> {
  const answer = await findStories("other-stories");
  expect(answer.status).toBe(200);
  return ((await answer.json()) as ListedStory[]).toSorted((a, b) => a.number - b.number);
}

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
  const { id, name, collectionPath } = deutschLernen;
  await createDeutschLernen();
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

test("refuses sources that are no audio collection", async () => {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: await pdfSaying("Wortliste") });

  expect((await findStories("goethe-a1")).status).toBe(400);
  expect((await findStories("no-such-source")).status).toBe(404);
  expect(await storageRequests()).toEqual([]);
});

test("refuses reading without permission to read decks", async () => {
  await createOtherStories();
  await storeFiles(...storyFiles("other-stories/209-brezel/", "Ein gutes Haus\n\nWir sehen ein Haus."));
  const id = await createGutesHaus();

  expect((await findStories("other-stories", getCreatorAccessToken())).status).toBe(403);
  expect((await findStory("other-stories", id, getCreatorAccessToken())).status).toBe(403);
  expect(await storageRequests()).toEqual([]);
  expect(await storedStories()).toEqual([
    { collectionPath: "other-stories/", folder: "209-brezel", title: "Ein gutes Haus", status: "prepared" },
  ]);
});

test("finds a story only in its own collection", async () => {
  await createDeutschLernen();
  await createOtherStories();
  const gutesHaus = await createGutesHaus();
  const { collectionPath } = deutschLernen;
  const brezel = await createPreparedStory({ collectionPath, folder: "209-brezel", title: "Brezel" });

  const found = await findStory("other-stories", gutesHaus);
  expect(found.status).toBe(200);
  expect(await found.json()).toEqual({
    id: gutesHaus,
    title: "Ein gutes Haus",
    status: "prepared",
    transcript,
    words: [
      { lemma: "sehen", sentences: ["Wir sehen ein Haus."] },
      { lemma: "Haus", sentences: ["Wir sehen ein Haus."] },
    ],
  });
  expect((await findStory(deutschLernen.id, brezel)).status).toBe(200);

  expect((await findStory(deutschLernen.id, gutesHaus)).status).toBe(404);
  expect((await findStory("other-stories", brezel)).status).toBe(404);
  expect((await findStory("no-such-source", brezel)).status).toBe(404);
  expect((await findStory("other-stories", "209-brezel")).status).toBe(400);
});

test("prepares a story only in its own collection", async () => {
  await createDeutschLernen();
  await createOtherStories();
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: await pdfSaying("Wortliste") });
  const gutesHaus = { collectionPath: "other-stories/", folder: "209-brezel", title: "Ein gutes Haus" };
  const id = await createStory({ ...gutesHaus, status: "unprepared" });

  expect((await prepareStory(deutschLernen.id, id)).status).toBe(404);
  expect((await prepareStory("no-such-source", id)).status).toBe(404);
  expect((await prepareStory("goethe-a1", id)).status).toBe(400);
  expect((await prepareStory("other-stories", "209-brezel")).status).toBe(400);

  expect(await storedStories()).toEqual([{ ...gutesHaus, status: "unprepared" }]);
});

test("refuses preparing without permission to create decks", async () => {
  await createOtherStories();
  await storeFiles(...storyFiles("other-stories/209-brezel/", "Ein gutes Haus\n\nWir sehen ein Haus."));

  const stories = await findStories("other-stories", getReaderAccessToken());
  expect(stories.status).toBe(200);
  const listed = (await stories.json()) as ListedStory[];
  expect(listed).toEqual([
    { id: expect.any(String), number: 209, title: "Ein gutes Haus", status: "unprepared" },
  ]);

  expect((await prepareStory("other-stories", listed[0].id, getReaderAccessToken())).status).toBe(403);
  expect(await aiRequests()).toEqual([]);
  expect(await storedStories()).toEqual([
    { collectionPath: "other-stories/", folder: "209-brezel", title: "Ein gutes Haus", status: "unprepared" },
  ]);
});

test("lists the stories that are in the folder now", async () => {
  await createOtherStories();
  await storeFiles(
    ...storyFiles("other-stories/209-brezel/", "  Brezel \r\n\r\nWir sehen ein Haus."),
    ...storyFiles("other-stories/294-zwillinge/", "Zwillinge\n\nWir sehen ein Haus."),
    ...storyFiles("other-stories/007-neue-geschichte/", "Neue Geschichte\n\nWir sehen ein Haus."),
    ...storyFiles("other-stories/12-kurz/", "Unlisted story\n"),
    ...storyFiles("stories/210-zug/", "Der Zug\n"),
  );
  await listInParts(3);

  const first = await otherStories();
  expect(first).toMatchObject([
    { number: 7, title: "Neue Geschichte" },
    { number: 209, title: "Brezel" },
    { number: 294, title: "Zwillinge" },
  ]);

  await storeFiles({ name: "other-stories/209-brezel/text.txt", text: "Frische Brezel\n\nWir sehen ein Haus." });
  await removeFolder("other-stories/294-zwillinge/");
  expect(await otherStories()).toEqual([first[0], { ...first[1], title: "Frische Brezel" }]);

  await removeFolder("other-stories/");
  expect(await otherStories()).toEqual([]);

  await storeFiles(...storyFiles("other-stories/294-zwillinge/", "Zwillinge\n\nWir sehen ein Haus."));
  expect(await otherStories()).toEqual([first[2]]);
});
