// Cards made from the words found on page images.
import type { Page } from "@playwright/test";
import { answerDrafts, answerDuplicates, type DraftAnswers, wordRequests } from "../ai.ts";
import { closeProgress, createVocabularyCard } from "../cards.ts";
import { createCards, progressCount } from "../creating-cards.ts";
import { cardIds, createImageCollection, enableForEveryTask, getCard, rememberedCalls } from "../db.ts";
import { continueButton, expectListed, leavePair, skipBox, sol } from "../duplicates.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmSelection,
  createButton,
  extractedRegions,
  findTranslated,
  selectedArea,
} from "../page-areas.ts";
import { confirmOnPicture, dragOnPicture, expectAreaAt, openArbeitsblatt } from "../page-image-areas.ts";
import { createArbeitsblatt, createTwoPageArbeitsblatt, dropZone, picture, pickImage } from "../page-images.ts";
import { redAboveBlue, redPicture } from "../pictures.ts";
import { nextPage, previousPage } from "../source-pages.ts";

/** What models answer about the words when their cards are completed. Their Hungarian is known by then. */
const completions = {
  wordType: { hören: "VERB", "das Lied": "NOUN", aber: "CONJUNCTION" },
  gender: { "das Lied": "NEUTER" },
  english: { hören: "to hear", "das Lied": "song", aber: "but" },
  swissGerman: { hören: "lose", "das Lied": "Lied", aber: "aber" },
} satisfies DraftAnswers;

/** The pages that cards are from, by their identifiers. */
const pagesOf = async (...ids: string[]) =>
  Object.fromEntries(await Promise.all(ids.map(async (id) => [id, (await getCard(id))?.sourcePageNumber])));

/** Goes on to page 2 of "Arbeitsblatt". */
async function goToZwei(page: Page): Promise<void> {
  await nextPage(page).click();
  await expect(picture(page, "zwei.png")).toBeVisible();
}

test.beforeEach(async () => {
  await enableForEveryTask(sol);
  await answerDrafts(completions);
  await answerDuplicates([]);
});

test("words of a page image become cards", async ({ page }) => {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await createImageCollection({ id: "chips-image-source", name: "Chips Image Source", images: [] });
  await page.goto("/sources/chips-image-source/pages/1");
  await expect(dropZone(page)).toBeVisible();
  await pickImage(page, { fileName: "menschen-a1-1-9.png", data: redAboveBlue.png });
  await expect(picture(page, "menschen-a1-1-9.png")).toBeVisible();

  await dragOnPicture(page);

  await expectAreaAt(page, selectedArea(page, 1));
  await expect(confirmSelection(page)).toContainText("1");
  await expect(cancelSelection(page)).toBeVisible();

  await confirmSelection(page).click();

  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await expect(extractedRegions(page)).toHaveCount(1);
  await expectAreaAt(page, extractedRegions(page));
  const requests = await wordRequests();
  expect(requests.map(({ model }) => model)).toEqual([sol]);
  // For flowing text, which needs examples of its own.
  expect(requests[0].prompt).toMatch(/exactly one new example sentence.*fits the text.*learners at the level A1/);
  expect((await rememberedCalls()).filter(({ task }) => task === "EXTRACTION")).toHaveLength(1);

  await createCards(page, "2 / 2");

  expect(await cardIds("chips-image-source")).toEqual(["horen-hallani", "lied-dal"]);
  for (const id of ["horen-hallani", "lied-dal"]) {
    expect(await getCard(id)).toMatchObject({ sourcePageNumber: 1, readiness: "IN_REVIEW" });
  }

  await closeProgress(page);

  await expect(createButton(page)).toHaveCount(0);
});

test("a possible duplicate is left out in the review", async ({ page }) => {
  await findTranslated({ aber: "de", abfahren: "elindulni" });
  await answerDuplicates([leavePair]);
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });
  await createVocabularyCard({
    sourceId: "arbeitsblatt",
    id: "abfahren-elhagyni",
    word: "abfahren",
    hungarian: "elhagyni",
  });
  await openArbeitsblatt(page);
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 2 Cards");

  await createButton(page).click();
  await expectListed(page, "abfahren-elindulni");
  await skipBox(page, "abfahren-elindulni").click();
  await expect(continueButton(page)).toHaveText("Continue (0 new, 1 skipped)");
  await continueButton(page).click();

  await expect(progressCount(page, "1 / 1")).toBeVisible();
  expect(await cardIds("arbeitsblatt")).toEqual(["aber-de", "abfahren-elhagyni"]);
});

test("cards are from the page of the first area", async ({ page }) => {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await createTwoPageArbeitsblatt(1);
  await openArbeitsblatt(page);
  await goToZwei(page);
  await dragOnPicture(page);
  await expect(selectedArea(page, 1)).toBeVisible();
  await previousPage(page).click();
  await expect(picture(page, "eins.png")).toBeVisible();
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 2 Cards");

  await createCards(page, "2 / 2");

  expect(await pagesOf("horen-hallani", "lied-dal")).toEqual({ "horen-hallani": 2, "lied-dal": 2 });
});

test("each request gives its cards its own page", async ({ page }) => {
  await findTranslated({ hören: "hallani" });
  await createTwoPageArbeitsblatt(1);
  await openArbeitsblatt(page);
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await goToZwei(page);
  await findTranslated({ "das Lied": "dal" });
  await confirmOnPicture(page);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await createCards(page, "2 / 2");

  expect(await pagesOf("horen-hallani", "lied-dal")).toEqual({ "horen-hallani": 1, "lied-dal": 2 });
});
