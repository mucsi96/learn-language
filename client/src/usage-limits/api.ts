import {
  type QueryClient,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** What is limited: pictures, or texts read aloud. Each has limits of its own. */
export type LimitedKind = "image" | "audio"

/** How many may be started per minute, made at the same time and made per day; 0 is no limit. */
export type Limits = {
  perMinute: number
  maxConcurrent: number
  daily: number
}

/** Sets one limit and leaves the others alone. */
type LimitChange = {
  limit: keyof Limits
  value: number
}

/** What the server calls each limit when it is changed. */
const limitNames: Record<keyof Limits, string> = {
  perMinute: "PER_MINUTE",
  maxConcurrent: "MAX_CONCURRENT",
  daily: "DAILY",
}

/** Names both the saved limits on `kind` and the saving of new ones. */
const limitsKey = (kind: LimitedKind) => ["usage-limits", kind, "settings"]

/** Where the limits on `kind` are read and saved. */
const limitsAddress = (kind: LimitedKind) => `/api/${kind}-limits`

function withLimit(limits: Limits, { limit, value }: LimitChange): Limits {
  return { ...limits, [limit]: value }
}

/**
 * The limits on `kind` as the learner last set them: those still being saved
 * already show, and one that fails no longer does. `limits` is `undefined`
 * until they are loaded and when loading failed.
 */
export function useLimits(kind: LimitedKind) {
  const { data, isPending } = useQuery({
    queryKey: limitsKey(kind),
    queryFn: () => fetchApi<Limits>(limitsAddress(kind)),
  })
  // In the order the changes were made, so the last one wins.
  const pendingChanges = useMutationState({
    filters: { mutationKey: limitsKey(kind), status: "pending" },
    select: (mutation) => mutation.state.variables as LimitChange,
  })
  return { limits: data && pendingChanges.reduce(withLimit, data), isPending }
}

/** Saves one limit on `kind`, which `useLimits` shows at once. */
export function useSaveLimit(kind: LimitedKind) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: limitsKey(kind),
    // One at a time, so the server too ends up with the last value.
    scope: { id: `${kind}-limits` },
    mutationFn: ({ limit, value }: LimitChange) =>
      fetchApi<void>(limitsAddress(kind), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: limitNames[limit], value }),
      }),
    onSuccess: async (_, change) => {
      // A read still under way may answer with the limit before this change.
      await queryClient.cancelQueries({ queryKey: limitsKey(kind) })
      queryClient.setQueryData<Limits>(
        limitsKey(kind),
        (limits) => limits && withLimit(limits, change)
      )
    },
  })
}

/** How many pictures or texts were made today, since midnight UTC, and how many may be; 0 is no limit. */
export type Today = {
  calls: number
  limit: number
}

/** Reads today's pictures and their limit. */
export const fetchImagesToday = () => fetchApi<Today>("/api/image-limits/today")

const todayKey = ["usage-limits", "image", "today"]

/**
 * Today's pictures and their limit once it is reached, else `undefined`, also
 * while that is not known: the server refuses pictures beyond the limit anyway.
 */
export function useDailyImageLimit(): Today | undefined {
  const { data } = useQuery({
    queryKey: todayKey,
    queryFn: fetchImagesToday,
    // A page opened later must not start with what was true before.
    gcTime: 0,
    // Learners who may only read decks are refused, which is no matter for them.
    meta: { silent: true },
  })
  return data && data.limit > 0 && data.calls >= data.limit ? data : undefined
}

/** Checks now, for when pictures were made or refused. */
export function refreshDailyImageLimit(queryClient: QueryClient) {
  return queryClient.invalidateQueries({ queryKey: todayKey })
}
