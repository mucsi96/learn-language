import type { Locator, Page } from "@playwright/test";
import { offerVoices } from "../ai.ts";
import { edges, expectNoSidewaysScrolling, expectWithinScreenWidth } from "../app.ts";
import {
  createApiToken,
  createKnownWords,
  createSourceGroup,
  createVoices,
  imageCounts,
  rememberedVoices,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { accountVoices, testVoiceDe } from "../voices.ts";

test("the profile menu leads to the Settings area", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();

  const entries = page.getByRole("menu").getByRole("menuitem");
  await expect(entries).toHaveText(["Sources", "Review cards", "Settings", "Model usage"]);
  const settingsEntry = page.getByRole("menu").getByRole("menuitem", { name: "Settings", exact: true });
  await expect(settingsEntry).toHaveAttribute("href", "/settings");

  await settingsEntry.click();

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(settingsNavigation(page).getByRole("link").first()).toHaveText("Voices");
  await expect(voicesLink(page)).toHaveAttribute("aria-current", "page");
  await expect(page.getByRole("heading", { level: 1, name: "Voice", exact: true })).toBeVisible();
});

test("the settings navigation starts with Voices and Data Models", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(voicesLink(page)).toBeVisible();
  await expect(dataModelsLink(page)).toBeVisible();
  await expect(settingsNavigation(page).getByRole("link").first()).toHaveText("Voices");
  expect((await edges(voicesLink(page))).bottom).toBeLessThanOrEqual((await edges(dataModelsLink(page))).top);
  await expect(voicesLink(page)).toHaveAttribute("aria-current", "page");
});

test("the settings navigation links to Data Models above Known Words", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(dataModelsLink(page)).toBeVisible();
  expect((await edges(dataModelsLink(page))).bottom).toBeLessThanOrEqual((await edges(knownWordsLink(page))).top);

  await dataModelsLink(page).click();

  await expect(page).toHaveURL("/settings/data-models");
  await expect(dataModelsHeading(page)).toBeVisible();
  await expect(dataModelsLink(page)).toHaveAttribute("aria-current", "page");
});

test("the settings navigation links to Image Models between Data Models and Known Words", async ({ page }) => {
  await page.goto("/settings");

  await expect(imageModelsLink(page)).toBeVisible();
  const { top, bottom } = await edges(imageModelsLink(page));
  expect(top).toBeGreaterThanOrEqual((await edges(dataModelsLink(page))).bottom);
  expect(bottom).toBeLessThanOrEqual((await edges(knownWordsLink(page))).top);

  await imageModelsLink(page).click();

  await expect(page).toHaveURL("/settings/image-models");
  await expect(imageModelsHeading(page)).toBeVisible();
  await expect(imageModelsLink(page)).toHaveAttribute("aria-current", "page");
});

test("the settings navigation links to Learning Partners and survives a reload", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(learningPartnersLink(page)).toBeVisible();

  await learningPartnersLink(page).click();

  await expect(heading(page)).toBeVisible();
  await expect(learningPartnersLink(page)).toHaveAttribute("aria-current", "page");

  await page.reload();

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(heading(page)).toBeVisible();
});

test("the Learning Partners link opens its own address", async ({ page }) => {
  await page.goto("/settings");

  await learningPartnersLink(page).click();

  await expect(page).toHaveURL("/settings/learning-partners");
  await expect(learningPartnersLink(page)).toHaveAttribute("aria-current", "page");
  await expect(heading(page)).toBeVisible();
});

test("the settings navigation links to Known Words above Learning Partners", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page)).toBeVisible();
  await expect(knownWordsLink(page)).toBeVisible();
  expect((await edges(knownWordsLink(page))).bottom).toBeLessThanOrEqual((await edges(learningPartnersLink(page))).top);

  await knownWordsLink(page).click();

  await expect(page).toHaveURL("/settings/known-words");
  await expect(importKnownWordsHeading(page)).toBeVisible();
  await expect(knownWordsLink(page)).toHaveAttribute("aria-current", "page");
});

test("the settings navigation links to Source Groups between Learning Partners and Daily Sessions", async ({ page }) => {
  await page.goto("/settings");

  await expect(settingsNavigation(page).getByRole("link")).toHaveText([
    "Voices",
    "Data Models",
    "Image Models",
    "Known Words",
    "Learning Partners",
    "Source Groups",
    "API Tokens",
    "Daily Sessions",
  ]);
  const sourceGroupsLink = settingsNavigation(page).getByRole("link", { name: "Source Groups", exact: true });

  await sourceGroupsLink.click();

  await expect(page.getByRole("heading", { level: 1, name: "Source Groups", exact: true })).toBeVisible();
  await expect(sourceGroupsLink).toHaveAttribute("aria-current", "page");
});

test("the settings navigation links to API Tokens between Source Groups and Daily Sessions", async ({ page }) => {
  await page.goto("/settings");

  const settingsLink = (name: string) => settingsNavigation(page).getByRole("link", { name, exact: true });
  const apiTokensLink = settingsLink("API Tokens");
  await expect(apiTokensLink).toBeVisible();
  const { top, bottom } = await edges(apiTokensLink);
  expect(top).toBeGreaterThanOrEqual((await edges(settingsLink("Source Groups"))).bottom);
  expect(bottom).toBeLessThanOrEqual((await edges(settingsLink("Daily Sessions"))).top);

  await apiTokensLink.click();

  await expect(page.getByRole("heading", { level: 1, name: "API Tokens", exact: true })).toBeVisible();
  await expect(apiTokensLink).toHaveAttribute("aria-current", "page");
});

test("the Voices page and its dialog fit a phone screen", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id, displayName: "German Voice" }]);
  const [germanVoice] = await rememberedVoices();
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/voices");

  const addVoice = page.getByRole("button", { name: "Add voice", exact: true });
  const name = page.getByRole("cell", { name: "German Voice", exact: true });
  const preview = page.getByRole("region", { name: "Preview", exact: true });
  const previewHeading = preview.getByRole("heading", { level: 2, name: "Preview", exact: true });
  await expectWithinScreenWidth(page, [
    settingsNavigation(page),
    page.getByRole("heading", { level: 1, name: "Voice", exact: true }),
    addVoice,
    name,
    previewHeading,
    ...["Previous card", "Next card", "Load new cards"].map((name) =>
      preview.getByRole("button", { name, exact: true }),
    ),
  ]);
  expect((await edges(previewHeading)).top).toBeGreaterThanOrEqual((await edges(page.getByRole("table"))).bottom);
  await expectNoSidewaysScrolling(page);

  await page
    .getByRole("row")
    .filter({ has: name })
    .getByRole("switch", { name: "Disable voice", exact: true })
    .click();

  await expect.poll(rememberedVoices).toEqual([{ ...germanVoice, isEnabled: false }]);

  await addVoice.click();
  const dialog = page.getByRole("dialog", { name: "Add Voice Configuration", exact: true });
  await dialog.getByRole("combobox", { name: "Voice", exact: true }).click();
  await page.getByRole("option", { name: "Test Voice HU" }).click();

  await expectWithinScreenWidth(page, [dialog]);
  const inDialog = await edges(dialog);
  for (const control of [
    ...["Voice", "Voice gender", "Language", "Model"].map((name) =>
      dialog.getByRole("combobox", { name, exact: true }),
    ),
    dialog.getByRole("textbox", { name: "Display Name (optional)", exact: true }),
    dialog.getByRole("switch", { name: "Enabled", exact: true }),
    dialog.getByRole("button", { name: "Cancel", exact: true }),
    dialog.getByRole("button", { name: "Add", exact: true }),
  ]) {
    await control.scrollIntoViewIfNeeded();
    await expect(control).toBeInViewport({ ratio: 1 });
    const { left, right } = await edges(control);
    expect(left).toBeGreaterThanOrEqual(inDialog.left);
    expect(right).toBeLessThanOrEqual(inDialog.right);
  }
  await expectNoSidewaysScrolling(page);
});

test("the Data Models page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/data-models");

  const modelName = page.getByRole("rowheader").getByText("gpt-6.1-sol", { exact: true });
  await expectWithinScreenWidth(page, [settingsNavigation(page), dataModelsHeading(page), modelName]);
  await expectNoSidewaysScrolling(page);

  await scrollMatrixToItsEnd(page);

  const lastSwitch = modelSwitch(page, "gpt-6.1-sol for Card Generation");
  const lastPrimaryChoice = page.getByRole("radio", {
    name: "Set gpt-6.1-sol as primary for Card Generation",
    exact: true,
  });
  await expectWithinScreenWidth(page, [lastSwitch, lastPrimaryChoice, modelName]);
  await expectBesideModelNames(page, lastSwitch);
  expect((await edges(lastPrimaryChoice)).left).toBeGreaterThanOrEqual((await edges(lastSwitch)).right);
  await expectNoSidewaysScrolling(page);

  await lastSwitch.click();
  await lastPrimaryChoice.click();

  await expect(lastSwitch).toBeChecked();
  await expect(lastPrimaryChoice).toBeChecked();
});

test("moving back through the switches by keyboard keeps them beside the model names", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/settings/data-models");
  await scrollMatrixToItsEnd(page);
  await modelSwitch(page, "gpt-6.1-sol for Card Generation").focus();

  for (const task of ["Lesson Description", "Answer Check", "Explanation", "Image Description", "Duplicate Detection"]) {
    await page.keyboard.press("Shift+Tab");

    const focused = modelSwitch(page, `gpt-6.1-sol for ${task}`);
    await expect(focused).toBeFocused();
    await expectBesideModelNames(page, focused);
  }
});

test("the Image Models page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/image-models");

  const labels = ["GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare", "GPT Image 2.5 Sunburst", "GPT Image 2.5 Flare"];
  const countField = (label: string) => page.getByRole("spinbutton", { name: `Image count for ${label}`, exact: true });
  await expectWithinScreenWidth(page, [
    settingsNavigation(page),
    imageModelsHeading(page),
    ...labels.map((label) => page.getByRole("rowheader", { name: label, exact: true })),
    ...labels.map(countField),
  ]);
  await expectNoSidewaysScrolling(page);

  await countField("GPT Image 2.5 Flare").fill("2");
  await countField("GPT Image 2.5 Flare").blur();

  await expect.poll(imageCounts).toEqual([{ model: "gpt-image-2.5-flare-medium", count: 2 }]);
});

test("the Known Words page fits a phone screen", async ({ page }) => {
  await createKnownWords([{ word: "haus", hungarianTranslation: "ház" }]);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/known-words");

  const importButton = page.getByRole("button", { name: "Import words", exact: true });
  const listHeading = page.getByRole("heading", { level: 2, name: "Known Words (1)", exact: true });
  await expectWithinScreenWidth(page, [
    settingsNavigation(page),
    page.getByRole("textbox", { name: "Words to import", exact: true }),
    importButton,
    listHeading,
    page.getByRole("button", { name: "Clear all known words", exact: true }),
    page.getByRole("button", { name: "Delete word", exact: true }),
  ]);
  expect((await edges(listHeading)).top).toBeGreaterThanOrEqual((await edges(importButton)).bottom);
  await expectNoSidewaysScrolling(page);
});

test("the Learning Partners page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/learning-partners");

  await expectWithinScreenWidth(page, [
    settingsNavigation(page),
    heading(page),
    page.getByRole("textbox", { name: "Partner name", exact: true }),
    page.getByRole("button", { name: "Add", exact: true }),
  ]);
  await expectNoSidewaysScrolling(page);
});

test("the Source Groups page fits a phone screen", async ({ page }) => {
  await createSourceGroup({ id: "goethe", name: "Goethe" });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/source-groups");

  await expectWithinScreenWidth(page, [
    settingsNavigation(page),
    page.getByRole("heading", { level: 1, name: "Source Groups", exact: true }),
    page.getByRole("textbox", { name: "Group name", exact: true }),
    page.getByRole("button", { name: "Add group", exact: true }),
    page.getByRole("button", { name: "Delete Goethe", exact: true }),
  ]);
  await expectNoSidewaysScrolling(page);
});

test("the API Tokens page fits a phone screen", async ({ page }) => {
  await createApiToken({ name: "Kindle", scope: "DICTIONARY" });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/settings/api-tokens");

  await expectWithinScreenWidth(page, [
    settingsNavigation(page),
    page.getByRole("heading", { level: 1, name: "API Tokens", exact: true }),
    page.getByRole("textbox", { name: "Token name", exact: true }),
    page.getByRole("combobox", { name: "Purpose", exact: true }),
    page.getByRole("button", { name: "Generate token", exact: true }),
    page.getByRole("button", { name: "Delete Kindle", exact: true }),
  ]);
  await expectNoSidewaysScrolling(page);
});

/** Scrolls the table of chat models sideways, as with a finger or a wheel, until its last column is in view. */
async function scrollMatrixToItsEnd(page: Page) {
  await modelSwitch(page, "gpt-6.1-sol for Translation").hover();
  await page.mouse.wheel(5000, 0);
  // Not a ratio of 1: at the end, the edge of a column with a fractional width can lie a fraction of a pixel outside.
  await expect(page.getByRole("columnheader", { name: "Card Generation", exact: true })).toBeInViewport({ ratio: 0.99 });
}

/** Checks that `modelSwitch` is to the right of the column of model names, so the names don't cover it. */
async function expectBesideModelNames(page: Page, modelSwitch: Locator) {
  const names = page.getByRole("rowheader", { name: /gpt-6\.1-sol/ });
  await expect
    .poll(async () => (await edges(modelSwitch)).left - (await edges(names)).right)
    .toBeGreaterThanOrEqual(0);
}

function settingsNavigation(page: Page) {
  return page.getByRole("navigation", { name: "Settings navigation", exact: true });
}

function voicesLink(page: Page) {
  return settingsNavigation(page).getByRole("link", { name: "Voices", exact: true });
}

function dataModelsLink(page: Page) {
  return settingsNavigation(page).getByRole("link", { name: "Data Models", exact: true });
}

function dataModelsHeading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Data Models", exact: true });
}

function imageModelsLink(page: Page) {
  return settingsNavigation(page).getByRole("link", { name: "Image Models", exact: true });
}

function imageModelsHeading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Image Models", exact: true });
}

function modelSwitch(page: Page, name: string) {
  return page.getByRole("switch", { name, exact: true });
}

function knownWordsLink(page: Page) {
  return settingsNavigation(page).getByRole("link", { name: "Known Words", exact: true });
}

function importKnownWordsHeading(page: Page) {
  return page.getByRole("heading", { level: 2, name: "Import Known Words", exact: true });
}

function learningPartnersLink(page: Page) {
  return settingsNavigation(page).getByRole("link", { name: "Learning Partners", exact: true });
}

function heading(page: Page) {
  return page.getByRole("heading", { level: 1, name: "Learning Partners", exact: true });
}
