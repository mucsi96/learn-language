import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** The words that wait at a word triage source for the learner to decide on. */
type WordQueue = {
  /** How many words wait, with the next one. */
  remaining: number
  /** `null` when no words wait. */
  next: {
    lemma: string
    /** An example of its use; `null` when it has none. */
    sentence: string | null
  } | null
}

/**
 * The words that wait at the source `sourceId`, asked for once `enabled`. Asked
 * afresh on every visit, so the page never starts with a word from an earlier
 * one.
 */
export function useWordQueue(sourceId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["word-queue", sourceId],
    queryFn: () =>
      fetchApi<WordQueue>(
        `/api/word-triage?sourceId=${encodeURIComponent(sourceId)}`
      ),
    enabled,
    gcTime: 0,
    // What the learner is looking at must not change on coming back to the page.
    refetchOnWindowFocus: false,
  })
}
