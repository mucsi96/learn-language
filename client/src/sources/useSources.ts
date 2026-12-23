import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** The fields of `GET /api/sources` the pages read. */
export type Source = {
  id: string
  name: string
  languageLevel: string | null
}

/**
 * The source list, shared by the home and Sources pages. Legacy loads it once;
 * main.tsx turns off retries and refetches.
 */
export function useSources() {
  return useQuery({
    queryKey: ["sources"],
    queryFn: () => fetchApi<Source[]>("/api/sources"),
  })
}
