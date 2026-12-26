import { cn } from "@/lib/utils"
import type { QueuedCard } from "./api"
import { learningStates } from "./learningStates"

/**
 * The cards left in the session, one dot per card in the session's order, each
 * in the colour of its card's learning state.
 */
export function StudyQueue({
  queue,
  className,
}: {
  queue: QueuedCard[]
  className?: string
}) {
  return (
    <div role="group" aria-label="Due cards" className={className}>
      <ul
        aria-label="Study queue"
        className="flex flex-wrap items-center gap-1.5"
      >
        {queue.map(({ id, state }) => (
          <Dot key={id} state={state} />
        ))}
      </ul>
    </div>
  )
}

function Dot({ state }: { state: QueuedCard["state"] }) {
  const { label, fill } = learningStates.find((it) => it.state === state)!
  return (
    <li
      aria-label={`State: ${label}`}
      className={cn("size-3 rounded-full", fill)}
    />
  )
}
