// The PDF of a session's struggled cards, asked for directly.
import { describe, expect, test } from "vitest";
import { getAccessToken, getAccessTokenWithoutRoles } from "../auth.ts";
import { createGrammarCard, createSentenceCard, createVocabularyCard } from "../cards.ts";
import { createCard, createSource } from "../db.ts";
import { type PdfPage, readPdf } from "../pdf.ts";
import { pod } from "../pod.ts";
import { createSessionOf } from "../study.ts";

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const session = { id: "3e5d7c9b-1a2f-4b6c-8d0e-7f9a1b3c5d2e", sourceId: "goethe-a1" };
const incorrect = 1;

const vocabularyHeadings = [["Hungarian"], ["Hungarian Example"], ["German"], ["Forms"], ["German Example"]];
const grammarHeadings = [["German (Front)"], ["English"], ["Answer"]];

/** A start of the learner's day some hours ago, whatever the time is now. */
const dayStart = () => new Date(Date.now() - 12 * 60 * 60 * 1000);

/** Asks for the PDF of the session's struggled cards as the app does, signed in with `token`. */
function requestExport(token: string, since: Date): Promise<Response> {
  return fetch(`${pod.baseUrl}/api/study/sessions/${session.id}/struggled-cards-export`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${token}`,
      "sec-fetch-site": "same-origin",
      "sec-fetch-mode": "cors",
      "sec-fetch-dest": "empty",
      origin: pod.baseUrl,
    },
    body: JSON.stringify({ dayStart: since.toISOString() }),
  });
}

/** The pages of the PDF of the struggled cards since `since`. */
async function exportPdf(since = dayStart()): Promise<PdfPage[]> {
  const response = await requestExport(await getAccessToken(), since);
  expect(response.status).toBe(200);
  expect(response.headers.get("content-type")).toBe("application/pdf");
  return readPdf(new Uint8Array(await response.arrayBuffer()));
}

/** The text of each cell, its lines joined as they are read. */
const cellTexts = (row: string[][]) => row.map((lines) => lines.join(" "));

describe("exporting struggled cards", () => {
  test("refuses the export without permission to read decks", async () => {
    await createSource(goetheA1);
    await createVocabularyCard({ id: "haus", word: "Haus", hungarian: "ház" });
    await createSessionOf(session, [{ cardId: "haus", rating: incorrect }]);

    const response = await requestExport(await getAccessTokenWithoutRoles(), dayStart());

    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "Forbidden" });
  });

  test("prints a vocabulary card with its forms and chosen example", async () => {
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "abfahren",
      word: "abfahren",
      wordType: "VERB",
      forms: ["fährt ab", "fuhr ab", "abgefahren"],
      hungarian: "elindulni",
      english: "to leave",
      swissGerman: "abfahra",
      examples: [
        { german: "Wir fahren um zwölf Uhr ab.", hungarian: "Tizenkét órakor indulunk." },
        { german: "Wann fährt der Zug ab?", hungarian: "Mikor indul a vonat?", chosen: true },
      ],
    });
    await createSessionOf(session, [{ cardId: "abfahren", rating: incorrect }]);

    const pages = await exportPdf();

    expect(pages).toHaveLength(1);
    const [page] = pages;
    expect(page.headings).toEqual(vocabularyHeadings);
    expect(page.rows.map(cellTexts)).toEqual([
      [
        "elindulni",
        "Mikor indul a vonat?",
        "abfahren",
        "fährt ab, fuhr ab, abgefahren",
        "Wann fährt der Zug ab?",
      ],
    ]);
    expect(page.text).not.toContain("Wir fahren");
    expect(page.text).not.toContain("to leave");
    expect(page.text).not.toContain("abfahra");
  });

  test("prints a simple card as an empty row", async () => {
    await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
    await createCard({
      id: "ckad-pod",
      sourceId: "ckad-prep",
      readiness: "READY",
      topic: "Pods",
      category: "Workloads",
      frontText: "What is a **Pod**?",
      backText: "The smallest unit.",
    });
    await createSessionOf({ ...session, sourceId: "ckad-prep" }, [{ cardId: "ckad-pod", rating: incorrect }]);

    const pages = await exportPdf();

    expect(pages).toHaveLength(1);
    const [page] = pages;
    expect(page.headings).toEqual(vocabularyHeadings);
    expect(page.rows).toEqual([[[], [], [], [], []]]);
    for (const text of ["What is a", "The smallest unit.", "Pods", "Workloads"]) {
      expect(page.text).not.toContain(text);
    }
  });

  test("prints a sentence card", async () => {
    await createSource({ id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" });
    await createSentenceCard({
      id: "buch",
      german: "Ich lese ein Buch.",
      hungarian: "Könyvet olvasok.",
      english: "I am reading a book.",
    });
    await createSessionOf({ ...session, sourceId: "speech-a1" }, [{ cardId: "buch", rating: incorrect }]);

    const pages = await exportPdf();

    expect(pages).toHaveLength(1);
    const [page] = pages;
    expect(page.headings).toEqual([["Hungarian (Front)"], ["German (Back)"], ["English"]]);
    expect(page.rows.map(cellTexts)).toEqual([["Könyvet olvasok.", "Ich lese ein Buch.", "I am reading a book."]]);
  });

  test("prints a grammar card with two gaps", async () => {
    await createSource({ id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" });
    await createGrammarCard({
      id: "perfekt",
      german: "Ich [habe] gestern Pizza [gegessen].",
      hungarian: "Tegnap pizzát ettem.",
      english: "I ate pizza yesterday.",
    });
    await createSessionOf({ ...session, sourceId: "grammar-a1" }, [{ cardId: "perfekt", rating: incorrect }]);

    const pages = await exportPdf();

    expect(pages).toHaveLength(1);
    const [page] = pages;
    expect(page.headings).toEqual(grammarHeadings);
    expect(page.rows.map(cellTexts)).toEqual([
      ["Ich ____ gestern Pizza ________.", "I ate pizza yesterday.", "habe, gegessen"],
    ]);
    expect(page.text).not.toContain("Tegnap");
  });

  test("each card type has its own table", async () => {
    const sourceId = "mixed-deutsch";
    await createSource({
      id: sourceId,
      name: "Mixed Deutsch",
      languageLevel: "A1",
      cardTypes: "VOCABULARY,GRAMMAR",
    });
    await createGrammarCard({ id: "jeden", sourceId, german: "Ich gehe [jeden] Tag in die Schule." });
    await createVocabularyCard({ id: "haus", sourceId, word: "Haus" });
    await createGrammarCard({ id: "fahren", sourceId, german: "Wir [fahren] nach Hause." });
    await createSessionOf(
      { ...session, sourceId },
      ["jeden", "haus", "fahren"].map((cardId) => ({ cardId, rating: incorrect })),
    );
    const since = dayStart();

    const pages = await exportPdf(since);

    expect(pages).toHaveLength(2);
    const title = `Mixed Deutsch - ${since.toISOString().slice(0, 10)}`;
    expect(pages.map((page) => page.paragraphs.map(({ text }) => text))).toEqual([[title], [title]]);
    const [grammar, vocabulary] = pages;
    expect(grammar.headings).toEqual(grammarHeadings);
    expect(grammar.rows.map(cellTexts)).toEqual([
      ["Ich gehe _____ Tag in die Schule.", "", "jeden"],
      ["Wir ______ nach Hause.", "", "fahren"],
    ]);
    expect(vocabulary.headings).toEqual(vocabularyHeadings);
    expect(vocabulary.rows.map(cellTexts)).toEqual([["", "", "Haus", "", ""]]);
  });

  test("many struggled cards continue on further pages", async () => {
    await createSource(goetheA1);
    const numbers = Array.from({ length: 40 }, (_, index) => index + 1);
    for (const number of numbers) {
      await createVocabularyCard({ id: `wort${number}`, word: `wort${number}`, hungarian: `szó${number}` });
    }
    await createSessionOf(
      session,
      numbers.map((number) => ({ cardId: `wort${number}`, rating: incorrect })),
    );
    const since = dayStart();

    const pages = await exportPdf(since);

    expect(pages.length).toBeGreaterThan(1);
    for (const page of pages) {
      // A4 in landscape.
      expect(page.width).toBeCloseTo(841.89, 1);
      expect(page.height).toBeCloseTo(595.28, 1);
      const title = `Goethe A1 - ${since.toISOString().slice(0, 10)}`;
      expect(page.paragraphs.map(({ text }) => text)).toEqual([title]);
      const [{ left, right, top }] = page.paragraphs;
      expect(Math.abs((left + right) / 2 - page.width / 2)).toBeLessThan(1);
      expect(top).toBeLessThan(page.height / 10);
      expect(page.headings).toEqual(vocabularyHeadings);
    }
    expect(pages.flatMap((page) => page.rows).map(cellTexts)).toEqual(
      numbers.map((number) => [`szó${number}`, "", `wort${number}`, "", ""]),
    );
  });

  test("cuts a long example after two lines", async () => {
    await createSource(goetheA1);
    await createVocabularyCard({
      id: "haus",
      word: "Haus",
      hungarian: "ház",
      examples: [
        {
          german: Array.from({ length: 10 }, () => "Das Haus steht am Ende der Straße.").join(" "),
          hungarian: "Ez az én házam.",
          chosen: true,
        },
      ],
    });
    await createSessionOf(session, [{ cardId: "haus", rating: incorrect }]);

    const pages = await exportPdf();

    expect(pages).toHaveLength(1);
    expect(pages[0].rows).toHaveLength(1);
    const [, hungarianExample, , , germanExample] = pages[0].rows[0];
    expect(germanExample).toHaveLength(2);
    expect(germanExample[0]).toMatch(/^Das Haus steht/);
    expect(germanExample[1]).toMatch(/\.\.\.$/);
    expect(hungarianExample).toEqual(["Ez az én házam."]);
  });
});
