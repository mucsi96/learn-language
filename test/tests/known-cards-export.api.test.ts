// The export a tool outside the app downloads with an API token, which no page shows.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createGrammarCard, createSentenceCard, createVocabularyCard } from "../cards.ts";
import { createApiToken, createCard, createKnownWords, createSource, createSourceGroup } from "../db.ts";
import { knownCardsUrl, requestKnownCards } from "../known-cards.ts";

const exportToken = "export-token-of-the-backup-script";
const dictionaryToken = "dictionary-token-of-the-kindle";
const unknownToken = "invalid-token-that-does-not-exist";

/** Adds a token for the known cards export. */
const createExportToken = (name = "Export") =>
  createApiToken({ name, scope: "KNOWN_CARDS_EXPORT", token: exportToken });

/** The words a tool with an export token downloads, of the groups `groupIds` or without naming any. */
async function exportedWords(...groupIds: string[]): Promise<string[]> {
  await createExportToken();
  const query = groupIds.length === 0 ? "" : `?${groupIds.map((id) => `groupId=${id}`).join("&")}`;
  const response = await requestKnownCards({ token: exportToken, query });
  expect(response.status).toBe(200);
  const { words } = (await response.json()) as { words: string[] };
  return words;
}

/** Adds the source goethe-a1, in the group `groupId` or in none. */
const createGoetheA1 = (groupId?: string) =>
  createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,SPEECH,GRAMMAR,SIMPLE",
    groupId,
  });

/** Adds the source goethe-a2 in the group `groupId`. */
const createGoetheA2 = (groupId: string) =>
  createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY", groupId });

/** Adds the source goethe-b1, which belongs to no group. */
const createGoetheB1 = () =>
  createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });

/** Checks that `response` refuses the request with `status` and gives out nothing but `error`. */
async function expectRefusal(response: Response, status: number, error: string): Promise<void> {
  expect(response.status).toBe(status);
  expect(await response.json()).toEqual({ error });
}

test("answers an empty list when there are no words", async () => {
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken });

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/json");
  expect(await response.json()).toEqual({ words: [] });
});

test("answers 1500 words at once", async () => {
  const words = Array.from({ length: 1500 }, (_, i) => `wort${String(i + 1).padStart(4, "0")}`);
  await createKnownWords(words.map((word) => ({ word })));
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ words });
});

test("exports the known words and the cards of all sources", async () => {
  await createKnownWords([{ word: "apfel", hungarianTranslation: "alma" }]);
  await createSourceGroup({ id: "export-group", name: "Export Group" });
  await createGoetheA1("export-group");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });
  await createGoetheB1();
  await createVocabularyCard({ id: "zebra", sourceId: "goethe-b1", word: "Zebra" });

  expect(await exportedWords()).toEqual(["apfel", "haus", "zebra"]);
});

test("counts cards of every readiness", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "hund", word: "Hund", readiness: "DRAFT" });
  await createVocabularyCard({ id: "katze", word: "Katze", readiness: "IN_REVIEW" });
  await createVocabularyCard({ id: "maus", word: "Maus", readiness: "REVIEWED" });
  await createVocabularyCard({ id: "vogel", word: "Vogel", readiness: "READY" });
  await createVocabularyCard({ id: "fisch", word: "Fisch", readiness: "KNOWN" });

  expect(await exportedWords()).toEqual(["fisch", "hund", "katze", "maus", "vogel"]);
});

test("leaves out cards without a German word", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", word: "Haus" });
  await createSentenceCard({ id: "abend", sourceId: "goethe-a1", german: "Guten Abend!" });
  await createGrammarCard({ id: "gehen", sourceId: "goethe-a1", german: "Ich [gehe] nach Hause." });
  await createCard({
    id: "pod",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "Pod",
    backText: "The smallest deployable unit",
  });

  expect(await exportedWords()).toEqual(["haus"]);
});

test("leaves out a vocabulary card whose word is missing", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", word: "Haus" });
  await createCard({
    id: "unfinished",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    type: "VOCABULARY",
    data: { translation: { en: "tree" }, examples: [] },
  });

  expect(await exportedWords()).toEqual(["haus"]);
});

test("gives words in lowercase without surrounding spaces and with their article", async () => {
  await createKnownWords([{ word: "der hund" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "aerztin", word: "die Ärztin" });
  await createVocabularyCard({ id: "tisch", word: "  Tisch  " });
  await createVocabularyCard({ id: "freuen", word: "(sich) freuen" });
  await createVocabularyCard({ id: "all", word: "all-" });
  await createVocabularyCard({ id: "blank", word: "   " });

  expect(await exportedWords()).toEqual(["(sich) freuen", "all-", "der hund", "die ärztin", "tisch"]);
});

test("lists a word on cards of two sources once", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "haus-a1", sourceId: "goethe-a1", word: "Haus" });
  await createGoetheB1();
  await createVocabularyCard({ id: "haus-b1", sourceId: "goethe-b1", word: "haus" });
  await createVocabularyCard({ id: "das-haus-b1", sourceId: "goethe-b1", word: "das Haus" });

  expect(await exportedWords()).toEqual(["das haus", "haus"]);
});

test("exports one group's cards and the known words", async () => {
  await createKnownWords([
    { word: "apfel", hungarianTranslation: "alma" },
    { word: "wasser", hungarianTranslation: "víz" },
  ]);
  await createSourceGroup({ id: "export-group", name: "Export Group" });
  await createGoetheA1("export-group");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });
  await createGoetheA2("export-group");
  await createVocabularyCard({ id: "baum", sourceId: "goethe-a2", word: "Baum" });
  await createGoetheB1();
  await createVocabularyCard({ id: "zebra", sourceId: "goethe-b1", word: "Zebra" });

  expect(await exportedWords("export-group")).toEqual(["apfel", "baum", "haus", "wasser"]);
});

test("combines several groups", async () => {
  await createSourceGroup({ id: "group-a", name: "Group A" });
  await createGoetheA1("group-a");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });
  await createSourceGroup({ id: "group-b", name: "Group B" });
  await createGoetheA2("group-b");
  await createVocabularyCard({ id: "baum", sourceId: "goethe-a2", word: "Baum" });
  await createGoetheB1();
  await createVocabularyCard({ id: "zebra", sourceId: "goethe-b1", word: "Zebra" });

  expect(await exportedWords("group-a", "group-b")).toEqual(["baum", "haus"]);
});

test("leaves out cards of another group", async () => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createGoetheA1("goethe");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSource({
    id: "menschen-a1",
    name: "Menschen A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "menschen",
  });
  await createVocabularyCard({ id: "affe", sourceId: "menschen-a1", word: "Affe" });

  expect(await exportedWords("goethe")).toEqual(["haus"]);
});

test("gives only the known words for an unknown group", async () => {
  await createKnownWords([{ word: "apfel", hungarianTranslation: "alma" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });

  expect(await exportedWords("no-such-group")).toEqual(["apfel"]);
});

test("ignores an unknown group beside an existing one", async () => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await createGoetheA1("goethe");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });

  expect(await exportedWords("goethe", "no-such-group")).toEqual(["haus"]);
});

test("lists a word that is known and on a card once", async () => {
  await createKnownWords([{ word: "haus", hungarianTranslation: "ház" }]);
  await createSourceGroup({ id: "export-group", name: "Export Group" });
  await createGoetheA1("export-group");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });

  expect(await exportedWords("export-group")).toEqual(["haus"]);
});

test("answers the export of two groups as JSON", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createSourceGroup({ id: "group-a", name: "Group A" });
  await createGoetheA1("group-a");
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "Haus" });
  await createSourceGroup({ id: "group-b", name: "Group B" });
  await createGoetheA2("group-b");
  await createVocabularyCard({ id: "baum", sourceId: "goethe-a2", word: "Baum" });
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken, query: "?groupId=group-a&groupId=group-b" });

  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/json");
  expect(await response.json()).toEqual({ words: ["apfel", "baum", "haus"] });
});

test("counts an empty group as none", async () => {
  await createGoetheB1();
  await createVocabularyCard({ id: "zebra", sourceId: "goethe-b1", word: "Zebra" });
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken, query: "?groupId=" });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ words: ["zebra"] });
});

test("lists umlauts after z", async () => {
  await createKnownWords([{ word: "zug" }, { word: "übung" }, { word: "apfel" }, { word: "ärztin" }]);
  await createExportToken();

  const response = await requestKnownCards({ token: exportToken });

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ words: ["apfel", "zug", "ärztin", "übung"] });
});

test("refuses a request without a token", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createExportToken();

  const response = await requestKnownCards();

  expect(response.headers.get("www-authenticate")).toBe("Bearer");
  await expectRefusal(response, 401, "Unauthorized");
});

test("forbids a dictionary token", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createApiToken({ name: "Dict", scope: "DICTIONARY", token: dictionaryToken });

  await expectRefusal(await requestKnownCards({ token: dictionaryToken }), 403, "Forbidden");
});

test("refuses unknown tokens and other credentials", async () => {
  await createKnownWords([{ word: "apfel" }]);
  await createExportToken();

  for (const authorization of [`Bearer ${unknownToken}`, "Bearer ", `Basic ${exportToken}`]) {
    const response = await fetch(knownCardsUrl, { headers: { authorization } });

    await expectRefusal(response, 401, "Unauthorized");
  }
});

test("refuses a learner's sign-in", async () => {
  await createKnownWords([{ word: "apfel" }]);

  await expectRefusal(await requestKnownCards({ token: await getAccessToken() }), 401, "Unauthorized");
});

test("accepts only an export token", async () => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY", token: dictionaryToken });
  await createExportToken("Backup script");

  expect((await requestKnownCards({ token: exportToken })).status).toBe(200);
  await expectRefusal(await requestKnownCards({ token: dictionaryToken }), 403, "Forbidden");
  await expectRefusal(await requestKnownCards(), 401, "Unauthorized");
  await expectRefusal(await requestKnownCards({ token: unknownToken }), 401, "Unauthorized");
});

test("accepts a token created two years ago", async () => {
  const createdAt = new Date();
  createdAt.setFullYear(createdAt.getFullYear() - 2);
  await createApiToken({ name: "Backup script", scope: "KNOWN_CARDS_EXPORT", token: exportToken, createdAt });

  expect((await requestKnownCards({ token: exportToken })).status).toBe(200);
});

test("accepts a token beside one that cannot be decrypted", async () => {
  await createApiToken({ name: "Unreadable", scope: "KNOWN_CARDS_EXPORT" });
  await createExportToken();

  expect((await requestKnownCards({ token: exportToken })).status).toBe(200);
});
