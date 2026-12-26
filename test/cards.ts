// Arranges study cards in the shape the product stores them, and the pictures they show.
import { createCard, createExampleImage } from "./db.ts";
import { greenPicture, yellowPicture } from "./pictures.ts";

/** A picture of an example: the stored picture's identifier, and whether the learner marked it as a favourite. */
export type ExamplePicture = { id: string; favourite: boolean };

export const greenPictureId = "4f1c8e2a-6b3d-4a5e-9c7f-1d2e3f4a5b6c";
export const yellowPictureId = "8a9b0c1d-2e3f-4a5b-8c6d-7e8f9a0b1c2d";

/** Stores the green and the yellow picture. */
export async function createPictures(): Promise<void> {
  await createExampleImage({ id: greenPictureId, png: greenPicture.png });
  await createExampleImage({ id: yellowPictureId, png: yellowPicture.png });
}

/**
 * Adds a sentence card to Speech A1, by default ready, new and due now, with
 * its sentence in the stored shape, chosen unless `chosen` is false.
 */
export async function createSentenceCard({
  german,
  hungarian,
  english,
  chosen = true,
  pictures,
  ...card
}: {
  id: string;
  german: string;
  hungarian?: string;
  english?: string;
  chosen?: boolean;
  pictures?: ExamplePicture[];
} & Partial<Omit<Parameters<typeof createCard>[0], "data" | "type">>): Promise<void> {
  await createCard({
    sourceId: "speech-a1",
    readiness: "READY",
    type: "SPEECH",
    data: {
      examples: [
        {
          de: german,
          translation: { hu: hungarian, en: english },
          isSelected: chosen,
          images: pictures?.map(({ id, favourite }) => ({ id, isFavorite: favourite })),
        },
      ],
    },
    ...card,
  });
}
