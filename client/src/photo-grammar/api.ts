import {
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query"
import { toast } from "sonner"
import { fetchApi, fetchFound } from "@/lib/api"
import { notice } from "@/lib/notice"
import { refreshBillingIssues } from "@/provider-billing/api"
import { refreshSourceCards, type FoundSentence } from "@/source-pages/api"

/** A photo of a grammar lesson that waits for the learner at an image collection. */
export type PendingPhoto = {
  /** A new photo at the same source has another one. */
  id: string
}

const pendingPhotoKey = (sourceId: string) => ["pending-photo", sourceId]

const pendingPhotoUrl = (sourceId: string) =>
  `/api/pending-photo?${new URLSearchParams({ sourceId })}`

/** The address of the picture itself. */
export const photoUrl = ({ id }: PendingPhoto) => `/api/pending-photo/${id}`

/** As often as the page viewer is to notice what happened to the photo elsewhere. */
const checkEveryMs = 10_000

/**
 * The learner's photo that waits at the source, or `null` when none does. While
 * `enabled`, which needs an image collection for grammar cards, it is asked for
 * regularly as long as the page is visible, and at once when the learner returns
 * to the page. It is forgotten when the page viewer is left, so coming back never
 * shows a photo that is gone meanwhile.
 */
export function usePendingPhoto(sourceId: string, enabled: boolean) {
  return useQuery({
    queryKey: pendingPhotoKey(sourceId),
    queryFn: () => fetchFound<PendingPhoto>(pendingPhotoUrl(sourceId)),
    enabled,
    refetchInterval: checkEveryMs,
    gcTime: 0,
  })
}

/**
 * Has `usePendingPhoto` ask again which photo waits at the source, and waits for the
 * answer. A request under way may have been answered before the change, and the first
 * one would otherwise be waited for instead of asking again.
 */
async function refreshPendingPhoto(queryClient: QueryClient, sourceId: string) {
  const filters = { queryKey: pendingPhotoKey(sourceId) }
  await queryClient.cancelQueries(filters)
  await queryClient.invalidateQueries(filters)
}

/**
 * Has the photo wait for the learner at the source, in place of the one before,
 * and tells the learner so. It has succeeded once `usePendingPhoto` has asked
 * again which photo waits.
 */
export function useCapturePhoto(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (photo: File) => {
      const query = new URLSearchParams({ sourceId, fileName: photo.name })
      return fetchApi<void>(`/api/pending-photo?${query}`, {
        method: "PUT",
        body: photo,
      })
    },
    onSuccess: () => {
      toast.success(
        "Photo ready - open this source on your computer to create cards",
        { ...notice, action: { ...notice.action, label: "OK" } }
      )
      return refreshPendingPhoto(queryClient, sourceId)
    },
  })
}

/**
 * Deletes the learner's photo at the source for good. It has succeeded once
 * `usePendingPhoto` has asked again which photo waits.
 */
export function useDiscardPhoto(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      fetchApi<void>(pendingPhotoUrl(sourceId), { method: "DELETE" }),
    onSuccess: () => refreshPendingPhoto(queryClient, sourceId),
  })
}

/**
 * Has AI write new sentences, as many as given, for the lesson on the photo that
 * waits at the source, which is then deleted. It has succeeded once
 * `usePendingPhoto` has asked again which photo waits and the source's cards are
 * read, so what changed meanwhile counts for the sentences.
 */
export function useCreateSentences(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (count: number): Promise<FoundSentence[]> => {
      const { sentences } = await fetchApi<{
        sentences: Omit<FoundSentence, "type">[]
      }>("/api/pending-photo/sentences", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sourceId, count }),
      })
      return sentences.map((sentence) => ({ type: "GRAMMAR", ...sentence }))
    },
    onSuccess: async () => {
      void refreshBillingIssues(queryClient)
      await Promise.all([
        refreshPendingPhoto(queryClient, sourceId),
        refreshSourceCards(queryClient, sourceId),
      ])
    },
  })
}
