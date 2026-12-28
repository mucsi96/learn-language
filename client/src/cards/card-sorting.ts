import type { SortValues } from "@/lib/sorting"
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

/**
 * What each column sorts a card by. Moments are numbers, because their texts
 * have fractions of different lengths.
 */
export const sortValues: SortValues<CardSummary, SortColumn> = {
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
