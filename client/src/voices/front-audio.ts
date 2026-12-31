import {
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

type FrontAudio = { isEnabled: boolean }

/** Names both the saved choice and the saving of a new one. */
const frontAudioKey = ["front-audio"]

/**
 * Whether front audio is on, as the learner last chose: a choice still being
 * saved already shows, and one that fails no longer does. `undefined` until it
 * is known and when loading failed.
 */
export function useFrontAudio(): boolean | undefined {
  const { data: saved } = useQuery({
    queryKey: frontAudioKey,
    queryFn: async () =>
      (await fetchApi<FrontAudio>("/api/front-audio")).isEnabled,
    // A page opened later must not start with an outdated choice.
    gcTime: 0,
  })
  // In the order the choices were made, so the last one wins.
  const pendingChoices = useMutationState({
    filters: { mutationKey: frontAudioKey, status: "pending" },
    select: (mutation) => mutation.state.variables as boolean,
  })
  return saved === undefined ? undefined : (pendingChoices.at(-1) ?? saved)
}

/**
 * Whether front audio is on, for studying: also for a learner who may not change
 * it. Asked for once each time the component using it is mounted, so a choice
 * changed since applies from the next time. `undefined` until it is known and
 * when loading failed.
 */
export function useStudyFrontAudio(): boolean | undefined {
  const { data } = useQuery({
    queryKey: ["study-front-audio"],
    queryFn: async () =>
      (await fetchApi<FrontAudio>("/api/study/front-audio")).isEnabled,
    gcTime: 0,
    staleTime: Infinity,
    // A choice that failed to load would be asked for again even so.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  return data
}

/** Saves whether front audio is on, which `useFrontAudio` shows at once. */
export function useChangeFrontAudio() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: frontAudioKey,
    // One at a time, so the server too ends up with the last choice.
    scope: { id: "front-audio" },
    mutationFn: (isEnabled: boolean) =>
      fetchApi<void>("/api/front-audio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isEnabled } satisfies FrontAudio),
      }),
    onSuccess: async (_, isEnabled) => {
      // The page was left, and asks again when it is opened.
      if (!queryClient.getQueryState(frontAudioKey)) return
      // A read still under way may answer with the choice before this one.
      await queryClient.cancelQueries({ queryKey: frontAudioKey })
      // Also when nothing was loaded yet: the read that would have is cancelled.
      queryClient.setQueryData<boolean>(frontAudioKey, isEnabled)
    },
  })
}
