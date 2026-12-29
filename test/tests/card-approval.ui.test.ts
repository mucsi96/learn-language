import type { Page } from "@playwright/test";
import { answerScenes, drawPicture, holdPictures, releasePictures } from "../ai.ts";
import { createPictures, createVocabularyCard, yellowPictureId } from "../cards.ts";
import { createSource, enableModels, getCard, setImageCounts } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { redPicture, yellowPicture } from "../pictures.ts";

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const approveButton = (page: Page) => button(page, "Mark as reviewed");
/** What is written below each picture on the page. */
const figures = (page: Page) => page.getByRole("main").getByRole("figure");
const notice = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByText(text, { exact: true });

/** A vocabulary card's content as stored. */
type StoredVocabulary = {
  translation: { hu?: string };
  examples: { images?: { id: string; isFavorite?: boolean; model?: string }[] }[];
};

async function storedVocabulary(id: string): Promise<StoredVocabulary> {
  return (await getCard(id))?.data as StoredVocabulary;
}

/** The model and favourite mark of each picture of the card's first example, as stored. */
async function storedPictures(id: string) {
  return (await storedVocabulary(id)).examples[0].images?.map(({ model, isFavorite }) => [model, isFavorite]);
}

test("approves a card on its Edit Card page", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    id: "verwalten-kezelni",
    readiness: "IN_REVIEW",
    word: "verwalten",
    hungarian: "kezelni",
    examples: [
      { german: "Er verwaltet das System.", chosen: true, pictures: [{ id: yellowPictureId, favourite: false }] },
    ],
    flagged: true,
    due: new Date(Date.now() - 24 * 60 * 60 * 1000),
  });
  const before = await getCard("verwalten-kezelni");

  await page.goto("/sources/goethe-a1/cards/verwalten-kezelni");

  await expect(page.getByRole("button", { name: /^(Delete card|Mark as reviewed|Update)$/ })).toHaveText([
    "Delete card",
    "Mark as reviewed",
    "Update",
  ]);
  await expect(approveButton(page)).toBeDisabled();

  await field(page, "Hungarian translation").fill("igazgatni");
  await button(page, "Toggle favorite").click();
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(page).toHaveTitle("Edit Card | Learn language");
  await expect(field(page, "Hungarian translation")).toHaveValue("igazgatni");
  await expect(button(page, "Update")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  const after = await getCard("verwalten-kezelni");
  expect(after).toEqual({ ...before, readiness: "REVIEWED", data: after?.data });
  expect(await storedVocabulary("verwalten-kezelni")).toMatchObject({
    translation: { hu: "igazgatni" },
    examples: [{ images: [{ id: yellowPictureId, isFavorite: true }] }],
  });
});

test("a ready favourite counts on the Edit Card page while another picture is being made", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 1 },
    { model: "gpt-image-2.6-flare-medium", count: 1 },
  ]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A student reads a German newspaper", "Two friends talk in a café"]);
  await drawPicture("gpt-image-2.6-sunburst", redPicture);
  await drawPicture("gpt-image-2.6-flare", yellowPicture);
  await holdPictures("gpt-image-2.6-sunburst");
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "verstehen-erteni",
    readiness: "IN_REVIEW",
    word: "verstehen",
    hungarian: "érteni",
    examples: [{ german: "Ich verstehe Deutsch.", chosen: true }],
  });
  await page.goto("/sources/goethe-a1/cards/verstehen-erteni");

  await button(page, "Add example image").click();
  // Only Flare's picture is ready, so only it can be marked.
  await expect(button(page, "Toggle favorite")).toHaveCount(1);
  await expect(approveButton(page)).toBeDisabled();
  await button(page, "Toggle favorite").click();
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  expect(await storedPictures("verstehen-erteni")).toEqual([["GPT Image 2.6 Flare", true]]);

  await releasePictures("gpt-image-2.6-sunburst");

  await expect(notice(page, "Card updated successfully")).toBeVisible();
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare"]);
  expect(await storedPictures("verstehen-erteni")).toEqual([
    ["GPT Image 2.6 Sunburst", false],
    ["GPT Image 2.6 Flare", true],
  ]);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
});

test("the Edit Card page offers approval only for cards in review", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  const cards = [
    { word: "Entwurf", readiness: "DRAFT" },
    { word: "Hund", readiness: "READY" },
    { word: "Maus", readiness: "REVIEWED" },
  ];
  for (const { word, readiness } of cards) {
    await createVocabularyCard({
      id: word,
      word,
      readiness,
      examples: [{ german: `Hier steht ${word}.`, chosen: true, pictures: [{ id: yellowPictureId, favourite: true }] }],
    });
  }

  for (const { word } of cards) {
    await page.goto(`/sources/goethe-a1/cards/${word}`);

    await expect(field(page, "German translation")).toHaveValue(word);
    await expect(button(page, "Update")).toBeVisible();
    await expect(approveButton(page)).toHaveCount(0);
  }
});
