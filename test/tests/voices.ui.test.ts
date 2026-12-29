import type { Page } from "@playwright/test";
import { failVoices, offerVoices } from "../ai.ts";
import { tableColumns } from "../app.ts";
import { createVoices, forgetVoiceSetup } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";
import { accountVoices, multilingualVoice, testVoiceDe, testVoiceHu } from "../voices.ts";

const address = "/settings/voices";

/** Where the app reads the learner's voices. */
const voicesAddress = /\/api\/voices$/;

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Voice", exact: true });
const languageHeading = (page: Page, language: string) =>
  page.getByRole("heading", { level: 2, name: language, exact: true });
/** The table of the voices for `language`, such as "German". */
const group = (page: Page, language: string) => page.getByRole("table", { name: language, exact: true });
const placeholderRows = (page: Page) =>
  page.getByRole("list", { name: "Loading voices", exact: true }).getByRole("listitem");
const germanVoice = (page: Page) => page.getByText("German Voice", { exact: true });
const emptyState = (page: Page) => page.getByText("No voice configurations yet", { exact: true });
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });

/** Holds back the learner's voices until the returned function is called. */
async function holdBackVoices(page: Page): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(voicesAddress, async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

test("the profile menu's Settings lead to the voices", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Profile menu", exact: true }).click();

  const settingsEntry = page.getByRole("menuitem", { name: "Settings", exact: true });
  await expect(settingsEntry).toBeVisible();

  await settingsEntry.click();

  await expect(heading(page)).toBeVisible();
  await expect(page).toHaveTitle("Voice Settings | Learn language");
});

test("opening the Voices page by its address survives a reload", async ({ page }) => {
  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();

  await page.reload();

  await expect(heading(page)).toBeVisible();
});

test("a language without voices has no group", async ({ page }) => {
  await createVoices([
    { voiceId: "voice-1", displayName: "Zora" },
    { voiceId: "voice-2", displayName: "Anna" },
  ]);

  await page.goto(address);

  await expect(languageHeading(page, "German")).toBeVisible();
  await expect.poll(() => tableColumns(group(page, "German"), ["Name"])).toEqual([{ Name: "Zora" }, { Name: "Anna" }]);
  await expect(languageHeading(page, "Hungarian")).toHaveCount(0);
});

test("names voices with and without a display name", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "Morning voice" },
    { voiceId: multilingualVoice.id },
    { voiceId: "retired-voice" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name"]))
    .toEqual([{ Name: "Morning voice" }, { Name: "Multilingual Voice" }, { Name: "retired-voice" }]);
});

test("shows the category of each voice", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id },
    { voiceId: testVoiceHu.id, language: "hu" },
    { voiceId: "retired-voice", language: "hu" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Type"]))
    .toEqual([{ Name: "Test Voice DE", Type: "default" }]);
  await expect
    .poll(() => tableColumns(group(page, "Hungarian"), ["Name", "Type"]))
    .toEqual([
      { Name: "Test Voice HU", Type: "cloned" },
      { Name: "retired-voice", Type: "" },
    ]);
});

test("shows the model of a voice", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v3" }]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Model"]))
    .toEqual([{ Name: "Test Voice DE", Model: "Eleven v3" }]);
});

test("setting up keeps the voices already stored", async ({ page }) => {
  await createVoices([
    { voiceId: "voice-a", displayName: "Voice A", model: "eleven_v4" },
    { voiceId: "voice-b", displayName: "Voice B", model: "eleven_v3" },
    { voiceId: "voice-c", displayName: "Voice C", model: "eleven_turbo_v2_5" },
    { voiceId: "voice-d", displayName: "Voice D", model: "eleven_v1" },
  ]);
  await forgetVoiceSetup();
  await restart("server");

  await page.goto(address);

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Model"]))
    .toEqual([
      { Name: "Voice A", Model: "Eleven v4" },
      { Name: "Voice B", Model: "Eleven v3" },
      { Name: "Voice C", Model: "Eleven Turbo v2.5" },
      { Name: "Voice D", Model: "eleven_v1" },
    ]);
});

test("placeholder rows stand in while the voices load", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  const answer = await holdBackVoices(page);

  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(placeholderRows(page)).toHaveCount(3);
  await expect(germanVoice(page)).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);

  answer();

  await expect(germanVoice(page)).toBeVisible();
  await expect(placeholderRows(page)).toHaveCount(0);
});

test("reports that ElevenLabs cannot be reached, on this page only", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await failVoices();

  await page.goto(address);

  await expect(errorNotification(page)).toHaveText(/^An error occurred\./);
  await expect(heading(page)).toBeVisible();
  await expect(placeholderRows(page)).toHaveCount(0);
  await expect(germanVoice(page)).toHaveCount(0);
  await expect(emptyState(page)).toHaveCount(0);

  await page
    .getByRole("navigation", { name: "Settings navigation", exact: true })
    .getByRole("link", { name: "Data Models", exact: true })
    .click();

  await expect(page.getByRole("heading", { level: 1, name: "Data Models", exact: true })).toBeVisible();
  await expect(page.getByRole("table", { name: "Chat model settings matrix", exact: true })).toBeVisible();
});
