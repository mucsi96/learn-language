import type { Locator, Page } from "@playwright/test";
import { answerScenes, drawPicture, holdPictures, releasePictures } from "../ai.ts";
import { goWithinApp, pictureColor } from "../app.ts";
import { createPictures, createVocabularyCard, yellowPictureId } from "../cards.ts";
import { createSource, enableModels, getCard, setImageCounts } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { redPicture, yellowPicture } from "../pictures.ts";

const reviewAddress = "/cards-in-review";

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const approveButton = (page: Page) => button(page, "Mark as reviewed");
const reviewHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Cards In Review", exact: true });
const noCards = (page: Page) => page.getByRole("heading", { name: "No cards in review", exact: true });
const placeholder = (page: Page) => page.getByRole("status", { name: "Loading cards in review", exact: true });
/** The card on the Cards In Review page headed by its German word. */
const reviewCard = (page: Page, word: string) => page.getByRole("article", { name: word, exact: true });
const saveButton = (card: Locator) => card.getByRole("button", { name: "Save card", exact: true });
const hungarian = (card: Locator) => card.getByRole("textbox", { name: "Hungarian translation", exact: true });
const notices = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
/** What is written below each picture on the page. */
const figures = (page: Page) => page.getByRole("main").getByRole("figure");
const notice = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByText(text, { exact: true });

/** A vocabulary card's content as stored. */
type StoredVocabulary = {
  translation: { hu?: string };
  examples: { images?: { id: string; isFavorite?: boolean; model?: string }[] }[];
};

async function storedVocabulary(id: string): Promise<StoredVocabulary> {
  return (await getCard(id))?.data as StoredVocabulary;
}

/** The model and favourite mark of each picture of the card's first example, as stored. */
async function storedPictures(id: string) {
  return (await storedVocabulary(id)).examples[0].images?.map(({ model, isFavorite }) => [model, isFavorite]);
}

/** The moment that many times 24 hours ago. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

/** Adds Goethe A1 with verstehen-erteni waiting in review, due 2 days ago, without a favourite picture. */
async function createVerstehen(): Promise<void> {
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    id: "verstehen-erteni",
    sourcePageNumber: 15,
    readiness: "IN_REVIEW",
    due: daysAgo(2),
    word: "verstehen",
    wordType: "VERB",
    hungarian: "érteni",
    english: "to understand",
    swissGerman: "verstoh",
    examples: [
      { german: "Ich verstehe Deutsch.", chosen: true, pictures: [{ id: yellowPictureId, favourite: false }] },
    ],
  });
}

/** Adds Goethe B1 with sprechen-beszelni waiting in review, due yesterday, without examples. */
async function createSprechen(): Promise<void> {
  await createSource({ id: "goethe-b1", name: "Goethe B1", languageLevel: "B1", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "sprechen-beszelni",
    sourceId: "goethe-b1",
    sourcePageNumber: 22,
    readiness: "IN_REVIEW",
    due: daysAgo(1),
    word: "sprechen",
    wordType: "VERB",
    hungarian: "beszélni",
    english: "to speak",
  });
}

test("the profile menu leads to the cards in review", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();

  const entries = page.getByRole("menu").getByRole("menuitem");
  await expect(entries).toHaveText(["Sources", "Review cards", "Settings", "Model usage"]);
  const entry = page.getByRole("menu").getByRole("menuitem", { name: "Review cards", exact: true });
  await expect(entry).toHaveAttribute("href", reviewAddress);

  await entry.click();

  await expect(reviewHeading(page)).toBeVisible();
});

test("the page opens by its address and survives a reload", async ({ page }) => {
  await page.goto(reviewAddress);

  await expect(page).toHaveTitle("Cards In Review | Learn language");

  await page.reload();

  await expect(reviewHeading(page)).toBeVisible();
});

test("lists the cards in review of all sources, earliest due first", async ({ page }) => {
  // Added first, so the order on the page is not the order they were added in.
  await createSprechen();
  await createVerstehen();
  await createSource({ id: "goethe-a2", name: "Goethe A2", languageLevel: "A2", cardTypes: "VOCABULARY" });
  await createVocabularyCard({
    id: "lernen-tanulni",
    sourceId: "goethe-a2",
    sourcePageNumber: 10,
    word: "lernen",
    wordType: "VERB",
  });

  await page.goto(reviewAddress);

  await expect(field(page, "German translation")).toHaveCount(2);
  await expect(field(page, "German translation").first()).toHaveValue("verstehen");
  await expect(field(page, "German translation").last()).toHaveValue("sprechen");
  const verstehen = reviewCard(page, "verstehen");
  await expect(hungarian(verstehen)).toHaveValue("érteni");
  await expect(verstehen.getByRole("textbox", { name: "English translation", exact: true })).toHaveValue(
    "to understand",
  );
  await expect(verstehen.getByRole("textbox", { name: "Swiss German translation", exact: true })).toHaveValue(
    "verstoh",
  );
  await expect(verstehen.getByRole("radio", { name: "Example 1", exact: true })).toBeChecked();
  await expect(verstehen.getByRole("textbox", { name: "Example in German", exact: true })).toHaveValue(
    "Ich verstehe Deutsch.",
  );
  expect(await pictureColor(verstehen.getByRole("img", { name: "Ich verstehe Deutsch.", exact: true }))).toBe(
    yellowPicture.color,
  );
  const sprechen = reviewCard(page, "sprechen");
  await expect(hungarian(sprechen)).toHaveValue("beszélni");
  await expect(sprechen.getByRole("textbox", { name: "English translation", exact: true })).toHaveValue("to speak");
  await expect(sprechen.getByRole("radio")).toHaveCount(0);
});

test("lists only cards waiting in review", async ({ page }) => {
  await createSource(goetheA1);
  for (const [word, readiness] of [
    ["Entwurf", "DRAFT"],
    ["Hund", "READY"],
    ["Katze", "IN_REVIEW"],
    ["Maus", "REVIEWED"],
    ["Vogel", "KNOWN"],
  ]) {
    await createVocabularyCard({ id: word, word, readiness });
  }

  await page.goto(reviewAddress);

  await expect(field(page, "German translation")).toHaveCount(1);
  await expect(field(page, "German translation")).toHaveValue("Katze");
});

test("says that no cards are in review", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "fertig-kesz",
    word: "fertig",
    wordType: "ADJECTIVE",
    hungarian: "kész",
    english: "ready",
  });

  await page.goto(reviewAddress);

  await expect(noCards(page)).toBeVisible();
  await expect(field(page, "German translation")).toHaveCount(0);
});

test("a placeholder stands in while the cards load", async ({ page }) => {
  await createVerstehen();
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/cards/in-review", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto(reviewAddress);

  await expect(reviewHeading(page)).toBeVisible();
  await expect(placeholder(page)).toBeVisible();
  await expect(noCards(page)).toHaveCount(0);

  answer();

  await expect(field(page, "German translation")).toHaveValue("verstehen");
  await expect(placeholder(page)).toHaveCount(0);
});

test("reports that the cards cannot be loaded", async ({ page }) => {
  await createVerstehen();
  await page.route("**/api/cards/in-review", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(reviewAddress);

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(reviewHeading(page)).toBeVisible();
  await expect(placeholder(page)).toHaveCount(0);
  await expect(noCards(page)).toHaveCount(0);
});

test("Save card saves one card and keeps it in review", async ({ page }) => {
  await createVerstehen();
  await createSprechen();
  const sprechenBefore = await getCard("sprechen-beszelni");
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  const sprechen = reviewCard(page, "sprechen");
  await expect(saveButton(verstehen)).toBeDisabled();
  await expect(saveButton(sprechen)).toBeDisabled();

  await hungarian(verstehen).fill("megérteni");

  await expect(saveButton(verstehen)).toBeEnabled();
  await expect(saveButton(sprechen)).toBeDisabled();

  await saveButton(verstehen).click();

  // The button is unavailable while saving too, so the stored card tells when it is done.
  await expect.poll(async () => (await storedVocabulary("verstehen-erteni")).translation.hu).toBe("megérteni");
  await expect(saveButton(verstehen)).toBeDisabled();
  await expect(notices(page)).toHaveCount(0);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("IN_REVIEW");
  expect(await getCard("sprechen-beszelni")).toEqual(sprechenBefore);

  await page.reload();

  await expect(page.getByRole("article")).toHaveCount(2);
  await expect(hungarian(verstehen)).toHaveValue("megérteni");
  await expect(hungarian(sprechen)).toHaveValue("beszélni");
});

test("a failed save keeps the changes, so Save card can be tried again", async ({ page }) => {
  await createVerstehen();
  let fail = () => {};
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route("**/api/card?*", async (route) => {
    await failing;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  await hungarian(verstehen).fill("megérteni");

  await saveButton(verstehen).click();

  await expect(saveButton(verstehen)).toBeDisabled();

  fail();

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(hungarian(verstehen)).toHaveValue("megérteni");
  await expect(saveButton(verstehen)).toBeEnabled();
  expect((await storedVocabulary("verstehen-erteni")).translation.hu).toBe("érteni");
});

test("a card is headed by its word as last saved", async ({ page }) => {
  await createVerstehen();
  await page.goto(reviewAddress);
  const card = page.getByRole("article");

  await field(page, "German translation").fill("begreifen");

  await expect(card.getByRole("heading", { level: 2 })).toHaveText("verstehen");

  await saveButton(card).click();

  await expect(card.getByRole("heading", { level: 2 })).toHaveText("begreifen");
  // The heading follows the finished save, so its message would be there by now.
  await expect(notices(page)).toHaveCount(0);
});

test("the Edit Card page starts with the content saved while reviewing", async ({ page }) => {
  await createVerstehen();
  await page.goto("/sources/goethe-a1/cards/verstehen-erteni");
  await expect(field(page, "Hungarian translation")).toHaveValue("érteni");
  await goWithinApp(page, reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  await hungarian(verstehen).fill("megérteni");
  await saveButton(verstehen).click();
  await expect.poll(async () => (await storedVocabulary("verstehen-erteni")).translation.hu).toBe("megérteni");
  await expect(saveButton(verstehen)).toBeDisabled();

  await goWithinApp(page, "/sources/goethe-a1/cards/verstehen-erteni");

  await expect(page).toHaveTitle("Edit Card | Learn language");
  await expect(field(page, "Hungarian translation")).toHaveValue("megérteni");
});

test("leaving the page discards unsaved changes", async ({ page }) => {
  await createVerstehen();
  await page.goto(reviewAddress);
  await hungarian(reviewCard(page, "verstehen")).fill("megérteni");

  await page.getByRole("link", { name: "Learn language", exact: true }).click();
  await expect(reviewHeading(page)).toHaveCount(0);
  await page.getByRole("banner").getByRole("button", { name: "Profile menu", exact: true }).click();
  await page.getByRole("menu").getByRole("menuitem", { name: "Review cards", exact: true }).click();

  await expect(hungarian(reviewCard(page, "verstehen"))).toHaveValue("érteni");
  expect((await storedVocabulary("verstehen-erteni")).translation.hu).toBe("érteni");
});

test("approves a card on its Edit Card page", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    id: "verwalten-kezelni",
    readiness: "IN_REVIEW",
    word: "verwalten",
    hungarian: "kezelni",
    examples: [
      { german: "Er verwaltet das System.", chosen: true, pictures: [{ id: yellowPictureId, favourite: false }] },
    ],
    flagged: true,
    due: new Date(Date.now() - 24 * 60 * 60 * 1000),
  });
  const before = await getCard("verwalten-kezelni");

  await page.goto("/sources/goethe-a1/cards/verwalten-kezelni");

  await expect(page.getByRole("button", { name: /^(Delete card|Mark as reviewed|Update)$/ })).toHaveText([
    "Delete card",
    "Mark as reviewed",
    "Update",
  ]);
  await expect(approveButton(page)).toBeDisabled();

  await field(page, "Hungarian translation").fill("igazgatni");
  await button(page, "Toggle favorite").click();
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(page).toHaveTitle("Edit Card | Learn language");
  await expect(field(page, "Hungarian translation")).toHaveValue("igazgatni");
  await expect(button(page, "Update")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  const after = await getCard("verwalten-kezelni");
  expect(after).toEqual({ ...before, readiness: "REVIEWED", data: after?.data });
  expect(await storedVocabulary("verwalten-kezelni")).toMatchObject({
    translation: { hu: "igazgatni" },
    examples: [{ images: [{ id: yellowPictureId, isFavorite: true }] }],
  });
});

test("a ready favourite counts on the Edit Card page while another picture is being made", async ({ page }) => {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 1 },
    { model: "gpt-image-2.6-flare-medium", count: 1 },
  ]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A student reads a German newspaper", "Two friends talk in a café"]);
  await drawPicture("gpt-image-2.6-sunburst", redPicture);
  await drawPicture("gpt-image-2.6-flare", yellowPicture);
  await holdPictures("gpt-image-2.6-sunburst");
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "verstehen-erteni",
    readiness: "IN_REVIEW",
    word: "verstehen",
    hungarian: "érteni",
    examples: [{ german: "Ich verstehe Deutsch.", chosen: true }],
  });
  await page.goto("/sources/goethe-a1/cards/verstehen-erteni");

  await button(page, "Add example image").click();
  // Only Flare's picture is ready, so only it can be marked.
  await expect(button(page, "Toggle favorite")).toHaveCount(1);
  await expect(approveButton(page)).toBeDisabled();
  await button(page, "Toggle favorite").click();
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  expect(await storedPictures("verstehen-erteni")).toEqual([["GPT Image 2.6 Flare", true]]);

  await releasePictures("gpt-image-2.6-sunburst");

  await expect(notice(page, "Card updated successfully")).toBeVisible();
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare"]);
  expect(await storedPictures("verstehen-erteni")).toEqual([
    ["GPT Image 2.6 Sunburst", false],
    ["GPT Image 2.6 Flare", true],
  ]);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
});

test("the Edit Card page offers approval only for cards in review", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  const cards = [
    { word: "Entwurf", readiness: "DRAFT" },
    { word: "Hund", readiness: "READY" },
    { word: "Maus", readiness: "REVIEWED" },
  ];
  for (const { word, readiness } of cards) {
    await createVocabularyCard({
      id: word,
      word,
      readiness,
      examples: [{ german: `Hier steht ${word}.`, chosen: true, pictures: [{ id: yellowPictureId, favourite: true }] }],
    });
  }

  for (const { word } of cards) {
    await page.goto(`/sources/goethe-a1/cards/${word}`);

    await expect(field(page, "German translation")).toHaveValue(word);
    await expect(button(page, "Update")).toBeVisible();
    await expect(approveButton(page)).toHaveCount(0);
  }
});
