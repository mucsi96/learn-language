// Starts study sessions whose first turn has to be a certain person's.
import { expect, type Page } from "@playwright/test";
import { deleteStudySessions } from "./db.ts";

/**
 * Opens the study page of `sourceId` and starts its session with `starter`
 * taking the first card. Who starts is drawn at random, so while it is someone
 * else the session is removed and started again.
 */
export async function startSessionWith(page: Page, sourceId: string, starter: string): Promise<void> {
  const turnIndicator = page.getByRole("status", { name: "Current turn", exact: true });
  for (let attempt = 0; attempt < 20; attempt++) {
    await deleteStudySessions(sourceId);
    await page.goto(`/sources/${sourceId}/study`);
    await page.getByRole("button", { name: "Start study session", exact: true }).click();
    await expect(turnIndicator).toHaveText(/\S/);
    if ((await turnIndicator.innerText()) === starter) return;
  }
  throw new Error(`${starter} started none of 20 sessions`);
}
