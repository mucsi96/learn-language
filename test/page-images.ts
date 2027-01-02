// The image collections that tests of several pages use, the picture on a page, and the drop zone of an empty one.
import type { Page } from "@playwright/test";
import { createImageCollection, type PageImageFile } from "./db.ts";
import { bluePicture, redPicture } from "./pictures.ts";
import { pageContent } from "./source-pages.ts";

/** The picture on the page shown that was added from the file `fileName`. */
export const picture = (page: Page, fileName: string) =>
  pageContent(page).getByRole("img", { name: fileName, exact: true });

export const dropZone = (page: Page) => page.getByRole("region", { name: "Image upload dropzone", exact: true });
/** The text that offers to add an image. */
export const dropText = (page: Page) =>
  dropZone(page).getByText("Drag and drop an image here or browse", { exact: true });
export const browseButton = (page: Page) => dropZone(page).getByRole("button", { name: "browse", exact: true });

/** Shown only on a page with an image. */
export const deleteImage = (page: Page) => page.getByRole("button", { name: "Delete image", exact: true });

/** The file as a file chooser or a drop gives it to the browser. */
export const asUpload = ({ fileName, data }: PageImageFile) => ({
  name: fileName,
  // The browser tells the type by the ending of the name; the product does not use it.
  mimeType: "application/octet-stream",
  buffer: data,
});

/** Picks a file with "browse". */
export async function pickImage(page: Page, file: PageImageFile): Promise<void> {
  const choosing = page.waitForEvent("filechooser");
  await browseButton(page).click();
  await (await choosing).setFiles(asUpload(file));
}

/** Drops files together on the drop zone. */
export const dropImages = (page: Page, ...files: PageImageFile[]) => dropZone(page).drop({ files: files.map(asUpload) });

/** Lets the next upload or deletion of an image fail. */
export const failNextChange = (page: Page) =>
  page.route(
    "**/api/source-image?*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );

/** Adds the image collection "Arbeitsblatt" with `images` as its pages from page 1 on. */
export const createArbeitsblatt = (...images: PageImageFile[]) =>
  createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", images });

/** Adds the image collection "Arbeitsblatt" for several card types, with `image` as its only page, last visited at page 1. */
export const createMixedArbeitsblatt = (cardTypes: string, image: PageImageFile) =>
  createImageCollection({ id: "arbeitsblatt", name: "Arbeitsblatt", cardTypes, images: [image], lastVisitedPage: 1 });

/** Adds the image collection "Arbeitsblatt" with "eins.png" as page 1 and "zwei.png" as page 2. */
export const createTwoPageArbeitsblatt = (lastVisitedPage: number) =>
  createImageCollection({
    id: "arbeitsblatt",
    name: "Arbeitsblatt",
    images: [
      { fileName: "eins.png", data: redPicture.png },
      { fileName: "zwei.png", data: bluePicture.png },
    ],
    lastVisitedPage,
  });
