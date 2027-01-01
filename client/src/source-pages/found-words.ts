import type { Found, FoundSentence, FoundWord, Piece, SourceCard } from "./api"
import { contains, type Area, type PlacedArea, type Point } from "./areas"

// What is said of found words here holds for found sentences as well, unless
// they are told apart.

/**
 * A found word with the number of the page it is printed on, see `pageOf`. A
 * sentence written from a photo is printed on none (`null`).
 */
export type FoundOnPage =
  (FoundWord & { page: number }) | (FoundSentence & { page: number | null })

/**
 * A found word with its card, if it has one. `resemblesCard` tells of a word
 * without one that a card begins like it, so that its card may be a duplicate;
 * that is never said of a sentence. One that `isRemoved` no longer counts as found.
 */
export type FoundWithCard = FoundOnPage & {
  card: SourceCard | null
  resemblesCard: boolean
  isRemoved: boolean
}

/** A found word that a card can be made for. */
export type NewWord = FoundWord & {
  page: number
  translation: NonNullable<FoundWord["translation"]>
}

/** A found sentence that a card can be made for. */
export type NewSentence = FoundSentence & { page: number | null }

export type NewFound = NewWord | NewSentence

/** What a card is made for, with the page that the card is from. */
export type FoundForCard = NewFound & { page: number }

/** Whether it is a word and no sentence. */
export const isWord = <Item extends Found>(
  found: Item
): found is Extract<Item, FoundWord> => found.type === "VOCABULARY"

/** The German word or sentence. */
export const germanOf = (found: Found): string =>
  isWord(found) ? found.word : found.sentence

/** The identifier of the card it has or would get; `null` only for a word that was not translated. */
export function cardIdOf(found: NewFound): string
export function cardIdOf(found: Found): string | null
export function cardIdOf(found: Found): string | null {
  if (!isWord(found)) return found.cardId
  return found.translation?.cardId ?? null
}

/** Areas confirmed together, and the words found in them; `null` until these can be shown. */
export type ConfirmedAreas = { areas: Area[]; words: FoundWithCard[] | null }

/**
 * How far found words are on the way to a card: they have one, one can be made,
 * one can be made but may be a duplicate, or that is not possible because the
 * translation failed.
 */
export type WordStatus = "card" | "new" | "duplicate" | "failed"

/** What assistive technology says about found words with each status. */
export const statusDescriptions: Record<WordStatus, string> = {
  card: "Card exists",
  new: "Card does not exist",
  duplicate: "Possible duplicate",
  failed: "Hungarian translation failed",
}

/** How far a text reaches above its baseline, in font sizes. */
export const ascent = 0.95

/**
 * The found words that a piece of text stands for: those found in the areas it
 * belongs to that contain its text. Words that give the same card are listed
 * once, and a word that failed is left out when it was also translated. Removed
 * words are left out.
 */
export function wordsFor(
  piece: Piece,
  confirmed: ConfirmedAreas[]
): FoundWithCard[] {
  const words = confirmed
    .filter(({ areas }) => areas.some((area) => belongsTo(piece, area)))
    .flatMap(({ words }) => words ?? [])
    .filter((found) => standsFor(piece.text, germanOf(found)))
  // Last, as a removed translation still makes up for a failed one.
  return oncePerCard(withoutOvercomeFailures(words)).filter(
    ({ isRemoved }) => !isRemoved
  )
}

/**
 * The status of a found word, or of all words that a piece stands for, of which
 * there is at least one: a single one that failed, may be a duplicate or has no
 * card shows, in this order.
 */
export function statusOf(words: FoundWithCard[]): WordStatus {
  if (words.every(({ card }) => card)) return "card"
  if (words.some((found) => cardIdOf(found) === null)) return "failed"
  return words.some(({ resemblesCard }) => resemblesCard) ? "duplicate" : "new"
}

/** The texts of the pieces that belong to the area. */
export const textsIn = (area: Area, pieces: Piece[]): string[] =>
  pieces.filter((piece) => belongsTo(piece, area)).map(({ text }) => text)

/**
 * The page that the word `german`, found in `areas`, of which there is at least
 * one, is printed on: that of the first area with a text that stands for the
 * word, or of the first area when none has one.
 */
export function pageOf(
  german: string,
  areas: Pick<PlacedArea, "page" | "texts">[]
): number {
  const printedIn = areas.find(({ texts }) =>
    texts.some((text) => standsFor(text, german))
  )
  return (printedIn ?? areas[0]).page
}

/**
 * The words found in all `confirmed` areas that a card can be made for: they have
 * none, are not removed, and their translation did not fail. Of words that give
 * the same card, the one found first counts.
 */
export function newWords(
  confirmed: Pick<ConfirmedAreas, "words">[]
): NewFound[] {
  return oncePerCard(
    confirmed.flatMap(({ words }) => words ?? []).filter(isNew)
  )
}

const isNew = (found: FoundWithCard): found is FoundWithCard & NewFound =>
  !found.card && !found.isRemoved && cardIdOf(found) !== null

/**
 * Whether the word contains the printed text. Hints printed after the word, such
 * as the ending of its plural, don't count.
 */
function standsFor(text: string, word: string): boolean {
  const printed = text
    .split(/[,/(-]/, 1)[0]
    .trim()
    .toLowerCase()
  return printed !== "" && word.toLowerCase().includes(printed)
}

const belongsTo = (piece: Piece, area: Area) =>
  contains(area, upperLeftCorner(piece))

/** The words without those that failed in one request and were translated in another. */
const withoutOvercomeFailures = (words: FoundWithCard[]): FoundWithCard[] =>
  words.filter(
    (found) =>
      cardIdOf(found) !== null ||
      !words.some(
        (other) =>
          germanOf(other) === germanOf(found) && cardIdOf(other) !== null
      )
  )

/** The first of the words that give the same card. */
const oncePerCard = <Word extends Found>(words: Word[]): Word[] =>
  words.filter(
    (word, index) =>
      words.findIndex((other) => giveSameCard(other, word)) === index
  )

/** Without a translation only the words themselves can be compared. */
const giveSameCard = (one: Found, other: Found) =>
  cardIdOf(one) === cardIdOf(other) &&
  (cardIdOf(one) !== null || germanOf(one) === germanOf(other))

/** The corner above the start of the text, as seen by who reads it, so it turns with the text. */
function upperLeftCorner({ x, y, size, angle }: Piece): Point {
  const direction = (angle * Math.PI) / 180
  return {
    x: x + ascent * size * Math.sin(direction),
    y: y - ascent * size * Math.cos(direction),
  }
}
