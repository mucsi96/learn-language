import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchApi } from "@/lib/api"
import { notice } from "@/lib/notice"
import type { ListedWord } from "./word-list"

/** A word that waits at a word triage source for the learner to decide on. */
export type WaitingWord = {
  id: number
  lemma: string
  /** In lower case; `null` when the list gave none. */
  article: string | null
  /** As the list names it; `null` when it gave none. */
  wordType: string | null
  /** How often the text has the word. */
  count: number
  /** An example of its use; `null` when it has none. */
  sentence: string | null
}

/** What became of the words of an uploaded list; each counts once. */
export type UploadSummary = {
  inFile: number
  toTriage: number
  known: number
  withCards: number
  duplicates: number
}

/** The address of a source's Import Words page. */
export function wordsPagePath(id: string): string {
  return `/sources/${encodeURIComponent(id)}/words`
}

const wordQueueKey = (sourceId: string) => ["word-queue", sourceId]

const wordsUrl = (sourceId: string) =>
  `/api/word-triage?sourceId=${encodeURIComponent(sourceId)}`

/**
 * The words that wait at the source `sourceId`, the next one first, asked for
 * once `enabled`. Asked afresh on every visit, so the page never starts with a
 * word from an earlier one.
 */
export function useWordQueue(sourceId: string, enabled: boolean) {
  return useQuery({
    queryKey: wordQueueKey(sourceId),
    queryFn: () => fetchApi<WaitingWord[]>(wordsUrl(sourceId)),
    enabled,
    gcTime: 0,
    // What the learner is looking at must not change during a visit.
    staleTime: Infinity,
  })
}

/**
 * Uploads the words of a list to the source `sourceId`, after which
 * `useWordQueue` has those that are left to decide on, too. A failure, and that
 * a list has nothing new, is told even when the page has been left.
 */
export function useUploadWords(sourceId: string) {
  const queryClient = useQueryClient()
  const queryKey = wordQueueKey(sourceId)
  return useMutation({
    mutationFn: (words: ListedWord[]) =>
      fetchApi<{ summary: UploadSummary; queue: WaitingWord[] }>(
        wordsUrl(sourceId),
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(words),
        }
      ),
    onSuccess: async ({ summary, queue }) => {
      if (summary.toTriage === 0) {
        toast.info("No new words to triage in this file", notice)
      }
      // The page was left, and asks again when it is opened.
      if (!queryClient.getQueryState(queryKey)) return
      // A read still under way may answer with the words from before.
      await queryClient.cancelQueries({ queryKey })
      queryClient.setQueryData<WaitingWord[]>(queryKey, queue)
    },
    onError: () => {
      toast.error("Could not stage the word list", notice)
    },
  })
}
