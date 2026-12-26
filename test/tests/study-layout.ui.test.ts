import type { Page } from "@playwright/test";
import { createLearningPartner, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { createFinishedSession } from "../study.ts";

// A session is continued on the learner's day it was started, so the browser
// has the day the test arranges it on.
test.use({ timezoneId: "UTC" });

const continueButton = (page: Page) => page.getByRole("button", { name: "Continue study session", exact: true });
const profileMenu = (page: Page) => page.getByRole("button", { name: "Profile menu", exact: true });

test("long statistics scroll below the header on a small phone", async ({ page }) => {
  const alice = await createLearningPartner("Alice");
  await createSource({
    id: "goethe-a1",
    name: "Goethe A1",
    languageLevel: "A1",
    cardTypes: "VOCABULARY",
    learningPartnerId: alice,
  });
  await createFinishedSession(
    { id: "8e9f0a1b-2c3d-4e5f-8a6b-7c8d9e0f1a2b", sourceId: "goethe-a1", studyMode: "WITH_PARTNER" },
    [
      { rating: 3, reviewDuration: 4000 },
      { rating: 1, reviewDuration: 7000, learningPartnerId: alice },
    ],
  );
  await page.setViewportSize({ width: 390, height: 568 });
  await page.goto("/sources/goethe-a1/study");
  await continueButton(page).click();
  const accuracy = page
    .getByRole("group", { name: "Alice statistics", exact: true })
    .getByRole("group", { name: "Accuracy", exact: true });
  await expect(accuracy).toBeVisible();
  await expect(accuracy).not.toBeInViewport();
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  const before = await profileMenu(page).boundingBox();

  await page.getByRole("main").hover();
  await page.mouse.wheel(0, 5000);

  await expect(accuracy).toBeInViewport({ ratio: 1 });
  await expect(profileMenu(page)).toBeInViewport({ ratio: 1 });
  expect(await profileMenu(page).boundingBox()).toEqual(before);
});
