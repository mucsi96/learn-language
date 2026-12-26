import { cn } from "@/lib/utils"
import type { QueuedCard } from "./api"
import { learningStates } from "./learningStates"

/**
 * The cards left in the session, one dot per card in the session's order, each
 * in the colour of its card's learning state. The first is the card being shown.
 * More rows than fit scroll inside the area, so a long queue takes no more room.
 */
export function StudyQueue({
  queue,
  className,
}: {
  queue: QueuedCard[]
  className?: string
}) {
  return (
    <div
      role="group"
      aria-label="Due cards"
      className={cn("max-h-15 overflow-x-hidden overflow-y-auto", className)}
    >
      <ul
        aria-label="Study queue"
        className="flex flex-wrap items-center gap-1.5"
      >
        {queue.map(({ id, state }, index) => (
          <Dot key={id} state={state} current={index === 0} />
        ))}
      </ul>
    </div>
  )
}

/** One card's dot; the `current` card's is larger and outlined inside its edge. */
function Dot({
  state,
  current,
}: {
  state: QueuedCard["state"]
  current: boolean
}) {
  const { label, fill } = learningStates.find((it) => it.state === state)!
  return (
    <li
      aria-label={`State: ${label}`}
      aria-current={current ? "step" : undefined}
      title={current ? `${label} — Current card` : label}
      className={cn(
        "rounded-full",
        fill,
        current
          ? "size-4.5 outline-2 -outline-offset-2 outline-strong-foreground"
          : "size-3"
      )}
    />
  )
}
