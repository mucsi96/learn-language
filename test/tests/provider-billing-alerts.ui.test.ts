import type { Locator, Page } from "@playwright/test";
import {
  acceptWork,
  answerDrafts,
  answerScenes,
  answerSpeech,
  findNoSpeakers,
  makePictures,
  offerVoices,
  type Refusal,
  refuseWork,
} from "../ai.ts";
import { edges, expectNoSidewaysScrolling, expectPageFillsScreen, expectWithinScreenWidth } from "../app.ts";
import {
  closeDialog,
  createReviewed,
  generateAudio,
  generateButton,
  mark,
  notification,
  reviewAddress,
} from "../audio-making.ts";
import { signInAsReader } from "../auth.ts";
import { createGrammarCard, createSentenceCard, createVocabularyCard } from "../cards.ts";
import {
  billingIssues,
  createBillingIssue,
  createSource,
  createVoices,
  enableModels,
  getCard,
  setBillingTimes,
  setImageCounts,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  billingAlert,
  billingAlertHeadings,
  billingLink,
  type BillingProvider,
  billingReason,
  billingRefusals,
  geminiRefusal,
  openAiRefusal,
  otherFailures,
  resolveButton,
} from "../provider-billing.ts";
import { geminiModel, kore, testVoiceDe } from "../voices.ts";

const billingRequest = "**/api/provider-billing-issues";
const resolveRequest = "**/api/provider-billing-issues/*";

/** The line that says that the billing status could not be checked. */
const failedCheck = (page: Page) =>
  page.getByRole("status").filter({ hasText: /^Could not check AI billing status\.$/ });
const retryButton = (page: Page) => page.getByRole("button", { name: "Retry billing status", exact: true });

const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");

/** The dialog that shows the progress of completing drafts. */
const progressDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Cards", exact: true });

/** What each provider refuses in these tests: a model that translates, or a voice. */
const refusedWork: Record<BillingProvider, string> = {
  OpenAI: "gpt-5.6-sol",
  Anthropic: "claude-sonnet-5",
  xAI: "grok-4.6",
  "Google Gemini": "gemini-3.1-pro-preview",
  ElevenLabs: testVoiceDe.id,
};

/** The reason the app gives when every model failed for ordinary reasons, with `primary` as the primary one. */
const allFailed = (primary: string) => `Primary model ${primary} failed and no other models succeeded`;

/** The reason the app gives when the work of `refusedWork` fails for an ordinary reason. */
const ordinaryReason: Record<BillingProvider, string> = {
  OpenAI: allFailed(refusedWork.OpenAI),
  Anthropic: allFailed(refusedWork.Anthropic),
  xAI: allFailed(refusedWork.xAI),
  "Google Gemini": allFailed(refusedWork["Google Gemini"]),
  ElevenLabs: "Audio generation failed",
};

/** The page where each provider's billing is set right. */
const billingPages: Record<BillingProvider, string> = {
  OpenAI: "https://platform.openai.com/settings/organization/billing/",
  Anthropic: "https://platform.claude.com/settings/billing",
  xAI: "https://console.x.ai/team/default/billing",
  "Google Gemini": "https://aistudio.google.com/usage?tab=billing",
  ElevenLabs: "https://elevenlabs.io/app/subscription",
};

/** The Gemini voice Kore, as a German voice of the learner. */
const koreVoice = { voiceId: kore.id, model: geminiModel.name, gender: "female" } as const;

/** How Google refuses work once a quota is used up, which can be a temporary limit. */
const usedUpQuota = geminiRefusal(
  429,
  "RESOURCE_EXHAUSTED",
  "You exceeded your current quota, please check your plan and billing details. Retry in 30 seconds.",
);

/** The refusals that "names the provider whose chat model was refused" checks, and more than the alert. */
const refusedChats = [
  { provider: "Anthropic", reason: "low credit balance" },
  { provider: "xAI", reason: "no credits yet" },
  { provider: "Google Gemini", reason: "billing disabled" },
] as const;

for (const [provider, refusals] of Object.entries(billingRefusals) as [BillingProvider, Record<string, Refusal>][]) {
  for (const [reason, refusal] of Object.entries(refusals)) {
    if (refusedChats.some((chat) => chat.provider === provider && chat.reason === reason)) continue;

    test(`a refusal raises one alert: ${provider}, ${reason}`, async ({ page }) => {
      await arrangeWork(provider);
      await refuseWork(refusedWork[provider], refusal);

      await failWork(page, provider, billingReason(provider));

      await page.reload();
      await expect(billingAlertHeadings(page)).toHaveText([`${provider} billing needs attention`]);
    });
  }
}

for (const { provider, reason } of refusedChats) {
  test(`names the provider whose chat model was refused: ${provider}, ${reason}`, async ({ page }) => {
    const refusals: Record<string, Refusal> = billingRefusals[provider];
    await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
    await findNoSpeakers();
    await arrangeWork(provider);
    await refuseWork(refusedWork[provider], refusals[reason]);

    await failWork(page, provider, billingReason(provider));

    await expectOnlyAlertUntilResolved(page, provider);
  });
}

for (const { provider, reason, voice } of [
  { provider: "Google Gemini", reason: "billing disabled", voice: koreVoice },
  { provider: "ElevenLabs", reason: "quota_exceeded", voice: { voiceId: testVoiceDe.id } },
  { provider: "ElevenLabs", reason: "payment required", voice: { voiceId: testVoiceDe.id } },
] as const) {
  test(`names the provider whose voice was refused: ${provider}, ${reason}`, async ({ page }) => {
    const refusals: Record<string, Refusal> = billingRefusals[provider];
    await arrangeReading(voice);
    await refuseWork(voice.voiceId, refusals[reason]);

    await failReading(page, billingReason(provider));

    await expectOnlyAlertUntilResolved(page, provider);
  });
}

test("names Google Gemini when its voice refuses a preview", async ({ page }) => {
  await arrangeReading(koreVoice);
  await refuseWork(kore.id, billingRefusals["Google Gemini"]["billing disabled"]);
  await page.clock.install();
  await openWithoutTrouble(page, "/settings/voices", previewedWord(page));
  await stopRegularChecks(page);

  await previewButton(page).click();

  await expectAlertAtOnce(page, "Google Gemini");
  await expect(billingAlertHeadings(page)).toHaveText(["Google Gemini billing needs attention"]);
  await expect(notifications(page)).toHaveText([failureNotice(billingReason("Google Gemini"))]);
});

test("names only the provider with billing trouble", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "grok-4.6", task: "TRANSLATION" },
  ]);
  await findNoSpeakers();
  await createDraft("gehen", "Ich gehe.");
  const message = "Rate limit reached for requests per minute. Please try again later.";
  // Only translating, which leaves OpenAI to classify. What is arranged for a model comes first.
  await refuseWork("hungarian", openAiRefusal(429, "requests", "rate_limit_exceeded", message));
  await refuseWork("grok-4.6", billingRefusals.xAI["no credits yet"]);

  await completeDraft(page);
  await expectDraftFailed(page, "gehen", billingReason("xAI"));
  await closeProgress(page);

  await expect(billingAlertHeadings(page)).toHaveText(["xAI billing needs attention"]);
  expect(await billingIssues()).toEqual([expect.objectContaining({ provider: "XAI" })]);
});

test("refusing the list of voices raises the alert", async ({ page }) => {
  await page.clock.install();
  const heading = (name: string) => page.getByRole("heading", { level: 1, name, exact: true });
  await openWithoutTrouble(page, "/settings/data-models", heading("Data Models"));
  await stopRegularChecks(page);
  // Only now: the server checks the voices by itself, which could raise the alert before.
  await refuseWork("voices", billingRefusals.ElevenLabs.quota_exceeded);

  await page
    .getByRole("navigation", { name: "Settings navigation", exact: true })
    .getByRole("link", { name: "Voices", exact: true })
    .click();

  await expectAlertAtOnce(page, "ElevenLabs");
  await expect(heading("Voice")).toBeVisible();
  await expect(notifications(page)).toHaveText(failureNotice(billingReason("ElevenLabs")));
});

test("temporary rate limiting raises no alert", async ({ page }) => {
  await arrangeWork("OpenAI");
  const message = "Rate limit reached for requests per minute. Please try again later.";
  await refuseWork("gpt-5.6-sol", openAiRefusal(429, "requests", "rate_limit_exceeded", message));

  await failWork(page, "OpenAI", ordinaryReason.OpenAI);

  expect(await billingIssues()).toEqual([]);
  await openSourcesAndExpectNoAlert(page);
  await reloadAndExpectNoAlert(page);
});

test("a used-up quota of Google Gemini raises no alert: translating", async ({ page }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true }]);
  await findNoSpeakers();
  await arrangeWork("Google Gemini");
  await refuseWork(refusedWork["Google Gemini"], usedUpQuota);

  await failWork(page, "Google Gemini", ordinaryReason["Google Gemini"]);

  expect(await billingIssues()).toEqual([]);
  await openSourcesAndExpectNoAlert(page);
  await reloadAndExpectNoAlert(page);
});

test("a used-up quota of Google Gemini raises no alert: reading aloud", async ({ page }) => {
  await arrangeReading(koreVoice);
  await refuseWork(kore.id, usedUpQuota);

  await failReading(page, "Audio generation failed");

  expect(await billingIssues()).toEqual([]);
  await openWithoutTrouble(page, reviewAddress, generateButton(page));
});

for (const [provider, failures] of Object.entries(otherFailures) as [BillingProvider, Refusal[]][]) {
  test(`other failures of ${provider} raise no alert`, async ({ page }) => {
    await arrangeWork(provider);
    for (const failure of failures) {
      await refuseWork(refusedWork[provider], failure);

      await failWork(page, provider, ordinaryReason[provider]);

      expect(await billingIssues()).toEqual([]);
      await expect(billingAlertHeadings(page)).toHaveCount(0);
      await openSourcesAndExpectNoAlert(page);
      await reloadAndExpectNoAlert(page);
    }
  });
}

for (const { work, refused } of [
  { work: "describing the scene", refused: "gpt-5.6-sol" },
  { work: "drawing the picture", refused: "gpt-image-2.6-sunburst" },
]) {
  test(`an alert stays until it is resolved: ${work}`, async ({ page }) => {
    await arrangePictureWork("gpt-5.6-sol");
    await answerScenes(["A woman asks a conductor beside a waiting train"]);
    await refuseWork(refused, billingRefusals.OpenAI.insufficient_quota);
    const alert = billingAlert(page, "OpenAI");
    await page.clock.install();
    await openEditCardWithoutTrouble(page);
    await stopRegularChecks(page);

    await addPictureButton(page).click();

    await expectAlertAtOnce(page);
    await expect(billingLink(alert, "OpenAI")).toBeVisible();
    await expect(alert).toContainText("AI operations using OpenAI may fail until this is resolved.");

    await page.clock.resume();
    await page.reload();
    await expect(alert).toBeVisible();
    await page.goto("/sources");
    await expect(alert).toBeVisible();

    await resolveButton(alert).click();
    await expect(alert).toHaveCount(0);
    await reloadAndExpectNoAlert(page);

    await openEditCardWithoutTrouble(page);
    await addPictureButton(page).click();
    await expect(alert).toBeVisible();
  });
}

for (const { provider, refusal } of [
  { provider: "xAI", refusal: billingRefusals.xAI["no credits yet"] },
  { provider: "Google Gemini", refusal: billingRefusals["Google Gemini"]["billing disabled"] },
] as const) {
  test(`raises the alert of the provider that refused the scene: ${provider}`, async ({ page }) => {
    await arrangePictureWork(refusedWork[provider]);
    await refuseWork(refusedWork[provider], refusal);
    await page.clock.install();
    await openEditCardWithoutTrouble(page);
    await stopRegularChecks(page);

    await addPictureButton(page).click();

    await expectAlertAtOnce(page, provider);
    await expect(billingAlertHeadings(page)).toHaveText([`${provider} billing needs attention`]);
  });
}

test("a later success does not hide the alert", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "CLASSIFICATION", primary: true },
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
  ]);
  await findNoSpeakers();
  await createDraft("abfahren", "Wann fährt der Zug ab?");
  await refuseWork("gpt-5.6-sol", billingRefusals.OpenAI.insufficient_quota);
  await completeDraft(page);
  await expectDraftFailed(page, "abfahren", billingReason("OpenAI"));
  await closeProgress(page);

  await page.reload();

  await expect(billingAlert(page, "OpenAI")).toBeVisible();

  await acceptWork("gpt-5.6-sol");
  await answerDrafts({ hungarian: { "Wann fährt der Zug ab?": "Mikor indul a vonat?" } });
  await completeDraft(page);
  await expect(notifications(page).filter({ hasText: "1 card(s) completed" })).toBeVisible();
  await closeProgress(page);
  const checked = page.waitForResponse(billingRequest);
  await page.reload();
  await (await checked).finished();

  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  expect(await getCard("abfahren")).toMatchObject({
    readiness: "IN_REVIEW",
    data: { examples: [{ de: "Wann fährt der Zug ab?", translation: { hu: "Mikor indul a vonat?" } }] },
  });
});

test("raises the alert when another model takes over", async ({ page }) => {
  await enableModels([
    { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
    { model: "claude-sonnet-5", task: "TRANSLATION" },
    { model: "gemini-3.1-pro-preview", task: "CLASSIFICATION", primary: true },
  ]);
  await findNoSpeakers();
  await createDraft("gehen", "Ich gehe.");
  await refuseWork("gpt-5.6-sol", billingRefusals.OpenAI.insufficient_quota);
  await answerDrafts({ hungarian: { "Ich gehe.": "Megyek." } }, "claude-sonnet-5");

  await completeDraftAndExpectAlertAtOnce(page, "grammatik");

  expect(await getCard("gehen")).toMatchObject({
    readiness: "IN_REVIEW",
    data: { examples: [{ de: "Ich gehe.", translation: { hu: "Megyek." } }] },
  });
});

test("raises the alert when a card is completed without its picture", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([
    { model: "claude-sonnet-5", task: "CLASSIFICATION", primary: true },
    { model: "claude-sonnet-5", task: "IMAGE_DESCRIPTION", primary: true },
  ]);
  await findNoSpeakers();
  await createSource({ id: "saetze", name: "Sätze", languageLevel: "A1", cardTypes: "SPEECH" });
  await createSentenceCard({
    id: "tag",
    sourceId: "saetze",
    readiness: "DRAFT",
    german: "Guten Tag!",
    hungarian: "Jó napot!",
    english: "Good day!",
  });
  await answerScenes(["A shopkeeper greets a customer"]);
  await refuseWork("gpt-image-2.6-flare", billingRefusals.OpenAI.insufficient_quota);
  const draft = await getCard("tag");

  await completeDraftAndExpectAlertAtOnce(page, "saetze");

  // Nothing but the readiness has changed, so the card has no pictures.
  expect(await getCard("tag")).toEqual({ ...draft, readiness: "IN_REVIEW" });
});

test("providers are resolved independently", async ({ page }) => {
  await enableModels([{ model: "claude-sonnet-5", task: "TRANSLATION", primary: true }]);
  await createDraft("abfahren", "Wann fährt der Zug ab?");
  await arrangeWork("ElevenLabs");
  await refuseWork("claude-sonnet-5", billingRefusals.Anthropic["low credit balance"]);
  await refuseWork(testVoiceDe.id, billingRefusals.ElevenLabs.quota_exceeded);
  await page.clock.install();
  await completeDraft(page);
  await expectDraftFailed(page, "abfahren", billingReason("Anthropic"));
  await closeProgress(page);

  await openVoicesPage(page);
  await expect(billingAlertHeadings(page)).toHaveText(["Anthropic billing needs attention"]);
  await stopRegularChecks(page);
  await previewButton(page).click();

  await expectAlertAtOnce(page, "ElevenLabs");
  await expect(billingAlertHeadings(page)).toHaveText([
    "Anthropic billing needs attention",
    "ElevenLabs billing needs attention",
  ]);

  await page.clock.resume();
  await resolveButton(billingAlert(page, "Anthropic")).click();

  await expect(billingAlertHeadings(page)).toHaveText(["ElevenLabs billing needs attention"]);
  await page.reload();
  await expect(billingAlertHeadings(page)).toHaveText(["ElevenLabs billing needs attention"]);
});

test.describe("in Budapest", () => {
  test.use({ timezoneId: "Europe/Budapest" });

  test("tells what is wrong and when it was last reported", async ({ page }) => {
    await createBillingIssue({
      provider: "OPENAI",
      first: new Date("2026-03-04T08:00:00+01:00"),
      last: new Date("2026-03-05T14:30:00+01:00"),
    });

    await page.goto("/");

    const alert = billingAlert(page, "OpenAI");
    await expect(
      alert.getByRole("heading", { name: "OpenAI billing needs attention", exact: true }),
    ).toBeVisible();
    for (const text of [
      "OpenAI reported an API credit or billing problem. Review credits, payment settings and spending limits, then retry the failed operation.",
      "AI operations using OpenAI may fail until this is resolved.",
      "Last reported Mar 5, 2026, 2:30:00 PM. This alert stays visible across visits until marked resolved.",
    ]) {
      await expect(alert.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(billingLink(alert, "OpenAI")).toBeVisible();
    await expect(resolveButton(alert)).toBeVisible();
  });

  test("repeated trouble renews the alert in its place", async ({ page }) => {
    await enableModels([
      { model: "gpt-5.6-sol", task: "TRANSLATION", primary: true },
      { model: "claude-sonnet-5", task: "TRANSLATION" },
      { model: "gemini-3.1-pro-preview", task: "IMAGE_DESCRIPTION", primary: true },
    ]);
    await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
    await createDraft("abfahren", "Wann fährt der Zug ab?");

    // The product takes the time of each refusal from its own clock, so it is moved to that of the scenario.
    await refuseWork("gpt-5.6-sol", billingRefusals.OpenAI.insufficient_quota);
    await completeDraft(page);
    await expectDraftFailed(page, "abfahren", billingReason("OpenAI"));
    const began = new Date("2026-03-05T14:30:00+01:00");
    await setBillingTimes("OPENAI", { first: began, last: began });
    const [first] = await billingIssues();

    await acceptWork("gpt-5.6-sol");
    await refuseWork("claude-sonnet-5", billingRefusals.Anthropic["low credit balance"]);
    await completeDraft(page);
    await expectDraftFailed(page, "abfahren", billingReason("Anthropic"));
    const later = new Date("2026-03-05T14:35:00+01:00");
    await setBillingTimes("ANTHROPIC", { first: later, last: later });

    await answerScenes(["A train leaves the station."]);
    await refuseWork("gpt-image-2.6-flare", billingRefusals.OpenAI.insufficient_quota);
    await makePictures("Wann fährt der Zug ab?");
    const openAi = async () => (await billingIssues()).find(({ provider }) => provider === "OPENAI");
    await expect.poll(async () => (await openAi())?.occurrenceId).not.toBe(first.occurrenceId);
    const renewed = await openAi();
    expect(renewed?.first).toEqual(began);
    expect(renewed?.last.getTime()).toBeGreaterThan(began.getTime());
    await setBillingTimes("OPENAI", { last: new Date("2026-03-05T14:40:00+01:00") });

    await page.goto("/");

    await expect(billingAlertHeadings(page)).toHaveText([
      "OpenAI billing needs attention",
      "Anthropic billing needs attention",
    ]);
    await expect(billingAlert(page, "OpenAI")).toContainText("Last reported Mar 5, 2026, 2:40:00 PM.");
    await expect(billingAlert(page, "Anthropic")).toContainText("Last reported Mar 5, 2026, 2:35:00 PM.");
  });

  test("chat and audio of Google share one alert", async ({ page }) => {
    await arrangeWork("Google Gemini");
    await arrangeReading(koreVoice);
    for (const work of [refusedWork["Google Gemini"], kore.id]) {
      await refuseWork(work, billingRefusals["Google Gemini"]["billing disabled"]);
    }

    // The product takes the time of each refusal from its own clock, so it is moved to that of the scenario.
    await failWork(page, "Google Gemini", billingReason("Google Gemini"));
    const translated = new Date("2026-03-05T14:30:00+01:00");
    await setBillingTimes("GOOGLE", { first: translated, last: translated });
    const [first] = await billingIssues();

    await openVoicesPage(page);
    await previewButton(page).click();
    await expect(notifications(page)).toHaveText(failureNotice(billingReason("Google Gemini")));
    const issues = await billingIssues();
    expect(issues).toEqual([expect.objectContaining({ provider: "GOOGLE", first: translated })]);
    expect(issues[0].occurrenceId).not.toBe(first.occurrenceId);
    await setBillingTimes("GOOGLE", { last: new Date("2026-03-05T14:40:00+01:00") });

    await page.goto("/");

    await expect(billingAlertHeadings(page)).toHaveText(["Google Gemini billing needs attention"]);
    await expect(billingAlert(page, "Google Gemini")).toContainText("Last reported Mar 5, 2026, 2:40:00 PM.");
  });

  test("resolving an older occurrence keeps a newer one", async ({ page }) => {
    await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T14:30:00+01:00") });
    const alert = billingAlert(page, "OpenAI");
    await page.goto("/sources");
    await expect(alert).toContainText("Last reported Mar 5, 2026, 2:30:00 PM.");
    await holdBackChecks(page);
    await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T14:31:00+01:00") });

    await resolveButton(alert).click();

    await expect(alert).toContainText("Last reported Mar 5, 2026, 2:31:00 PM.");
    await page.unroute(billingRequest);
    await page.reload();
    await expect(alert).toContainText("Last reported Mar 5, 2026, 2:31:00 PM.");

    await resolveButton(alert).click();

    await expect(alert).toHaveCount(0);
    await reloadAndExpectNoAlert(page);
  });
});

test("links to the billing page of every provider", async ({ page }) => {
  await createBillingIssue({
    provider: "OPENAI",
    first: new Date("2026-03-05T08:00:00Z"),
    last: new Date("2026-03-05T12:00:00Z"),
  });
  await createBillingIssue({ provider: "ANTHROPIC", last: new Date("2026-03-05T09:00:00Z") });
  await createBillingIssue({ provider: "XAI", last: new Date("2026-03-05T09:30:00Z") });
  await createBillingIssue({ provider: "GOOGLE", last: new Date("2026-03-05T09:45:00Z") });
  await createBillingIssue({ provider: "ELEVENLABS", last: new Date("2026-03-05T10:00:00Z") });

  await page.goto("/");

  // In the order in which the trouble of each began.
  await expect(billingAlertHeadings(page)).toHaveText([
    "OpenAI billing needs attention",
    "Anthropic billing needs attention",
    "xAI billing needs attention",
    "Google Gemini billing needs attention",
    "ElevenLabs billing needs attention",
  ]);
  for (const [provider, url] of Object.entries(billingPages) as [BillingProvider, string][]) {
    const link = billingLink(billingAlert(page, provider), provider);
    await expect(link).toHaveAttribute("href", url);
    await expect(link).toHaveAttribute("target", "_blank");
  }
});

test("trouble already resolved in another window is no failure", async ({ context, page: firstWindow }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  const secondWindow = await context.newPage();
  for (const window of [firstWindow, secondWindow]) {
    await window.goto("/");
    await expect(billingAlert(window, "OpenAI")).toBeVisible();
  }
  await holdBackChecks(secondWindow);
  await resolveButton(billingAlert(firstWindow, "OpenAI")).click();
  await expect(billingAlert(firstWindow, "OpenAI")).toHaveCount(0);

  await resolveButton(billingAlert(secondWindow, "OpenAI")).click();

  for (const window of [secondWindow, firstWindow]) {
    await expect(billingAlert(window, "OpenAI")).toHaveCount(0);
    await expect(notifications(window)).toHaveCount(0);
  }
});

test("a failed resolving can be tried again", async ({ page }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await createBillingIssue({ provider: "ANTHROPIC", last: new Date("2026-03-05T13:35:00Z") });
  let fail = () => {};
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route(resolveRequest, async (route) => {
    await failing;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await page.goto("/");
  const alert = billingAlert(page, "OpenAI");
  const failure = (scope: Page | Locator) =>
    scope.getByText("Could not mark this issue resolved. Please try again.", { exact: true });

  await resolveButton(alert).click();

  await expect(resolveButton(alert)).toBeDisabled();
  await expect(resolveButton(billingAlert(page, "Anthropic"))).toBeEnabled();
  fail();
  await expect(failure(alert)).toBeVisible();
  await expect(failure(page)).toHaveCount(1);
  await expect(resolveButton(alert)).toBeEnabled();
  await expect(billingAlert(page, "Anthropic")).toBeVisible();
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await page.unroute(resolveRequest);
  await resolveButton(alert).click();

  await expect(billingAlertHeadings(page)).toHaveText(["Anthropic billing needs attention"]);
});

test("a failed check can be tried again", async ({ page }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await failChecks(page);
  await page.clock.install();

  await page.goto("/sources");

  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
  await expect(failedCheck(page)).toBeVisible();
  await expect(retryButton(page)).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
  await expect(notifications(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);

  await stopRegularChecks(page);
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.unroute(billingRequest);
  await page.route(billingRequest, async (route) => {
    await answering;
    await route.fallback();
  });
  const retried = page.waitForRequest(billingRequest);
  await retryButton(page).click();

  // The line stays until the check has succeeded.
  await retried;
  await page.clock.runFor(100);
  await expect(failedCheck(page)).toBeVisible();
  answer();
  await expectAlertAtOnce(page);
  await expect(failedCheck(page)).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);
});

test("alerts stay while checking fails", async ({ page }) => {
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await page.clock.install();
  await page.goto("/");
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  await expect(failedCheck(page)).toHaveCount(0);

  await failChecks(page);
  await page.clock.runFor(15_000);

  await expect(failedCheck(page)).toBeVisible();
  await expect(billingAlert(page, "OpenAI")).toBeVisible();

  await page.unroute(billingRequest);
  await page.clock.runFor(15_000);

  await expect(failedCheck(page)).toHaveCount(0);
  await expect(retryButton(page)).toHaveCount(0);
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
});

test("a learner who may only read decks cannot resolve", async ({ context, page }) => {
  const occurrenceId = "0b9c1f6e-3d52-4c1a-9a57-6f0e2d8b4c31";
  await createBillingIssue({ provider: "OPENAI", occurrenceId, last: new Date("2026-03-05T13:30:00Z") });
  await signInAsReader(context);
  await page.goto("/");
  const alert = billingAlert(page, "OpenAI");
  await expect(billingLink(alert, "OpenAI")).toBeVisible();
  await expect(resolveButton(alert)).toHaveCount(0);

  // The page offers no way to ask for it, so the request is sent from the page itself.
  const status = await page.evaluate(
    async (path) => (await fetch(path, { method: "DELETE" })).status,
    `/api/provider-billing-issues/${occurrenceId}`,
  );

  expect(status).toBe(403);
  await page.reload();
  await expect(alert).toBeVisible();
});

test("alerts fit a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await createBillingIssue({ provider: "ELEVENLABS", last: new Date("2026-03-05T13:35:00Z") });

  await page.goto("/sources");

  for (const provider of ["OpenAI", "ElevenLabs"] as const) {
    const alert = billingAlert(page, provider);
    await expectWithinScreenWidth(page, [alert, billingLink(alert, provider), resolveButton(alert)]);
  }
  await expectNoSidewaysScrolling(page);
});

test("studying with alerts fits a phone screen", async ({ context, page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createBillingIssue({ provider: "OPENAI", last: new Date("2026-03-05T13:30:00Z") });
  await createBillingIssue({ provider: "ELEVENLABS", last: new Date("2026-03-05T13:35:00Z") });
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({ id: "lernen", word: "lernen", hungarian: "tanulni" });
  // The providers' own pages are not part of the test.
  await context.route(/^https:/, (route) => route.fulfill({ contentType: "text/html", body: "Billing" }));
  const flashcard = page.getByRole("region", { name: "Flashcard", exact: true });

  await page.goto("/sources/goethe-a1/study");
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
  await flashcard.getByRole("heading", { name: "tanulni", exact: true }).click();

  const word = flashcard.getByRole("heading", { name: "lernen", exact: true });
  await expect(word).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(2);
  for (const name of ["Profile menu", "Incorrect", "Correct"]) {
    await expect(page.getByRole("button", { name, exact: true })).toBeInViewport({ ratio: 1 });
  }
  await expect(flashcard).toBeInViewport({ ratio: 1 });
  // The alerts between the header and the card take at most a quarter of the screen.
  const header = await edges(page.getByRole("banner"));
  expect((await edges(page.getByRole("main"))).top - header.bottom).toBeLessThanOrEqual(844 / 4);
  await flashcard.hover();
  await page.mouse.wheel(0, 10_000);
  await expect(word).toBeInViewport({ ratio: 1 });
  await expectPageFillsScreen(page);

  for (const [provider, url] of [
    ["OpenAI", "https://platform.openai.com/settings/organization/billing/"],
    ["ElevenLabs", "https://elevenlabs.io/app/subscription"],
  ] as const) {
    const link = billingLink(billingAlert(page, provider), provider);
    await scrollAlertsTo(page, link);
    const opened = context.waitForEvent("page");
    await link.click();
    const billingPage = await opened;
    await expect(billingPage).toHaveURL(url);
    await billingPage.close();
    await scrollAlertsTo(page, resolveButton(billingAlert(page, provider)));
  }
  // From the last to the first, as the alerts are now scrolled to their end.
  for (const provider of ["ElevenLabs", "OpenAI"] as const) {
    const alert = billingAlert(page, provider);
    await scrollAlertsTo(page, resolveButton(alert));
    await resolveButton(alert).click();
    await expect(alert).toHaveCount(0);
  }
  await expectPageFillsScreen(page);
});

test("all open windows notice new and resolved trouble", async ({ context, page: firstWindow }) => {
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await refuseWork("gpt-5.6-sol", billingRefusals.OpenAI.insufficient_quota);
  // Both windows follow this clock.
  await context.clock.install();
  const secondWindow = await context.newPage();
  for (const window of [firstWindow, secondWindow]) await openHomeWithoutTrouble(window);

  await makePictures("Wann fährt der Zug ab?");
  await expect.poll(billingIssues).toEqual([expect.objectContaining({ provider: "OPENAI" })]);
  await context.clock.runFor(15_000);

  for (const window of [firstWindow, secondWindow]) await expect(billingAlert(window, "OpenAI")).toBeVisible();

  await stopRegularChecks(firstWindow);
  await resolveButton(billingAlert(firstWindow, "OpenAI")).click();

  const expectGoneAtOnce = (window: Page) =>
    expectAtOnce(window, () => expect(billingAlert(window, "OpenAI")).toHaveCount(0, { timeout: 100 }));
  await expectGoneAtOnce(firstWindow);
  await context.clock.runFor(14_000);
  await expectGoneAtOnce(secondWindow);
});

test("returning to the page shows new trouble at once", async ({ page }) => {
  await page.clock.install();
  await openHomeWithoutTrouble(page);
  await setInBackground(page, true);
  await stopRegularChecks(page);
  await createBillingIssue({ provider: "OPENAI", last: new Date() });

  await setInBackground(page, false);

  await expectAlertAtOnce(page);
});

test("being online again shows new trouble at once", async ({ context, page }) => {
  await page.clock.install();
  await openHomeWithoutTrouble(page);
  await context.setOffline(true);
  await stopRegularChecks(page);
  await createBillingIssue({ provider: "OPENAI", last: new Date() });

  await context.setOffline(false);

  await expectAlertAtOnce(page);
});

/** Adds the card abfahren-elindulni without pictures, to get one by GPT Image 2.6 Sunburst of a scene that `describer` describes. */
async function arrangePictureWork(describer: string): Promise<void> {
  await setImageCounts([{ model: "gpt-image-2.6-sunburst-medium", count: 1 }]);
  await enableModels([{ model: describer, task: "IMAGE_DESCRIPTION", primary: true }]);
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    examples: [{ german: "Wann fährt der Zug ab?", chosen: true }],
  });
}

/** Arranges the work that `failWork` asks of `provider`. */
async function arrangeWork(provider: BillingProvider): Promise<void> {
  if (provider === "ElevenLabs") {
    await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
    await createVocabularyCard({ id: "haus", word: "Haus" });
    await offerVoices([testVoiceDe]);
    await createVoices([{ voiceId: testVoiceDe.id }]);
    await answerSpeech();
  } else {
    await enableModels([{ model: refusedWork[provider], task: "TRANSLATION", primary: true }]);
    await createDraft("gehen", "Ich gehe.");
  }
}

/**
 * Asks `provider` for work and waits until the app tells that it failed for `reason`: ElevenLabs to read a word on the Voices
 * page, the others to translate the sentence of a draft.
 */
async function failWork(page: Page, provider: BillingProvider, reason: string): Promise<void> {
  if (provider === "ElevenLabs") {
    await openVoicesPage(page);
    await previewButton(page).click();
    await expect(notifications(page)).toHaveText(failureNotice(reason));
  } else {
    await completeDraft(page);
    await expectDraftFailed(page, "gehen", reason);
    await closeProgress(page);
  }
}

/** Adds the reviewed card haus, whose word is all there is to read, and `voice` as the only one, a German voice. */
async function arrangeReading(voice: Parameters<typeof createVoices>[0][number]): Promise<void> {
  await createSource({ id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await createReviewed({ id: "haus", word: "Haus" });
  await createVoices([voice]);
}

/** Generates the audio of haus, waits until the app tells that it failed for `reason`, and closes the dialog. */
async function failReading(page: Page, reason: string): Promise<void> {
  await generateAudio(page, 1);
  await expect(notification(page, "Failed to generate audio for 1 card.")).toBeVisible();
  const hint = `Haus: Error - ${reason}`;
  await expect(mark(page, "Haus")).toHaveAccessibleDescription(`Failed. ${hint}`);
  await mark(page, "Haus").hover();
  await expect(page.getByText(hint, { exact: true })).toBeVisible();
  await closeDialog(page);
}

/**
 * Checks on the Sources page that the alert of `provider` is the only one, also after a reload, that it links to the
 * provider's billing page, and that it is gone for good once it is resolved.
 */
async function expectOnlyAlertUntilResolved(page: Page, provider: BillingProvider): Promise<void> {
  await page.goto("/sources");
  await page.reload();
  const alert = billingAlert(page, provider);
  await expect(billingAlertHeadings(page)).toHaveText([`${provider} billing needs attention`]);
  await expect(billingLink(alert, provider)).toHaveAttribute("href", billingPages[provider]);

  await resolveButton(alert).click();

  await expect(alert).toHaveCount(0);
  await reloadAndExpectNoAlert(page);
}

/** The notification that something failed for `reason`. */
const failureNotice = (reason: string) => new RegExp(`^An error occurred\\.\\s*${reason}$`);

/** The button of the only voice on the Voices page that has it read the card shown. */
const previewButton = (page: Page) => page.getByRole("button", { name: "Preview voice", exact: true });

/** The word "Haus" of the card shown for the preview on the Voices page. */
const previewedWord = (page: Page) =>
  page.getByRole("region", { name: "Preview", exact: true }).getByRole("heading", { name: "Haus", exact: true });

/** Opens the Voices page and waits until the card for "Haus" is shown for the preview. */
async function openVoicesPage(page: Page): Promise<void> {
  await page.goto("/settings/voices");
  await expect(previewedWord(page)).toBeVisible();
}

/** Adds the source "Grammatik" with a single card, a draft for the `german` sentence that misses its translation. */
async function createDraft(id: string, german: string): Promise<void> {
  await createSource({ id: "grammatik", name: "Grammatik", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await createGrammarCard({ id, sourceId: "grammatik", readiness: "DRAFT", german });
}

/** Completes the only draft of "Grammatik" on its Cards page. */
async function completeDraft(page: Page): Promise<void> {
  await selectDraft(page, "grammatik");
  await completeButton(page).click();
}

/** Opens the drafts of the source and selects the only one. */
async function selectDraft(page: Page, sourceId: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/cards?readiness=draft`);
  await page.getByRole("checkbox", { name: "Select all 1 cards", exact: true }).click();
}

const completeButton = (page: Page) => page.getByRole("button", { name: "Complete draft cards", exact: true });

/**
 * Completes the only draft of the source, and checks that this succeeds and that the alert of OpenAI is there at
 * once when the learner closes the dialog.
 */
async function completeDraftAndExpectAlertAtOnce(page: Page, sourceId: string): Promise<void> {
  await page.clock.install();
  await selectDraft(page, sourceId);
  await expect(completeButton(page)).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
  await stopRegularChecks(page);
  await completeButton(page).click();
  const close = progressDialog(page).getByRole("button", { name: "Close", exact: true });
  await expectAtOnce(page, async () => {
    await expect(close).toBeVisible({ timeout: 100 });
    await expect(notifications(page)).toHaveText([/^1 card\(s\) completed/], { timeout: 100 });
  });
  await expect(progressDialog(page).getByRole("log").getByRole("listitem")).toHaveCount(0);

  await close.click();

  await expectAlertAtOnce(page);
}

/** Waits until the progress dialog tells that the draft failed for `reason`. */
async function expectDraftFailed(page: Page, id: string, reason: string): Promise<void> {
  await expect(progressDialog(page).getByRole("log").getByRole("listitem")).toHaveText([
    `${id}: Error - ${reason}`,
  ]);
}

/** Closes the progress dialog, which hides the page behind it. */
async function closeProgress(page: Page): Promise<void> {
  await progressDialog(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect(progressDialog(page)).toHaveCount(0);
}

/** Scrolls down with the mouse over the alerts, right below the header, until all of `control` is in view. */
async function scrollAlertsTo(page: Page, control: Locator): Promise<void> {
  const { left, bottom } = await edges(page.getByRole("banner"));
  await page.mouse.move(left + 20, bottom + 20);
  await expect(async () => {
    await expect(control)
      .toBeInViewport({ ratio: 1, timeout: 200 })
      .catch(async (outOfView) => {
        await page.mouse.wheel(0, 40);
        throw outOfView;
      });
  }).toPass({ timeout: 10_000, intervals: [0] });
}

/** Leaves the page's checks for billing trouble unanswered from now on, so it does not notice what changes. */
async function holdBackChecks(page: Page): Promise<void> {
  await page.route(billingRequest, () => {});
}

/** Lets the page's checks for billing trouble fail from now on. */
async function failChecks(page: Page): Promise<void> {
  await page.route(billingRequest, (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
}

/** Opens the Sources page and checks that it shows no billing alert once the app knows of all trouble. */
const openSourcesAndExpectNoAlert = (page: Page) => expectNoAlertAfter(page, () => page.goto("/sources"));

/** Reloads the Sources page and checks the same. */
const reloadAndExpectNoAlert = (page: Page) => expectNoAlertAfter(page, () => page.reload());

/** Loads the Sources page with `load` and checks that it shows no billing alert once the app knows of all trouble. */
async function expectNoAlertAfter(page: Page, load: () => Promise<unknown>): Promise<void> {
  const checked = page.waitForResponse(billingRequest);
  await load();
  await (await checked).finished();
  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
}

/** Opens the home page and waits until the app knows of no trouble. */
const openHomeWithoutTrouble = (page: Page) =>
  openWithoutTrouble(page, "/", page.getByRole("heading", { level: 1, name: "Welcome to Learn Language", exact: true }));

/** The button on the Edit Card page that makes pictures for the card's only example. */
const addPictureButton = (page: Page) => page.getByRole("button", { name: "Add example image", exact: true });

/** Opens the Edit Card page of abfahren-elindulni and waits until the app knows of no trouble. */
const openEditCardWithoutTrouble = (page: Page) =>
  openWithoutTrouble(page, "/sources/goethe-a1/cards/abfahren-elindulni", addPictureButton(page));

/** Opens the page at `path`, which shows `content`, and waits until the app knows of no trouble. */
async function openWithoutTrouble(page: Page, path: string, content: Locator): Promise<void> {
  const checked = page.waitForResponse(billingRequest);
  await page.goto(path);
  await (await checked).finished();
  await expect(content).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(0);
}

/** Stops the page's clock, so that no regular check is due any more. */
async function stopRegularChecks(page: Page): Promise<void> {
  await page.clock.pauseAt((await page.evaluate(() => Date.now())) + 1000);
}

/** Checks that the alert of `provider` appears at once. */
async function expectAlertAtOnce(page: Page, provider: BillingProvider = "OpenAI"): Promise<void> {
  await expectAtOnce(page, () => expect(billingAlert(page, provider)).toBeVisible({ timeout: 100 }));
}

/**
 * Checks that `expectation`, which waits for a moment only, is met while the
 * page's clock moves on by a few tenths of a second, which the app needs to
 * show an answer.
 */
async function expectAtOnce(page: Page, expectation: () => Promise<void>): Promise<void> {
  await expect(async () => {
    await page.clock.runFor(100);
    await expectation();
  }).toPass({ timeout: 5000 });
}

/**
 * Puts the page's tab in the background or back in front. Playwright keeps
 * every tab visible, so the page is told as the browser would tell it.
 */
async function setInBackground(page: Page, inBackground: boolean): Promise<void> {
  await page.evaluate((state) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: state });
    document.dispatchEvent(new Event("visibilitychange", { bubbles: true }));
  }, inBackground ? "hidden" : "visible");
}
