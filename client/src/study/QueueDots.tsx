import { useEffect, useRef, useState } from "react"
import { cn } from "cn"
import { cardStateLook } from "@/lib/card-states"
import type { StudySessionCard } from "./types"

type QueueCard = StudySessionCard["queue"][number]

/** A rendered dot: a queue card at its cell, or one that left and is fading out. */
type Entry = QueueCard & { index: number; leaving: boolean }

const CELL = 20

/**
 * The dots after the queue changes: every queue card at its index, plus the
 * cards that just left, kept at their last cell and list position until their
 * disappear animation ends (legacy `animate.leave`). Cards that were already
 * leaving are dropped, so none accumulate.
 */
function mergeQueue(previous: Entry[], queue: QueueCard[]): Entry[] {
  const ids = new Set(queue.map(({ id }) => id))
  const entries: Entry[] = queue.map((card, index) => ({
    ...card,
    index,
    leaving: false,
  }))
  previous.forEach((entry, position) => {
    if (!entry.leaving && !ids.has(entry.id)) {
      entries.splice(Math.min(position, entries.length), 0, {
        ...entry,
        leaving: true,
      })
    }
  })
  return entries
}

const queueKey = (queue: QueueCard[]) =>
  queue.map(({ id, state }) => `${id}:${state}`).join()

/**
 * Legacy `session-dots`: one dot per due card of the session, coloured and
 * labelled by its state, the current card marked. The dots sit in a grid of
 * 20 px cells as wide as the strip allows, at most 60 px high and scrolling
 * inside; they slide to their new cell, fade their colour, appear and
 * disappear with legacy's timings, and only switch instantly with reduced motion.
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
  const group = useRef<HTMLDivElement>(null)
  const [columns, setColumns] = useState(1)
  const key = queueKey(queue)
  const [shown, setShown] = useState(() => ({
    key,
    entries: mergeQueue([], queue),
  }))
  if (shown.key !== key) {
    setShown({ key, entries: mergeQueue(shown.entries, queue) })
  }

  useEffect(() => {
    const element = group.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setColumns(Math.max(1, Math.floor(entry!.contentRect.width / CELL)))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const drop = (id: string) =>
    setShown((current) => ({
      ...current,
      entries: current.entries.filter(
        (entry) => !(entry.id === id && entry.leaving)
      ),
    }))

  return (
    <div
      ref={group}
      role="group"
      aria-label="Due cards"
      className={cn("block max-h-[60px] min-w-0 overflow-y-auto", className)}
    >
      <div
        role="list"
        aria-label="Study queue"
        className="relative"
        style={{
          height: Math.max(1, Math.ceil(queue.length / columns)) * CELL,
        }}
      >
        {shown.entries.map(({ id, state, index, leaving }) => {
          const isActive = !leaving && id === activeId
          const { name, className } = cardStateLook(state)
          return (
            <div
              key={id}
              role="listitem"
              aria-current={isActive ? "step" : undefined}
              title={name + (isActive ? " — Current card" : "")}
              className={cn(
                "absolute top-0 left-0 grid size-5 place-items-center",
                "transition-[transform] duration-[450ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                leaving
                  ? "animate-queue-dot-disappear"
                  : "animate-queue-dot-appear",
                "motion-reduce:[animation-duration:1ms]"
              )}
              style={{
                transform: `translate(${(index % columns) * CELL}px, ${Math.floor(index / columns) * CELL}px)`,
              }}
              onAnimationEnd={(event) => {
                if (leaving && event.target === event.currentTarget) drop(id)
              }}
            >
              <span
                role="img"
                aria-label={`State: ${name}`}
                className={cn(
                  "size-2 rounded-full",
                  "[transition:background-color_450ms_ease,scale_350ms_ease,box-shadow_350ms_ease] motion-reduce:transition-none",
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
