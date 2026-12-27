import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchApi } from "@/lib/api"
import { notice } from "@/lib/notice"

const pomodoroMs = 25 * 60 * 1000

/**
 * How much of the Pomodoro ending at `endsAt` has passed at `now`, both in
 * milliseconds: from 0 to 100 percent, which means that its time is up.
 */
export function pomodoroProgress(endsAt: number, now: number): number {
  const passed = pomodoroMs - (endsAt - now)
  return Math.min(100, Math.max(0, (passed * 100) / pomodoroMs))
}

/** The learner's latest Pomodoro, running or finished, as the server remembers it. */
type Pomodoro = {
  /** When its time is up, in milliseconds since 1970. */
  endsAt: number
  /** Names this state of it, for a change to say what it is based on. */
  version: number
}

const pomodoroKey = ["pomodoro"]

const fetchPomodoro = () => fetchApi<Pomodoro | null>("/api/pomodoro")

/**
 * The learner's Pomodoro, a focus timer of 25 minutes remembered by the
 * server: the clock time it ends at, `null` when none is known, and `knownAt`,
 * when this window learned of it. It is restored once each time the app is
 * opened; `loadFailed` says that this failed, and `retry` tries it again.
 * `start` leaves a running one alone, also one started in another window, which
 * this window then shows. When it cannot look up or save the Pomodoro, or a
 * newer one was saved meanwhile, the learner is told so and what is shown stays.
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
      if (remembered && remembered.endsAt > startedAt) return remembered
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
    endsAt: data?.endsAt ?? null,
    knownAt: dataUpdatedAt,
    loadFailed: isError,
    retry: () => void refetch(),
    // The 25 minutes run from this moment, however long saving takes.
    start: () => mutate(Date.now()),
  }
}
