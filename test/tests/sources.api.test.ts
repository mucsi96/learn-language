// The sources routes' own checks: the browser tests stand in for the gateway
// with a valid token from the same site, so rejections can only be seen here.
import { describe, expect, test } from "vitest";
import { getAccessToken, getReaderAccessToken } from "../auth.ts";
import {
  cardIds,
  createCard,
  createImageCollection,
  createPdfSource,
  createSource,
  createSourceGroup,
  getSource,
  pdfSettings,
  sourceIds,
} from "../db.ts";
import { textbook } from "../pdf-making.ts";
import { pod } from "../pod.ts";

const sourcesUrl = `${pod.baseUrl}/api/sources`;

/** Lists the sources as the app does, from its own site, with the given sign-in. */
function listSources(headers: Record<string, string> = {}): Promise<Response> {
  return fetch(sourcesUrl, {
    headers: {
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
      ...headers,
    },
  });
}

/** What the Add Source dialog sends for a JSON source with simple cards. */
function newSource(name: string): Record<string, unknown> {
  return {
    name,
    sourceType: "JSON",
    cardTypes: ["SIMPLE"],
    languageLevel: "A1",
    cardLimit: 50,
    newCardLimit: 50,
    newCardIntroduction: "DIRECT",
    aiLanguage: "HUNGARIAN",
    typingPractice: false,
  };
}

/** Asks to create a source with the given headers, by default as the app does, from its own site. */
function postSource(body: unknown, headers: Record<string, string>): Promise<Response> {
  return fetch(sourcesUrl, {
    method: "POST",
    headers: { "content-type": "application/json", ...headers },
    body: JSON.stringify(body),
  });
}

/** Asks to create a source as the app does, from its own site, signed in with `token`. */
function createSourceFromApp(body: unknown, token: string): Promise<Response> {
  return postSource(body, {
    authorization: `Bearer ${token}`,
    "sec-fetch-site": "same-origin",
    "sec-fetch-mode": "cors",
    "sec-fetch-dest": "empty",
    origin: pod.baseUrl,
  });
}

describe("listing sources", () => {
  test("reading sources requires a valid sign-in", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" });

    const withoutSignIn = await listSources();
    expect(withoutSignIn.status).toBe(401);
    expect(await withoutSignIn.json()).toEqual({ error: "Unauthorized" });

    const withInvalidToken = await listSources({ authorization: "Bearer invalid" });
    expect(withInvalidToken.status).toBe(401);
    expect(await withInvalidToken.json()).toEqual({ error: "Unauthorized" });

    const signedIn = await listSources({ authorization: `Bearer ${await getAccessToken()}` });
    expect(signedIn.status).toBe(200);
    expect(await signedIn.json()).toMatchObject([{ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1" }]);
  });
});

describe("adding a source", () => {
  test("refuses a source without card types", async () => {
    const response = await createSourceFromApp(
      { ...newSource("No Card Types"), cardTypes: [] },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getSource("no-card-types")).toBeUndefined();
  });

  test("refuses a source with an empty name", async () => {
    const response = await createSourceFromApp(newSource(""), await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await sourceIds()).toEqual([]);
  });

  test("refuses a source with a name longer than 255 characters", async () => {
    const response = await createSourceFromApp(newSource("a".repeat(256)), await getAccessToken());

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await sourceIds()).toEqual([]);
  });

  test("refuses a source with a limit below 1", async () => {
    for (const limit of [{ cardLimit: 0 }, { newCardLimit: 0 }, { cardLimit: -5 }]) {
      const response = await createSourceFromApp({ ...newSource("CKAD Prep"), ...limit }, await getAccessToken());

      expect(response.status, JSON.stringify(limit)).toBe(400);
      expect(await response.json()).toEqual({ error: "Bad request" });
      expect(await getSource("ckad-prep")).toBeUndefined();
    }

    const atLeastOne = await createSourceFromApp(
      { ...newSource("CKAD Prep"), cardLimit: 1, newCardLimit: 1 },
      await getAccessToken(),
    );

    expect(atLeastOne.status).toBe(201);
    expect(await getSource("ckad-prep")).toMatchObject({ cardLimit: 1, newCardLimit: 1 });
  });

  test("refuses an unknown new card introduction", async () => {
    await createSource({
      id: "goethe-a1",
      name: "Goethe A1",
      languageLevel: "A1",
      cardTypes: "VOCABULARY",
      newCardIntroduction: "TABLE",
    });

    // `undefined` leaves the field out of the body.
    for (const newCardIntroduction of ["CARDS", "table", null, undefined]) {
      const created = await createSourceFromApp(
        { ...newSource("CKAD Prep"), newCardIntroduction },
        await getAccessToken(),
      );

      expect(created.status, `creating with ${newCardIntroduction}`).toBe(400);
      expect(await created.json()).toEqual({ error: "Bad request" });
      expect(await getSource("ckad-prep")).toBeUndefined();

      const changed = await changeSourceFromApp(
        "goethe-a1",
        { ...sourceChanges("Goethe A1 Updated"), newCardIntroduction },
        await getAccessToken(),
      );

      expect(changed.status, `changing to ${newCardIntroduction}`).toBe(400);
      expect(await changed.json()).toEqual({ error: "Bad request" });
      expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1", newCardIntroduction: "TABLE" });
    }
  });

  test("a book's source cannot be added by hand", async () => {
    const response = await createSourceFromApp(
      { ...newSource("Level Book"), sourceType: "EBOOK_DICTIONARY" },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await sourceIds()).toEqual([]);
  });

  test("refuses a PDF, a start page or a missing format type for an image collection", async () => {
    const token = await getAccessToken();
    const imageCollection = {
      ...newSource("Arbeitsblatt"),
      sourceType: "IMAGES",
      cardTypes: ["VOCABULARY"],
      formatType: "FLOWING_TEXT",
    };

    for (const unfit of [{ fileName: "Wortliste.pdf" }, { startPage: 2 }, { formatType: null }]) {
      const response = await createSourceFromApp({ ...imageCollection, ...unfit }, token);

      expect(response.status, JSON.stringify(unfit)).toBe(400);
    }
    expect(await sourceIds()).toEqual([]);

    // Typing practice is always off for an image collection.
    const complete = await createSourceFromApp({ ...imageCollection, typingPractice: true }, token);

    expect(complete.status).toBe(201);
    expect(await getSource("arbeitsblatt")).toMatchObject({ sourceType: "IMAGES", typingPractice: false });
    expect(await pdfSettings("arbeitsblatt")).toMatchObject({ startPage: 1, formatType: "FLOWING_TEXT" });
  });

  test("refuses a source in an unknown group", async () => {
    const lostSource = { ...newSource("Lost Source"), groupId: "no-such-group" };

    const response = await createSourceFromApp(lostSource, await getAccessToken());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
    expect(await getSource("lost-source")).toBeUndefined();

    await createSourceGroup({ id: "no-such-group", name: "No such group" });
    const inKnownGroup = await createSourceFromApp(lostSource, await getAccessToken());

    expect(inKnownGroup.status).toBe(201);
    expect(await getSource("lost-source")).toMatchObject({ groupId: "no-such-group" });
  });

  test("creating a source from another site is refused", async () => {
    const authorization = `Bearer ${await getAccessToken()}`;
    const lookalikeOrigin = `${pod.baseUrl}.attacker.example`;
    const fromElsewhere: Record<string, string>[] = [
      { authorization },
      { authorization, "sec-fetch-site": "cross-site", origin: "null" },
      { authorization, "sec-fetch-site": "cross-site", origin: "https://attacker.example" },
      { authorization, "sec-fetch-site": "cross-site", origin: lookalikeOrigin },
      {
        authorization,
        "sec-fetch-site": "cross-site",
        origin: "https://attacker.example",
        "x-forwarded-host": "attacker.example",
        "x-forwarded-proto": "https",
      },
    ];

    for (const headers of fromElsewhere) {
      const response = await postSource(newSource("Cross Site"), headers);

      expect(response.status, JSON.stringify(headers)).toBe(403);
      expect(await getSource("cross-site")).toBeUndefined();
    }

    const fromOwnSite = await createSourceFromApp(newSource("Cross Site"), await getAccessToken());

    expect(fromOwnSite.status).toBe(201);
    expect(await fromOwnSite.json()).toEqual({ id: "cross-site", name: "Cross Site", languageLevel: "A1" });
    expect(await getSource("cross-site")).toEqual({
      id: "cross-site",
      name: "Cross Site",
      sourceType: "JSON",
      cardTypes: "SIMPLE",
      languageLevel: "A1",
      typingPractice: false,
      cardLimit: 50,
      newCardLimit: 50,
      newCardIntroduction: "DIRECT",
      aiLanguage: "HUNGARIAN",
      learningPartnerId: null,
      groupId: null,
      collectionPath: null,
    });
  });
});

/** What the Edit Source dialog sends for a source with vocabulary cards. */
function sourceChanges(name: string): Record<string, unknown> {
  return {
    name,
    cardTypes: ["VOCABULARY"],
    languageLevel: "A1",
    cardLimit: 50,
    newCardLimit: 50,
    newCardIntroduction: "DIRECT",
    aiLanguage: "HUNGARIAN",
    typingPractice: false,
  };
}

/** Asks to change the source `id` as the app does, from its own site, signed in with `token`. */
function changeSourceFromApp(id: string, body: unknown, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source?id=${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify(body),
  });
}

describe("changing a source", () => {
  test("refuses to change a source's type", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });

    const response = await changeSourceFromApp(
      "goethe-a1",
      { ...sourceChanges("Goethe A1"), sourceType: "PDF" },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1", sourceType: "JSON" });

    const withoutType = await changeSourceFromApp(
      "goethe-a1",
      { ...sourceChanges("Goethe A1"), languageLevel: "B1", aiLanguage: "ENGLISH" },
      await getAccessToken(),
    );

    expect(withoutType.status).toBe(204);
    expect(await getSource("goethe-a1")).toMatchObject({
      name: "Goethe A1",
      sourceType: "JSON",
      languageLevel: "B1",
      aiLanguage: "ENGLISH",
    });
  });

  test("refuses to remove every card type", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });

    const response = await changeSourceFromApp(
      "goethe-a1",
      { ...sourceChanges("Goethe A1"), cardTypes: [] },
      await getAccessToken(),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Bad request" });
    expect(await getSource("goethe-a1")).toMatchObject({ cardTypes: "VOCABULARY" });

    const unknownSource = await changeSourceFromApp(
      "no-such-source",
      { ...sourceChanges("Ghost"), cardTypes: [] },
      await getAccessToken(),
    );

    expect(unknownSource.status).toBe(400);
    expect(await unknownSource.json()).toEqual({ error: "Bad request" });
  });

  test("refuses to change a limit to below 1", async () => {
    await createSource({
      id: "goethe-a1",
      name: "Goethe A1",
      languageLevel: "A1",
      cardTypes: "VOCABULARY",
      cardLimit: 30,
      newCardLimit: 10,
    });

    for (const limit of [{ cardLimit: 0 }, { newCardLimit: 0 }, { newCardLimit: -1 }]) {
      const response = await changeSourceFromApp(
        "goethe-a1",
        { ...sourceChanges("Goethe A1 Updated"), ...limit },
        await getAccessToken(),
      );

      expect(response.status, JSON.stringify(limit)).toBe(400);
      expect(await response.json()).toEqual({ error: "Bad request" });
      expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1", cardLimit: 30, newCardLimit: 10 });
    }
  });

  test("refuses a start page or a format type that does not fit the source", async () => {
    await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
    await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(2) });
    await createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", images: [] });
    const token = await getAccessToken();
    const pdfChanges = { ...sourceChanges("Changed"), startPage: 2, formatType: "FLOWING_TEXT" };

    for (const [id, changes] of [
      ["ckad-prep", { ...sourceChanges("Changed"), startPage: 2 }],
      ["ckad-prep", { ...sourceChanges("Changed"), formatType: "FLOWING_TEXT" }],
      ["goethe-a1", { ...pdfChanges, startPage: 0 }],
      ["goethe-a1", { ...pdfChanges, formatType: null }],
      ["arbeitsblatt", pdfChanges],
      ["arbeitsblatt", sourceChanges("Changed")],
    ] as const) {
      const response = await changeSourceFromApp(id, changes, token);

      expect(response.status, JSON.stringify(changes)).toBe(400);
    }
    expect(await getSource("ckad-prep")).toMatchObject({ name: "CKAD Prep" });
    expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1" });
    expect(await getSource("arbeitsblatt")).toMatchObject({ name: "Arbeitsblatt" });

    // Typing practice is always off for a PDF source.
    const complete = await changeSourceFromApp("goethe-a1", { ...pdfChanges, typingPractice: true }, token);

    expect(complete.status).toBe(204);
    expect(await getSource("goethe-a1")).toMatchObject({ name: "Changed", typingPractice: false });
    expect(await pdfSettings("goethe-a1")).toMatchObject({ startPage: 2, formatType: "FLOWING_TEXT" });
  });

  test("keeps typing practice off for an image collection", async () => {
    await createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", images: [] });

    const response = await changeSourceFromApp(
      "arbeitsblatt",
      { ...sourceChanges("Changed"), formatType: "WORD_LIST_WITH_EXAMPLES", typingPractice: true },
      await getAccessToken(),
    );

    expect(response.status).toBe(204);
    expect(await getSource("arbeitsblatt")).toMatchObject({ name: "Changed", typingPractice: false });
    expect(await pdfSettings("arbeitsblatt")).toMatchObject({ startPage: 1, formatType: "WORD_LIST_WITH_EXAMPLES" });
  });

  test("remembers a PDF source with speech or grammar cards but no vocabulary as flowing text", async () => {
    await createPdfSource({ id: "notizen", name: "Notizen", pdf: textbook(2), cardTypes: "SIMPLE", formatType: null });
    const token = await getAccessToken();
    const changeCardTypes = (cardTypes: string[]) =>
      changeSourceFromApp("notizen", { ...sourceChanges("Notizen"), cardTypes }, token);

    expect((await changeCardTypes(["SIMPLE"])).status).toBe(204);
    expect(await pdfSettings("notizen")).toMatchObject({ formatType: null });

    expect((await changeCardTypes(["GRAMMAR", "SIMPLE"])).status).toBe(204);
    expect(await pdfSettings("notizen")).toMatchObject({ formatType: "FLOWING_TEXT" });
  });

  test("refuses to change a source that does not exist", async () => {
    const response = await changeSourceFromApp("no-such-source", sourceChanges("Ghost"), await getAccessToken());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
    expect(await getSource("no-such-source")).toBeUndefined();
  });

  test("refuses to change a source without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });

    const response = await changeSourceFromApp(
      "goethe-a1",
      sourceChanges("Forbidden Name"),
      await getReaderAccessToken(),
    );

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1" });
  });
});

/** Asks to delete the source `id` as the app does, from its own site, signed in with `token`. */
function deleteSourceFromApp(id: string, token: string): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/source?id=${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
  });
}

describe("deleting a source", () => {
  test("refuses to delete a source that does not exist", async () => {
    const response = await deleteSourceFromApp("no-such-source", await getAccessToken());

    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ error: "Not found" });
  });

  test("refuses to delete a source without permission to create decks", async () => {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createCard({
      id: "lernen-tanulni",
      sourceId: "goethe-a1",
      readiness: "READY",
      type: "VOCABULARY",
      data: { word: "lernen", translation: { hu: "tanulni" }, examples: [] },
    });

    const response = await deleteSourceFromApp("goethe-a1", await getReaderAccessToken());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
    expect(await getSource("goethe-a1")).toMatchObject({ name: "Goethe A1" });
    expect(await cardIds("goethe-a1")).toEqual(["lernen-tanulni"]);
  });
});
