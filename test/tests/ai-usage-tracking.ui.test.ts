import type { Locator, Page } from "@playwright/test";
import {
  answerDrafts,
  answerScenes,
  answerSpeech,
  answerText,
  drawPicture,
  findNoSpeakers,
  makePictures,
  refuseSpeech,
  useTokens,
} from "../ai.ts";
import {
  chooseOption,
  edges,
  expectNoSidewaysScrolling,
  expectWithinScreenWidth,
  sortDirections,
  tableColumns,
  tableData,
  textLines,
  themeColor,
  timeZoneWhereItIs,
} from "../app.ts";
import { listen } from "../audio.ts";
import { createGrammarCard, createVocabularyCard } from "../cards.ts";
import {
  createApiToken,
  createSource,
  createVoices,
  enableModels,
  rememberCalls,
  rememberedCalls,
  rememberedUsage,
  setImageCounts,
} from "../db.ts";
import { lookUp } from "../ebook-dictionary.ts";
import { expect, test } from "../fixtures.ts";
import { redPicture } from "../pictures.ts";
import { restart } from "../pod.ts";
import { geminiModel, kore, testVoiceDe } from "../voices.ts";

const address = "/model-usage";
const headers = ["Time", "Type", "Model", "Operation", "Usage", "Diff", "Per $1", "Seconds", "Rating"];

const mainHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Model Usage Logs", exact: true });
const usageTable = (page: Page) => page.getByRole("table", { name: "Usage Logs", exact: true });
/** Every column of the log but "Time", which depends on when the test runs, and "Rating", which has no text. */
const callsShown = (page: Page) => tableColumns(usageTable(page), headers.slice(1, -1));

/** The text of each row in the column `header`, from top to bottom. */
const column = async (page: Page, header: string) =>
  (await tableColumns(usageTable(page), [header])).map((call) => call[header]);
const headerCell = (page: Page, header: string) =>
  usageTable(page).getByRole("columnheader", { name: header, exact: true });
const sortButton = (page: Page, header: string) =>
  headerCell(page, header).getByRole("button", { name: header, exact: true });

const tab = (page: Page, name: string) => page.getByRole("tab", { name, exact: true });
const summaryTable = (page: Page, task: string) => page.getByRole("table", { name: `${task} summary`, exact: true });
const noSummary = (page: Page) => page.getByRole("heading", { name: "No model data yet", exact: true });
const notification = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

const filterSelect = (page: Page, name: string) => page.getByRole("combobox", { name, exact: true });
const dateFilter = (page: Page) => filterSelect(page, "Filter by date");
const typeFilter = (page: Page) => filterSelect(page, "Filter by type");
const operationFilter = (page: Page) => filterSelect(page, "Filter by operation");

const clearButton = (page: Page) => page.getByRole("button", { name: "Clear logs", exact: true });

/** The rows of the calls by `model`, whether marked "primary" or not. */
const callRow = (page: Page, model: string) =>
  usageTable(page)
    .getByRole("row")
    .filter({
      has: page
        .getByRole("cell", { name: model, exact: true })
        .or(page.getByRole("cell", { name: `${model} primary`, exact: true })),
    });
const expandButton = (scope: Page | Locator) => scope.getByRole("button", { name: "Expand", exact: true });
const responseHeading = (page: Page) => page.getByRole("heading", { name: "Response", exact: true });
/** The place below a call that shows its response under the heading. */
const response = (page: Page) => usageTable(page).getByRole("cell").filter({ has: responseHeading(page) });
const comparisonHeading = (page: Page) => page.getByRole("heading", { name: "Diff vs Primary", exact: true });
/** The place below a call that compares its response with the primary answer. */
const comparison = (page: Page) => usageTable(page).getByRole("cell").filter({ has: comparisonHeading(page) });

const copyButton = (page: Page) => page.getByRole("button", { name: "Copy to clipboard", exact: true });
const clipboardText = (page: Page) => page.evaluate(() => navigator.clipboard.readText());

const starButton = (scope: Page | Locator, stars: number) =>
  scope.getByRole("button", { name: `Rate ${stars} stars`, exact: true });
/** Every star offered to rate a call. */
const starButtons = (scope: Page | Locator) => scope.getByRole("button", { name: /^Rate \d stars$/ });

/**
 * What the log shows about comparing its calls, from top to bottom: the model,
 * whether it is marked "primary", and the texts under "Diff".
 */
const comparisons = async (page: Page) =>
  (await tableColumns(usageTable(page), ["Model", "Diff"])).map(({ Model, Diff }) => {
    const [model, ...marks] = Model.split(/\s+/);
    return { model, marks, diff: Diff.split(/\s+/).filter(Boolean) };
  });

/** `comparisons` in the order of the models' names: models asked at the same time may answer in any order. */
const comparisonsByModel = async (page: Page) =>
  (await comparisons(page)).sort((one, other) => one.model.localeCompare(other.model));

/**
 * Checks that the row of a call shows it rated with `rating` stars, or not rated
 * for `null`: the stars up to the rating are filled, and assistive technology
 * learns the rating from their group and the pressed star.
 */
async function expectRating(row: Locator, rating: number | null) {
  const name = rating === null ? "Not rated" : `Rating: ${rating} of 5 stars`;
  const stars = row.getByRole("group", { name, exact: true }).getByRole("button");
  await expect(stars).toHaveCount(5);
  const shown = await stars.evaluateAll((buttons) =>
    buttons.map((button) => ({
      name: button.getAttribute("aria-label"),
      filled: getComputedStyle(button.querySelector("svg")!).fill !== "none",
      pressed: button.getAttribute("aria-pressed"),
    })),
  );
  expect(shown).toEqual(
    [1, 2, 3, 4, 5].map((star) => ({
      name: `Rate ${star} stars`,
      filled: star <= (rating ?? 0),
      pressed: String(star === rating),
    })),
  );
}

/** Opens the profile menu and chooses `entry`. */
async function chooseInProfileMenu(page: Page, entry: string) {
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: entry, exact: true }).click();
}

/** The moment that many times 24 hours ago. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

/** Completes the only draft of the source on its Cards page. */
async function completeDraft(page: Page, sourceId: string) {
  await page.goto(`/sources/${sourceId}/cards?readiness=draft`);
  await page.getByRole("checkbox", { name: "Select all 1 cards", exact: true }).click();
  await page.getByRole("button", { name: "Complete draft cards", exact: true }).click();
  await expect(notification(page)).toContainText("1 card(s) completed");
}

/** Checks that the log shows its headers, in their order, and no rows. */
async function expectNoCalls(page: Page) {
  await expect(usageTable(page).getByRole("columnheader")).toHaveText(headers);
  await expect(usageTable(page).getByRole("cell")).toHaveCount(0);
}

// Calls made moments ago are then always of the learner's today.
test.use({ timezoneId: timeZoneWhereItIs(12).timezoneId });

test("opening the Model Usage page by its address shows its title, heading and tabs", async ({ page }) => {
  await page.goto(address);

  await expect(page).toHaveTitle("Model Usage | Learn language");
  await expect(mainHeading(page)).toBeVisible();
  await expect(
    page.getByText("Track AI model usage and costs across chat, image, and audio services.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("tab")).toHaveText(["Usage Logs", "Model Summary"]);
  await expect(tab(page, "Usage Logs")).toHaveAttribute("aria-selected", "true");
  await expect(tab(page, "Model Summary")).toHaveAttribute("aria-selected", "false");

  await page.reload();

  await expect(mainHeading(page)).toBeVisible();
});

test("the profile menu leads to the Model Usage page", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();

  const entries = page.getByRole("menu").getByRole("menuitem");
  await expect(entries).toHaveText(["Sources", "Review cards", "Settings", "Model usage"]);
  const settingsEntry = entries.filter({ hasText: "Settings" });
  const usageEntry = page.getByRole("menu").getByRole("menuitem", { name: "Model usage", exact: true });
  await expect(usageEntry).toHaveAttribute("href", address);
  // Retried, as the entries still move while the menu opens.
  await expect
    .poll(async () => (await edges(usageEntry)).top - (await edges(settingsEntry)).bottom)
    .toBeGreaterThanOrEqual(0);

  await usageEntry.click();

  await expect(mainHeading(page)).toBeVisible();
  await expect(page).toHaveURL(address);
  await expect(page).toHaveTitle("Model Usage | Learn language");
  await expect(
    page.getByText("Track AI model usage and costs across chat, image, and audio services.", { exact: true }),
  ).toBeVisible();
});

test("remembered calls survive a restart", async ({ page }) => {
  await rememberCalls([
    {
      model: "gpt-5.6-sol",
      task: "TRANSLATION",
      inputTokens: 150,
      outputTokens: 50,
      costUsd: 0.0025,
      processingTimeMs: 1200,
      response: "Hund",
    },
  ]);
  await restart("server");

  await page.goto(address);

  await expect
    .poll(() => callsShown(page))
    .toEqual([
      {
        Type: "CHAT",
        Model: "gpt-5.6-sol",
        Operation: "Translation",
        Usage: "150 / 50 tokens",
        Diff: "",
        "Per $1": "400",
        Seconds: "1.2",
      },
    ]);
});

test("requests and ratings survive a restart", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "Hund", rating: 5 },
    { model: "grok-4.6", task: "TRANSLATION", request: "dog", response: "Köter", rating: 2 },
  ]);
  await restart("server");

  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "grok-4.6", marks: [], diff: ["+1", "-1"] },
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
    ]);
  await expectRating(callRow(page, "gpt-5.6-sol"), 5);
  await expectRating(callRow(page, "grok-4.6"), 2);
});

test("shows and remembers the cost of a picture", async ({ page }) => {
  const imageModels = ["gpt-image-2.5-flare", "gpt-image-2.5-sunburst", "gpt-image-2.6-flare", "gpt-image-2.6-sunburst"];
  const scenes = [
    "A woman asks a conductor beside a waiting train",
    "A man with a suitcase looks up at a station clock",
    "Two friends run along a platform",
    "A child waves from the window of a train",
  ];
  await setImageCounts(imageModels.map((model) => ({ model: `${model}-medium`, count: 1 })));
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(scenes);
  for (const model of imageModels) await drawPicture(model, redPicture);
  await useTokens({ picture: { textInput: 20, imageInput: 0, output: 439 } });

  await makePictures("Wann fährt der Zug ab?");

  await expect.poll(rememberedUsage).toEqual([
    {
      model: "gpt-5.6-sol",
      type: "CHAT",
      task: "IMAGE_DESCRIPTION",
      imageCount: null,
      inputTokens: 150,
      outputTokens: 50,
      inputCharacters: null,
      costUsd: 0.00225,
      response: JSON.stringify({ scenes }, null, 2),
    },
    ...imageModels.map((model) => ({
      model: `${model}-medium`,
      type: "IMAGE",
      task: "IMAGE_GENERATION",
      imageCount: 1,
      inputTokens: 20,
      outputTokens: 439,
      inputCharacters: null,
      costUsd: 0.01327,
      response: null,
    })),
  ]);

  await page.goto(address);
  await chooseOption(page, typeFilter(page), "IMAGE");
  await sortButton(page, "Model").click();

  await expect
    .poll(() => callsShown(page))
    .toEqual(
      imageModels.map((model) => ({
        Type: "IMAGE",
        Model: `${model}-medium`,
        Operation: "Image Generation",
        Usage: "1 image(s)",
        Diff: "",
        "Per $1": "75",
        Seconds: expect.stringMatching(/^\d/),
      })),
    );
});

/**
 * Has pictures made for "Wann fährt der Zug ab?" on the Edit Card page of
 * abfahren-elindulni, one by each of `imageModels`, with "gpt-5.6-sol"
 * describing the scenes.
 */
async function addExampleImage(page: Page, imageModels: string[]): Promise<void> {
  await setImageCounts(imageModels.map((model) => ({ model: `${model}-medium`, count: 1 })));
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    examples: [{ german: "Wann fährt der Zug ab?", chosen: true }],
  });
  await page.goto("/sources/goethe-a1/cards/abfahren-elindulni");
  await page.getByRole("button", { name: "Add example image", exact: true }).click();
}

for (const version of ["2.6", "2.5"]) {
  test(`logs the calls that make pictures with version ${version}`, async ({ page }) => {
    const flare = `gpt-image-${version}-flare`;
    const sunburst = `gpt-image-${version}-sunburst`;
    const scenes = ["A woman asks a conductor beside a waiting train", "A man checks his watch on an empty platform"];
    await answerScenes(scenes);
    await drawPicture(flare, redPicture);
    await drawPicture(sunburst, redPicture);

    await addExampleImage(page, [sunburst, flare]);
    await expect(page.getByRole("img", { name: "Wann fährt der Zug ab?", exact: true })).toHaveCount(2);
    await page.goto(address);
    await sortButton(page, "Model").click();

    await expect
      .poll(() => tableColumns(usageTable(page), ["Type", "Model", "Operation"]))
      .toEqual([
        { Type: "CHAT", Model: "gpt-5.6-sol", Operation: "Image Description" },
        { Type: "IMAGE", Model: `${flare}-medium`, Operation: "Image Generation" },
        { Type: "IMAGE", Model: `${sunburst}-medium`, Operation: "Image Generation" },
      ]);
    expect((await column(page, "Usage")).slice(1)).toEqual(["1 image(s)", "1 image(s)"]);

    await expandButton(callRow(page, "gpt-5.6-sol")).click();

    for (const scene of scenes) await expect(response(page)).toContainText(scene);
  });
}

test("logs an unreadable answer with an empty response", async ({ page }) => {
  await answerText("Sorry, I cannot help with that.");
  await drawPicture("gpt-image-2.6-flare", redPicture);

  await addExampleImage(page, ["gpt-image-2.6-flare"]);

  await expect(notification(page)).toHaveText(/^An error occurred\./);
  expect(await rememberedUsage()).toEqual([
    expect.objectContaining({ model: "gpt-5.6-sol", type: "CHAT", task: "IMAGE_DESCRIPTION", response: "" }),
  ]);
});

test("does not log a refused image call", async ({ page }) => {
  await answerScenes(["A woman asks a conductor beside a waiting train"]);
  // No picture is arranged, so the image provider refuses to make it.

  await addExampleImage(page, ["gpt-image-2.6-flare"]);

  await expect(notification(page)).toHaveText(/^An error occurred\.\s*Image generation failed$/);
  expect(await rememberedCalls()).toEqual([{ model: "gpt-5.6-sol", type: "CHAT", task: "IMAGE_DESCRIPTION" }]);
});

test("logs each text of a voice preview", async ({ page }) => {
  await createVoices([{ voiceId: kore.id, model: geminiModel.name }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "haus-haz",
    word: "Haus",
    examples: [{ german: "Das Haus ist groß.", chosen: true }],
  });
  await answerSpeech();
  const { heard } = await listen(page);
  await page.goto("/settings/voices");

  await page.getByRole("button", { name: "Preview voice", exact: true }).click();
  await expect.poll(heard).toMatchObject([
    { text: "Haus", state: "ended" },
    { text: "Das Haus ist groß.", state: "ended" },
  ]);
  await page.goto(address);

  const call = { Type: "AUDIO", Model: "gemini-3.1-flash-tts-preview", Operation: "Audio Generation" };
  // Both texts are read at the same time, so either may be logged first.
  await expect
    .poll(async () =>
      (await tableColumns(usageTable(page), ["Type", "Model", "Operation", "Usage"])).sort((one, other) =>
        other.Usage.localeCompare(one.Usage),
      ),
    )
    .toEqual([
      { ...call, Usage: "4 chars" },
      { ...call, Usage: "18 chars" },
    ]);
  const costs = (await rememberedUsage()).map(({ inputCharacters, costUsd }) => ({ inputCharacters, costUsd }));
  expect(costs).toHaveLength(2);
  expect(costs).toEqual(
    expect.arrayContaining([
      { inputCharacters: 4, costUsd: 0.00008 },
      { inputCharacters: 18, costUsd: 0.00036 },
    ]),
  );
});

test("does not log a refused audio call", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v4" }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "haus-haz", word: "Haus" });
  await answerSpeech();
  await refuseSpeech(["Haus"]);
  await page.goto("/settings/voices");

  await page.getByRole("button", { name: "Preview voice", exact: true }).click();

  await expect(notification(page)).toHaveText(/^An error occurred\.\s*Audio generation failed$/);
  expect(await rememberedCalls()).toEqual([]);
});

test("calls of models and tasks no longer offered stay", async ({ page }) => {
  await rememberCalls([{ model: "gpt-5-nano", task: "SOURCE_CONTENT_EXTRACTION" }]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(usageTable(page), ["Model", "Operation"]))
    .toEqual([{ Model: "gpt-5-nano", Operation: "Source Content Extraction (retired)" }]);
});

test("lists chat calls, newest first", async ({ page }) => {
  await rememberCalls([
    {
      model: "gpt-5.6-sol",
      task: "TRANSLATION",
      inputTokens: 150,
      outputTokens: 50,
      costUsd: 0.0025,
      processingTimeMs: 1200,
      response: '{"translation": "test1"}',
    },
    {
      model: "gemini-3.1-pro-preview",
      task: "CLASSIFICATION",
      inputTokens: 100,
      outputTokens: 25,
      costUsd: 0.0012,
      processingTimeMs: 800,
      response: '{"classification": "test"}',
    },
  ]);

  await page.goto(address);

  await expect
    .poll(() => callsShown(page))
    .toEqual([
      {
        Type: "CHAT",
        Model: "gemini-3.1-pro-preview",
        Operation: "Classification",
        Usage: "100 / 25 tokens",
        Diff: "",
        "Per $1": "833",
        Seconds: "0.8",
      },
      {
        Type: "CHAT",
        Model: "gpt-5.6-sol",
        Operation: "Translation",
        Usage: "150 / 50 tokens",
        Diff: "",
        "Per $1": "400",
        Seconds: "1.2",
      },
    ]);
});

test("the log without calls shows only its headers", async ({ page }) => {
  await page.goto(address);

  await expectNoCalls(page);
});

test("lists an image call", async ({ page }) => {
  await rememberCalls([
    {
      model: "ideogram-4",
      type: "IMAGE",
      task: "IMAGE_GENERATION",
      imageCount: 1,
      costUsd: 0.04,
      processingTimeMs: 5000,
    },
  ]);

  await page.goto(address);

  await expect
    .poll(() => callsShown(page))
    .toEqual([
      {
        Type: "IMAGE",
        Model: "ideogram-4",
        Operation: "Image Generation",
        Usage: "1 image(s)",
        Diff: "",
        "Per $1": "25",
        Seconds: "5",
      },
    ]);
});

test("lists an audio call", async ({ page }) => {
  await rememberCalls([
    {
      model: "eleven_v3",
      type: "AUDIO",
      task: "AUDIO_GENERATION",
      inputCharacters: 250,
      costUsd: 0.005,
      processingTimeMs: 3000,
    },
  ]);

  await page.goto(address);

  await expect
    .poll(() => callsShown(page))
    .toEqual([
      {
        Type: "AUDIO",
        Model: "eleven_v3",
        Operation: "Audio Generation",
        Usage: "250 chars",
        Diff: "",
        "Per $1": "200",
        Seconds: "3",
      },
    ]);
});

test("shows 0 for amounts and costs that are not known", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol" },
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION" },
    { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(usageTable(page), ["Model", "Usage", "Per $1", "Seconds"]))
    .toEqual([
      { Model: "eleven_v3", Usage: "0 chars", "Per $1": "0", Seconds: "-" },
      { Model: "ideogram-4", Usage: "0 image(s)", "Per $1": "0", Seconds: "-" },
      { Model: "gpt-5.6-sol", Usage: "0 / 0 tokens", "Per $1": "0", Seconds: "-" },
    ]);
});

test.describe("in Europe/Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("shows the time of a call in the learner's time zone", async ({ page }) => {
    await page.clock.setFixedTime("2026-03-05T15:00:00+01:00");
    await rememberCalls([{ model: "gpt-5.6-sol", createdAt: new Date("2026-03-05T13:30:00Z") }]);

    await page.goto(address);

    await expect.poll(() => tableColumns(usageTable(page), ["Time"])).toEqual([{ Time: "3/5/26, 2:30 PM" }]);
  });

  test("offers the last 30 days", async ({ page }) => {
    await page.clock.setFixedTime("2026-03-07T12:00:00+01:00");
    await page.goto(address);

    await dateFilter(page).click();

    const choices = page.getByRole("option");
    await expect(choices).toHaveCount(31);
    const labels = await choices.allInnerTexts();
    expect(labels.slice(0, 5)).toEqual(["All dates", "Today", "Yesterday", "Mar 5", "Mar 4"]);
    expect(labels.at(-1)).toBe("Feb 6");
  });

  test("a day begins at the learner's midnight", async ({ page }) => {
    await page.clock.setFixedTime("2026-03-05T10:00:00+01:00");
    await rememberCalls([
      { model: "grok-4.6", createdAt: new Date("2026-03-04T23:59:00+01:00") },
      { model: "gpt-5.6-sol", createdAt: new Date("2026-03-05T00:00:00+01:00") },
    ]);

    await page.goto(address);

    await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);

    await chooseOption(page, dateFilter(page), "Yesterday");

    await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6"]);
  });

  test("clears the learner's day", async ({ page }) => {
    await page.clock.setFixedTime("2026-03-05T10:00:00+01:00");
    await rememberCalls([
      { model: "grok-4.6", createdAt: new Date("2026-03-04T23:59:00+01:00") },
      { model: "gpt-5.6-sol", createdAt: new Date("2026-03-05T00:00:00+01:00") },
    ]);
    await page.goto(address);
    await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);

    await clearButton(page).click();

    await expectNoCalls(page);
    expect(await rememberedCalls()).toEqual([{ model: "grok-4.6", type: "CHAT", task: "TRANSLATION" }]);
  });

  test("today becomes the new day when the learner comes back after midnight", async ({ page }) => {
    await page.clock.setFixedTime("2026-03-04T23:59:30+01:00");
    await rememberCalls([
      { model: "grok-4.6", createdAt: new Date("2026-03-04T23:59:00+01:00") },
      { model: "gpt-5.6-sol", createdAt: new Date("2026-03-05T00:00:00+01:00") },
    ]);
    await page.goto(address);
    await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6"]);

    await page.clock.setFixedTime("2026-03-05T00:01:00+01:00");
    // What the browser tells the page when its window is in front again.
    await page.evaluate(() => window.dispatchEvent(new Event("focus")));

    await expect(dateFilter(page)).toHaveText("Today");
    await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);
  });
});

test("rounds the calls per dollar down", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.5", costUsd: 0.03, processingTimeMs: 1234 },
    { model: "gpt-6-sol", costUsd: 0.007, processingTimeMs: 10_000 },
    { model: "gpt-6-astra", costUsd: 1.5, processingTimeMs: 62_500 },
    { model: "grok-4.3", costUsd: 0, processingTimeMs: 50 },
  ]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(usageTable(page), ["Model", "Per $1", "Seconds"]))
    .toEqual([
      { Model: "grok-4.3", "Per $1": "0", Seconds: "0.05" },
      { Model: "gpt-6-astra", "Per $1": "0", Seconds: "62.5" },
      { Model: "gpt-6-sol", "Per $1": "142", Seconds: "10" },
      { Model: "gpt-5.5", "Per $1": "33", Seconds: "1.234" },
    ]);
});

test("lists every call of a day with many calls", async ({ page }) => {
  await rememberCalls(
    Array.from({ length: 250 }, (_, index) => ({ model: "gpt-5.6-sol", inputTokens: index + 1, outputTokens: 10 })),
  );

  await page.goto(address);

  await expect
    .poll(async () => (await tableData(usageTable(page))).map((call) => call.Usage))
    .toEqual(Array.from({ length: 250 }, (_, index) => `${250 - index} / 10 tokens`));
  const oldest = usageTable(page).getByRole("cell", { name: "1 / 10 tokens", exact: true });
  await expect(oldest).not.toBeInViewport();
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 100_000);
  await expect(oldest).toBeInViewport();
});

test("shows a loading indicator while the calls and the summary load", async ({ page }) => {
  await rememberCalls([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  let finishLoading = () => {};
  const loading = new Promise<void>((resolve) => (finishLoading = resolve));
  await page.route("**/api/model-usage-logs**", async (route) => {
    await loading;
    await route.fallback();
  });

  await page.goto(address);

  await expect(page.getByRole("status", { name: "Loading usage logs", exact: true })).toBeVisible();
  await expect(page.getByRole("row")).toHaveCount(0);

  await tab(page, "Model Summary").click();

  await expect(page.getByRole("status", { name: "Loading model summary", exact: true })).toBeVisible();
  await expect(noSummary(page)).toHaveCount(0);

  finishLoading();

  await expect
    .poll(() => tableColumns(summaryTable(page, "Translation"), ["Model"]))
    .toEqual([{ Model: "gpt-5.6-sol" }]);
  await expect(page.getByRole("status", { name: "Loading model summary", exact: true })).toHaveCount(0);
});

test("reports that loading the calls failed", async ({ page }) => {
  await page.route(/\/api\/model-usage-logs(\?|$)/, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(address);

  await expect(notification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expectNoCalls(page);
});

test("sorts by seconds in three steps", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", processingTimeMs: 1200 },
    { model: "grok-4.6", processingTimeMs: 10_000 },
    { model: "gpt-5.5", processingTimeMs: 800 },
  ]);
  await page.goto(address);
  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.5", "grok-4.6", "gpt-5.6-sol"]);
  expect(await sortDirections(usageTable(page))).toEqual({});

  await sortButton(page, "Seconds").click();

  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.5", "gpt-5.6-sol", "grok-4.6"]);
  expect(await sortDirections(usageTable(page))).toEqual({ Seconds: "ascending" });

  await sortButton(page, "Seconds").click();

  await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6", "gpt-5.6-sol", "gpt-5.5"]);
  expect(await sortDirections(usageTable(page))).toEqual({ Seconds: "descending" });

  await sortButton(page, "Seconds").click();

  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.5", "grok-4.6", "gpt-5.6-sol"]);
  expect(await sortDirections(usageTable(page))).toEqual({});
});

test("sorts by time, type, model and operation only", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION" },
    { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION" },
  ]);
  await page.goto(address);
  await expect.poll(() => column(page, "Model")).toEqual(["eleven_v3", "ideogram-4", "gpt-5.6-sol"]);

  await sortButton(page, "Time").click();

  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol", "ideogram-4", "eleven_v3"]);

  await sortButton(page, "Type").click();

  await expect.poll(() => column(page, "Model")).toEqual(["eleven_v3", "gpt-5.6-sol", "ideogram-4"]);
  expect(await sortDirections(usageTable(page))).toEqual({ Type: "ascending" });

  await sortButton(page, "Model").click();

  // The rows stay in place, so the header tells when the new sorting is shown.
  await expect.poll(() => sortDirections(usageTable(page))).toEqual({ Model: "ascending" });
  expect(await column(page, "Model")).toEqual(["eleven_v3", "gpt-5.6-sol", "ideogram-4"]);

  await sortButton(page, "Operation").focus();
  await page.keyboard.press("Enter");

  await expect.poll(() => column(page, "Model")).toEqual(["eleven_v3", "ideogram-4", "gpt-5.6-sol"]);

  for (const header of ["Usage", "Diff", "Per $1", "Rating"]) {
    await headerCell(page, header).click();

    await expect(headerCell(page, header).getByRole("button")).toHaveCount(0);
    expect(await sortDirections(usageTable(page))).toEqual({ Operation: "ascending" });
    expect(await column(page, "Model")).toEqual(["eleven_v3", "ideogram-4", "gpt-5.6-sol"]);
  }
});

test("calls with equal values stay newest first", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "CLASSIFICATION" },
    { model: "gpt-5.6-sol", task: "EXPLANATION" },
  ]);
  await page.goto(address);

  // The rows stay in place, so the header tells when the sorting is shown.
  for (const direction of ["ascending", "descending"]) {
    await sortButton(page, "Model").click();

    await expect.poll(() => sortDirections(usageTable(page))).toEqual({ Model: direction });
    expect(await column(page, "Operation")).toEqual(["Explanation", "Classification", "Translation"]);
  }
});

test("a reload ends the sorting", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", processingTimeMs: 1200 },
    { model: "grok-4.6", processingTimeMs: 10_000 },
  ]);
  await page.goto(address);

  await sortButton(page, "Seconds").click();

  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol", "grok-4.6"]);
  expect(await sortDirections(usageTable(page))).toEqual({ Seconds: "ascending" });

  await page.reload();

  await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6", "gpt-5.6-sol"]);
  expect(await sortDirections(usageTable(page))).toEqual({});
});

test("the filters narrow the log down together", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "CLASSIFICATION" },
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION" },
    { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => column(page, "Operation"))
    .toEqual(["Audio Generation", "Image Generation", "Classification", "Translation"]);

  await chooseOption(page, typeFilter(page), "CHAT");

  await expect.poll(() => column(page, "Operation")).toEqual(["Classification", "Translation"]);

  await chooseOption(page, operationFilter(page), "Translation");

  await expect.poll(() => column(page, "Operation")).toEqual(["Translation"]);

  await chooseOption(page, typeFilter(page), "IMAGE");

  await expectNoCalls(page);

  await chooseOption(page, operationFilter(page), "All operations");

  await expect.poll(() => column(page, "Model")).toEqual(["ideogram-4"]);
});

test("offers every type and operation", async ({ page }) => {
  await page.goto(address);

  await expect(typeFilter(page)).toHaveText("All types");
  await expect(operationFilter(page)).toHaveText("All operations");

  await typeFilter(page).click();

  await expect(page.getByRole("option")).toHaveText(["All types", "CHAT", "IMAGE", "AUDIO"]);

  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
  await operationFilter(page).click();

  await expect(page.getByRole("option")).toHaveText([
    "All operations",
    "Translation",
    "Extraction",
    "Classification",
    "Duplicate Detection",
    "Image Generation",
    "Image Description",
    "Audio Generation",
    "Explanation",
    "Answer Check",
    "Transcription",
    "Lesson Description",
    "Card Generation",
    "Source Content Extraction (retired)",
  ]);
});

test("the log starts with today's calls", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.5", createdAt: daysAgo(40) },
    { model: "grok-4.6", createdAt: daysAgo(1) },
    { model: "gpt-5.6-sol" },
  ]);

  await page.goto(address);

  await expect(dateFilter(page)).toHaveText("Today");
  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);

  await chooseOption(page, dateFilter(page), "Yesterday");

  await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6"]);

  await chooseOption(page, dateFilter(page), "All dates");

  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol", "grok-4.6", "gpt-5.5"]);
});

test("the filters stay until the app is loaded anew", async ({ page }) => {
  await page.goto(address);
  await chooseOption(page, dateFilter(page), "Yesterday");
  await chooseOption(page, typeFilter(page), "CHAT");
  await chooseOption(page, operationFilter(page), "Translation");

  await chooseInProfileMenu(page, "Sources");
  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
  await chooseInProfileMenu(page, "Model usage");

  await expect(mainHeading(page)).toBeVisible();
  await expect(dateFilter(page)).toHaveText("Yesterday");
  await expect(typeFilter(page)).toHaveText("CHAT");
  await expect(operationFilter(page)).toHaveText("Translation");

  await page.reload();

  await expect(dateFilter(page)).toHaveText("Today");
  await expect(typeFilter(page)).toHaveText("All types");
  await expect(operationFilter(page)).toHaveText("All operations");
});

test("clicking a chat call shows and hides its response", async ({ page }) => {
  await rememberCalls([
    {
      model: "gpt-5.6-sol",
      task: "TRANSLATION",
      inputTokens: 100,
      outputTokens: 50,
      costUsd: 0.002,
      processingTimeMs: 1000,
      response: '{"translation": "dog"}',
    },
  ]);
  const row = callRow(page, "gpt-5.6-sol");
  const text = page.getByText('{"translation": "dog"}', { exact: true });

  await page.goto(address);

  await expect(expandButton(row)).toHaveAttribute("aria-expanded", "false");
  await expect(text).toHaveCount(0);

  await row.click();

  await expect(responseHeading(page)).toBeVisible();
  await expect(text).toBeVisible();
  await expect(expandButton(row)).toHaveAttribute("aria-expanded", "true");

  await row.click();

  await expect(text).toHaveCount(0);
  await expect(responseHeading(page)).toHaveCount(0);

  await expandButton(row).click();

  await expect(text).toBeVisible();

  await expandButton(row).click();

  await expect(text).toHaveCount(0);
});

test("shows one response at a time", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", response: "Hund" },
    { model: "grok-4.6", task: "TRANSLATION", response: "Katze\nKater" },
  ]);
  await page.goto(address);

  await callRow(page, "gpt-5.6-sol").click();

  await expect.poll(() => textLines(response(page))).toEqual(["Response", "Hund"]);

  await expandButton(callRow(page, "grok-4.6")).focus();
  await page.keyboard.press("Enter");

  await expect(page.getByText("Hund", { exact: true })).toHaveCount(0);
  await expect(response(page)).toHaveCount(1);
  expect(await textLines(response(page))).toEqual(["Response", "Katze", "Kater"]);

  await chooseOption(page, typeFilter(page), "IMAGE");

  await expectNoCalls(page);
  await expect(responseHeading(page)).toHaveCount(0);

  await chooseOption(page, typeFilter(page), "All types");

  // The change of filter closed the response, so it does not come back with its call.
  await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6", "gpt-5.6-sol"]);
  await expect(responseHeading(page)).toHaveCount(0);
});

test("calls without a response cannot be opened", async ({ page }) => {
  await rememberCalls([
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION" },
    { model: "eleven_v3", type: "AUDIO", task: "AUDIO_GENERATION" },
    { model: "gpt-5.5", response: "" },
  ]);
  await page.goto(address);
  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.5", "eleven_v3", "ideogram-4"]);
  await expect(expandButton(page)).toHaveCount(0);

  for (const model of ["ideogram-4", "eleven_v3", "gpt-5.5"]) {
    await callRow(page, model).click();

    await expect(responseHeading(page)).toHaveCount(0);
  }
});

test("rates a chat call", async ({ page }) => {
  await rememberCalls([
    {
      model: "gpt-5.6-sol",
      task: "TRANSLATION",
      inputTokens: 100,
      outputTokens: 50,
      costUsd: 0.002,
      processingTimeMs: 1000,
      response: '{"translation": "test"}',
    },
  ]);
  const row = callRow(page, "gpt-5.6-sol");
  await page.goto(address);
  await expect(starButtons(page)).toHaveCount(5);
  await expectRating(row, null);
  // The summary is read before rating, so it has to follow.
  await tab(page, "Model Summary").click();
  await expect(summaryTable(page, "Translation")).toBeVisible();
  await tab(page, "Usage Logs").click();

  await starButton(row, 4).click();

  await expectRating(row, 4);
  await expect(page.getByText('{"translation": "test"}', { exact: true })).toHaveCount(0);

  await tab(page, "Model Summary").click();

  await expect
    .poll(() => tableData(summaryTable(page, "Translation")))
    .toEqual([
      { Model: "gpt-5.6-sol", "Total Calls": "1", "Rated Calls": "1", "Avg Rating": "4.00", "Total Cost": "$0.0020" },
    ]);
});

test("changes a rating with the keyboard", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", response: "Hund", rating: 4 },
    { model: "grok-4.6", task: "TRANSLATION", response: "Katze" },
  ]);
  await page.goto(address);
  await expectRating(callRow(page, "gpt-5.6-sol"), 4);

  await starButton(callRow(page, "gpt-5.6-sol"), 2).focus();
  await page.keyboard.press("Enter");

  await expectRating(callRow(page, "gpt-5.6-sol"), 2);
  await expectRating(callRow(page, "grok-4.6"), null);
  expect(await column(page, "Model")).toEqual(["grok-4.6", "gpt-5.6-sol"]);
  await expect(starButton(callRow(page, "gpt-5.6-sol"), 2)).toBeFocused();
  await expect(responseHeading(page)).toHaveCount(0);

  await page.reload();

  await expectRating(callRow(page, "gpt-5.6-sol"), 2);
});

test("rating a call leaves its response open", async ({ page }) => {
  await rememberCalls([{ model: "gpt-5.6-sol", response: "Hund" }]);
  const row = callRow(page, "gpt-5.6-sol");
  await page.goto(address);
  await row.click();
  await expect(responseHeading(page)).toBeVisible();

  await starButton(row, 3).click();

  await expectRating(row, 3);
  await expect(responseHeading(page)).toBeVisible();
});

test("rates a call with an empty response", async ({ page }) => {
  await rememberCalls([{ model: "gpt-5.5", task: "TRANSLATION", response: "" }]);
  await page.goto(address);

  await starButton(page, 1).click();

  await expectRating(callRow(page, "gpt-5.5"), 1);
});

test("clicking the same star clears the rating", async ({ page }) => {
  await rememberCalls([
    {
      model: "gpt-5.6-sol",
      task: "TRANSLATION",
      inputTokens: 100,
      outputTokens: 50,
      costUsd: 0.002,
      processingTimeMs: 1000,
      response: '{"translation": "test"}',
      rating: 4,
    },
  ]);
  const row = callRow(page, "gpt-5.6-sol");
  await page.goto(address);
  await expectRating(row, 4);

  await starButton(row, 4).click();

  await expectRating(row, null);

  await tab(page, "Model Summary").click();

  await expect
    .poll(() => tableData(summaryTable(page, "Translation")))
    .toEqual([
      { Model: "gpt-5.6-sol", "Total Calls": "1", "Rated Calls": "0", "Avg Rating": "-", "Total Cost": "$0.0020" },
    ]);
});

test("offers no stars for an image call", async ({ page }) => {
  await rememberCalls([
    {
      model: "ideogram-4",
      type: "IMAGE",
      task: "IMAGE_GENERATION",
      imageCount: 1,
      costUsd: 0.04,
      processingTimeMs: 5000,
    },
  ]);

  await page.goto(address);

  await expect.poll(() => column(page, "Model")).toEqual(["ideogram-4"]);
  await expect(starButtons(page)).toHaveCount(0);
});

test("offers no stars for an audio call", async ({ page }) => {
  await rememberCalls([
    {
      model: "eleven_v3",
      type: "AUDIO",
      task: "AUDIO_GENERATION",
      inputCharacters: 250,
      costUsd: 0.005,
      processingTimeMs: 3000,
    },
  ]);

  await page.goto(address);

  await expect.poll(() => column(page, "Model")).toEqual(["eleven_v3"]);
  await expect(starButtons(page)).toHaveCount(0);
});

test("rates identical answers to the same request together", async ({ page }) => {
  const call = {
    model: "gpt-5.6-sol",
    task: "TRANSLATION",
    request: "hello",
    inputTokens: 100,
    outputTokens: 50,
    costUsd: 0.002,
    processingTimeMs: 1000,
  };
  await rememberCalls([
    { ...call, response: '{"translation": "hello"}' },
    { ...call, response: '{"translation": "hello"}' },
    { ...call, response: '{"translation": "different"}' },
  ]);
  const rows = callRow(page, "gpt-5.6-sol");
  await page.goto(address);
  await expect(rows).toHaveCount(3);

  await starButton(rows.nth(2), 4).click();

  await expectRating(rows.nth(2), 4);
  await expectRating(rows.nth(1), 4);
  await expectRating(rows.nth(0), null);

  await tab(page, "Model Summary").click();

  await expect
    .poll(() => tableData(summaryTable(page, "Translation")))
    .toEqual([
      { Model: "gpt-5.6-sol", "Total Calls": "3", "Rated Calls": "2", "Avg Rating": "4.00", "Total Cost": "$0.0060" },
    ]);
});

test("changes and clears the rating of identical answers together", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "Hund", rating: 5 },
    { model: "grok-4.6", task: "TRANSLATION", request: "dog", response: "Hund", rating: 2 },
  ]);
  await page.goto(address);

  await starButton(callRow(page, "gpt-5.6-sol"), 3).click();

  await expectRating(callRow(page, "gpt-5.6-sol"), 3);
  await expectRating(callRow(page, "grok-4.6"), 3);

  await starButton(callRow(page, "grok-4.6"), 3).click();

  await expectRating(callRow(page, "gpt-5.6-sol"), null);
  await expectRating(callRow(page, "grok-4.6"), null);
});

test("the same answer to other requests keeps its rating", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "Hund" },
    { model: "grok-4.6", task: "TRANSLATION", request: "hound", response: "Hund" },
    { model: "gpt-5.5", task: "TRANSLATION", response: "Hund" },
    { model: "claude-sonnet-5", task: "TRANSLATION", response: "Hund" },
  ]);
  await page.goto(address);

  await starButton(callRow(page, "gpt-5.6-sol"), 5).click();
  await starButton(callRow(page, "gpt-5.5"), 2).click();

  await expectRating(callRow(page, "gpt-5.6-sol"), 5);
  await expectRating(callRow(page, "gpt-5.5"), 2);
  await expectRating(callRow(page, "grok-4.6"), null);
  await expectRating(callRow(page, "claude-sonnet-5"), null);
});

test("reports that rating failed and keeps the rating", async ({ page }) => {
  await rememberCalls([{ model: "gpt-5.6-sol", rating: 4 }]);
  await page.route("**/api/model-usage-logs/*/rating", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await page.goto(address);

  await starButton(page, 2).click();

  await expect(notification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expectRating(callRow(page, "gpt-5.6-sol"), 4);
});

test("reports that a cleared call cannot be rated", async ({ page, context }) => {
  await rememberCalls([{ model: "gpt-5.6-sol" }]);
  await page.goto(address);
  const secondTab = await context.newPage();
  await secondTab.goto(address);
  await expectRating(callRow(page, "gpt-5.6-sol"), null);
  await expectRating(callRow(secondTab, "gpt-5.6-sol"), null);

  await clearButton(page).click();
  await expectNoCalls(page);
  const answer = secondTab.waitForResponse("**/api/model-usage-logs/*/rating");
  await starButton(secondTab, 5).click();

  expect((await answer).status()).toBe(404);
  await expect(notification(secondTab)).toHaveText(/^An error occurred\./);
});

test("marks the newest answer without a primary model", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "a", response: "response a", processingTimeMs: 500 },
    {
      model: "gemini-3.1-pro-preview",
      task: "TRANSLATION",
      request: "a",
      response: "response b",
      processingTimeMs: 800,
    },
  ]);
  const primary = { model: "gemini-3.1-pro-preview", marks: ["primary"], diff: [] };
  const other = { model: "gpt-5.6-sol", marks: [], diff: ["+1", "-1"] };

  await page.goto(address);

  await expect.poll(() => comparisons(page)).toEqual([primary, other]);

  await sortButton(page, "Seconds").click();

  await expect.poll(() => comparisons(page)).toEqual([other, primary]);
});

test("the mark follows the primary model", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "Hund" },
    { model: "grok-4.6", task: "TRANSLATION", request: "dog", response: "Hund\nHündin" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "grok-4.6", marks: [], diff: ["+1"] },
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
    ]);

  await page.goto("/settings/data-models");
  const saved = page.waitForResponse("**/api/chat-model-settings/primary");
  await page.getByRole("radio", { name: "Set grok-4.6 as primary for Translation", exact: true }).click();
  expect((await saved).ok()).toBe(true);
  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "grok-4.6", marks: ["primary"], diff: [] },
      { model: "gpt-5.6-sol", marks: [], diff: ["-1"] },
    ]);
});

test("calls without another answer are not marked", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "Hund" },
    { model: "gpt-5.6-sol", task: "TRANSLATION", response: "Katze" },
    { model: "grok-4.6", task: "TRANSLATION", response: "Kater" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "grok-4.6", marks: [], diff: [] },
      { model: "gpt-5.6-sol", marks: [], diff: [] },
      { model: "gpt-5.6-sol", marks: [], diff: [] },
    ]);
});

test("counts the lines that differ from the primary answer", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  const call = { task: "TRANSLATION", request: "lines", inputTokens: 100, outputTokens: 50 };
  await rememberCalls([
    { ...call, model: "gpt-5.6-sol", costUsd: 0.002, processingTimeMs: 500, response: "line1\nline2\nline3" },
    {
      ...call,
      model: "gemini-3.1-pro-preview",
      costUsd: 0.001,
      processingTimeMs: 800,
      response: "line1\nmodified\nextra\nline3",
    },
  ]);

  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "gemini-3.1-pro-preview", marks: [], diff: ["+2", "-1"] },
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
    ]);
});

test("says when an answer is identical", async ({ page }) => {
  const call = { task: "TRANSLATION", request: "same", response: "same content" };
  await rememberCalls([
    { ...call, model: "gpt-5.6-sol", processingTimeMs: 500 },
    { ...call, model: "gemini-3.1-pro-preview", processingTimeMs: 800 },
  ]);

  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "gemini-3.1-pro-preview", marks: ["primary"], diff: [] },
      { model: "gpt-5.6-sol", marks: [], diff: ["identical"] },
    ]);
});

test("compares nothing with an empty answer", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "" },
    { model: "grok-4.6", task: "TRANSLATION", request: "dog", response: "Hund" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => comparisons(page))
    .toEqual([
      { model: "grok-4.6", marks: [], diff: [] },
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
    ]);

  await callRow(page, "grok-4.6").click();

  await expect.poll(() => textLines(response(page))).toEqual(["Response", "Hund"]);
});

test("shows the differences line by line", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "greeting", response: "hello\nworld" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", request: "greeting", response: "hello\nearth" },
  ]);
  await page.goto(address);

  await callRow(page, "gemini-3.1-pro-preview").click();

  await expect
    .poll(() => textLines(comparison(page)))
    .toEqual(["Diff vs Primary", "hello", "- world", "+ earth"]);
  await expect(responseHeading(page)).toHaveCount(0);
  const removed = comparison(page).getByRole("deletion");
  const added = comparison(page).getByRole("insertion");
  await expect(removed).toHaveText("- world");
  await expect(added).toHaveText("+ earth");
  await expect(removed).toHaveCSS("color", await themeColor(page, "--destructive-soft"));
  await expect(added).toHaveCSS("color", await themeColor(page, "--success-soft"));

  await callRow(page, "gpt-5.6-sol").click();

  await expect.poll(() => textLines(response(page))).toEqual(["Response", "hello", "world"]);
  await expect(comparisonHeading(page)).toHaveCount(0);
});

test("opens an identical answer without signs", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  const call = { task: "TRANSLATION", request: "dog", response: "Hund\nHündin" };
  await rememberCalls([
    { ...call, model: "gpt-5.6-sol" },
    { ...call, model: "grok-4.6" },
  ]);
  await page.goto(address);

  await callRow(page, "grok-4.6").click();

  await expect.poll(() => textLines(comparison(page))).toEqual(["Diff vs Primary", "Hund", "Hündin"]);
});

test("compares the answers of two models that translate a sentence", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true },
    { model: "claude-sonnet-5", task: "CLASSIFICATION", primary: true },
  ]);
  await findNoSpeakers();
  await createSource({ id: "grammatik", name: "Grammatik", languageLevel: "A1", cardTypes: "GRAMMAR" });
  const german = "Ich bin nach Hause gegangen.";
  await createGrammarCard({ id: "gehen-perfekt", sourceId: "grammatik", readiness: "DRAFT", german });
  await answerDrafts({ hungarian: { [german]: "Hazaértem." } }, "gpt-5.6-sol");
  await answerDrafts({ hungarian: { [german]: "Hazamentem." } }, "gemini-3.1-pro-preview");

  await completeDraft(page, "grammatik");
  await page.goto(address);

  await expect
    .poll(() => comparisonsByModel(page))
    .toEqual([
      { model: "claude-sonnet-5", marks: [], diff: [] },
      { model: "gemini-3.1-pro-preview", marks: ["primary"], diff: [] },
      { model: "gpt-5.6-sol", marks: [], diff: ["+1", "-1"] },
    ]);
  expect((await column(page, "Operation")).sort()).toEqual(["Classification", "Translation", "Translation"]);
  await expect(callRow(page, "claude-sonnet-5").getByRole("cell", { name: "Classification", exact: true })).toBeVisible();
});

test("compares only answers to the same question", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "grok-4.6", task: "CLASSIFICATION" },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
  ]);
  await createSource({ id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "haus", sourceId: "wortschatz", readiness: "DRAFT", word: "Haus" });
  await answerDrafts({ wordType: { Haus: "NOUN" }, gender: { Haus: "NEUTER" } });
  await answerDrafts(
    { hungarian: { Haus: "ház" }, swissGerman: { Haus: "Huus" }, english: { Haus: "house" } },
    "gpt-5.6-sol",
  );

  await completeDraft(page, "wortschatz");
  await page.goto(address);
  await chooseOption(page, operationFilter(page), "Classification");

  await expect
    .poll(() => comparisonsByModel(page))
    .toEqual([
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
      { model: "grok-4.6", marks: [], diff: ["identical"] },
      { model: "grok-4.6", marks: [], diff: ["identical"] },
    ]);

  await chooseOption(page, operationFilter(page), "Translation");

  await expect
    .poll(() => comparisons(page))
    .toEqual(Array(3).fill({ model: "gpt-5.6-sol", marks: [], diff: [] }));
});

test("the same answer written differently is identical", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
    { model: "claude-sonnet-5", task: "CLASSIFICATION", primary: true },
  ]);
  await findNoSpeakers();
  await createSource({ id: "grammatik", name: "Grammatik", languageLevel: "A1", cardTypes: "GRAMMAR" });
  const german = "Ich bin nach Hause gegangen.";
  await createGrammarCard({ id: "gehen-perfekt", sourceId: "grammatik", readiness: "DRAFT", german });
  await answerText('{"hungarian":["Hazamentem."]}', "gpt-5.6-sol");
  await answerText(
    '{\n\t"remark": "Perfekt mit sein",\n\t"hungarian":\n\t[\n\t\t"Hazamentem."\n\t]\n}\n',
    "grok-4.6",
  );

  await completeDraft(page, "grammatik");
  await page.goto(address);

  await expect
    .poll(() => comparisonsByModel(page))
    .toEqual([
      { model: "claude-sonnet-5", marks: [], diff: [] },
      { model: "gpt-5.6-sol", marks: ["primary"], diff: [] },
      { model: "grok-4.6", marks: [], diff: ["identical"] },
    ]);

  await starButton(callRow(page, "grok-4.6"), 4).click();

  await expectRating(callRow(page, "grok-4.6"), 4);
  await expectRating(callRow(page, "gpt-5.6-sol"), 4);

  await callRow(page, "grok-4.6").click();

  await expect
    .poll(() => textLines(comparison(page)))
    .toEqual(["Diff vs Primary", "{", '"hungarian": [', '"Hazamentem."', "]", "}"]);
  await expect(page.getByText("Perfekt mit sein")).toHaveCount(0);
});

test("answers that differ in one value differ in one line", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  await findNoSpeakers();
  await createSource({ id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "lernen",
    sourceId: "wortschatz",
    readiness: "DRAFT",
    word: "lernen",
    english: "to learn",
    swissGerman: "lerne",
    examples: [
      { german: "Ich lerne Deutsch.", english: "I am learning German.", swissGerman: "Ich lerne Dütsch." },
      { german: "Wir lernen zusammen.", english: "We learn together.", swissGerman: "Mir lerned zäme." },
    ],
  });
  const hungarian = { lernen: "tanulni", "Wir lernen zusammen.": "Együtt tanulunk." };
  await answerDrafts(
    { wordType: { lernen: "VERB" }, hungarian: { ...hungarian, "Ich lerne Deutsch.": "Németül tanulok." } },
    "gpt-5.6-sol",
  );
  await answerDrafts({ hungarian: { ...hungarian, "Ich lerne Deutsch.": "Németet tanulok." } }, "grok-4.6");

  await completeDraft(page, "wortschatz");
  await page.goto(address);
  const row = callRow(page, "grok-4.6");

  await expect(row.getByRole("cell", { name: "+1 -1", exact: true })).toBeVisible();

  await row.click();

  await expect
    .poll(() => textLines(comparison(page)))
    .toEqual([
      "Diff vs Primary",
      "{",
      '"hungarian": [',
      '"tanulni",',
      '-     "Németül tanulok.",',
      '+     "Németet tanulok.",',
      '"Együtt tanulunk."',
      "]",
      "}",
    ]);

  await copyButton(page).click();

  await expect
    .poll(() => clipboardText(page))
    .toBe(
      [
        "{",
        '  "hungarian": [',
        '    "tanulni",',
        '    "Németet tanulok.",',
        '    "Együtt tanulunk."',
        "  ]",
        "}",
      ].join("\n"),
    );
});

test("remembers values in the order they were asked for", async ({ page }) => {
  await enableModels([{ model: "gpt-5.5", task: "TRANSLATION", primary: true }]);
  const token = "dictionary-token-of-the-kindle";
  await createApiToken({ name: "Kindle", scope: "DICTIONARY", token });
  await answerText(
    JSON.stringify({
      forms: ["die Häuser"],
      exampleTranslation: "A ház kicsi.",
      example: "Das Haus ist klein.",
      translation: "a ház",
      baseForm: "das Haus",
    }),
  );

  const explained = await lookUp({
    token,
    bookTitle: "Level Book",
    targetLanguage: "hu",
    sentence: "Wir sehen ein Haus.",
    highlightedWord: "Haus",
  });
  expect(explained.status).toBe(200);
  await page.goto(address);
  await callRow(page, "gpt-5.5").click();

  await expect
    .poll(() => response(page).getByRole("paragraph").innerText())
    .toBe(
      [
        "{",
        '  "baseForm": "das Haus",',
        '  "translation": "a ház",',
        '  "example": "Das Haus ist klein.",',
        '  "exampleTranslation": "A ház kicsi.",',
        '  "forms": [',
        '    "die Häuser"',
        "  ]",
        "}",
      ].join("\n"),
    );
});

test("copies a response", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await rememberCalls([{ model: "gpt-5.6-sol", task: "TRANSLATION", response: '{"translation": "test"}' }]);
  const row = callRow(page, "gpt-5.6-sol");
  await page.goto(address);
  await expect(row).toBeVisible();
  await expect(copyButton(page)).toHaveCount(0);

  await row.click();
  await copyButton(page).hover();

  await expect(page.getByText("Copy to clipboard", { exact: true })).toBeVisible();

  await copyButton(page).click();

  await expect.poll(() => clipboardText(page)).toBe('{"translation": "test"}');
  await expect(responseHeading(page)).toBeVisible();
  await expect(page.getByText('{"translation": "test"}', { exact: true })).toBeVisible();
});

test("copies a compared answer without signs", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "greeting", response: "hello\nworld" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", request: "greeting", response: "hello\nearth" },
  ]);
  await page.goto(address);

  await callRow(page, "gemini-3.1-pro-preview").click();
  await expect(comparisonHeading(page)).toBeVisible();
  await copyButton(page).click();

  await expect.poll(() => clipboardText(page)).toBe("hello\nearth");
  await expect(comparisonHeading(page)).toBeVisible();
});

test("reports that copying failed", async ({ page, context }) => {
  // Granting nothing makes the browser refuse everything that needs a permission.
  await context.grantPermissions([]);
  await rememberCalls([{ model: "gpt-5.6-sol", task: "TRANSLATION", response: "Hund" }]);
  await page.goto(address);
  await callRow(page, "gpt-5.6-sol").click();

  await copyButton(page).click();

  await expect(notification(page)).toHaveText(/^An error occurred\./);
  await expect(responseHeading(page)).toBeVisible();
});

test("clears today's calls", async ({ page }) => {
  await rememberCalls([
    {
      model: "gpt-5.6-sol",
      task: "TRANSLATION",
      inputTokens: 100,
      outputTokens: 50,
      costUsd: 0.002,
      processingTimeMs: 1000,
      response: '{"translation": "test"}',
    },
  ]);
  const hint = page.getByText("Clear filtered logs", { exact: true });
  await page.goto(address);
  // The summary is read before clearing, so it has to follow.
  await tab(page, "Model Summary").click();
  await expect(summaryTable(page, "Translation")).toBeVisible();
  await tab(page, "Usage Logs").click();
  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);
  await expect(hint).toHaveCount(0);

  await clearButton(page).hover();

  await expect(hint).toBeVisible();

  await clearButton(page).click();

  await expectNoCalls(page);
  expect(await rememberedCalls()).toEqual([]);

  await tab(page, "Model Summary").click();

  await expect(noSummary(page)).toBeVisible();
});

test("clears only the calls that match the filters", async ({ page }) => {
  await rememberCalls([
    { model: "grok-4.6", task: "TRANSLATION", createdAt: daysAgo(1) },
    { model: "grok-4.6", task: "CLASSIFICATION", createdAt: daysAgo(1) },
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "CLASSIFICATION" },
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION" },
  ]);
  await page.goto(address);
  await chooseOption(page, dateFilter(page), "Yesterday");
  await chooseOption(page, typeFilter(page), "CHAT");
  await chooseOption(page, operationFilter(page), "Translation");
  await expect.poll(() => column(page, "Model")).toEqual(["grok-4.6"]);

  await clearButton(page).click();

  await expectNoCalls(page);

  await chooseOption(page, dateFilter(page), "All dates");
  await chooseOption(page, typeFilter(page), "All types");
  await chooseOption(page, operationFilter(page), "All operations");

  await expect
    .poll(() => tableColumns(usageTable(page), ["Model", "Operation"]))
    .toEqual([
      { Model: "ideogram-4", Operation: "Image Generation" },
      { Model: "gpt-5.6-sol", Operation: "Classification" },
      { Model: "gpt-5.6-sol", Operation: "Translation" },
      { Model: "grok-4.6", Operation: "Classification" },
    ]);
  await expect(clearButton(page)).toHaveCount(0);
});

test("reports that clearing failed and keeps the calls", async ({ page }) => {
  await rememberCalls([{ model: "gpt-5.6-sol" }]);
  await page.route(/\/api\/model-usage-logs\?/, (route) =>
    route.request().method() === "DELETE"
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  await page.goto(address);
  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);

  await clearButton(page).click();

  await expect(notification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect.poll(() => column(page, "Model")).toEqual(["gpt-5.6-sol"]);
  await expect(clearButton(page)).toBeEnabled();
});

test("summarizes the models of a task", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", costUsd: 0.002, rating: 5 },
    { model: "gpt-5.6-sol", task: "TRANSLATION", costUsd: 0.003, rating: 2 },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", costUsd: 0.001, rating: 4 },
  ]);

  await page.goto(address);
  await tab(page, "Model Summary").click();

  await expect
    .poll(() => tableData(summaryTable(page, "Translation")))
    .toEqual([
      {
        Model: "gemini-3.1-pro-preview",
        "Total Calls": "1",
        "Rated Calls": "1",
        "Avg Rating": "4.00",
        "Total Cost": "$0.0010",
      },
      { Model: "gpt-5.6-sol", "Total Calls": "2", "Rated Calls": "2", "Avg Rating": "3.50", "Total Cost": "$0.0050" },
    ]);
  await expect(summaryTable(page, "Translation").getByRole("columnheader")).toHaveText([
    "Model",
    "Total Calls",
    "Rated Calls",
    "Avg Rating",
    "Total Cost",
  ]);
});

test("summarizes every task over all days", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.5", task: "TRANSLATION", costUsd: 0.03, rating: 1, createdAt: daysAgo(40) },
    { model: "gpt-5.5", task: "TRANSLATION", costUsd: 0.03, createdAt: daysAgo(40) },
    { model: "gpt-5.6-sol", task: "TRANSLATION", costUsd: 0.002 },
    { model: "grok-4.6", task: "TRANSLATION", costUsd: 0.001 },
    { model: "ideogram-4", type: "IMAGE", task: "IMAGE_GENERATION", costUsd: 0.04 },
  ]);

  await page.goto(address);
  await chooseOption(page, typeFilter(page), "IMAGE");
  await tab(page, "Model Summary").click();

  await expect(page.getByRole("heading", { level: 2 })).toHaveText(["Image Generation", "Translation"]);
  await expect
    .poll(() => tableData(summaryTable(page, "Translation")))
    .toEqual([
      { Model: "gpt-5.5", "Total Calls": "2", "Rated Calls": "1", "Avg Rating": "1.00", "Total Cost": "$0.0600" },
      { Model: "gpt-5.6-sol", "Total Calls": "1", "Rated Calls": "0", "Avg Rating": "-", "Total Cost": "$0.0020" },
      { Model: "grok-4.6", "Total Calls": "1", "Rated Calls": "0", "Avg Rating": "-", "Total Cost": "$0.0010" },
    ]);
  await expect
    .poll(() => tableData(summaryTable(page, "Image Generation")))
    .toEqual([
      { Model: "ideogram-4", "Total Calls": "1", "Rated Calls": "0", "Avg Rating": "-", "Total Cost": "$0.0400" },
    ]);
});

test("orders models by average rating, then by name", async ({ page }) => {
  await rememberCalls([
    { model: "gpt-5.6-sol", costUsd: 0.002, rating: 5 },
    { model: "gpt-5.6-sol", costUsd: 0.002, rating: 4 },
    { model: "gpt-5.6-sol", costUsd: 0.002, rating: 4 },
    { model: "grok-4.6", costUsd: 1234.5, rating: 3 },
    { model: "claude-sonnet-5", rating: 3 },
    { model: "gpt-5.5", costUsd: 0.03 },
  ]);

  await page.goto(address);
  await tab(page, "Model Summary").click();

  await expect
    .poll(() => tableColumns(summaryTable(page, "Translation"), ["Model", "Avg Rating", "Total Cost"]))
    .toEqual([
      { Model: "gpt-5.6-sol", "Avg Rating": "4.33", "Total Cost": "$0.0060" },
      { Model: "claude-sonnet-5", "Avg Rating": "3.00", "Total Cost": "$0.0000" },
      { Model: "grok-4.6", "Avg Rating": "3.00", "Total Cost": "$1,234.5000" },
      { Model: "gpt-5.5", "Avg Rating": "-", "Total Cost": "$0.0300" },
    ]);
});

test("the summary without calls says so", async ({ page }) => {
  await page.goto(address);
  await tab(page, "Model Summary").click();

  await expect(noSummary(page)).toBeVisible();
  await expect(
    page.getByText("Model summaries will appear here once AI models are used and rated.", { exact: true }),
  ).toBeVisible();
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("a summary that failed to load does not claim that there is no data", async ({ page }) => {
  await page.route("**/api/model-usage-logs/summary", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(address);
  await tab(page, "Model Summary").click();

  await expect(notification(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(noSummary(page)).toHaveCount(0);
  await expect(page.getByRole("table")).toHaveCount(0);
});

test("the Model Usage page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await rememberCalls([
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", processingTimeMs: 1200, response: "x".repeat(300) },
  ]);

  await page.goto(address);

  await expectWithinScreenWidth(page, [
    mainHeading(page),
    tab(page, "Usage Logs"),
    tab(page, "Model Summary"),
    dateFilter(page),
    typeFilter(page),
    operationFilter(page),
    clearButton(page),
  ]);
  await expectNoSidewaysScrolling(page);

  const row = callRow(page, "gemini-3.1-pro-preview");
  const seconds = row.getByRole("cell", { name: "1.2", exact: true });
  await seconds.scrollIntoViewIfNeeded();
  await expectWithinScreenWidth(page, [seconds]);
  await expectNoSidewaysScrolling(page);

  await row.click();

  const text = page.getByText("x".repeat(300), { exact: true });
  await text.scrollIntoViewIfNeeded();
  await expect(text).toBeInViewport({ ratio: 1 });
  // No line runs out of the place in view, so neither does the end of the text.
  expect(await text.evaluate((place) => place.scrollWidth - place.clientWidth)).toBeLessThanOrEqual(0);
  await expectNoSidewaysScrolling(page);

  await tab(page, "Model Summary").click();

  // Its cost is not known, which counts as nothing.
  const totalCost = summaryTable(page, "Translation").getByRole("cell", { name: "$0.0000", exact: true });
  await totalCost.scrollIntoViewIfNeeded();
  await expectWithinScreenWidth(page, [totalCost]);
  await expectNoSidewaysScrolling(page);
});

test("rates and compares on a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  const longLine = "x".repeat(300);
  await rememberCalls([
    { model: "gpt-5.6-sol", task: "TRANSLATION", request: "dog", response: "Hund" },
    { model: "grok-4.6", task: "TRANSLATION", request: "dog", response: longLine },
  ]);
  const row = callRow(page, "grok-4.6");
  await page.goto(address);
  await expectRating(row, null);
  await expectNoSidewaysScrolling(page);

  await starButton(row, 5).click();

  await expectRating(row, 5);
  await expectWithinScreenWidth(page, [starButton(row, 5)]);
  await expectNoSidewaysScrolling(page);

  await row.click();

  await expect.poll(() => textLines(comparison(page))).toEqual(["Diff vs Primary", "- Hund", `+ ${longLine}`]);
  await expectWithinScreenWidth(page, [comparisonHeading(page), copyButton(page)]);
  const line = comparison(page).getByRole("insertion");
  await line.scrollIntoViewIfNeeded();
  await expect(line).toBeInViewport({ ratio: 1 });
  // The line wraps in the place in view, so its end is in view, too.
  expect(await line.evaluate((place) => place.scrollWidth - place.clientWidth)).toBeLessThanOrEqual(0);
  await expectNoSidewaysScrolling(page);
});
