// The image collection that tests of several pages use, and the picture on its page.
import type { Page } from "@playwright/test";
import { createImageCollection } from "./db.ts";
import { bluePicture, redPicture } from "./pictures.ts";
import { pageContent } from "./source-pages.ts";

/** The picture on the page shown that was added from the file `fileName`. */
export const picture = (page: Page, fileName: string) =>
  pageContent(page).getByRole("img", { name: fileName, exact: true });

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
