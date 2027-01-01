// The dialog "Choose Grammar Topic", in which the learner chooses the topic of new grammar cards before any is created.
import type { Page } from "@playwright/test";
import { answerDrafts, answerSentences, findNoSpeakers } from "../ai.ts";
import { expectNoSidewaysScrolling, expectNoSidewaysScrollingIn } from "../app.ts";
import { closeProgress, progressDialog } from "../cards.ts";
import { progressCount } from "../creating-cards.ts";
import { cardIds, createGrammarTopic, createPdfSource, enableForEveryTask, getCard, rememberedCalls } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import {
  cancelButton,
  chooseTopic,
  continueButton,
  createGrammarCards,
  loadingTopics,
  noTopics,
  topicChoice,
  topicDialog,
} from "../grammar-topic-choice.ts";
import { confirmAround, createButton, expectAround, extractedRegions, openPage } from "../page-areas.ts";
import { createGrammatik, findSentencesAround } from "../page-sentences.ts";
import { pdfSaying } from "../pdf-making.ts";
import { cardTypeChoice, expectPageOf } from "../source-pages.ts";

const sol = "gpt-5.6-sol";

const ichMuede = "Ich ___ müde.";
const seheHund = "Ich sehe ___ Hund.";

/** The identifiers that "Ich [bin] müde." and "Ich sehe [den] Hund." give their cards. */
const muedeId = "a388615f47be9c95";
const hundId = "c4e0b7932266e969";

/** Opens page 1 of "Grammatik" and has "Ich [bin] müde." found there. */
async function findMuede(page: Page): Promise<void> {
  await answerSentences(["Ich [bin] müde."]);
  await createGrammatik(pdfSaying([ichMuede, seheHund]));
  await findSentencesAround(page, "Grammatik", ichMuede);
  await expect(createButton(page)).toHaveText("Create 1 Cards");
}

test.beforeEach(async () => {
  await enableForEveryTask(sol);
  await answerDrafts({
    hungarian: {
      "Ich bin müde.": "Fáradt vagyok.",
      "Ich sehe den Hund.": "Látom a kutyát.",
      "Das ist Paco.": "Ez Paco.",
    },
    english: { "Das ist Paco.": "This is Paco." },
  });
  await findNoSpeakers();
});

test("asks for a topic before creating", async ({ page }) => {
  for (const name of ["Verbs", "dativ", "Akkusativ"]) await createGrammarTopic(name);
  await findMuede(page);

  await createButton(page).click();

  await expect(topicDialog(page)).toHaveAccessibleDescription(
    "Select the grammar topic for the cards you are about to create.",
  );
  await expect(progressDialog(page)).toHaveCount(0);
  await expect(topicChoice(page)).toHaveValue("");
  await expect(continueButton(page)).toBeDisabled();
  await expect(cancelButton(page)).toBeEnabled();
  await expect(topicChoice(page).getByRole("option")).toHaveText(["Akkusativ", "dativ", "Verbs"]);

  await chooseTopic(page, "Verbs");

  await expect(topicDialog(page)).toHaveCount(0);
  await expect(progressDialog(page)).toBeVisible();
});

test("sentence cards need no topic", async ({ page }) => {
  await createGrammarTopic("Verbs");
  await answerSentences(["Das ist Paco."]);
  await createPdfSource({
    id: "kursbuch",
    name: "Kursbuch",
    pdf: pdfSaying("Das ist Paco."),
    cardTypes: "SPEECH,GRAMMAR",
    formatType: null,
  });
  await openPage(page, "/sources/kursbuch/pages/1", "Kursbuch");
  await cardTypeChoice(page).selectOption("Speech");
  await confirmAround(page, "Das ist Paco.");

  await createButton(page).click();

  await expect(progressCount(page, "1 / 1")).toBeVisible();
  await expect(topicDialog(page)).toHaveCount(0);
  expect((await getCard("6cac42d4966da0ad"))?.type).toBe("SPEECH");
});

test("a long topic name fits a phone", async ({ page }) => {
  const longName = "a".repeat(255);
  await page.setViewportSize({ width: 390, height: 844 });
  await createGrammarTopic(longName);
  await findMuede(page);

  await createButton(page).click();
  await topicChoice(page).selectOption(longName);

  await expect(continueButton(page)).toBeEnabled();
  const controls = [topicChoice(page), cancelButton(page), continueButton(page)];
  // The dialog does not cut them off.
  await expectAround(topicDialog(page), controls);
  for (const element of [topicDialog(page), ...controls]) await expect(element).toBeInViewport({ ratio: 1 });
  await expectNoSidewaysScrollingIn(topicDialog(page));
  await expectNoSidewaysScrolling(page);
});

test("asks for the topic each time", async ({ page }) => {
  for (const name of ["Akkusativ", "Verbs"]) await createGrammarTopic(name);
  await findMuede(page);
  await createGrammarCards(page, "Verbs", "1 / 1");
  await closeProgress(page);
  await answerSentences(["Ich sehe [den] Hund."]);
  await confirmAround(page, seheHund);
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await createButton(page).click();

  await expect(topicDialog(page)).toBeVisible();
  await expect(topicChoice(page)).toHaveValue("");
  await expect(continueButton(page)).toBeDisabled();

  await chooseTopic(page, "Akkusativ");

  await expect(progressCount(page, "1 / 1")).toBeVisible();
  expect((await getCard(hundId))?.data).toMatchObject({ grammarTopic: "Akkusativ" });
  expect((await getCard(muedeId))?.data).toMatchObject({ grammarTopic: "Verbs" });
});

test("leaving the choice creates nothing", async ({ page }) => {
  await createGrammarTopic("Verbs");
  await findMuede(page);

  await createButton(page).click();
  for (const leave of [
    () => cancelButton(page).click(),
    () => page.keyboard.press("Escape"),
    () => page.mouse.click(5, 5),
  ]) {
    await topicChoice(page).selectOption("Verbs");
    await expect(continueButton(page)).toBeEnabled();

    await leave();

    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(extractedRegions(page)).toHaveCount(1);
    await expect(createButton(page)).toHaveText("Create 1 Cards");
    await expect(createButton(page)).toBeFocused();
    expect(await cardIds("grammatik")).toEqual([]);
    expect(await rememberedCalls()).toEqual([{ model: sol, type: "CHAT", task: "EXTRACTION" }]);

    await createButton(page).click();

    await expect(topicDialog(page)).toBeVisible();
    await expect(topicChoice(page)).toHaveValue("");
  }

  await page.reload();

  await expectPageOf(page, "Grammatik");
  await expect(extractedRegions(page)).toHaveCount(0);
});

test("leads to the Grammar Topics page without topics", async ({ page }) => {
  await findMuede(page);

  await createButton(page).click();

  await expect(noTopics(page)).toBeVisible();
  await expect(
    topicDialog(page).getByText("Add at least one topic before creating grammar cards.", { exact: true }),
  ).toBeVisible();
  await expect(cancelButton(page)).toBeEnabled();
  await expect(topicChoice(page)).toHaveCount(0);
  await expect(continueButton(page)).toHaveCount(0);

  await topicDialog(page).getByRole("link", { name: "Manage Topics", exact: true }).click();

  await expect(page.getByRole("heading", { name: "Grammar Topics", exact: true })).toBeVisible();
  await expect(topicDialog(page)).toHaveCount(0);

  await page.getByRole("textbox", { name: "Topic name", exact: true }).fill("Verbs");
  await page.getByRole("button", { name: "Add topic", exact: true }).click();
  await expect(page.getByRole("list", { name: "Grammar topics", exact: true }).getByRole("listitem")).toHaveText([
    "Verbs",
  ]);
  await page.goBack();

  await expectPageOf(page, "Grammatik");
  await expect(page).toHaveURL(/\/sources\/grammatik\/pages\/1$/);
  await expect(extractedRegions(page)).toHaveCount(1);
  await expect(createButton(page)).toHaveText("Create 1 Cards");

  await createButton(page).click();

  await expect(topicChoice(page).getByRole("option")).toHaveText(["Verbs"]);
});

test("tells that topics are loading", async ({ page }) => {
  await createGrammarTopic("Verbs");
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/grammar-topics", async (route) => {
    await answering;
    await route.fallback();
  });
  await findMuede(page);

  await createButton(page).click();

  await expect(loadingTopics(page)).toBeVisible();
  await expect(cancelButton(page)).toBeEnabled();
  await expect(topicChoice(page)).toHaveCount(0);
  await expect(noTopics(page)).toHaveCount(0);

  answer();

  await expect(topicChoice(page)).toBeVisible();
  await expect(loadingTopics(page)).toHaveCount(0);
  await expect(topicDialog(page)).toHaveAccessibleDescription(
    "Select the grammar topic for the cards you are about to create.",
  );
});

test("loads the topics again after a failure", async ({ page }) => {
  await createGrammarTopic("Verbs");
  let requests = 0;
  await page.route("**/api/grammar-topics", async (route) => {
    if (++requests > 1) return route.fallback();
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await findMuede(page);

  await createButton(page).click();

  await expect(
    page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem"),
  ).toHaveText(/^An error occurred\./);
  await expect(topicChoice(page)).toBeDisabled();
  await expect(continueButton(page)).toBeDisabled();
  await expect(noTopics(page)).toHaveCount(0);

  await cancelButton(page).click();
  await expect(topicDialog(page)).toHaveCount(0);
  // With the keyboard, as the notification covers the button for some seconds.
  await createButton(page).press("Enter");

  await expect(topicChoice(page).getByRole("option")).toHaveText(["Verbs"]);
});
