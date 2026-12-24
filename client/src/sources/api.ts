import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A learning source as the Sources page lists it. */
export type Source = {
  id: string
  name: string
  languageLevel: string
}

/** Every source, in ascending order of their identifiers. */
export function useSources() {
  return useQuery({
    queryKey: ["sources"],
    queryFn: () => fetchApi<Source[]>("/api/sources"),
  })
}
