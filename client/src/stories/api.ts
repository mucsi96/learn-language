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

/** A word found in a story. */
export type StoryWord = {
  /** Its basic form, a noun's without the article. */
  lemma: string
  /** The sentences of the story it was found in. */
  sentences: string[]
}

/** A story as its own page shows it. */
export type Story = { id: string; title: string } & (
  | { status: Exclude<StoryStatus, "prepared"> }
  | {
      status: "prepared"
      /** The story's text without its title. */
      transcript: string
      /** In no particular order. */
      words: StoryWord[]
    }
)

/** The address of a source's Stories page. */
export function storiesPagePath(sourceId: string): string {
  return `/sources/${encodeURIComponent(sourceId)}/stories`
}

/** The address of a story's page. */
export function storyPagePath(sourceId: string, storyId: string): string {
  return `${storiesPagePath(sourceId)}/${storyId}`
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

/**
 * The story `storyId` of the source `sourceId`. It is read on every visit, as
 * its title may have changed, but not again while it is shown.
 */
export function useStory(sourceId: string, storyId: string) {
  return useQuery({
    queryKey: ["story", sourceId, storyId],
    queryFn: () =>
      fetchApi<Story>(
        `/api/stories/${encodeURIComponent(storyId)}?${new URLSearchParams({ sourceId })}`
      ),
    gcTime: 0,
    staleTime: Infinity,
    // A failed request counts as stale all the same.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}
