import { useState } from "react"

const pomodoroMs = 25 * 60 * 1000

/**
 * How much of the Pomodoro started at `startedAt` has passed at `now`, both in
 * milliseconds: from 0 to 100 percent, which means that its time is up.
 */
export function pomodoroProgress(startedAt: number, now: number): number {
  return Math.min(100, Math.max(0, ((now - startedAt) * 100) / pomodoroMs))
}

/**
 * The learner's Pomodoro, a focus timer of 25 minutes: the clock time it
 * started at, `null` before the first one, and `start`, which leaves a running
 * one alone. Only the start is kept, so time passes by the clock whatever the
 * app or the device does meanwhile.
 */
export function usePomodoro() {
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const start = () => {
    const now = Date.now()
    setStartedAt((current) =>
      current !== null && pomodoroProgress(current, now) < 100 ? current : now
    )
  }
  return { startedAt, start }
}
