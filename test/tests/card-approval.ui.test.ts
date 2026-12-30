import type { Locator, Page } from "@playwright/test";
import { answerScenes, drawPicture, holdPictures, releasePictures, sceneRequests } from "../ai.ts";
import {
  edges,
  expectNoSidewaysScrolling,
  expectReadableTogether,
  expectWithinScreenWidth,
  goWithinApp,
  pictureColor,
  selectWords,
  tableColumns,
  themeColor,
} from "../app.ts";
import {
  createGrammarCard,
  createPictures,
  createSentenceCard,
  createVocabularyCard,
  yellowPictureId,
} from "../cards.ts";
import {
  createCard,
  createExampleImage,
  createSource,
  enableModels,
  getCard,
  rememberPictures,
  setImageCounts,
  setImageLimits,
  setReadiness,
} from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { redPicture, yellowPicture } from "../pictures.ts";

const reviewAddress = "/cards-in-review";

const redPictureId = "3c5e7a9b-1d2f-4b6a-8e0c-5f7a9b1c3d2e";

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };
const speechA1 = { id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" };
const grammarA1 = { id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" };
const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1", cardTypes: "SIMPLE" };

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const button = (page: Page, name: string) => page.getByRole("button", { name, exact: true });
const approveButton = (scope: Page | Locator) =>
  scope.getByRole("button", { name: "Mark as reviewed", exact: true });
const favouriteButton = (page: Page) => button(page, "Toggle favorite");
const reviewHeading = (page: Page) => page.getByRole("heading", { level: 1, name: "Cards In Review", exact: true });
const noCards = (page: Page) => page.getByRole("heading", { name: "No cards in review", exact: true });
const placeholder = (page: Page) => page.getByRole("status", { name: "Loading cards in review", exact: true });
/** The card on the Cards In Review page headed by the text, such as its German word or sentence. */
const reviewCard = (page: Page, text: string) => page.getByRole("article", { name: text, exact: true });
const saveButton = (card: Locator) => card.getByRole("button", { name: "Save card", exact: true });
const deleteButton = (card: Locator) => card.getByRole("button", { name: "Delete card", exact: true });
const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });
const hungarian = (card: Locator) => card.getByRole("textbox", { name: "Hungarian translation", exact: true });
const notices = (page: Page) => page.getByRole("region", { name: /^Notifications/ }).getByRole("listitem");
/** What is written below each picture on the page. */
const figures = (page: Page) => page.getByRole("main").getByRole("figure");
const notice = (page: Page, text: string) =>
  page.getByRole("region", { name: /^Notifications/ }).getByText(text, { exact: true });

const approved = (page: Page) => notice(page, "Card marked as reviewed");
const deleted = (page: Page) => notice(page, "Card deleted");
/** The mark an approved card has on the Cards In Review page. */
const reviewedMark = (card: Locator) => card.getByText("Reviewed", { exact: true });
/** The number of cards left to review, at the top of the Cards In Review page. */
const counter = (page: Page) => page.getByRole("status", { name: /^Remaining cards/ });

/** A vocabulary card's content as stored. */
type StoredVocabulary = {
  forms?: string[];
  translation: { hu?: string };
  examples: { images?: { id: string; isFavorite?: boolean; model?: string }[] }[];
};

async function storedVocabulary(id: string): Promise<StoredVocabulary> {
  return (await getCard(id))?.data as StoredVocabulary;
}

/** The model and favourite mark of each picture of the card's first example, as stored. */
async function storedPictures(id: string) {
  const { examples } = (await getCard(id))?.data as Pick<StoredVocabulary, "examples">;
  return examples[0].images?.map(({ model, isFavorite }) => [model, isFavorite]);
}

/** The moment that many times 24 hours ago. */
const daysAgo = (days: number) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

/**
 * Adds Goethe A1 with a card waiting in review, whose chosen example, the
 * German `sentence`, has one yellow picture, a favourite only if `favourite`.
 */
async function createCardInReview({
  sentence,
  favourite = false,
  ...card
}: { sentence: string; favourite?: boolean } & Omit<
  Parameters<typeof createVocabularyCard>[0],
  "examples" | "readiness"
>): Promise<void> {
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    ...card,
    readiness: "IN_REVIEW",
    examples: [{ german: sentence, chosen: true, pictures: [{ id: yellowPictureId, favourite }] }],
  });
}

/** Adds Goethe A1 with koordinieren-koordinalni waiting in review, without a favourite picture. */
function createKoordinieren(): Promise<void> {
  return createCardInReview({
    id: "koordinieren-koordinalni",
    word: "koordinieren",
    hungarian: "koordinálni",
    sentence: "Sie koordiniert die Termine.",
  });
}

/** Adds Goethe A1 with to-delete waiting in review. */
function createToDelete(): Promise<void> {
  return createCardInReview({
    id: "to-delete",
    word: "löschen",
    wordType: "VERB",
    hungarian: "törölni",
    sentence: "Bitte löschen Sie die Datei.",
  });
}

/** Clicks "Delete card" of the card and answers the confirmation. */
async function answerDeleting(page: Page, card: Locator, answer: "Yes" | "No"): Promise<void> {
  await deleteButton(card).click();
  await confirmation(page).getByRole("button", { name: answer, exact: true }).click();
}

/** Adds Goethe A1 with organisieren-szervezni waiting in review. */
function createOrganisieren({ favourite }: { favourite: boolean }): Promise<void> {
  return createCardInReview({
    id: "organisieren-szervezni",
    word: "organisieren",
    hungarian: "szervezni",
    english: "to organize",
    swissGerman: "organisiere",
    sentence: "Wir organisieren eine Veranstaltung.",
    favourite,
  });
}

/** Adds Goethe A1 with verstehen-erteni waiting in review, whose chosen example has no pictures. */
async function createVerstehenWithoutPictures(): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "verstehen-erteni",
    readiness: "IN_REVIEW",
    word: "verstehen",
    hungarian: "érteni",
    examples: [{ german: "Ich verstehe Deutsch.", chosen: true }],
  });
}

/** Lets GPT Image 2.6 Sunburst and Flare make one picture each per click, Sunburst's only once it is released. */
async function holdSunburstButNotFlare(): Promise<void> {
  await setImageCounts([
    { model: "gpt-image-2.6-sunburst-medium", count: 1 },
    { model: "gpt-image-2.6-flare-medium", count: 1 },
  ]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A student reads a German newspaper", "Two friends talk in a café"]);
  await drawPicture("gpt-image-2.6-sunburst", redPicture);
  await drawPicture("gpt-image-2.6-flare", yellowPicture);
  await holdPictures("gpt-image-2.6-sunburst");
}

/**
 * Holds the page's requests to `address` back until the returned function is
 * called, which makes them fail with the reason "Service unavailable".
 */
async function failWhenTold(page: Page, address: string): Promise<() => void> {
  let fail = () => {};
  const failing = new Promise<void>((resolve) => (fail = resolve));
  await page.route(address, async (route) => {
    await failing;
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  return fail;
}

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

/**
 * Adds a vocabulary card without pictures to Goethe A1 for each of up to nine
 * words, waiting in review, due in the given order between 2 days ago and yesterday.
 */
async function createWaitingWords(words: string[]): Promise<void> {
  for (const [index, word] of words.entries()) {
    await createVocabularyCard({ id: word, readiness: "IN_REVIEW", due: daysAgo(1.9 - index / 10), word });
  }
}

/**
 * Adds Goethe A1 with ten cards waiting in review: verstehen-erteni first,
 * whose chosen example has a yellow picture that is not a favourite, and
 * sprechen-beszelni last, whose chosen example has a favourite picture only if
 * `lastFavourite`.
 */
async function createTenCards({ lastFavourite = false } = {}): Promise<void> {
  await createVerstehen();
  await createWaitingWords(["lernen", "gehen", "kommen", "sehen", "lesen", "essen", "trinken", "schlafen"]);
  await createVocabularyCard({
    id: "sprechen-beszelni",
    readiness: "IN_REVIEW",
    due: daysAgo(1),
    word: "sprechen",
    examples: [
      { german: "Ich spreche Deutsch.", chosen: true, pictures: [{ id: yellowPictureId, favourite: lastFavourite }] },
    ],
  });
}

/** Checks that the counter shows `remaining` and is named by it. */
async function expectCounter(page: Page, remaining: number): Promise<void> {
  await expect(counter(page)).toHaveText(String(remaining));
  await expect(counter(page)).toHaveAccessibleName(`Remaining cards: ${remaining}`);
}

/** Scrolls down until the card, now in view, is just out of view. */
async function scrollPast(page: Page, card: Locator): Promise<void> {
  await expect(card).toBeInViewport();
  const box = await card.boundingBox();
  await page.mouse.wheel(0, box!.y + box!.height + 10);
  await expect(card).not.toBeInViewport();
}

/** Scrolls back up to the start of the page, where the card is in view. */
async function scrollBackTo(page: Page, card: Locator): Promise<void> {
  await page.mouse.wheel(0, -10_000);
  await expect(card).toBeInViewport();
}

/** The requests that save or approve a card, collected from now on as "method path". */
function savingRequests(page: Page): string[] {
  const requests: string[] = [];
  page.on("request", (request) => {
    const { pathname } = new URL(request.url());
    if (["/api/card", "/api/card/approve"].includes(pathname)) requests.push(`${request.method()} ${pathname}`);
  });
  return requests;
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
  const fail = await failWhenTold(page, "**/api/card?*");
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

test("a card without a favourite picture cannot be approved", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  await createExampleImage({ id: redPictureId, png: redPicture.png });
  await createVocabularyCard({
    id: "prufen-ellenorizni",
    readiness: "IN_REVIEW",
    word: "prüfen",
    examples: [
      {
        german: "Ich prüfe die Ergebnisse.",
        chosen: true,
        pictures: [
          { id: yellowPictureId, favourite: false },
          { id: redPictureId, favourite: false },
        ],
      },
    ],
  });

  await page.goto(reviewAddress);

  await expect(figures(page)).toHaveCount(2);
  await expect(approveButton(page)).toBeVisible();
  await expect(approveButton(page)).toBeDisabled();
});

test("a card can be approved once the daily image limit is reached", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gemini-3.1-pro-preview", task: "IMAGE_DESCRIPTION", primary: true }]);
  await setImageLimits({ daily: 2 });
  await rememberPictures(2);
  await createCardInReview({
    id: "verstehen-erteni",
    word: "verstehen",
    sentence: "Ich verstehe Deutsch.",
    favourite: true,
  });

  await page.goto(reviewAddress);

  await expect(page.getByText("Daily image limit reached (2/2)", { exact: true })).toBeVisible();
  await expect(button(page, "Add example image")).toBeDisabled();
  await expect(button(page, "Add image with context")).toBeDisabled();
  await expect(approveButton(page)).toBeEnabled();

  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
});

test("a favourite picture makes approval available", async ({ page }) => {
  await createCardInReview({
    id: "kontrollieren-iranyitani",
    word: "kontrollieren",
    sentence: "Sie kontrolliert alles genau.",
  });
  await page.goto(reviewAddress);

  await favouriteButton(page).click();

  await expect(approveButton(page)).toBeEnabled();
});

test("taking the favourite mark away makes approval unavailable", async ({ page }) => {
  await createCardInReview({ id: "bewerten-ertekelni", word: "bewerten", sentence: "Wir bewerten die Leistung." });
  await page.goto(reviewAddress);
  await expect(approveButton(page)).toBeDisabled();

  await favouriteButton(page).click();

  await expect(approveButton(page)).toBeEnabled();

  await favouriteButton(page).click();

  await expect(approveButton(page)).toBeDisabled();
});

test("only a favourite of the chosen example counts", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  await createExampleImage({ id: redPictureId, png: redPicture.png });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    readiness: "IN_REVIEW",
    word: "abfahren",
    examples: [
      {
        german: "Wir fahren um zwölf Uhr ab.",
        chosen: true,
        pictures: [{ id: yellowPictureId, favourite: false }],
      },
      { german: "Wann fährt der Zug ab?", pictures: [{ id: redPictureId, favourite: true }] },
    ],
  });
  await page.goto(reviewAddress);
  await expect(page.getByRole("radio", { name: "Example 1", exact: true })).toBeChecked();
  await expect(approveButton(page)).toBeDisabled();

  await page.getByRole("radio", { name: "Example 2", exact: true }).click();

  await expect(approveButton(page)).toBeEnabled();
});

test("cards without a chosen example cannot be approved", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    id: "lernen-tanulni",
    readiness: "IN_REVIEW",
    word: "lernen",
    examples: [{ german: "Ich lerne Deutsch.", pictures: [{ id: yellowPictureId, favourite: true }] }],
  });
  await createVocabularyCard({ id: "sprechen-beszelni", readiness: "IN_REVIEW", word: "sprechen" });

  await page.goto(reviewAddress);

  await expect(approveButton(reviewCard(page, "lernen"))).toBeDisabled();
  await expect(approveButton(reviewCard(page, "sprechen"))).toBeDisabled();
});

test("an approved card is reviewed and keeps its progress", async ({ page }) => {
  await createCardInReview({
    id: "verwalten-kezelni",
    sourcePageNumber: 12,
    flagged: true,
    due: daysAgo(1),
    word: "verwalten",
    sentence: "Er verwaltet das System.",
  });
  const before = await getCard("verwalten-kezelni");
  await page.goto(reviewAddress);

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  const after = await getCard("verwalten-kezelni");
  expect(after).toEqual({ ...before, readiness: "REVIEWED", data: after?.data });
  expect((await storedVocabulary("verwalten-kezelni")).examples[0].images).toEqual([
    { id: yellowPictureId, isFavorite: true },
  ]);

  await page.goto("/sources/goethe-a1/cards");

  await expect
    .poll(() =>
      tableColumns(page.getByRole("table", { name: "Cards", exact: true }), ["ID", "Readiness", "State", "Reps"]),
    )
    .toEqual([{ ID: "verwalten-kezelni", Readiness: "REVIEWED", State: "NEW", Reps: "0" }]);

  await page.goto("/sources");

  await expect(
    page
      .getByRole("row", { name: "Goethe A1" })
      .getByRole("list", { name: "Cards by readiness", exact: true })
      .getByRole("listitem"),
  ).toHaveText(["Reviewed 1"]);

  await page.goto("/");

  const tile = page.getByRole("link", { name: "Goethe A1", exact: true });
  await expect(tile).toBeVisible();
  // A tile lists its due cards by learning state.
  await expect(tile.getByRole("listitem")).toHaveCount(0);
});

test("approving saves the changed translation", async ({ page }) => {
  await createOrganisieren({ favourite: false });
  await page.goto(reviewAddress);

  await field(page, "Hungarian translation").fill("megszervezni");
  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  expect((await getCard("organisieren-szervezni"))?.readiness).toBe("REVIEWED");
  expect((await storedVocabulary("organisieren-szervezni")).translation).toEqual({
    hu: "megszervezni",
    en: "to organize",
    ch: "organisiere",
  });
});

test("changes are saved only on approval", async ({ page }) => {
  await createCardInReview({
    id: "lernen-tanulni",
    word: "lernen",
    wordType: "VERB",
    forms: ["lernt", "lernte", "gelernt"],
    hungarian: "tanulni",
    sentence: "Ich lerne Deutsch.",
  });
  const before = await getCard("lernen-tanulni");
  await page.goto(reviewAddress);

  await field(page, "Hungarian translation").fill("megtanulni");
  await favouriteButton(page).click();

  await expect(approveButton(page)).toBeEnabled();
  expect(await getCard("lernen-tanulni")).toEqual(before);

  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  expect((await getCard("lernen-tanulni"))?.readiness).toBe("REVIEWED");
  expect(await storedVocabulary("lernen-tanulni")).toMatchObject({
    translation: { hu: "megtanulni" },
    forms: ["lernt", "lernte", "gelernt"],
  });
});

test("an approved card stays highlighted until the page is reloaded", async ({ page }) => {
  await createKoordinieren();
  await page.goto(reviewAddress);
  const card = reviewCard(page, "koordinieren");
  const highlight = await themeColor(page, "--success-soft");
  await expect(card).not.toHaveCSS("border-color", highlight);

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  await expect(reviewedMark(card)).toBeVisible();
  await expect(card).toHaveCSS("border-color", highlight);
  await expect(approveButton(page)).toHaveCount(0);
  await expect(field(page, "German translation")).toHaveValue("koordinieren");

  await page.reload();

  await expect(noCards(page)).toBeVisible();
});

test("an approved card can be corrected and stays reviewed", async ({ page }) => {
  await createKoordinieren();
  await page.goto(reviewAddress);
  const card = reviewCard(page, "koordinieren");
  await favouriteButton(page).click();
  await approveButton(page).click();
  await expect(reviewedMark(card)).toBeVisible();
  await expect(saveButton(card)).toBeDisabled();

  await hungarian(card).fill("összehangolni");
  await saveButton(card).click();

  await expect
    .poll(async () => (await storedVocabulary("koordinieren-koordinalni")).translation.hu)
    .toBe("összehangolni");
  await expect(saveButton(card)).toBeDisabled();
  await expect(reviewedMark(card)).toBeVisible();
  expect((await getCard("koordinieren-koordinalni"))?.readiness).toBe("REVIEWED");
});

test("a new picture is saved only with the approval", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A student reads a German newspaper"]);
  await drawPicture("gpt-image-2.6-flare", yellowPicture);
  await createVerstehenWithoutPictures();
  const before = await getCard("verstehen-erteni");
  await page.goto(reviewAddress);

  await button(page, "Add example image").click();

  await expect(favouriteButton(page)).toHaveCount(1);
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Flare"]);
  // Available again once the click is over, when the Edit Card page would save by itself.
  await expect(button(page, "Add example image")).toBeEnabled();
  await expect(notices(page)).toHaveCount(0);
  expect(await getCard("verstehen-erteni")).toEqual(before);

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  await expect(notice(page, "Card updated successfully")).toHaveCount(0);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  expect(await storedPictures("verstehen-erteni")).toEqual([["GPT Image 2.6 Flare", true]]);
});

test("a new picture with context is saved only with the approval", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["A student nods in a bright classroom"]);
  await drawPicture("gpt-image-2.6-flare", yellowPicture);
  await createVerstehenWithoutPictures();
  const before = await getCard("verstehen-erteni");
  await page.goto(reviewAddress);

  await button(page, "Add image with context").click();
  await field(page, "Image generation context").fill("A student nods while a teacher speaks");
  await button(page, "Generate").click();

  await expect(favouriteButton(page)).toHaveCount(1);
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Flare"]);
  // Available again once the click is over, when the Edit Card page would save by itself.
  await expect(button(page, "Add image with context")).toBeEnabled();
  await expect(notices(page)).toHaveCount(0);
  expect(await getCard("verstehen-erteni")).toEqual(before);
  const questions = await sceneRequests();
  expect(questions.map(({ material }) => material)).toEqual([{ context: "A student nods while a teacher speaks" }]);
  expect(questions[0].prompt).toContain("Number of scenes: 1.");

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  await expect(notice(page, "Card updated successfully")).toHaveCount(0);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  expect(await storedPictures("verstehen-erteni")).toEqual([["GPT Image 2.6 Flare", true]]);
});

test("approves a card while another picture is still being made", async ({ page }) => {
  await holdSunburstButNotFlare();
  await createVerstehenWithoutPictures();
  await page.goto(reviewAddress);
  const card = reviewCard(page, "verstehen");

  await button(page, "Add example image").click();
  // Only Flare's picture is ready, so only it can be marked.
  await expect(favouriteButton(page)).toHaveCount(1);
  await expect(approveButton(page)).toBeDisabled();
  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(reviewedMark(card)).toBeVisible();
  await expect(saveButton(card)).toBeDisabled();
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  expect(await storedPictures("verstehen-erteni")).toEqual([["GPT Image 2.6 Flare", true]]);

  await releasePictures("gpt-image-2.6-sunburst");

  await expect(favouriteButton(page)).toHaveCount(2);
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Sunburst", "GPT Image 2.6 Flare"]);
  await expect(saveButton(card)).toBeEnabled();
  expect(await storedPictures("verstehen-erteni")).toEqual([["GPT Image 2.6 Flare", true]]);

  await saveButton(card).click();

  await expect
    .poll(() => storedPictures("verstehen-erteni"))
    .toEqual([
      ["GPT Image 2.6 Sunburst", false],
      ["GPT Image 2.6 Flare", true],
    ]);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
});

test("a failed approval keeps the card and its changes", async ({ page }) => {
  await createOrganisieren({ favourite: true });
  const before = await getCard("organisieren-szervezni");
  const fail = await failWhenTold(page, "**/api/card/approve?*");
  await page.goto(reviewAddress);
  const card = reviewCard(page, "organisieren");
  await hungarian(card).fill("megszervezni");
  await expect(saveButton(card)).toBeEnabled();

  await approveButton(card).click();

  await expect(approveButton(card)).toBeDisabled();
  await expect(saveButton(card)).toBeDisabled();

  fail();

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(approved(page)).toHaveCount(0);
  await expect(hungarian(card)).toHaveValue("megszervezni");
  await expect(approveButton(card)).toBeEnabled();
  await expect(saveButton(card)).toBeEnabled();
  await expect(reviewedMark(card)).toHaveCount(0);
  expect(await getCard("organisieren-szervezni")).toEqual(before);
});

test("a card being saved cannot be approved until that ends", async ({ page }) => {
  await createOrganisieren({ favourite: true });
  const fail = await failWhenTold(page, "**/api/card?*");
  await page.goto(reviewAddress);
  const card = reviewCard(page, "organisieren");
  await hungarian(card).fill("megszervezni");
  await expect(approveButton(card)).toBeEnabled();

  await saveButton(card).click();

  await expect(saveButton(card)).toBeDisabled();
  await expect(approveButton(card)).toBeDisabled();

  fail();

  await expect(approveButton(card)).toBeEnabled();
});

test("a card that no longer waits in review is not approved", async ({ page }) => {
  await createOrganisieren({ favourite: true });
  await page.goto(reviewAddress);
  const card = reviewCard(page, "organisieren");
  await hungarian(card).fill("megszervezni");
  await setReadiness("organisieren-szervezni", "READY");
  const before = await getCard("organisieren-szervezni");

  await approveButton(card).click();

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*The card does not wait in review$/);
  await expect(reviewedMark(card)).toHaveCount(0);
  await expect(hungarian(card)).toHaveValue("megszervezni");
  expect(await getCard("organisieren-szervezni")).toEqual(before);
});

test("shows a card with its heading, buttons and form", async ({ page }) => {
  await createSource(goetheA1);
  await createPictures();
  await createVocabularyCard({
    id: "verstehen-erteni",
    readiness: "IN_REVIEW",
    word: "verstehen",
    wordType: "VERB",
    forms: ["versteht", "verstand", "verstanden"],
    hungarian: "érteni",
    english: "to understand",
    swissGerman: "verstoh",
    examples: [
      {
        german: "Ich verstehe Deutsch.",
        hungarian: "Értem a németet.",
        chosen: true,
        pictures: [{ id: yellowPictureId, favourite: false, model: "GPT Image 2.6 Flare" }],
      },
    ],
  });

  await page.goto(reviewAddress);

  const card = reviewCard(page, "verstehen");
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("verstehen");
  await expect(card.getByRole("paragraph").filter({ hasText: /^Ige$/ })).toBeVisible();
  await expect(card.getByRole("button", { name: /^(Mark as reviewed|Save card|Delete card)$/ })).toHaveText([
    "Mark as reviewed",
    "Save card",
    "Delete card",
  ]);
  await expect(card.getByRole("combobox", { name: "Word type", exact: true })).toHaveText("Ige");
  await expect(hungarian(card)).toHaveValue("érteni");
  const forms = card.getByRole("textbox", { name: /^Form/ });
  await expect(forms).toHaveCount(3);
  await expect(forms.nth(0)).toHaveValue("versteht");
  await expect(forms.nth(1)).toHaveValue("verstand");
  await expect(forms.nth(2)).toHaveValue("verstanden");
  await expect(card.getByRole("radio", { name: "Example 1", exact: true })).toBeChecked();
  await expect(card.getByRole("textbox", { name: "Example in German", exact: true })).toHaveValue(
    "Ich verstehe Deutsch.",
  );
  await expect(card.getByRole("textbox", { name: "Example in Hungarian", exact: true })).toHaveValue(
    "Értem a németet.",
  );
  expect(await pictureColor(card.getByRole("img", { name: "Ich verstehe Deutsch.", exact: true }))).toBe(
    yellowPicture.color,
  );
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Flare"]);
  await expect(favouriteButton(page)).toHaveAttribute("aria-pressed", "false");
  await expect(card.getByRole("button", { name: "Add example image", exact: true })).toBeVisible();
});

test("deletes the only card in review", async ({ page }) => {
  await createToDelete();
  await page.goto(reviewAddress);
  await expect(field(page, "German translation")).toHaveValue("löschen");

  await deleteButton(reviewCard(page, "löschen")).click();

  await expect(
    confirmation(page).getByText("Are you sure you want to delete this card?", { exact: true }),
  ).toBeVisible();

  await confirmation(page).getByRole("button", { name: "Yes", exact: true }).click();

  await expect(deleted(page)).toBeVisible();
  await expect(noCards(page)).toBeVisible();
  await expect(reviewHeading(page)).toBeVisible();
  expect(await getCard("to-delete")).toBeUndefined();
});

test("declining the confirmation keeps the card in review", async ({ page }) => {
  await createToDelete();
  const before = await getCard("to-delete");
  await page.goto(reviewAddress);

  await answerDeleting(page, reviewCard(page, "löschen"), "No");

  await expect(confirmation(page)).toHaveCount(0);
  await expect(field(page, "German translation")).toHaveValue("löschen");
  expect(await getCard("to-delete")).toEqual(before);
});

test("deleting a card leaves the others as they are", async ({ page }) => {
  await createCardInReview({
    id: "eins",
    due: daysAgo(3),
    word: "eins",
    sentence: "Es ist eins.",
    favourite: true,
  });
  await createVocabularyCard({
    id: "zwei",
    readiness: "IN_REVIEW",
    due: daysAgo(2),
    word: "zwei",
    hungarian: "kettő",
  });
  await createVocabularyCard({ id: "drei", readiness: "IN_REVIEW", due: daysAgo(1), word: "drei" });
  await page.goto(reviewAddress);
  const eins = reviewCard(page, "eins");
  const zwei = reviewCard(page, "zwei");
  await approveButton(eins).click();
  await expect(reviewedMark(eins)).toBeVisible();

  await hungarian(zwei).fill("két");
  await answerDeleting(page, reviewCard(page, "drei"), "Yes");

  await expect(deleted(page)).toBeVisible();
  await expect(page.getByRole("article").getByRole("heading", { level: 2 })).toHaveText(["eins", "zwei"]);
  await expect(reviewedMark(eins)).toBeVisible();
  await expect(hungarian(zwei)).toHaveValue("két");
  await expect(saveButton(zwei)).toBeEnabled();
  expect(await getCard("drei")).toBeUndefined();
  expect((await storedVocabulary("zwei")).translation.hu).toBe("kettő");
});

test("a failed deletion keeps the card", async ({ page }) => {
  await createToDelete();
  const before = await getCard("to-delete");
  const fail = await failWhenTold(page, "**/api/card?*");
  await page.goto(reviewAddress);
  const card = reviewCard(page, "löschen");
  await hungarian(card).fill("kitörölni");

  await answerDeleting(page, card, "Yes");

  // Nothing else can be done with a card that is about to go.
  await expect(deleteButton(card)).toBeDisabled();
  await expect(saveButton(card)).toBeDisabled();

  fail();

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(deleted(page)).toHaveCount(0);
  await expect(field(page, "German translation")).toHaveValue("löschen");
  await expect(hungarian(card)).toHaveValue("kitörölni");
  await expect(deleteButton(card)).toBeEnabled();
  await expect(saveButton(card)).toBeEnabled();
  expect(await getCard("to-delete")).toEqual(before);
});

test("scrolling past a card with a favourite approves it", async ({ page }) => {
  // Just high enough for the first card and the start of the second.
  await page.setViewportSize({ width: 1280, height: 1400 });
  await createTenCards({ lastFavourite: true });
  const lastBefore = await getCard("sprechen-beszelni");
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  await expect(verstehen).toBeInViewport();
  await expect(reviewCard(page, "lernen")).toBeInViewport();
  await expect(reviewCard(page, "gehen")).not.toBeInViewport();

  await hungarian(verstehen).fill("megérteni");
  await verstehen.getByRole("button", { name: "Toggle favorite", exact: true }).click();
  await scrollPast(page, verstehen);

  await expect(approved(page)).toBeVisible();
  await expect(reviewedMark(verstehen)).toHaveCount(1);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  expect((await storedVocabulary("verstehen-erteni")).translation.hu).toBe("megérteni");
  await expect(reviewCard(page, "sprechen")).not.toBeInViewport();
  expect(await getCard("sprechen-beszelni")).toEqual(lastBefore);
});

test("scrolling past a card without a favourite saves it", async ({ page }) => {
  await createTenCards();
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");

  await hungarian(verstehen).fill("megérteni");
  await scrollPast(page, verstehen);

  await expect.poll(async () => (await storedVocabulary("verstehen-erteni")).translation.hu).toBe("megérteni");
  await scrollBackTo(page, verstehen);
  await expect(approveButton(verstehen)).toBeVisible();
  await expect(saveButton(verstehen)).toBeDisabled();
  await expect(notices(page)).toHaveCount(0);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("IN_REVIEW");
});

test("scrolling up past a card saves it", async ({ page }) => {
  await createTenCards();
  await page.goto(reviewAddress);
  const sprechen = reviewCard(page, "sprechen");

  await hungarian(sprechen).fill("beszélni");
  await page.mouse.wheel(0, -10_000);
  await expect(sprechen).not.toBeInViewport();

  await expect.poll(async () => (await storedVocabulary("sprechen-beszelni")).translation.hu).toBe("beszélni");
  await expect(notices(page)).toHaveCount(0);
  expect((await getCard("sprechen-beszelni"))?.readiness).toBe("IN_REVIEW");
});

test("scrolling past an approved card leaves it as it is", async ({ page }) => {
  await createTenCards();
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  await verstehen.getByRole("button", { name: "Toggle favorite", exact: true }).click();
  await approveButton(verstehen).click();
  await expect(reviewedMark(verstehen)).toBeVisible();
  const before = await getCard("verstehen-erteni");
  const requests = savingRequests(page);

  await hungarian(verstehen).fill("megérteni");
  await scrollPast(page, verstehen);
  await scrollBackTo(page, verstehen);

  await expect(hungarian(verstehen)).toHaveValue("megérteni");
  await expect(saveButton(verstehen)).toBeEnabled();
  await expect(reviewedMark(verstehen)).toBeVisible();
  expect(requests).toEqual([]);
  expect(await getCard("verstehen-erteni")).toEqual(before);
});

test("a card scrolled past while it is being approved is not approved again", async ({ page }) => {
  await createTenCards();
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/card/approve?*", async (route) => {
    await answering;
    await route.fallback();
  });
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  const requests = savingRequests(page);
  await verstehen.getByRole("button", { name: "Toggle favorite", exact: true }).click();
  await approveButton(verstehen).click();
  await expect(approveButton(verstehen)).toBeDisabled();

  await scrollPast(page, verstehen);
  answer();

  await expect(reviewedMark(verstehen)).toHaveCount(1);
  await scrollBackTo(page, verstehen);
  await expect(notices(page)).toHaveCount(1);
  await expect(approved(page)).toBeVisible();
  expect(requests).toEqual(["POST /api/card/approve"]);
});

test("a card changed while it is being saved is saved again after scrolling past it", async ({ page }) => {
  await createTenCards();
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/card?*", async (route) => {
    await answering;
    await route.fallback();
  });
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  const requests = savingRequests(page);
  await hungarian(verstehen).fill("megérteni");
  await saveButton(verstehen).click();
  await expect(saveButton(verstehen)).toBeDisabled();

  await hungarian(verstehen).fill("felfogni");
  await scrollPast(page, verstehen);
  answer();

  await expect.poll(async () => (await storedVocabulary("verstehen-erteni")).translation.hu).toBe("felfogni");
  expect(requests).toEqual(["PUT /api/card", "PUT /api/card"]);
});

test("a failed approval by scrolling past is tried again only on the next passing", async ({ page }) => {
  await createTenCards();
  await page.route(
    "**/api/card/approve?*",
    (route) => route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
    { times: 1 },
  );
  await page.goto(reviewAddress);
  const verstehen = reviewCard(page, "verstehen");
  const requests = savingRequests(page);
  await verstehen.getByRole("button", { name: "Toggle favorite", exact: true }).click();

  await scrollPast(page, verstehen);

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await scrollBackTo(page, verstehen);
  await expect(approveButton(verstehen)).toBeEnabled();
  expect(requests).toEqual(["POST /api/card/approve"]);
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("IN_REVIEW");

  await scrollPast(page, verstehen);

  await expect(approved(page)).toBeVisible();
  expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
});

test.describe("on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  test("approves a card on a phone screen", async ({ page }) => {
    await createVerstehen();
    await page.goto(reviewAddress);
    const card = reviewCard(page, "verstehen");

    await expectWithinScreenWidth(page, [
      card.getByRole("heading", { level: 2 }),
      approveButton(card),
      saveButton(card),
      deleteButton(card),
      hungarian(card),
      card.getByRole("textbox", { name: "Example in German", exact: true }),
      figures(page),
    ]);
    await expectNoSidewaysScrolling(page);

    await favouriteButton(page).tap();
    await approveButton(card).tap();

    await expect(approved(page)).toBeVisible();
    expect((await getCard("verstehen-erteni"))?.readiness).toBe("REVIEWED");
  });
});

/**
 * Adds Speech A1 with the sentence card a1b2c3d4 waiting in review, for "Guten
 * Morgen, wie geht es Ihnen?", with one yellow picture that is not a favourite.
 */
async function createGutenMorgen(): Promise<void> {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "a1b2c3d4",
    sourcePageNumber: 20,
    readiness: "IN_REVIEW",
    german: "Guten Morgen, wie geht es Ihnen?",
    hungarian: "Jó reggelt, hogy van?",
    english: "Good morning, how are you?",
    pictures: [{ id: yellowPictureId, favourite: false }],
  });
}

/** Adds Speech A1 with the sentence card guten-abend waiting in review, without pictures. */
async function createGutenAbend(): Promise<void> {
  await createSource(speechA1);
  await createSentenceCard({
    id: "guten-abend",
    readiness: "IN_REVIEW",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
  });
}

test("lists a sentence card with its edit form", async ({ page }) => {
  await createGutenMorgen();

  await page.goto(reviewAddress);

  const card = reviewCard(page, "Guten Morgen, wie geht es Ihnen?");
  await expect(page.getByRole("article")).toHaveCount(1);
  await expect(card.getByRole("paragraph").filter({ hasText: /^Sentence$/ })).toBeVisible();
  await expect(card.getByRole("textbox", { name: "German sentence", exact: true })).toHaveValue(
    "Guten Morgen, wie geht es Ihnen?",
  );
  await expect(hungarian(card)).toHaveValue("Jó reggelt, hogy van?");
  await expect(card.getByRole("textbox", { name: "English translation", exact: true })).toHaveValue(
    "Good morning, how are you?",
  );
  expect(
    await pictureColor(card.getByRole("img", { name: "Guten Morgen, wie geht es Ihnen?", exact: true })),
  ).toBe(yellowPicture.color);
});

test("a sentence card needs a favourite picture", async ({ page }) => {
  await createGutenMorgen();
  await page.goto(reviewAddress);
  await expect(approveButton(page)).toBeDisabled();

  await favouriteButton(page).click();

  await expect(approveButton(page)).toBeEnabled();

  await favouriteButton(page).click();

  await expect(approveButton(page)).toBeDisabled();
});

test("a sentence card without pictures cannot be approved", async ({ page }) => {
  await createGutenAbend();

  await page.goto(reviewAddress);

  await expect(approveButton(reviewCard(page, "Guten Abend!"))).toBeVisible();
  await expect(approveButton(reviewCard(page, "Guten Abend!"))).toBeDisabled();
});

test("approving a sentence card saves its translation and favourite", async ({ page }) => {
  await createGutenMorgen();
  const before = await getCard("a1b2c3d4");
  await page.goto(reviewAddress);

  await field(page, "Hungarian translation").fill("Jó reggelt, hogy van Ön?");
  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  await expect(reviewedMark(reviewCard(page, "Guten Morgen, wie geht es Ihnen?"))).toBeVisible();
  expect(await getCard("a1b2c3d4")).toEqual({
    ...before,
    readiness: "REVIEWED",
    data: {
      examples: [
        {
          de: "Guten Morgen, wie geht es Ihnen?",
          translation: { hu: "Jó reggelt, hogy van Ön?", en: "Good morning, how are you?" },
          isSelected: true,
          images: [{ id: yellowPictureId, isFavorite: true }],
        },
      ],
    },
  });
});

test("a new picture of a sentence card is saved only with the approval", async ({ page }) => {
  await setImageCounts([{ model: "gpt-image-2.6-flare-medium", count: 1 }]);
  await enableModels([{ model: "gpt-5.6-sol", task: "IMAGE_DESCRIPTION", primary: true }]);
  await answerScenes(["Two neighbours greet each other in the evening"]);
  await drawPicture("gpt-image-2.6-flare", yellowPicture);
  await createGutenAbend();
  const before = await getCard("guten-abend");
  await page.goto(reviewAddress);

  await button(page, "Add image").click();

  await expect(favouriteButton(page)).toHaveCount(1);
  await expect(figures(page)).toHaveText(["GPT Image 2.6 Flare"]);
  // Available again once the click is over, when the Edit Card page would save by itself.
  await expect(button(page, "Add image")).toBeEnabled();
  await expect(notices(page)).toHaveCount(0);
  expect(await getCard("guten-abend")).toEqual(before);

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  await expect(notice(page, "Card updated successfully")).toHaveCount(0);
  expect((await getCard("guten-abend"))?.readiness).toBe("REVIEWED");
  expect(await storedPictures("guten-abend")).toEqual([["GPT Image 2.6 Flare", true]]);
});

test("a sentence card's heading follows saved changes only", async ({ page }) => {
  await createGutenAbend();
  await page.goto(reviewAddress);
  const card = page.getByRole("article");

  await field(page, "German sentence").fill("Guten Abend, Anna!");

  await expect(saveButton(card)).toBeEnabled();
  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Guten Abend!");

  await saveButton(card).click();

  await expect(card.getByRole("heading", { level: 2 })).toHaveText("Guten Abend, Anna!");
});

/** Adds Grammar A1 with the grammar card grammar-edit-card waiting in review, for "Der Hund [läuft] schnell." */
async function createRunningDog(due = new Date()): Promise<void> {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-edit-card",
    readiness: "IN_REVIEW",
    due,
    german: "Der Hund [läuft] schnell.",
    hungarian: "A kutya gyorsan fut.",
  });
}

/** The line below or beside a card's heading naming its kind. */
const kindOf = (card: Locator, kind: string) => card.getByRole("paragraph").filter({ hasText: new RegExp(`^${kind}$`) });

test("lists all kinds of cards, earliest due first", async ({ page }) => {
  // Added latest due first, so the order on the page is not the order they were added in.
  await createSource(speechA1);
  await createSentenceCard({
    id: "guten-abend",
    readiness: "IN_REVIEW",
    due: daysAgo(1),
    german: "Guten Abend!",
  });
  await createRunningDog(daysAgo(2));
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "verstehen-erteni",
    readiness: "IN_REVIEW",
    due: daysAgo(3),
    word: "verstehen",
  });
  await createPodCard("IN_REVIEW", daysAgo(4));

  await page.goto(reviewAddress);

  await expect(page.getByRole("article")).toHaveCount(4);
  await expect(page.getByRole("article").getByRole("heading", { level: 2 })).toHaveText([
    "What is a Pod?",
    "verstehen",
    "Der Hund [läuft] schnell.",
    "Guten Abend!",
  ]);
});

test("shows sentence, grammar and simple cards with their forms", async ({ page }) => {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "guten-abend",
    readiness: "IN_REVIEW",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    english: "Good evening!",
    pictures: [{ id: yellowPictureId, favourite: false }],
  });
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-hint-edit-card",
    readiness: "IN_REVIEW",
    german: "Heute [bin] ich müde.",
    hungarian: "Ma fáradt vagyok.",
    hint: "sein",
  });
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pods-edit",
    sourceId: "ckad-prep",
    readiness: "IN_REVIEW",
    frontText: "What is a **Pod**?",
    backText: "The smallest deployable unit.",
    topic: "Pods",
    category: "Workloads",
  });

  await page.goto(reviewAddress);

  const sentence = reviewCard(page, "Guten Abend!");
  const grammar = reviewCard(page, "Heute [bin] ich müde.");
  const simple = reviewCard(page, "What is a **Pod**?");
  await expect(page.getByRole("article")).toHaveCount(3);
  for (const { card, text, kind, fields } of [
    {
      card: sentence,
      text: "Guten Abend!",
      kind: "Sentence",
      fields: {
        "German sentence": "Guten Abend!",
        "Hungarian translation": "Jó estét!",
        "English translation": "Good evening!",
      },
    },
    {
      card: grammar,
      text: "Heute [bin] ich müde.",
      kind: "Grammar",
      fields: {
        "German sentence": "Heute [bin] ich müde.",
        "Hungarian translation": "Ma fáradt vagyok.",
        "Hint in German": "sein",
      },
    },
    {
      card: simple,
      text: "What is a **Pod**?",
      kind: "Simple",
      fields: {
        Category: "Workloads",
        Topic: "Pods",
        "Front text": "What is a **Pod**?",
        "Back text": "The smallest deployable unit.",
      },
    },
  ]) {
    await expect(card.getByRole("heading", { level: 2 })).toHaveText(text);
    await expect(kindOf(card, kind)).toBeVisible();
    await expect(card.getByRole("button", { name: /^(Mark as reviewed|Save card|Delete card)$/ })).toHaveText([
      "Mark as reviewed",
      "Save card",
      "Delete card",
    ]);
    for (const [name, value] of Object.entries(fields)) {
      await expect(card.getByRole("textbox", { name, exact: true })).toHaveValue(value);
    }
  }
  expect(await pictureColor(sentence.getByRole("img", { name: "Guten Abend!", exact: true }))).toBe(
    yellowPicture.color,
  );
  await expect(sentence.getByRole("button", { name: "Add image", exact: true })).toBeVisible();
  const gaps = grammar.getByRole("region", { name: "Gaps", exact: true }).getByRole("listitem");
  await expect(gaps).toHaveCount(1);
  await expect(gaps).toHaveAccessibleName("Gap: bin");
  await expect(
    grammar.getByRole("region", { name: "Preview (with gaps)", exact: true }).getByRole("paragraph"),
  ).toHaveText("Heute ___ ich müde.");
  await expect(simple.getByRole("region", { name: "Front preview", exact: true })).toHaveText("What is a Pod?");
});

test("heads each kind of card by its text and kind", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({ id: "verstehen", readiness: "IN_REVIEW", word: "verstehen", wordType: "VERB" });
  await createVocabularyCard({ id: "doch", readiness: "IN_REVIEW", word: "doch" });
  await createGutenAbend();
  await createRunningDog();
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pods-edit",
    sourceId: "ckad-prep",
    readiness: "IN_REVIEW",
    frontText: "What is a **Pod**?",
    backText: "The smallest deployable unit.",
  });

  await page.goto(reviewAddress);

  await expect(page.getByRole("article")).toHaveCount(5);
  for (const { text, kind } of [
    { text: "verstehen", kind: "Ige" },
    { text: "doch", kind: "-" },
    { text: "Guten Abend!", kind: "Sentence" },
    { text: "Der Hund [läuft] schnell.", kind: "Grammar" },
    { text: "What is a **Pod**?", kind: "Simple" },
  ]) {
    const card = reviewCard(page, text);
    await expect(card.getByRole("heading", { level: 2 })).toHaveText(text);
    await expect(kindOf(card, kind)).toBeVisible();
  }
});

test("a simple card's heading keeps the line breaks and spaces of its front", async ({ page }) => {
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness: "IN_REVIEW",
    frontText: "What is this?\n  kind: Pod",
    backText: "The smallest deployable unit.",
  });

  await page.goto(reviewAddress);

  const heading = page.getByRole("article").getByRole("heading", { level: 2 });
  await expect(heading).toBeVisible();
  // Read as laid out, because `toHaveText` ignores differences in white space.
  expect(await heading.innerText()).toBe("What is this?\n  kind: Pod");
});

test("a grammar card can be approved once it has a gap", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "gehen-perfekt",
    readiness: "IN_REVIEW",
    german: "Ich bin nach Hause gegangen.",
    hungarian: "Hazamentem.",
  });
  const before = await getCard("gehen-perfekt");
  await page.goto(reviewAddress);
  await expect(approveButton(page)).toBeDisabled();

  await selectWords(field(page, "German sentence"), "bin");
  await button(page, "Add Gap from Selection").click();

  await expect(approveButton(page)).toBeEnabled();

  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  expect(await getCard("gehen-perfekt")).toEqual({
    ...before,
    readiness: "REVIEWED",
    data: {
      examples: [
        { de: "Ich [bin] nach Hause gegangen.", translation: { hu: "Hazamentem." }, isSelected: true },
      ],
    },
  });
});

test("removing the last gap makes approval unavailable", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "perfekt-zwei",
    readiness: "IN_REVIEW",
    german: "Ich [habe] gestern Pizza [gegessen].",
  });
  await page.goto(reviewAddress);
  const removeGap = (words: string) =>
    page
      .getByRole("listitem", { name: `Gap: ${words}`, exact: true })
      .getByRole("button", { name: "Remove gap", exact: true });
  await expect(approveButton(page)).toBeEnabled();

  await removeGap("gegessen").click();

  await expect(field(page, "German sentence")).toHaveValue("Ich [habe] gestern Pizza gegessen.");
  await expect(approveButton(page)).toBeEnabled();

  await removeGap("habe").click();

  await expect(approveButton(page)).toBeDisabled();
});

test("empty brackets do not make a grammar card approvable", async ({ page }) => {
  await createRunningDog();
  await page.goto(reviewAddress);
  await expect(approveButton(page)).toBeEnabled();

  await field(page, "German sentence").fill("Der Hund [] schnell.");

  await expect(approveButton(page)).toBeDisabled();
});

test("approves a simple card as it is", async ({ page }) => {
  await createSource({ id: "ckad-review", name: "CKAD Review", languageLevel: "A1", cardTypes: "SIMPLE" });
  await createCard({
    id: "ckad-pods-review",
    sourceId: "ckad-review",
    sourcePageNumber: 1,
    readiness: "IN_REVIEW",
    frontText: "What does `kubectl get pods` do?",
    backText: "Lists pods in the current namespace.",
    topic: "Pods",
  });
  const before = await getCard("ckad-pods-review");
  await page.goto(reviewAddress);
  await expect(field(page, "Front text")).toHaveValue("What does `kubectl get pods` do?");
  await expect(field(page, "Back text")).toHaveValue("Lists pods in the current namespace.");
  await expect(approveButton(page)).toBeEnabled();

  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  expect(await getCard("ckad-pods-review")).toEqual({ ...before, readiness: "REVIEWED" });
});

test("a simple card needs a front and a back", async ({ page }) => {
  await createPodCard("IN_REVIEW");
  await page.goto(reviewAddress);
  await expect(approveButton(page)).toBeEnabled();

  await field(page, "Back text").fill("");

  await expect(approveButton(page)).toBeDisabled();

  await field(page, "Back text").pressSequentially("   ");

  await expect(field(page, "Back text")).toHaveValue("   ");
  await expect(approveButton(page)).toBeDisabled();

  await field(page, "Back text").fill("The smallest unit you can deploy.");

  await expect(approveButton(page)).toBeEnabled();

  await field(page, "Front text").fill("   ");

  await expect(approveButton(page)).toBeDisabled();
});

test("scrolling past grammar and simple cards approves them", async ({ page }) => {
  await createRunningDog(daysAgo(4));
  await createPodCard("IN_REVIEW", daysAgo(3));
  await createSource(goetheA1);
  await createWaitingWords(["lernen", "gehen", "kommen", "sehen", "lesen", "essen", "trinken", "schlafen"]);
  const grammarBefore = await getCard("grammar-edit-card");
  const simpleBefore = await getCard("ckad-pod");
  await page.goto(reviewAddress);
  await expect(page.getByRole("article")).toHaveCount(10);

  await scrollPast(page, reviewCard(page, "Der Hund [läuft] schnell."));
  await scrollPast(page, reviewCard(page, "What is a Pod?"));

  // Each approval shows its own message.
  await expect(approved(page).first()).toBeVisible();
  await expect(reviewedMark(reviewCard(page, "Der Hund [läuft] schnell."))).toHaveCount(1);
  await expect(reviewedMark(reviewCard(page, "What is a Pod?"))).toHaveCount(1);
  await expectCounter(page, 8);
  expect(await getCard("grammar-edit-card")).toEqual({ ...grammarBefore, readiness: "REVIEWED" });
  expect(await getCard("ckad-pod")).toEqual({ ...simpleBefore, readiness: "REVIEWED" });
});

test("scrolling past a grammar card without a gap saves it", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "ohne-luecke",
    readiness: "IN_REVIEW",
    due: daysAgo(3),
    german: "Ich wohne in Berlin.",
    hungarian: "Berlinben élek.",
  });
  await createSource(goetheA1);
  await createWaitingWords(["lernen", "gehen", "kommen", "sehen", "lesen", "essen", "trinken", "schlafen", "sprechen"]);
  await page.goto(reviewAddress);
  await expect(page.getByRole("article")).toHaveCount(10);
  const card = reviewCard(page, "Ich wohne in Berlin.");

  await hungarian(card).fill("Berlinben lakom.");
  await scrollPast(page, card);

  await expect
    .poll(async () => (await getCard("ohne-luecke"))?.data)
    .toEqual({
      examples: [{ de: "Ich wohne in Berlin.", translation: { hu: "Berlinben lakom." }, isSelected: true }],
    });
  await scrollBackTo(page, card);
  await expect(approveButton(card)).toBeVisible();
  await expect(saveButton(card)).toBeDisabled();
  await expect(notices(page)).toHaveCount(0);
  expect((await getCard("ohne-luecke"))?.readiness).toBe("IN_REVIEW");
});

test("the counter goes down with every approval", async ({ page }) => {
  await createCardInReview({
    id: "card-one",
    due: daysAgo(2),
    word: "eins",
    wordType: "NOUN",
    sentence: "Eins plus eins.",
  });
  await createVocabularyCard({
    id: "card-two",
    readiness: "IN_REVIEW",
    due: daysAgo(1),
    word: "zwei",
    wordType: "NOUN",
    examples: [{ german: "Zwei Tage.", chosen: true, pictures: [{ id: yellowPictureId, favourite: false }] }],
  });
  await page.goto(reviewAddress);
  await expectCounter(page, 2);
  const eins = reviewCard(page, "eins");

  await eins.getByRole("button", { name: "Toggle favorite", exact: true }).click();
  await approveButton(eins).click();

  await expectCounter(page, 1);
});

test("the counter goes once all cards are reviewed", async ({ page }) => {
  await createCardInReview({
    id: "single-card",
    word: "fertig",
    wordType: "ADJECTIVE",
    sentence: "Ich bin fertig.",
  });
  await page.goto(reviewAddress);
  await expectCounter(page, 1);

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(approved(page)).toBeVisible();
  await expect(counter(page)).toHaveCount(0);
  await expect(reviewCard(page, "fertig")).toBeVisible();
});

test("shows no counter without cards in review", async ({ page }) => {
  await page.goto(reviewAddress);

  await expect(noCards(page)).toBeVisible();
  await expect(counter(page)).toHaveCount(0);
});

test("shows the counter only once the cards have loaded", async ({ page }) => {
  await createPodCard("IN_REVIEW");
  let answer = () => {};
  const answering = new Promise<void>((resolve) => (answer = resolve));
  await page.route("**/api/cards/in-review", async (route) => {
    await answering;
    await route.fallback();
  });

  await page.goto(reviewAddress);

  await expect(placeholder(page)).toBeVisible();
  await expect(counter(page)).toHaveCount(0);

  answer();

  await expectCounter(page, 1);
});

test("shows no counter when the cards cannot be loaded", async ({ page }) => {
  await createPodCard("IN_REVIEW");
  await page.route("**/api/cards/in-review", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );

  await page.goto(reviewAddress);

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(counter(page)).toHaveCount(0);
});

test("the counter follows deletions but not saves", async ({ page }) => {
  await createCardInReview({
    id: "eins",
    due: daysAgo(3),
    word: "eins",
    sentence: "Es ist eins.",
    favourite: true,
  });
  await createVocabularyCard({
    id: "zwei",
    readiness: "IN_REVIEW",
    due: daysAgo(2),
    word: "zwei",
    hungarian: "kettő",
  });
  await createVocabularyCard({ id: "drei", readiness: "IN_REVIEW", due: daysAgo(1), word: "drei" });
  await page.goto(reviewAddress);
  const zwei = reviewCard(page, "zwei");
  const words = page.getByRole("article").getByRole("heading", { level: 2 });
  await approveButton(reviewCard(page, "eins")).click();
  await expectCounter(page, 2);

  await hungarian(zwei).fill("két");
  await saveButton(zwei).click();

  await expect.poll(async () => (await storedVocabulary("zwei")).translation.hu).toBe("két");
  await expect(saveButton(zwei)).toBeDisabled();
  await expectCounter(page, 2);

  await answerDeleting(page, reviewCard(page, "eins"), "Yes");

  await expect(words).toHaveText(["zwei", "drei"]);
  await expectCounter(page, 2);

  await answerDeleting(page, reviewCard(page, "drei"), "Yes");

  await expect(words).toHaveText(["zwei"]);
  await expectCounter(page, 1);
});

test("a failed approval keeps the counter", async ({ page }) => {
  await createPodCard("IN_REVIEW");
  await page.route("**/api/card/approve?*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await page.goto(reviewAddress);

  await approveButton(page).click();

  await expect(notices(page)).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(approveButton(page)).toBeEnabled();
  await expectCounter(page, 1);
});

test.describe("the counter on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 }, hasTouch: true });

  /** Adds Goethe A1 with four cards waiting in review, the last one sprechen with a picture that is no favourite. */
  async function createFourCards(): Promise<void> {
    await createVerstehen();
    await createWaitingWords(["lernen", "gehen"]);
    await createVocabularyCard({
      id: "sprechen-beszelni",
      readiness: "IN_REVIEW",
      due: daysAgo(1),
      word: "sprechen",
      wordType: "VERB",
      forms: ["spricht", "sprach", "gesprochen"],
      examples: [
        { german: "Ich spreche Deutsch.", chosen: true, pictures: [{ id: yellowPictureId, favourite: false }] },
      ],
    });
  }

  /** Every field, choice and button of the card. */
  const controls = (card: Locator) =>
    card
      .getByRole("textbox")
      .or(card.getByRole("combobox"))
      .or(card.getByRole("radio"))
      .or(card.getByRole("button"));

  test("the counter stays in view on a phone screen", async ({ page }) => {
    await createFourCards();
    await page.goto(reviewAddress);
    const last = reviewCard(page, "sprechen");
    await expectCounter(page, 4);
    await expect(counter(page)).toBeInViewport({ ratio: 1 });
    await expect(last).not.toBeInViewport();

    await page.mouse.wheel(0, 100_000);

    await expect(button(page, "Add example image").last()).toBeInViewport({ ratio: 1 });
    await expectCounter(page, 4);
    await expect(counter(page)).toBeInViewport({ ratio: 1 });
    await expectReadableTogether([counter(page)]);
    await expectNoSidewaysScrolling(page);
    for (const control of await controls(last).all()) {
      await control.evaluate((element) => element.scrollIntoView({ block: "center" }));
      await expect(control).toBeInViewport({ ratio: 1 });
      expect((await edges(control)).top).toBeGreaterThanOrEqual((await edges(counter(page))).bottom);
    }
  });

  test("moving the focus back never leaves it under the counter", async ({ page }) => {
    await createFourCards();
    await page.goto(reviewAddress);
    const last = reviewCard(page, "sprechen");
    await button(page, "Add example image").last().focus();

    // As many steps as the last card has controls, so the page has to scroll up on the way.
    for (const _ of await controls(last).all()) {
      await page.keyboard.press("Shift+Tab");
      const focusedTop = await page.evaluate(() => document.activeElement!.getBoundingClientRect().top);
      expect(focusedTop).toBeGreaterThanOrEqual((await edges(counter(page))).bottom);
    }
  });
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

test("approves a sentence card on its Edit Card page", async ({ page }) => {
  await createSource(speechA1);
  await createPictures();
  await createSentenceCard({
    id: "guten-abend",
    readiness: "IN_REVIEW",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    pictures: [{ id: yellowPictureId, favourite: false }],
  });
  const before = await getCard("guten-abend");

  await page.goto("/sources/speech-a1/cards/guten-abend");

  await expect(page.getByRole("button", { name: /^(Delete card|Mark as reviewed|Update)$/ })).toHaveText([
    "Delete card",
    "Mark as reviewed",
    "Update",
  ]);
  await expect(approveButton(page)).toBeDisabled();

  await favouriteButton(page).click();
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  await expect(field(page, "German sentence")).toHaveValue("Guten Abend!");
  expect(await getCard("guten-abend")).toEqual({
    ...before,
    readiness: "REVIEWED",
    data: {
      examples: [
        {
          de: "Guten Abend!",
          translation: { hu: "Jó estét!" },
          isSelected: true,
          images: [{ id: yellowPictureId, isFavorite: true }],
        },
      ],
    },
  });
});

test("approves a grammar card on its Edit Card page", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "gehen-perfekt",
    readiness: "IN_REVIEW",
    german: "Ich bin nach Hause gegangen.",
    hungarian: "Hazamentem.",
  });
  const before = await getCard("gehen-perfekt");

  await page.goto("/sources/grammar-a1/cards/gehen-perfekt");

  await expect(page.getByRole("button", { name: /^(Delete card|Mark as reviewed|Update)$/ })).toHaveText([
    "Delete card",
    "Mark as reviewed",
    "Update",
  ]);
  await expect(approveButton(page)).toBeDisabled();

  await selectWords(field(page, "German sentence"), "gegangen");
  await button(page, "Add Gap from Selection").click();
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  await expect(field(page, "German sentence")).toHaveValue("Ich bin nach Hause [gegangen].");
  expect(await getCard("gehen-perfekt")).toEqual({
    ...before,
    readiness: "REVIEWED",
    data: {
      examples: [
        { de: "Ich bin nach Hause [gegangen].", translation: { hu: "Hazamentem." }, isSelected: true },
      ],
    },
  });
});

/** Adds CKAD Prep with the simple card ckad-pod, "What is a Pod?", without topic or category. */
async function createPodCard(readiness: string, due = new Date()): Promise<void> {
  await createSource(ckadPrep);
  await createCard({
    id: "ckad-pod",
    sourceId: "ckad-prep",
    readiness,
    due,
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
  });
}

test("approves a simple card on its Edit Card page", async ({ page }) => {
  await createPodCard("IN_REVIEW");
  const before = await getCard("ckad-pod");

  await page.goto("/sources/ckad-prep/cards/ckad-pod");

  await expect(page.getByRole("button", { name: /^(Delete card|Mark as reviewed|Update)$/ })).toHaveText([
    "Delete card",
    "Mark as reviewed",
    "Update",
  ]);
  await expect(approveButton(page)).toBeEnabled();

  await field(page, "Topic").fill("Pods");
  await approveButton(page).click();

  await expect(notice(page, "Card marked as reviewed successfully")).toBeVisible();
  await expect(approveButton(page)).toHaveCount(0);
  await expect(field(page, "Topic")).toHaveValue("Pods");
  expect(await getCard("ckad-pod")).toEqual({
    ...before,
    readiness: "REVIEWED",
    data: { frontText: "What is a Pod?", backText: "The smallest deployable unit.", topic: "Pods" },
  });
});

test("a ready favourite counts on the Edit Card page while another picture is being made", async ({ page }) => {
  await holdSunburstButNotFlare();
  await createVerstehenWithoutPictures();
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

test("the Edit Card page offers no approval for ready cards of other kinds", async ({ page }) => {
  await createSource(speechA1);
  await createSource(grammarA1);
  await createPictures();
  await createSentenceCard({
    id: "guten-abend",
    german: "Guten Abend!",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });
  await createGrammarCard({ id: "grammar-edit-card", german: "Der Hund [läuft] schnell." });
  await createPodCard("READY");

  for (const { address, name, text } of [
    { address: "/sources/speech-a1/cards/guten-abend", name: "German sentence", text: "Guten Abend!" },
    {
      address: "/sources/grammar-a1/cards/grammar-edit-card",
      name: "German sentence",
      text: "Der Hund [läuft] schnell.",
    },
    { address: "/sources/ckad-prep/cards/ckad-pod", name: "Front text", text: "What is a Pod?" },
  ]) {
    await page.goto(address);

    await expect(field(page, name)).toHaveValue(text);
    await expect(button(page, "Update")).toBeVisible();
    await expect(approveButton(page)).toHaveCount(0);
  }
});
