import { cn } from "cn"
import type { StateCounts } from "./api"
import { learningStates } from "./learningStates"

/** Whether any learning state has cards due. */
export function hasDueCards(due: StateCounts): boolean {
  return learningStates.some(({ state }) => due[state] > 0)
}

/**
 * One badge per learning state that has cards, in the order of the states, as a
 * list named `label`.
 */
export function StateCountBadges({
  counts,
  label: listLabel,
}: {
  counts: StateCounts
  label: string
}) {
  const shown = learningStates.filter(({ state }) => counts[state] > 0)
  if (!shown.length) {
    return null
  }
  return (
    <ul aria-label={listLabel} className="flex flex-wrap gap-2">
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
          {counts[state]}
        </li>
      ))}
    </ul>
  )
}
