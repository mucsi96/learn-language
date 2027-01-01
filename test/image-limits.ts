// How a learner makes room in the daily image limit, on the page shown, without loading the app anew.
import { expect, type Page } from "@playwright/test";
import { chooseOption } from "./app.ts";
import { rememberedCalls, storedLimits } from "./db.ts";

/** Sets the daily limit on the Image Models page, which is shown. */
export async function setDailyLimit(page: Page, limit: number): Promise<void> {
  const dailyLimit = page.getByRole("spinbutton", { name: "Image daily limit", exact: true });
  await dailyLimit.fill(String(limit));
  await dailyLimit.blur();
  await expect.poll(async () => (await storedLimits())["image-daily-limit"]).toBe(limit);
}

/** Clears the calls of today on the Model Usage page, which is shown. */
export async function clearTodaysLogs(page: Page): Promise<void> {
  await chooseOption(page, page.getByRole("combobox", { name: "Filter by date", exact: true }), "Today");
  await page.getByRole("button", { name: "Clear logs", exact: true }).click();
  await expect.poll(rememberedCalls).toEqual([]);
}
