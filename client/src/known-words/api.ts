import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A German word the learner already knows, in lowercase. */
export type KnownWord = {
  id: number
  word: string
  hungarianTranslation: string | null
}

const knownWordsKey = ["known-words"]

/** Has the known words read again where they are shown, after something else added to them. */
export function refreshKnownWords(queryClient: QueryClient): Promise<void> {
  return queryClient.invalidateQueries({ queryKey: knownWordsKey })
}

/** Every known word, in alphabetical order with ß and umlauts after z. */
export function useKnownWords() {
  return useQuery({
    queryKey: knownWordsKey,
    queryFn: () => fetchApi<KnownWord[]>("/api/known-words"),
  })
}

/**
 * Adds the words of a pasted text, one per line, and answers how many of them
 * are new; pending until the known words are refreshed.
 */
export function useImportKnownWords() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (text: string) =>
      fetchApi<{ imported: number }>("/api/known-words", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: knownWordsKey }),
  })
}

/**
 * Adds one word or sentence, whose commas belong to it, without a translation.
 * One that is already known stays as it is.
 */
export function useAddKnownWord() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (word: string) =>
      fetchApi<void>("/api/known-words/word", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word }),
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: knownWordsKey }),
  })
}

/**
 * Deletes a known word for good. The known words are refreshed whether or not
 * deleting succeeds.
 */
export function useDeleteKnownWord() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) =>
      fetchApi<void>(`/api/known-words/${id}`, { method: "DELETE" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: knownWordsKey }),
  })
}

/**
 * Deletes every known word for good. The known words are refreshed whether or
 * not deleting succeeds.
 */
export function useClearKnownWords() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => fetchApi<void>("/api/known-words", { method: "DELETE" }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: knownWordsKey }),
  })
}
