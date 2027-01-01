// Whether the daily image limit leaves room for the pictures of the words found on a source's pages.
import type { Page } from "@playwright/test";
import { answerDrafts, answerScenes, answerWords, drawPicture, findNoSpeakers, type FoundWord } from "../ai.ts";
import { edges, expectNoSidewaysScrolling, expectReadableTogether } from "../app.ts";
import { createVocabularyCard, progressDialog } from "../cards.ts";
import {
  enableModels,
  getCard,
  rememberedCalls,
  rememberPictures,
  setImageCounts,
  setImageLimits,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { abfahrtExample, confirmAround, createButton, createGoetheA1, openPage9 } from "../page-areas.ts";
import { yellowPicture } from "../pictures.ts";
import { nextPage, pageText, previousPage } from "../source-pages.ts";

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
    await answerScenes(["A full car at noon", "An empty track"], example);
  }
  await drawPicture(flare, yellowPicture);

  await findOnPage9(page);

  await expectRoom(page, 2);

  await createButton(page).click();

  await expect(progressDialog(page).getByText("2 / 2", { exact: true })).toBeVisible();
  const cards = await Promise.all(["abfahren-elindulni", "abfahrt-indulas"].map(getCard));
  const examples = cards.flatMap((card) => (card?.data as { examples: { de: string; images: object[] }[] }).examples);
  expect(examples.map(({ de, images }) => [de, images.length])).toEqual([
    [zwoelfUhr, 2],
    [wannZug, 2],
    [abfahrtExample, 2],
  ]);
  expect((await rememberedCalls()).filter(({ type }) => type === "IMAGE")).toHaveLength(10);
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

  await expect(
    page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem"),
  ).toHaveText("An error occurred.Service unavailable");
  await expectRoom(page, 2);
});
