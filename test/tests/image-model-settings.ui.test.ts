import type { Page } from "@playwright/test";
import { forgetImageCountSetup, imageCounts, setImageCounts } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";

const address = "/settings/image-models";

/** Where the app reads the image counts and saves them. */
const countsAddress = /\/api\/image-model-settings$/;

/** Every offered image model, from top to bottom: the label it shows and the name its count is remembered by. */
const models = [
  { label: "GPT Image 2.6 Sunburst", name: "gpt-image-2.6-sunburst-medium" },
  { label: "GPT Image 2.6 Flare", name: "gpt-image-2.6-flare-medium" },
  { label: "GPT Image 2.5 Sunburst", name: "gpt-image-2.5-sunburst-medium" },
  { label: "GPT Image 2.5 Flare", name: "gpt-image-2.5-flare-medium" },
];

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Image Models", exact: true });
const table = (page: Page) => page.getByRole("table", { name: "Image model settings", exact: true });
const countFields = (page: Page) => page.getByRole("spinbutton", { name: /^Image count for / });
/** The number field of the model labelled `label`, such as "GPT Image 2.6 Flare". */
const countField = (page: Page, label: string) =>
  page.getByRole("spinbutton", { name: `Image count for ${label}`, exact: true });
const placeholder = (page: Page) => page.getByRole("status", { name: "Loading image models", exact: true });
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });

/** Checks that the page has exactly the four number fields, showing `counts` from the first row to the last. */
async function expectCounts(page: Page, counts: number[]) {
  await expect(countFields(page)).toHaveCount(models.length);
  for (const [row, { label }] of models.entries()) {
    await expect(countFields(page).nth(row)).toHaveAccessibleName(`Image count for ${label}`);
    await expect(countFields(page).nth(row)).toHaveValue(String(counts[row]));
  }
}

/** Enters `text` in the number field of the model labelled `label` and leaves the field. */
async function enterCount(page: Page, label: string, text: string) {
  await countField(page, label).fill(text);
  await countField(page, label).blur();
}

/** Every image count the product remembers, by the model's name. */
async function rememberedCounts(): Promise<Record<string, number>> {
  return Object.fromEntries((await imageCounts()).map(({ model, count }) => [model, count]));
}

/** Holds back the app's `method` requests for the counts until the returned function is called. */
async function holdBack(page: Page, method: "GET" | "PUT"): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(countsAddress, async (route) => {
    if (route.request().method() === method) await answering;
    await route.fallback();
  });
  return answer;
}

/** Makes the app's `method` requests for the counts fail with the reason "Service unavailable". */
async function failRequests(page: Page, method: "GET" | "PUT") {
  await page.route(countsAddress, (route) =>
    route.request().method() === method
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
}

test("opening the Image Models page by its address shows its title and heading", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("Image Model Settings | Learn language");

  await page.reload();

  await expect(heading(page)).toBeVisible();
});

test("the table lists the four image models", async ({ page }) => {
  await page.goto(address);

  await expect(table(page).getByRole("columnheader")).toHaveText(["Model", "Images per card"]);
  await expect(table(page).getByRole("rowheader")).toHaveText(models.map(({ label }) => label));
  await expect(table(page).getByRole("row")).toHaveCount(1 + models.length);
});

test("every model starts at zero in a newly set up product", async ({ page }) => {
  await forgetImageCountSetup();
  await restart("server");

  await page.goto(address);

  await expectCounts(page, [0, 0, 0, 0]);
});

test("shows the counts set before", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 2 },
    { model: "gpt-image-2.6-flare-medium", count: 3 },
    { model: "gpt-image-2.5-sunburst-medium", count: 1 },
  ]);

  await page.goto(address);

  await expectCounts(page, [2, 3, 1, 0]);
});

for (const { label, name } of models) {
  test(`keeps and changes the image count of ${label}`, async ({ page }) => {
    /** The count of every model when this one has `count` and the others have 0. */
    const countsWith = (count: number) => models.map((model) => (model.name === name ? count : 0));
    await setImageCounts(countsWith(3).map((count, row) => ({ model: models[row].name, count })));
    await page.goto(address);
    await expectCounts(page, countsWith(3));

    await enterCount(page, label, "2");

    await expect
      .poll(rememberedCounts)
      .toEqual(Object.fromEntries(countsWith(2).map((count, row) => [models[row].name, count])));

    await page.reload();

    await expectCounts(page, countsWith(2));
  });
}

test("Enter saves the count", async ({ page }) => {
  await page.goto(address);

  await countField(page, "GPT Image 2.5 Flare").fill("4");
  await countField(page, "GPT Image 2.5 Flare").press("Enter");

  await expect.poll(rememberedCounts).toEqual({ "gpt-image-2.5-flare-medium": 4 });
  await expectCounts(page, [0, 0, 0, 4]);
});

test("the arrow-up key raises the count by one", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await page.goto(address);

  await countField(page, "GPT Image 2.6 Flare").press("ArrowUp");
  await countField(page, "GPT Image 2.6 Flare").blur();

  await expect(countField(page, "GPT Image 2.6 Flare")).toHaveValue("2");
  await expect.poll(rememberedCounts).toEqual({ "gpt-image-2.6-flare-medium": 2 });
});

test("setting a count to zero changes only that model", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 3 },
    { model: "gpt-image-2.5-flare-medium", count: 1 },
  ]);
  await page.goto(address);

  await enterCount(page, "GPT Image 2.6 Sunburst", "0");

  await expect
    .poll(rememberedCounts)
    .toEqual({ "gpt-image-2.6-sunburst-medium": 0, "gpt-image-2.5-flare-medium": 1 });

  await page.reload();

  await expectCounts(page, [0, 0, 0, 1]);
});

test("the new count is shown on returning to the page", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-sunburst-medium", count: 3 }]);
  await page.goto(address);
  const settingsLink = (name: string) =>
    page
      .getByRole("navigation", { name: "Settings navigation", exact: true })
      .getByRole("link", { name, exact: true });

  await enterCount(page, "GPT Image 2.6 Sunburst", "2");
  await settingsLink("Known Words").click();
  await expect(page.getByRole("heading", { name: "Import Known Words", exact: true })).toBeVisible();
  await settingsLink("Image Models").click();

  await expect(countField(page, "GPT Image 2.6 Sunburst")).toHaveValue("2");
});

test("counts changed in quick succession all take effect", async ({ page }) => {
  const answer = await holdBack(page, "PUT");
  const saved: number[] = [];
  page.on("response", (response) => {
    if (response.request().method() === "PUT" && countsAddress.test(response.url())) saved.push(response.status());
  });
  await page.goto(address);

  await enterCount(page, "GPT Image 2.6 Sunburst", "1");
  await enterCount(page, "GPT Image 2.6 Flare", "2");
  await enterCount(page, "GPT Image 2.6 Sunburst", "3");

  await expectCounts(page, [3, 2, 0, 0]);
  expect(await imageCounts()).toEqual([]);

  answer();
  await expect.poll(() => saved).toEqual([204, 204, 204]);
  await page.reload();

  await expectCounts(page, [3, 2, 0, 0]);
});

test("an empty or negative count goes back without being saved", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-sunburst-medium", count: 3 }]);
  const saves: (string | null)[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT") saves.push(request.postData());
  });
  await page.goto(address);

  await enterCount(page, "GPT Image 2.6 Sunburst", "");

  await expect(countField(page, "GPT Image 2.6 Sunburst")).toHaveValue("3");

  await enterCount(page, "GPT Image 2.6 Sunburst", "-1");

  await expect(countField(page, "GPT Image 2.6 Sunburst")).toHaveValue("3");
  expect(saves).toEqual([]);
  expect(await rememberedCounts()).toEqual({ "gpt-image-2.6-sunburst-medium": 3 });
  await expect(errorNotification(page)).toHaveCount(0);
});

test("decimals are dropped", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-sunburst-medium", count: 1 }]);
  await page.goto(address);

  await enterCount(page, "GPT Image 2.6 Sunburst", "2.7");

  await expect(countField(page, "GPT Image 2.6 Sunburst")).toHaveValue("2");
  await expect.poll(rememberedCounts).toEqual({ "gpt-image-2.6-sunburst-medium": 2 });
});

test("a high count is accepted", async ({ page }) => {
  await page.goto(address);

  await enterCount(page, "GPT Image 2.5 Sunburst", "25");

  await expect.poll(rememberedCounts).toEqual({ "gpt-image-2.5-sunburst-medium": 25 });
  await expectCounts(page, [0, 0, 25, 0]);
});

test("a placeholder stands in while the counts load", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-sunburst-medium", count: 3 }]);
  const answer = await holdBack(page, "GET");

  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(placeholder(page)).toBeVisible();
  await expect(page.getByRole("spinbutton")).toHaveCount(0);

  answer();

  await expect(countField(page, "GPT Image 2.6 Sunburst")).toHaveValue("3");
  await expect(placeholder(page)).toHaveCount(0);
});

test("a failed load is reported and shows no number field", async ({ page }) => {
  await failRequests(page, "GET");

  await page.goto(address);

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(heading(page)).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
  await expect(page.getByRole("spinbutton")).toHaveCount(0);
});

test("a count goes back when saving fails", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 3 },
    { model: "gpt-image-2.5-flare-medium", count: 1 },
  ]);
  await failRequests(page, "PUT");
  await page.goto(address);

  await enterCount(page, "GPT Image 2.6 Sunburst", "2");

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expectCounts(page, [3, 0, 0, 1]);
  expect(await rememberedCounts()).toEqual({ "gpt-image-2.6-sunburst-medium": 3, "gpt-image-2.5-flare-medium": 1 });
});

test("setting up keeps the counts already stored", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 2 },
    { model: "gpt-image-2.6-flare-medium", count: 3 },
    { model: "gpt-image-2.5-sunburst-medium", count: 1 },
    { model: "gpt-image-2.5-flare-medium", count: 2 },
  ]);
  await forgetImageCountSetup();
  await restart("server");

  await page.goto(address);

  await expectCounts(page, [2, 3, 1, 2]);
});

test("counts of models that are not offered are not shown", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.5-flare-max", count: 2 },
    { model: "gpt-image-2.6-sunburst-high", count: 3 },
    { model: "gemini-3-pro-image-preview", count: 5 },
  ]);

  await page.goto(address);

  await expectCounts(page, [0, 0, 0, 0]);
});
