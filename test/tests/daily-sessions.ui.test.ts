import type { Page } from "@playwright/test";
import { createCard, createSource, deleteStudySessions, getCard, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";

// Cards graded today come back before the learner's midnight, so the browser's
// day must have hours left: UTC, or twelve hours behind it late in the UTC day.
const timezoneId = new Date().getUTCHours() >= 23 ? "Etc/GMT+12" : "UTC";
test.use({ timezoneId });

const startButton = (page: Page) => page.getByRole("button", { name: "Start study session", exact: true });
const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });
const incorrectButton = (page: Page) => page.getByRole("button", { name: "Incorrect", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });

const hoursAgo = (hours: number) => new Date(Date.now() - hours * 60 * 60 * 1000);

test("a card graded after the cleanup in another tab is saved", async ({ page }) => {
  await createSource({ id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" });
  const simpleCard = { sourceId: "ckad-prep", readiness: "READY", backText: "The answer." };
  await createCard({ ...simpleCard, id: "ckad-pod", frontText: "What is a Pod?", due: hoursAgo(2) });
  await createCard({ ...simpleCard, id: "ckad-service", frontText: "What is a Service?", due: hoursAgo(1) });
  await page.goto("/sources/ckad-prep/study");
  await startButton(page).click();
  await expect(flashcard(page)).toContainText("What is a Pod?");
  await flashcard(page).click();
  await expect(incorrectButton(page)).toBeVisible();

  await deleteStudySessions("ckad-prep");
  const statisticsAnswered = page.waitForResponse("**/api/study/sessions/*/statistics?*");
  await incorrectButton(page).click();

  await expect(page.getByText("All caught up!", { exact: true })).toBeVisible();
  // Until then the statistics would be missing in any case.
  await (await statisticsAnswered).finished();
  await expect(page.getByRole("region", { name: "Session statistics", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Export struggled cards as PDF", exact: true })).toHaveCount(0);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
  expect(await getReviewLogs("ckad-pod")).toMatchObject([{ rating: 1, learningPartnerId: null }]);
  expect(await getCard("ckad-pod")).toMatchObject({ state: "LEARNING", reps: 1 });

  await page.reload();

  await expect(page.getByRole("heading", { name: "Ready to study?", exact: true })).toBeVisible();
  await expect(startButton(page)).toBeVisible();
});
