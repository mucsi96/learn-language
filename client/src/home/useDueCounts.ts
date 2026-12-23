import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** An entry of `GET /api/sources/due-cards-count`. */
export type DueCount = {
  sourceId: string
  state: string
  count: number
}

/** Invalidated wherever legacy calls `refetchDueCounts()`. */
export const dueCountsKey = ["due-cards-count"]

/** Cards due today per source and state, in the server's order. */
export function useDueCounts() {
  return useQuery({
    queryKey: dueCountsKey,
    queryFn: () => fetchApi<DueCount[]>("/api/sources/due-cards-count"),
  })
}
