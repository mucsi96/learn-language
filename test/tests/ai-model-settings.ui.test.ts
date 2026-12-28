import type { Page } from "@playwright/test";
import { enabledModels, enableModels, forgetStartingModelChoices, primaryModels } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";

const address = "/settings/data-models";

/** Where the app reads the choices and saves those of its switches, and where it saves its primary choices. */
const choicesAddress = /\/api\/chat-model-settings(\/primary)?$/;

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

/** The primary choices that are selected in a newly set up product. */
const startingPrimaryChoices = [
  "claude-opus-4-8 as primary for Card Generation",
  "claude-haiku-4-5 as primary for Answer Check",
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
const primaryChoices = (page: Page) => page.getByRole("radio");
/** The primary choice of `name`, such as "gpt-5.6-sol as primary for Translation". */
const primaryChoice = (page: Page, name: string) => page.getByRole("radio", { name: `Set ${name}`, exact: true });
/** The primary choices in the column of `task`, such as "Translation". */
const primaryChoicesFor = (page: Page, task: string) =>
  page.getByRole("radio", { name: new RegExp(`^Set .+ as primary for ${task}$`) });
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

/**
 * Checks that the primary choices of `names`, such as "gpt-5.6-sol as primary for Translation", are selected and
 * every other one of the matrix is not.
 */
async function expectOnlyPrimary(page: Page, names: string[]) {
  await expect(primaryChoices(page)).toHaveCount(models.length * tasks.length);
  for (const name of names) {
    await expect(primaryChoice(page, name)).toBeChecked();
  }
  await expect(page.getByRole("radio", { checked: true })).toHaveCount(names.length);
}

/** Holds back the app's `method` requests for the choices until the returned function is called. */
async function holdBack(page: Page, method: "GET" | "PUT"): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(choicesAddress, async (route) => {
    if (route.request().method() === method) await answering;
    await route.fallback();
  });
  return answer;
}

/** Makes the app's `method` requests for the choices fail with the reason "Service unavailable". */
async function failRequests(page: Page, method: "GET" | "PUT") {
  await page.route(choicesAddress, (route) =>
    route.request().method() === method
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
}

/** The statuses of the answers to the choices the app saves from now on. */
function savedChoices(page: Page): number[] {
  const statuses: number[] = [];
  page.on("response", (response) => {
    if (response.request().method() === "PUT" && choicesAddress.test(response.url())) {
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

test("every model has a primary choice per task", async ({ page }) => {
  await page.goto(address);

  for (const model of models) {
    const rowChoices = modelRow(page, model).getByRole("cell").getByRole("radio");
    await expect(rowChoices).toHaveCount(9);
    for (const [column, task] of tasks.entries()) {
      await expect(rowChoices.nth(column)).toHaveAccessibleName(`Set ${model} as primary for ${task}`);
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

test("shows the primary model of a task", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "EXTRACTION" },
  ]);

  await page.goto(address);

  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);
});

test("only enabled models can be made primary", async ({ page }) => {
  await enableModels([{ model: "grok-4.6", task: "TRANSLATION" }]);

  await page.goto(address);

  await expect(primaryChoice(page, "gpt-5.6-sol as primary for Translation")).toBeDisabled();
  await expect(primaryChoice(page, "gpt-5.6-sol as primary for Translation")).not.toBeChecked();
  await expect(primaryChoice(page, "grok-4.6 as primary for Translation")).toBeEnabled();
  await expect(primaryChoice(page, "grok-4.6 as primary for Translation")).not.toBeChecked();
  await expect(primaryChoice(page, "grok-4.6 as primary for Extraction")).toBeDisabled();
});

test("a model that is no longer offered is not shown", async ({ page }) => {
  await enableModels([
    { model: "gpt-5-nano", task: "ANSWER_CHECK", primary: true },
    { model: "gpt-5.6-sol", task: "ANSWER_CHECK" },
  ]);

  await page.goto(address);

  await expectOnlyOn(page, ["gpt-5.6-sol for Answer Check"]);
  await expect(modelNames(page).filter({ hasText: "gpt-5-nano" })).toHaveCount(0);
  await expectOnlyPrimary(page, []);

  await primaryChoice(page, "gpt-5.6-sol as primary for Answer Check").click();

  await expect.poll(primaryModels).toEqual([{ model: "gpt-5.6-sol", task: "ANSWER_CHECK" }]);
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

for (const model of ["gpt-6-astra", "gpt-6-sol", "gpt-6.1-sol", "claude-opus-5-5"]) {
  test(`enables ${model} as the primary translation model`, async ({ page }) => {
    const saved = savedChoices(page);
    await page.goto(address);

    await modelSwitch(page, `${model} for Translation`).click();
    await primaryChoice(page, `${model} as primary for Translation`).click();

    await expectOnlyOn(page, [`${model} for Translation`]);
    await expectOnlyPrimary(page, [`${model} as primary for Translation`]);
    await expect.poll(() => saved).toEqual([204, 204]);
    expect(await enabledModels()).toEqual([{ model, task: "TRANSLATION" }]);
    expect(await primaryModels()).toEqual([{ model, task: "TRANSLATION" }]);

    await page.reload();

    await expectOnlyOn(page, [`${model} for Translation`]);
    await expectOnlyPrimary(page, [`${model} as primary for Translation`]);
  });
}

test("replaces the primary model of one task", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "EXTRACTION" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true },
    { model: "gemini-3.1-pro-preview", task: "EXTRACTION", primary: true },
  ]);
  const saved = savedChoices(page);
  await page.goto(address);
  await expectOnlyPrimary(page, [
    "gemini-3.1-pro-preview as primary for Translation",
    "gemini-3.1-pro-preview as primary for Extraction",
  ]);

  await primaryChoice(page, "gpt-5.6-sol as primary for Translation").click();

  await expectOnlyPrimary(page, [
    "gpt-5.6-sol as primary for Translation",
    "gemini-3.1-pro-preview as primary for Extraction",
  ]);
  await expect.poll(() => saved).toEqual([204]);
  expect(await primaryModels()).toEqual([
    { model: "gemini-3.1-pro-preview", task: "EXTRACTION" },
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
  ]);
  await expectOnlyOn(page, [
    "gpt-5.6-sol for Translation",
    "gpt-5.6-sol for Extraction",
    "gemini-3.1-pro-preview for Translation",
    "gemini-3.1-pro-preview for Extraction",
  ]);
  expect(await enabledModels()).toEqual([
    { model: "gemini-3.1-pro-preview", task: "EXTRACTION" },
    { model: "gemini-3.1-pro-preview", task: "TRANSLATION" },
    { model: "gpt-5.6-sol", task: "EXTRACTION" },
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
  ]);
});

test("a primary choice changes before it is saved", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "grok-4.6", task: "TRANSLATION", primary: true },
  ]);
  const answer = await holdBack(page, "PUT");
  const saved = savedChoices(page);
  await page.goto(address);
  await expectOnlyPrimary(page, ["grok-4.6 as primary for Translation"]);

  await primaryChoice(page, "gpt-5.6-sol as primary for Translation").click();

  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);
  expect(await primaryModels()).toEqual([{ model: "grok-4.6", task: "TRANSLATION" }]);

  answer();

  await expect.poll(() => saved).toEqual([204]);
  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);
  expect(await primaryModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});

test("the last of several quick primary choices counts", async ({ page }) => {
  const answer = await holdBack(page, "PUT");
  const saved = savedChoices(page);
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();
  await primaryChoice(page, "gpt-5.6-sol as primary for Translation").click();
  await modelSwitch(page, "grok-4.6 for Translation").click();
  await primaryChoice(page, "grok-4.6 as primary for Translation").click();

  const switchedOn = ["gpt-5.6-sol for Translation", "grok-4.6 for Translation"];
  await expectOnlyOn(page, switchedOn);
  await expectOnlyPrimary(page, ["grok-4.6 as primary for Translation"]);

  answer();
  await expect.poll(() => saved).toEqual([204, 204, 204, 204]);
  await page.reload();

  await expectOnlyOn(page, switchedOn);
  await expectOnlyPrimary(page, ["grok-4.6 as primary for Translation"]);
});

test("making a model primary enables it again after another tab disabled it", async ({ context, page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  const secondTab = await context.newPage();
  const savedInSecondTab = savedChoices(secondTab);
  await page.goto(address);
  await secondTab.goto(address);
  await expectOnlyOn(secondTab, ["gpt-5.6-sol for Translation"]);
  await modelSwitch(page, "gpt-5.6-sol for Translation").click();
  await expect.poll(enabledModels).toEqual([]);
  await expect(modelSwitch(secondTab, "gpt-5.6-sol for Translation")).toBeChecked();

  await primaryChoice(secondTab, "gpt-5.6-sol as primary for Translation").click();

  await expect.poll(() => savedInSecondTab).toEqual([204]);
  await expectOnlyPrimary(secondTab, ["gpt-5.6-sol as primary for Translation"]);
  await expect(errorNotification(secondTab)).toHaveCount(0);
  expect(await enabledModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  expect(await primaryModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});

test("enabling a model does not make it primary", async ({ page }) => {
  const saved = savedChoices(page);
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).toBeChecked();
  await expect(primaryChoice(page, "gpt-5.6-sol as primary for Translation")).toBeEnabled();
  await expectOnlyPrimary(page, []);
  await expect.poll(() => saved).toEqual([204]);
  expect(await primaryModels()).toEqual([]);
});

test("disabling the primary model leaves the task without one", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  const saved = savedChoices(page);
  await page.goto(address);
  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(primaryChoice(page, "gpt-5.6-sol as primary for Translation")).toBeDisabled();
  await expect(primaryChoice(page, "grok-4.6 as primary for Translation")).toBeEnabled();
  await expectOnlyPrimary(page, []);
  await expect.poll(() => saved).toEqual([204]);
  expect(await primaryModels()).toEqual([]);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(modelSwitch(page, "gpt-5.6-sol for Translation")).toBeChecked();
  await expectOnlyPrimary(page, []);
  await expect.poll(() => saved).toEqual([204, 204]);

  await page.reload();

  await expectOnlyOn(page, ["gpt-5.6-sol for Translation", "grok-4.6 for Translation"]);
  await expectOnlyPrimary(page, []);
});

test("disabling another model keeps the primary model", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  const saved = savedChoices(page);
  await page.goto(address);

  await modelSwitch(page, "grok-4.6 for Translation").click();

  await expect(modelSwitch(page, "grok-4.6 for Translation")).not.toBeChecked();
  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);
  await expect.poll(() => saved).toEqual([204]);
  expect(await primaryModels()).toEqual([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
});

test("enabling all models keeps the primary model", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  const saved = savedChoices(page);
  await page.goto(address);

  await enableAllButton(page, "Translation").click();
  await enableAllButton(page, "Extraction").click();

  for (const task of ["Translation", "Extraction"]) {
    await expect(primaryChoicesFor(page, task)).toHaveCount(19);
    for (const choice of await primaryChoicesFor(page, task).all()) {
      await expect(choice).toBeEnabled();
    }
  }
  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);

  await expect.poll(() => saved).toEqual([204, 204]);
  await page.reload();

  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);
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

test("a primary choice goes back when saving fails", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION" },
    { model: "grok-4.6", task: "TRANSLATION", primary: true },
  ]);
  await failRequests(page, "PUT");
  await page.goto(address);

  await primaryChoice(page, "gpt-5.6-sol as primary for Translation").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expectOnlyPrimary(page, ["grok-4.6 as primary for Translation"]);
  expect(await primaryModels()).toEqual([{ model: "grok-4.6", task: "TRANSLATION" }]);
});

test("a first primary choice goes back when saving fails", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION" }]);
  await failRequests(page, "PUT");
  await page.goto(address);

  await primaryChoice(page, "gpt-5.6-sol as primary for Translation").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expectOnlyPrimary(page, []);
});

test("disabling the primary model goes back when saving fails", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "TRANSLATION", primary: true }]);
  await failRequests(page, "PUT");
  await page.goto(address);

  await modelSwitch(page, "gpt-5.6-sol for Translation").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expectOnlyOn(page, ["gpt-5.6-sol for Translation"]);
  await expectOnlyPrimary(page, ["gpt-5.6-sol as primary for Translation"]);
});

test("a newly set up product starts with three choices", async ({ page }) => {
  await forgetStartingModelChoices();
  await restart("server");

  await page.goto(address);

  await expectOnlyOn(page, startingChoices);
  await expectOnlyPrimary(page, startingPrimaryChoices);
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
  await expectOnlyPrimary(page, []);
});

test("a changed starting primary model stays changed after a restart", async ({ page }) => {
  await forgetStartingModelChoices();
  await restart("server");
  const saved = savedChoices(page);
  await page.goto(address);
  await expectOnlyPrimary(page, startingPrimaryChoices);
  await primaryChoice(page, "gpt-5.5 as primary for Card Generation").click();
  await expect.poll(() => saved).toEqual([204]);

  await restart("server");
  await page.goto(address);

  await expectOnlyPrimary(page, [
    "gpt-5.5 as primary for Card Generation",
    "claude-haiku-4-5 as primary for Answer Check",
  ]);
  await expectOnlyOn(page, startingChoices);
});

test("setting up keeps the choices already stored", async ({ page }) => {
  await enableModels([
    { model: "grok-4.6", task: "TRANSLATION", primary: true },
    { model: "claude-sonnet-5", task: "EXTRACTION" },
  ]);
  await forgetStartingModelChoices();
  await restart("server");

  await page.goto(address);

  await expectOnlyOn(page, ["grok-4.6 for Translation", "claude-sonnet-5 for Extraction"]);
  await expectOnlyPrimary(page, ["grok-4.6 as primary for Translation"]);
});
