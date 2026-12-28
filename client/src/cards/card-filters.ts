import type { CardState, CardSummary, CardView, Readiness } from "./api"

/** What the learner narrows the cards down to. A card has to match every filter. */
export type CardFilters = {
  /** The chosen readinesses; with none chosen, cards of every readiness match. */
  readiness: Readiness[]
  state: StateFilter
  lastReview: LastReviewFilter
  reviewScore: ReviewScoreFilter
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

/** Bands of scores in whole percent, both ends included, in the order they are offered. */
const scoreBands = [
  { value: "0-50", label: "0% - 50%", lowest: 0, highest: 50 },
  { value: "51-75", label: "51% - 75%", lowest: 51, highest: 75 },
  { value: "76-90", label: "76% - 90%", lowest: 76, highest: 90 },
  { value: "91-95", label: "91% - 95%", lowest: 91, highest: 95 },
  { value: "96-99", label: "96% - 99%", lowest: 96, highest: 99 },
  { value: "100", label: "100%", lowest: 100, highest: 100 },
] as const

/** A band of scores, or "ALL" for cards with any score or none. */
export type ReviewScoreFilter = "ALL" | (typeof scoreBands)[number]["value"]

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

/** The options of the review score filter, in the order they are offered. */
export const reviewScoreOptions: { value: ReviewScoreFilter; label: string }[] =
  [{ value: "ALL", label: "All" }, ...scoreBands]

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

/** The readinesses each view starts with. */
const startingReadiness: Record<CardView, Readiness[]> = {
  ready: ["READY", "IN_REVIEW", "REVIEWED"],
  draft: ["DRAFT"],
  unhealthy: [],
  flagged: [],
  "suggested-known": [],
}

/** The filters the view starts with. */
export function startingFilters(view: CardView): CardFilters {
  return {
    readiness: startingReadiness[view],
    state: "ALL",
    lastReview: { period: "ALL", gradedSince: null },
    reviewScore: "ALL",
    id: "",
  }
}

/**
 * Whether the view can list the card at all, whatever the filters. The default
 * and the draft view only start with a readiness chosen, so they can list any.
 */
export function isInView(view: CardView, card: CardSummary): boolean {
  switch (view) {
    case "ready":
    case "draft":
      return true
    case "unhealthy":
      return card.unhealthy
    case "flagged":
      return card.flagged
    case "suggested-known":
      return card.suggestedKnown
  }
}

/** Whether the card matches every filter. */
export function matchesFilters(
  card: CardSummary,
  {
    readiness,
    state,
    lastReview: { gradedSince },
    reviewScore,
    id,
  }: CardFilters
): boolean {
  return (
    (readiness.length === 0 || readiness.includes(card.readiness)) &&
    (state === "ALL" || card.state === state) &&
    (gradedSince === null ||
      (card.lastReview !== null && new Date(card.lastReview) >= gradedSince)) &&
    (reviewScore === "ALL" || isInBand(card.score, reviewScore)) &&
    (id.trim() === "" || card.id.toLowerCase().includes(id.toLowerCase()))
  )
}

/** Whether the score lies in the band; a card never graded has none. */
function isInBand(
  score: number | null,
  band: Exclude<ReviewScoreFilter, "ALL">
): boolean {
  return (
    score !== null &&
    scoreBands.some(
      ({ value, lowest, highest }) =>
        value === band && lowest <= score && score <= highest
    )
  )
}
