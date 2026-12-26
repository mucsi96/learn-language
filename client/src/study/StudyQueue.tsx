import type { Ref } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { cn } from "@/lib/utils"
import type { QueuedCard } from "./api"
import { learningStates } from "./learningStates"

/**
 * The cards left in the session, one dot per card in the session's order, each
 * in the colour of its card's learning state. The first is the card being shown.
 * More rows than fit scroll inside the area, whose height `className` bounds, so
 * a long queue takes no more room.
 * When the queue changes, each dot moves to its new place and the dots of cards
 * that left fade away; with reduced motion the list changes at once.
 */
export function StudyQueue({
  queue,
  className,
}: {
  queue: QueuedCard[]
  className: string
}) {
  const reducedMotion = useReducedMotion() ?? false
  const dots = queue.map(({ id, state }, index) => (
    <Dot
      key={id}
      state={state}
      current={index === 0}
      queue={queue}
      reducedMotion={reducedMotion}
    />
  ))
  return (
    <motion.div
      layoutScroll
      role="group"
      aria-label="Due cards"
      className={cn("overflow-x-hidden overflow-y-auto", className)}
    >
      <ul
        aria-label="Study queue"
        className="relative flex flex-wrap items-center gap-1.5"
      >
        {/* AnimatePresence keeps a leaving dot for a frame even without an exit. */}
        {reducedMotion ? (
          dots
        ) : (
          <AnimatePresence initial={false} mode="popLayout">
            {dots}
          </AnimatePresence>
        )}
      </ul>
    </motion.div>
  )
}

/**
 * One card's dot; the `current` card's is larger and outlined inside its edge.
 * Motion animates its place, size and colour alike: a dot moved in the list is
 * put into the document anew, which would cut CSS transitions short.
 */
function Dot({
  state,
  current,
  queue,
  reducedMotion,
  ref,
}: {
  state: QueuedCard["state"]
  current: boolean
  queue: QueuedCard[]
  reducedMotion: boolean
  ref?: Ref<HTMLLIElement>
}) {
  const { label, fill } = learningStates.find((it) => it.state === state)!
  const movement = reducedMotion
    ? {}
    : {
        layout: true,
        layoutDependency: queue,
        animate: { backgroundColor: fill },
        exit: { opacity: 0 },
        transition: { duration: 0.3 },
      }
  return (
    <motion.li
      ref={ref}
      {...movement}
      aria-label={`State: ${label}`}
      aria-current={current ? "step" : undefined}
      title={current ? `${label} — Current card` : label}
      // The radius is a style so that Motion keeps the dot round while it scales.
      style={{ backgroundColor: fill, borderRadius: "50%" }}
      className={
        current
          ? "size-4.5 outline-2 -outline-offset-2 outline-strong-foreground"
          : "size-3"
      }
    />
  )
}
