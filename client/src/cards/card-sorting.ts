import type { CardSummary } from "./api"

/** A column the table can be sorted by. */
export type SortColumn =
  | "id"
  | "state"
  | "stability"
  | "reps"
  | "lapses"
  | "streak"
  | "lastReview"
  | "score"

/** The column the table is sorted by, and which way; `null` while it is not sorted. */
export type Sorting = {
  column: SortColumn
  direction: "ascending" | "descending"
} | null

/** `null` when the card has no value in the column. */
type SortValue = number | string | null

/**
 * What each column sorts a card by. Moments are numbers, because their texts
 * have fractions of different lengths.
 */
const sortValues: Record<SortColumn, (card: CardSummary) => SortValue> = {
  // By when the card is next due, not by the identifier shown.
  id: (card) => Date.parse(card.due),
  state: (card) => card.state,
  stability: (card) => card.stability,
  reps: (card) => card.reps,
  lapses: (card) => card.lapses,
  streak: (card) => card.streak,
  lastReview: (card) =>
    card.lastReview === null ? null : Date.parse(card.lastReview),
  score: (card) => card.score,
}

/**
 * The sorting after a click on the column's header: ascending, then
 * descending, then none. Another column starts with ascending.
 */
export function nextSorting(sorting: Sorting, column: SortColumn): Sorting {
  if (sorting?.column !== column) return { column, direction: "ascending" }
  return sorting.direction === "ascending"
    ? { column, direction: "descending" }
    : null
}

/** The cards in the order of the sorting. Cards with equal values keep their order in both directions. */
export function sortCards(cards: CardSummary[], sorting: Sorting) {
  if (!sorting) return cards
  const valueOf = sortValues[sorting.column]
  const sign = sorting.direction === "ascending" ? 1 : -1
  return cards.toSorted((a, b) => sign * compare(valueOf(a), valueOf(b)))
}

/** Ascending, with a missing value after every other. */
function compare(a: SortValue, b: SortValue): number {
  if (a === b) return 0
  if (a === null) return 1
  if (b === null) return -1
  return a < b ? -1 : 1
}
