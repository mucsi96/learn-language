import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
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
    queryKey: nextCardKey(sourceId),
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

/** How the learner remembered a card: they did not know it, or they did. */
export type Grade = "INCORRECT" | "CORRECT"

/**
 * Grades a studied card. Once saved, the next card is fetched afresh, so it
 * starts hidden behind the loading placeholder, and the Cards page's lists
 * show the card's new schedule.
 */
export function useGradeCard(sourceId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (grading: {
      cardId: string
      grade: Grade
      /** Milliseconds from the card being shown to its answer last revealed. */
      revealDurationMs: number
    }) =>
      fetchApi<void>("/api/study/grades", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(grading),
      }),
    onSuccess: () =>
      Promise.all([
        queryClient.resetQueries({ queryKey: nextCardKey(sourceId) }),
        queryClient.invalidateQueries({ queryKey: ["cards", sourceId] }),
      ]),
  })
}

function nextCardKey(sourceId: string) {
  return ["study", sourceId, "next-card"]
}

/** Midnight at the end of `now`'s day, in the browser's time zone. */
function startOfNextDay(now: Date): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
}
