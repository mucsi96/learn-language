import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"
import { refreshBillingIssues } from "@/provider-billing/api"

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
  | { status: "unprepared" | "preparing" }
  | {
      status: "failed"
      /** Why it could not be prepared. */
      reason: string
      /** Whether the model's provider refused for billing reasons. */
      billing: boolean
    }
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

/** How often the server is asked whether a story is prepared by now. */
const pollMs = 1000

const storyKey = (sourceId: string, storyId: string) => [
  "story",
  sourceId,
  storyId,
]

/** The address at which the server has the story, or with `action` what it does with it. */
const storyUrl = (sourceId: string, storyId: string, action = "") =>
  `/api/stories/${encodeURIComponent(storyId)}${action}?${new URLSearchParams({ sourceId })}`

/** Has the story prepared, unless it is already. The story as it then is, mostly being prepared. */
const prepareStory = (sourceId: string, storyId: string) =>
  fetchApi<Story>(storyUrl(sourceId, storyId, "/preparation"), {
    method: "POST",
  })

/**
 * The story `storyId` of the source `sourceId`. It is read on every visit, as
 * its title may have changed, but not again while it is shown, except to learn
 * how far preparing it is. A story that was never prepared starts to be.
 */
export function useStory(sourceId: string, storyId: string) {
  const queryClient = useQueryClient()
  return useQuery({
    queryKey: storyKey(sourceId, storyId),
    queryFn: async () => {
      const story = await fetchApi<Story>(storyUrl(sourceId, storyId))
      if (story.status === "unprepared") return prepareStory(sourceId, storyId)
      if (story.status === "failed" && story.billing) {
        void refreshBillingIssues(queryClient)
      }
      return story
    },
    refetchInterval: ({ state: { data, status } }) =>
      status === "success" && data?.status === "preparing" ? pollMs : false,
    gcTime: 0,
    staleTime: Infinity,
    // A failed request counts as stale all the same.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

/** Has a story prepared again after that failed. `useStory` then follows how far it is. */
export function useRetryPreparation(sourceId: string, storyId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => prepareStory(sourceId, storyId),
    onSuccess: (story) =>
      queryClient.setQueryData(storyKey(sourceId, storyId), story),
  })
}
