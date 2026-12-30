import {
  type QueryClient,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** How many pictures may be started per minute, made at the same time and made per day; 0 is no limit. */
export type ImageLimits = {
  perMinute: number
  maxConcurrent: number
  daily: number
}

/** Sets one limit and leaves the others alone. */
type LimitChange = {
  limit: keyof ImageLimits
  value: number
}

/** What the server calls each limit when it is changed. */
const limitNames: Record<keyof ImageLimits, string> = {
  perMinute: "PER_MINUTE",
  maxConcurrent: "MAX_CONCURRENT",
  daily: "DAILY",
}

/** Names both the saved limits and the saving of new ones. */
const imageLimitsKey = ["image-limits", "settings"]

function withLimit(
  limits: ImageLimits,
  { limit, value }: LimitChange
): ImageLimits {
  return { ...limits, [limit]: value }
}

/**
 * The limits as the learner last set them: those still being saved already
 * show, and one that fails no longer does. `limits` is `undefined` until they
 * are loaded and when loading failed.
 */
export function useImageLimits() {
  const { data, isPending } = useQuery({
    queryKey: imageLimitsKey,
    queryFn: () => fetchApi<ImageLimits>("/api/image-limits"),
  })
  // In the order the changes were made, so the last one wins.
  const pendingChanges = useMutationState({
    filters: { mutationKey: imageLimitsKey, status: "pending" },
    select: (mutation) => mutation.state.variables as LimitChange,
  })
  return { limits: data && pendingChanges.reduce(withLimit, data), isPending }
}

/** Saves one limit, which `useImageLimits` shows at once. */
export function useSaveImageLimit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: imageLimitsKey,
    // One at a time, so the server too ends up with the last value.
    scope: { id: "image-limits" },
    mutationFn: ({ limit, value }: LimitChange) =>
      fetchApi<void>("/api/image-limits", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: limitNames[limit], value }),
      }),
    onSuccess: async (_, change) => {
      // A read still under way may answer with the limit before this change.
      await queryClient.cancelQueries({ queryKey: imageLimitsKey })
      queryClient.setQueryData<ImageLimits>(
        imageLimitsKey,
        (limits) => limits && withLimit(limits, change)
      )
    },
  })
}

/** How many pictures were made today, since midnight UTC, and how many may be; 0 is no limit. */
type DailyImages = {
  imageCalls: number
  limit: number
}

const dailyImagesKey = ["image-limits", "today"]

/**
 * Today's pictures and their limit once it is reached, else `undefined`, also
 * while that is not known: the server refuses pictures beyond the limit anyway.
 */
export function useDailyImageLimit(): DailyImages | undefined {
  const { data } = useQuery({
    queryKey: dailyImagesKey,
    queryFn: () => fetchApi<DailyImages>("/api/image-limits/today"),
    // A page opened later must not start with what was true before.
    gcTime: 0,
    // Learners who may only read decks are refused, which is no matter for them.
    meta: { silent: true },
  })
  return data && data.limit > 0 && data.imageCalls >= data.limit
    ? data
    : undefined
}

/** Checks now, for when pictures were made or refused. */
export function refreshDailyImageLimit(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: dailyImagesKey })
}
