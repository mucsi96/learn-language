import type { Page } from "@playwright/test";
import { expectNoSidewaysScrolling, textLines } from "../app.ts";
import { cardIds, createCard, createSource, getCard, getSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name, exact: true });
const cardsSection = (page: Page) => page.getByRole("region", { name: "Cards", exact: true });
const backLink = (page: Page) => page.getByRole("link", { name: "Back to sources", exact: true });
const importJsonButton = (page: Page) => page.getByRole("button", { name: "Import JSON", exact: true });
const importingCards = (page: Page) => page.getByRole("status", { name: "Importing cards", exact: true });
const dialog = (page: Page) => page.getByRole("dialog", { name: "Import cards from JSON" });
const cardTypeChoice = (page: Page) => dialog(page).getByRole("combobox", { name: "Card type" });
const cardTypeOptions = (page: Page) => page.getByRole("option");
const expectedStructure = (page: Page) =>
  dialog(page).getByRole("figure", { name: "Expected JSON structure", exact: true });
const cardsJson = (page: Page) => dialog(page).getByRole("textbox", { name: "Cards JSON", exact: true });
const problems = (page: Page) => dialog(page).getByRole("alert");
const importButton = (page: Page) => dialog(page).getByRole("button", { name: /^Import/ });
const cancelButton = (page: Page) => dialog(page).getByRole("button", { name: "Cancel", exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
const notification = (page: Page, text: string) =>
  notifications(page).getByRole("listitem").filter({ hasText: text });
const introduction =
  "Paste a JSON array matching the selected card type. Each card needs a unique id. Simple cards require frontText and backText; speech and grammar cards require sentence; vocabulary cards require word. Other shown fields are optional. Imported cards are created as drafts.";
const expectedJson = JSON.stringify(
  [
    {
      id: "Card id",
      frontText: "Question (Markdown)",
      backText: "Answer (Markdown)",
      topic: "Optional topic",
      category: "Optional category",
    },
  ],
  null,
  2,
);
const onePod = '[{"id":"ckad-import-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]';

/** Opens the JSON page of a source and its import dialog. */
async function openImportDialog(page: Page, sourceId: string, name: string): Promise<void> {
  await page.goto(`/sources/${sourceId}/json`);
  await expect(heading(page, name)).toBeVisible();
  await importJsonButton(page).click();
  await expect(dialog(page)).toBeVisible();
}

/** A source of each single card type, for the scenarios that name only its card type. */
const newSources = {
  SIMPLE: { id: "ckad-import-invalid", name: "CKAD Import Invalid" },
  VOCABULARY: { id: "vocabulary-import-invalid", name: "Vocabulary Import Invalid" },
  SPEECH: { id: "speech-import-invalid", name: "Speech Import Invalid" },
  GRAMMAR: { id: "grammar-import-invalid", name: "Grammar Import Invalid" },
} as const;

/** Opens the import dialog of a new source with only the card type `cardType`. */
async function openImportDialogOfNewSource(
  page: Page,
  cardType: keyof typeof newSources = "SIMPLE",
): Promise<void> {
  const { id, name } = newSources[cardType];
  await createSource({ id, name, languageLevel: "A1", cardTypes: cardType });
  await openImportDialog(page, id, name);
}

const explanation =
  "Cards are added to this source by importing a JSON array matching one of its card types. Imported cards are created as drafts.";

test("the JSON page title names the source identifier", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

  await page.goto("/sources/ckad-import/json");

  await expect(heading(page, "CKAD Import")).toBeVisible();
  await expect(page).toHaveTitle("JSON / ckad-import | Learn language");
});

test("draft cards are not counted", async ({ page }) => {
  await createSource({ id: "ckad-count", name: "CKAD Count", languageLevel: "A1" });
  for (const [id, readiness] of [
    ["ckad-count-pod", "READY"],
    ["ckad-count-service", "READY"],
    ["ckad-count-deployment", "READY"],
    ["ckad-count-job", "DRAFT"],
    ["ckad-count-volume", "DRAFT"],
  ]) {
    await createCard({ id, sourceId: "ckad-count", readiness, frontText: "Q", backText: "A" });
  }

  await page.goto("/sources/ckad-count/json");

  await expect(heading(page, "CKAD Count")).toBeVisible();
  await expect(cardsSection(page).getByText("3 cards in this source", { exact: true })).toBeVisible();
});

test("a source without cards has 0 cards", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

  await page.goto("/sources/ckad-import/json");

  await expect(heading(page, "CKAD Import")).toBeVisible();
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
  await expect(cardsSection(page).getByText(explanation, { exact: true })).toBeVisible();
  await expect(backLink(page)).toHaveAttribute("href", "/sources");
});

test("the JSON page shows the source and leads back to the Sources page", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });

  await page.goto("/sources/ckad-import/json");

  await expect(heading(page, "CKAD Import")).toBeVisible();
  await expect(backLink(page)).toBeVisible();
  await expect(importJsonButton(page)).toBeEnabled();
  await expect(cardsSection(page).getByText(explanation, { exact: true })).toBeVisible();

  await backLink(page).click();

  await expect(page.getByRole("heading", { level: 1, name: "Sources", exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/sources$/);
});

test("the JSON page of an unknown source cannot import", async ({ page }) => {
  await page.goto("/sources/no-such-source/json");

  await expect(heading(page, "no-such-source")).toBeVisible();
  await expect(page).toHaveTitle("JSON / no-such-source | Learn language");
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
  await expect(importJsonButton(page)).toBeDisabled();
  await expect(backLink(page)).toHaveAttribute("href", "/sources");
});

test("the JSON page fits a phone screen", async ({ page }) => {
  const name = "Certified Kubernetes Application Developer Preparation With A Very Long Name";
  await createSource({
    id: "certified-kubernetes-application-developer-preparation-with-a-very-long-name",
    name,
    languageLevel: "A1",
  });
  await page.setViewportSize({ width: 390, height: 844 });

  await page.goto("/sources/certified-kubernetes-application-developer-preparation-with-a-very-long-name/json");

  await expect(heading(page, name)).toBeVisible();
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
  await expectNoSidewaysScrolling(page);
});

test("the JSON page of a source with an empty identifier shows the source", async ({ page }) => {
  await createSource({ id: "", name: "!?", languageLevel: "A1" });

  await page.goto("/sources//json");

  await expect(heading(page, "!?")).toBeVisible();
  await expect(page).toHaveTitle("JSON /  | Learn language");
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
});

test("the import dialog shows the expected structure and starts disabled", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await page.goto("/sources/ckad-import/json");

  await importJsonButton(page).click();

  await expect(dialog(page)).toBeVisible();
  await expect(dialog(page).getByText(introduction, { exact: true })).toBeVisible();
  await expect(cardTypeChoice(page)).toHaveText("Simple");
  await expect(expectedStructure(page)).toBeVisible();
  expect(await expectedStructure(page).innerText()).toBe(expectedJson);
  await expect(cardsJson(page)).toHaveValue("");
  await expect(importButton(page)).toHaveText("Import");
  await expect(importButton(page)).toBeDisabled();
});

test("one card is counted in the singular", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await openImportDialog(page, "ckad-import", "CKAD Import");

  await cardsJson(page).fill(onePod);

  await expect(importButton(page)).toHaveText("Import 1 card");
  await expect(importButton(page)).toBeEnabled();
});

test("empty text is not an error", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await openImportDialog(page, "ckad-import", "CKAD Import");

  await cardsJson(page).fill("     ");

  await expect(problems(page)).toHaveCount(0);
  await expect(importButton(page)).toHaveText("Import");
  await expect(importButton(page)).toBeDisabled();
});

test("cancelling imports nothing", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await openImportDialog(page, "ckad-import", "CKAD Import");

  await cardsJson(page).fill(onePod);
  await expect(importButton(page)).toHaveText("Import 1 card");
  await cancelButton(page).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect(notifications(page).getByRole("listitem")).toHaveCount(0);
  expect(await cardIds("ckad-import")).toEqual([]);
});

test("valid simple cards are imported as drafts", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await openImportDialog(page, "ckad-import", "CKAD Import");

  for (const field of ["id", "frontText", "backText", "topic", "category"]) {
    await expect(expectedStructure(page)).toContainText(`"${field}"`);
  }
  await expect(importButton(page)).toBeDisabled();

  await cardsJson(page).fill("not valid json");

  await expect(problems(page)).toHaveText(/^Invalid JSON/);
  await expect(importButton(page)).toBeDisabled();

  await cardsJson(page).fill(
    JSON.stringify([
      {
        id: "ckad-import-pod",
        frontText: "What is a **Pod**?",
        backText: "The smallest deployable unit.",
        topic: "Pods",
        category: "Workloads",
      },
      {
        id: "ckad-import-service",
        frontText: "What is a Service?",
        backText: "A stable endpoint for a set of pods.",
      },
    ]),
  );
  await dialog(page).getByRole("button", { name: "Import 2 cards", exact: true }).click();

  await expect(dialog(page)).toHaveCount(0);
  await expect(notification(page, "Imported 2 cards as drafts")).toBeVisible();
  expect(await cardIds("ckad-import")).toEqual(["ckad-import-pod", "ckad-import-service"]);
  expect(await getCard("ckad-import-pod")).toMatchObject({
    sourceId: "ckad-import",
    type: "SIMPLE",
    readiness: "DRAFT",
    data: {
      frontText: "What is a **Pod**?",
      backText: "The smallest deployable unit.",
      topic: "Pods",
      category: "Workloads",
    },
  });
  expect(await getCard("ckad-import-service")).toMatchObject({
    sourceId: "ckad-import",
    type: "SIMPLE",
    readiness: "DRAFT",
    data: { frontText: "What is a Service?", backText: "A stable endpoint for a set of pods." },
  });
  expect((await getCard("ckad-import-service"))?.data).toEqual({
    frontText: "What is a Service?",
    backText: "A stable endpoint for a set of pods.",
  });
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
});

test("wrong shapes and missing required fields are reported", async ({ page }) => {
  await openImportDialogOfNewSource(page);

  await cardsJson(page).fill('{"frontText": "not an array"}');
  await expect(problems(page)).toHaveText("Expected a JSON array of cards.");

  await cardsJson(page).fill("[]");
  await expect(problems(page)).toHaveText("The array contains no cards.");

  await cardsJson(page).fill('[{"id":"card-1","frontText":"Question","backText":"Answer","category":123}]');
  await expect(problems(page)).toHaveText('Card 1: "category" must be a string.');

  await cardsJson(page).fill('[{"frontText":"Question","backText":"Answer"}]');
  await expect(problems(page)).toHaveText('Card 1: "id" must be a non-empty string.');

  await cardsJson(page).fill(
    '[{"id":"card-1","frontText":"Question without an answer"},{"id":"card-2","backText":"Answer without a question"}]',
  );
  await expect(problems(page)).toContainText('Card 1: "backText" must be a non-empty string.');
  await expect(problems(page)).toContainText('Card 2: "frontText" must be a non-empty string.');
  await expect(importButton(page)).toBeDisabled();
});

test("unknown fields are rejected", async ({ page }) => {
  await openImportDialogOfNewSource(page);

  await cardsJson(page).fill('[{"id":"card-1","frontText":"Q","backText":"A","hint":"H"}]');

  await expect(problems(page)).toHaveText('Card 1: unexpected field "hint".');
  await expect(importButton(page)).toBeDisabled();
});

test("a required field of only white space is missing", async ({ page }) => {
  await openImportDialogOfNewSource(page);

  await cardsJson(page).fill('[{"id":"card-1","frontText":"   ","backText":"A"}]');

  await expect(problems(page)).toHaveText('Card 1: "frontText" must be a non-empty string.');
  await expect(importButton(page)).toBeDisabled();
});

test("an entry that is not an object is reported", async ({ page }) => {
  await openImportDialogOfNewSource(page);

  await cardsJson(page).fill('[{"id":"card-1","frontText":"Q","backText":"A"},"card-2"]');

  await expect(problems(page)).toHaveText("Card 2: expected an object.");
  await expect(importButton(page)).toBeDisabled();
});

test("several problems of one card are listed in order", async ({ page }) => {
  await openImportDialogOfNewSource(page);

  await cardsJson(page).fill('[{"id":"","frontText":"Q","topic":null,"level":"easy"}]');

  await expect.poll(() => textLines(problems(page))).toEqual([
    'Card 1: "id" must be a non-empty string.',
    'Card 1: "backText" must be a non-empty string.',
    'Card 1: "topic" must be a string.',
    'Card 1: unexpected field "level".',
  ]);
  await expect(importButton(page)).toBeDisabled();
});

test("duplicate ids are rejected", async ({ page }) => {
  await openImportDialogOfNewSource(page);

  await cardsJson(page).fill(
    '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":" card-1 ","frontText":"Q2","backText":"A2"}]',
  );

  await expect(problems(page)).toHaveText("Card ids must be unique within an import.");
  expect(await textLines(problems(page))).toEqual(["Card ids must be unique within an import."]);
  await expect(importButton(page)).toBeDisabled();

  await cardsJson(page).fill(
    '[{"id":"card-1","frontText":"Q1","backText":"A1"},{"id":"card-2","frontText":"Q2","backText":"A2"}]',
  );

  await expect(problems(page)).toHaveCount(0);
  await expect(importButton(page)).toHaveText("Import 2 cards");
  await expect(importButton(page)).toBeEnabled();
});

test("an imported card is new and never studied", async ({ page }) => {
  await createSource({ id: "ckad-new", name: "CKAD New", languageLevel: "A1" });
  await openImportDialog(page, "ckad-new", "CKAD New");

  await cardsJson(page).fill(
    '[{"id":"ckad-new-pod","frontText":"What is a Pod?","backText":"The smallest deployable unit."}]',
  );
  await importButton(page).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  const importedBy = new Date();
  const card = await getCard("ckad-new-pod");
  expect(card).toMatchObject({ readiness: "DRAFT", state: "NEW", reps: 0, lapses: 0, lastReview: null });
  expect(card!.due.getTime()).toBeLessThanOrEqual(importedBy.getTime());
  await expect(cardsSection(page).getByText("0 cards in this source", { exact: true })).toBeVisible();
});

test("texts are trimmed and empty optional fields left out", async ({ page }) => {
  await createSource({ id: "ckad-trim", name: "CKAD Trim", languageLevel: "A1" });
  await openImportDialog(page, "ckad-trim", "CKAD Trim");

  await cardsJson(page).fill(
    '[{"id":"  ckad-trim-pod  ","frontText":"  What is a Pod?  ","backText":"\\nThe smallest deployable unit.\\n","topic":"   ","category":" Workloads "}]',
  );
  await importButton(page).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  expect(await cardIds("ckad-trim")).toEqual(["ckad-trim-pod"]);
  expect(await getCard("ckad-trim-pod")).toMatchObject({
    readiness: "DRAFT",
    data: { frontText: "What is a Pod?", backText: "The smallest deployable unit.", category: "Workloads" },
  });
  expect((await getCard("ckad-trim-pod"))?.data).toEqual({
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    category: "Workloads",
  });
});

test("cards that fail to save are reported", async ({ page }) => {
  await createSource({ id: "ckad-import-fail", name: "CKAD Import Fail", languageLevel: "A1" });
  let saves = 0;
  await page.route("**/api/cards", async (route) => {
    saves += 1;
    if (saves === 1) {
      await route.abort("connectionfailed");
    } else {
      await route.fallback();
    }
  });
  await openImportDialog(page, "ckad-import-fail", "CKAD Import Fail");

  await cardsJson(page).fill(
    JSON.stringify([
      { id: "ckad-fail-pod", frontText: "What is a Pod?", backText: "The smallest deployable unit." },
      { id: "ckad-fail-service", frontText: "What is a Service?", backText: "A stable endpoint for pods." },
    ]),
  );
  await importButton(page).click();

  await expect(notification(page, "Failed to import 1 of 2 cards")).toBeVisible();
  const ids = await cardIds("ckad-import-fail");
  expect(ids).toHaveLength(1);
  expect(await getCard(ids[0])).toMatchObject({ readiness: "DRAFT" });
});

test("progress is shown while importing", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  let finishSaving = () => {};
  const saving = new Promise<void>((resolve) => (finishSaving = resolve));
  await page.route("**/api/cards", async (route) => {
    await saving;
    await route.fallback();
  });
  await openImportDialog(page, "ckad-import", "CKAD Import");

  await cardsJson(page).fill(onePod);
  await importButton(page).click();

  await expect(importingCards(page)).toBeVisible();
  await expect(importJsonButton(page)).toBeDisabled();

  finishSaving();

  const done = notification(page, "Imported 1 cards as drafts");
  await expect(done).toBeVisible();
  await expect(done.getByRole("button", { name: "Dismiss", exact: true })).toBeVisible();
  await expect(importingCards(page)).toHaveCount(0);
  await expect(importJsonButton(page)).toBeEnabled();
});

test("the import dialog fits a phone screen", async ({ page }) => {
  await createSource({ id: "ckad-import", name: "CKAD Import", languageLevel: "A1" });
  await page.setViewportSize({ width: 390, height: 500 });
  await openImportDialog(page, "ckad-import", "CKAD Import");

  await cardsJson(page).fill(
    '[{"id":"card-1","frontText":"Question without an answer"},{"backText":"Answer without a question"},"card-3",{"id":"card-4","frontText":"Q","backText":"A","topic":null,"category":7}]',
  );

  await expect(problems(page)).toContainText("Card 3: expected an object.");
  await expectNoSidewaysScrolling(page);
  const box = await dialog(page).boundingBox();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(390);
  expect(box!.y + box!.height).toBeLessThanOrEqual(500);
  expect(
    await dialog(page).evaluate((element) => element.scrollWidth - element.clientWidth),
  ).toBeLessThanOrEqual(0);
  await cancelButton(page).scrollIntoViewIfNeeded();
  await cancelButton(page).click();
  await expect(dialog(page)).toHaveCount(0);
});

test("the introduction names every card type's required fields", async ({ page }) => {
  await createSource({ id: "json-vocabulary", name: "JSON Vocabulary", languageLevel: "A1", cardTypes: "VOCABULARY" });

  await openImportDialog(page, "json-vocabulary", "JSON Vocabulary");

  await expect(dialog(page).getByText(introduction, { exact: true })).toBeVisible();
});

test("a single card type is chosen from the start", async ({ page }) => {
  await createSource({ id: "json-vocabulary", name: "JSON Vocabulary", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await openImportDialog(page, "json-vocabulary", "JSON Vocabulary");

  await expect(cardTypeChoice(page)).toHaveText("Vocabulary");

  await cardTypeChoice(page).click();

  await expect(cardTypeOptions(page)).toHaveText(["Vocabulary"]);
});

test("the vocabulary structure is shown", async ({ page }) => {
  await openImportDialogOfNewSource(page, "VOCABULARY");

  await expect(expectedStructure(page)).toBeVisible();
  expect(await expectedStructure(page).innerText()).toBe(
    JSON.stringify(
      [
        {
          id: "vocabulary-1",
          word: "das Haus",
          hu: "ház",
          en: "house",
          ch: "s Huus",
          example: "Das Haus ist groß.",
        },
      ],
      null,
      2,
    ),
  );
});

test("a vocabulary card with only its word", async ({ page }) => {
  await createSource({ id: "wortschatz", name: "Wortschatz", languageLevel: "A1", cardTypes: "VOCABULARY" });
  await openImportDialog(page, "wortschatz", "Wortschatz");

  await cardsJson(page).fill('[{"id":"wortschatz-baum","word":" der Baum ","hu":"fa","example":"   "}]');
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  expect(await cardIds("wortschatz")).toEqual(["wortschatz-baum"]);
  expect(await getCard("wortschatz-baum")).toMatchObject({
    sourceId: "wortschatz",
    type: "VOCABULARY",
    readiness: "DRAFT",
    state: "NEW",
    data: { word: "der Baum", translation: { hu: "fa" }, examples: [] },
  });
  expect((await getCard("wortschatz-baum"))?.data).toEqual({
    word: "der Baum",
    translation: { hu: "fa" },
    examples: [],
  });
});

test("a field of another card type is rejected", async ({ page }) => {
  await openImportDialogOfNewSource(page, "VOCABULARY");

  await cardsJson(page).fill('[{"id":"v-1","word":"Haus","frontText":"Q"}]');

  await expect(problems(page)).toHaveText('Card 1: unexpected field "frontText".');
  await expect(importButton(page)).toBeDisabled();
});

test("problems of a vocabulary card are listed in order", async ({ page }) => {
  await openImportDialogOfNewSource(page, "VOCABULARY");

  await cardsJson(page).fill('[{"sentence":"Das Haus ist groß.","example":7,"hu":false}]');

  await expect.poll(() => textLines(problems(page))).toEqual([
    'Card 1: "id" must be a non-empty string.',
    'Card 1: "word" must be a non-empty string.',
    'Card 1: "hu" must be a string.',
    'Card 1: "example" must be a string.',
    'Card 1: unexpected field "sentence".',
  ]);
  await expect(importButton(page)).toBeDisabled();
});

test("the speech structure is shown", async ({ page }) => {
  await openImportDialogOfNewSource(page, "SPEECH");

  await expect(expectedStructure(page)).toBeVisible();
  expect(await expectedStructure(page).innerText()).toBe(
    JSON.stringify(
      [
        {
          id: "speech-1",
          sentence: "Wie geht es dir?",
          hu: "Hogy vagy?",
          en: "How are you?",
          ch: "Wie gahts dir?",
        },
      ],
      null,
      2,
    ),
  );
});

test("a speech card with some translations", async ({ page }) => {
  await createSource({ id: "saetze", name: "Sätze", languageLevel: "A1", cardTypes: "SPEECH" });
  await openImportDialog(page, "saetze", "Sätze");

  await cardsJson(page).fill('[{"id":"saetze-abend","sentence":"Guten Abend!","hu":"Jó estét!","ch":"Guete Abig!"}]');
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  expect(await getCard("saetze-abend")).toMatchObject({
    sourceId: "saetze",
    type: "SPEECH",
    readiness: "DRAFT",
  });
  expect((await getCard("saetze-abend"))?.data).toEqual({
    examples: [{ de: "Guten Abend!", translation: { hu: "Jó estét!", ch: "Guete Abig!" } }],
  });
});

test("grammar fields are not speech fields", async ({ page }) => {
  await openImportDialogOfNewSource(page, "SPEECH");

  await cardsJson(page).fill('[{"id":"s-1","sentence":"Guten Tag!","hint":"Greeting"}]');

  await expect(problems(page)).toHaveText('Card 1: unexpected field "hint".');
  await expect(importButton(page)).toBeDisabled();
});

test("a problem of a later speech entry names its position", async ({ page }) => {
  await openImportDialogOfNewSource(page, "SPEECH");

  await cardsJson(page).fill('[{"id":"s-1","sentence":"Guten Tag!"},{"id":"s-2"}]');

  await expect(problems(page)).toHaveText('Card 2: "sentence" must be a non-empty string.');
  await expect(importButton(page)).toBeDisabled();
});

test("the grammar structure is shown", async ({ page }) => {
  await openImportDialogOfNewSource(page, "GRAMMAR");

  await expect(expectedStructure(page)).toBeVisible();
  expect(await expectedStructure(page).innerText()).toBe(
    JSON.stringify(
      [
        {
          id: "grammar-1",
          sentence: "Ich bin gestern nach Hause gegangen.",
          hu: "Tegnap hazamentem.",
          grammarTopic: "Perfekt",
          hint: "Use sein with movement verbs.",
        },
      ],
      null,
      2,
    ),
  );
});

test("a grammar card with only its sentence", async ({ page }) => {
  await createSource({ id: "grammatik", name: "Grammatik", languageLevel: "A1", cardTypes: "GRAMMAR" });
  await openImportDialog(page, "grammatik", "Grammatik");

  await cardsJson(page).fill('[{"id":"grammatik-perfekt","sentence":"Ich bin nach Hause gegangen."}]');
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  expect(await getCard("grammatik-perfekt")).toMatchObject({
    sourceId: "grammatik",
    type: "GRAMMAR",
    readiness: "DRAFT",
  });
  expect((await getCard("grammatik-perfekt"))?.data).toEqual({
    examples: [{ de: "Ich bin nach Hause gegangen.", translation: {} }],
  });
});

test("English and Swiss German are not grammar fields", async ({ page }) => {
  await openImportDialogOfNewSource(page, "GRAMMAR");

  await cardsJson(page).fill('[{"id":"g-1","sentence":"Ich gehe.","en":"I go."}]');

  await expect(problems(page)).toHaveText('Card 1: unexpected field "en".');
  await expect(importButton(page)).toBeDisabled();
});

test("the source's card types are offered in a fixed order", async ({ page }) => {
  await createSource({
    id: "mixed-json",
    name: "Mixed JSON",
    languageLevel: "A1",
    cardTypes: "SPEECH,GRAMMAR,VOCABULARY",
  });
  await openImportDialog(page, "mixed-json", "Mixed JSON");

  await expect(cardTypeChoice(page)).toHaveText("Speech");

  await cardTypeChoice(page).click();

  await expect(cardTypeOptions(page)).toHaveText(["Vocabulary", "Speech", "Grammar"]);
  await expect(page.getByRole("option", { name: "Simple", exact: true })).toHaveCount(0);
});

test("changing the card type checks the text again", async ({ page }) => {
  await createSource({
    id: "mixed-json",
    name: "Mixed JSON",
    languageLevel: "A1",
    cardTypes: "SPEECH,GRAMMAR,VOCABULARY",
  });
  await openImportDialog(page, "mixed-json", "Mixed JSON");

  await cardsJson(page).fill('[{"id":"mixed-1","sentence":"Guten Tag!"}]');

  await expect(importButton(page)).toBeEnabled();
  await expect(importButton(page)).toHaveText("Import 1 card");

  await cardTypeChoice(page).click();

  await expect(cardTypeOptions(page)).toHaveText(["Vocabulary", "Speech", "Grammar"]);
  await expect(page.getByRole("option", { name: "Simple", exact: true })).toHaveCount(0);

  await page.getByRole("option", { name: "Grammar", exact: true }).click();

  await expect(expectedStructure(page)).toContainText("grammarTopic");

  await cardTypeChoice(page).click();
  await page.getByRole("option", { name: "Vocabulary", exact: true }).click();

  await expect(expectedStructure(page)).toContainText("word");
  await expect(expectedStructure(page)).not.toContainText("grammarTopic");
  await expect(problems(page)).toContainText('Card 1: "word" must be a non-empty string.');
  await expect(importButton(page)).toHaveText("Import");
  await expect(importButton(page)).toBeDisabled();
  await expect(cardsJson(page)).toHaveValue('[{"id":"mixed-1","sentence":"Guten Tag!"}]');

  await cardsJson(page).fill('[{"id":"mixed-1","word":"Haus"},{"id":"mixed-1","word":"Baum"}]');

  await expect(problems(page)).toHaveText("Card ids must be unique within an import.");

  await cardsJson(page).fill('[{"id":"mixed-1","word":"Haus"}]');
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  expect(await getCard("mixed-1")).toMatchObject({
    sourceId: "mixed-json",
    type: "VOCABULARY",
    data: { word: "Haus" },
  });
});

/**
 * Adds a JSON source with a single card type at the level A1 through the
 * "Add Source" dialog of the Sources page.
 */
async function addSingleTypeSource(page: Page, name: string, cardType: string): Promise<void> {
  await page.goto("/sources");
  await page.getByRole("button", { name: "Add Source", exact: true }).click();
  const addSource = page.getByRole("dialog", { name: "Add New Source" });
  await addSource.getByRole("textbox", { name: "Name" }).fill(name);
  await addSource.getByRole("radio", { name: "JSON", exact: true }).check();
  await addSource
    .getByRole("group", { name: "Card Types", exact: true })
    .getByRole("checkbox", { name: cardType, exact: true })
    .check();
  await addSource.getByRole("combobox", { name: "Language Level" }).click();
  await page.getByRole("option", { name: "A1 - Beginner", exact: true }).click();
  await addSource.getByRole("button", { name: "Create", exact: true }).click();
  await expect(addSource).toHaveCount(0);
}

/** Opens a listed source's JSON page from its actions menu, then its import dialog. */
async function openImportFromActionsMenu(page: Page, name: string): Promise<void> {
  await page
    .getByRole("table", { name: "Sources" })
    .getByRole("button", { name: `Actions for ${name}`, exact: true })
    .click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Pages", exact: true }).click();
  await expect(heading(page, name)).toBeVisible();
  await importJsonButton(page).click();
  await expect(dialog(page)).toBeVisible();
}

test("creates a speech source and imports a speech card", async ({ page }) => {
  await addSingleTypeSource(page, "JSON Speech", "Speech");

  await expect.poll(async () => (await getSource("json-speech"))?.cardTypes).toBe("SPEECH");

  await openImportFromActionsMenu(page, "JSON Speech");

  await expect(cardTypeChoice(page)).toHaveText("Speech");
  await expect(expectedStructure(page)).toContainText("sentence");
  await expect(expectedStructure(page)).not.toContainText("frontText");

  await cardsJson(page).fill('[{"id":"json-speech-1"}]');

  await expect(problems(page)).toContainText('"sentence" must be a non-empty string.');
  await expect(importButton(page)).toHaveText("Import");
  await expect(importButton(page)).toBeDisabled();

  await cardsJson(page).fill(
    '[{"id":"json-speech-1","sentence":"Wie geht es dir?","hu":123,"en":"How are you?","ch":"Wie gahts dir?"}]',
  );

  await expect(problems(page)).toContainText('"hu" must be a string.');

  await cardsJson(page).fill(
    '[{"id":"json-speech-1","sentence":"Wie geht es dir?","hu":"Hogy vagy?","en":"How are you?","ch":"Wie gahts dir?"}]',
  );
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  await expect.poll(() => getCard("json-speech-1")).toMatchObject({
    sourceId: "json-speech",
    type: "SPEECH",
    readiness: "DRAFT",
    state: "NEW",
  });
  expect((await getCard("json-speech-1"))?.data).toEqual({
    examples: [
      {
        de: "Wie geht es dir?",
        translation: { hu: "Hogy vagy?", en: "How are you?", ch: "Wie gahts dir?" },
      },
    ],
  });
});

test("creates a grammar source and imports a grammar card", async ({ page }) => {
  await addSingleTypeSource(page, "JSON Grammar", "Grammar");

  await expect.poll(async () => (await getSource("json-grammar"))?.cardTypes).toBe("GRAMMAR");

  await openImportFromActionsMenu(page, "JSON Grammar");

  await expect(cardTypeChoice(page)).toHaveText("Grammar");
  await expect(expectedStructure(page)).toContainText("sentence");
  await expect(expectedStructure(page)).not.toContainText("frontText");

  await cardsJson(page).fill('[{"id":"json-grammar-1"}]');

  await expect(problems(page)).toContainText('"sentence" must be a non-empty string.');
  await expect(importButton(page)).toHaveText("Import");
  await expect(importButton(page)).toBeDisabled();

  await cardsJson(page).fill(
    '[{"id":"json-grammar-1","sentence":"Ich bin gestern nach Hause gegangen.","hu":123,"grammarTopic":"Perfekt","hint":"Use sein with movement verbs."}]',
  );

  await expect(problems(page)).toContainText('"hu" must be a string.');

  await cardsJson(page).fill(
    '[{"id":"json-grammar-1","sentence":"Ich bin gestern nach Hause gegangen.","hu":"Tegnap hazamentem.","grammarTopic":"Perfekt","hint":"Use sein with movement verbs."}]',
  );
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  await expect.poll(() => getCard("json-grammar-1")).toMatchObject({
    sourceId: "json-grammar",
    type: "GRAMMAR",
    readiness: "DRAFT",
    state: "NEW",
  });
  expect((await getCard("json-grammar-1"))?.data).toEqual({
    examples: [{ de: "Ich bin gestern nach Hause gegangen.", translation: { hu: "Tegnap hazamentem." } }],
    grammarTopic: "Perfekt",
    hint: "Use sein with movement verbs.",
  });
});

test("creates a vocabulary source and imports a vocabulary card", async ({ page }) => {
  await addSingleTypeSource(page, "JSON Vocabulary", "Vocabulary");

  await expect.poll(async () => (await getSource("json-vocabulary"))?.cardTypes).toBe("VOCABULARY");

  await openImportFromActionsMenu(page, "JSON Vocabulary");

  await expect(cardTypeChoice(page)).toHaveText("Vocabulary");
  await expect(expectedStructure(page)).toContainText("word");
  await expect(expectedStructure(page)).not.toContainText("frontText");

  await cardsJson(page).fill('[{"id":"json-vocabulary-1"}]');

  await expect(problems(page)).toContainText('"word" must be a non-empty string.');
  await expect(importButton(page)).toHaveText("Import");
  await expect(importButton(page)).toBeDisabled();

  await cardsJson(page).fill(
    '[{"id":"json-vocabulary-1","word":"das Haus","hu":123,"en":"house","ch":"s Huus","example":"Das Haus ist groß."}]',
  );

  await expect(problems(page)).toContainText('"hu" must be a string.');

  await cardsJson(page).fill(
    '[{"id":"json-vocabulary-1","word":"das Haus","hu":"ház","en":"house","ch":"s Huus","example":"Das Haus ist groß."}]',
  );
  await dialog(page).getByRole("button", { name: "Import 1 card", exact: true }).click();

  await expect(notification(page, "Imported 1 cards as drafts")).toBeVisible();
  await expect.poll(() => getCard("json-vocabulary-1")).toMatchObject({
    sourceId: "json-vocabulary",
    type: "VOCABULARY",
    readiness: "DRAFT",
    state: "NEW",
  });
  expect((await getCard("json-vocabulary-1"))?.data).toEqual({
    word: "das Haus",
    translation: { hu: "ház", en: "house", ch: "s Huus" },
    examples: [{ de: "Das Haus ist groß.", translation: {} }],
  });
});
