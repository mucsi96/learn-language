import type { Page } from "@playwright/test";
import { pictureColor } from "../app.ts";
import { createCard, createExampleImage, createSource } from "../db.ts";
import { expect, test } from "../fixtures.ts";
import { redPicture, yellowPicture } from "../pictures.ts";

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
