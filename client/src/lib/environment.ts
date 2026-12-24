import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** One choice of an environment list: its wire code and the text the dialog shows. */
export type Option = { code: string; displayName: string }

/** The fields of `GET /api/environment` the client reads. */
export type Environment = {
  languageLevels: Option[]
  sourceFormatTypes: Option[]
  sourceTypes: Option[]
}

/**
 * The server's environment. Legacy loads it once before start-up; it never
 * changes while the app runs.
 */
export function useEnvironment() {
  return useQuery({
    queryKey: ["environment"],
    queryFn: () => fetchApi<Environment>("/api/environment"),
    staleTime: Infinity,
  })
}
