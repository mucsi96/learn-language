import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { fetchApi } from "@/lib/api"
import { notice } from "@/lib/notice"

const pomodoroMs = 25 * 60 * 1000

/** The learner's latest Pomodoro, as the server remembers it. */
export type Pomodoro = {
  /** Names this state of it, for a change to say what it is based on. */
  version: number
} & (
  | {
      /** When the time of a running or finished one is up, in milliseconds since 1970. */
      endsAt: number
    }
  | {
      /** How long a paused one still has to run, in milliseconds. */
      remainingMs: number
    }
)

/** The milliseconds `pomodoro` still has to run at `now`; none or fewer when its time is up. */
function timeLeft(pomodoro: Pomodoro, now: number): number {
  return "endsAt" in pomodoro ? pomodoro.endsAt - now : pomodoro.remainingMs
}

/**
 * How much of `pomodoro` has passed at `now`, from 0 to 100 percent, which means
 * that its time is up.
 */
function pomodoroProgress(pomodoro: Pomodoro, now: number): number {
  const passed = pomodoroMs - timeLeft(pomodoro, now)
  return Math.min(100, Math.max(0, (passed * 100) / pomodoroMs))
}

/**
 * How much of `pomodoro` has passed by now, in percent, or `null` without one.
 * It moves on every second while the Pomodoro runs and stands still while it is
 * paused. `knownAt` is when the app learned of this Pomodoro.
 */
export function usePomodoroProgress(
  pomodoro: Pomodoro | null,
  knownAt: number
): number | null {
  const [tickedAt, setTickedAt] = useState(() => Date.now())
  // Nothing ticks without a running Pomodoro, so the last tick may be long ago
  // when one arrives.
  const now = Math.max(tickedAt, knownAt)
  const progress = pomodoro && pomodoroProgress(pomodoro, now)
  const running =
    pomodoro !== null && "endsAt" in pomodoro && pomodoro.endsAt > now

  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setTickedAt(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [running])

  return progress
}

const pomodoroKey = ["pomodoro"]

const fetchPomodoro = () => fetchApi<Pomodoro | null>("/api/pomodoro")

/**
 * The learner's Pomodoro, a focus timer of 25 minutes remembered by the
 * server: `pomodoro`, `null` when none is known, and `knownAt`, when this window
 * learned of it. It is restored once each time the app is opened; `loadFailed`
 * says that this failed, and `retry` tries it again. `start` leaves a running or
 * paused one alone, also one from another window, which this window then shows.
 * When it cannot look up or save the Pomodoro, or a newer one was saved
 * meanwhile, the learner is told so and what is shown stays.
 */
export function usePomodoro() {
  const queryClient = useQueryClient()
  const { data, dataUpdatedAt, isError, refetch } = useQuery({
    queryKey: pomodoroKey,
    queryFn: fetchPomodoro,
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const { mutate } = useMutation({
    // One at a time, so a quick second start finds the first one's Pomodoro.
    scope: { id: "pomodoro" },
    mutationFn: async (startedAt: number) => {
      const remembered = await fetchPomodoro()
      if (remembered && timeLeft(remembered, startedAt) > 0) return remembered
      return fetchApi<Pomodoro>("/api/pomodoro", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          endsAt: startedAt + pomodoroMs,
          basedOn: remembered?.version ?? null,
        }),
      })
    },
    onSuccess: async (pomodoro) => {
      // A restoring still under way may answer with an older state.
      await queryClient.cancelQueries({ queryKey: pomodoroKey })
      queryClient.setQueryData(pomodoroKey, pomodoro)
    },
    onError: () => {
      toast.error("Could not save Pomodoro. Please retry.", notice)
    },
  })
  return {
    pomodoro: data ?? null,
    knownAt: dataUpdatedAt,
    loadFailed: isError,
    retry: () => void refetch(),
    // The 25 minutes run from this moment, however long saving takes.
    start: () => mutate(Date.now()),
  }
}
