import type { EditablePicture } from "./api"

/** The pictures with the mark of the picture `id` as a favourite turned over. */
export function toggleFavourite(
  pictures: EditablePicture[],
  id: string
): EditablePicture[] {
  return pictures.map((picture) =>
    picture.id === id
      ? { ...picture, isFavorite: !picture.isFavorite }
      : picture
  )
}
