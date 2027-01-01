// The chips of the new words found in flowing text, and the PDF source "Lesebuch" to find them in.
import { expect, type Page } from "@playwright/test";
import { createPdfSource } from "./db.ts";
import { confirmAround, createButton, findTranslated, openPage } from "./page-areas.ts";
import { makePdf, type PdfText } from "./pdf-making.ts";

export const extractedItems = (page: Page) => page.getByRole("region", { name: "Extracted items", exact: true });
/** All chips, in their order. */
export const chips = (page: Page) => extractedItems(page).getByRole("button");

/** The entries of the menu that a chip opens. */
export const menuEntries = (page: Page) => page.getByRole("menu").getByRole("menuitem");
/** The entry that remembers what the chip reads as known. */
export const addToKnownWords = "Add to known words";

/** Clicks the first chip that reads `chip` and chooses `entry` in its menu. */
export async function chooseFor(page: Page, chip: string, entry: string): Promise<void> {
  await extractedItems(page).getByRole("button", { name: chip, exact: true }).first().click();
  await page.getByRole("menuitem", { name: entry, exact: true }).click();
}

/**
 * Adds the PDF source "Lesebuch" of flowing text. Its pages have these texts, those of the first page in red and those of
 * any other in blue, and end with their number in black.
 */
export const createLesebuch = (...texts: string[]) =>
  createPdfSource({
    id: "lesebuch",
    name: "Lesebuch",
    formatType: "FLOWING_TEXT",
    pdf: makePdf(
      texts.map((text, index): { texts: PdfText[] } => ({
        texts: [
          { text, x: 60, y: 100, color: index === 0 ? "red" : "blue" },
          { text: `Seite ${index + 1}`, x: 280, y: 800 },
        ],
      })),
    ),
  });

/** Adds "Lesebuch" with these texts on its pages and opens page 1. */
export async function openLesebuch(page: Page, ...texts: string[]): Promise<void> {
  await createLesebuch(...texts);
  await openPage(page, "/sources/lesebuch/pages/1", "Lesebuch");
}

/** Opens page 1 of "Lesebuch" and has "hören" and "das Lied" found and translated there, as "hallani" and "dal". */
export async function findOnLesebuch(page: Page): Promise<void> {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await openLesebuch(page, "hören");
  await confirmAround(page, "hören");
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await expect(chips(page)).toHaveText(["hören", "das Lied"]);
}
