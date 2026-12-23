/** The card states stored by the server. */
export type CardState = "NEW" | "LEARNING" | "REVIEW" | "RELEARNING"

type StateLook = { name: string; className: string }

const STATES: Record<CardState, StateLook> = {
  NEW: { name: "New", className: "bg-card-state-new" },
  LEARNING: { name: "Learning", className: "bg-card-state-learning" },
  REVIEW: { name: "Review", className: "bg-card-state-review" },
  RELEARNING: { name: "Relearning", className: "bg-card-state-relearning" },
}

/** Legacy `app-state` shows any other stored value as "Unknown", in black. */
const UNKNOWN: StateLook = {
  name: "Unknown",
  className: "bg-card-state-unknown",
}

/** A state's name and background colour class, as legacy's `app-state`. */
export function cardStateLook(state: string): StateLook {
  return Object.hasOwn(STATES, state) ? STATES[state as CardState] : UNKNOWN
}
