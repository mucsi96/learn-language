import type { Page } from "@playwright/test";
import { edges, tableColumns, tableData, timeZoneWhereItIs } from "../app.ts";
import { rememberCalls } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";

const address = "/model-usage";
const headers = ["Time", "Type", "Model", "Operation", "Usage", "Per $1", "Seconds"];

const mainHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Model Usage Logs", exact: true });
const usageTable = (page: Page) => page.getByRole("table", { name: "Usage Logs", exact: true });
/** Every column of the log but "Time", which depends on when the test runs. */
const callsShown = (page: Page) => tableColumns(usageTable(page), headers.slice(1));

/** Checks that the log shows its headers, in their order, and no rows. */
async function expectNoCalls(page: Page) {
  await expect(usageTable(page).getByRole("columnheader")).toHaveText(headers);
  await expect(usageTable(page).getByRole("cell")).toHaveCount(0);
}

// Calls made moments ago are then always of the learner's today.
test.use({ timezoneId: timeZoneWhereItIs(12).timezoneId });

test("the profile menu leads to the Model Usage page", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();

  const entries = page.getByRole("menu").getByRole("menuitem");
  await expect(entries).toHaveText(["Sources", "Settings", "Model usage"]);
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
        "Per $1": "400",
        Seconds: "1.2",
      },
    ]);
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
        "Per $1": "833",
        Seconds: "0.8",
      },
      {
        Type: "CHAT",
        Model: "gpt-5.6-sol",
        Operation: "Translation",
        Usage: "150 / 50 tokens",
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

test("reports that loading the calls failed", async ({ page }) => {
  await page.route(/\/api\/model-usage-logs(\?|$)/, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(address);

  await expect(page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem")).toHaveText(
    /^An error occurred\.\s*Service unavailable$/,
  );
  await expectNoCalls(page);
});
