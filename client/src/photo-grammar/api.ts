import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi, fetchFound } from "@/lib/api"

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
 * Deletes the learner's photo at the source for good. It has succeeded once
 * `usePendingPhoto` has asked again which photo waits.
 */
export function useDiscardPhoto(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () =>
      fetchApi<void>(pendingPhotoUrl(sourceId), { method: "DELETE" }),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: pendingPhotoKey(sourceId) }),
  })
}
