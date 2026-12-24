import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A learning source as the Sources page lists it. */
export type Source = {
  id: string
  name: string
  languageLevel: string
}

export type LanguageLevel = "A1" | "A2" | "B1" | "B2" | "C1" | "C2"

/** What the learner chooses when adding a source. */
export type NewSource = {
  name: string
  sourceType: "JSON"
  cardTypes: "SIMPLE"[]
  languageLevel: LanguageLevel
  typingPractice: boolean
}

const sourcesKey = ["sources"]

/** Every source, in ascending order of their identifiers. */
export function useSources() {
  return useQuery({
    queryKey: sourcesKey,
    queryFn: () => fetchApi<Source[]>("/api/sources"),
  })
}

/**
 * Adds a source, or replaces the one with the same identifier, and refreshes
 * the list.
 */
export function useCreateSource() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (source: NewSource) =>
      fetchApi<Source>("/api/sources", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(source),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: sourcesKey }),
  })
}
