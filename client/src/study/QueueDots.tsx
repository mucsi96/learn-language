import { cn } from "cn"
import type { CardState, StudySessionCard } from "./types"

const STATES: Record<CardState, { name: string; className: string }> = {
  NEW: { name: "New", className: "bg-card-state-new" },
  LEARNING: { name: "Learning", className: "bg-card-state-learning" },
  REVIEW: { name: "Review", className: "bg-card-state-review" },
  RELEARNING: { name: "Relearning", className: "bg-card-state-relearning" },
}

/**
 * Legacy `session-dots`: one dot per due card of the session, coloured and
 * labelled by its state, the current card marked. Its bounded grid and
 * animations arrive with F08.
 */
export function QueueDots({
  queue,
  activeId,
  className,
}: {
  queue: StudySessionCard["queue"]
  activeId?: string
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label="Due cards"
      className={cn("max-h-[60px] min-w-0 overflow-y-auto", className)}
    >
      <div role="list" aria-label="Study queue" className="flex flex-wrap">
        {queue.map(({ id, state }) => {
          const isActive = id === activeId
          const { name, className } = STATES[state]
          return (
            <div
              key={id}
              role="listitem"
              aria-current={isActive ? "step" : undefined}
              title={name + (isActive ? " — Current card" : "")}
              className="grid size-5 place-items-center"
            >
              <span
                role="img"
                aria-label={`State: ${name}`}
                className={cn(
                  "size-2 rounded-full",
                  className,
                  isActive &&
                    "scale-150 shadow-[0_0_0_1px_var(--background),0_0_0_2px_var(--foreground)]"
                )}
              />
            </div>
          )
        })}
      </div>
    </div>
  )
}
