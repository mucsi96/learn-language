import type { Page } from "@playwright/test";
import { enabledModels, enableModels, forgetStartingModelChoices } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";

const address = "/settings/data-models";

/** Every offered model, from top to bottom, under the provider whose logo it shows. */
const modelsByProvider = {
  OpenAI: ["gpt-6.1-sol", "gpt-6-astra", "gpt-6-sol", "gpt-5.5", "gpt-5.6-sol", "gpt-5.6-terra", "gpt-5.6-luna"],
  Anthropic: ["claude-sonnet-4-5", "claude-sonnet-5", "claude-haiku-4-5", "claude-opus-4-8", "claude-opus-5-5"],
  xAI: ["grok-4.6", "grok-4.3"],
  Google: [
    "gemini-3.1-pro-preview",
    "gemini-3-flash-preview",
    "gemini-3.5-flash",
    "gemini-3.6-flash",
    "gemini-3.7-flash",
  ],
};
const models = Object.values(modelsByProvider).flat();

/** Every task of a chat model, from left to right. */
const tasks = [
  "Translation",
  "Extraction",
  "Classification",
  "Duplicate Detection",
  "Image Description",
  "Explanation",
  "Answer Check",
  "Lesson Description",
  "Card Generation",
];

/** The switches that are on in a newly set up product. */
const startingChoices = [
  "claude-opus-4-8 for Card Generation",
  "gpt-5.5 for Card Generation",
  "claude-haiku-4-5 for Answer Check",
];

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Data Models", exact: true });
const matrix = (page: Page) => page.getByRole("table", { name: "Chat model settings matrix", exact: true });
const modelNames = (page: Page) => matrix(page).getByRole("rowheader");
const modelRow = (page: Page, model: string) =>
  matrix(page)
    .getByRole("row")
    .filter({ has: page.getByRole("rowheader").filter({ has: page.getByText(model, { exact: true }) }) });
const switches = (page: Page) => page.getByRole("switch");
/** The switch named `name`, such as "gpt-5.6-sol for Translation". */
const modelSwitch = (page: Page, name: string) => page.getByRole("switch", { name, exact: true });
/** The heading of the column of `task`, such as "Translation". */
const taskHeading = (page: Page, task: string) =>
  matrix(page).getByRole("columnheader", { name: task, exact: true });
const enableAllButton = (page: Page, task: string) =>
  page.getByRole("button", { name: `Enable all models for ${task}`, exact: true });
const placeholder = (page: Page) => page.getByRole("status", { name: "Loading chat models", exact: true });
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });

/** Checks that the switches named `names` are on and every other switch of the matrix is off. */
async function expectOnlyOn(page: Page, names: string[]) {
  await expect(switches(page)).toHaveCount(models.length * tasks.length);
  for (const name of names) {
    await expect(modelSwitch(page, name)).toBeChecked();
  }
  await expect(page.getByRole("switch", { checked: true })).toHaveCount(names.length);
}

/** Holds back the app's `method` requests for the choices until the returned function is called. */
async function holdBack(page: Page, method: "GET" | "PUT"): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/chat-model-settings", async (route) => {
    if (route.request().method() === method) await answering;
    await route.fallback();
  });
  return answer;
}

/** Makes the app's `method` requests for the choices fail with the reason "Service unavailable". */
async function failRequests(page: Page, method: "GET" | "PUT") {
  await page.route("**/api/chat-model-settings", (route) =>
    route.request().method() === method
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
}

/** The statuses of the answers to the choices the app saves from now on. */
function savedChoices(page: Page): number[] {
  const statuses: number[] = [];
  page.on("response", (response) => {
    if (response.request().method() === "PUT" && response.url().endsWith("/api/chat-model-settings")) {
      statuses.push(response.status());
    }
  });
  return statuses;
}

test("opening the Data Models page by its address shows its title and heading", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("Data Model Settings | Learn language");

  await page.reload();

  await expect(heading(page)).toBeVisible();
});

test("the matrix has a column for every chat model task", async ({ page }) => {
  await page.goto(address);

  const columnHeadings = matrix(page).getByRole("columnheader");
  await expect(columnHeadings).toHaveText(["Model", ...tasks]);
  for (const other of ["Source Content Extraction", "Image Generation", "Audio Generation", "Transcription"]) {
    await expect(columnHeadings.filter({ hasText: other })).toHaveCount(0);
  }
});

test("the matrix has a row for every chat model", async ({ page }) => {
  await page.goto(address);

  await expect(modelNames(page)).toHaveText(models);
});

test("each model shows the logo of its provider", async ({ page }) => {
  await page.goto(address);

  for (const [provider, providerModels] of Object.entries(modelsByProvider)) {
    for (const model of providerModels) {
      await expect(modelRow(page, model).getByRole("img")).toHaveAccessibleName(provider);
    }
  }
});

test("every model has a switch per task", async ({ page }) => {
  await page.goto(address);

  for (const model of models) {
    const rowSwitches = modelRow(page, model).getByRole("cell").getByRole("switch");
    await expect(rowSwitches).toHaveCount(9);
    for (const [column, task] of tasks.entries()) {
      await expect(rowSwitches.nth(column)).toHaveAccessibleName(`${model} for ${task}`);
    }
  }
});

test("shows the models enabled before", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gpt-5.6-luna", task: "CLASSIFICATION" },
  ]);

  await page.goto(address);

  await expectOnlyOn(page, ["gpt-5.6-sol for Translation", "gpt-5.6-luna for Classification"]);
});

test("a model that is no longer offered is not shown", async ({ page }) => {
  await enableModels([
    { model: "gpt-5-nano", task: "ANSWER_CHECK" },
    { model: "gpt-5.6-sol", task: "ANSWER_CHECK" },
  ]);

  await page.goto(address);

  await expectOnlyOn(page, ["gpt-5.6-sol for Answer Check"]);
  await expect(modelNames(page).filter({ hasText: "gpt-5-nano" })).toHaveCount(0);
});

test("a placeholder stands in while the choices load", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  const answer = await holdBack(page, "GET");

  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(placeholder(page)).toBeVisible();
  await expect(switches(page)).toHaveCount(0);

  answer();

  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).toBeChecked();
  await expect(placeholder(page)).toHaveCount(0);
});

test("a failed load is reported and shows no switch", async ({ page }) => {
  await failRequests(page, "GET");

  await page.goto(address);

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(heading(page)).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
  await expect(switches(page)).toHaveCount(0);
});

test("enables a model for a task", async ({ page }) => {
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).toBeChecked();
  await expect.poll(enabledModels).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);

  await page.reload();

  await expectOnlyOn(page, ["gpt-5.6-sol for Translation"]);
});

test("disables a model for one task only", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "EXTRACTION" },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).not.toBeChecked();
  await expect.poll(enabledModels).toEqual([
    { model: "gpt-5.6-sol", task: "EXTRACTION" },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);

  await page.reload();

  await expectOnlyOn(page, ["gpt-5.6-sol for Extraction", "grok-4.6 for Translation"]);
  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).not.toBeChecked();
});

test("a switch changes before the choice is saved", async ({ page }) => {
  const answer = await holdBack(page, "PUT");
  const saved = savedChoices(page);
  await page.goto(address);
  const translationSwitch = modelSwitch(page, "gpt-5.6-sol for Translation");
  await expect(translationSwitch).not.toBeChecked();

  await translationSwitch.click();

  await expect(translationSwitch).toBeChecked();
  expect(await enabledModels()).toEqual([]);

  answer();

  await expect.poll(() => saved).toEqual([204]);
  await expect(translationSwitch).toBeChecked();
  expect(await enabledModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});

test("a choice already made in another tab is no error", async ({ context, page }) => {
  const secondTab = await context.newPage();
  const savedInSecondTab = savedChoices(secondTab);
  await page.goto(address);
  await secondTab.goto(address);
  await expectOnlyOn(secondTab, []);
  await modelSwitch(page, "gpt-5.6-sol for Translation").click();
  await expect.poll(enabledModels).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  await expect(modelSwitch(secondTab, "gpt-5.6-sol for Translation")).not.toBeChecked();

  await modelSwitch(secondTab, "gpt-5.6-sol for Translation").click();

  await expect.poll(() => savedInSecondTab).toEqual([204]);
  await expect(modelSwitch(secondTab, "gpt-5.6-sol for Translation")).toBeChecked();
  await expect(errorNotification(secondTab)).toHaveCount(0);
  expect(await enabledModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});

test("switches clicked in quick succession all take effect", async ({ page }) => {
  const answer = await holdBack(page, "PUT");
  const saved = savedChoices(page);
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();
  await modelSwitch(page, "claude-sonnet-5 for Translation").click();
  await modelSwitch(page, "grok-4.3 for Answer Check").click();
  await modelSwitch(page, "gemini-3.5-flash for Explanation").click();
  await modelSwitch(page, "gemini-3.5-flash for Explanation").click();

  const switchedOn = ["gpt-5.6-sol for Translation", "claude-sonnet-5 for Translation", "grok-4.3 for Answer Check"];
  await expectOnlyOn(page, switchedOn);
  await expect(modelSwitch(page, "gemini-3.5-flash for Explanation")).not.toBeChecked();

  answer();
  await expect.poll(() => saved).toEqual([204, 204, 204, 204, 204]);
  await page.reload();

  await expectOnlyOn(page, switchedOn);
});

test("enables all models for one task", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "grok-4.6", task: "EXTRACTION" },
  ]);
  const answer = await holdBack(page, "PUT");
  const saved = savedChoices(page);
  await page.goto(address);
  await expectOnlyOn(page, ["gpt-5.6-sol for Translation", "grok-4.6 for Extraction"]);

  await enableAllButton(page, "Translation").hover();

  await expect(page.getByText("Enable all models", { exact: true })).toBeVisible();

  await enableAllButton(page, "Translation").click();

  const switchedOn = [...models.map((model) => `${model} for Translation`), "grok-4.6 for Extraction"];
  await expectOnlyOn(page, switchedOn);
  expect(await enabledModels()).toHaveLength(2);

  answer();

  await expect.poll(() => saved).toEqual([204]);
  const remembered = await enabledModels();
  expect(remembered.filter(({ task }) => task === "TRANSLATION").map(({ model }) => model)).toEqual(models.toSorted());
  expect(remembered.filter(({ task }) => task !== "TRANSLATION")).toEqual([{ model: "grok-4.6", task: "EXTRACTION" }]);

  await page.reload();

  await expectOnlyOn(page, switchedOn);
});

test("every task can enable all models", async ({ page }) => {
  await page.goto(address);

  for (const task of tasks) {
    const headingButton = taskHeading(page, task).getByRole("button");
    await expect(headingButton).toHaveCount(1);
    await expect(headingButton).toHaveAccessibleName(`Enable all models for ${task}`);
  }
});

test("a switch goes back when saving fails", async ({ page }) => {
  await failRequests(page, "PUT");
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).not.toBeChecked();
  await expectOnlyOn(page, []);
  expect(await enabledModels()).toEqual([]);
});

test("enabling all models goes back when saving fails", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  await failRequests(page, "PUT");
  await page.goto(address);

  await enableAllButton(page, "Translation").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expectOnlyOn(page, ["gpt-5.6-sol for Translation"]);
  expect(await enabledModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});

test("a newly set up product starts with three choices", async ({ page }) => {
  await forgetStartingModelChoices();
  await restart("server");

  await page.goto(address);

  await expectOnlyOn(page, startingChoices);
});

test("disabled starting choices stay disabled after a restart", async ({ page }) => {
  await forgetStartingModelChoices();
  await restart("server");
  const saved = savedChoices(page);
  await page.goto(address);
  await expectOnlyOn(page, startingChoices);
  for (const name of startingChoices) {
    await modelSwitch(page, name).click();
  }
  await expect.poll(() => saved).toEqual([204, 204, 204]);

  await restart("server");
  await page.goto(address);

  await expectOnlyOn(page, []);
});

test("setting up keeps the choices already stored", async ({ page }) => {
  await enableModels([{ model: "grok-4.6", task: "TRANSLATION" }]);
  await forgetStartingModelChoices();
  await restart("server");

  await page.goto(address);

  await expectOnlyOn(page, ["grok-4.6 for Translation"]);
});
