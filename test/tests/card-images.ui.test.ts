import type { Page } from "@playwright/test";
import { edges, pictureColor } from "../app.ts";
import { createSentenceCard, createVocabularyCard } from "../cards.ts";
import { createExampleImage, createSource, getCard } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { bluePicture, greenPicture, redPicture, yellowPicture } from "../pictures.ts";

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const speechA1 = { id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" };

const yellowPictureId = "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d";
const redPictureId = "2b3c4d5e-6f70-4a81-9b2c-3d4e5f607182";
const bluePictureId = "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f";
const greenPictureId = "3d4e5f60-7182-4a93-8b4c-5d6e7f809102";

/** The pictures on the page, each with what is written below it. */
const figures = (page: Page) => page.getByRole("main").getByRole("figure");
const favouriteButtons = (page: Page) => page.getByRole("button", { name: "Toggle favorite", exact: true });
const updateButton = (page: Page) => page.getByRole("button", { name: "Update", exact: true });
const updated = (page: Page) =>
  page.getByRole("region", { name: /^Notifications/ }).getByText("Card updated successfully", { exact: true });

test("shows the model name below each picture", async ({ page }) => {
  await createSource(goetheA1);
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createExampleImage({ id: redPictureId, png: redPicture.png });
  await createExampleImage({ id: bluePictureId, png: bluePicture.png });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    examples: [
      {
        german: "Wir fahren um zwölf Uhr ab.",
        chosen: true,
        pictures: [
          { id: yellowPictureId, favourite: false, model: "GPT Image 1" },
          { id: redPictureId, favourite: false, model: "Gemini 3 Pro" },
          { id: bluePictureId, favourite: false },
        ],
      },
    ],
  });

  await page.goto("/sources/goethe-a1/cards/abfahren-elindulni");

  await expect(figures(page)).toHaveText(["GPT Image 1", "Gemini 3 Pro", ""]);
  const colors = [yellowPicture.color, redPicture.color, bluePicture.color];
  for (const [i, color] of colors.entries()) {
    expect(await pictureColor(figures(page).nth(i).getByRole("img"))).toBe(color);
  }
  for (const [i, model] of ["GPT Image 1", "Gemini 3 Pro"].entries()) {
    const picture = await edges(figures(page).nth(i).getByRole("img"));
    const name = await edges(figures(page).nth(i).getByText(model, { exact: true }));
    expect(name.top).toBeGreaterThanOrEqual(picture.bottom);
  }
});

test("shows the model name below a sentence card's picture", async ({ page }) => {
  await createSource(speechA1);
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createSentenceCard({
    id: "wetter-heute",
    german: "Das Wetter ist heute sehr schön.",
    pictures: [{ id: greenPictureId, favourite: true, model: "GPT Image 1" }],
  });

  await page.goto("/sources/speech-a1/cards/wetter-heute");

  await expect(figures(page)).toHaveText(["GPT Image 1"]);
  expect(await pictureColor(figures(page).getByRole("img"))).toBe(greenPicture.color);
});

test("saves favourite marks", async ({ page }) => {
  await createSource(goetheA1);
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createExampleImage({ id: redPictureId, png: redPicture.png });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    hungarian: "elindulni, elhagyni",
    forms: ["fährt ab"],
    examples: [
      { german: "Wir fahren um zwölf Uhr ab.", chosen: true, pictures: [{ id: yellowPictureId, favourite: true }] },
      {
        german: "Wann fährt der Zug ab?",
        pictures: [{ id: redPictureId, favourite: false, model: "Gemini 3 Pro" }],
      },
    ],
  });
  await page.goto("/sources/goethe-a1/cards/abfahren-elindulni");
  await expect(favouriteButtons(page)).toHaveCount(2);
  await expect(favouriteButtons(page).first()).toHaveAttribute("aria-pressed", "true");
  await expect(favouriteButtons(page).last()).toHaveAttribute("aria-pressed", "false");

  await favouriteButtons(page).last().click();
  await favouriteButtons(page).first().click();

  await expect(favouriteButtons(page).last()).toHaveAttribute("aria-pressed", "true");
  await expect(favouriteButtons(page).first()).toHaveAttribute("aria-pressed", "false");

  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect((await getCard("abfahren-elindulni"))?.data).toMatchObject({
    word: "abfahren",
    translation: { hu: "elindulni, elhagyni" },
    forms: ["fährt ab"],
    examples: [
      { de: "Wir fahren um zwölf Uhr ab.", images: [{ id: yellowPictureId, isFavorite: false }] },
      { de: "Wann fährt der Zug ab?", images: [{ id: redPictureId, isFavorite: true, model: "Gemini 3 Pro" }] },
    ],
  });
});

test("a mark made by keyboard is not saved without Update", async ({ page }) => {
  await createSource(speechA1);
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createSentenceCard({
    id: "wetter-heute",
    german: "Das Wetter ist heute sehr schön.",
    pictures: [{ id: greenPictureId, favourite: false }],
  });
  await page.goto("/sources/speech-a1/cards/wetter-heute");
  await page.getByRole("textbox", { name: "English translation", exact: true }).focus();

  await page.keyboard.press("Tab");
  await expect(favouriteButtons(page)).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(favouriteButtons(page)).toHaveAttribute("aria-pressed", "true");

  await page.reload();

  await expect(favouriteButtons(page)).toHaveAttribute("aria-pressed", "false");
});
