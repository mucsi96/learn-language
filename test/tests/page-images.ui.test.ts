// Adding page images to an image collection and deleting them in the page viewer.
import type { Locator, Page } from "@playwright/test";
import { holdBack, hueOf, pictureColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { cardIds, createImageCollection, pageImages } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  browseButton,
  createArbeitsblatt,
  createTwoPageArbeitsblatt,
  deleteImage,
  dropImages,
  dropText,
  dropZone,
  picture,
  pickImage,
} from "../page-images.ts";
import {
  bluePicture,
  encodedAs,
  greenPicture,
  largePicture,
  paddedTo,
  redPicture,
  yellowGif,
  yellowPicture,
} from "../pictures.ts";
import { goToPage, loadingPage, nextPage, pageContent, pageField, previousPage } from "../source-pages.ts";

const page1 = "/sources/arbeitsblatt/pages/1";
const eins = { fileName: "eins.png", data: redPicture.png };
const zwei = { fileName: "zwei.png", data: bluePicture.png };
const notes = { fileName: "notes.txt", data: Buffer.from("Hausaufgaben") };
const onlyImages = "Only image files (PNG, JPG, JPEG, GIF, WEBP) are allowed";

const uploading = (page: Page) => page.getByRole("status", { name: "Uploading", exact: true });
/** What the drop zone says about a file that could not be added. */
const problem = (page: Page) => dropZone(page).getByRole("alert");
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Lets the next upload or deletion of an image fail. */
const failNextChange = (page: Page) =>
  page.route(
    "**/api/source-image?*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );

/** Whether the keyboard goes on from `part` of the page or from right around it, and not from the top of the app. */
const isFocusAround = (part: Locator) =>
  part.evaluate(
    (element) => document.activeElement !== document.body && Boolean(document.activeElement?.contains(element)),
  );

test("adds an image with browse", async ({ page }) => {
  await createImageCollection({ id: "upload-image-source", name: "Upload Image Source", images: [] });
  await page.goto("/sources/upload-image-source/pages/1");
  await expect(dropText(page)).toBeVisible();
  let loads = 0;
  page.on("load", () => loads++);

  const choosing = page.waitForEvent("filechooser");
  await browseButton(page).press("Enter");
  await (await choosing).setFiles({ name: "test-image.png", mimeType: "image/png", buffer: greenPicture.png });

  await expect(picture(page, "test-image.png")).toBeVisible();
  expect(await pictureColor(picture(page, "test-image.png"))).toBe(greenPicture.color);
  await expect(dropZone(page)).toHaveCount(0);
  // The keyboard goes on from the page, as "browse" is gone.
  expect(await isFocusAround(pageContent(page))).toBe(true);
  expect(loads).toBe(0);
  expect(await pageImages("upload-image-source")).toEqual([{ page: 1, fileName: "test-image.png" }]);
});

test("adds the first of several dropped files", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);

  await dropImages(page, eins, zwei);

  await expect(picture(page, "eins.png")).toBeVisible();
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: "eins.png" }]);
});

test("adds page after page", async ({ page }) => {
  await createArbeitsblatt(eins);
  await page.goto(page1);

  await nextPage(page).click();
  await pickImage(page, zwei);

  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
});

test("an image added further on becomes the page after the last one", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await page.goto("/sources/arbeitsblatt/pages/7");

  await pickImage(page, { fileName: "drei.png", data: yellowPicture.png });

  await expect(picture(page, "drei.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("3");
  await expect(page).toHaveURL("/sources/arbeitsblatt/pages/3");

  await goToPage(page, "7");

  await expect(dropZone(page)).toBeVisible();
  await expect(pageField(page)).toHaveValue("7");
});

test("shows every accepted kind of picture", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);
  const files = [
    { fileName: "a.png", data: redPicture.png, color: redPicture.color },
    { fileName: "b.jpg", data: await encodedAs(page, "image/jpeg", greenPicture.png), color: greenPicture.color },
    { fileName: "c.jpeg", data: await encodedAs(page, "image/jpeg", bluePicture.png), color: bluePicture.color },
    { fileName: "d.gif", data: yellowGif, color: yellowPicture.color },
    { fileName: "E.WEBP", data: await encodedAs(page, "image/webp", largePicture.png), color: largePicture.color },
  ];

  for (const file of files) {
    await pickImage(page, file);
    await expect(picture(page, file.fileName)).toBeVisible();
    await nextPage(page).click();
  }

  for (const [index, { fileName, color }] of files.entries()) {
    await goToPage(page, String(index + 1));
    await expect(picture(page, fileName)).toBeVisible();
    // JPEG and WEBP keep colours only roughly.
    expect(Math.abs(hueOf(await pictureColor(picture(page, fileName))) - hueOf(color))).toBeLessThan(5);
  }
});

test("rejects a file that is not a picture", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);

  await dropImages(page, notes);

  await expect(problem(page)).toHaveText(onlyImages);
  await expect(uploading(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveCount(0);
  expect(await pageImages("arbeitsblatt")).toEqual([]);

  await dropImages(page, eins);

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("only the outcome of the last choice is shown", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);
  await pickImage(page, notes);
  await expect(problem(page)).toHaveText(onlyImages);

  await failNextChange(page);
  await dropImages(page, eins);

  await expect(problem(page)).toHaveText("Upload failed");

  await pickImage(page, notes);

  await expect(problem(page)).toHaveText(onlyImages);
});

test("offers no other file while one is uploaded", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);
  const finishUpload = await holdBack(page, "**/api/source-image?*");

  await pickImage(page, eins);

  await expect(uploading(page)).toBeVisible();
  await expect(dropText(page)).toHaveCount(0);
  await expect(browseButton(page)).toHaveCount(0);

  await dropImages(page, zwei);
  finishUpload();

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(uploading(page)).toHaveCount(0);
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: "eins.png" }]);
});

test("adds a photo of 9 MB", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);
  const photo = await encodedAs(page, "image/jpeg", largePicture.png);

  await pickImage(page, { fileName: "foto.jpg", data: paddedTo(9 * 1024 * 1024, photo) });

  await expect(picture(page, "foto.jpg")).toBeVisible();
});

test("a failed upload can be tried again", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);
  await failNextChange(page);

  await pickImage(page, eins);

  await expect(problem(page)).toHaveText("Upload failed");
  await expect(dropText(page)).toBeVisible();
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  expect(await pageImages("arbeitsblatt")).toEqual([]);
  // The keyboard goes on from the drop zone, whose button was gone during the upload.
  await page.keyboard.press("Tab");
  await expect(browseButton(page)).toBeFocused();

  await pickImage(page, eins);

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(page.getByText("Upload failed", { exact: true })).toHaveCount(0);
});

test("an image that is too large is refused", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);

  await pickImage(page, { fileName: "gross.png", data: paddedTo(11 * 1024 * 1024, redPicture.png) });

  await expect(problem(page)).toHaveText("Upload failed");
  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  expect(await pageImages("arbeitsblatt")).toEqual([]);
});

test("another source can have an image of the same name", async ({ page }) => {
  await createArbeitsblatt({ fileName: "image.png", data: redPicture.png });
  await createImageCollection({ id: "lesetext", name: "Lesetext", images: [] });
  await page.goto("/sources/lesetext/pages/1");

  await pickImage(page, { fileName: "image.png", data: bluePicture.png });

  await expect(picture(page, "image.png")).toBeVisible();
  expect(await pictureColor(picture(page, "image.png"))).toBe(bluePicture.color);

  await page.goto(page1);

  await expect(picture(page, "image.png")).toBeVisible();
  expect(await pictureColor(picture(page, "image.png"))).toBe(redPicture.color);
});

test("two images of the same name stay apart", async ({ page }) => {
  await createArbeitsblatt({ fileName: "image.png", data: redPicture.png });
  await page.goto("/sources/arbeitsblatt/pages/2");

  await pickImage(page, { fileName: "image.png", data: bluePicture.png });

  await expect(picture(page, "image.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
  expect(await pictureColor(picture(page, "image.png"))).toBe(bluePicture.color);

  await previousPage(page).click();

  await expect(pageField(page)).toHaveValue("1");
  await expect(picture(page, "image.png")).toBeVisible();
  expect(await pictureColor(picture(page, "image.png"))).toBe(redPicture.color);

  await nextPage(page).click();
  await expect(pageField(page)).toHaveValue("2");
  await deleteImage(page).click();
  await expect(dropZone(page)).toBeVisible();
  await previousPage(page).click();

  await expect(picture(page, "image.png")).toBeVisible();
  expect(await pictureColor(picture(page, "image.png"))).toBe(redPicture.color);
});

test("deletes an image without asking", async ({ page }) => {
  await createImageCollection({
    id: "delete-image-source",
    name: "Delete Image Source",
    images: [{ fileName: "test-image.png", data: greenPicture.png }],
  });
  await page.goto("/sources/delete-image-source/pages/1");
  await expect(pageContent(page)).toBeVisible();
  let loads = 0;
  page.on("load", () => loads++);

  await deleteImage(page).press("Enter");

  await expect(dropZone(page)).toBeVisible();
  await expect(page.getByRole("dialog").or(page.getByRole("alertdialog"))).toHaveCount(0);
  await expect(deleteImage(page)).toHaveCount(0);
  await expect(pageContent(page)).toHaveCount(0);
  // The keyboard goes on from the page, as "Delete image" is gone.
  await expect.poll(() => isFocusAround(dropZone(page))).toBe(true);
  expect(loads).toBe(0);
  expect(await pageImages("delete-image-source")).toEqual([]);
});

test("deleting leaves the other pages and the cards", async ({ page }) => {
  await createArbeitsblatt(eins, zwei, { fileName: "drei.png", data: yellowPicture.png });
  await createVocabularyCard({
    id: "lernen-tanulni",
    sourceId: "arbeitsblatt",
    sourcePageNumber: 2,
    word: "lernen",
    hungarian: "tanulni",
  });
  await page.goto("/sources/arbeitsblatt/pages/2");
  await expect(picture(page, "zwei.png")).toBeVisible();

  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(pageField(page)).toHaveValue("2");
  expect(await cardIds("arbeitsblatt")).toEqual(["lernen-tanulni"]);

  await goToPage(page, "1");

  await expect(picture(page, "eins.png")).toBeVisible();

  await goToPage(page, "3");

  await expect(picture(page, "drei.png")).toBeVisible();

  await goToPage(page, "2");
  await pickImage(page, { fileName: "vier.png", data: greenPicture.png });

  await expect(picture(page, "vier.png")).toBeVisible();
  await expect(pageField(page)).toHaveValue("4");
});

test("a deleted last image is replaced by another", async ({ page }) => {
  await createTwoPageArbeitsblatt(2);
  await page.goto("/sources/arbeitsblatt/pages/2");

  await deleteImage(page).click();
  await pickImage(page, { fileName: "besser.png", data: greenPicture.png });

  await expect(picture(page, "besser.png")).toBeVisible();
  expect(await pictureColor(picture(page, "besser.png"))).toBe(greenPicture.color);
  await expect(picture(page, "zwei.png")).toHaveCount(0);
  await expect(pageField(page)).toHaveValue("2");

  await page.reload();

  await expect(picture(page, "besser.png")).toBeVisible();
  expect(await pictureColor(picture(page, "besser.png"))).toBe(greenPicture.color);
});

test("a failed deletion keeps the picture", async ({ page }) => {
  await createArbeitsblatt(eins);
  await page.goto(page1);
  await expect(picture(page, "eins.png")).toBeVisible();
  await failNextChange(page);

  await deleteImage(page).click();

  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(deleteImage(page)).toBeEnabled();
  await expect(deleteImage(page)).toBeFocused();
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 1, fileName: "eins.png" }]);
});

test("turning the page during a deletion keeps the focus on the control used", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await page.goto(page1);
  const finishDeletion = await holdBack(page, "**/api/source-image?*");
  await deleteImage(page).click();
  await expect(deleteImage(page)).toBeDisabled();

  await nextPage(page).click();
  await expect(picture(page, "zwei.png")).toBeVisible();
  finishDeletion();

  await expect(deleteImage(page)).toBeEnabled();
  await expect(picture(page, "zwei.png")).toBeVisible();
  await expect(nextPage(page)).toBeFocused();
  expect(await pageImages("arbeitsblatt")).toEqual([{ page: 2, fileName: "zwei.png" }]);
});

test("a file that is not readable is reported and can be deleted", async ({ page }) => {
  await createArbeitsblatt();
  await page.goto(page1);

  await pickImage(page, { fileName: "kaputt.png", data: Buffer.from("no picture") });

  await expect(notifications(page)).toHaveText(/^An error occurred\./);
  await expect(page.getByRole("main").getByRole("img")).toHaveCount(0);
  await expect(loadingPage(page)).toHaveCount(0);
  await expect(nextPage(page)).toBeEnabled();

  await deleteImage(page).click();

  await expect(dropZone(page)).toBeVisible();
  expect(await pageImages("arbeitsblatt")).toEqual([]);
});
