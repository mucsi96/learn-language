// What other apps in the same cluster ask the server, which no page shows.
import { expect, test } from "vitest";
import { getAccessToken } from "../auth.ts";
import { createGrammarCard, createSentenceCard, createVocabularyCard } from "../cards.ts";
import { createCard, createKnownWords, createSource, createSourceGroup } from "../db.ts";
import { pod } from "../pod.ts";

const wordSourcesUrl = `${pod.serverUrl}/internal/word-sources`;

/** Asks for the known lemmas with the query string `query`. */
const requestKnownLemmas = (query: string) => fetch(`${pod.serverUrl}/internal/known-lemmas?${query}`);

/** The known lemmas of the groups `groupIds` and the card type `cardType`, by default vocabulary. */
async function knownLemmas(groupIds: string[], cardType = "VOCABULARY"): Promise<string[]> {
  const query = new URLSearchParams([...groupIds.map((id) => ["groupId", id]), ["cardType", cardType]]);
  const response = await requestKnownLemmas(query.toString());
  expect(response.status).toBe(200);
  const { lemmas } = (await response.json()) as { lemmas: string[] };
  return lemmas;
}

/** Adds the source goethe-a1 in the new group "German" (identifier german). */
async function createGoetheA1(): Promise<void> {
  await createSourceGroup({ id: "german", name: "German" });
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY,SPEECH,GRAMMAR,SIMPLE",
    groupId: "german",
  });
}

test("lists the source groups by name and the card types", async () => {
  await createSourceGroup({ id: "swiss", name: "Swiss German" });
  await createSourceGroup({ id: "german", name: "German" });

  const response = await fetch(wordSourcesUrl);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    sourceGroups: [
      { id: "german", name: "German" },
      { id: "swiss", name: "Swiss German" },
    ],
    cardTypes: ["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"],
  });
});

test("lists the source groups in German order, as the Source Groups page does", async () => {
  await createSourceGroup({ id: "zug", name: "Zug" });
  await createSourceGroup({ id: "uebungen", name: "Übungen" });
  await createSourceGroup({ id: "verben", name: "verben" });
  await createSourceGroup({ id: "alltag", name: "alltag" });

  const response = await fetch(wordSourcesUrl);

  expect(response.status).toBe(200);
  expect(await response.json()).toMatchObject({
    sourceGroups: [{ name: "alltag" }, { name: "Übungen" }, { name: "verben" }, { name: "Zug" }],
  });
});

test("lists the card types without source groups", async () => {
  const response = await fetch(wordSourcesUrl);

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({
    sourceGroups: [],
    cardTypes: ["VOCABULARY", "SPEECH", "GRAMMAR", "SIMPLE"],
  });
});

test("does not serve the word sources under /api", async () => {
  const response = await fetch(`${pod.baseUrl}/api/internal/word-sources`, {
    headers: {
      authorization: `Bearer ${await getAccessToken()}`,
      "sec-fetch-site": "same-origin",
    },
  });

  expect(response.status).toBe(404);
});

test("lists the known words and the group's vocabulary cards", async () => {
  await createKnownWords([{ word: "gehen" }]);
  await createGoetheA1();
  await createSource({
    id: "goethe-a2",
    name: "Goethe A2",
    languageLevel: "A2",
    cardTypes: "VOCABULARY",
    groupId: "german",
  });
  await createVocabularyCard({ id: "haus", word: "das Haus", readiness: "DRAFT" });
  await createVocabularyCard({
    id: "freuen",
    sourceId: "goethe-a2",
    word: "(sich) freuen",
    readiness: "READY",
  });

  expect(await knownLemmas(["german"])).toEqual(["(sich) freuen", "freuen", "gehen", "haus", "sich freuen"]);
});

test("counts cards of every readiness", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "hund", word: "der Hund", readiness: "DRAFT" });
  await createVocabularyCard({ id: "katze", word: "die Katze", readiness: "IN_REVIEW" });
  await createVocabularyCard({ id: "maus", word: "die Maus", readiness: "REVIEWED" });
  await createVocabularyCard({ id: "vogel", word: "der Vogel", readiness: "READY" });
  await createVocabularyCard({ id: "fisch", word: "der Fisch", readiness: "KNOWN" });

  expect(await knownLemmas(["german"])).toEqual(["fisch", "hund", "katze", "maus", "vogel"]);
});

test("ignores cards of other groups, of no group and of other types", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", word: "das Haus" });
  await createGrammarCard({ id: "gehen", sourceId: "goethe-a1", german: "Ich gehe nach Hause." });
  await createSource({
    id: "goethe-b1",
    name: "Goethe B1",
    languageLevel: "B1",
    cardTypes: "VOCABULARY",
  });
  await createVocabularyCard({ id: "zebra", sourceId: "goethe-b1", word: "das Zebra" });
  await createSourceGroup({ id: "menschen", name: "Menschen" });
  await createSource({
    id: "menschen-a1",
    name: "Menschen A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "menschen",
  });
  await createVocabularyCard({ id: "affe", sourceId: "menschen-a1", word: "der Affe" });

  expect(await knownLemmas(["german"])).toEqual(["haus"]);
});

test("combines several groups", async () => {
  await createSourceGroup({ id: "group-a", name: "Group A" });
  await createSourceGroup({ id: "group-b", name: "Group B" });
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "group-a",
  });
  await createSource({
    id: "goethe-a2",
    name: "Goethe A2",
    languageLevel: "A2",
    cardTypes: "VOCABULARY",
    groupId: "group-b",
  });
  await createVocabularyCard({ id: "haus", sourceId: "goethe-a1", word: "das Haus" });
  await createVocabularyCard({ id: "baum", sourceId: "goethe-a2", word: "der Baum" });

  expect(await knownLemmas(["group-a", "group-b"])).toEqual(["baum", "haus"]);
});

test("gives only the known words for speech, grammar and simple cards", async () => {
  await createKnownWords([{ word: "gehen" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", word: "das Haus" });
  await createSentenceCard({ id: "abend", sourceId: "goethe-a1", german: "Guten Abend!" });
  await createGrammarCard({ id: "gehe", sourceId: "goethe-a1", german: "Ich gehe nach Hause." });
  await createCard({
    id: "pod",
    sourceId: "goethe-a1",
    readiness: "READY",
    frontText: "Pod",
    backText: "The smallest deployable unit",
  });

  expect(await knownLemmas(["german"], "SPEECH")).toEqual(["gehen"]);
  expect(await knownLemmas(["german"], "GRAMMAR")).toEqual(["gehen"]);
  expect(await knownLemmas(["german"], "SIMPLE")).toEqual(["gehen"]);
});

test("gives only the known words for an unknown group", async () => {
  await createKnownWords([{ word: "gehen" }]);

  expect(await knownLemmas(["spanish"])).toEqual(["gehen"]);
});

test("gives an empty list when nothing is known", async () => {
  await createSourceGroup({ id: "german", name: "German" });

  expect(await knownLemmas(["german"])).toEqual([]);
});

test("gives no lemma for a vocabulary card without a German word", async () => {
  await createGoetheA1();
  await createCard({
    id: "unfinished",
    sourceId: "goethe-a1",
    readiness: "DRAFT",
    type: "VOCABULARY",
    data: { translation: { en: "house" }, examples: [] },
  });

  expect(await knownLemmas(["german"])).toEqual([]);
});

test("drops the definite article, upper case and extra spaces", async () => {
  await createKnownWords([{ word: "der hund" }, { word: "ein paar" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "aerztin", word: "die  Ärztin" });
  await createVocabularyCard({ id: "kreuz", word: "DAS Rote   Kreuz" });
  await createVocabularyCard({ id: "dasselbe", word: "dasselbe" });

  expect(await knownLemmas(["german"])).toEqual(["dasselbe", "ein paar", "hund", "rote kreuz", "ärztin"]);
});

test("gives one lemma for both encodings of an umlaut", async () => {
  await createKnownWords([{ word: "\u00fcbung" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "uebung", word: "die U\u0308bung" });

  expect(await knownLemmas(["german"])).toEqual(["\u00fcbung"]);
});

test("gives the variants of a reflexive verb", async () => {
  await createKnownWords([{ word: "(sich) waschen" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "beeilen", word: "sich beeilen" });

  expect(await knownLemmas(["german"])).toEqual(["(sich) waschen", "sich beeilen", "sich waschen", "waschen"]);
});

test("gives the forms of all-", async () => {
  await createGoetheA1();
  await createVocabularyCard({ id: "all", word: "all-" });
  await createVocabularyCard({ id: "jed", word: "jed-" });

  expect(await knownLemmas(["german"])).toEqual([
    "all",
    "all-",
    "alle",
    "allem",
    "allen",
    "aller",
    "alles",
    "jed-",
  ]);
});

test("lists a word that is known and on a card once", async () => {
  await createKnownWords([{ word: "haus" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", word: "das Haus" });

  expect(await knownLemmas(["german"])).toEqual(["haus"]);
});

test("lists umlauts after z", async () => {
  await createKnownWords([{ word: "zug" }, { word: "übung" }, { word: "apfel" }, { word: "ärztin" }]);
  await createSourceGroup({ id: "german", name: "German" });

  expect(await knownLemmas(["german"])).toEqual(["apfel", "zug", "ärztin", "übung"]);
});

test("answers the known lemmas of two groups as JSON", async () => {
  await createKnownWords([{ word: "gehen" }]);
  await createGoetheA1();
  await createVocabularyCard({ id: "haus", word: "das Haus" });
  await createSourceGroup({ id: "swiss", name: "Swiss German" });
  await createSource({
    id: "zueri-1",
    name: "Züri 1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    groupId: "swiss",
  });
  await createVocabularyCard({ id: "baum", sourceId: "zueri-1", word: "der Baum" });

  const response = await requestKnownLemmas("groupId=german&groupId=swiss&cardType=VOCABULARY");

  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ lemmas: ["baum", "gehen", "haus"] });
});

test("refuses a request without a group or a card type", async () => {
  for (const query of ["cardType=VOCABULARY", "groupId=&cardType=VOCABULARY", "groupId=german"]) {
    const response = await requestKnownLemmas(query);

    expect({ query, status: response.status }).toEqual({ query, status: 400 });
    expect(await response.json()).toEqual({ error: expect.any(String) });
  }
});

test("refuses an unknown card type", async () => {
  for (const query of ["groupId=german&cardType=WORDS", "groupId=german&cardType=vocabulary"]) {
    const response = await requestKnownLemmas(query);

    expect({ query, status: response.status }).toEqual({ query, status: 400 });
    expect(await response.json()).toEqual({ error: expect.any(String) });
  }
});

test("answers inside the cluster without sign-in", async () => {
  await createKnownWords([{ word: "gehen" }]);
  await createSourceGroup({ id: "german", name: "German" });

  const lemmas = await requestKnownLemmas("groupId=german&cardType=VOCABULARY");
  const sources = await fetch(wordSourcesUrl);

  expect(lemmas.status).toBe(200);
  expect(await lemmas.json()).toEqual({ lemmas: ["gehen"] });
  expect(sources.status).toBe(200);
  expect(await sources.json()).toMatchObject({ sourceGroups: [{ id: "german", name: "German" }] });
});

test("does not serve the known lemmas under /api", async () => {
  const response = await fetch(
    `${pod.baseUrl}/api/internal/known-lemmas?groupId=german&cardType=VOCABULARY`,
    {
      headers: {
        authorization: `Bearer ${await getAccessToken()}`,
        "sec-fetch-site": "same-origin",
      },
    },
  );

  expect(response.status).toBe(404);
});
