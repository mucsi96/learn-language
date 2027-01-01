// Image collections for grammar cards, and the banner for a photo of a grammar lesson that waits at one of them.
import { expect, type Page } from "@playwright/test";
import { createImageCollection, createPendingPhoto, type PageImageFile } from "./db.ts";
import { dropZone } from "./page-images.ts";
import { nextPage, pageField } from "./source-pages.ts";

/** The address of page 1 of the source `sourceId`. */
export const page1Of = (sourceId: string) => `/sources/${sourceId}/pages/1`;

export const banner = (page: Page) =>
  page.getByRole("region", { name: "Pending photo for grammar cards", exact: true });
export const photo = (page: Page) =>
  banner(page).getByRole("img", { name: "Pending grammar lesson photo", exact: true });
export const discardPhoto = (page: Page) =>
  banner(page).getByRole("button", { name: "Discard pending photo", exact: true });

/** Adds the image collection "Grammar A1" for grammar cards with `images` as its pages, at which Anna's `photo` waits. */
export async function createPhotoGrammarA1({
  images = [],
  photo,
}: {
  images?: PageImageFile[];
  photo: PageImageFile & { capturedAt?: Date };
}): Promise<void> {
  await createImageCollection({ id: "grammar-a1", name: "Grammar A1", cardTypes: "GRAMMAR", images });
  await createPendingPhoto({ sourceId: "grammar-a1", ...photo });
}

/** Opens page 1 of the source `sourceId`, which has no page images, and checks that no photo waits there. */
export async function expectNoPhotoAt(page: Page, sourceId: string): Promise<void> {
  const answered = page.waitForResponse("**/api/pending-photo?*");
  await page.goto(page1Of(sourceId));
  await (await answered).finished();
  // Turning the page takes longer than showing what has been answered.
  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await expect(dropZone(page)).toBeVisible();
  await expect(banner(page)).toHaveCount(0);
}
