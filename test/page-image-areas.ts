// Selecting areas of the picture on a page of the image collection "Arbeitsblatt" with the mouse, and where they are then.
import { expect, type Locator, type Page } from "@playwright/test";
import { edges } from "./app.ts";
import type { AreaEdges } from "./db.ts";
import { confirmSelection, drag, openPage, type Place } from "./page-areas.ts";
import { pageContent } from "./source-pages.ts";

/** From a quarter of a picture's width and height to half of both. */
export const quarterToHalf: AreaEdges = { left: 0.25, top: 0.25, right: 0.5, bottom: 0.5 };

/** Opens page 1 of "Arbeitsblatt" and waits until areas can be selected on its picture. */
export const openArbeitsblatt = (page: Page) => openPage(page, "/sources/arbeitsblatt/pages/1", "Arbeitsblatt");

/** Where the edges of an area are on the screen, in pixels, which are given in shares of the picture's width and height. */
async function onScreen(picture: Locator, { left, top, right, bottom }: AreaEdges): Promise<AreaEdges> {
  const shown = await edges(picture);
  const height = shown.bottom - shown.top;
  return {
    left: shown.left + left * shown.width,
    top: shown.top + top * height,
    right: shown.left + right * shown.width,
    bottom: shown.top + bottom * height,
  };
}

/**
 * Drags over the picture on the page shown, from the upper left to the lower right corner of `area`, whose edges are
 * shares of the picture's width and height.
 */
export async function dragOnPicture(page: Page, area = quarterToHalf): Promise<void> {
  const picture = pageContent(page).getByRole("img");
  await expect(picture).toBeVisible();
  await picture.evaluate((element, middle) => {
    const { top, height } = element.getBoundingClientRect();
    window.scrollBy({ top: top + middle * height - window.innerHeight / 2, behavior: "instant" });
  }, (area.top + area.bottom) / 2);
  const { left, top, right, bottom } = await onScreen(picture, area);
  const [start, end]: Place[] = [
    { x: left, y: top },
    { x: right, y: bottom },
  ];
  // The mouse reaches only what is in view.
  expect(start.y).toBeGreaterThanOrEqual(0);
  expect(end.y).toBeLessThan(page.viewportSize()!.height);
  await drag(page, start, end);
}

/** Selects `area` on the picture on the page shown and has the words in it found. */
export async function confirmOnPicture(page: Page, area = quarterToHalf): Promise<void> {
  await dragOnPicture(page, area);
  await confirmSelection(page).click();
}

/** Checks that `shown` has these edges in shares of the picture's width and height, give or take 2 pixels. */
export async function expectAreaAt(page: Page, shown: Locator, area = quarterToHalf): Promise<void> {
  await expect(shown).toBeVisible();
  await expect
    .poll(async () => {
      const [actual, expected] = [await edges(shown), await onScreen(pageContent(page), area)];
      return Math.max(
        ...(["left", "top", "right", "bottom"] as const).map((edge) => Math.abs(actual[edge] - expected[edge])),
      );
    })
    .toBeLessThanOrEqual(2);
}
