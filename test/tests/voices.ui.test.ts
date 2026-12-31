import type { Locator, Page } from "@playwright/test";
import { failVoices, offerVoices } from "../ai.ts";
import {
  chooseOption,
  edges,
  expectNoSidewaysScrolling,
  expectWithinScreenWidth,
  tableColumns,
} from "../app.ts";
import { playableSeconds } from "../audio.ts";
import { createWithAudio, readiness } from "../audio-making.ts";
import {
  cardAudio,
  createSource,
  createVoices,
  forgetFrontAudioSetup,
  forgetLimits,
  forgetLimitSetup,
  forgetVoiceSetup,
  rememberedFrontAudio,
  rememberedVoices,
  setAudioLimits,
  setFrontAudio,
  setImageLimits,
  storedLimits,
  voicesForAudio,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";
import {
  accountVoices,
  geminiModel,
  kore,
  multilingualVoice,
  puck,
  testVoiceDe,
  testVoiceHu,
  type AccountVoice,
  type GeminiVoice,
} from "../voices.ts";

const address = "/settings/voices";

/** Where the app reads the learner's voices and adds one. */
const voicesAddress = /\/api\/voices$/;

/** Where the app changes and deletes one voice. */
const voiceAddress = /\/api\/voices\/\d+$/;

/** Where the app reads and changes whether front audio is on. */
const frontAudioAddress = /\/api\/front-audio$/;

/** Where the app reads and changes the audio limits. */
const limitsAddress = /\/api\/audio-limits$/;

/** The options of the Gemini voices, in the order they are offered. */
const geminiOptions = [
  "Zephyr (Bright)",
  "Puck (Upbeat)",
  "Charon (Informative)",
  "Kore (Firm)",
  "Fenrir (Excitable)",
  "Leda (Youthful)",
  "Orus (Firm)",
  "Aoede (Breezy)",
  "Callirrhoe (Easy-going)",
  "Autonoe (Bright)",
  "Enceladus (Breathy)",
  "Iapetus (Clear)",
  "Umbriel (Easy-going)",
  "Algieba (Smooth)",
  "Despina (Smooth)",
  "Erinome (Clear)",
  "Algenib (Gravelly)",
  "Rasalgethi (Informative)",
  "Laomedeia (Upbeat)",
  "Achernar (Soft)",
  "Alnilam (Firm)",
  "Schedar (Even)",
  "Gacrux (Mature)",
  "Pulcherrima (Forward)",
  "Achird (Friendly)",
  "Zubenelgenubi (Casual)",
  "Vindemiatrix (Gentle)",
  "Sadachbia (Lively)",
  "Sadaltager (Knowledgeable)",
  "Sulafat (Warm)",
].map((name) => `${name} (German, Hungarian)`);

const heading = (page: Page) => page.getByRole("heading", { level: 1, name: "Voice", exact: true });
const frontAudioSwitch = (page: Page) => page.getByRole("switch", { name: "Front audio", exact: true });
const languageHeading = (page: Page, language: string) =>
  page.getByRole("heading", { level: 2, name: language, exact: true });
/** The table of the voices for `language`, such as "German". */
const group = (page: Page, language: string) => page.getByRole("table", { name: language, exact: true });
/** The row of the voice shown as `name`. */
const voiceRow = (page: Page, name: string) =>
  page.getByRole("row").filter({ has: page.getByRole("cell", { name, exact: true }) });
/** The switch of a voice that is on. */
const disableSwitch = (row: Locator) => row.getByRole("switch", { name: "Disable voice", exact: true });
/** The switch of a voice that is off. */
const enableSwitch = (row: Locator) => row.getByRole("switch", { name: "Enable voice", exact: true });
const genderChoice = (row: Locator) => row.getByRole("combobox", { name: "Voice gender", exact: true });
const deleteButton = (row: Locator) => row.getByRole("button", { name: "Delete voice", exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });
const answerButton = (page: Page, answer: "Yes" | "No") =>
  confirmation(page).getByRole("button", { name: answer, exact: true });
/** The button next to the heading, unlike `emptyStateAddButton`. */
const addVoiceButton = (page: Page) => page.getByRole("button", { name: "Add voice", exact: true });
const emptyStateAddButton = (page: Page) => page.getByRole("button", { name: "Add Voice", exact: true });
const addDialog = (page: Page) => page.getByRole("dialog", { name: "Add Voice Configuration", exact: true });
/** A choice of the add dialog, such as "Model". */
const dialogChoice = (page: Page, name: string) => addDialog(page).getByRole("combobox", { name, exact: true });
const displayNameField = (page: Page) =>
  addDialog(page).getByRole("textbox", { name: "Display Name (optional)", exact: true });
const dialogSwitch = (page: Page) => addDialog(page).getByRole("switch", { name: "Enabled", exact: true });
const dialogButton = (page: Page, name: "Add" | "Cancel") =>
  addDialog(page).getByRole("button", { name, exact: true });
const placeholderRows = (page: Page) =>
  page.getByRole("list", { name: "Loading voices", exact: true }).getByRole("listitem");
const germanVoice = (page: Page) => page.getByText("German Voice", { exact: true });
const emptyState = (page: Page) => page.getByText("No voice configurations yet", { exact: true });
const limitsHeading = (page: Page) => page.getByRole("heading", { name: "Rate Limit", exact: true });
const limitField = (page: Page, name: string) => page.getByRole("spinbutton", { name, exact: true });
const perMinuteField = (page: Page) => limitField(page, "Audio rate limit per minute");
const maxConcurrentField = (page: Page) => limitField(page, "Audio max concurrent requests");
const dailyField = (page: Page) => limitField(page, "Audio daily limit");
const errorNotification = (page: Page) =>
  page
    .getByRole("region", { name: /^Notifications/ })
    .getByRole("listitem")
    .filter({ hasText: "An error occurred." });

/** Holds back what the app asks for at `address` until the returned function is called. */
async function holdBack(page: Page, address: RegExp): Promise<() => void> {
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route(address, async (route) => {
    await answering;
    await route.fallback();
  });
  return answer;
}

/**
 * Holds back the changes the app saves at `address` until the returned function
 * is called, which makes them fail with the reason "Service unavailable".
 */
async function failChanges(page: Page, address: RegExp): Promise<() => void> {
  let fail = () => {};
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route(address, async (route) => {
    if (route.request().method() === "GET") return route.fallback();
    await failing;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  return fail;
}

/** Checks what the fields of the three audio limits show. */
async function expectLimits(page: Page, limits: { perMinute: number; maxConcurrent: number; daily: number }) {
  await expect(perMinuteField(page)).toHaveValue(String(limits.perMinute));
  await expect(maxConcurrentField(page)).toHaveValue(String(limits.maxConcurrent));
  await expect(dailyField(page)).toHaveValue(String(limits.daily));
}

/** Checks that `field` has the visible label `label`, which leads to it when clicked. */
async function expectLabelled(page: Page, field: Locator, label: string) {
  await page.getByText(label, { exact: true }).click();
  await expect(field).toBeFocused();
}

/** Enters `text` in the number field and leaves it. */
async function enter(field: Locator, text: string) {
  await field.fill(text);
  await field.blur();
}

/** Opens the Voices page and its dialog for adding a voice. */
async function openAddDialog(page: Page) {
  await page.goto(address);
  await addVoiceButton(page).click();
  await expect(addDialog(page)).toBeVisible();
}

/** Chooses `voice` in the add dialog. */
async function chooseVoice(page: Page, voice: AccountVoice | GeminiVoice) {
  await dialogChoice(page, "Voice").click();
  await page.getByRole("option", { name: voice.name }).click();
}

/** Checks which options a choice of the add dialog offers, and closes it again. */
async function expectOptions(page: Page, choice: string, options: string[]) {
  await dialogChoice(page, choice).click();
  await expect(page.getByRole("option")).toHaveText(options);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("option")).toHaveCount(0);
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

test("lists the voices grouped by language", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([
    { voiceId: testVoiceDe.id, displayName: "German Voice" },
    { voiceId: testVoiceHu.id, language: "hu", displayName: "Hungarian Voice" },
  ]);

  await page.goto(address);

  await expect(languageHeading(page, "German")).toBeVisible();
  await expect(languageHeading(page, "Hungarian")).toBeVisible();
  expect((await edges(languageHeading(page, "German"))).bottom).toBeLessThanOrEqual(
    (await edges(languageHeading(page, "Hungarian"))).top,
  );
  for (const [language, name] of [
    ["German", "German Voice"],
    ["Hungarian", "Hungarian Voice"],
  ]) {
    for (const column of ["Name", "Type", "Model", "Voice gender", "Enabled"]) {
      await expect(group(page, language).getByRole("columnheader", { name: column, exact: true })).toBeVisible();
    }
    await expect
      .poll(() => tableColumns(group(page, language), ["Name", "Model", "Voice gender"]))
      .toEqual([{ Name: name, Model: "Eleven v3", "Voice gender": "Male" }]);
    await expect(disableSwitch(voiceRow(page, name))).toBeChecked();
    const lastButtons = voiceRow(page, name).getByRole("cell").last().getByRole("button");
    await expect(lastButtons).toHaveCount(2);
    await expect(lastButtons.first()).toHaveAccessibleName("Preview voice");
    await expect(lastButtons.last()).toHaveAccessibleName("Delete voice");
  }
  await expect(emptyState(page)).toHaveCount(0);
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

test("names Gemini voices with their style", async ({ page }) => {
  await createVoices([
    { voiceId: kore.id, model: geminiModel.name },
    { voiceId: puck.id, model: geminiModel.name, displayName: "Cheerful voice" },
  ]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name"]))
    .toEqual([{ Name: "Kore (Firm)" }, { Name: "Cheerful voice" }]);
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

test("shows no category for a Gemini voice", async ({ page }) => {
  await createVoices([{ voiceId: kore.id, model: geminiModel.name }]);

  await page.goto(address);

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Type"]))
    .toEqual([{ Name: "Kore (Firm)", Type: "" }]);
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
    { voiceId: puck.id, displayName: "Voice E", model: geminiModel.name },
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
      { Name: "Voice E", Model: "Gemini 3.1 Flash TTS" },
    ]);
});

test("placeholder rows stand in while the voices load", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  const answer = await holdBack(page, voicesAddress);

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

test("disables and enables a voice", async ({ page }) => {
  await createVoices([
    { voiceId: "voice-1", displayName: "Test Voice" },
    { voiceId: "voice-2", displayName: "Second Voice" },
  ]);
  const [testVoice, secondVoice] = await rememberedVoices();
  expect(testVoice).toMatchObject({ gender: "male", model: "eleven_v3", isEnabled: true });
  await page.goto(address);
  const row = voiceRow(page, "Test Voice");

  await disableSwitch(row).click();

  await expect(enableSwitch(row)).not.toBeChecked();
  await expect(disableSwitch(voiceRow(page, "Second Voice"))).toBeChecked();
  await expect.poll(rememberedVoices).toEqual([{ ...testVoice, isEnabled: false }, secondVoice]);

  await page.reload();
  await enableSwitch(row).click();

  await expect(disableSwitch(row)).toBeChecked();
  await expect.poll(rememberedVoices).toEqual([testVoice, secondVoice]);
});

test("the switch goes back when saving fails", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Test Voice" }]);
  const remembered = await rememberedVoices();
  const fail = await failChanges(page, voiceAddress);
  await page.goto(address);
  const row = voiceRow(page, "Test Voice");

  await disableSwitch(row).click();

  await expect(enableSwitch(row)).not.toBeChecked();

  fail();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(disableSwitch(row)).toBeChecked();
  expect(await rememberedVoices()).toEqual(remembered);
});

test("changes the gender of a voice", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Test Voice", isEnabled: false }]);
  const [testVoice] = await rememberedVoices();
  expect(testVoice).toMatchObject({ gender: "male", model: "eleven_v3" });
  await page.goto(address);
  const gender = genderChoice(voiceRow(page, "Test Voice"));
  await expect(gender).toHaveText("Male");

  await gender.click();
  await expect(page.getByRole("option")).toHaveText(["Male", "Female"]);
  await page.getByRole("option", { name: "Female", exact: true }).click();

  await expect(gender).toHaveText("Female");
  await expect.poll(rememberedVoices).toEqual([{ ...testVoice, gender: "female" }]);

  await page.reload();

  await expect(gender).toHaveText("Female");
});

test("the gender goes back when saving fails", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Test Voice" }]);
  const remembered = await rememberedVoices();
  const fail = await failChanges(page, voiceAddress);
  await page.goto(address);
  const gender = genderChoice(voiceRow(page, "Test Voice"));

  await chooseOption(page, gender, "Female");

  await expect(gender).toHaveText("Female");

  fail();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(gender).toHaveText("Male");
  expect(await rememberedVoices()).toEqual(remembered);
});

test("a stored voice without a gender needs one before it is used", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v3", gender: null }]);
  const [stored] = await rememberedVoices();
  expect(await voicesForAudio()).toEqual([]);

  await page.goto(address);

  const row = voiceRow(page, "Test Voice DE");
  const hint = row.getByText("Select before generating audio", { exact: true });
  await expect(hint).toBeVisible();
  await expect(genderChoice(row)).toHaveAccessibleDescription("Select before generating audio");
  await expect(disableSwitch(row)).toBeChecked();
  await expect(disableSwitch(row)).toBeDisabled();

  await chooseOption(page, genderChoice(row), "Female");

  await expect.poll(rememberedVoices).toEqual([{ ...stored, gender: "female" }]);
  await expect(hint).toHaveCount(0);
  await expect(disableSwitch(row)).toBeEnabled();

  await page.reload();

  await expect(genderChoice(row)).toHaveText("Female");
  expect(await voicesForAudio()).toEqual([
    {
      voiceId: testVoiceDe.id,
      language: "de",
      model: "eleven_v3",
      displayName: null,
      gender: "female",
      isEnabled: true,
    },
  ]);
});

test("disables a voice that is no longer offered", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: "retired-voice", displayName: "Retired Voice" }]);
  const [retiredVoice] = await rememberedVoices();
  await page.goto(address);
  const row = voiceRow(page, "Retired Voice");

  await disableSwitch(row).click();

  await expect.poll(rememberedVoices).toEqual([{ ...retiredVoice, isEnabled: false }]);
  await expect(enableSwitch(row)).not.toBeChecked();
  await expect(errorNotification(page)).toHaveCount(0);
});

test("deletes a voice", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Voice to Delete" }]);
  await page.goto(address);
  const button = deleteButton(voiceRow(page, "Voice to Delete"));

  await button.hover();

  await expect(page.getByText("Delete", { exact: true })).toBeVisible();

  await button.click();

  await expect(confirmation(page)).toBeVisible();
  await expect(
    confirmation(page).getByText('Delete voice "Voice to Delete" for German?', { exact: true }),
  ).toBeVisible();

  await answerButton(page, "Yes").click();

  await expect(emptyState(page)).toBeVisible();
  await expect(confirmation(page)).toHaveCount(0);
  await expect(voiceRow(page, "Voice to Delete")).toHaveCount(0);
  expect(await rememberedVoices()).toEqual([]);
});

test("answering No keeps the voice", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Voice to Delete" }]);
  const remembered = await rememberedVoices();
  await page.goto(address);

  await deleteButton(voiceRow(page, "Voice to Delete")).click();
  await answerButton(page, "No").click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect(voiceRow(page, "Voice to Delete")).toBeVisible();
  expect(await rememberedVoices()).toEqual(remembered);
});

test("deleting a voice already deleted in another tab is no error", async ({ context, page: firstTab }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Voice to Delete" }]);
  const secondTab = await context.newPage();
  for (const tab of [firstTab, secondTab]) {
    await tab.goto(address);
    await expect(voiceRow(tab, "Voice to Delete")).toBeVisible();
  }
  await deleteButton(voiceRow(firstTab, "Voice to Delete")).click();
  await answerButton(firstTab, "Yes").click();
  await expect(emptyState(firstTab)).toBeVisible();
  await expect(voiceRow(secondTab, "Voice to Delete")).toBeVisible();

  await deleteButton(voiceRow(secondTab, "Voice to Delete")).click();
  await answerButton(secondTab, "Yes").click();

  await expect(emptyState(secondTab)).toBeVisible();
  await expect(errorNotification(secondTab)).toHaveCount(0);
});

test("a voice stays when deleting fails", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "Voice to Delete" }]);
  const remembered = await rememberedVoices();
  await page.route(voiceAddress, (route) =>
    route.request().method() === "DELETE"
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  await page.goto(address);

  await deleteButton(voiceRow(page, "Voice to Delete")).click();
  await answerButton(page, "Yes").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(voiceRow(page, "Voice to Delete")).toBeVisible();
  expect(await rememberedVoices()).toEqual(remembered);
});

test("without voices the page offers to add one", async ({ page }) => {
  await page.goto(address);

  await expect(emptyState(page)).toBeVisible();
  await expect(emptyStateAddButton(page)).toBeVisible();
  expect((await edges(emptyStateAddButton(page))).top).toBeGreaterThanOrEqual((await edges(emptyState(page))).bottom);
  await expect(addVoiceButton(page)).toBeVisible();
  const [besideHeading, headingEdges] = [await edges(addVoiceButton(page)), await edges(heading(page))];
  expect(besideHeading.left).toBeGreaterThanOrEqual(headingEdges.right);
  expect(besideHeading.top).toBeLessThan(headingEdges.bottom);
  expect(besideHeading.bottom).toBeGreaterThan(headingEdges.top);

  await addVoiceButton(page).hover();

  await expect(page.getByText("Add voice", { exact: true })).toBeVisible();

  await emptyStateAddButton(page).click();

  await expect(addDialog(page)).toBeVisible();
  await expect(
    addDialog(page).getByRole("heading", { name: "Add Voice Configuration", exact: true }),
  ).toBeVisible();
});

test("offers the account's voices that speak German or Hungarian", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id }]);
  await openAddDialog(page);

  await dialogChoice(page, "Voice").click();

  await expect(page.getByRole("option")).toHaveText([
    "Test Voice DE default (German)",
    "Test Voice HU favorite (Hungarian)",
    "Multilingual Voice default (German, Hungarian)",
    "Label Voice (German)",
    ...geminiOptions,
  ]);
});

test("offers the 30 Gemini voices", async ({ page }) => {
  await openAddDialog(page);

  await dialogChoice(page, "Voice").click();

  await expect(page.getByRole("option")).toHaveText(geminiOptions);
});

test("choosing a voice fills in the details", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);
  await expect(dialogChoice(page, "Voice")).toBeEnabled();
  await expect(addDialog(page).getByRole("combobox")).toHaveCount(1);
  await expect(addDialog(page).getByRole("textbox")).toHaveCount(0);
  await expect(addDialog(page).getByRole("switch")).toHaveCount(0);
  await expect(dialogButton(page, "Add")).toBeDisabled();

  await chooseVoice(page, testVoiceDe);

  await expect(dialogChoice(page, "Voice")).toHaveText("Test Voice DE");
  await expect(dialogChoice(page, "Language")).toHaveText("German");
  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v4");
  await expect(displayNameField(page)).toHaveValue("Test Voice DE");
  await expect(dialogSwitch(page)).toBeChecked();
  await expect(dialogChoice(page, "Voice gender")).toHaveText("Not chosen");
  await expectOptions(page, "Voice gender", ["Male", "Female"]);
  await expectOptions(page, "Language", ["German"]);
  await expectOptions(page, "Model", ["Eleven v4 (default)", "Eleven v3", "Eleven Turbo v2.5"]);
});

test("changing the voice starts the details over", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);
  await chooseVoice(page, testVoiceDe);
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Male");
  await chooseOption(page, dialogChoice(page, "Model"), "Eleven v3");
  await displayNameField(page).fill("Morning voice");
  await expect(dialogChoice(page, "Voice gender")).toHaveText("Male");
  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v3");

  await chooseVoice(page, multilingualVoice);

  await expect(dialogChoice(page, "Voice gender")).toHaveText("Not chosen");
  await expect(dialogChoice(page, "Language")).toHaveText("Not chosen");
  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v4");
  await expect(displayNameField(page)).toHaveValue("Multilingual Voice");
  await expectOptions(page, "Language", ["German", "Hungarian"]);
});

test("changing to a Gemini voice changes the model", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);
  await chooseVoice(page, testVoiceDe);
  await chooseOption(page, dialogChoice(page, "Model"), "Eleven v3");
  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v3");

  await chooseVoice(page, kore);

  await expect(dialogChoice(page, "Model")).toHaveText("Gemini 3.1 Flash TTS");
  await expectOptions(page, "Model", ["Gemini 3.1 Flash TTS"]);
  await expect(dialogChoice(page, "Language")).toHaveText("Not chosen");
  await expectOptions(page, "Language", ["German", "Hungarian"]);
  await expect(dialogChoice(page, "Voice gender")).toHaveText("Not chosen");
  await expect(displayNameField(page)).toHaveValue("Kore (Firm)");

  await chooseVoice(page, testVoiceDe);

  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v4");
});

test("adds a voice", async ({ page }) => {
  await offerVoices(accountVoices);
  await page.goto(address);
  await expect(emptyState(page)).toBeVisible();

  await addVoiceButton(page).click();

  await expect(
    addDialog(page).getByRole("heading", { name: "Add Voice Configuration", exact: true }),
  ).toBeVisible();

  await chooseVoice(page, testVoiceDe);
  await chooseOption(page, dialogChoice(page, "Language"), "German");

  await expect(dialogButton(page, "Add")).toBeDisabled();

  await chooseOption(page, dialogChoice(page, "Voice gender"), "Male");
  await dialogButton(page, "Add").click();

  await expect(addDialog(page)).toHaveCount(0);
  await expect.poll(() => tableColumns(group(page, "German"), ["Name"])).toEqual([{ Name: "Test Voice DE" }]);
  expect(await rememberedVoices()).toEqual([
    {
      voiceId: testVoiceDe.id,
      language: "de",
      model: "eleven_v4",
      displayName: "Test Voice DE",
      gender: "male",
      isEnabled: true,
    },
  ]);

  await page.reload();

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Model", "Voice gender"]))
    .toEqual([{ Name: "Test Voice DE", Model: "Eleven v4", "Voice gender": "Male" }]);
});

test("adds a voice with other choices", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);

  await chooseVoice(page, multilingualVoice);
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Female");
  await expect(dialogButton(page, "Add")).toBeDisabled();
  await chooseOption(page, dialogChoice(page, "Language"), "Hungarian");
  await chooseOption(page, dialogChoice(page, "Model"), "Eleven v3");
  await displayNameField(page).fill("  Evening voice  ");
  await dialogSwitch(page).click();
  await dialogButton(page, "Add").click();

  await expect
    .poll(() => tableColumns(group(page, "Hungarian"), ["Name", "Model", "Voice gender"]))
    .toEqual([{ Name: "Evening voice", Model: "Eleven v3", "Voice gender": "Female" }]);
  await expect(enableSwitch(voiceRow(page, "Evening voice"))).not.toBeChecked();
  expect(await rememberedVoices()).toEqual([
    {
      voiceId: multilingualVoice.id,
      language: "hu",
      model: "eleven_v3",
      displayName: "Evening voice",
      gender: "female",
      isEnabled: false,
    },
  ]);
});

test("adds a voice without a display name", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);
  await chooseVoice(page, testVoiceDe);
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Male");

  await displayNameField(page).clear();
  await dialogButton(page, "Add").click();

  await expect.poll(() => tableColumns(group(page, "German"), ["Name"])).toEqual([{ Name: "Test Voice DE" }]);
  expect(await rememberedVoices()).toMatchObject([{ voiceId: testVoiceDe.id, displayName: null }]);
});

test("adds a Gemini voice", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);

  await chooseVoice(page, kore);
  await chooseOption(page, dialogChoice(page, "Language"), "German");
  await dialogChoice(page, "Model").click();

  await expect(page.getByRole("option")).toHaveText(["Gemini 3.1 Flash TTS"]);

  await page.getByRole("option", { name: "Gemini 3.1 Flash TTS", exact: true }).click();
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Female");
  await dialogButton(page, "Add").click();

  await expect(addDialog(page)).toHaveCount(0);
  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Model"]))
    .toEqual([{ Name: "Kore (Firm)", Model: "Gemini 3.1 Flash TTS" }]);
  expect(await rememberedVoices()).toEqual([
    {
      voiceId: "Kore",
      language: "de",
      model: "gemini-3.1-flash-tts-preview",
      displayName: "Kore (Firm)",
      gender: "female",
      isEnabled: true,
    },
  ]);
});

test("cancelling adds nothing", async ({ page }) => {
  await offerVoices(accountVoices);
  await openAddDialog(page);
  await chooseVoice(page, testVoiceDe);
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Male");
  await expect(dialogButton(page, "Add")).toBeEnabled();

  await dialogButton(page, "Cancel").click();

  await expect(addDialog(page)).toHaveCount(0);
  await expect(emptyState(page)).toBeVisible();
  expect(await rememberedVoices()).toEqual([]);
});

test("reports that adding failed", async ({ page }) => {
  await offerVoices(accountVoices);
  await page.route(voicesAddress, (route) =>
    route.request().method() === "POST"
      ? route.fulfill({ status: 503, json: { error: "Service unavailable" } })
      : route.fallback(),
  );
  await openAddDialog(page);
  await chooseVoice(page, testVoiceDe);
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Male");

  await dialogButton(page, "Add").click();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(addDialog(page)).toHaveCount(0);
  await expect(emptyState(page)).toBeVisible();
  expect(await rememberedVoices()).toEqual([]);
});

test("refuses the same voice for the same language and model", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v4" }]);
  const remembered = await rememberedVoices();
  await openAddDialog(page);

  await chooseVoice(page, testVoiceDe);
  await expect(dialogChoice(page, "Language")).toHaveText("German");
  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v4");
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Female");
  await dialogButton(page, "Add").click();

  await expect(errorNotification(page)).toHaveText(
    /An error occurred\.\s*This voice has already been added for this language and model/,
  );
  await expect.poll(() => tableColumns(group(page, "German"), ["Name"])).toEqual([{ Name: "Test Voice DE" }]);
  expect(await rememberedVoices()).toEqual(remembered);
});

test("adds the same voice with another model", async ({ page }) => {
  await offerVoices(accountVoices);
  await createVoices([{ voiceId: testVoiceDe.id, model: "eleven_v3" }]);
  await openAddDialog(page);

  await chooseVoice(page, testVoiceDe);
  await expect(dialogChoice(page, "Language")).toHaveText("German");
  await expect(dialogChoice(page, "Model")).toHaveText("Eleven v4");
  await chooseOption(page, dialogChoice(page, "Voice gender"), "Male");
  await dialogButton(page, "Add").click();

  await expect
    .poll(() => tableColumns(group(page, "German"), ["Name", "Model"]))
    .toEqual([
      { Name: "Test Voice DE", Model: "Eleven v3" },
      { Name: "Test Voice DE", Model: "Eleven v4" },
    ]);
});

test("front audio is on until it is turned off", async ({ page }) => {
  await page.goto(address);

  await expect(emptyState(page)).toBeVisible();
  await expect(frontAudioSwitch(page)).toBeChecked();
  expect((await edges(frontAudioSwitch(page))).bottom).toBeLessThanOrEqual((await edges(emptyState(page))).top);
});

test("shows above the voices that front audio is off", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await setFrontAudio(false);

  await page.goto(address);

  await expect(languageHeading(page, "German")).toBeVisible();
  await expect(frontAudioSwitch(page)).not.toBeChecked();
  expect((await edges(frontAudioSwitch(page))).bottom).toBeLessThanOrEqual(
    (await edges(languageHeading(page, "German"))).top,
  );
});

test("the front audio switch fits a phone screen", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto(address);

  await expect(germanVoice(page)).toBeVisible();
  await expectWithinScreenWidth(page, [frontAudioSwitch(page), page.getByText("Front audio", { exact: true })]);
  await expectNoSidewaysScrolling(page);
});

test("front audio stays off", async ({ page }) => {
  await page.goto(address);

  await frontAudioSwitch(page).click();

  await expect(frontAudioSwitch(page)).not.toBeChecked();
  await expect.poll(rememberedFrontAudio).toBe(1);

  await page.reload();

  await expect(frontAudioSwitch(page)).not.toBeChecked();
});

test("turns front audio on again", async ({ page }) => {
  await setFrontAudio(false);
  await page.goto(address);
  await expect(frontAudioSwitch(page)).not.toBeChecked();

  await frontAudioSwitch(page).click();
  await expect.poll(rememberedFrontAudio).toBe(0);
  await page.reload();

  await expect(frontAudioSwitch(page)).toBeChecked();
  expect(await rememberedFrontAudio()).toBe(0);
});

test("turning front audio off changes no voice, card or audio", async ({ page }) => {
  await createVoices([{ voiceId: testVoiceHu.id, language: "hu", displayName: "Hungarian Voice" }]);
  const voices = await rememberedVoices();
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createWithAudio({ id: "haus-haz", word: "Haus", hungarian: "ház" });
  const audio = await cardAudio("haus-haz");
  expect(audio.map(({ text }) => text)).toEqual(["Haus", "ház"]);
  await page.goto(address);

  await frontAudioSwitch(page).click();

  await expect(frontAudioSwitch(page)).not.toBeChecked();
  await expect.poll(rememberedFrontAudio).toBe(1);
  await expect(disableSwitch(voiceRow(page, "Hungarian Voice"))).toBeChecked();
  expect(await rememberedVoices()).toEqual(voices);
  expect(await readiness("haus-haz")).toBe("READY");
  expect(await cardAudio("haus-haz")).toEqual(audio);
  for (const { sound } of audio) {
    expect(await playableSeconds(page, sound)).toBeGreaterThan(0);
  }
});

test("the front audio switch goes back when saving fails", async ({ page }) => {
  const fail = await failChanges(page, frontAudioAddress);
  await page.goto(address);

  await frontAudioSwitch(page).click();

  await expect(frontAudioSwitch(page)).not.toBeChecked();

  fail();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(frontAudioSwitch(page)).toBeChecked();
  expect(await rememberedFrontAudio()).toBeUndefined();
});

test("the front audio switch appears once the choice is known", async ({ page }) => {
  await setFrontAudio(false);
  const answer = await holdBack(page, frontAudioAddress);

  await page.goto(address);

  await expect(heading(page)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  await expect(frontAudioSwitch(page)).toHaveCount(0);

  answer();

  await expect(frontAudioSwitch(page)).not.toBeChecked();
});

test("a front audio choice that fails to load leaves the voices", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await page.route(frontAudioAddress, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(address);

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(germanVoice(page)).toBeVisible();
  await expect(frontAudioSwitch(page)).toHaveCount(0);
});

for (const choice of ["off", "on"]) {
  test(`setting up keeps front audio ${choice}`, async ({ page }) => {
    await setFrontAudio(choice === "on");
    await forgetFrontAudioSetup();
    await restart("server");

    await page.goto(address);

    await expect(frontAudioSwitch(page)).toBeChecked({ checked: choice === "on" });
  });
}

test("shows the audio rate limit without voices", async ({ page }) => {
  await setAudioLimits({ perMinute: 20 });

  await page.goto(address);

  await expect(perMinuteField(page)).toHaveValue("20");
  await expectLabelled(page, perMinuteField(page), "Requests per minute");
  await expect(limitsHeading(page)).toBeVisible();
  await expect(emptyState(page)).toBeVisible();
  expect((await edges(limitsHeading(page))).bottom).toBeLessThanOrEqual((await edges(emptyState(page))).top);
});

test("shows the audio max concurrent requests above the voices", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await setAudioLimits({ maxConcurrent: 5 });

  await page.goto(address);

  await expect(maxConcurrentField(page)).toHaveValue("5");
  await expectLabelled(page, maxConcurrentField(page), "Max concurrent requests");
  await expect(languageHeading(page, "German")).toBeVisible();
  expect((await edges(maxConcurrentField(page))).bottom).toBeLessThanOrEqual(
    (await edges(languageHeading(page, "German"))).top,
  );
});

test("shows the audio daily limit", async ({ page }) => {
  await setAudioLimits({ daily: 100 });

  await page.goto(address);

  await expect(dailyField(page)).toHaveValue("100");
  await expectLabelled(page, dailyField(page), "Daily limit (0 = no limit)");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("the audio limits fit a phone screen", async ({ page }) => {
    await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);

    await page.goto(address);

    await expect(germanVoice(page)).toBeVisible();
    await expectWithinScreenWidth(page, [
      limitsHeading(page),
      page.getByText("Requests per minute", { exact: true }),
      perMinuteField(page),
      page.getByText("Max concurrent requests", { exact: true }),
      maxConcurrentField(page),
      page.getByText("Daily limit (0 = no limit)", { exact: true }),
      dailyField(page),
    ]);
    await expectNoSidewaysScrolling(page);
  });
});

test("a newly set up product reads three texts at a time", async ({ page }) => {
  await forgetLimits();
  await forgetLimitSetup();
  await restart("server");

  await page.goto(address);

  await expectLimits(page, { perMinute: 0, maxConcurrent: 3, daily: 0 });
});

test("setting up keeps the audio limits already stored", async ({ page }) => {
  await setAudioLimits({ perMinute: 20, maxConcurrent: 0, daily: 100 });
  await forgetLimitSetup();
  await restart("server");

  await page.goto(address);

  await expectLimits(page, { perMinute: 20, maxConcurrent: 0, daily: 100 });
});

test("the audio limits appear once they are known", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await setAudioLimits({ daily: 100 });
  const answer = await holdBack(page, limitsAddress);

  await page.goto(address);

  await expect(germanVoice(page)).toBeVisible();
  await expect(frontAudioSwitch(page)).toBeVisible();
  await expect(page.getByRole("spinbutton")).toHaveCount(0);

  answer();

  await expect(dailyField(page)).toHaveValue("100");
});

test("audio limits that fail to load leave the voices alone", async ({ page }) => {
  await createVoices([{ voiceId: "voice-1", displayName: "German Voice" }]);
  await page.route(limitsAddress, (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }));

  await page.goto(address);

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expect(germanVoice(page)).toBeVisible();
  await expect(frontAudioSwitch(page)).toBeVisible();
  await expect(page.getByRole("spinbutton")).toHaveCount(0);
});

test("changes only the audio rate limit", async ({ page }) => {
  const imageLimits = { "image-per-minute": 6, "image-max-concurrent": 2, "image-daily-limit": 20 };
  await setAudioLimits({ perMinute: 12, maxConcurrent: 3, daily: 40 });
  await setImageLimits({ perMinute: 6, maxConcurrent: 2, daily: 20 });
  await page.goto(address);

  await enter(perMinuteField(page), "25");

  await expect
    .poll(storedLimits)
    .toEqual({ "audio-per-minute": 25, "audio-max-concurrent": 3, "audio-daily-limit": 40, ...imageLimits });

  await page.reload();

  await expectLimits(page, { perMinute: 25, maxConcurrent: 3, daily: 40 });
});

test("Enter saves the audio max concurrent requests", async ({ page }) => {
  await setAudioLimits({ maxConcurrent: 3 });
  await page.goto(address);

  await maxConcurrentField(page).fill("6");
  await maxConcurrentField(page).press("Enter");

  await expect.poll(storedLimits).toEqual({ "image-per-minute": 0, "audio-max-concurrent": 6 });
  await expect(maxConcurrentField(page)).toHaveValue("6");
});

test("changes the audio daily limit", async ({ page }) => {
  await setAudioLimits({ daily: 0 });
  await page.goto(address);

  await enter(dailyField(page), "75");

  await expect.poll(storedLimits).toEqual({ "image-per-minute": 0, "audio-daily-limit": 75 });
  await expect(dailyField(page)).toHaveValue("75");
});

test("audio limits changed in quick succession all take effect", async ({ page }) => {
  await setAudioLimits({ perMinute: 12, maxConcurrent: 3, daily: 0 });
  const stored = await storedLimits();
  await page.goto(address);
  await expectLimits(page, { perMinute: 12, maxConcurrent: 3, daily: 0 });
  const answer = await holdBack(page, limitsAddress);
  const saved: number[] = [];
  page.on("response", (response) => {
    if (response.request().method() === "PUT" && limitsAddress.test(response.url())) saved.push(response.status());
  });

  await enter(perMinuteField(page), "25");
  await enter(maxConcurrentField(page), "6");
  await enter(dailyField(page), "75");
  await enter(perMinuteField(page), "30");

  await expectLimits(page, { perMinute: 30, maxConcurrent: 6, daily: 75 });
  expect(await storedLimits()).toEqual(stored);

  answer();
  await expect.poll(() => saved).toEqual([204, 204, 204, 204]);
  await page.reload();

  await expectLimits(page, { perMinute: 30, maxConcurrent: 6, daily: 75 });
});

test("an audio limit goes back when saving fails", async ({ page }) => {
  await setAudioLimits({ perMinute: 12, daily: 40 });
  const stored = await storedLimits();
  const fail = await failChanges(page, limitsAddress);
  await page.goto(address);

  await enter(dailyField(page), "75");

  await expect(dailyField(page)).toHaveValue("75");

  fail();

  await expect(errorNotification(page)).toHaveText(/An error occurred\.\s*Service unavailable/);
  await expectLimits(page, { perMinute: 12, maxConcurrent: 3, daily: 40 });
  expect(await storedLimits()).toEqual(stored);
});

test("an empty or negative audio limit goes back without being saved", async ({ page }) => {
  await setAudioLimits({ daily: 40 });
  const stored = await storedLimits();
  const saves: (string | null)[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT") saves.push(request.postData());
  });
  await page.goto(address);

  await enter(dailyField(page), "");

  await expect(dailyField(page)).toHaveValue("40");

  await enter(dailyField(page), "-1");

  await expect(dailyField(page)).toHaveValue("40");
  expect(saves).toEqual([]);
  expect(await storedLimits()).toEqual(stored);
  await expect(errorNotification(page)).toHaveCount(0);
});

test("decimals of an audio limit are dropped", async ({ page }) => {
  await setAudioLimits({ perMinute: 12 });
  await page.goto(address);

  await enter(perMinuteField(page), "25.7");

  await expect(perMinuteField(page)).toHaveValue("25");
  await expect.poll(storedLimits).toEqual({ "image-per-minute": 0, "audio-per-minute": 25 });
});
