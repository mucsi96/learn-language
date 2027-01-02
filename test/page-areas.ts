// Selecting areas of a PDF source's page with the mouse, and what the page then shows.
import { expect, type Locator, type Page } from "@playwright/test";
import { answerDrafts, findWords, type PageRequest } from "./ai.ts";
import { edges } from "./app.ts";
import { createVocabularyCard } from "./cards.ts";
import { addPdf, type AreaEdges, createPdfSource, type PdfSourceRow } from "./db.ts";
import { makePdf, pdfSaying, textbook } from "./pdf-making.ts";
import { pictureContent } from "./pictures.ts";
import { cardTypeChoice, expectPageOf, pageContent, pageText } from "./source-pages.ts";

/** The description of a highlighted word without a card. */
export const noCard = "Card does not exist";
/** The description of a highlighted word with a card. */
export const existingCard = "Card exists";
/** The description of a highlighted word without a card that begins like a card. */
export const possibleDuplicate = "Possible duplicate";
/** The description of a highlighted word that was not translated. */
export const failedTranslation = "Hungarian translation failed";
/** The last piece of the first group of words on page 9 of "Goethe A1", which begins with "aber". */
export const abfahrtExample = "Vor der Abfahrt rufe ich an.";
/** The area on page 9 of "Goethe A1" from "aber" to `abfahrtExample`, with room around them where a drag can start. */
export const abfahrtArea: AreaEdges = { left: 50.5, top: 60.25, right: 400, bottom: 150 };

export const selectedArea = (page: Page, number: number) =>
  pageContent(page).getByRole("region", { name: `Selected area ${number}`, exact: true });
export const removeSelection = (page: Page, number: number) =>
  selectedArea(page, number).getByRole("button", { name: "Remove selection", exact: true });
export const extractedRegions = (page: Page) =>
  pageContent(page).getByRole("region", { name: "Extracted region", exact: true });
export const confirmSelection = (page: Page) => page.getByRole("button", { name: /^Confirm selection/ });
export const cancelSelection = (page: Page) => page.getByRole("button", { name: "Cancel selection", exact: true });
export const loadingRegions = (page: Page) => page.getByRole("status", { name: "Loading regions", exact: true });
/** Why areas cannot be confirmed while the card type is still to be chosen. */
export const typeMissing = (page: Page) => page.getByText("Select a card type first", { exact: true });
/** The button that makes cards for the new words, whatever their number. */
export const createButton = (page: Page) => page.getByRole("button", { name: /^Create/ });
/** The link to the card of the word that the piece `text` stands for. */
export const wordLink = (page: Page, text: string) =>
  pageContent(page).getByRole("link", { name: text, exact: true });
/** The button for the possible duplicate that the piece `text` stands for. */
export const duplicateButton = (page: Page, text: string) =>
  pageContent(page).getByRole("button", { name: text, exact: true });
/**
 * The highlighted pieces of text that are no links or buttons, line by line, or only those with this description. Playwright knows
 * their role `mark`, but its types leave it out.
 */
export const highlighted = (page: Page, description?: string) =>
  pageContent(page).getByRole("mark" as Parameters<Page["getByRole"]>[0], { description, exact: true });

/** A place on the screen, in pixels. */
export type Place = { x: number; y: number };

/** Where a text is on the screen and how it is printed. */
export const look = async (text: Locator) => ({
  ...(await edges(text)),
  ...(await text.evaluate((element) => {
    const { fontFamily, fontSize, fontWeight, fontStyle, letterSpacing } = getComputedStyle(element);
    return { fontFamily, fontSize, fontWeight, fontStyle, letterSpacing };
  })),
});

/** Adds the PDF source "Goethe A1" with 29 pages, last visited at page 9, in the source group `groupId` or in none. */
export const createGoetheA1 = (groupId: string | null = null) =>
  createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), lastVisitedPage: 9, groupId });

/** Adds the PDF source "Multi A1" with 29 pages, last visited at page 9, by default for vocabulary and grammar. */
export const createMultiA1 = ({
  cardTypes = "VOCABULARY,GRAMMAR",
  formatType = "WORD_LIST_WITH_FORMS_AND_EXAMPLES",
}: Partial<Pick<PdfSourceRow, "cardTypes" | "formatType">> = {}) =>
  createPdfSource({
    id: "multi-a1",
    name: "Multi A1",
    pdf: textbook(29),
    startPage: 9,
    lastVisitedPage: 9,
    cardTypes,
    formatType,
  });

/**
 * Adds the PDF source "Kursbuch" with "der Apfel" in red on page 1 of "Teil 1.pdf" and "die Birne" in blue at the same
 * place of "Teil 2.pdf".
 */
export async function createKursbuch(cardTypes = "VOCABULARY"): Promise<void> {
  const place = { x: 60, y: 100 };
  await createPdfSource({
    id: "kursbuch",
    name: "Kursbuch",
    cardTypes,
    fileName: "Teil 1.pdf",
    pdf: makePdf([{ texts: [{ text: "der Apfel", color: "red", ...place }] }]),
  });
  await addPdf({
    sourceId: "kursbuch",
    fileName: "Teil 2.pdf",
    pdf: makePdf([{ texts: [{ text: "die Birne", color: "blue", ...place }] }]),
  });
}

/** Opens a page by its address and waits until areas can be selected on it. */
export async function openPage(page: Page, path: string, sourceName: string): Promise<void> {
  await page.goto(path);
  await expectPageOf(page, sourceName);
}

/** Opens page 9 of "Goethe A1". */
export const openPage9 = (page: Page) => openPage(page, "/sources/goethe-a1/pages/9", "Goethe A1");

/** Opens page 9 of "Multi A1" and waits for the choice of the card type. */
export async function openMultiA1(page: Page): Promise<void> {
  await openPage(page, "/sources/multi-a1/pages/9", "Multi A1");
  await expect(cardTypeChoice(page)).toBeVisible();
}

/** Presses the mouse button at `start` and moves the pointer to `end`. */
export async function startDrag(page: Page, start: Place, end: Place): Promise<void> {
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 4 });
}

/** Drags with the mouse from `start` to `end`. */
export async function drag(page: Page, start: Place, end: Place): Promise<void> {
  await startDrag(page, start, end);
  await page.mouse.up();
}

/** Drags with a finger from `start` to `end`. */
export async function dragWithFinger(page: Page, start: Place, end: Place): Promise<void> {
  const devTools = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", ...touchPoints: Place[]) =>
    devTools.send("Input.dispatchTouchEvent", { type, touchPoints });
  await touch("touchStart", start);
  for (const share of [0.25, 0.5, 0.75, 1]) {
    await touch("touchMove", {
      x: start.x + share * (end.x - start.x),
      y: start.y + share * (end.y - start.y),
    });
  }
  await touch("touchEnd");
}

/** Drags upwards by 200 pixels with a finger, starting at `start`. */
export const dragUpWithFinger = (page: Page, start: Place) =>
  dragWithFinger(page, start, { x: start.x, y: start.y - 200 });

/** A piece of text on the page: its text, or where it is when the page has that text more than once. */
type PieceOrText = string | Locator;

/** The places just above and left of the piece `first` and just below and right of the piece `last`. */
export async function cornersAround(
  page: Page,
  first: PieceOrText,
  last = first,
): Promise<{ start: Place; end: Place }> {
  const pieces = [first, last].map((piece) => (typeof piece === "string" ? pageText(page, piece) : piece));
  for (const piece of pieces) await piece.scrollIntoViewIfNeeded();
  const [from, to] = await Promise.all(pieces.map(edges));
  return { start: { x: from.left - 8, y: from.top - 8 }, end: { x: to.right + 8, y: to.bottom + 8 } };
}

/** Drags from just above and left of the piece `first` to just below and right of the piece `last`. */
export async function dragAround(page: Page, first: PieceOrText, last = first): Promise<void> {
  const { start, end } = await cornersAround(page, first, last);
  await drag(page, start, end);
}

/** Selects the area around the pieces from `first` to `last` and has the words in it found. */
export async function confirmAround(page: Page, first: string, last = first): Promise<void> {
  await dragAround(page, first, last);
  await confirmSelection(page).click();
}

/** Makes every model find exactly the words of `translations` and translate them into Hungarian like this. */
export async function findTranslated(translations: Record<string, string>): Promise<void> {
  await findWords(...Object.keys(translations));
  await answerDrafts({ hungarian: translations });
}

/**
 * Opens page 9 of "Goethe A1" and has "aber", "abfahren" and "die Abfahrt" found and translated there, the second as
 * `abfahren`.
 */
export async function findWordsOfPage9(page: Page, abfahren = "elindulni"): Promise<void> {
  await findTranslated({ aber: "de", abfahren, "die Abfahrt": "indulás" });
  await openPage9(page);
  await confirmAround(page, "aber", abfahrtExample);
}

/**
 * Opens a page of "Goethe A1", which has exactly `cards`, with the piece "fahren", and has "fahren" and "abfahren" found
 * and translated there. Gives the piece, and the words, links and buttons in the list it opens.
 */
export async function findWordsOfFahren(page: Page, cards: { id: string; word: string; hungarian: string }[]) {
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("fahren") });
  for (const card of cards) await createVocabularyCard(card);
  await findTranslated({ fahren: "menni", abfahren: "elindulni" });
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  await confirmAround(page, "fahren");
  const list = page.getByRole("dialog", { name: "Words for fahren", exact: true });
  return {
    piece: pageContent(page).getByRole("button", { name: "fahren", exact: true }),
    words: list.getByRole("listitem"),
    links: list.getByRole("link"),
    buttons: list.getByRole("button"),
  };
}

/**
 * Checks that exactly the pieces `linked` are links to a card, exactly `others` are marked as words without one, exactly
 * `duplicates` are buttons for possible duplicates, and exactly `failed` as words that were not translated.
 */
export async function expectMarked(
  page: Page,
  {
    linked,
    others,
    duplicates = [],
    failed = [],
  }: { linked: string[]; others: string[]; duplicates?: string[]; failed?: string[] },
): Promise<void> {
  await expect(highlighted(page, noCard)).toHaveText(others);
  await expect(
    pageContent(page).getByRole("button", { description: possibleDuplicate, exact: true }),
  ).toHaveText(duplicates);
  await expect(highlighted(page, failedTranslation)).toHaveText(failed);
  await expect(highlighted(page)).toHaveCount(others.length + failed.length);
  await expect(pageContent(page).getByRole("link")).toHaveText(linked);
  for (const text of linked) await expect(wordLink(page, text)).toHaveAccessibleDescription(existingCard);
}

/** Opens page 9 of "Goethe A1", has "aber" found and translated there, and selects another area around "der Absender". */
export async function findAberAndSelectAbsender(page: Page): Promise<void> {
  await findTranslated({ aber: "de" });
  await createGoetheA1();
  await openPage9(page);
  await confirmAround(page, "aber");
  await expect(highlighted(page)).toHaveText(["aber"]);
  await dragAround(page, "der Absender");
  await expect(selectedArea(page, 1)).toBeVisible();
}

/** The colours printed on each picture of a request for words or sentences, which tell the part of the page it shows. */
export const pictureColors = (page: Page, { pictures }: PageRequest): Promise<string[][]> =>
  Promise.all(pictures.map(async ({ data }) => (await pictureContent(page, data)).colors));

/** Checks that `area` is shown around each of `texts`. */
export async function expectAround(area: Locator, texts: Locator[]): Promise<void> {
  await expect(area).toBeVisible();
  for (const text of texts) {
    await expect
      .poll(async () => {
        const [outer, inner] = [await edges(area), await edges(text)];
        return (
          outer.left <= inner.left && outer.top <= inner.top && outer.right >= inner.right && outer.bottom >= inner.bottom
        );
      })
      .toBe(true);
  }
}
