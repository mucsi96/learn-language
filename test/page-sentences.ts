// Finding sentences on the pages of PDF sources whose only card type is Speech.
import type { Page } from "@playwright/test";
import { createPdfSource } from "./db.ts";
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

const firstPages = { Dialoge: "/sources/dialoge/pages/1", "Speech A1": "/sources/speech-a1/pages/1" };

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
