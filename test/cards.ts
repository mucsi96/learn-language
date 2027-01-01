// Arranges study cards in the shape the product stores them, and the pictures they show, and finds what the dialog
// "Creating Cards" shows while drafts are completed.
import { expect, type Page } from "@playwright/test";
import { createCard, createExampleImage } from "./db.ts";
import { greenPicture, yellowPicture } from "./pictures.ts";

/**
 * A picture of an example: the stored picture's identifier, whether the learner
 * marked it as a favourite, and the name of the model that made it, if remembered.
 */
export type ExamplePicture = { id: string; favourite: boolean; model?: string };

/** Whether a man or a woman clearly says a sentence, as stored. */
type Speaker = "MALE" | "FEMALE";

export const greenPictureId = "4f1c8e2a-6b3d-4a5e-9c7f-1d2e3f4a5b6c";
export const yellowPictureId = "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d";

/** Stores the green and the yellow picture. */
export async function createPictures(): Promise<void> {
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
}

/**
 * Adds a sentence card to Speech A1, by default ready, new and due now, with
 * its sentence in the stored shape, chosen unless `chosen` is false, and
 * `furtherSentences` after it.
 */
export async function createSentenceCard({
  german,
  hungarian,
  english,
  chosen = true,
  speaker,
  pictures,
  furtherSentences = [],
  ...card
}: {
  id: string;
  /** Left out for a card without a German sentence. */
  german?: string;
  hungarian?: string;
  english?: string;
  chosen?: boolean;
  speaker?: Speaker;
  pictures?: ExamplePicture[];
  furtherSentences?: CardExample[];
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "speech-a1",
    readiness: "READY",
    type: "SPEECH",
    data: {
      examples: [{ german, hungarian, english, chosen, speaker, pictures }, ...furtherSentences].map(storedExample),
    },
    ...card,
  });
}

/** An example of a card: its German sentence with its translations, its speaker if noted, and its pictures. */
export type CardExample = {
  german: string;
  hungarian?: string;
  english?: string;
  swissGerman?: string;
  chosen?: boolean;
  speaker?: Speaker;
  pictures?: ExamplePicture[];
};

/** The example in the stored shape. */
const storedExample = ({
  german,
  hungarian,
  english,
  swissGerman,
  chosen,
  speaker,
  pictures,
}: Partial<CardExample>) => ({
  de: german,
  translation: { hu: hungarian, en: english, ch: swissGerman },
  isSelected: chosen,
  speakerGender: speaker,
  images: pictures?.map(({ id, favourite, model }) => ({ id, isFavorite: favourite, model })),
});

/** A word type as stored. */
type WordType = "VERB" | "ADJECTIVE" | "ADVERB" | "CONJUNCTION" | "NOUN";

/** A grammatical gender as stored. */
type Gender = "MASCULINE" | "FEMININE" | "NEUTER";

/**
 * Adds a vocabulary card to `sourceId` (Goethe A1 by default), by default ready,
 * new and due now, with its content in the stored shape.
 */
export async function createVocabularyCard({
  sourceId = "goethe-a1",
  word,
  hungarian,
  english,
  swissGerman,
  wordType,
  gender,
  forms,
  examples = [],
  ...card
}: {
  id: string;
  sourceId?: string;
  /** Left out for a card without a German word. */
  word?: string;
  hungarian?: string;
  english?: string;
  swissGerman?: string;
  wordType?: WordType;
  gender?: Gender;
  forms?: string[];
  examples?: CardExample[];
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
      translation: { hu: hungarian, en: english, ch: swissGerman },
      examples: examples.map(storedExample),
    },
    ...card,
  });
}

/**
 * Adds a grammar card to Grammar A1, by default ready, new and due now, with
 * its sentence in the stored shape, chosen unless `chosen` is false.
 */
export async function createGrammarCard({
  german,
  hungarian,
  english,
  chosen = true,
  speaker,
  pictures,
  grammarTopic,
  hint,
  ...card
}: {
  id: string;
  german: string;
  hungarian?: string;
  english?: string;
  chosen?: boolean;
  speaker?: Speaker;
  pictures?: ExamplePicture[];
  grammarTopic?: string;
  hint?: string;
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "grammar-a1",
    readiness: "READY",
    type: "GRAMMAR",
    data: {
      examples: [storedExample({ german, hungarian, english, chosen, speaker, pictures })],
      grammarTopic,
      hint,
    },
    ...card,
  });
}

export const progressDialog = (page: Page) => page.getByRole("dialog", { name: "Creating Cards", exact: true });

/** The mark of the card called `name` in the progress dialog. */
export const mark = (page: Page, name: string) => progressDialog(page).getByRole("button", { name, exact: true });

/** The failures the progress dialog lists. */
export const failures = (page: Page) => progressDialog(page).getByRole("log").getByRole("listitem");

/** Leads from the progress dialog to the cards waiting in review, once all cards are finished. */
export const reviewLink = (page: Page) =>
  progressDialog(page).getByRole("link", { name: "Review cards", exact: true });

/** Closes the progress dialog, which hides the page behind it, once all cards are finished. */
export async function closeProgress(page: Page): Promise<void> {
  await progressDialog(page).getByRole("button", { name: "Close", exact: true }).click();
  await expect(progressDialog(page)).toHaveCount(0);
}
