import { cn } from "cn"
import type { DueCounts } from "./api"
import { learningStates } from "./learningStates"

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
      {shown.map(({ state, label, fill, text }) => (
        <li
          key={state}
          aria-label={label}
          title={label}
          className={cn(
            "inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 text-sm font-medium tabular-nums",
            text
          )}
          style={{ backgroundColor: fill }}
        >
          {due[state]}
        </li>
      ))}
    </ul>
  )
}
