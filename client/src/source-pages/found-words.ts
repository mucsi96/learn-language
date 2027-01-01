import type { FoundWord, Piece, SourceCard } from "./api"
import { contains, type Area, type Point } from "./areas"

/** A found word with its card, if it has one. */
export type WordWithCard = FoundWord & { card: SourceCard | null }

/** Areas confirmed together, and the words found in them; `null` until these can be shown. */
export type ConfirmedAreas = { areas: Area[]; words: WordWithCard[] | null }

/** What assistive technology says about a found word without a card. */
export const noCard = "Card does not exist"
/** What assistive technology says about a found word with a card. */
export const existingCard = "Card exists"

/** How far a text reaches above its baseline, in font sizes. */
export const ascent = 0.95

/**
 * The found words that a piece of text stands for: those found in the areas it
 * belongs to that contain its text. Words that give the same card are listed
 * once. Hints printed after the word, such as the ending of its plural, don't
 * count.
 */
export function wordsFor(
  piece: Piece,
  confirmed: ConfirmedAreas[]
): WordWithCard[] {
  const printed = piece.text
    .split(/[,/(-]/, 1)[0]
    .trim()
    .toLowerCase()
  if (printed === "") return []
  const corner = upperLeftCorner(piece)
  const words = confirmed
    .filter(({ areas }) => areas.some((area) => contains(area, corner)))
    .flatMap(({ words }) => words ?? [])
    .filter(({ word }) => word.toLowerCase().includes(printed))
  return words.filter(
    (word, index) =>
      words.findIndex((other) => giveSameCard(other, word)) === index
  )
}

/** Without a translation only the words themselves can be compared. */
const giveSameCard = (one: FoundWord, other: FoundWord) =>
  one.translation?.cardId === other.translation?.cardId &&
  (one.translation !== null || one.word === other.word)

/** The corner above the start of the text, as seen by who reads it, so it turns with the text. */
function upperLeftCorner({ x, y, size, angle }: Piece): Point {
  const direction = (angle * Math.PI) / 180
  return {
    x: x + ascent * size * Math.sin(direction),
    y: y - ascent * size * Math.cos(direction),
  }
}
