// What the learner does on a page shows in the export a tool downloads next.
import { readFile } from "node:fs/promises";
import { createApiToken, createKnownWords, knownWords } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { requestKnownCards } from "../known-cards.ts";

test("refuses a token as soon as it is deleted", async ({ page }) => {
  await page.goto("/settings/api-tokens");
  await page.getByRole("textbox", { name: "Token name", exact: true }).fill("Token To Delete");
  await page.getByRole("combobox", { name: "Purpose", exact: true }).click();
  await page.getByRole("option", { name: "Known cards export", exact: true }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Generate token", exact: true }).click();
  const token = await readFile(await (await downloading).path(), "utf8");

  expect((await requestKnownCards({ token })).status).toBe(200);

  await page.getByRole("button", { name: "Delete Token To Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(page.getByText("No API tokens yet", { exact: true })).toBeVisible();

  expect((await requestKnownCards({ token })).status).toBe(401);
});

test("the export follows a word deleted on the Known Words page", async ({ page }) => {
  const token = "export-token-of-the-backup-script";
  await createApiToken({ name: "Export", scope: "KNOWN_CARDS_EXPORT", token });
  await createKnownWords([{ word: "apfel" }, { word: "wasser" }]);
  const before = await requestKnownCards({ token });
  expect(before.status).toBe(200);
  expect(await before.json()).toEqual({ words: ["apfel", "wasser"] });

  await page.goto("/settings/known-words");
  await page
    .getByRole("row")
    .filter({ has: page.getByRole("cell", { name: "wasser", exact: true }) })
    .getByRole("button", { name: "Delete word", exact: true })
    .click();
  await expect(page.getByRole("heading", { name: "Known Words (1)", exact: true })).toBeVisible();

  const after = await requestKnownCards({ token });
  expect(after.status).toBe(200);
  expect(await after.json()).toEqual({ words: ["apfel"] });
  expect(await knownWords()).toEqual([{ word: "apfel", hungarianTranslation: null }]);
});
