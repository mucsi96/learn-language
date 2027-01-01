// Words found on a page whose Hungarian translation failed.
import type { Page } from "@playwright/test";
import { acceptWork, findWords, refuseWork } from "../ai.ts";
import { themeColor } from "../app.ts";
import { createVocabularyCard } from "../cards.ts";
import { createPdfSource, enableModels, rememberedCalls, setImageCounts } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  abfahrtExample,
  confirmAround,
  createButton,
  createGoetheA1,
  existingCard,
  expectMarked,
  extractedRegions,
  failedTranslation,
  findTranslated,
  findWordsOfPage9,
  loadingRegions,
  openPage,
  openPage9,
} from "../page-areas.ts";
import { pdfSaying } from "../pdf-making.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { pageContent, pageText, viewAllCards } from "../source-pages.ts";

const sol = "gpt-5.6-sol";
const gemini = "gemini-3.1-pro-preview";
const invalidInput = openAiRefusal(400, "invalid_request_error", null, "Invalid input");
const abfahrenCard = { id: "abfahren-elindulni", word: "abfahren", hungarian: "elindulni" };

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** Makes `model` the only enabled and primary one of these tasks. */
const enableFor = (model: string, ...tasks: string[]) =>
  enableModels(tasks.map((task) => ({ model, task, primary: true })));

/** Checks that "aber", found in two confirmed areas, is a single word that a card can be made for. */
async function expectAberIsNew(page: Page): Promise<void> {
  await expect(extractedRegions(page)).toHaveCount(2);
  await expect(loadingRegions(page)).toHaveCount(0);
  await expectMarked(page, { linked: [], others: ["aber"] });
  await expect(pageContent(page).getByRole("button", { name: "aber", exact: true })).toHaveCount(0);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
}

test("marks every word when none is translated", async ({ page }) => {
  await enableFor(gemini, "EXTRACTION", "CLASSIFICATION");
  await enableFor(sol, "TRANSLATION");
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 1 },
    { model: "gpt-image-2.6-flare-medium", count: 3 },
  ]);
  await createGoetheA1();
  await refuseWork(sol, invalidInput);

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: [], others: [], failed: ["aber", "abfahren", "die Abfahrt"] });
  await expect(createButton(page)).toHaveCount(0);
});

test("marks the word that is not translated", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION");
  await createGoetheA1();
  await createVocabularyCard(abfahrenCard);
  await refuseWork("aber", invalidInput);

  await findWordsOfPage9(page);

  await expectMarked(page, { linked: ["abfahren"], others: ["die Abfahrt"], failed: ["aber"] });
  const looks = { aber: "--destructive-soft", abfahren: "--success-soft", "die Abfahrt": "--warn-soft" };
  for (const [word, color] of Object.entries(looks)) {
    await expect(pageText(page, word)).toHaveCSS("fill", await themeColor(page, color));
  }
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(notifications(page)).toHaveCount(0);
});

test("marks the words without a model for Translation", async ({ page }) => {
  await enableFor(sol, "EXTRACTION");
  await createGoetheA1();
  await findWords("aber", "abfahren", "die Abfahrt");
  await openPage9(page);

  await confirmAround(page, "aber", abfahrtExample);

  await expectMarked(page, { linked: [], others: [], failed: ["aber", "abfahren", "die Abfahrt"] });
  await expect(notifications(page)).toHaveCount(0);
  expect(await rememberedCalls()).toEqual([{ model: sol, type: "CHAT", task: "EXTRACTION" }]);
});

test("a piece says when one of its words is not translated", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION");
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying("fahren") });
  await createVocabularyCard(abfahrenCard);
  await findTranslated({ fahren: "menni", abfahren: "elindulni" });
  await refuseWork("fahren", invalidInput);
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  const piece = pageContent(page).getByRole("button", { name: "fahren", exact: true });
  const list = page.getByRole("dialog", { name: "Words for fahren", exact: true });
  const words = list.getByRole("listitem");
  const links = list.getByRole("link");

  await confirmAround(page, "fahren");

  await expect(piece).toHaveAccessibleDescription(failedTranslation);
  const failedColor = await themeColor(page, "--destructive-soft");
  await expect(pageText(page, "fahren")).toHaveCSS("fill", failedColor);

  await piece.click();

  await expect(words).toHaveText(["fahren", "abfahren"]);
  await expect(words.first()).toHaveAccessibleDescription(failedTranslation);
  await expect(words.first()).toHaveCSS("color", failedColor);
  await expect(links).toHaveText(["abfahren"]);
  await expect(links).toHaveAccessibleDescription(existingCard);
});

test("a second try translates the word", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION");
  await createGoetheA1();
  await findTranslated({ aber: "de" });
  await refuseWork("aber", invalidInput);
  await openPage9(page);
  await confirmAround(page, "aber");
  await expectMarked(page, { linked: [], others: [], failed: ["aber"] });
  await expect(createButton(page)).toHaveCount(0);

  await acceptWork("aber");
  await confirmAround(page, "aber");

  await expectAberIsNew(page);
});

test("a later failure does not take the translation away", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION");
  await createGoetheA1();
  await findTranslated({ aber: "de" });
  await openPage9(page);
  await confirmAround(page, "aber");
  await expectMarked(page, { linked: [], others: ["aber"] });

  await refuseWork("aber", invalidInput);
  await confirmAround(page, "aber");

  await expectAberIsNew(page);
});

test("coming back does not try again", async ({ page }) => {
  await enableFor(sol, "EXTRACTION", "TRANSLATION");
  await createGoetheA1();
  await findTranslated({ aber: "de" });
  await refuseWork("aber", invalidInput);
  await openPage9(page);
  await confirmAround(page, "aber");
  await expectMarked(page, { linked: [], others: [], failed: ["aber"] });

  await viewAllCards(page).click();
  await expect(page.getByRole("heading", { level: 1, name: "Cards", exact: true })).toBeVisible();
  await acceptWork("aber");
  await page.goBack();

  await expectMarked(page, { linked: [], others: [], failed: ["aber"] });
  expect(await rememberedCalls()).toEqual([{ model: sol, type: "CHAT", task: "EXTRACTION" }]);
});
