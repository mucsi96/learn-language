// Selecting areas on the pictures of image collections.
import { wordRequests } from "../ai.ts";
import { edges } from "../app.ts";
import { createImageCollection } from "../db.ts";
import { enableForCreating, sol } from "../duplicates.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmSelection,
  drag,
  dragUpWithFinger,
  findTranslated,
  openPage,
  selectedArea,
} from "../page-areas.ts";
import { dragOnPicture, expectAreaAt, openArbeitsblatt } from "../page-image-areas.ts";
import { createArbeitsblatt, dropZone, picture, pickImage } from "../page-images.ts";
import { bluePicture, hugePicture, largePicture, redAboveBlue, redPicture, requestPicture } from "../pictures.ts";
import { cardTypeChoice, nextPage, pageContent, scrolledDown } from "../source-pages.ts";

test("an area stays around the same part of the picture", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await createArbeitsblatt({ fileName: "eins.png", data: redAboveBlue.png });
  await openArbeitsblatt(page);

  await dragOnPicture(page);

  await expectAreaAt(page, selectedArea(page, 1));
  const before = await edges(selectedArea(page, 1));

  await page.setViewportSize({ width: 900, height: 900 });

  await expect.poll(async () => (await edges(selectedArea(page, 1))).width).toBeLessThan(before.width);
  await expectAreaAt(page, selectedArea(page, 1));
});

test("a drag released above the picture ends at its edge", async ({ page }) => {
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });
  await openArbeitsblatt(page);
  const content = await edges(pageContent(page));
  const control = await edges(nextPage(page));
  const start = { x: content.left + 300, y: content.top + 100 };

  await drag(page, start, { x: start.x + 200, y: (control.top + control.bottom) / 2 });

  await expect(selectedArea(page, 1)).toBeVisible();
  const area = await edges(selectedArea(page, 1));
  expect(area.top).toBeCloseTo(content.top, 0);
  expect(area.bottom).toBeCloseTo(start.y, 0);
  expect(area.left).toBeCloseTo(start.x, 0);
  expect(area.right).toBeCloseTo(start.x + 200, 0);
});

test("a page can be added between two selections", async ({ page }) => {
  await enableForCreating(sol);
  await findTranslated({ hören: "hallani" });
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });
  await openArbeitsblatt(page);
  await dragOnPicture(page);
  await expect(selectedArea(page, 1)).toBeVisible();

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(confirmSelection(page)).toContainText("1");
  await expect(cancelSelection(page)).toBeVisible();

  const { left, top, right, bottom } = await edges(dropZone(page));
  await drag(page, { x: left + 5, y: top + 5 }, { x: right - 5, y: bottom - 5 });

  await expect(confirmSelection(page)).toContainText("1");

  await pickImage(page, { fileName: "zwei.png", data: bluePicture.png });
  await expect(picture(page, "zwei.png")).toBeVisible();
  await dragOnPicture(page);

  await expect(selectedArea(page, 2)).toBeVisible();
  await expect(confirmSelection(page)).toContainText("2");

  await confirmSelection(page).click();

  await expect.poll(async () => (await wordRequests()).length).toBe(1);
  const [{ model, pictures }] = await wordRequests();
  expect(model).toBe(sol);
  const middle = [{ x: 0.5, y: 0.5 }];
  const got = await Promise.all(pictures.map((sent) => requestPicture(page, sent, middle)));
  expect(got.map(({ colors }) => colors)).toEqual([[redPicture.color], [bluePicture.color]]);
});

test("an image collection for simple cards offers no selecting", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1200 });
  await createImageCollection({
    id: "notizen",
    name: "Notizen",
    cardTypes: "SIMPLE",
    formatType: null,
    images: [{ fileName: "eins.png", data: largePicture.png }],
  });
  await openPage(page, "/sources/notizen/pages/1", "Notizen");
  const { left, top, right, bottom } = await edges(picture(page, "eins.png"));
  const middle = { x: (left + right) / 2, y: (top + bottom) / 2 };

  await drag(page, middle, { x: middle.x + 200, y: middle.y + 100 });

  await expect(selectedArea(page, 1)).toHaveCount(0);
  await expect(confirmSelection(page)).toHaveCount(0);
  await expect(cardTypeChoice(page)).toHaveCount(0);
});

test.describe("on a touch screen", () => {
  test.use({ viewport: { width: 390, height: 500 }, hasTouch: true });

  test("a finger scrolls the page", async ({ page }) => {
    await createArbeitsblatt({ fileName: "eins.png", data: hugePicture().png });
    await openArbeitsblatt(page);
    expect(await scrolledDown(page)).toBe(0);
    const { left, top, width } = await edges(picture(page, "eins.png"));
    expect(top).toBeLessThan(450);

    await dragUpWithFinger(page, { x: left + width / 2, y: 450 });

    // The browser takes the first pixels to tell a drag from a tap.
    await expect.poll(() => scrolledDown(page)).toBeGreaterThan(150);
    await expect(selectedArea(page, 1)).toHaveCount(0);
  });
});
