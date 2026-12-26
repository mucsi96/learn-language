import { cn } from "cn"
import type { DueCounts, LearningState } from "./api"

/**
 * The learning states in the order a learner meets them, with their badges.
 * The text colours are important so a focused menu item, which recolours its
 * content, keeps them.
 */
const learningStates: {
  state: LearningState
  label: string
  className: string
}[] = [
  {
    state: "new",
    label: "New",
    className: "bg-primary text-primary-foreground!",
  },
  {
    state: "learning",
    label: "Learning",
    className: "bg-success text-success-foreground!",
  },
  {
    state: "review",
    label: "Review",
    className: "bg-warn text-warn-foreground!",
  },
  {
    state: "relearning",
    label: "Relearning",
    className: "bg-destructive text-destructive-foreground!",
  },
]

/** Whether any learning state has cards due. */
export function hasDueCards(due: DueCounts): boolean {
  return learningStates.some(({ state }) => due[state] > 0)
}

/** One badge per learning state with cards due, in the order of the states. */
export function DueCountBadges({ due }: { due: DueCounts }) {
  const shown = learningStates.filter(({ state }) => due[state] > 0)
  if (!shown.length) {
    return null
  }
  return (
    <ul aria-label="Due cards" className="flex flex-wrap gap-2">
      {shown.map(({ state, label, className }) => (
        <li
          key={state}
          aria-label={label}
          title={label}
          className={cn(
            "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium tabular-nums",
            className
          )}
        >
          {due[state]}
        </li>
      ))}
    </ul>
  )
}
