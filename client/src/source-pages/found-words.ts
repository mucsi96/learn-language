import type { FoundWord, Piece } from "./api"
import { contains, type Area, type Point } from "./areas"

/** Areas confirmed together, and the words found in them; `null` until they are. */
export type ConfirmedAreas = { areas: Area[]; words: FoundWord[] | null }

/** What assistive technology says about a found word. */
export const noCard = "Card does not exist"

/** How far a text reaches above its baseline, in font sizes. */
export const ascent = 0.95

/**
 * The found words that a piece of text stands for, each once: those found in the
 * areas it belongs to that contain its text. Hints printed after the word, such
 * as the ending of its plural, don't count.
 */
export function wordsFor(piece: Piece, confirmed: ConfirmedAreas[]): string[] {
  const printed = piece.text
    .split(/[,/(-]/, 1)[0]
    .trim()
    .toLowerCase()
  if (printed === "") return []
  const corner = upperLeftCorner(piece)
  const words = confirmed
    .filter(({ areas }) => areas.some((area) => contains(area, corner)))
    .flatMap(({ words }) => words ?? [])
    .map(({ word }) => word)
    .filter((word) => word.toLowerCase().includes(printed))
  return [...new Set(words)]
}

/** The corner above the start of the text, as seen by who reads it, so it turns with the text. */
function upperLeftCorner({ x, y, size, angle }: Piece): Point {
  const direction = (angle * Math.PI) / 180
  return {
    x: x + ascent * size * Math.sin(direction),
    y: y - ascent * size * Math.cos(direction),
  }
}
