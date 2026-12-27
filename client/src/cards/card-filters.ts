import type { CardState, CardSummary, CardView, Readiness } from "./api"

/** What the learner narrows the cards down to. A card has to match every filter. */
export type CardFilters = {
  /** The chosen readinesses; with none chosen, cards of every readiness match. */
  readiness: Readiness[]
  state: StateFilter
  /** Any part of the identifier, as typed; blank text matches every card. */
  id: string
}

/** A learning state, or "ALL" for cards in any. */
export type StateFilter = "ALL" | CardState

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

/** The filters the view starts with. */
export function startingFilters(view: CardView): CardFilters {
  return {
    readiness:
      view === "draft" ? ["DRAFT"] : ["READY", "IN_REVIEW", "REVIEWED"],
    state: "ALL",
    id: "",
  }
}

/** Whether the card matches every filter. */
export function matchesFilters(
  card: CardSummary,
  { readiness, state, id }: CardFilters
): boolean {
  return (
    (readiness.length === 0 || readiness.includes(card.readiness)) &&
    (state === "ALL" || card.state === state) &&
    (id.trim() === "" || card.id.toLowerCase().includes(id.toLowerCase()))
  )
}
