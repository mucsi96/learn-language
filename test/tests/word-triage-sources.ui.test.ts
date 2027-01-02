import { expect, test } from "../fixtures.ts";
import { createGoetheA1 } from "../page-areas.ts";
import { openActions, openActionsMenu } from "../source-pages.ts";
import {
  chooseImportWords,
  createWordTriageA1,
  dropHeading,
  mainHeading,
  sourceName,
  subheading,
  wordsPage,
} from "../word-triage.ts";

test("Import Words is only offered for word triage sources", async ({ page }) => {
  await createGoetheA1();
  await createWordTriageA1();

  const menu = await openActions(page, "Goethe A1");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Pages", "Edit", "Delete"]);

  await page.keyboard.press("Escape");
  await expect(menu).toHaveCount(0);
  await openActionsMenu(page, "Word Triage A1");

  await expect(menu.getByRole("menuitem")).toHaveText(["Cards", "Import Words", "Edit", "Delete"]);

  await chooseImportWords(menu);

  await expect(mainHeading(page, "Word triage")).toBeVisible();
  await expect(sourceName(page, "Word Triage A1")).toBeVisible();

  await page.goto(wordsPage("goethe-a1"));

  await expect(subheading(page, "Word triage is not available here")).toBeVisible();
  await expect(dropHeading(page)).toHaveCount(0);
});
