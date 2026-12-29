import type { EditablePicture } from "./api"

/** Whether one of the pictures is marked as a favourite. */
export function hasFavourite(pictures: EditablePicture[]): boolean {
  return pictures.some(({ isFavorite }) => isFavorite)
}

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

/**
 * The pictures with `picture` before the first of those identified by `before`
 * that is there, else at the end: the same ones when it is already there.
 */
export function addPicture<P extends { id: string }>(
  pictures: P[],
  picture: P,
  before: string[]
): P[] {
  if (pictures.some(({ id }) => id === picture.id)) return pictures
  const next = pictures.findIndex(({ id }) => before.includes(id))
  return pictures.toSpliced(next < 0 ? pictures.length : next, 0, picture)
}
