import type { Page } from "@playwright/test";
import {
  acceptWork,
  aiRequests,
  answerVocabulary,
  holdAnswers,
  refuseWork,
  releaseAnswers,
  storyRequests,
} from "../ai.ts";
import { tableColumns } from "../app.ts";
import { enableModels, endLease, primaryModels, rememberedCalls, storedStories } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { restart } from "../pod.ts";
import { openAiRefusal } from "../provider-billing.ts";
import { openActionsMenu } from "../source-pages.ts";
import {
  addCollection,
  backToStories,
  chooseStories,
  collectionHeading,
  createBrezel,
  createCollection,
  createOtherStories,
  deutschLernen,
  enableGptForStories,
  expectHausAndSehen,
  nothingToLearn,
  openBrezel,
  preparationFailed,
  preparing,
  retryPreparation,
  storeBrezel,
  storeGutesHaus,
  storiesPage,
  storyHeading,
  storyLink,
  storyLinks,
  storyTable,
  storyVocabulary,
  transcript,
  transcriptUsed,
} from "../stories.ts";
import { refuseStorageAccess, storageRequests, storeFiles, storyFiles } from "../story-storage.ts";

const gptRefuses = () =>
  refuseWork("gpt-5.5", openAiRefusal(503, "server_error", null, "The model is overloaded."));

/** Opens "Brezel", which was never prepared, while "gpt-5.5" refuses. */
async function failToPrepareBrezel(page: Page): Promise<void> {
  await gptRefuses();
  await openBrezel(page);
  await expect(preparationFailed(page)).toBeVisible();
  await expect(retryPreparation(page)).toBeVisible();
}

test("a retry after the model failed needs no storage", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await failToPrepareBrezel(page);
  const readBefore = await storageRequests();

  await refuseStorageAccess();
  await acceptWork("gpt-5.5");
  await retryPreparation(page).click();

  await expectHausAndSehen(page);
  await expect(preparationFailed(page)).toHaveCount(0);
  expect(await storageRequests()).toEqual(readBefore);
  expect(await storyRequests()).toMatchObject([
    { model: "gpt-5.5", story: transcript },
    { model: "gpt-5.5", story: transcript },
  ]);
});

test("a retry uses the text that was read first", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await failToPrepareBrezel(page);

  await storeBrezel("Frische Brezel\n\nDer Zug ist spät.");
  await acceptWork("gpt-5.5");
  await page.goto(storiesPage(deutschLernen.id));
  await storyLink(page, "Frische Brezel").click();
  await retryPreparation(page).click();

  await expect(storyHeading(page, "Frische Brezel")).toBeVisible();
  await expectHausAndSehen(page);

  await transcriptUsed(page).click();

  await expect(page.getByText(transcript, { exact: true })).toBeVisible();
  await expect(page.getByText("Der Zug ist spät.")).toHaveCount(0);
});

test("a text that could not be read is read again", async ({ page }) => {
  await createOtherStories();
  await storeGutesHaus();
  await enableGptForStories();
  await page.goto(storiesPage("other-stories"));
  await expect(storyLink(page, "Ein gutes Haus")).toBeVisible();

  await refuseStorageAccess();
  await storyLink(page, "Ein gutes Haus").click();

  await expect(preparationFailed(page)).toBeVisible();
  await expect(retryPreparation(page)).toBeVisible();
  expect(await aiRequests()).toEqual([]);

  await refuseStorageAccess(false);
  await retryPreparation(page).click();

  await expectHausAndSehen(page);
  await expect(preparationFailed(page)).toHaveCount(0);
});

test("a retry asks the model that is primary by then", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "EXTRACTION" }]);
  await failToPrepareBrezel(page);

  await page.goto("/settings/data-models");
  await page
    .getByRole("radio", { name: "Set gemini-3.1-pro-preview as primary for Extraction", exact: true })
    .click();
  await expect.poll(primaryModels).toEqual([{ model: "gemini-3.1-pro-preview", task: "EXTRACTION" }]);
  await openBrezel(page);
  await retryPreparation(page).click();

  await expectHausAndSehen(page);
  await expect(preparationFailed(page)).toHaveCount(0);
  expect((await storyRequests()).map(({ model }) => model)).toEqual(["gpt-5.5", "gemini-3.1-pro-preview"]);
});

test("a story with nothing to learn is prepared", async ({ page }) => {
  await createOtherStories();
  await storeFiles(...storyFiles("other-stories/001-begruessung/", "Begrüßung\n\nHallo! Wie geht es euch?"));
  await enableGptForStories();
  await answerVocabulary([]);
  await page.goto(storiesPage("other-stories"));

  await storyLink(page, "Begrüßung").click();

  await expect(nothingToLearn(page)).toBeVisible();
  await expect(transcriptUsed(page)).toBeVisible();
  await expect(storyVocabulary(page)).toHaveCount(0);
  await expect(page.getByRole("alert")).toHaveCount(0);
  await expect(retryPreparation(page)).toHaveCount(0);

  await backToStories(page).click();

  await expect
    .poll(() => tableColumns(storyTable(page), ["Title", "Status"]))
    .toEqual([{ Title: "Begrüßung", Status: "Prepared" }]);

  await storyLink(page, "Begrüßung").click();

  await expect(nothingToLearn(page)).toBeVisible();
  expect(await rememberedCalls()).toHaveLength(1);
});

test("two tabs prepare a story once, and a restart keeps it", async ({ page, context }) => {
  await createBrezel();
  await enableGptForStories();
  await holdAnswers("gpt-5.5");
  const secondTab = await context.newPage();
  const tabs = [page, secondTab];

  await Promise.all(tabs.map((tab) => tab.goto(storiesPage(deutschLernen.id))));

  for (const tab of tabs) await expect(storyLinks(tab)).toHaveText(["Brezel"]);
  const [address, secondAddress] = await Promise.all(tabs.map((tab) => storyLink(tab, "Brezel").getAttribute("href")));
  expect(secondAddress).toBe(address);
  const listings = (await storageRequests()).filter(({ url }) => url.includes("comp=list"));
  expect(listings).toHaveLength(2);

  await Promise.all(tabs.map((tab) => storyLink(tab, "Brezel").click()));

  for (const tab of tabs) {
    await expect(preparing(tab).getByRole("heading", { name: "Preparing your story", exact: true })).toBeVisible();
  }

  await releaseAnswers("gpt-5.5");

  for (const tab of tabs) await expectHausAndSehen(tab);
  expect(await storyRequests()).toMatchObject([{ model: "gpt-5.5" }]);

  await secondTab.close();
  await restart("server");
  await page.reload();

  await expectHausAndSehen(page);
  expect(await storyRequests()).toHaveLength(1);
});

test("retrying in a second tab shows what was prepared", async ({ page, context }) => {
  await createBrezel();
  await enableGptForStories();
  await failToPrepareBrezel(page);
  const secondTab = await context.newPage();
  await secondTab.goto(page.url());
  await expect(retryPreparation(secondTab)).toBeVisible();

  await acceptWork("gpt-5.5");
  await retryPreparation(page).click();

  await expectHausAndSehen(page);

  await retryPreparation(secondTab).click();

  await expectHausAndSehen(secondTab);
  expect((await storyRequests()).map(({ model }) => model)).toEqual(["gpt-5.5", "gpt-5.5"]);
});

test("an interrupted preparation is finished without the learner", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await holdAnswers("gpt-5.5");
  await openBrezel(page);
  await expect(preparing(page).getByRole("heading", { name: "Preparing your story", exact: true })).toBeVisible();
  await expect.poll(storyRequests).toHaveLength(1);
  const address = page.url();
  const readBefore = await storageRequests();
  await page.goto("about:blank");

  await refuseStorageAccess();
  await restart("server");
  await releaseAnswers("gpt-5.5");

  expect(await storedStories()).toMatchObject([{ title: "Brezel", status: "preparing" }]);

  await endLease("Brezel");

  await expect.poll(storedStories).toMatchObject([{ title: "Brezel", status: "prepared" }]);
  expect(await storyRequests()).toMatchObject([{ story: transcript }, { story: transcript }]);
  expect(await storageRequests()).toEqual(readBefore);

  await page.goto(address);

  await expectHausAndSehen(page);
  await expect(page.getByRole("alert")).toHaveCount(0);
});

test("sources with the same folder share what was prepared", async ({ page }) => {
  await createBrezel();
  await enableGptForStories();
  await openBrezel(page);
  await expectHausAndSehen(page);
  expect(await rememberedCalls()).toHaveLength(1);

  await addCollection(page, "Shared collection", deutschLernen.collectionPath, "B1 - Intermediate");
  await chooseStories(await openActionsMenu(page, "Shared collection"));

  await expect
    .poll(() => tableColumns(storyTable(page), ["Title", "Level", "Status"]))
    .toEqual([{ Title: "Brezel", Level: "B1", Status: "Prepared" }]);

  await storyLink(page, "Brezel").click();

  await expect(collectionHeading(page, "Shared collection")).toBeVisible();
  await expect(storyHeading(page, "Brezel")).toBeVisible();
  await expect(page.getByText("B1", { exact: true })).toBeVisible();
  await expectHausAndSehen(page);
  expect(await rememberedCalls()).toHaveLength(1);
});

test("a story is prepared once for two sources", async ({ page }) => {
  await createOtherStories();
  await createCollection({ id: "shared-stories", name: "Shared stories", collectionPath: "other-stories/" });
  await storeGutesHaus();
  await enableGptForStories();
  await holdAnswers("gpt-5.5");
  const openGutesHaus = async (sourceId: string) => {
    await page.goto(storiesPage(sourceId));
    await storyLink(page, "Ein gutes Haus").click();
  };
  await openGutesHaus("other-stories");
  await expect(preparing(page)).toBeVisible();

  await openGutesHaus("shared-stories");

  await expect(preparing(page).getByRole("heading", { name: "Preparing your story", exact: true })).toBeVisible();

  await gptRefuses();
  await releaseAnswers("gpt-5.5");

  await expect(preparationFailed(page)).toBeVisible();
  expect(await storyRequests()).toMatchObject([{ model: "gpt-5.5" }]);

  await acceptWork("gpt-5.5");
  await retryPreparation(page).click();
  await openGutesHaus("other-stories");

  await expectHausAndSehen(page);
  expect((await storyRequests()).map(({ model }) => model)).toEqual(["gpt-5.5", "gpt-5.5"]);
});
