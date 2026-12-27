import type { CardState, CardSummary, CardView, Readiness } from "./api"

/** What the learner narrows the cards down to. A card has to match every filter. */
export type CardFilters = {
  /** The chosen readinesses; with none chosen, cards of every readiness match. */
  readiness: Readiness[]
  state: StateFilter
  lastReview: LastReviewFilter
  /** Any part of the identifier, as typed; blank text matches every card. */
  id: string
}

/** A learning state, or "ALL" for cards in any. */
export type StateFilter = "ALL" | CardState

/**
 * How many of the learner's days before today the last grading may lie back,
 * or "ALL" for cards graded whenever or never.
 */
export type LastReviewPeriod = "ALL" | 0 | 3 | 7 | 30 | 90

/** The chosen period, and the moment it starts; `null` for "ALL". */
export type LastReviewFilter = {
  period: LastReviewPeriod
  gradedSince: Date | null
}

/** Each readiness as the Cards page shows it. */
export const readinessLabels: Record<Readiness, string> = {
  DRAFT: "DRAFT",
  READY: "READY",
  IN_REVIEW: "IN REVIEW",
  REVIEWED: "REVIEWED",
  KNOWN: "KNOWN",
}

/** The options of the readiness filter, in the order they are offered. */
export const readinessOptions: { value: Readiness; label: string }[] = (
  ["DRAFT", "READY", "IN_REVIEW", "REVIEWED", "KNOWN"] as const
).map((value) => ({ value, label: readinessLabels[value] }))

/** The options of the state filter, in the order they are offered. */
export const stateOptions: { value: StateFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "NEW", label: "NEW" },
  { value: "LEARNING", label: "LEARNING" },
  { value: "REVIEW", label: "REVIEW" },
  { value: "RELEARNING", label: "RELEARNING" },
]

/** The options of the last review filter, in the order they are offered. */
export const lastReviewOptions: { value: LastReviewPeriod; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: 0, label: "Today" },
  { value: 3, label: "Last 3 days" },
  { value: 7, label: "Last 7 days" },
  { value: 30, label: "Last 30 days" },
  { value: 90, label: "Last 90 days" },
]

/** The filter for the period as chosen at `now`, starting at the learner's midnight. */
export function lastReviewFilter(
  period: LastReviewPeriod,
  now: Date
): LastReviewFilter {
  return {
    period,
    gradedSince:
      period === "ALL"
        ? null
        : new Date(now.getFullYear(), now.getMonth(), now.getDate() - period),
  }
}

/** The filters the view starts with. */
export function startingFilters(view: CardView): CardFilters {
  return {
    readiness:
      view === "draft" ? ["DRAFT"] : ["READY", "IN_REVIEW", "REVIEWED"],
    state: "ALL",
    lastReview: { period: "ALL", gradedSince: null },
    id: "",
  }
}

/** Whether the card matches every filter. */
export function matchesFilters(
  card: CardSummary,
  { readiness, state, lastReview: { gradedSince }, id }: CardFilters
): boolean {
  return (
    (readiness.length === 0 || readiness.includes(card.readiness)) &&
    (state === "ALL" || card.state === state) &&
    (gradedSince === null ||
      (card.lastReview !== null && new Date(card.lastReview) >= gradedSince)) &&
    (id.trim() === "" || card.id.toLowerCase().includes(id.toLowerCase()))
  )
}
