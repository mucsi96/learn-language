import type { Page } from "@playwright/test";
import { edges, pictureColor } from "../app.ts";
import { createSentenceCard, createVocabularyCard } from "../cards.ts";
import { createExampleImage, createSource } from "../db.ts";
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
