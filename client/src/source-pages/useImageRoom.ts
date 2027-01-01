import {
  keepPreviousData,
  useQuery,
  type QueryClient,
} from "@tanstack/react-query"
import { fetchImageModels } from "@/image-model-settings/api"
import { fetchImagesToday, type Today } from "@/usage-limits/api"
import { isWord, type NewFound } from "./found-words"

/** Whether the daily image limit leaves room for the pictures of new words. */
export type ImageRoom = {
  /** Until the first check is answered. */
  isUnknown: boolean
  /** Why there is no room: today's pictures, their limit and how many more are `needed`. */
  shortage: (Today & { needed: number }) | undefined
}

const imageRoomKey = ["image-room"]

/**
 * Checks whether today's pictures and those that the cards of `newWords` get
 * stay within the daily limit. Sentences among them don't count: their cards can
 * always be created, with the pictures the limit allows. It is checked while
 * there are new words that count, and again for every `visit`, the address of the
 * page opened, and by `refreshImageRoom`; the result before stands in meanwhile.
 * When that fails there is no `shortage`, as the server refuses pictures beyond
 * the limit anyway.
 */
export function useImageRoom(newWords: NewFound[], visit: string): ImageRoom {
  const words = newWords.filter(isWord)
  const { data, isPending, isError } = useQuery({
    queryKey: [...imageRoomKey, visit],
    // One query, so a check that fails is reported once.
    queryFn: async () => {
      const [today, models] = await Promise.all([
        fetchImagesToday(),
        fetchImageModels(),
      ])
      return { today, picturesPerExample: sum(models, (m) => m.imageCount) }
    },
    enabled: words.length > 0,
    placeholderData: keepPreviousData,
    // Coming back to the page viewer must not start with what was true before.
    gcTime: 0,
    // After work in another tab the cards can still be created, with the pictures the limit allows.
    refetchOnWindowFocus: false,
  })
  if (words.length === 0) return { isUnknown: false, shortage: undefined }
  if (!data || isError) return { isUnknown: isPending, shortage: undefined }

  const { today, picturesPerExample } = data
  const needed = sum(words, (w) => w.examples.length) * picturesPerExample
  const isShort =
    today.limit > 0 && needed > 0 && today.calls + needed > today.limit
  return {
    isUnknown: false,
    shortage: isShort ? { ...today, needed } : undefined,
  }
}

/**
 * Checks the room again, for when words were found or pictures made. Resolves
 * once it is known, also when that failed.
 */
export async function refreshImageRoom(
  queryClient: QueryClient
): Promise<void> {
  // Without new words nothing is checked now, so the next ones must not start with what was true before.
  void queryClient.resetQueries({ queryKey: imageRoomKey, type: "inactive" })
  await queryClient.invalidateQueries({ queryKey: imageRoomKey })
}

const sum = <Item>(items: Item[], valueOf: (item: Item) => number): number =>
  items.reduce((total, item) => total + valueOf(item), 0)
