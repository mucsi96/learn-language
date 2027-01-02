import {
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { refreshAddedCards } from "@/cards/api"
import { refreshKnownWords } from "@/known-words/api"
import { fetchApi } from "@/lib/api"
import { notice } from "@/lib/notice"
import { refreshSources } from "@/sources/api"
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

/** What the learner decides about a waiting word: they know it already, or want a card of it. */
export type Decision = "KNOWN" | "LEARN"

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

/** Of the decisions on the words of a source while they are being saved or forgotten. */
const decisionsKey = (sourceId: string) => ["word-decisions", sourceId]

const wordsUrl = (sourceId: string) =>
  `/api/word-triage?sourceId=${encodeURIComponent(sourceId)}`

const decisionsUrl = (sourceId: string) =>
  `/api/word-triage/decisions?sourceId=${encodeURIComponent(sourceId)}`

const fetchWordQueue = (sourceId: string) =>
  fetchApi<WaitingWord[]>(wordsUrl(sourceId))

/**
 * The words that wait at the source `sourceId`, the next one first, asked for
 * once `enabled`. Asked afresh on every visit, so the page never starts with a
 * word from an earlier one. Decisions from an earlier visit that are still being
 * saved are waited for, as their words would seem to be undecided.
 */
export function useWordQueue(sourceId: string, enabled: boolean) {
  const isSaving = useIsMutating({ mutationKey: decisionsKey(sourceId) }) > 0
  return useQuery({
    queryKey: wordQueueKey(sourceId),
    queryFn: () => fetchWordQueue(sourceId),
    enabled: enabled && !isSaving,
    gcTime: 0,
    // What the learner is looking at must not change during a visit.
    staleTime: Infinity,
  })
}

/** Has the page of the source `sourceId` go on with `queue`, which the server has just answered. */
async function replaceWordQueue(
  queryClient: QueryClient,
  sourceId: string,
  queue: WaitingWord[]
): Promise<void> {
  const queryKey = wordQueueKey(sourceId)
  // The page was left, and asks again when it is opened.
  if (!queryClient.getQueryState(queryKey)) return
  // A read still under way may answer with the words from before.
  await queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData<WaitingWord[]>(queryKey, queue)
}

/**
 * Uploads the words of a list to the source `sourceId`, after which
 * `useWordQueue` has those that are left to decide on, too. A failure, and that
 * a list has nothing new, is told even when the page has been left.
 */
export function useUploadWords(sourceId: string) {
  const queryClient = useQueryClient()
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
      void refreshSources(queryClient)
      if (summary.toTriage === 0) {
        toast.info("No new words to triage in this file", notice)
      }
      await replaceWordQueue(queryClient, sourceId, queue)
    },
    onError: () => {
      toast.error("Could not stage the word list", notice)
    },
  })
}

/**
 * Saves a decision on a word that waits at the source `sourceId`. Decisions are
 * saved one after another in the order they were made, also after the page was
 * left.
 */
export function useSaveDecision(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: decisionsKey(sourceId),
    scope: { id: `word-decisions-${sourceId}` },
    mutationFn: (decided: { wordId: number; decision: Decision }) =>
      fetchApi<void>(decisionsUrl(sourceId), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(decided),
      }),
    onSuccess: (_, { decision }) => {
      // Not awaited, so the next decision is saved meanwhile.
      if (decision === "KNOWN") {
        void refreshKnownWords(queryClient)
        void refreshSources(queryClient)
      } else {
        // Has the Sources page's list read again, too.
        void refreshAddedCards(queryClient, sourceId)
      }
    },
  })
}

/**
 * Goes on from the decisions on the words of the source `sourceId`, once none is
 * being saved. With unsaved ones it only brings back the words that wait, if any.
 * Otherwise it finishes the triage, which forgets the decisions. Either way
 * `useWordQueue` then has the words that wait now.
 */
export function useImportAnother(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: decisionsKey(sourceId),
    mutationFn: async ({ hasUnsaved }: { hasUnsaved: boolean }) => {
      if (hasUnsaved) {
        const queue = await fetchWordQueue(sourceId)
        if (queue.length > 0) return { queue, isFinished: false }
      }
      const queue = await fetchApi<WaitingWord[]>(decisionsUrl(sourceId), {
        method: "DELETE",
      })
      return { queue, isFinished: true }
    },
    onSuccess: async ({ queue }) => {
      void refreshSources(queryClient)
      await replaceWordQueue(queryClient, sourceId, queue)
    },
    onError: () => {
      toast.error("Could not clear the import queue", notice)
    },
  })
}
