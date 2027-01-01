// The dialog "Potential Duplicates", in which the learner skips new cards before any is created.
import { answerDuplicates, translationRequests } from "../ai.ts";
import { expectNoSidewaysScrolling, expectNoSidewaysScrollingIn } from "../app.ts";
import { closeProgress, createVocabularyCard, mark, progressDialog } from "../cards.ts";
import { closeButton, progressCount } from "../creating-cards.ts";
import { cardIds, createPdfSource } from "../db.ts";
import {
  cancelButton,
  continueButton,
  createGoetheA1WithElhagyni,
  duplicateCalls,
  duplicatesDialog,
  enableForCreating,
  enableForDuplicates,
  expectListed,
  findAndCreate,
  leavePair,
  skipBox,
  skipBoxes,
  sol,
} from "../duplicates.ts";
import { expect, test } from "../fixtures.ts";
import {
  confirmAround,
  createButton,
  expectMarked,
  extractedRegions,
  findTranslated,
  openPage,
  openPage9,
} from "../page-areas.ts";
import { pdfSaying } from "../pdf-making.ts";
import { expectPageOf } from "../source-pages.ts";

/** The 20 words "Worta" to "Wortt". */
const manyWords = Array.from("abcdefghijklmnopqrst", (letter) => `Wort${letter}`);

test.beforeEach(async () => {
  await enableForCreating(sol);
  await enableForDuplicates(sol);
});

test("stays open until it is answered", async ({ page }) => {
  await createGoetheA1WithElhagyni();
  await answerDuplicates([leavePair]);

  await findAndCreate(page);

  await expectListed(page, "abfahren-elindulni");
  await expect(duplicatesDialog(page).getByText("abfahren-elhagyni", { exact: true })).toBeVisible();

  await page.keyboard.press("Escape");
  await page.mouse.click(5, 5);

  await expect(duplicatesDialog(page)).toBeVisible();
  await expect(progressDialog(page)).toHaveCount(0);
  expect(await cardIds("goethe-a1")).toEqual(["abfahren-elhagyni"]);
});

test("lists each new card with its matches", async ({ page }) => {
  await createGoetheA1WithElhagyni();
  await createVocabularyCard({ id: "abreise-indulas", word: "Abreise", hungarian: "indulás" });
  await answerDuplicates([
    leavePair,
    { newWord: "abfahren-elindulni", card: "abreise-indulas", reason: "Both are about departing." },
    { newWord: "abfahrt-indulas", card: "abreise-indulas", reason: "Both mean departure." },
  ]);

  await findAndCreate(page);

  await expect(duplicatesDialog(page)).toHaveAccessibleDescription(
    "AI flagged 2 new card(s) as potential duplicates of existing cards. Review each match and choose which new cards to skip.",
  );
  await expectListed(page, "abfahren-elindulni", "abfahrt-indulas");
  for (const [cardId, matches] of [
    [
      "abfahren-elindulni",
      [/^abfahren-elhagyni\s*Both mean to leave\.$/, /^abreise-indulas\s*Both are about departing\.$/],
    ],
    ["abfahrt-indulas", [/^abreise-indulas\s*Both mean departure\.$/]],
  ] as const) {
    await expect(
      duplicatesDialog(page)
        .getByRole("list", { name: `Existing cards like ${cardId}`, exact: true })
        .getByRole("listitem"),
    ).toHaveText([...matches]);
    await expect(skipBox(page, cardId)).not.toBeChecked();
  }
  await expect(continueButton(page)).toHaveText("Continue (2 new, 0 skipped)");

  await skipBox(page, "abfahren-elindulni").click();

  await expect(continueButton(page)).toHaveText("Continue (1 new, 1 skipped)");

  await skipBox(page, "abfahren-elindulni").click();

  await expect(continueButton(page)).toHaveText("Continue (2 new, 0 skipped)");
});

test("many duplicates fit a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: pdfSaying(manyWords) });
  for (const word of manyWords) {
    await createVocabularyCard({ id: `${word.toLowerCase()}-kifejezes`, word, hungarian: "kifejezés" });
  }
  await findTranslated(Object.fromEntries(manyWords.map((word) => [word, "szó"])));
  await answerDuplicates(
    manyWords.map((word) => ({
      newWord: `${word.toLowerCase()}-szo`,
      card: `${word.toLowerCase()}-kifejezes`,
      reason: "Both mean a word.",
    })),
  );
  await openPage(page, "/sources/goethe-a1/pages/1", "Goethe A1");
  await confirmAround(page, "Worta", "Wortt");
  await expect(createButton(page)).toHaveText("Create 20 Cards");

  await createButton(page).click();

  await expect(skipBoxes(page)).toHaveCount(20);
  await expect(skipBox(page, "wortt-szo")).not.toBeInViewport();

  await duplicatesDialog(page).getByText("Both mean a word.", { exact: true }).last().scrollIntoViewIfNeeded();

  await expect(skipBox(page, "wortt-szo")).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScrolling(page);
  await expectNoSidewaysScrollingIn(duplicatesDialog(page));
  await expect(cancelButton(page)).toBeInViewport({ ratio: 1 });
  await expect(continueButton(page)).toBeInViewport({ ratio: 1 });
  await expect(continueButton(page)).toHaveText("Continue (20 new, 0 skipped)");
});

test("a skipped word gets no card", async ({ page }) => {
  await createGoetheA1WithElhagyni();
  await answerDuplicates([leavePair]);
  await findAndCreate(page);

  await skipBox(page, "abfahren-elindulni").click();
  await expect(continueButton(page)).toHaveText("Continue (0 new, 1 skipped)");
  await continueButton(page).click();

  await expect(progressCount(page, "2 / 2")).toBeVisible();
  await expect(progressDialog(page).getByRole("list", { name: "Cards", exact: true }).getByRole("button")).toHaveCount(2);
  await expect(mark(page, "aber")).toBeVisible();
  await expect(mark(page, "die Abfahrt")).toBeVisible();
  await expect(closeButton(page)).toBeVisible();
  expect((await cardIds("goethe-a1")).toSorted()).toEqual(["aber-de", "abfahren-elhagyni", "abfahrt-indulas"]);
  // Only when it was found.
  const translated = (await translationRequests()).filter(({ texts }) => texts.includes("abfahren"));
  expect(translated.map(({ language }) => language)).toEqual(["hungarian"]);

  await closeProgress(page);

  await expectMarked(page, { linked: ["aber", "die Abfahrt"], others: [] });
  await expect(createButton(page)).toHaveCount(0);
});

test("creates all cards when none is skipped", async ({ page }) => {
  await createGoetheA1WithElhagyni();
  await answerDuplicates([leavePair]);
  await findAndCreate(page);

  await expect(continueButton(page)).toHaveText("Continue (1 new, 0 skipped)");
  await continueButton(page).click();

  await expect(progressCount(page, "3 / 3")).toBeVisible();
  expect((await cardIds("goethe-a1")).toSorted()).toEqual([
    "aber-de",
    "abfahren-elhagyni",
    "abfahren-elindulni",
    "abfahrt-indulas",
  ]);
});

test("creates nothing when every word is skipped", async ({ page }) => {
  await createGoetheA1WithElhagyni();
  await findTranslated({ abfahren: "elindulni" });
  await answerDuplicates([leavePair]);
  await openPage9(page);
  await confirmAround(page, "abfahren");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await createButton(page).click();

  await skipBox(page, "abfahren-elindulni").click();
  await expect(continueButton(page)).toHaveText("Continue (0 new, 1 skipped)");
  await continueButton(page).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(1);
  expect(await cardIds("goethe-a1")).toEqual(["abfahren-elhagyni"]);

  await page.reload();

  await expectPageOf(page, "Goethe A1");
  await expect(extractedRegions(page)).toHaveCount(0);
});

test("cancelling creates nothing", async ({ page }) => {
  await createGoetheA1WithElhagyni();
  await answerDuplicates([leavePair]);
  await findAndCreate(page);

  await skipBox(page, "abfahren-elindulni").click();
  await cancelButton(page).click();

  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expectMarked(page, { linked: [], others: ["aber", "die Abfahrt"], duplicates: ["abfahren"] });
  await expect(createButton(page)).toHaveText("Create 3 Cards");
  await expect(createButton(page)).toBeEnabled();
  await expect(createButton(page)).toBeFocused();
  expect(await cardIds("goethe-a1")).toEqual(["abfahren-elhagyni"]);

  await createButton(page).click();

  await expectListed(page, "abfahren-elindulni");
  await expect(skipBox(page, "abfahren-elindulni")).not.toBeChecked();
  expect(await duplicateCalls()).toEqual([sol, sol]);

  await cancelButton(page).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();

  await expectPageOf(page, "Goethe A1");
  await expect(extractedRegions(page)).toHaveCount(0);
});
