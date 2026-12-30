// What the learner does on a page decides about the next lookup of an e-reader.
import { readFile } from "node:fs/promises";
import { refuseWork } from "../ai.ts";
import { createApiToken, enableModels } from "../db.ts";
import { answerLookup, lookUp } from "../ebook-dictionary.ts";
import { expect, test } from "../fixtures.ts";
import { billingAlert, billingAlertHeadings, billingRefusals } from "../provider-billing.ts";

test("refuses a dictionary token as soon as it is deleted", async ({ page }) => {
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "TRANSLATION", primary: true }]);
  await answerLookup({
    baseForm: "abfahren",
    translation: "elindulni, elhagyni",
    example: "Wir fahren ab.",
    exampleTranslation: "Elindulunk.",
    forms: ["fährt ab", "fuhr ab", "ist abgefahren"],
  });
  await page.goto("/settings/api-tokens");
  await page.getByRole("textbox", { name: "Token name", exact: true }).fill("Token To Delete");
  await page.getByRole("combobox", { name: "Purpose", exact: true }).click();
  await page.getByRole("option", { name: "Dictionary (e-book reader)", exact: true }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Generate token", exact: true }).click();
  const lookup = {
    token: await readFile(await (await downloading).path(), "utf8"),
    bookTitle: "Goethe A1",
    targetLanguage: "hu",
    sentence: "Wir fahren um zwölf Uhr ab.",
    highlightedWord: "fahren",
  };
  const tokens = page.getByRole("list", { name: "API tokens", exact: true });
  await expect(tokens).toBeVisible();

  expect((await lookUp(lookup)).status).toBe(200);

  await page.getByRole("button", { name: "Delete Token To Delete", exact: true }).click();
  await page
    .getByRole("dialog", { name: "Confirmation", exact: true })
    .getByRole("button", { name: "Yes", exact: true })
    .click();
  await expect(tokens).toHaveCount(0);

  expect((await lookUp(lookup)).status).toBe(401);
});

test("a lookup refused for billing reasons raises the alert", async ({ page }) => {
  const token = "dictionary-token-of-the-kindle";
  await createApiToken({ name: "Kindle", scope: "DICTIONARY", token });
  await enableModels([{ model: "gpt-5.5", task: "TRANSLATION", primary: true }]);
  await refuseWork("gpt-5.5", billingRefusals.OpenAI.insufficient_quota);

  const response = await lookUp({
    token,
    bookTitle: "Level Book",
    targetLanguage: "hu",
    sentence: "Wir sehen ein Haus.",
    highlightedWord: "Haus",
  });
  expect(response.status).toBe(503);

  await page.goto("/");
  await expect(billingAlert(page, "OpenAI")).toBeVisible();
  await expect(billingAlertHeadings(page)).toHaveCount(1);
});
