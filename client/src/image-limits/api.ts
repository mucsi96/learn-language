import { type QueryClient, useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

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
