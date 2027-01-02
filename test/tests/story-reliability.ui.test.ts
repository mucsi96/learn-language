import type { Page } from "@playwright/test";
import { acceptWork, aiRequests, refuseWork, storyRequests } from "../ai.ts";
import { enableModels, primaryModels } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { openAiRefusal } from "../provider-billing.ts";
import {
  createBrezel,
  createOtherStories,
  deutschLernen,
  enableGptForStories,
  expectHausAndSehen,
  openBrezel,
  preparationFailed,
  retryPreparation,
  storeBrezel,
  storeGutesHaus,
  storiesPage,
  storyHeading,
  storyLink,
  transcript,
  transcriptUsed,
} from "../stories.ts";
import { refuseStorageAccess, storageRequests } from "../story-storage.ts";

/** Opens "Brezel", which was never prepared, while "gpt-5.5" refuses. */
async function failToPrepareBrezel(page: Page): Promise<void> {
  await refuseWork("gpt-5.5", openAiRefusal(503, "server_error", null, "The model is overloaded."));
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
