import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** How far preparing a story has come. */
export type StoryStatus = "unprepared" | "preparing" | "prepared" | "failed"

/** A story as the Stories page lists it. */
export type ListedStory = {
  id: string
  /** The number its folder begins with, which several stories may share. */
  number: number
  title: string
  status: StoryStatus
}

/** The address of a story's page. */
export function storyPagePath(sourceId: string, storyId: string): string {
  return `/sources/${encodeURIComponent(sourceId)}/stories/${storyId}`
}

/**
 * The stories that are in the folder of the source `sourceId`, in no particular
 * order. The folder is read on every visit and with `readAgain`. `stories` is
 * `undefined` while it is read and when that failed, also again.
 */
export function useStories(sourceId: string) {
  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["stories", sourceId],
    queryFn: () =>
      fetchApi<ListedStory[]>(
        `/api/stories?${new URLSearchParams({ sourceId })}`
      ),
    gcTime: 0,
    staleTime: Infinity,
    // A failed request counts as stale all the same.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  return {
    // The query keeps the stories it had before, which are outdated by then.
    stories: isFetching || isError ? undefined : data,
    isReading: isFetching,
    readAgain: () => void refetch(),
  }
}
