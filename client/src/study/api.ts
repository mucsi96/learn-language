import { useQuery } from "@tanstack/react-query"
import { fetchApi } from "@/lib/api"

/** A simple card as the study page shows it. */
export type StudyCard = {
  id: string
  frontText: string
  backText: string
  topic?: string
  category?: string
}

/**
 * The source's card to study next: the ready card due earliest before the end
 * of the learner's day, or `null` when none is left. Only asked for once
 * `enabled`, that is once the learner starts the session.
 */
export function useNextCard(sourceId: string, enabled: boolean) {
  return useQuery({
    queryKey: ["study", sourceId, "next-card"],
    queryFn: () => {
      const query = new URLSearchParams({
        sourceId,
        dueBefore: startOfNextDay(new Date()).toISOString(),
      })
      return fetchApi<StudyCard | null>(`/api/study/next-card?${query}`)
    },
    enabled,
    staleTime: 0,
    // The card on screen stays until the learner is done with it.
    refetchOnWindowFocus: false,
  })
}

/** Midnight at the end of `now`'s day, in the browser's time zone. */
function startOfNextDay(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
}
