// Finding sentences on the pages of PDF sources, for listening and speaking or, with their blanks filled in, for grammar.
import type { Page } from "@playwright/test";
import { createPdfSource, type PdfSourceRow } from "./db.ts";
import { confirmAround, openPage } from "./page-areas.ts";

/** Adds the PDF source "Dialoge" for sentences. */
export const createDialoge = (pdf: Buffer, languageLevel = "A1") =>
  createPdfSource({ id: "dialoge", name: "Dialoge", pdf, languageLevel, cardTypes: "SPEECH", formatType: null });

/** Adds the PDF source "Speech A1" for sentences, last visited at page 1, in the source group `groupId` or in none. */
export const createSpeechA1 = (pdf: Buffer, groupId: string | null = null) =>
  createPdfSource({
    id: "speech-a1",
    name: "Speech A1",
    pdf,
    lastVisitedPage: 1,
    cardTypes: "SPEECH",
    formatType: null,
    groupId,
  });

/** Adds the PDF source "Grammatik", of flowing text, by default only for grammar, at level A1 and in no source group. */
export const createGrammatik = (
  pdf: Buffer,
  {
    languageLevel = "A1",
    cardTypes = "GRAMMAR",
    groupId = null,
  }: Partial<Pick<PdfSourceRow, "languageLevel" | "cardTypes" | "groupId">> = {},
) =>
  createPdfSource({
    id: "grammatik",
    name: "Grammatik",
    pdf,
    languageLevel,
    cardTypes,
    formatType: "FLOWING_TEXT",
    groupId,
  });

/** Adds the PDF source "Grammar A1" for grammar, last visited at page 1. */
export const createGrammarA1 = (pdf: Buffer) =>
  createPdfSource({
    id: "grammar-a1",
    name: "Grammar A1",
    pdf,
    lastVisitedPage: 1,
    cardTypes: "GRAMMAR",
    formatType: null,
  });

const firstPages = {
  Dialoge: "/sources/dialoge/pages/1",
  "Speech A1": "/sources/speech-a1/pages/1",
  Grammatik: "/sources/grammatik/pages/1",
  "Grammar A1": "/sources/grammar-a1/pages/1",
};

/** Opens page 1 of the source and has the sentences found in the area around the pieces from `first` to `last`. */
export async function findSentencesAround(
  page: Page,
  sourceName: keyof typeof firstPages,
  first: string,
  last = first,
): Promise<void> {
  await openPage(page, firstPages[sourceName], sourceName);
  await confirmAround(page, first, last);
}
