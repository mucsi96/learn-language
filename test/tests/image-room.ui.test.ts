// Whether the daily image limit leaves room for the pictures of the words found on a source's pages.
import type { Page } from "@playwright/test";
import { answerDrafts, answerScenes, answerWords, drawPicture, findNoSpeakers, type FoundWord } from "../ai.ts";
import { edges, expectNoSidewaysScrolling, expectReadableTogether, goWithinApp } from "../app.ts";
import { closeProgress, createVocabularyCard, failures, progressDialog } from "../cards.ts";
import { createCards } from "../creating-cards.ts";
import {
  createSource,
  enableModels,
  getCard,
  rememberedCalls,
  rememberPictures,
  setImageCounts,
  setImageLimits,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { clearTodaysLogs, setDailyLimit } from "../image-limits.ts";
import {
  abfahrtExample,
  cancelSelection,
  confirmAround,
  createButton,
  createGoetheA1,
  dragAround,
  duplicateButton,
  openPage9,
} from "../page-areas.ts";
import { yellowPicture } from "../pictures.ts";
import { expectPageOf, nextPage, pageText, previousPage } from "../source-pages.ts";

const sunburst = "gpt-image-2.6-sunburst";
const flare = "gpt-image-2.6-flare";

const zwoelfUhr = "Wir fahren um zwölf Uhr ab.";
const wannZug = "Wann fährt der Zug ab?";
const zugAn = "Wann kommt der Zug an?";

/** The words of page 9, with three examples in all. */
const wordsOfPage9 = [
  { word: "abfahren", examples: [zwoelfUhr, wannZug] },
  { word: "die Abfahrt", examples: [abfahrtExample] },
];

const hungarian = {
  aber: "de",
  "Heute nicht, aber morgen.": "Ma nem, de holnap.",
  abfahren: "elindulni",
  [zwoelfUhr]: "Tizenkét órakor indulunk.",
  [wannZug]: "Mikor indul a vonat?",
  "die Abfahrt": "indulás",
  [abfahrtExample]: "Indulás előtt felhívlak.",
  ankommen: "megérkezni",
  [zugAn]: "Mikor érkezik a vonat?",
};

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
const shortage = (page: Page) => page.getByText(/^Daily image limit reached/);

/** Makes each image model draw as many pictures of an example as given, and the others none. */
const drawPerExample = (counts: Record<string, number>) =>
  setImageCounts(Object.entries(counts).map(([model, count]) => ({ model: `${model}-medium`, count })));

/** Opens page 9 of "Goethe A1" and has `words` found in the area from "aber" to `last`. */
async function findOnPage9(page: Page, words: FoundWord[] = wordsOfPage9, last = abfahrtExample): Promise<void> {
  await answerWords(words);
  await openPage9(page);
  await confirmAround(page, "aber", last);
}

/** Checks that cards for `count` words can be created. */
async function expectRoom(page: Page, count: number): Promise<void> {
  await expect(createButton(page)).toHaveText(`Create ${count} Cards`);
  await expect(createButton(page)).toBeEnabled();
  await expect(shortage(page)).toHaveCount(0);
}

/** Checks that cards for `count` words cannot be created and that `reason` is shown with the button. */
async function expectNoRoom(page: Page, count: number, reason: string): Promise<void> {
  await expect(shortage(page)).toHaveText(reason);
  await expect(createButton(page)).toHaveText(`Create ${count} Cards`);
  await expect(createButton(page)).toBeDisabled();
  await expect(createButton(page)).toHaveAccessibleDescription(reason);
}

/**
 * Arranges all that completing the cards for the words of page 9 asks the models for, with a scene for each of the
 * `pictures` that an example gets.
 */
async function answerCompletion(pictures = 2): Promise<void> {
  await findNoSpeakers();
  await answerDrafts({
    wordType: { abfahren: "VERB", "die Abfahrt": "NOUN" },
    gender: { "die Abfahrt": "FEMININE" },
    english: {
      abfahren: "to depart",
      [zwoelfUhr]: "We are departing at twelve o'clock.",
      [wannZug]: "When does the train leave?",
      "die Abfahrt": "departure",
      [abfahrtExample]: "I will call before departure.",
    },
    swissGerman: {
      abfahren: "abfahra",
      [zwoelfUhr]: "Mir fahred am zwöufi ab.",
      [wannZug]: "Wänn fahrt de Zug ab?",
      "die Abfahrt": "Abfahrt",
      [abfahrtExample]: "Vor de Abfahrt lüt ich aa.",
    },
  });
  for (const example of [zwoelfUhr, wannZug, abfahrtExample]) {
    await answerScenes(["A full car at noon", "An empty track"].slice(0, pictures), example);
  }
  await drawPicture(flare, yellowPicture);
}

/** The examples of a stored card, each with how many pictures it has. */
async function pictureCounts(cardId: string): Promise<[string, number][]> {
  const { examples } = (await getCard(cardId))?.data as { examples: { de: string; images?: object[] }[] };
  return examples.map(({ de, images = [] }) => [de, images.length]);
}

/** How many image calls the product remembers. */
const imageCalls = async () => (await rememberedCalls()).filter(({ type }) => type === "IMAGE").length;

test.beforeEach(async () => {
  await enableModels(
    ["EXTRACTION", "TRANSLATION", "CLASSIFICATION", "IMAGE_DESCRIPTION"].map((task) => ({
      model: "gpt-5.6-sol",
      task,
      primary: true,
    })),
  );
  await answerDrafts({ hungarian });
  await createGoetheA1();
});

test("creates cards whose pictures just fit", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 10 });
  await rememberPictures(4);
  await answerCompletion();

  await findOnPage9(page);

  await expectRoom(page, 2);

  await createCards(page, "2 / 2");

  expect([...(await pictureCounts("abfahren-elindulni")), ...(await pictureCounts("abfahrt-indulas"))]).toEqual([
    [zwoelfUhr, 2],
    [wannZug, 2],
    [abfahrtExample, 2],
  ]);
  expect(await imageCalls()).toBe(10);
});

test("one picture too many makes creating unavailable", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 10 });
  await rememberPictures(5);

  await findOnPage9(page);

  await expectNoRoom(page, 2, "Daily image limit reached (5/10 used, 6 needed)");
});

test("adds up the counts of all image models", async ({ page }) => {
  await drawPerExample({ [sunburst]: 1, [flare]: 3 });
  await setImageLimits({ daily: 11 });

  await findOnPage9(page);

  await expectNoRoom(page, 2, "Daily image limit reached (0/11 used, 12 needed)");
});

test("counts the pictures for the new words of all pages", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 5 });
  await createVocabularyCard({ id: "abfahrt-indulas", word: "Abfahrt", hungarian: "indulás" });
  const reason = "Daily image limit reached (0/5 used, 6 needed)";

  await findOnPage9(page);

  await expectRoom(page, 1);

  await nextPage(page).click();
  await answerWords([{ word: "ankommen", examples: [zugAn] }]);
  await confirmAround(page, "ankommen");

  await expectNoRoom(page, 2, reason);

  await previousPage(page).click();

  await expect(pageText(page, "aber")).toBeVisible();
  await expectNoRoom(page, 2, reason);
});

test("without image counts the limit does not matter", async ({ page }) => {
  await setImageLimits({ daily: 2 });
  await rememberPictures(3);

  await findOnPage9(page, [{ word: "aber", examples: ["Heute nicht, aber morgen."] }], "aber");

  await expectRoom(page, 1);
});

test("without examples the limit does not matter", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 2 });
  await rememberPictures(3);

  await findOnPage9(page, [{ word: "aber" }], "aber");

  await expectRoom(page, 1);
});

test("without a daily limit there is always room", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 0 });
  await rememberPictures(50);

  await findOnPage9(page);

  await expectRoom(page, 2);
});

test("the reason is readable on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 10 });
  await rememberPictures(5);
  await findOnPage9(page);
  await expectNoRoom(page, 2, "Daily image limit reached (5/10 used, 6 needed)");

  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

  await expect(createButton(page)).toBeInViewport({ ratio: 1 });
  await expect(shortage(page)).toBeInViewport({ ratio: 1 });
  await expectReadableTogether([shortage(page)]);
  expect((await edges(shortage(page))).bottom).toBeLessThanOrEqual((await edges(createButton(page))).top);
  await expectNoSidewaysScrolling(page);
});

test("cards can be created when the room cannot be checked", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 10 });
  await rememberPictures(5);
  await page.route("**/api/image-limits/today", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await findOnPage9(page);

  await expect(notifications(page)).toHaveText("An error occurred.Service unavailable");
  await expectRoom(page, 2);
});

test("creating cards uses up the limit", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 3 });
  await answerCompletion();
  await findOnPage9(page, [{ word: "abfahren", examples: [zwoelfUhr] }]);
  await expectRoom(page, 1);

  await createCards(page, "1 / 1");
  await closeProgress(page);
  await answerWords([{ word: "die Abfahrt", examples: [abfahrtExample] }]);
  await confirmAround(page, "die Abfahrt");

  await expectNoRoom(page, 1, "Daily image limit reached (2/3 used, 2 needed)");
});

test("the room is checked for a word left after creating cards", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 4 });
  await answerCompletion();
  // A card outside the group keeps "die Abfahrt" from getting one.
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "abfahrt-indulas",
    sourceId: "goethe-a2",
    word: "die Abfahrt",
    hungarian: "indulás",
  });
  await findOnPage9(page, [
    { word: "abfahren", examples: [zwoelfUhr] },
    { word: "die Abfahrt", examples: [abfahrtExample] },
  ]);
  await expectRoom(page, 2);
  await rememberPictures(1);

  await createCards(page, "1 / 2");
  await closeProgress(page);

  await expectNoRoom(page, 1, "Daily image limit reached (3/4 used, 2 needed)");
});

test("finding more words on the same page checks the room again", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 7 });
  await findOnPage9(page, [{ word: "abfahren", examples: [zwoelfUhr] }]);
  await expectRoom(page, 1);
  await rememberPictures(4);

  await answerWords([{ word: "die Abfahrt", examples: [abfahrtExample] }]);
  await confirmAround(page, "die Abfahrt");

  await expectNoRoom(page, 2, "Daily image limit reached (4/7 used, 4 needed)");
});

test("new words after none wait for the check", async ({ page }) => {
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 10 });
  await findOnPage9(page);
  await expectRoom(page, 2);
  await dragAround(page, "der Absender");
  await cancelSelection(page).click();
  await expect(createButton(page)).toHaveCount(0);
  await rememberPictures(5);
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route("**/api/image-limits/today", async (route) => {
    await released;
    // Still signed in.
    await route.fallback();
  });

  await confirmAround(page, "aber", abfahrtExample);

  await expect(createButton(page)).toHaveText("Create 2 Cards");
  await expect(createButton(page)).toBeDisabled();

  release();

  await expectNoRoom(page, 2, "Daily image limit reached (5/10 used, 6 needed)");
});

for (const { way, path, makeRoom } of [
  {
    way: "raising the limit",
    path: "/settings/image-models",
    makeRoom: (page: Page) => setDailyLimit(page, 11),
  },
  { way: "clearing the log", path: "/model-usage", makeRoom: clearTodaysLogs },
]) {
  test(`${way} makes room`, async ({ page }) => {
    await drawPerExample({ [flare]: 2 });
    await setImageLimits({ daily: 10 });
    await rememberPictures(5);
    await findOnPage9(page);
    await expectNoRoom(page, 2, "Daily image limit reached (5/10 used, 6 needed)");

    await goWithinApp(page, path);
    await makeRoom(page);

    await goWithinApp(page, "/sources/goethe-a1/pages/9");

    await expectPageOf(page, "Goethe A1");
    await expectRoom(page, 2);
  });
}

test("removing a possible duplicate makes room", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "DUPLICATE_DETECTION", primary: true }]);
  await drawPerExample({ [flare]: 2 });
  await setImageLimits({ daily: 3 });
  await createVocabularyCard({
    id: "abfahren-tavozni",
    word: "abfahren",
    hungarian: "távozni",
    sourcePageNumber: 9,
  });
  await findOnPage9(page, [
    { word: "abfahren", examples: [zwoelfUhr] },
    { word: "die Abfahrt", examples: [abfahrtExample] },
  ]);
  await expectNoRoom(page, 2, "Daily image limit reached (0/3 used, 4 needed)");

  await duplicateButton(page, "abfahren").click();
  await page.getByRole("button", { name: "Remove", exact: true }).click();

  await expectRoom(page, 1);
});

test("creates the cards when the limit is reached after the check", async ({ page }) => {
  await drawPerExample({ [flare]: 1 });
  await setImageLimits({ daily: 2 });
  await answerCompletion(1);
  await findOnPage9(page, [{ word: "abfahren", examples: [zwoelfUhr, wannZug] }]);
  await expectRoom(page, 1);

  await rememberPictures(1);
  await returnToTab(page);
  await createCards(page, "1 / 1");

  await expect(failures(page)).toHaveCount(0);
  await expect(progressDialog(page).getByText("Some cards could not be created")).toHaveCount(0);
  await expect(notifications(page).filter({ hasText: "An error occurred." })).toHaveCount(0);
  expect((await getCard("abfahren-elindulni"))?.readiness).toBe("IN_REVIEW");
  const counts = (await pictureCounts("abfahren-elindulni")).map(([, count]) => count);
  expect(counts.toSorted()).toEqual([0, 1]);
  expect(await imageCalls()).toBe(2);
});

/**
 * Tells the page that its tab is shown again, as the browser would, and checks that the room is not checked for it. The
 * source's cards are read again then, so a check would have been sent with them.
 */
async function returnToTab(page: Page): Promise<void> {
  const checks: string[] = [];
  page.on("request", (request) => {
    if (request.url().endsWith("/api/image-limits/today")) checks.push(request.url());
  });
  const cardsRead = page.waitForResponse("**/api/source-page/cards?*");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange", { bubbles: true })));
  await cardsRead;
  expect(checks).toEqual([]);
}
