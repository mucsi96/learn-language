// The chips of the new words found in flowing text, and what the learner can do with them.
import type { Page } from "@playwright/test";
import { answerDrafts, answerDuplicates, findWords } from "../ai.ts";
import {
  edges,
  expectNoSidewaysScrolling,
  expectReadableTogether,
  goWithinApp,
  holdBack,
  tableColumns,
} from "../app.ts";
import { notifications } from "../audio-making.ts";
import { closeProgress, createVocabularyCard } from "../cards.ts";
import { createCards } from "../creating-cards.ts";
import {
  cardIds,
  createImageCollection,
  createKnownWords,
  createPdfSource,
  enableForEveryTask,
  knownWords,
} from "../db.ts";
import {
  addToKnownWords,
  chips,
  chooseFor,
  extractedItems,
  findOnLesebuch,
  menuEntries,
  openLesebuch,
} from "../extracted-items.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelSelection,
  confirmAround,
  confirmSelection,
  createButton,
  dragAround,
  duplicateButton,
  extractedRegions,
  findTranslated,
  highlighted,
  loadingRegions,
  noCard,
  openPage,
  openPage9,
} from "../page-areas.ts";
import { confirmOnPicture, openArbeitsblatt } from "../page-image-areas.ts";
import { createArbeitsblatt, createTwoPageArbeitsblatt, dropZone, picture, pickImage } from "../page-images.ts";
import { pdfSaying, textbook } from "../pdf-making.ts";
import { redPicture } from "../pictures.ts";
import {
  expectPageOf,
  goToPage,
  goToPagesOf,
  nextPage,
  pageContent,
  pageText,
  previousPage,
} from "../source-pages.ts";

/** What models answer about the words of `findOnLesebuch` when their cards are completed. */
const answerCompletions = async () => {
  await answerDrafts({
    wordType: { hören: "VERB", "das Lied": "NOUN" },
    gender: { "das Lied": "NEUTER" },
    english: { hören: "to hear", "das Lied": "song" },
    swissGerman: { hören: "lose", "das Lied": "Lied" },
  });
  await answerDuplicates([]);
};

/** Adds an image collection without images, picks one for its page 1 and has "hören" and "das Lied" found on it. */
async function findOnPickedImage(page: Page, id: string, name: string): Promise<void> {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await createImageCollection({ id, name, images: [] });
  await page.goto(`/sources/${id}/pages/1`);
  await pickImage(page, { fileName: "menschen-a1-1-9.png", data: redPicture.png });

  await expect(picture(page, "menschen-a1-1-9.png")).toBeVisible();
  await expect(pageContent(page)).toBeVisible();
  await expect(extractedItems(page)).toHaveCount(0);

  await confirmOnPicture(page);

  await expect(chips(page)).toHaveText(["hören", "das Lied"]);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
}

/** Has "hören" found at the end of page 1 of "Lesebuch", where `regions` areas are confirmed then, and waits for it. */
async function findHoerenAtTheEnd(page: Page, regions: number): Promise<void> {
  await findTranslated({ hören: "hallani" });
  await confirmAround(page, "Seite 1");
  await expect(extractedRegions(page)).toHaveCount(regions);
  await expect(loadingRegions(page)).toHaveCount(0);
}

test.beforeEach(() => enableForEveryTask("gpt-5.6-sol"));

test("words found on a page image appear as chips", async ({ page }) => {
  await findOnPickedImage(page, "chips-image-source", "Chips Image Source");
});

test("only new words have a chip", async ({ page }) => {
  await createKnownWords([{ word: "und" }]);
  // Without an arranged answer, the model refuses to translate "heißen".
  await findTranslated({ hören: "hallani", "das Lied": "dal", abfahren: "elindulni" });
  await findWords("hören", "und", "das Lied", "heißen", "abfahren");
  await openLesebuch(page, "hören");
  for (const card of [
    { id: "horen-hallani", word: "hören", hungarian: "hallani" },
    { id: "abfahren-tavozni", word: "abfahren", hungarian: "távozni" },
  ]) {
    await createVocabularyCard({ sourceId: "lesebuch", ...card });
  }

  await confirmAround(page, "hören");

  await expect(chips(page)).toHaveText(["das Lied", "abfahren"]);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
});

for (const formatType of ["WORD_LIST_WITH_EXAMPLES", "WORD_LIST_WITH_FORMS_AND_EXAMPLES"]) {
  test(`word lists have no chips: ${formatType}`, async ({ page }) => {
    await findTranslated({ aber: "de" });
    await createPdfSource({ id: "goethe-a1", name: "Goethe A1", pdf: textbook(29), formatType });
    await openPage9(page);

    await confirmAround(page, "aber");

    await expect(pageText(page, "aber")).toHaveAccessibleDescription(noCard);
    await expect(createButton(page)).toHaveText("Create 1 Cards");
    await expect(extractedItems(page)).toHaveCount(0);
  });
}

test("chips stay while another area is selected", async ({ page }) => {
  await findOnLesebuch(page);

  await dragAround(page, "Seite 1");

  await expect(confirmSelection(page)).toBeVisible();
  await expect(chips(page)).toHaveText(["hören", "das Lied"]);
  await expect(createButton(page)).toHaveCount(0);

  await cancelSelection(page).click();

  await expect(extractedItems(page)).toHaveCount(0);
});

test("created words lose their chips", async ({ page }) => {
  await answerCompletions();
  await findOnLesebuch(page);

  await createCards(page, "2 / 2");
  await closeProgress(page);

  expect(await cardIds("lesebuch")).toEqual(["horen-hallani", "lied-dal"]);
  await expect(pageContent(page)).toBeVisible();
  await expect(extractedItems(page)).toHaveCount(0);
});

test("lists the words of all pages in the order found", async ({ page }) => {
  await openLesebuch(page, "ankommen", "hören", "Ende");
  await goToPage(page, "2");
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await confirmAround(page, "hören");
  await expect(chips(page)).toHaveText(["hören", "das Lied"]);

  await previousPage(page).click();
  await findTranslated({ "das Lied": "dal", ankommen: "megérkezni", hören: "hallani" });
  await confirmAround(page, "ankommen");

  await expect(chips(page)).toHaveText(["hören", "das Lied", "ankommen"]);

  await goToPage(page, "3");

  await expect(pageText(page, "Seite 3")).toBeVisible();
  await expect(chips(page)).toHaveText(["hören", "das Lied", "ankommen"]);
  await expect(createButton(page)).toHaveText("Create 3 Cards");
});

test("lists the words of all page images, also on an empty page", async ({ page }) => {
  await createTwoPageArbeitsblatt(1);
  await openArbeitsblatt(page);
  await findTranslated({ hören: "hallani" });
  await confirmOnPicture(page);
  await expect(chips(page)).toHaveText(["hören"]);

  await nextPage(page).click();
  await expect(picture(page, "zwei.png")).toBeVisible();
  await findTranslated({ "das Lied": "dal" });
  await confirmOnPicture(page);

  await expect(chips(page)).toHaveText(["hören", "das Lied"]);

  await nextPage(page).click();

  await expect(dropZone(page)).toBeVisible();
  await expect(chips(page)).toHaveText(["hören", "das Lied"]);
});

test("another source has its own chips", async ({ page }) => {
  await createArbeitsblatt({ fileName: "eins.png", data: redPicture.png });
  await findOnLesebuch(page);

  await goToPagesOf(page, "Arbeitsblatt");

  await expect(picture(page, "eins.png")).toBeVisible();
  await expect(extractedItems(page)).toHaveCount(0);
});

test("many chips scroll in their own part on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // 60 words from "Wortab" to "Wortga", numbered with the letters a to j: a card's identifier has no digits, so
  // "Wort01" and "Wort02" would be the same word.
  const endings = Array.from({ length: 60 }, (_, index) =>
    String(index + 1)
      .padStart(2, "0")
      .replace(/\d/g, (digit) => "abcdefghij"[Number(digit)]),
  );
  await findTranslated(Object.fromEntries(endings.map((ending) => [`Wort${ending}`, `szó${ending}`])));
  await openLesebuch(page, "Wortab");

  await confirmAround(page, "Wortab");

  await expect(chips(page)).toHaveText(endings.map((ending) => `Wort${ending}`));
  await expect(extractedItems(page)).toBeInViewport({ ratio: 1 });
  const { top, bottom } = await edges(extractedItems(page));
  expect(bottom - top).toBeLessThanOrEqual(422);
  await expectNoSidewaysScrolling(page);
  await expect(createButton(page)).toHaveText("Create 60 Cards");
  await expect(createButton(page)).toBeInViewport({ ratio: 1 });
  await expectReadableTogether([createButton(page)]);
  await expect(chips(page).last()).not.toBeInViewport();

  await extractedItems(page).hover();
  await page.mouse.wheel(0, 5000);

  await expect(chips(page).last()).toHaveText("Wortga");
  await expect(chips(page).last()).toBeInViewport({ ratio: 1 });
  await expectReadableTogether([chips(page).last()]);

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect
    .poll(async () => (await edges(extractedItems(page))).top - (await edges(pageContent(page))).bottom)
    .toBeGreaterThan(0);
  await expect(extractedItems(page)).toBeInViewport({ ratio: 1 });
});

test("Escape closes the menu and changes nothing", async ({ page }) => {
  await findOnLesebuch(page);

  await chips(page).first().click();

  await expect(menuEntries(page)).toHaveText(["Add to known words", "Ignore once"]);

  await page.keyboard.press("Escape");

  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(chips(page)).toHaveText(["hören", "das Lied"]);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  expect(await knownWords()).toEqual([]);
});

test("ignores a word with the keyboard", async ({ page }) => {
  await findOnLesebuch(page);

  await chips(page).first().focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem").first()).toBeFocused();
  // From the first entry up to the last one.
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("menuitem", { name: "Ignore once", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(chips(page)).toHaveText(["das Lied"]);

  // The keyboard goes on from there and not from the top of the app.
  await page.keyboard.press("Tab");
  await expect(createButton(page)).toBeFocused();
  await page.keyboard.press("Tab");

  await expect(chips(page)).toBeFocused();
});

test("adds a word to the known words", async ({ page }) => {
  await findOnPickedImage(page, "known-words-source", "Known Words Source");

  await chooseFor(page, "hören", addToKnownWords);

  await expect(chips(page)).toHaveText(["das Lied"]);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  expect(await knownWords()).toEqual([{ word: "hören", hungarianTranslation: null }]);
});

test("adds a noun with its article", async ({ page }) => {
  await findTranslated({ hören: "hallani", "das Lied": "dal" });
  await createPdfSource({
    id: "lesebuch",
    name: "Lesebuch",
    formatType: "FLOWING_TEXT",
    pdf: pdfSaying(["hören", "das Lied"]),
  });
  await openPage(page, "/sources/lesebuch/pages/1", "Lesebuch");
  await confirmAround(page, "hören", "das Lied");
  await expect(highlighted(page, noCard)).toHaveText(["hören", "das Lied"]);

  await chooseFor(page, "das Lied", addToKnownWords);

  await expect(highlighted(page)).toHaveText(["hören"]);
  await expect(pageText(page, "hören")).toHaveAccessibleDescription(noCard);

  await goWithinApp(page, "/settings/known-words");

  await expect(page.getByRole("heading", { name: "Known Words (1)", exact: true })).toBeVisible();
  await expect
    .poll(() => tableColumns(page.getByRole("table"), ["German", "Hungarian"]))
    .toEqual([{ German: "das lied", Hungarian: "-" }]);
});

test("adds an expression with a comma as a whole", async ({ page }) => {
  await findTranslated({ "nicht nur, sondern auch": "nem csak, hanem is" });
  await openLesebuch(page, "nicht nur, sondern auch");
  await confirmAround(page, "nicht nur, sondern auch");

  await chooseFor(page, "nicht nur, sondern auch", addToKnownWords);

  await expect(extractedItems(page)).toHaveCount(0);
  expect(await knownWords()).toEqual([{ word: "nicht nur, sondern auch", hungarianTranslation: null }]);
});

test("a word that is known by then keeps its translation", async ({ page }) => {
  await findOnLesebuch(page);
  await createKnownWords([{ word: "hören", hungarianTranslation: "hall" }]);

  await chooseFor(page, "hören", addToKnownWords);

  await expect(chips(page)).toHaveText(["das Lied"]);
  await expect(page.getByText("An error occurred.")).toHaveCount(0);
  expect(await knownWords()).toEqual([{ word: "hören", hungarianTranslation: "hall" }]);
});

test("an added word is left out after a reload", async ({ page }) => {
  await findOnLesebuch(page);
  await chooseFor(page, "hören", addToKnownWords);
  await expect(chips(page)).toHaveText(["das Lied"]);

  await page.reload();
  await expectPageOf(page, "Lesebuch");
  await confirmAround(page, "hören");

  await expect(chips(page)).toHaveText(["das Lied"]);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("a word that could not be added can be tried again", async ({ page }) => {
  await page.clock.install();
  await findOnLesebuch(page);
  await page.route(
    "**/api/known-words/word",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );

  await chooseFor(page, "hören", addToKnownWords);

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(chips(page)).toHaveText(["hören", "das Lied"]);
  await expect(createButton(page)).toHaveText("Create 2 Cards");
  expect(await knownWords()).toEqual([]);

  // The notification, which may lie over the chips, goes away by itself.
  await page.clock.runFor(5000);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
  await chooseFor(page, "hören", addToKnownWords);

  await expect(chips(page)).toHaveText(["das Lied"]);
  expect(await knownWords()).toEqual([{ word: "hören", hungarianTranslation: null }]);
});

test("after adding a word the keyboard goes on from where the learner is", async ({ page }) => {
  await findOnLesebuch(page);

  await chips(page).first().focus();
  await page.keyboard.press("Enter");
  await expect(menuEntries(page).first()).toBeFocused();
  await page.keyboard.press("Enter");

  await expect(chips(page)).toHaveText(["das Lied"]);
  await page.keyboard.press("Tab");
  await expect(createButton(page)).toBeFocused();

  // The learner selects another area and moves on to its buttons while the next word is being saved.
  await dragAround(page, "Seite 1");
  const answer = await holdBack(page, "**/api/known-words/word");
  await chooseFor(page, "das Lied", addToKnownWords);
  await cancelSelection(page).focus();
  answer();

  await expect(extractedItems(page)).toHaveCount(0);
  await expect(cancelSelection(page)).toBeFocused();
  expect(await knownWords()).toEqual([
    { word: "das lied", hungarianTranslation: null },
    { word: "hören", hungarianTranslation: null },
  ]);
});

test("ignores a word once", async ({ page }) => {
  await findOnPickedImage(page, "ignore-word-source", "Ignore Word Source");

  await chooseFor(page, "hören", "Ignore once");

  await expect(chips(page)).toHaveText(["das Lied"]);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  expect(await knownWords()).toEqual([]);
});

test("an ignored word gets no card", async ({ page }) => {
  await answerCompletions();
  await findOnLesebuch(page);

  await chooseFor(page, "hören", "Ignore once");
  await expect(createButton(page)).toHaveText("Create 1 Cards");
  await createCards(page, "1 / 1");

  expect(await cardIds("lesebuch")).toEqual(["lied-dal"]);
});

test("ignoring the only word leaves nothing to create", async ({ page }) => {
  await findTranslated({ hören: "hallani" });
  await openLesebuch(page, "hören");
  await confirmAround(page, "hören");

  await chooseFor(page, "hören", "Ignore once");

  await expect(extractedItems(page)).toHaveCount(0);
  await expect(createButton(page)).toHaveCount(0);
  await expect(extractedRegions(page)).toHaveCount(1);
});

test("an ignored word comes back after a reload", async ({ page }) => {
  await findOnLesebuch(page);
  await chooseFor(page, "hören", "Ignore once");

  await findHoerenAtTheEnd(page, 2);

  await expect(chips(page)).toHaveText(["das Lied"]);

  await page.reload();
  await expectPageOf(page, "Lesebuch");
  await findHoerenAtTheEnd(page, 1);

  await expect(chips(page)).toHaveText(["hören"]);
});

test("ignores one of two meanings", async ({ page }) => {
  await findTranslated({ "die Bank": "pad" });
  await openLesebuch(page, "die Bank");
  await confirmAround(page, "die Bank");
  await expect(chips(page)).toHaveText(["die Bank"]);
  await findTranslated({ "die Bank": "bank" });
  await confirmAround(page, "Seite 1");
  await expect(chips(page)).toHaveText(["die Bank", "die Bank"]);

  await chooseFor(page, "die Bank", "Ignore once");

  await expect(chips(page)).toHaveText(["die Bank"]);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
});

test("a possible duplicate removed on the page loses its chip", async ({ page }) => {
  await findTranslated({ abfahren: "elindulni", "das Lied": "dal" });
  await openLesebuch(page, "abfahren");
  await createVocabularyCard({
    sourceId: "lesebuch",
    id: "abfahren-tavozni",
    word: "abfahren",
    hungarian: "távozni",
  });
  await confirmAround(page, "abfahren");
  await expect(chips(page)).toHaveText(["abfahren", "das Lied"]);

  await duplicateButton(page, "abfahren").click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();

  await expect(chips(page)).toHaveText(["das Lied"]);
});
