import type { Locator, Page } from "@playwright/test";
import { expectNoSidewaysScrolling, hueOf, pictureColor, saturationOf, tableData, themeColor } from "../app.ts";
import { createVocabularyCard as createWordCard } from "../cards.ts";
import { createCard, createExampleImage, createReviewLog, createSource, getCard, getReviewLogs } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { bluePicture, greenPicture, redPicture, yellowPicture } from "../pictures.ts";

const goetheA1 = { id: "goethe-a1", name: "Goethe A1", languageLevel: "A1", cardTypes: "VOCABULARY" };

/** A translation of a German text into Hungarian, English and Swiss German, each as given. */
type Translations = { hungarian?: string; english?: string; swissGerman?: string };

/** An example of a vocabulary card: its German sentence, translations and the pictures it has. */
type VocabularyExample = Translations & { german: string; chosen?: boolean; pictureIds?: string[] };

/** A translation as stored, by language code. */
function storedTranslation({ hungarian, english, swissGerman }: Translations) {
  return { hu: hungarian, en: english, ch: swissGerman };
}

/**
 * Adds a vocabulary card to `sourceId` (Goethe A1 by default), by default ready,
 * new and due now, with its content in the stored shape.
 */
async function createVocabularyCard({
  sourceId = "goethe-a1",
  word,
  wordType,
  gender,
  forms = [],
  examples = [],
  hungarian,
  english,
  swissGerman,
  ...card
}: Translations & {
  id: string;
  sourceId?: string;
  word: string;
  wordType?: string;
  gender?: string;
  forms?: string[];
  examples?: VocabularyExample[];
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId,
    readiness: "READY",
    type: "VOCABULARY",
    data: {
      word,
      wordType,
      gender,
      forms,
      translation: storedTranslation({ hungarian, english, swissGerman }),
      examples: examples.map(({ german, chosen, pictureIds = [], ...translations }) => ({
        de: german,
        translation: storedTranslation(translations),
        isSelected: chosen,
        images: pictureIds.map((id) => ({ id })),
      })),
    },
    ...card,
  });
}

const yellowPictureId = "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d";
const redPictureId = "2b3c4d5e-6f70-4a81-9b2c-3d4e5f607182";

/**
 * Adds Goethe A1 holding abfahren-elindulni from page 9, a feminine noun with
 * three forms and two examples, the second one chosen; with `pictures`, the
 * first example has a yellow picture and the second a red one.
 */
async function createAbfahren({ pictures }: { pictures: boolean }): Promise<void> {
  await createSource(goetheA1);
  if (pictures) {
    await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
    await createExampleImage({ id: redPictureId, png: redPicture.png });
  }
  await createVocabularyCard({
    id: "abfahren-elindulni",
    sourcePageNumber: 9,
    word: "abfahren",
    wordType: "NOUN",
    gender: "FEMININE",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni, elhagyni",
    english: "to leave",
    swissGerman: "abfahra, verlah",
    examples: [
      {
        german: "Wir fahren um zwölf Uhr ab.",
        hungarian: "Tizenkét órakor indulunk.",
        english: "We leave at twelve o'clock.",
        swissGerman: "Mir fahred am zwöufi ab.",
        pictureIds: pictures ? [yellowPictureId] : [],
      },
      {
        german: "Wann fährt der Zug ab?",
        hungarian: "Mikor indul a vonat?",
        english: "When does the train leave?",
        swissGerman: "Wänn fahrt dr",
        chosen: true,
        pictureIds: pictures ? [redPictureId] : [],
      },
    ],
  });
}

/** Opens the Edit Card page of the card by its address. */
async function openCard(page: Page, sourceId: string, cardId: string): Promise<void> {
  await page.goto(`/sources/${encodeURIComponent(sourceId)}/cards/${encodeURIComponent(cardId)}`);
}

const field = (page: Page, name: string) => page.getByRole("textbox", { name, exact: true });
const formFields = (page: Page) => field(page, "Form");
const example = (page: Page, number: number) => page.getByRole("group", { name: `Example ${number}`, exact: true });
const exampleField = (page: Page, number: number, name: string) =>
  example(page, number).getByRole("textbox", { name, exact: true });
const pictures = (page: Page) => page.getByRole("main").getByRole("img");
const picture = (page: Page, name: string) => page.getByRole("img", { name, exact: true });
const notifications = (page: Page) => page.getByRole("region", { name: /^Notifications/ });
const updateButton = (page: Page) => page.getByRole("button", { name: "Update", exact: true });
const favouriteButtons = (page: Page) => page.getByRole("button", { name: "Toggle favorite", exact: true });
const deleteButton = (page: Page) => page.getByRole("button", { name: "Delete card", exact: true });

test("the Edit Card page opened by its address shows its title", async ({ page }) => {
  await createAbfahren({ pictures: false });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(page).toHaveTitle("Edit Card | Learn language");
});

test("the Edit Card page survives a reload", async ({ page }) => {
  await createAbfahren({ pictures: false });
  await openCard(page, "goethe-a1", "abfahren-elindulni");
  await expect(field(page, "German translation")).toHaveValue("abfahren");

  await page.reload();

  await expect(page).toHaveTitle("Edit Card | Learn language");
  await expect(field(page, "German translation")).toHaveValue("abfahren");
});

test("opening an unknown card reports an error and offers no buttons", async ({ page }) => {
  await createSource(goetheA1);

  await openCard(page, "goethe-a1", "no-such-card");

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\./);
  await expect(updateButton(page)).toHaveCount(0);
  await expect(deleteButton(page)).toHaveCount(0);
});

test("shows the vocabulary card's word, translations, type, gender, forms and examples", async ({ page }) => {
  await createAbfahren({ pictures: true });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(field(page, "German translation")).toHaveValue("abfahren");
  await expect(field(page, "Hungarian translation")).toHaveValue("elindulni, elhagyni");
  await expect(field(page, "Swiss German translation")).toHaveValue("abfahra, verlah");
  await expect(field(page, "English translation")).toHaveValue("to leave");
  await expect(page.getByRole("combobox", { name: "Word type", exact: true })).toHaveText("Főnév");
  await expect(page.getByRole("combobox", { name: "Gender", exact: true })).toHaveText("Feminine");
  await expect(formFields(page)).toHaveCount(3);
  await expect(formFields(page).nth(0)).toHaveValue("fährt ab");
  await expect(formFields(page).nth(1)).toHaveValue("fuhr ab");
  await expect(formFields(page).nth(2)).toHaveValue("abgefahren");
  await expect(exampleField(page, 1, "Example in German")).toHaveValue("Wir fahren um zwölf Uhr ab.");
  await expect(exampleField(page, 1, "Example in Hungarian")).toHaveValue("Tizenkét órakor indulunk.");
  await expect(exampleField(page, 1, "Example in Swiss German")).toHaveValue("Mir fahred am zwöufi ab.");
  await expect(exampleField(page, 1, "Example in English")).toHaveValue("We leave at twelve o'clock.");
  expect(await pictureColor(picture(page, "Wir fahren um zwölf Uhr ab."))).toBe(yellowPicture.color);
  expect(await pictureColor(picture(page, "Wann fährt der Zug ab?"))).toBe(redPicture.color);
});

test("each example shows its own pictures", async ({ page }) => {
  await createAbfahren({ pictures: true });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(picture(page, "Wir fahren um zwölf Uhr ab.")).toBeVisible();
  await expect(pictures(page)).toHaveCount(2);
  await expect(example(page, 1).getByRole("img")).toHaveCount(1);
  await expect(example(page, 2).getByRole("img")).toHaveCount(1);
  expect(await pictureColor(picture(page, "Wir fahren um zwölf Uhr ab."))).toBe(yellowPicture.color);
  expect(await pictureColor(picture(page, "Wann fährt der Zug ab?"))).toBe(redPicture.color);
});

test("an example without pictures shows none", async ({ page }) => {
  await createAbfahren({ pictures: false });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(exampleField(page, 2, "Example in German")).toHaveValue("Wann fährt der Zug ab?");
  await expect(pictures(page)).toHaveCount(0);
});

const bluePictureId = "5c6d7e8f-9a0b-4c1d-8e2f-3a4b5c6d7e8f";
const radio = (page: Page, number: number) => page.getByRole("radio", { name: `Example ${number}`, exact: true });
const updated = (page: Page) => notifications(page).getByText("Card updated successfully", { exact: true });

const flashcard = (page: Page) => page.getByRole("region", { name: "Flashcard", exact: true });

/** Starts a study session of the source (Goethe A1 by default), showing its first due card's front. */
async function startStudying(page: Page, sourceId = "goethe-a1"): Promise<void> {
  await page.goto(`/sources/${sourceId}/study`);
  await page.getByRole("button", { name: "Start study session", exact: true }).click();
}

/** A vocabulary card's content as stored. */
type StoredVocabulary = {
  word: string;
  forms: string[];
  translation: { hu?: string; en?: string; ch?: string };
  examples: {
    de: string;
    translation: { hu?: string };
    isSelected?: boolean;
    speakerGender?: string;
    images?: { id: string; isFavorite?: boolean }[];
  }[];
};

/** The vocabulary card's content as stored. */
async function storedData(id: string): Promise<StoredVocabulary> {
  return (await getCard(id))?.data as StoredVocabulary;
}

/**
 * Adds Goethe A1 holding lernen-tanulni from page 5, a verb with three forms
 * and the chosen example "Ich lerne Deutsch.", by default ready, new and due now.
 */
async function createLernen(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createSource(goetheA1);
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createVocabularyCard({
    id: "lernen-tanulni",
    sourcePageNumber: 5,
    word: "lernen",
    wordType: "VERB",
    forms: ["lernt", "lernte", "gelernt"],
    hungarian: "tanulni",
    english: "to learn",
    swissGerman: "lärne",
    examples: [{ german: "Ich lerne Deutsch.", chosen: true, pictureIds: [yellowPictureId] }],
    ...card,
  });
}

test("chooses another example and changes translations", async ({ page }) => {
  await createSource(goetheA1);
  await createExampleImage({ id: bluePictureId, png: bluePicture.png });
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni, elhagyni",
    english: "to leave",
    swissGerman: "abfahra, verlah",
    examples: [
      { german: "Wir fahren um zwölf Uhr ab.", chosen: true, pictureIds: [bluePictureId] },
      { german: "Wann fährt der Zug ab?", pictureIds: [yellowPictureId] },
    ],
  });
  await openCard(page, "goethe-a1", "abfahren-elindulni");
  await expect(pictures(page)).toHaveCount(2);
  await expect(radio(page, 1)).toBeChecked();

  await field(page, "Hungarian translation").fill("elindulni, elutazni");
  await field(page, "English translation").fill("to depart");
  await radio(page, 2).check();
  await updateButton(page).click();

  await expect(radio(page, 2)).toBeChecked();
  await expect(updated(page)).toBeVisible();
  const data = await storedData("abfahren-elindulni");
  expect(data.translation).toEqual({ hu: "elindulni, elutazni", en: "to depart", ch: "abfahra, verlah" });
  expect(data.examples.map((example) => [example.de, example.isSelected])).toEqual([
    ["Wir fahren um zwölf Uhr ab.", false],
    ["Wann fährt der Zug ab?", true],
  ]);
  expect(data.word).toBe("abfahren");
  expect(data.forms[0]).toBe("fährt ab");
  expect(data.examples[0].images).toEqual([{ id: bluePictureId }]);
  expect(data.examples[1].images).toEqual([{ id: yellowPictureId }]);

  await startStudying(page);
  await flashcard(page).click();

  await expect(flashcard(page).getByText("Wann fährt der Zug ab?", { exact: true })).toBeVisible();
  await expect(page.getByText("Wir fahren um zwölf Uhr ab.")).toHaveCount(0);
});

test("changes an example sentence and its translation", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    examples: [{ german: "Wir fahren um zwölf Uhr ab.", hungarian: "Tizenkét órakor indulunk.", chosen: true }],
  });
  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await exampleField(page, 1, "Example in German").fill("Wir fahren um eins ab.");
  await exampleField(page, 1, "Example in Hungarian").fill("Egykor indulunk.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const [example] = (await storedData("abfahren-elindulni")).examples;
  expect(example.de).toBe("Wir fahren um eins ab.");
  expect(example.translation.hu).toBe("Egykor indulunk.");
});

test("an example keeps its speaker until its German sentence changes", async ({ page }) => {
  await createSource(goetheA1);
  await createWordCard({
    id: "mutter-anya",
    word: "Mutter",
    hungarian: "anya",
    examples: [
      { german: "Ich bin Mutter.", hungarian: "Anya vagyok.", chosen: true, speaker: "FEMALE" },
      { german: "Ich bin Vater.", hungarian: "Apa vagyok.", speaker: "MALE" },
    ],
  });
  const storedExamples = async () =>
    (await storedData("mutter-anya")).examples.map(({ de, translation, isSelected, speakerGender }) => ({
      german: de,
      hungarian: translation.hu,
      chosen: isSelected,
      speaker: speakerGender,
    }));
  await openCard(page, "goethe-a1", "mutter-anya");

  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect(await storedExamples()).toEqual([
    { german: "Ich bin Mutter.", hungarian: "Anya vagyok.", chosen: true, speaker: "FEMALE" },
    { german: "Ich bin Vater.", hungarian: "Apa vagyok.", chosen: false, speaker: "MALE" },
  ]);

  await exampleField(page, 1, "Example in Hungarian").fill("Én anya vagyok.");
  await radio(page, 2).check();
  await updateButton(page).click();

  await expect.poll(storedExamples).toEqual([
    { german: "Ich bin Mutter.", hungarian: "Én anya vagyok.", chosen: false, speaker: "FEMALE" },
    { german: "Ich bin Vater.", hungarian: "Apa vagyok.", chosen: true, speaker: "MALE" },
  ]);

  await exampleField(page, 1, "Example in German").fill("Ich gehe einkaufen.");
  await updateButton(page).click();

  await expect.poll(storedExamples).toEqual([
    { german: "Ich gehe einkaufen.", hungarian: "Én anya vagyok.", chosen: false, speaker: undefined },
    { german: "Ich bin Vater.", hungarian: "Apa vagyok.", chosen: true, speaker: "MALE" },
  ]);
});

test("chooses an example for a card without one", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "lernen-tanulni",
    word: "lernen",
    wordType: "VERB",
    hungarian: "tanulni",
    examples: [{ german: "Ich lerne Deutsch." }, { german: "Wir lernen zusammen." }],
  });
  await openCard(page, "goethe-a1", "lernen-tanulni");
  await expect(exampleField(page, 2, "Example in German")).toHaveValue("Wir lernen zusammen.");

  await expect(radio(page, 1)).not.toBeChecked();
  await expect(radio(page, 2)).not.toBeChecked();

  await radio(page, 2).check();
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const { examples } = await storedData("lernen-tanulni");
  expect(examples.filter((example) => example.isSelected).map((example) => example.de)).toEqual([
    "Wir lernen zusammen.",
  ]);

  await startStudying(page);
  await flashcard(page).click();

  await expect(flashcard(page).getByText("Wir lernen zusammen.", { exact: true })).toBeVisible();
  await expect(page.getByText("Ich lerne Deutsch.")).toHaveCount(0);
});

test("changes are saved only on Update", async ({ page }) => {
  await createLernen();
  await openCard(page, "goethe-a1", "lernen-tanulni");

  await field(page, "Hungarian translation").fill("megtanulni");

  await expect(field(page, "Hungarian translation")).toHaveValue("megtanulni");
  expect((await storedData("lernen-tanulni")).translation.hu).toBe("tanulni");

  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect((await storedData("lernen-tanulni")).translation.hu).toBe("megtanulni");
});

test("leaving without Update discards the changes", async ({ page }) => {
  await createLernen();
  await page.goto("/sources/goethe-a1/cards");
  const row = page.getByRole("table", { name: "Cards", exact: true }).getByRole("row").filter({ hasText: "lernen-tanulni" });
  await row.getByRole("cell", { name: "READY", exact: true }).click();
  await field(page, "Hungarian translation").fill("megtanulni");

  await page.goBack();
  await row.getByRole("cell", { name: "READY", exact: true }).click();

  await expect(field(page, "Hungarian translation")).toHaveValue("tanulni");
  expect((await storedData("lernen-tanulni")).translation.hu).toBe("tanulni");
});

test("saving keeps the learning progress", async ({ page }) => {
  const due = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const lastReview = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
  await createLernen({ state: "REVIEW", reps: 5, due, lastReview, stability: 12, difficulty: 4 });
  await createReviewLog({
    cardId: "lernen-tanulni",
    rating: 3,
    review: lastReview,
    state: "REVIEW",
    due,
    stability: 12,
    difficulty: 4,
    elapsedDays: 5,
    scheduledDays: 13,
  });
  const before = await getCard("lernen-tanulni");
  await openCard(page, "goethe-a1", "lernen-tanulni");

  await field(page, "English translation").fill("to study");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const after = await getCard("lernen-tanulni");
  expect((after?.data as StoredVocabulary).translation.en).toBe("to study");
  expect(after).toEqual({ ...before, data: after?.data });
  expect(after?.readiness).toBe("READY");
  expect(after?.state).toBe("REVIEW");
  expect(after?.reps).toBe(5);
  expect(after?.due).toEqual(before?.due);
  expect(await getReviewLogs("lernen-tanulni")).toHaveLength(1);
  await page.goto("/sources/goethe-a1/cards");
  await expect
    .poll(() => tableData(page.getByRole("table", { name: "Cards", exact: true })))
    .toEqual([
      {
        ID: "lernen-tanulni",
        Readiness: "READY",
        State: "REVIEW",
        Stability: "12d",
        Reps: "5",
        Lapses: "0",
        Streak: "1",
        "Last review": "10 days ago",
        Score: "100%",
      },
    ]);
});

test("the studied flashcard shows the saved translation", async ({ page }) => {
  await createLernen();
  await openCard(page, "goethe-a1", "lernen-tanulni");
  await field(page, "Hungarian translation").fill("megtanulni");
  await updateButton(page).click();
  await expect(updated(page)).toBeVisible();

  await startStudying(page);

  await expect(flashcard(page).getByRole("heading", { name: "megtanulni", exact: true })).toBeVisible();
});

test("a failed save keeps the changes on the page", async ({ page }) => {
  await createLernen();
  await page.route("**/api/card?*", async (route) => {
    if (route.request().method() !== "PUT") return route.fallback();
    await route.fulfill({ status: 503, json: { error: "Service unavailable" } });
  });
  await openCard(page, "goethe-a1", "lernen-tanulni");
  await field(page, "Hungarian translation").fill("megtanulni");

  await updateButton(page).click();

  await expect(notifications(page).getByRole("listitem")).toHaveText(/^An error occurred\.\s*Service unavailable$/);
  await expect(updated(page)).toHaveCount(0);
  await expect(field(page, "Hungarian translation")).toHaveValue("megtanulni");
  expect((await storedData("lernen-tanulni")).translation.hu).toBe("tanulni");
});

test("emptying the German word saves the last version that had one", async ({ page }) => {
  await createLernen();
  await openCard(page, "goethe-a1", "lernen-tanulni");

  await field(page, "German translation").fill("");
  await field(page, "Hungarian translation").fill("megtanulni");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const data = await storedData("lernen-tanulni");
  expect(data.word).toBe("lernen");
  expect(data.translation.hu).toBe("tanulni");
});

const wordTypeChoice = (page: Page) => page.getByRole("combobox", { name: "Word type", exact: true });
const genderChoice = (page: Page) => page.getByRole("combobox", { name: "Gender", exact: true });
const option = (page: Page, name: string) => page.getByRole("option", { name, exact: true });

/** The colour an option's text is shown in, in the form computed styles report colours. */
async function optionColor(page: Page, name: string): Promise<string> {
  return option(page, name)
    .getByText(name, { exact: true })
    .evaluate((text) => getComputedStyle(text).color);
}

/** Chooses `name` in a choice, opening it first. */
async function choose(choice: ReturnType<typeof wordTypeChoice>, name: string): Promise<void> {
  await choice.click();
  await option(choice.page(), name).click();
}

/** Adds Goethe A1 holding abfahren-elindulni, a verb. */
async function createAbfahrenVerb(): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni, elhagyni",
  });
}

test("the word type choice offers every word type in order", async ({ page }) => {
  await createAbfahrenVerb();
  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await wordTypeChoice(page).click();

  await expect(page.getByRole("option")).toHaveText([
    "Ige",
    "Melléknév",
    "Határozószó",
    "Névmás",
    "Elöljárószó",
    "Kötőszó",
    "Indulatszó",
    "Névelő",
    "Számnév",
    "Determináns",
    "Főnév",
    "Kifejezés",
    "Egyéb",
  ]);
});

test("word type options are coloured by word type", async ({ page }) => {
  await createAbfahrenVerb();
  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await wordTypeChoice(page).click();
  await expect(option(page, "Egyéb")).toBeVisible();

  const verb = await optionColor(page, "Ige");
  const noun = await optionColor(page, "Főnév");
  const other = await optionColor(page, "Egyéb");
  expect(verb).toBe(await themeColor(page, "--word-type-verb"));
  expect(noun).toBe(await themeColor(page, "--word-type-noun"));
  expect(other).toBe(await themeColor(page, "--word-type-other"));
  expect(hueOf(verb)).toBeGreaterThanOrEqual(90);
  expect(hueOf(verb)).toBeLessThanOrEqual(160);
  expect(saturationOf(verb)).toBeGreaterThanOrEqual(30);
  expect(hueOf(noun)).toBeGreaterThanOrEqual(300);
  expect(hueOf(noun)).toBeLessThanOrEqual(350);
  expect(saturationOf(noun)).toBeGreaterThanOrEqual(30);
  expect(saturationOf(other)).toBeLessThan(15);
});

test("changes a verb into a masculine noun", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    gender: "NEUTER",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni, elhagyni",
  });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(wordTypeChoice(page)).toHaveText("Ige");
  await expect(genderChoice(page)).toHaveCount(0);

  await choose(wordTypeChoice(page), "Főnév");
  await choose(genderChoice(page), "Masculine");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const data = (await storedData("abfahren-elindulni")) as StoredVocabulary & { wordType: string; gender: string };
  expect(data.wordType).toBe("NOUN");
  expect(data.gender).toBe("MASCULINE");
  expect(data.word).toBe("abfahren");
  expect(data.translation.hu).toBe("elindulni, elhagyni");
  expect(data.forms[0]).toBe("fährt ab");
});

test("offers the gender only for nouns and keeps it", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "zeitung-ujsag",
    word: "Zeitung",
    wordType: "NOUN",
    gender: "FEMININE",
    hungarian: "újság",
  });
  await openCard(page, "goethe-a1", "zeitung-ujsag");
  await expect(genderChoice(page)).toHaveText("Feminine");

  await choose(wordTypeChoice(page), "Ige");

  await expect(wordTypeChoice(page)).toHaveText("Ige");
  await expect(genderChoice(page)).toHaveCount(0);

  await choose(wordTypeChoice(page), "Főnév");

  await expect(genderChoice(page)).toHaveText("Feminine");
});

const formRow = (page: Page, number: number) => page.getByRole("group", { name: `Form ${number}`, exact: true });

test("adds, inserts and removes forms", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni, elhagyni",
  });
  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(formFields(page)).toHaveCount(3);

  await page.getByRole("button", { name: "Add form", exact: true }).click();

  await expect(formFields(page)).toHaveCount(4);

  await formFields(page).nth(3).fill("partizip");
  await formRow(page, 1).getByRole("button", { name: "Insert form below", exact: true }).click();

  await expect(formFields(page)).toHaveCount(5);
  await expect(formFields(page).nth(0)).toHaveValue("fährt ab");
  await expect(formFields(page).nth(1)).toHaveValue("");
  await expect(formFields(page).nth(2)).toHaveValue("fuhr ab");

  await formFields(page).nth(1).fill("inserted");
  await expect(formFields(page).nth(3)).toHaveValue("abgefahren");
  await formRow(page, 4).getByRole("button", { name: "Remove form", exact: true }).click();
  await updateButton(page).click();

  await expect(formFields(page)).toHaveCount(4);
  await expect(updated(page)).toBeVisible();
  expect((await storedData("abfahren-elindulni")).forms).toEqual(["fährt ab", "inserted", "fuhr ab", "partizip"]);
});

test("a verb's heading is Ige with Delete card and Update", async ({ page }) => {
  await createAbfahrenVerb();

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  const heading = page.getByRole("heading", { level: 1 });
  await expect(heading).toHaveText("Ige");
  for (const button of [deleteButton(page), updateButton(page)]) {
    await expect(button).toBeVisible();
    // On the heading's line: the button's middle lies within the heading's height.
    const headingBox = (await heading.boundingBox())!;
    const buttonBox = (await button.boundingBox())!;
    const middle = buttonBox.y + buttonBox.height / 2;
    expect(middle).toBeGreaterThanOrEqual(headingBox.y);
    expect(middle).toBeLessThanOrEqual(headingBox.y + headingBox.height);
  }
});

const ckadPrep = { id: "ckad-prep", name: "CKAD Prep", languageLevel: "A1" };

/**
 * Adds a simple card to `sourceId` (CKAD Prep by default), by default ready,
 * new and due now, with its texts in the stored shape.
 */
async function createSimpleCard({
  sourceId = "ckad-prep",
  ...card
}: {
  id: string;
  sourceId?: string;
  frontText: string;
  backText: string;
  topic?: string;
  category?: string;
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({ sourceId, readiness: "READY", type: "SIMPLE", ...card });
}

/** Adds CKAD Prep holding ckad-pod, "What is a Pod?", without topic or category. */
async function createPodCard(): Promise<void> {
  await createSource(ckadPrep);
  await createSimpleCard({ id: "ckad-pod", frontText: "What is a Pod?", backText: "The smallest deployable unit." });
}

test("a simple card's heading is Simple", async ({ page }) => {
  await createPodCard();

  await openCard(page, "ckad-prep", "ckad-pod");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simple");
  await expect(deleteButton(page)).toBeVisible();
  await expect(updateButton(page)).toBeVisible();
});

test("the Edit Card page fits a phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    wordType: "VERB",
    forms: ["fährt ab", "fuhr ab", "abgefahren"],
    hungarian: "elindulni, elhagyni",
    examples: [{ german: "Wir fahren um zwölf Uhr ab.", chosen: true }],
  });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(field(page, "German translation")).toHaveValue("abfahren");
  await expectNoSidewaysScrolling(page);
  await expect(formFields(page)).toHaveCount(3);
  for (const element of [
    field(page, "German translation"),
    field(page, "Hungarian translation"),
    formFields(page).nth(0),
    formFields(page).nth(1),
    formFields(page).nth(2),
    exampleField(page, 1, "Example in English"),
    updateButton(page),
    deleteButton(page),
  ]) {
    await element.scrollIntoViewIfNeeded();
    await expect(element).toBeInViewport({ ratio: 1 });
  }
  await expectNoSidewaysScrolling(page);
});

const confirmation = (page: Page) => page.getByRole("dialog", { name: "Confirmation", exact: true });

test("deletes a card after confirmation and returns to the Cards page", async ({ page }) => {
  await createSource(goetheA1);
  await createVocabularyCard({
    id: "abfahren-elindulni",
    sourcePageNumber: 9,
    word: "abfahren",
    wordType: "VERB",
    examples: [{ german: "Wir fahren um zwölf Uhr ab." }, { german: "Wann fährt der Zug ab?" }],
  });
  // A card that was studied: its learning history goes with it.
  await createReviewLog({
    cardId: "abfahren-elindulni",
    rating: 3,
    review: new Date(Date.now() - 24 * 60 * 60 * 1000),
    state: "NEW",
    due: new Date(Date.now() - 24 * 60 * 60 * 1000),
    stability: 0,
    difficulty: 0,
    elapsedDays: 0,
    scheduledDays: 0,
  });
  await page.goto("/sources/goethe-a1/cards");
  const cards = page.getByRole("table", { name: "Cards", exact: true });
  await cards.getByRole("row").filter({ hasText: "abfahren-elindulni" }).getByRole("cell", { name: "READY", exact: true }).click();
  await expect(page).toHaveURL("/sources/goethe-a1/cards/abfahren-elindulni");

  await deleteButton(page).click();

  await expect(confirmation(page).getByText("Are you sure you want to delete this card?", { exact: true })).toBeVisible();

  await confirmation(page).getByRole("button", { name: "Yes", exact: true }).click();

  await expect(notifications(page).getByText("Card deleted successfully", { exact: true })).toBeVisible();
  await expect(page).toHaveURL("/sources/goethe-a1/cards");
  await expect(page).toHaveTitle("Cards | Learn language");
  await expect(cards.getByRole("row").filter({ hasText: "abfahren-elindulni" })).toHaveCount(0);
  expect(await getCard("abfahren-elindulni")).toBeUndefined();
  expect(await getReviewLogs("abfahren-elindulni")).toEqual([]);
});

test("declining the confirmation keeps the card", async ({ page }) => {
  await createAbfahrenVerb();
  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await deleteButton(page).click();
  await confirmation(page).getByRole("button", { name: "No", exact: true }).click();

  await expect(confirmation(page)).toHaveCount(0);
  await expect(page).toHaveURL("/sources/goethe-a1/cards/abfahren-elindulni");
  await expect(field(page, "German translation")).toHaveValue("abfahren");
  expect(await getCard("abfahren-elindulni")).toBeDefined();
});

const speechA1 = { id: "speech-a1", name: "Speech A1", languageLevel: "A1", cardTypes: "SPEECH" };

/**
 * Adds a sentence card to Speech A1, by default ready, new and due now, with
 * its one sentence in the stored shape, chosen unless `chosen` is false.
 */
async function createSentenceCard({
  german,
  hungarian,
  english,
  swissGerman,
  chosen = true,
  speakerGender,
  pictures = [],
  ...card
}: Translations & {
  id: string;
  german: string;
  chosen?: boolean;
  speakerGender?: "MALE" | "FEMALE";
  pictures?: { id: string; favourite: boolean }[];
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "speech-a1",
    readiness: "READY",
    type: "SPEECH",
    data: {
      examples: [
        {
          de: german,
          translation: storedTranslation({ hungarian, english, swissGerman }),
          isSelected: chosen,
          speakerGender,
          images: pictures.map(({ id, favourite }) => ({ id, isFavorite: favourite })),
        },
      ],
    },
    ...card,
  });
}

const greenPictureId = "3d4e5f60-7182-4a93-8b4c-5d6e7f809102";

test("shows a sentence card's sentence, translations and picture", async ({ page }) => {
  await createSource(speechA1);
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createSentenceCard({
    id: "a1b2c3d4",
    sourcePageNumber: 10,
    german: "Guten Morgen, wie geht es Ihnen?",
    hungarian: "Jó reggelt, hogy van?",
    english: "Good morning, how are you?",
    pictures: [{ id: yellowPictureId, favourite: true }],
  });

  await openCard(page, "speech-a1", "a1b2c3d4");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Sentence");
  await expect(field(page, "German sentence")).toHaveValue("Guten Morgen, wie geht es Ihnen?");
  await expect(field(page, "Hungarian translation")).toHaveValue("Jó reggelt, hogy van?");
  await expect(field(page, "English translation")).toHaveValue("Good morning, how are you?");
  expect(await pictureColor(picture(page, "Guten Morgen, wie geht es Ihnen?"))).toBe(yellowPicture.color);
});

test("a sentence without an English translation shows an empty field", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({ id: "ich-gehe", german: "Ich gehe nach Hause.", hungarian: "Hazamegyek." });

  await openCard(page, "speech-a1", "ich-gehe");

  await expect(field(page, "German sentence")).toHaveValue("Ich gehe nach Hause.");
  await expect(field(page, "English translation")).toHaveValue("");
  await expect(pictures(page)).toHaveCount(0);
});

test("shows every picture of the sentence, favourite or not", async ({ page }) => {
  await createSource(speechA1);
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createSentenceCard({
    id: "wetter-heute",
    german: "Das Wetter ist heute sehr schön.",
    pictures: [
      { id: greenPictureId, favourite: true },
      { id: yellowPictureId, favourite: false },
    ],
  });

  await openCard(page, "speech-a1", "wetter-heute");

  const shown = picture(page, "Das Wetter ist heute sehr schön.");
  await expect(shown).toHaveCount(2);
  await expect(pictures(page)).toHaveCount(2);
  const colors = [await pictureColor(shown.nth(0)), await pictureColor(shown.nth(1))];
  expect(colors.sort()).toEqual([greenPicture.color, yellowPicture.color].sort());
});

/** A sentence card's content as stored. */
type StoredSentenceCard = {
  examples: {
    de: string;
    translation: { hu?: string; en?: string; ch?: string };
    isSelected?: boolean;
    speakerGender?: string;
    images?: { id: string; isFavorite?: boolean }[];
  }[];
};

/** The sentence card's content as stored. */
async function storedSentenceCard(id: string): Promise<StoredSentenceCard> {
  return (await getCard(id))?.data as StoredSentenceCard;
}

/** Adds Speech A1 holding e5f6g7h8 from page 11, "Ich fahre mit dem Bus." with its translations. */
async function createBusSentence(card: Partial<Parameters<typeof createSentenceCard>[0]> = {}): Promise<void> {
  await createSource(speechA1);
  await createSentenceCard({
    id: "e5f6g7h8",
    sourcePageNumber: 11,
    german: "Ich fahre mit dem Bus.",
    hungarian: "Busszal megyek.",
    ...card,
  });
}

test("saves a sentence card's changed translations and keeps its picture", async ({ page }) => {
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createBusSentence({ english: "I take the bus.", pictures: [{ id: yellowPictureId, favourite: true }] });
  await openCard(page, "speech-a1", "e5f6g7h8");

  await field(page, "Hungarian translation").fill("Busszal utazom.");
  await field(page, "English translation").fill("I ride the bus.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const { examples } = await storedSentenceCard("e5f6g7h8");
  expect(examples).toHaveLength(1);
  expect(examples[0].de).toBe("Ich fahre mit dem Bus.");
  expect(examples[0].translation).toEqual({ hu: "Busszal utazom.", en: "I ride the bus." });
  expect(examples[0].images).toEqual([{ id: yellowPictureId, isFavorite: true }]);
});

test("saves a sentence card's changed favourite marks", async ({ page }) => {
  await createSource(speechA1);
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
  await createSentenceCard({
    id: "wetter-heute",
    german: "Das Wetter ist heute sehr schön.",
    pictures: [
      { id: greenPictureId, favourite: true },
      { id: yellowPictureId, favourite: false },
    ],
  });
  await openCard(page, "speech-a1", "wetter-heute");

  await favouriteButtons(page).nth(0).click();
  await favouriteButtons(page).nth(1).click();
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const [sentence] = (await storedSentenceCard("wetter-heute")).examples;
  expect(sentence.images).toEqual([
    { id: greenPictureId, isFavorite: false },
    { id: yellowPictureId, isFavorite: true },
  ]);
});

test("saving makes the sentence the one studied", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({ id: "saetze-abend", german: "Guten Abend!", hungarian: "Jó estét!", chosen: false });
  await openCard(page, "speech-a1", "saetze-abend");
  await expect(field(page, "German sentence")).toHaveValue("Guten Abend!");

  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();

  await startStudying(page, "speech-a1");

  await expect(flashcard(page)).toHaveText("Jó estét!");
});

test("saving a sentence card removes its Swiss German translation", async ({ page }) => {
  await createSource(speechA1);
  await createSentenceCard({
    id: "saetze-abend",
    german: "Guten Abend!",
    hungarian: "Jó estét!",
    swissGerman: "Guete Abig!",
  });
  await openCard(page, "speech-a1", "saetze-abend");
  await expect(field(page, "German sentence")).toHaveValue("Guten Abend!");

  const values = await page
    .getByRole("main")
    .getByRole("textbox")
    .evaluateAll((fields) => fields.map((field) => (field as HTMLTextAreaElement).value));
  expect(values).not.toContain("Guete Abig!");

  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const [sentence] = (await storedSentenceCard("saetze-abend")).examples;
  expect(sentence.de).toBe("Guten Abend!");
  expect(sentence.translation).toEqual({ hu: "Jó estét!" });
});

test("changing the German sentence drops its speaker gender", async ({ page }) => {
  await createBusSentence({ speakerGender: "FEMALE" });
  await openCard(page, "speech-a1", "e5f6g7h8");

  await field(page, "German sentence").fill("Ich fahre mit der Bahn.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const [sentence] = (await storedSentenceCard("e5f6g7h8")).examples;
  expect(sentence.de).toBe("Ich fahre mit der Bahn.");
  expect(sentence.translation).toEqual({ hu: "Busszal megyek." });
  expect(sentence).not.toHaveProperty("speakerGender");
});

test("an unchanged German sentence keeps its speaker gender", async ({ page }) => {
  await createBusSentence({ speakerGender: "FEMALE" });
  await openCard(page, "speech-a1", "e5f6g7h8");

  await field(page, "Hungarian translation").fill("Busszal utazom.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const [sentence] = (await storedSentenceCard("e5f6g7h8")).examples;
  expect(sentence.translation.hu).toBe("Busszal utazom.");
  expect(sentence.speakerGender).toBe("FEMALE");
});

test("emptying the German sentence saves the last version that had one", async ({ page }) => {
  await createBusSentence();
  await openCard(page, "speech-a1", "e5f6g7h8");

  await field(page, "German sentence").fill("");
  await field(page, "Hungarian translation").fill("Busszal utazom.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const [sentence] = (await storedSentenceCard("e5f6g7h8")).examples;
  expect(sentence.de).toBe("Ich fahre mit dem Bus.");
  expect(sentence.translation.hu).toBe("Busszal megyek.");
});

const preview = (page: Page, name: string) => page.getByRole("region", { name, exact: true });

test("a simple card without category and topic shows empty fields", async ({ page }) => {
  await createPodCard();

  await openCard(page, "ckad-prep", "ckad-pod");

  await expect(field(page, "Front text")).toHaveValue("What is a Pod?");
  await expect(field(page, "Category")).toHaveValue("");
  await expect(field(page, "Topic")).toHaveValue("");
});

test("the back preview follows the typed Markdown before saving", async ({ page }) => {
  await createPodCard();
  await openCard(page, "ckad-prep", "ckad-pod");
  await expect(preview(page, "Back preview")).toHaveText("The smallest deployable unit.");

  await field(page, "Back text").fill("A Pod:\n\n- holds containers\n- shares network");

  const back = preview(page, "Back preview");
  await expect(back.getByText("A Pod:", { exact: true })).toBeVisible();
  await expect(back.getByRole("list").getByRole("listitem")).toHaveText(["holds containers", "shares network"]);
  expect((await getCard("ckad-pod"))?.data).toMatchObject({ backText: "The smallest deployable unit." });
});

test("the front preview shows bold text", async ({ page }) => {
  await createPodCard();
  await openCard(page, "ckad-prep", "ckad-pod");
  await expect(preview(page, "Front preview")).toHaveText("What is a Pod?");

  await field(page, "Front text").fill("What is a **Service**?");

  const front = preview(page, "Front preview");
  await expect(front.getByText("What is a Service?", { exact: true })).toBeVisible();
  await expect(front.getByRole("strong")).toHaveText("Service");
});

/** A simple card's content as stored. */
type StoredSimpleCard = { frontText: string; backText: string; topic?: string; category?: string };

/** The simple card's content as stored. */
async function storedSimpleCard(id: string): Promise<StoredSimpleCard> {
  return (await getCard(id))?.data as StoredSimpleCard;
}

test("edits a simple card's back, topic and category and clears them", async ({ page }) => {
  await createSource({ id: "ckad-edit", name: "CKAD Edit", languageLevel: "A1" });
  await createSimpleCard({
    id: "ckad-pods-edit",
    sourceId: "ckad-edit",
    sourcePageNumber: 1,
    frontText: "What is a **Pod**?",
    backText: "The smallest deployable unit.",
    topic: "Pods",
    category: "Workloads",
  });
  await openCard(page, "ckad-edit", "ckad-pods-edit");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Simple");
  await expect(field(page, "Front text")).toHaveValue("What is a **Pod**?");
  await expect(field(page, "Back text")).toHaveValue("The smallest deployable unit.");
  await expect(field(page, "Topic")).toHaveValue("Pods");
  await expect(field(page, "Category")).toHaveValue("Workloads");
  await expect(preview(page, "Front preview")).toHaveText("What is a Pod?");

  await field(page, "Back text").fill("A Pod is the smallest deployable unit in Kubernetes.");
  await field(page, "Topic").fill("Core Concepts");
  await field(page, "Category").fill("Kubernetes Basics");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect(await storedSimpleCard("ckad-pods-edit")).toEqual({
    frontText: "What is a **Pod**?",
    backText: "A Pod is the smallest deployable unit in Kubernetes.",
    topic: "Core Concepts",
    category: "Kubernetes Basics",
  });

  await field(page, "Topic").fill("");
  await field(page, "Category").fill("");
  await updateButton(page).click();

  await expect
    .poll(() => storedSimpleCard("ckad-pods-edit"))
    .toEqual({
      frontText: "What is a **Pod**?",
      backText: "A Pod is the smallest deployable unit in Kubernetes.",
    });
});

test("saves topic and category without surrounding spaces", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    topic: "Pods",
    category: "Workloads",
  });
  await openCard(page, "ckad-prep", "ckad-pod");

  await field(page, "Topic").fill("  Core Concepts  ");
  await field(page, "Category").fill("   ");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const card = await storedSimpleCard("ckad-pod");
  expect(card.topic).toBe("Core Concepts");
  expect(card).not.toHaveProperty("category");
});

test("emptying the back saves the last version that had both", async ({ page }) => {
  await createSource(ckadPrep);
  await createSimpleCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    topic: "Pods",
  });
  await openCard(page, "ckad-prep", "ckad-pod");

  await field(page, "Back text").fill("");
  await field(page, "Topic").fill("Workloads");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const card = await storedSimpleCard("ckad-pod");
  expect(card.backText).toBe("The smallest deployable unit.");
  expect(card.topic).toBe("Pods");
});

test("saving a simple card keeps the learning progress", async ({ page }) => {
  const due = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
  await createSource(ckadPrep);
  await createSimpleCard({
    id: "ckad-pod",
    frontText: "What is a Pod?",
    backText: "The smallest deployable unit.",
    state: "REVIEW",
    reps: 3,
    due,
    lastReview: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
    stability: 9,
    difficulty: 5,
  });
  const before = await getCard("ckad-pod");
  await openCard(page, "ckad-prep", "ckad-pod");

  await field(page, "Back text").fill("The smallest unit you can deploy.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const after = await getCard("ckad-pod");
  expect((after?.data as StoredSimpleCard).backText).toBe("The smallest unit you can deploy.");
  expect(after).toEqual({ ...before, data: after?.data });
  expect(after?.readiness).toBe("READY");
  expect(after?.state).toBe("REVIEW");
  expect(after?.reps).toBe(3);
  expect(after?.due).toEqual(before?.due);
});

test("Update again without a change saves nothing", async ({ page }) => {
  await createPodCard();
  const saves: string[] = [];
  page.on("request", (request) => {
    if (request.method() === "PUT" && new URL(request.url()).pathname === "/api/card") saves.push(request.url());
  });
  await openCard(page, "ckad-prep", "ckad-pod");
  await field(page, "Back text").fill("The smallest unit you can deploy.");
  await updateButton(page).click();
  await expect(updated(page)).toBeVisible();
  await notifications(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(updated(page)).toHaveCount(0);

  await updateButton(page).click();

  await field(page, "Back text").fill("The smallest deployable unit.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  await expect.poll(async () => (await storedSimpleCard("ckad-pod")).backText).toBe("The smallest deployable unit.");
  expect(saves).toHaveLength(2);
  await expect(updated(page)).toHaveCount(1);
});

test("a changed favourite mark can be saved again", async ({ page }) => {
  await createSource(goetheA1);
  await createExampleImage({ id: bluePictureId, png: bluePicture.png });
  await createVocabularyCard({
    id: "abfahren-elindulni",
    word: "abfahren",
    examples: [{ german: "Wann fährt der Zug ab?", chosen: true, pictureIds: [bluePictureId] }],
  });
  await openCard(page, "goethe-a1", "abfahren-elindulni");
  await updateButton(page).click();
  await expect(updated(page)).toBeVisible();
  await notifications(page).getByRole("button", { name: "Dismiss" }).click();
  await expect(updated(page)).toHaveCount(0);

  await favouriteButtons(page).click();
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect((await storedData("abfahren-elindulni")).examples[0].images).toEqual([
    { id: bluePictureId, isFavorite: true },
  ]);
});

const grammarA1 = { id: "grammar-a1", name: "Grammar A1", languageLevel: "A1", cardTypes: "GRAMMAR" };

/**
 * Adds a grammar card to Grammar A1, by default ready, new and due now, with
 * its one sentence in the stored shape, chosen unless `chosen` is false.
 */
async function createGrammarCard({
  german,
  hungarian,
  chosen = true,
  hint,
  grammarTopic,
  speakerGender,
  ...card
}: {
  id: string;
  german: string;
  hungarian?: string;
  chosen?: boolean;
  hint?: string;
  grammarTopic?: string;
  speakerGender?: "MALE" | "FEMALE";
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "grammar-a1",
    readiness: "READY",
    type: "GRAMMAR",
    data: {
      examples: [{ de: german, translation: { hu: hungarian }, isSelected: chosen, speakerGender }],
      grammarTopic,
      hint,
    },
    ...card,
  });
}

/** A grammar card's content as stored. */
type StoredGrammarCard = {
  examples: { de: string; translation: { hu?: string }; isSelected?: boolean; speakerGender?: string }[];
  grammarTopic?: string;
  hint?: string;
};

/** The grammar card's content as stored. */
async function storedGrammarCard(id: string): Promise<StoredGrammarCard> {
  return (await getCard(id))?.data as StoredGrammarCard;
}

/** The sentence as the grammar card's preview shows it. */
const grammarPreview = (page: Page) =>
  page.getByRole("region", { name: "Preview (with gaps)", exact: true }).getByRole("paragraph");

/** Adds Grammar A1 holding grammar-edit-card from page 1, "Der Hund [läuft] schnell." */
async function createRunningDog(): Promise<void> {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-edit-card",
    sourcePageNumber: 1,
    german: "Der Hund [läuft] schnell.",
    hungarian: "A kutya gyorsan fut.",
  });
}

test("shows a grammar card's sentence with its gaps, translation and preview", async ({ page }) => {
  await createRunningDog();

  await openCard(page, "grammar-a1", "grammar-edit-card");

  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Grammar");
  await expect(field(page, "German sentence")).toHaveValue("Der Hund [läuft] schnell.");
  await expect(field(page, "Hungarian translation")).toHaveValue("A kutya gyorsan fut.");
  await expect(grammarPreview(page)).toHaveText("Der Hund _____ schnell.");
});

/** Adds Grammar A1 holding grammar-hint-edit-card from page 7, "Heute [bin] ich müde." with the hint "sein". */
async function createTiredToday(card: Partial<Parameters<typeof createGrammarCard>[0]> = {}): Promise<void> {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-hint-edit-card",
    sourcePageNumber: 7,
    hint: "sein",
    german: "Heute [bin] ich müde.",
    hungarian: "Ma fáradt vagyok.",
    ...card,
  });
}

test("shows a grammar card's hint", async ({ page }) => {
  await createTiredToday();

  await openCard(page, "grammar-a1", "grammar-hint-edit-card");

  await expect(field(page, "Hint in German")).toHaveValue("sein");
});

/** Adds Grammar A1 holding grammar-no-hint-edit-card from page 8, "Der Hund läuft durch den [Park]." without a hint. */
async function createDogInThePark(): Promise<void> {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-no-hint-edit-card",
    sourcePageNumber: 8,
    german: "Der Hund läuft durch den [Park].",
    hungarian: "A kutya átfut a parkon.",
  });
}

test("a grammar card without a hint shows an empty hint field", async ({ page }) => {
  await createDogInThePark();

  await openCard(page, "grammar-a1", "grammar-no-hint-edit-card");

  await expect(field(page, "German sentence")).toHaveValue("Der Hund läuft durch den [Park].");
  await expect(field(page, "Hint in German")).toHaveValue("");
});

test("the grammar preview follows the typed sentence before saving", async ({ page }) => {
  await createRunningDog();
  await openCard(page, "grammar-a1", "grammar-edit-card");
  await expect(grammarPreview(page)).toHaveText("Der Hund _____ schnell.");

  await field(page, "German sentence").fill("Der [Hund] läuft [sehr schnell].");

  await expect(grammarPreview(page)).toHaveText("Der ____ läuft ____________.");
  expect((await storedGrammarCard("grammar-edit-card")).examples[0].de).toBe("Der Hund [läuft] schnell.");
});

const gapsSection = (page: Page) => page.getByRole("region", { name: "Gaps", exact: true });
/** Every gap listed, in order. */
const gapItems = (page: Page) => gapsSection(page).getByRole("listitem", { name: /^Gap: / });
/** The listed gap of `words`. */
const gapItem = (page: Page, words: string) => page.getByRole("listitem", { name: `Gap: ${words}`, exact: true });
const noGapsText = (page: Page) =>
  page.getByText('Select text in the sentence above and click "Add Gap from Selection" to create gaps.', {
    exact: true,
  });

/** Checks that the gaps list shows exactly the gaps of `words`, in order, each with its words. */
async function expectGaps(page: Page, words: string[]): Promise<void> {
  await expect(gapItems(page)).toHaveCount(words.length);
  for (const [index, gapWords] of words.entries()) {
    await expect(gapItems(page).nth(index)).toHaveAccessibleName(`Gap: ${gapWords}`);
    await expect(gapItems(page).nth(index)).toContainText(gapWords);
  }
}

test("removes a gap, keeping its words, before saving", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-remove-gap-card",
    sourcePageNumber: 3,
    german: "Wir [gehen] ins Kino.",
    hungarian: "Moziba megyünk.",
  });

  await openCard(page, "grammar-a1", "grammar-remove-gap-card");

  await expect(grammarPreview(page)).toHaveText("Wir _____ ins Kino.");
  await expectGaps(page, ["gehen"]);
  await expect(noGapsText(page)).toBeHidden();

  await gapItem(page, "gehen").getByRole("button", { name: "Remove gap", exact: true }).click();

  await expect(grammarPreview(page)).toHaveText("Wir gehen ins Kino.");
  await expect(field(page, "German sentence")).toHaveValue("Wir gehen ins Kino.");
  await expect(noGapsText(page)).toBeVisible();
  await expectGaps(page, []);
  expect((await storedGrammarCard("grammar-remove-gap-card")).examples[0].de).toBe("Wir [gehen] ins Kino.");
});

test("removing one of several gaps keeps the others", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({ id: "perfekt-zwei", german: "Ich [habe] gestern Pizza [gegessen]." });
  await openCard(page, "grammar-a1", "perfekt-zwei");

  await expectGaps(page, ["habe", "gegessen"]);

  await gapItem(page, "gegessen").getByRole("button", { name: "Remove gap", exact: true }).click();

  await expect(field(page, "German sentence")).toHaveValue("Ich [habe] gestern Pizza gegessen.");
  await expectGaps(page, ["habe"]);
});

test("the gaps list follows the typed sentence", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({ id: "ohne-luecke", german: "Ich wohne in Berlin." });
  await openCard(page, "grammar-a1", "ohne-luecke");

  await expect(noGapsText(page)).toBeVisible();
  await expectGaps(page, []);

  await field(page, "German sentence").fill("Ich [wohne] in [Berlin].");

  await expectGaps(page, ["wohne", "Berlin"]);
  await expect(noGapsText(page)).toBeHidden();
});

test("empty brackets are shown as written and are no gap", async ({ page }) => {
  await createRunningDog();
  await openCard(page, "grammar-a1", "grammar-edit-card");
  await expectGaps(page, ["läuft"]);

  await field(page, "German sentence").fill("Der Hund [] schnell.");

  await expect(grammarPreview(page)).toHaveText("Der Hund [] schnell.");
  await expect(noGapsText(page)).toBeVisible();
  await expectGaps(page, []);
});

const addGapButton = (page: Page) => page.getByRole("button", { name: "Add Gap from Selection", exact: true });

/** The offset in `field`'s value of the first `words`, searching from the end of `after` when given. */
async function offsetOf(field: Locator, words: string, after?: string): Promise<number> {
  const value = await field.inputValue();
  const from = after === undefined ? 0 : value.indexOf(after) + after.length;
  const offset = value.indexOf(words, from);
  expect(offset, `"${words}" in "${value}"`).toBeGreaterThanOrEqual(0);
  return offset;
}

/** Selects in `field` the first `words` (following `after`, when given), as a learner would with the mouse. */
async function selectText(field: Locator, words: string, { after }: { after?: string } = {}): Promise<void> {
  const start = await offsetOf(field, words, after);
  await field.evaluate(
    (input: HTMLTextAreaElement, [start, end]) => {
      input.focus();
      input.setSelectionRange(start, end);
    },
    [start, start + words.length],
  );
}

/** Places the cursor in `field` right after the first `words`, selecting nothing. */
async function placeCursorAfter(field: Locator, words: string): Promise<void> {
  const end = (await offsetOf(field, words)) + words.length;
  await field.evaluate((input: HTMLTextAreaElement, end) => {
    input.focus();
    input.setSelectionRange(end, end);
  }, end);
}

/** Adds Grammar A1 holding grammar-add-gap-card from page 2, "Sie trinkt Kaffee." */
async function createCoffeeDrinker(): Promise<void> {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-add-gap-card",
    sourcePageNumber: 2,
    german: "Sie trinkt Kaffee.",
    hungarian: "Ő kávét iszik.",
  });
}

test("adds a gap from the selected words", async ({ page }) => {
  await createCoffeeDrinker();

  await openCard(page, "grammar-a1", "grammar-add-gap-card");
  await selectText(field(page, "German sentence"), "trinkt");
  await addGapButton(page).click();

  await expect(grammarPreview(page)).toHaveText("Sie ______ Kaffee.");
  await expect(field(page, "German sentence")).toHaveValue("Sie [trinkt] Kaffee.");
  await expectGaps(page, ["trinkt"]);
  expect((await storedGrammarCard("grammar-add-gap-card")).examples[0].de).toBe("Sie trinkt Kaffee.");
});

test("adding a gap without a selection does nothing", async ({ page }) => {
  await createCoffeeDrinker();
  await openCard(page, "grammar-a1", "grammar-add-gap-card");

  await placeCursorAfter(field(page, "German sentence"), "Sie");
  await addGapButton(page).click();

  await expect(field(page, "German sentence")).toHaveValue("Sie trinkt Kaffee.");
  await expect(grammarPreview(page)).toHaveText("Sie trinkt Kaffee.");
});

test("a selection of only spaces or with a bracket is not turned into a gap", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-remove-gap-card",
    sourcePageNumber: 3,
    german: "Wir [gehen] ins Kino.",
    hungarian: "Moziba megyünk.",
  });
  await openCard(page, "grammar-a1", "grammar-remove-gap-card");

  await selectText(field(page, "German sentence"), " ", { after: "ins" });
  await addGapButton(page).click();

  await expect(field(page, "German sentence")).toHaveValue("Wir [gehen] ins Kino.");

  await selectText(field(page, "German sentence"), "[gehen] ins");
  await addGapButton(page).click();

  await expect(field(page, "German sentence")).toHaveValue("Wir [gehen] ins Kino.");
  await expectGaps(page, ["gehen"]);
});

test("saves a grammar card's new gap and translation", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-save-card",
    sourcePageNumber: 4,
    german: "Das Kind spielt im Garten.",
    hungarian: "A gyerek a kertben játszik.",
  });
  await openCard(page, "grammar-a1", "grammar-save-card");

  await selectText(field(page, "German sentence"), "spielt");
  await addGapButton(page).click();
  await field(page, "Hungarian translation").fill("A gyerek éppen a kertben játszik.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const { examples } = await storedGrammarCard("grammar-save-card");
  expect(examples).toHaveLength(1);
  expect(examples[0].de).toBe("Das Kind [spielt] im Garten.");
  expect(examples[0].translation).toEqual({ hu: "A gyerek éppen a kertben játszik." });
});

test("saves a grammar card's edited hint", async ({ page }) => {
  await createTiredToday();
  await openCard(page, "grammar-a1", "grammar-hint-edit-card");

  await field(page, "Hint in German").fill("sein / der");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect((await storedGrammarCard("grammar-hint-edit-card")).hint).toBe("sein / der");
});

test("adds a hint to a grammar card without one", async ({ page }) => {
  await createDogInThePark();
  await openCard(page, "grammar-a1", "grammar-no-hint-edit-card");
  await expect(field(page, "Hint in German")).toHaveValue("");

  await field(page, "Hint in German").fill("der Park");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect((await storedGrammarCard("grammar-no-hint-edit-card")).hint).toBe("der Park");
});

test("saves the hint trimmed and removes an empty one", async ({ page }) => {
  await createTiredToday();
  await openCard(page, "grammar-a1", "grammar-hint-edit-card");

  await field(page, "Hint in German").fill("  sein / haben  ");
  await updateButton(page).click();

  await expect.poll(async () => (await storedGrammarCard("grammar-hint-edit-card")).hint).toBe("sein / haben");

  await field(page, "Hint in German").fill("   ");
  await updateButton(page).click();

  await expect.poll(async () => "hint" in (await storedGrammarCard("grammar-hint-edit-card"))).toBe(false);

  await startStudying(page, "grammar-a1");

  await expect(flashcard(page).getByRole("paragraph")).toContainText("Heute");
  await expect(flashcard(page).getByRole("group", { name: "Hint", exact: true })).toHaveCount(0);
});

test("saving a grammar card keeps its topic and learning progress", async ({ page }) => {
  const due = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  await createSource(grammarA1);
  await createGrammarCard({
    id: "grammar-topic-card",
    german: "Ich [gehe] nach Hause.",
    hungarian: "Hazamegyek.",
    grammarTopic: "Präsens",
    state: "REVIEW",
    reps: 4,
    due,
    lastReview: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
    stability: 8,
    difficulty: 5,
  });
  const before = await getCard("grammar-topic-card");
  await openCard(page, "grammar-a1", "grammar-topic-card");

  await field(page, "Hungarian translation").fill("Megyek haza.");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const after = await getCard("grammar-topic-card");
  const data = after?.data as StoredGrammarCard;
  expect(data.examples.map(({ de, translation }) => ({ de, translation }))).toEqual([
    { de: "Ich [gehe] nach Hause.", translation: { hu: "Megyek haza." } },
  ]);
  expect(data.grammarTopic).toBe("Präsens");
  expect(after).toEqual({ ...before, data: after?.data });
  expect(after?.readiness).toBe("READY");
  expect(after?.state).toBe("REVIEW");
  expect(after?.reps).toBe(4);
  expect(after?.due).toEqual(before?.due);
});

test("saving makes the grammar sentence the one studied", async ({ page }) => {
  await createSource(grammarA1);
  await createGrammarCard({
    id: "json-grammar",
    german: "Wir [lernen] Deutsch.",
    hungarian: "Németül tanulunk.",
    chosen: false,
  });
  await openCard(page, "grammar-a1", "json-grammar");
  await expect(field(page, "German sentence")).toHaveValue("Wir [lernen] Deutsch.");

  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();

  await startStudying(page, "grammar-a1");

  await expect(
    flashcard(page).getByRole("group", { name: "Hungarian translation", exact: true }).getByRole("definition"),
  ).toHaveText("Németül tanulunk.");
  await expect(flashcard(page).getByRole("paragraph")).toMatchAriaSnapshot(`
    - paragraph:
      - text: Wir
      - img "Gap"
      - text: Deutsch.
  `);
  await expect(flashcard(page).getByRole("img", { name: "Gap", exact: true })).toHaveCount(1);
});

test("emptying a grammar card's German sentence saves the last version that had one", async ({ page }) => {
  await createTiredToday();
  await openCard(page, "grammar-a1", "grammar-hint-edit-card");

  await field(page, "German sentence").fill("");
  await field(page, "Hint in German").fill("haben");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  const { examples, hint } = await storedGrammarCard("grammar-hint-edit-card");
  expect(examples.map(({ de, translation }) => ({ de, translation }))).toEqual([
    { de: "Heute [bin] ich müde.", translation: { hu: "Ma fáradt vagyok." } },
  ]);
  expect(hint).toBe("sein");
});

test("leaving a grammar card without Update discards the new gap", async ({ page }) => {
  await createCoffeeDrinker();
  await page.goto("/sources/grammar-a1/cards");
  const row = page
    .getByRole("table", { name: "Cards", exact: true })
    .getByRole("row")
    .filter({ hasText: "grammar-add-gap-card" });
  await row.getByRole("cell", { name: "READY", exact: true }).click();
  await selectText(field(page, "German sentence"), "Kaffee");
  await addGapButton(page).click();
  await expect(field(page, "German sentence")).toHaveValue("Sie trinkt [Kaffee].");

  await page.goBack();
  await row.getByRole("cell", { name: "READY", exact: true }).click();

  await expect(field(page, "German sentence")).toHaveValue("Sie trinkt Kaffee.");
  expect((await storedGrammarCard("grammar-add-gap-card")).examples[0].de).toBe("Sie trinkt Kaffee.");
});

test("a grammar sentence keeps its speaker until a gap is added", async ({ page }) => {
  await createTiredToday({ speakerGender: "MALE" });
  await openCard(page, "grammar-a1", "grammar-hint-edit-card");

  await field(page, "Hint in German").fill("sein / der");
  await updateButton(page).click();

  await expect(updated(page)).toBeVisible();
  expect((await storedGrammarCard("grammar-hint-edit-card")).examples[0].speakerGender).toBe("MALE");

  await selectText(field(page, "German sentence"), "müde");
  await addGapButton(page).click();
  await updateButton(page).click();

  await expect.poll(async () => (await storedGrammarCard("grammar-hint-edit-card")).examples[0].de).toBe(
    "Heute [bin] ich [müde].",
  );
  expect((await storedGrammarCard("grammar-hint-edit-card")).examples[0]).not.toHaveProperty("speakerGender");
});

const removeFlagButton = (page: Page) => page.getByRole("button", { name: "Remove flag", exact: true });
const flagRemoved = (page: Page) => notifications(page).getByText("Flag removed successfully", { exact: true });

/**
 * Adds Goethe A1 holding the flagged vocabulary card `id` from page 9, a verb
 * with its three forms, its translations and its one chosen example.
 */
async function createFlaggedVerb({
  id,
  word,
  forms,
  hungarian,
  english,
  swissGerman,
  example,
  ...card
}: Required<Translations> & {
  id: string;
  word: string;
  forms: string[];
  example: string;
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createSource(goetheA1);
  await createVocabularyCard({
    id,
    sourcePageNumber: 9,
    word,
    wordType: "VERB",
    forms,
    hungarian,
    english,
    swissGerman,
    examples: [{ german: example, chosen: true }],
    flagged: true,
    ...card,
  });
}

/** Adds Goethe A1 holding flagged-card-unflag, the flagged verb "laufen". */
async function createFlaggedLaufen(card: Partial<Parameters<typeof createCard>[0]> = {}): Promise<void> {
  await createFlaggedVerb({
    id: "flagged-card-unflag",
    word: "laufen",
    forms: ["läuft", "lief", "gelaufen"],
    hungarian: "futni",
    english: "to run",
    swissGerman: "laufe",
    example: "Er läuft schnell.",
    ...card,
  });
}

test("a flagged card offers Remove flag", async ({ page }) => {
  await createFlaggedVerb({
    id: "flagged-card-visible",
    word: "sehen",
    forms: ["sieht", "sah", "gesehen"],
    hungarian: "látni",
    english: "to see",
    swissGerman: "gseh",
    example: "Ich sehe den Hund.",
  });

  await openCard(page, "goethe-a1", "flagged-card-visible");

  await expect(removeFlagButton(page)).toBeVisible();
  // Between "Delete card" and "Update", on the heading's line.
  const heading = (await page.getByRole("heading", { level: 1 }).boundingBox())!;
  const [deleteBox, removeFlagBox, updateBox] = await Promise.all(
    [deleteButton(page), removeFlagButton(page), updateButton(page)].map(async (button) => (await button.boundingBox())!),
  );
  for (const box of [deleteBox, removeFlagBox, updateBox]) {
    const middle = box.y + box.height / 2;
    expect(middle).toBeGreaterThanOrEqual(heading.y);
    expect(middle).toBeLessThanOrEqual(heading.y + heading.height);
  }
  expect(deleteBox.x).toBeLessThan(removeFlagBox.x);
  expect(removeFlagBox.x).toBeLessThan(updateBox.x);
});

test("an unflagged card offers no Remove flag", async ({ page }) => {
  await createAbfahren({ pictures: false });

  await openCard(page, "goethe-a1", "abfahren-elindulni");

  await expect(deleteButton(page)).toBeVisible();
  await expect(updateButton(page)).toBeVisible();
  await expect(removeFlagButton(page)).toHaveCount(0);
});

test("Remove flag clears the card's flag", async ({ page }) => {
  await createFlaggedLaufen();
  await openCard(page, "goethe-a1", "flagged-card-unflag");

  await removeFlagButton(page).click();

  await expect(flagRemoved(page)).toBeVisible();
  await expect(removeFlagButton(page)).toHaveCount(0);
  expect(await getCard("flagged-card-unflag")).toMatchObject({ flagged: false });
});

test("Remove flag also saves the changes and keeps the progress", async ({ page }) => {
  const due = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000);
  await createFlaggedLaufen({ state: "REVIEW", reps: 4, due });
  const before = await getCard("flagged-card-unflag");
  await openCard(page, "goethe-a1", "flagged-card-unflag");

  await field(page, "Hungarian translation").fill("rohanni");
  await removeFlagButton(page).click();

  await expect(flagRemoved(page)).toBeVisible();
  const after = await getCard("flagged-card-unflag");
  expect(after?.flagged).toBe(false);
  expect((after?.data as StoredVocabulary).translation.hu).toBe("rohanni");
  expect(after?.state).toBe("REVIEW");
  expect(after?.reps).toBe(4);
  expect(after?.due).toEqual(before?.due);
});

test("a failed flag removal keeps the card flagged", async ({ page }) => {
  await createFlaggedLaufen();
  await page.route("**/api/card/flag?*", (route) =>
    route.fulfill({ status: 503, json: { error: "Service unavailable" } }),
  );
  await openCard(page, "goethe-a1", "flagged-card-unflag");

  await removeFlagButton(page).click();

  await expect(notifications(page).getByRole("listitem").filter({ hasText: "An error occurred." })).toHaveText(
    /^An error occurred\.\s*Service unavailable$/,
  );
  await expect(notifications(page).getByText("Failed to remove flag", { exact: true })).toBeVisible();
  await expect(flagRemoved(page)).toHaveCount(0);
  await expect(removeFlagButton(page)).toBeVisible();
  expect(await getCard("flagged-card-unflag")).toMatchObject({ flagged: true });
});
