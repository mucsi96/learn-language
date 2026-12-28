import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi, fetchFile } from "@/lib/api"
import { saveFile } from "@/lib/save-file"

/** What a token is accepted for. */
export type Scope = "DICTIONARY" | "KNOWN_CARDS_EXPORT"

/** A token the learner gave to a tool, without the token itself. */
export type ApiToken = {
  id: number
  name: string
  scope: Scope
  /** When it was generated, as an ISO 8601 time in UTC. */
  createdAt: string
}

/**
 * The purposes a token can have, in the order they are offered. The tool that
 * uses a token looks for it in a file named `fileName`.
 */
export const purposes: { value: Scope; label: string; fileName: string }[] = [
  {
    value: "DICTIONARY",
    label: "Dictionary (e-book reader)",
    fileName: "ai-dictionary.token",
  },
  {
    value: "KNOWN_CARDS_EXPORT",
    label: "Known cards export",
    fileName: "known-cards-export.token",
  },
]

const apiTokensKey = ["api-tokens"]

/** Every API token, oldest first. */
export function useApiTokens() {
  return useQuery({
    queryKey: apiTokensKey,
    queryFn: () => fetchApi<ApiToken[]>("/api/api-tokens"),
  })
}

/**
 * Generates a token for `purpose`, downloads it and refreshes the tokens. The
 * token is given out only this once, so it is saved even when the learner has
 * left the page meanwhile, and never kept in the app.
 */
export function useGenerateApiToken() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      name,
      purpose,
    }: {
      name: string
      purpose: (typeof purposes)[number]
    }) => {
      const file = await fetchFile("/api/api-tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, scope: purpose.value }),
      })
      if (file !== undefined) saveFile(file, purpose.fileName)
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: apiTokensKey }),
  })
}

/**
 * Deletes a token for good. The tokens are refreshed whether or not deleting
 * succeeds.
 */
export function useDeleteApiToken() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/api-tokens/${id}`, { method: "DELETE" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: apiTokensKey }),
  })
}
