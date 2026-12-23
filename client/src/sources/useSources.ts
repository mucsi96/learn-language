import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** The fields of `GET /api/sources` the pages read. */
export type Source = {
  id: string
  name: string
  languageLevel: string | null
  /** Cards `card_view` suggests as known (the study page's "Mark N words as known"). */
  suggestedKnownCardCount: number
}

/** Invalidated wherever legacy calls `refetchSources()`. */
export const sourcesKey = ["sources"]

/**
 * The source list, shared by the home and Sources pages. Legacy loads it once;
 * main.tsx turns off retries and refetches.
 */
export function useSources() {
  return useQuery({
    queryKey: sourcesKey,
    queryFn: () => fetchApi<Source[]>("/api/sources"),
  })
}
