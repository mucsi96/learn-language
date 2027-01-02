// Image collections for grammar cards, and the banner for a photo of a grammar lesson that waits at one of them.
import { expect, type Page } from "@playwright/test";
import { answerExercises, answerLesson, answerSentences, type Exercise } from "./ai.ts";
import { createImageCollection, createPendingPhoto, type PageImageFile } from "./db.ts";
import { confirmOnPicture } from "./page-image-areas.ts";
import { asUpload, dropZone } from "./page-images.ts";
import { largePicture, redPicture } from "./pictures.ts";
import { nextPage, pageField } from "./source-pages.ts";

/** A photo of a lesson, for tests that are not about what it shows. */
export const lektion: PageImageFile = { fileName: "lektion.png", data: largePicture.png };

/** When a photo was captured that has waited for `hours`. */
export const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000);

/** The address of page 1 of the source `sourceId`. */
export const page1Of = (sourceId: string) => `/sources/${sourceId}/pages/1`;

export const capturePhotoButton = (page: Page) =>
  page.getByRole("button", { name: "Capture photo for grammar cards", exact: true });
/** The field for the photo, which only "Capture photo" opens. */
export const photoField = (page: Page) => page.getByLabel("Capture or upload grammar lesson photo", { exact: true });

/** Captures `photo` with "Capture photo" on the page shown. */
export async function capturePhoto(page: Page, photo: PageImageFile): Promise<void> {
  const choosing = page.waitForEvent("filechooser");
  await capturePhotoButton(page).click();
  await (await choosing).setFiles(asUpload(photo));
}

/** Lets requests to capture (`PUT`) or to discard (`DELETE`) a photo fail until the returned function is called. */
export async function failPhotoRequests(page: Page, method: "PUT" | "DELETE"): Promise<() => Promise<void>> {
  const url = "**/api/pending-photo?*";
  await page.route(url, (route) =>
    route.request().method() === method
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  return () => page.unroute(url);
}

export const banner = (page: Page) =>
  page.getByRole("region", { name: "Pending photo for grammar cards", exact: true });
export const photo = (page: Page) =>
  banner(page).getByRole("img", { name: "Pending grammar lesson photo", exact: true });
export const discardPhoto = (page: Page) =>
  banner(page).getByRole("button", { name: "Discard pending photo", exact: true });

export const howManyCards = (page: Page) =>
  banner(page).getByRole("combobox", { name: "How many cards?", exact: true });
export const createFromPhoto = (page: Page) =>
  banner(page).getByRole("button", { name: "Create grammar cards from this photo", exact: true });
export const generatingCards = (page: Page) =>
  banner(page).getByRole("status", { name: "Generating cards", exact: true });
/** Why creating sentences from the photo or discarding it has failed. */
export const photoError = (page: Page) => banner(page).getByRole("alert");
/** Why no sentences can be created from the photo for now. */
export const otherCardTypeConfirmed = (page: Page) =>
  banner(page).getByText(
    "Areas are confirmed for another card type. Reload the page to create grammar cards.",
    { exact: true },
  );
/** The button that makes cards for the new sentences, unlike the one in the banner, whose name also begins with "Create". */
export const createCardsButton = (page: Page) => page.getByRole("button", { name: /^Create \d+ Cards$/ });

/** Adds the image collection "Grammar A1" for grammar cards with `images` as its pages, in the source group `groupId` or in none. */
export const createGrammarCollectionA1 = ({
  images = [],
  groupId = null,
  lastVisitedPage,
}: {
  images?: PageImageFile[];
  groupId?: string | null;
  lastVisitedPage?: number;
} = {}): Promise<void> =>
  createImageCollection({
    id: "grammar-a1",
    name: "Grammar A1",
    cardTypes: "GRAMMAR",
    images,
    groupId,
    lastVisitedPage,
  });

/** Adds "Grammar A1" as `createGrammarCollectionA1` does, at which Anna's `photo` waits. */
export async function createPhotoGrammarA1({
  photo = lektion,
  ...collection
}: {
  images?: PageImageFile[];
  photo?: PageImageFile & { capturedAt?: Date };
  groupId?: string | null;
} = {}): Promise<void> {
  await createGrammarCollectionA1(collection);
  await createPendingPhoto({ sourceId: "grammar-a1", ...photo });
}

/**
 * Adds "Grammar A1" with the page image "eins.png", at which a photo waits, opens its page 1 and has only `sentence`
 * found in an area of the picture.
 */
export async function findInArea(page: Page, sentence: string): Promise<void> {
  await answerSentences([sentence]);
  await createPhotoGrammarA1({ images: [{ fileName: "eins.png", data: redPicture.png }] });
  await page.goto(page1Of("grammar-a1"));
  await confirmOnPicture(page);
  await expect(createCardsButton(page)).toHaveText("Create 1 Cards");
}

/** Has `exercises` written from the photo in the banner on the page shown. */
export async function writeFromPhoto(page: Page, ...exercises: Exercise[]): Promise<void> {
  await answerLesson();
  await answerExercises(exercises);
  await createFromPhoto(page).click();
  // CI tests a server without optimization, which takes seconds to make a large photo smaller.
  await expect(banner(page)).toHaveCount(0, { timeout: 15_000 });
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
