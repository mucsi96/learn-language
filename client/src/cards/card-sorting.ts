import type { CardSummary } from "./api"

/** A column the table can be sorted by. */
export type SortColumn = "state" | "stability" | "reps" | "lapses"

/** The column the table is sorted by, and which way; `null` while it is not sorted. */
export type Sorting = {
  column: SortColumn
  direction: "ascending" | "descending"
} | null

/** What each column sorts a card by. */
const sortValues: Record<SortColumn, (card: CardSummary) => number | string> = {
  state: (card) => card.state,
  stability: (card) => card.stability,
  reps: (card) => card.reps,
  lapses: (card) => card.lapses,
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

function compare(a: number | string, b: number | string): number {
  if (a === b) return 0
  return a < b ? -1 : 1
}
